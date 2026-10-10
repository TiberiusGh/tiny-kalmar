# Deployment Guide

## Docker Build & Run

### Using Docker directly

```bash
docker build -t tiny-planet-kalmar .
docker run -d -p 3005:3005 --name tiny-planet-kalmar tiny-planet-kalmar
```

Access the game at `http://localhost:3005`

### Using Docker Compose

```bash
docker compose up -d --build
```

## Environment Variables

- `PORT` (default: 3005) – WebSocket and HTTP server port
- `HOST` (default: 0.0.0.0) – Bind address
- `STATIC_DIRECTORY` (default: dist) – Path to built static files (relative to project root)
- `NODE_ENV` (default: production in container) – Node environment

## Reverse Proxy Configuration

### Caddy

```caddy
example.com {
  reverse_proxy localhost:3005 {
    header_up Upgrade websocket
    header_up Connection upgrade
  }
}
```

### Nginx

```nginx
location / {
  proxy_pass http://localhost:3005;
  proxy_http_version 1.1;
  proxy_set_header Upgrade $http_upgrade;
  proxy_set_header Connection "upgrade";
  proxy_set_header Host $host;
  proxy_set_header X-Real-IP $remote_addr;
  proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
  proxy_set_header X-Forwarded-Proto $scheme;
}
```

## Updating

Pull the latest code and rebuild:

```bash
git pull origin kalmar
docker-compose up --build -d
```

Or manually:

```bash
docker stop tiny-planet-kalmar
docker rm tiny-planet-kalmar
docker build -t tiny-planet-kalmar .
docker run -d -p 3005:3005 --name tiny-planet-kalmar tiny-planet-kalmar
```
