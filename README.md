# Muslim World Globe

Interactive 3D globe showing real-time news from the Muslim world.
Live: **http://islamicnews.bimasketch.com**

## Stack

- **client/** — React + Vite + Tailwind + Globe.gl (Three.js)
- **server/** — Node + Express + Prisma + SQLite, RSS aggregation

## Server

```bash
cd server
npm install
cp .env.example .env               # set DATABASE_URL, CORS_ORIGINS
npx prisma db push --schema src/db/schema.prisma
npm run seed                       # load 53 cities, 68 RSS sources
npm run build
pm2 start dist/index.js --name muslim-world-api
```

RSS fetcher runs every 15 min (node-cron). Manual run: `npm run fetch:once`.

### API (all read-only, JSON)

| Route | Purpose |
|-------|---------|
| `GET /api/cities` | all cities + story counts |
| `GET /api/cities/:id` | city + recent stories |
| `GET /api/cities/:id/stories` | paginated stories for city |
| `GET /api/stories` | filterable stories (category, city, country, continent, date) |
| `GET /api/stories/:id` | single story |
| `GET /api/categories` | categories + live counts |
| `GET /api/stats` | global stats |
| `GET /api/search?q=` | full-text search (rate-limited 30/min) |
| `GET /api/health` | health + DB check |

## Client

```bash
cd client
npm install
npm run dev        # proxies /api -> 127.0.0.1:3080
npm run build      # -> client/dist (served by nginx)
```

## Security

- **helmet** — strict CSP (`default-src 'none'`), HSTS, no-referrer, no x-powered-by
- **CORS allow-list** — only configured origins; blocked origins get 403
- **Rate limiting** — 300 req / 15 min global; 30 / min on search
- **Input validation** — every query/param validated with **zod** before DB
- **No SQL injection** — Prisma parameterized queries only, no raw SQL on user input
- **No stored HTML** — all RSS text stripped to plain text on ingest (`sanitize.ts`); URLs validated to http(s) only
- **hpp** — HTTP parameter pollution guard
- **Error handler** — never leaks stack traces
- **trust proxy** — correct client IPs behind nginx

## Data model

`cities` · `sources` · `stories` (unique `dedupHash`) · `fetch_log`

SQLite DB: `server/data/muslim-world.db`. Stories pruned after ~7 days.

## Deploy

- nginx: `/etc/nginx/sites-available/islamicnews.bimasketch.com` (static `dist/` + `/api/` proxy to `:3080`)
- process: PM2 `muslim-world-api` (`pm2 save` persisted)
- SSL terminated upstream (subdomain maps to localhost:80)
# islamic-news
