# Pre-built on host (npm install + npm run build) to avoid OOM in Minikube's 2GB VM.
# To rebuild: cd frontend && npm install && npm run build
FROM nginx:alpine
COPY dist /usr/share/nginx/html
COPY nginx.conf /etc/nginx/conf.d/default.conf
EXPOSE 80
