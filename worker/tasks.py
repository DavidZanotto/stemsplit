import io
import os
import subprocess
import tempfile
from pathlib import Path

from minio import Minio

MINIO_ENDPOINT = os.getenv("MINIO_ENDPOINT", "minio:9000")
MINIO_ACCESS_KEY = os.getenv("MINIO_ACCESS_KEY", "stemsplit")
MINIO_SECRET_KEY = os.getenv("MINIO_SECRET_KEY", "stemsplit123")
BUCKET_UPLOADS = os.getenv("MINIO_BUCKET_UPLOADS", "uploads")
BUCKET_STEMS = os.getenv("MINIO_BUCKET_STEMS", "stems")

STEM_NAMES = ["vocals", "drums", "bass", "other"]


def get_minio() -> Minio:
    return Minio(MINIO_ENDPOINT, access_key=MINIO_ACCESS_KEY, secret_key=MINIO_SECRET_KEY, secure=False)


def process_audio(job_id: str, upload_key: str) -> dict:
    mc = get_minio()

    # Ensure stems bucket exists
    if not mc.bucket_exists(BUCKET_STEMS):
        mc.make_bucket(BUCKET_STEMS)

    # Download the uploaded file
    response = mc.get_object(BUCKET_UPLOADS, upload_key)
    audio_data = response.read()
    response.close()

    # Try real Demucs separation; fall back to passthrough copies
    stems: dict[str, bytes] = {}
    try:
        stems = _run_demucs(audio_data, upload_key)
        print(f"[worker] Demucs separation complete for job {job_id}")
    except Exception as exc:
        print(f"[worker] Demucs unavailable ({exc}), using passthrough fallback for job {job_id}")
        stems = _passthrough(audio_data)

    # Upload stems to MinIO
    result: dict[str, str] = {}
    for stem_name, data in stems.items():
        filename = f"{stem_name}.wav"
        key = f"{job_id}/{filename}"
        mc.put_object(BUCKET_STEMS, key, io.BytesIO(data), len(data), content_type="audio/wav")
        result[f"{stem_name}_key"] = key
        print(f"[worker] Uploaded stem {key} ({len(data)} bytes)")

    return result


def _passthrough(audio_data: bytes) -> dict[str, bytes]:
    """Return 4 identical copies of the audio, one per stem (pipeline test mode)."""
    return {stem: audio_data for stem in STEM_NAMES}


def _run_demucs(audio_data: bytes, original_key: str) -> dict[str, bytes]:
    """Run Facebook Demucs (htdemucs model) for real stem separation."""
    import demucs  # noqa: F401 — raises ImportError if not installed

    ext = Path(original_key).suffix or ".wav"

    with tempfile.TemporaryDirectory() as tmpdir:
        input_path = os.path.join(tmpdir, f"input{ext}")
        with open(input_path, "wb") as f:
            f.write(audio_data)

        subprocess.run(
            [
                "python", "-m", "demucs",
                "--two-stems", "vocals",  # faster: only vocals vs. rest
                "-n", "htdemucs",
                "--out", tmpdir,
                input_path,
            ],
            check=True,
            timeout=480,
            capture_output=True,
        )

        model_out = Path(tmpdir) / "htdemucs" / "input"
        result: dict[str, bytes] = {}
        for stem in STEM_NAMES:
            stem_file = model_out / f"{stem}.wav"
            if stem_file.exists():
                result[stem] = stem_file.read_bytes()

        if not result:
            raise RuntimeError("Demucs produced no output files")

        return result
