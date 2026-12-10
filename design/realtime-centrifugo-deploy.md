# Centrifugo deploy note

Production deploy of Centrifugo in Dokploy (applied; openspec `realtime-centrifugo`).

## Service

The `centrifugo` container port 8000 is only `expose`d. Local dev gets `127.0.0.1:8000` from `docker-compose.override.yml`, which `docker compose` merges on its own, so the Dokploy deploy names `docker-compose.yml` alone.

## Route

One domain on the `centrifugo` service in Dokploy (it writes the Traefik labels):

| Field          | Value                                  |
| -------------- | -------------------------------------- |
| Host           | the site host (the host in `SITE_URL`) |
| Path           | `/connection`                          |
| Container port | `8000`                                 |
| Strip path     | off                                    |
| HTTPS          | on, same certificate resolver as web   |

As labels:

```
traefik.http.routers.centrifugo.rule=Host(`<site host>`) && PathPrefix(`/connection`)
traefik.http.routers.centrifugo.entrypoints=websecure
traefik.http.routers.centrifugo.tls.certresolver=<resolver web uses>
traefik.http.services.centrifugo.loadbalancer.server.port=8000
```

Traefik picks the longer rule, so `/connection` wins over web's catch-all on the same host. `/api`, `/health`, `/metrics` and the admin UI stay on the Docker network only. If the route needs an idle timeout, Centrifugo pings every 25 seconds.

## Environment

On the `centrifugo` service:

| Variable                          | Value                                                       |
| --------------------------------- | ----------------------------------------------------------- |
| `SITE_URL`                        | the public origin; becomes `client.allowed_origins`         |
| `CENTRIFUGO_TOKEN_SECRET`         | long random string, not `BETTER_AUTH_SECRET`; the HS256 key |
| `CENTRIFUGO_API_KEY`              | long random string                                          |
| `CENTRIFUGO_ENGINE_TYPE`          | `redis`                                                     |
| `CENTRIFUGO_ENGINE_REDIS_ADDRESS` | this stack's own Valkey, e.g. `redis://valkey:6379`         |

Without the last two the memory engine drops all history on a restart. Two stacks on one Valkey and prefix deliver each other's publications, so staging and production each get their own address, never taken from `REDIS_URL`.
