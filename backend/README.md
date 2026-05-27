# Backend: Daily Trend Site

This backend provides data collection (GitHub/Twitter/ByteTech), daily snapshots, scheduling, and HTTP APIs for the Daily Trend Site feature.

Directory layout:

```
src/
  collectors/     # source-specific collectors
  schedulers/     # cron/trigger runners
  services/       # snapshot & aggregation
  api/            # http routes
  observability/  # logging & redaction
```

Run locally:

```bash
npm run build
ENCRYPTION_KEY=0123456789abcdef node dist/src/cli/index.js
```

Protected sources (Twitter/ByteTech) prerequisites:

- `mcporter` configured with a `chrome-devtools` MCP (model context protocol,模型上下文协议) server
- Local Chrome already logged in for Twitter and ByteTech
- Verify MCP connection:
  - `mcporter call chrome-devtools.list_pages`
- ByteTech list page configured via `BYTETECH_URL` (default empty; required for ByteTech collector)

Endpoints:

- `GET /` homepage with three sections
- `GET /api/trends/github/daily`
- `POST /api/refresh`
- `GET /api/status`
