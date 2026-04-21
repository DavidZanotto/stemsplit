# StemSplit

Isolate audio stems (vocals, drums, bass, other) from any song. Runs fully in a local Minikube cluster.

## Stack

| Layer | Technology |
|---|---|
| Frontend | React + Vite + TypeScript + Tailwind CSS |
| API | FastAPI (Python) |
| Worker | Python RQ + Demucs (or passthrough fallback) |
| Queue | Redis 7 |
| Storage | MinIO (S3-compatible) |
| Orchestration | Kubernetes on Minikube |

## Prerequisites

- macOS with Minikube installed (`brew install minikube`)
- Docker (or Minikube's built-in Docker daemon)
- kubectl
- make

## Quick Start

### 1. Start Minikube

```bash
minikube start
```

### 2. Build images

```bash
cd stemsplit
make build
```

This builds all three Docker images **inside** the Minikube daemon (no registry needed).

### 3. Deploy

```bash
make deploy
```

Enables the nginx ingress addon, applies all manifests, and waits for pods to be ready.

### 4. Configure /etc/hosts

```bash
echo "127.0.0.1 stemsplit.local" | sudo tee -a /etc/hosts
```

### 5. Open the app

In one terminal (keep it running):
```bash
make open
# Starts port-forward: localhost:8888 → ingress-nginx → services
```

Then open your browser at: **http://stemsplit.local:8888**

## Usage

1. **Upload page** — drag & drop an MP3, WAV, or FLAC file → click "Isolate Stems"
2. **Store page** — browse 12 mock tracks → click any card to process it
3. **Results page** — watch the progress bar, then download each stem individually

## Stem separation mode

By default the worker uses **passthrough mode** (copies the original audio as all 4 stems) so the entire pipeline works without GPU or large model downloads.

To enable real Demucs separation:
1. Uncomment `# demucs` in `worker/requirements.txt`
2. Rebuild: `eval $(minikube docker-env) && docker build -t stemsplit-worker:latest ./worker`
3. Restart: `kubectl rollout restart deployment/worker -n stemsplit`

## Makefile targets

| Target | Description |
|---|---|
| `make build` | Build all Docker images inside Minikube |
| `make deploy` | Apply all Kubernetes manifests |
| `make teardown` | Delete the entire `stemsplit` namespace |
| `make open` | Port-forward ingress controller to localhost:8888 |
| `make setup-minio` | Create MinIO buckets via `mc` CLI |
| `make logs-api` | Stream API logs |
| `make logs-worker` | Stream worker logs |
| `make status` | Show all pods, services, and ingress |

## Architecture

```
Browser (stemsplit.local:8888)
         │
         ▼
  ingress-nginx controller
     /api/* ──────────────► api:8000 (FastAPI)
        │                        │ enqueue job
        │                        ▼
     /* ───────────────────► frontend:80 (Nginx → React)
                           redis:6379 (RQ queue)
                                 │ dequeue job
                                 ▼
                          worker (Python RQ)
                                 │ read/write audio
                                 ▼
                          minio:9000 (S3 storage)
```
