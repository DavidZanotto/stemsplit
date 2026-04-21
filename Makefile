NAMESPACE = stemsplit
IMAGES = stemsplit-frontend stemsplit-api stemsplit-worker

.PHONY: build deploy teardown logs-api logs-worker open setup-minio port-forward

build:
	@echo "→ Pointing Docker to Minikube daemon..."
	eval $$(minikube docker-env) && \
	docker build -t stemsplit-frontend:latest ./frontend && \
	docker build -t stemsplit-api:latest ./api && \
	docker build -t stemsplit-worker:latest ./worker
	@echo "✓ All images built inside Minikube."

deploy:
	@echo "→ Enabling ingress addon..."
	minikube addons enable ingress
	@echo "→ Applying manifests..."
	kubectl apply -f k8s/namespace.yaml
	kubectl apply -f k8s/configmap.yaml
	kubectl apply -f k8s/redis-deployment.yaml
	kubectl apply -f k8s/minio-deployment.yaml
	kubectl apply -f k8s/api-deployment.yaml
	kubectl apply -f k8s/worker-deployment.yaml
	kubectl apply -f k8s/frontend-deployment.yaml
	kubectl apply -f k8s/ingress.yaml
	@echo "✓ Manifests applied."
	@echo "→ Waiting for pods to be ready..."
	kubectl wait --for=condition=ready pod -l app=redis -n $(NAMESPACE) --timeout=120s
	kubectl wait --for=condition=ready pod -l app=minio -n $(NAMESPACE) --timeout=120s
	kubectl wait --for=condition=ready pod -l app=api -n $(NAMESPACE) --timeout=120s
	kubectl wait --for=condition=ready pod -l app=frontend -n $(NAMESPACE) --timeout=120s
	@echo "✓ All pods ready."
	kubectl get pods -n $(NAMESPACE)

teardown:
	kubectl delete namespace $(NAMESPACE) --ignore-not-found
	@echo "✓ Namespace $(NAMESPACE) deleted."

logs-api:
	kubectl logs -f deployment/api -n $(NAMESPACE)

logs-worker:
	kubectl logs -f deployment/worker -n $(NAMESPACE)

logs-redis:
	kubectl logs -f deployment/redis -n $(NAMESPACE)

setup-minio:
	@echo "→ Port-forwarding MinIO on localhost:9000..."
	kubectl port-forward svc/minio 9000:9000 -n $(NAMESPACE) &
	sleep 3
	@echo "→ Creating buckets via MinIO client (mc)..."
	which mc || (echo "Install mc: brew install minio/stable/mc" && exit 1)
	mc alias set stemsplit-local http://localhost:9000 stemsplit stemsplit123
	mc mb --ignore-existing stemsplit-local/uploads
	mc mb --ignore-existing stemsplit-local/stems
	@echo "✓ Buckets created."

open:
	@echo "→ Starting port-forward to ingress controller on localhost:8888..."
	@echo "   Add to /etc/hosts: 127.0.0.1 stemsplit.local"
	@echo "   Then open: http://stemsplit.local:8888"
	kubectl port-forward -n ingress-nginx svc/ingress-nginx-controller 8888:80

status:
	kubectl get pods,svc,ingress -n $(NAMESPACE)
