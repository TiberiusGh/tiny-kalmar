# Deployment Guide

One Node process serves the built game over HTTP and runs the multiplayer relay on the same port (`/ws`).

## Docker Compose

```bash
docker compose up -d --build
```

Open `http://localhost:3005`. The port is published on `127.0.0.1` only, so it is reachable from the machine itself, or through a proxy, but not from the network.

## Docker without Compose

```bash
docker build -t tiny-kalmar .
docker run -d -p 127.0.0.1:3005:3005 --restart unless-stopped --name tiny-kalmar tiny-kalmar
```

## Environment variables

- `PORT` (default `3005`): HTTP and WebSocket port.
- `HOST` (default `0.0.0.0`): bind address.
- `STATIC_DIRECTORY` (default `dist` next to the `server` folder): the built game.
- `CLIENT_ADDRESS_HEADER` (default unset): a header your proxy sets to the visitor's IP, such as `cf-connecting-ip` behind Cloudflare or `x-real-ip` behind the nginx example below. When it is set, the relay allows at most 30 connections per visitor address. When it is unset, only the global limit of 600 connections applies. Only set it when every request passes through a proxy that overwrites the header, because a client can send any header it likes.

## Reverse proxy

### Caddy

```caddy
example.com {
  reverse_proxy localhost:3005
}
```

Caddy passes WebSocket upgrades through on its own.

### Caddy in its own container (for example behind a Cloudflare Tunnel)

Put the game on Caddy's Docker network so Caddy reaches it by name. Find that network with `docker inspect <caddy-container> -f '{{range $name, $_ := .NetworkSettings.Networks}}{{$name}} {{end}}'`. Then create `docker-compose.override.yml` next to `docker-compose.yml`. It is git-ignored, and Compose merges it automatically:

```yaml
services:
  tiny-planet:
    networks:
      default:
      caddy:
        aliases:
          - tiny-kalmar
networks:
  caddy:
    name: <caddy-network>
    external: true
```

```caddy
http://kalmar.example.com {
  reverse_proxy tiny-kalmar:3005
}
```

Caddy forwards Cloudflare's `CF-Connecting-IP` header unchanged, so `CLIENT_ADDRESS_HEADER=cf-connecting-ip` keeps working. Reloading Caddy closes open WebSockets. The game reconnects within a second, so players only see a short blip.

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

### Port exposure

Docker writes its own firewall rules, so `ufw` does not block published ports. That is why `docker-compose.yml` publishes the port on `127.0.0.1` only. Change it to `'3005:3005'` only if something on another machine has to reach the game directly.

## Logs

```bash
docker compose logs -t --since 24h
```

Each line starts with a UTC timestamp. Sample lines:

```text
2026-12-09T19:34:17.478Z relay listening on 0.0.0.0:3005
2026-12-09T19:36:45.230Z + zyfs joined tiny-planet-1 (1/15)
2026-12-09T19:39:12.006Z - zyfs left tiny-planet-1 (0/15) after 2m27s, closed the page
2026-12-09T19:40:02.511Z ! refused a connection: server full
```

- `+ joined`: a player pressed Begin.
- `- left`: the session length and the reason. The reasons are:
  - `closed the page`: the visitor closed or left the page.
  - `left the tab in the background`: the tab was hidden for 2 minutes.
  - `lost the connection`: the network dropped.
  - `stopped responding`: the relay's 30-second heartbeat got no answer.
- A returning tab reconnects with a new random id, so one visitor can appear several times.
- `relay listening` is a process start. If it appears more than once in the same container's log, the container was restarted, for example after a reboot. A rebuild starts a new container with a fresh log.

The relay never logs IP addresses. `docker-compose.yml` rotates the log at 10 MB and keeps 3 files.

## Updating

```bash
git pull
docker compose up -d --build
```

Recreating the container clears its old log. Save it first if you want it:

```bash
docker compose logs -t > tiny-kalmar-$(date +%F).log
```
