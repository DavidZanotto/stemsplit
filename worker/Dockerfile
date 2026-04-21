FROM python:3.12-slim
WORKDIR /app

RUN apt-get update && apt-get install -y --no-install-recommends \
    ffmpeg \
    && rm -rf /var/lib/apt/lists/*

COPY requirements.txt .
# Install base deps; demucs is commented out in requirements.txt for size
RUN pip install --no-cache-dir -r requirements.txt

COPY . .
CMD ["python", "worker.py"]
