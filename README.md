# URL Shortener

A full-stack URL shortener with click tracking, pagination, and a clean UI. Built with **SvelteKit**, **Express.js**, and **PostgreSQL**, all orchestrated via Docker Compose.

---

## Features

- Shorten any URL with a 6-character code
- Redirect via short code with click count tracking
- Browse all shortened URLs with paginated list
- Copy short URLs to clipboard with one click
- Delete URLs you no longer need
- Fully containerized — runs with a single command

---

## Tech Stack

| Layer | Technology |
|---|---|
| Frontend | SvelteKit 2 + Svelte 5, TypeScript, Tailwind CSS v4, shadcn-svelte |
| Backend | Node.js 20, Express.js 5 |
| Database | PostgreSQL 16 |
| Infrastructure | Docker, Docker Compose |

---

## Project Structure

```
url-shortener/
├── backend/          # Express.js REST API
│   ├── index.js      # Entry point + route definitions
│   ├── db.js         # PostgreSQL connection pool
│   ├── .env          # Local environment variables
│   └── Dockerfile
├── frontend/         # SvelteKit app
│   ├── src/
│   │   ├── routes/   # +page.svelte (main UI), +layout.svelte
│   │   ├── lib/
│   │   │   └── components/ui/  # Button, Input, Card (shadcn-svelte)
│   │   └── types/    # TypeScript types for API responses
│   └── Dockerfile
├── database/
│   └── init.sql      # Schema — runs automatically on first start
└── docker-compose.yml
```

---

## Getting Started

### With Docker (recommended)

**Prerequisites:** Docker and Docker Compose installed.

```bash
git clone <repo-url>
cd url-shortener
docker-compose up --build
```

| Service | URL |
|---|---|
| Frontend | http://localhost:5173 |
| Backend API | http://localhost:3000 |
| PostgreSQL | localhost:5432 |

To stop:
```bash
docker-compose down
```

To stop and remove the database volume:
```bash
docker-compose down -v
```

---

### Without Docker (local dev)

**Prerequisites:** Node.js 20+, PostgreSQL 16.

**1. Database setup**
```bash
createdb url_shortener
psql -U admin -d url_shortener -f database/init.sql
```

**2. Backend**
```bash
cd backend
npm install

# Create backend/.env:
# DB_USER=admin
# DB_PASSWORD=password
# DB_HOST=localhost
# DB_PORT=5432
# DB_NAME=url_shortener

node index.js
# API running at http://localhost:3000
```

**3. Frontend**
```bash
cd frontend
npm install
npm run dev
# UI running at http://localhost:5173
```

---

## API Reference

All endpoints accept and return JSON (except redirects).

### `POST /shorten`
Create a shortened URL.

**Request:**
```json
{ "originalUrl": "https://example.com/very/long/path" }
```

**Response `201`:**
```json
{
  "shortCode": "abc123",
  "shortUrl": "http://localhost:3000/abc123",
  "originalUrl": "https://example.com/very/long/path",
  "createdAt": "2025-03-19T12:30:45.123Z"
}
```

> If the URL is missing a protocol, `https://` is prepended automatically.

---

### `GET /urls`
List all shortened URLs with pagination.

**Query params:** `page` (default: `1`), `limit` (default: `10`)

**Response `200`:**
```json
{
  "data": [
    {
      "id": 1,
      "short_code": "abc123",
      "original_url": "https://example.com",
      "created_at": "2025-03-19T12:30:45.123Z",
      "click_count": 5
    }
  ],
  "meta": {
    "total": 42,
    "page": 1,
    "limit": 10,
    "totalPages": 5
  }
}
```

---

### `GET /:code`
Redirect to the original URL and increment the click counter.

**Response:** `302` redirect
**Error:** `404` if code not found

---

### `DELETE /urls/:code`
Delete a shortened URL.

**Response `200`:**
```json
{ "message": "URL deleted successfully." }
```

**Error:** `404` if code not found

---

## Database Schema

```sql
CREATE TABLE urls (
    id          SERIAL PRIMARY KEY,
    short_code  VARCHAR(10) UNIQUE NOT NULL,
    original_url TEXT       NOT NULL,
    created_at  TIMESTAMP  DEFAULT now(),
    click_count INT        DEFAULT 0
);
```

---

## Environment Variables

The backend reads these from `backend/.env` (local) or the Docker Compose environment block (containerized):

| Variable | Default | Description |
|---|---|---|
| `DB_USER` | `admin` | PostgreSQL username |
| `DB_PASSWORD` | `password` | PostgreSQL password |
| `DB_HOST` | `localhost` | Database host (`db` in Docker) |
| `DB_PORT` | `5432` | PostgreSQL port |
| `DB_NAME` | `url_shortener` | Database name |

---

## Frontend Scripts

```bash
npm run dev          # Start dev server (accessible on local network)
npm run build        # Production build
npm run preview      # Preview production build locally
npm run check        # TypeScript + Svelte type-check
npm run check:watch  # Type-check in watch mode
```

---

## Notes

- **Short code generation:** 6-character alphanumeric codes via `Math.random().toString(36)` — ~2.1 billion possible combinations. Uniqueness is enforced at the database level.
- **No authentication:** The API is fully public. All operations are unrestricted.
- **Frontend Docker image:** Runs the Vite dev server, not a production build. For production, replace the frontend Dockerfile with a proper build + static server (e.g., Nginx).
- **No rate limiting or URL validation** beyond presence checking — add these before exposing to the internet.
