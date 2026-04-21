import os
import redis
from rq import Worker, Queue

REDIS_URL = os.getenv("REDIS_URL", "redis://redis:6379")

if __name__ == "__main__":
    conn = redis.from_url(REDIS_URL)
    q = Queue("stemsplit", connection=conn)
    w = Worker([q], connection=conn)
    print(f"[worker] Starting RQ worker on queue 'stemsplit' — Redis: {REDIS_URL}")
    w.work(with_scheduler=True)
