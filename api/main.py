import io
import os
import struct
import uuid

import httpx
import redis
from fastapi import FastAPI, File, HTTPException, UploadFile
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import StreamingResponse
from minio import Minio
from minio.error import S3Error
from pydantic import BaseModel
from rq import Queue
from rq.job import Job

app = FastAPI(title="StemSplit API")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_methods=["*"],
    allow_headers=["*"],
)

REDIS_URL = os.getenv("REDIS_URL", "redis://localhost:6379")
MINIO_ENDPOINT = os.getenv("MINIO_ENDPOINT", "localhost:9000")
MINIO_ACCESS_KEY = os.getenv("MINIO_ACCESS_KEY", "stemsplit")
MINIO_SECRET_KEY = os.getenv("MINIO_SECRET_KEY", "stemsplit123")
BUCKET_UPLOADS = os.getenv("MINIO_BUCKET_UPLOADS", "uploads")
BUCKET_STEMS = os.getenv("MINIO_BUCKET_STEMS", "stems")


def get_minio() -> Minio:
    return Minio(MINIO_ENDPOINT, access_key=MINIO_ACCESS_KEY, secret_key=MINIO_SECRET_KEY, secure=False)


def get_redis_conn():
    return redis.from_url(REDIS_URL)


def get_queue() -> Queue:
    return Queue("stemsplit", connection=get_redis_conn())


def ensure_buckets():
    mc = get_minio()
    for bucket in [BUCKET_UPLOADS, BUCKET_STEMS]:
        if not mc.bucket_exists(bucket):
            mc.make_bucket(bucket)


@app.on_event("startup")
async def startup():
    try:
        ensure_buckets()
    except Exception as e:
        print(f"[startup] bucket init warning: {e}")


MOCK_SONGS = [
    {
        "id": str(i),
        "title": title,
        "artist": artist,
        "cover": f"https://picsum.photos/seed/{seed}/400/400",
        "genre": genre,
    }
    for i, (title, artist, genre, seed) in enumerate([
        ("Midnight Echo", "The Resonants", "Electronic", "echo1"),
        ("Golden Dust", "Mara Sol", "Pop", "golden2"),
        ("River of Stone", "Deep Current", "Rock", "river3"),
        ("Neon Dreams", "Prism", "Synthwave", "neon4"),
        ("Velvet Sky", "Luna Park", "Indie", "velvet5"),
        ("Iron Compass", "The Wayfinders", "Folk", "iron6"),
        ("Electric Rain", "Volt City", "EDM", "elec7"),
        ("Copper Tide", "Seaside Drift", "Ambient", "copper8"),
        ("Paper Wings", "Aurora Miles", "Singer-Songwriter", "paper9"),
        ("Shadow March", "Dark Canvas", "Metal", "shadow10"),
        ("Sunset Protocol", "Binary Bloom", "Lo-fi", "sunset11"),
        ("Warm Static", "Cloud Nine", "Jazz", "warm12"),
    ])
]


@app.get("/api/store/search")
async def store_search():
    return MOCK_SONGS


@app.post("/api/upload")
async def upload(file: UploadFile = File(...)):
    job_id = str(uuid.uuid4())
    content = await file.read()

    mc = get_minio()
    ensure_buckets()
    key = f"{job_id}/{file.filename or 'audio.wav'}"
    mc.put_object(
        BUCKET_UPLOADS, key, io.BytesIO(content), len(content),
        content_type=file.content_type or "audio/mpeg",
    )

    q = get_queue()
    q.enqueue("tasks.process_audio", job_id, key, job_id=job_id, job_timeout=600)

    return {"job_id": job_id}


class StoreJobRequest(BaseModel):
    song_url: str = ""
    title: str = "unknown"
    artist: str = ""


def _silent_wav(duration_s: int = 5) -> bytes:
    sr, ch, bps = 44100, 2, 16
    n = duration_s * sr
    block = ch * bps // 8
    data_sz = n * block
    buf = io.BytesIO()
    buf.write(b"RIFF")
    buf.write(struct.pack("<I", 36 + data_sz))
    buf.write(b"WAVE")
    buf.write(b"fmt ")
    buf.write(struct.pack("<IHHIIHH", 16, 1, ch, sr, sr * block, block, bps))
    buf.write(b"data")
    buf.write(struct.pack("<I", data_sz))
    buf.write(b"\x00" * data_sz)
    return buf.getvalue()


@app.post("/api/jobs/from-store")
async def from_store(body: StoreJobRequest):
    job_id = str(uuid.uuid4())
    safe_title = "".join(c if c.isalnum() or c in "-_ " else "_" for c in body.title)
    filename = f"{safe_title.replace(' ', '_').lower()}.wav"

    audio_data: bytes | None = None
    if body.song_url:
        try:
            async with httpx.AsyncClient(timeout=10) as client:
                resp = await client.get(body.song_url, follow_redirects=True)
                ct = resp.headers.get("content-type", "")
                if resp.status_code == 200 and "audio" in ct:
                    audio_data = resp.content
        except Exception:
            pass

    if audio_data is None:
        audio_data = _silent_wav(5)

    mc = get_minio()
    ensure_buckets()
    key = f"{job_id}/{filename}"
    mc.put_object(BUCKET_UPLOADS, key, io.BytesIO(audio_data), len(audio_data), content_type="audio/wav")

    q = get_queue()
    q.enqueue("tasks.process_audio", job_id, key, job_id=job_id, job_timeout=600)

    return {"job_id": job_id}


@app.get("/api/jobs/{job_id}")
async def get_job(job_id: str):
    r = get_redis_conn()
    try:
        job = Job.fetch(job_id, connection=r)
    except Exception:
        raise HTTPException(404, "Job not found")

    raw_status = job.get_status()
    status = raw_status.value if hasattr(raw_status, "value") else str(raw_status)

    result: dict = {}
    if status == "finished":
        result = job.result or {}
    elif status == "failed":
        result = {"error": str(job.exc_info)[:300] if job.exc_info else "Unknown error"}

    return {"job_id": job_id, "status": status, "stems": result}


@app.get("/api/jobs/{job_id}/stems/{stem_name}")
async def download_stem(job_id: str, stem_name: str):
    mc = get_minio()
    key = f"{job_id}/{stem_name}"
    try:
        response = mc.get_object(BUCKET_STEMS, key)
        content = response.read()
        response.close()
        return StreamingResponse(
            io.BytesIO(content),
            media_type="audio/wav",
            headers={"Content-Disposition": f'attachment; filename="{stem_name}"'},
        )
    except S3Error:
        raise HTTPException(404, "Stem not found")
