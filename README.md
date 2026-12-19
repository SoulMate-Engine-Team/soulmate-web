# Soul-Mate Engine Portal

The community website for **Soul-Mate**, a code-first, modular game engine for .NET.
Players download the official demos, developers share their own games and write tutorials, and the core team moderates
content and publishes the engine changelog, which can sync itself from GitHub.

**Team:** Volkan Zeki, Deniz Kılıçoğlu, Berk Sönmezateş, Arda Orçun Gönüldinç, Alara Başak Kılıçarslan

| | |
|---|---|
| Frontend | React 18 + Vite, Tailwind CSS, React Router, Recharts, react-markdown |
| Backend | Node.js + Express 5 (REST, JSON), Zod validation, JWT auth, bcrypt |
| Database | PostgreSQL (15 tables, see `docs/ARCHITECTURE.md`) |
| Tests | 42 API tests with `node:test` + Supertest against a real database |

More detail for the report: [`docs/ARCHITECTURE.md`](docs/ARCHITECTURE.md) (architecture, ER diagram, roles, security) and
[`docs/API.md`](docs/API.md) (every endpoint, with example JSON).

---

## Features

### Roles
| | Guest | Registered developer | Admin (core maintainer) |
|---|:-:|:-:|:-:|
| Browse and download games, read tutorials, view analytics and changelog | ✓ | ✓ | ✓ |
| Submit / edit / delete **own** games (goes to the review queue) | | ✓ | ✓ |
| Write / edit / delete **own** tutorials | | ✓ | ✓ |
| Rate and review games, comment on tutorials | | ✓ | ✓ |
| Bookmark tutorials, favourite games, mark tutorials complete | | ✓ | ✓ |
| Approve / feature / reject games, mark games official | | | ✓ |
| Delete any game, tutorial, review or comment | | | ✓ |
| Publish changelog, sync it from GitHub, change user roles | | | ✓ |

Roles are checked on the **server** for every request (JWT → user loaded from the database), and the React app hides
the controls a user can't use.

### Game showcase
- Submission form: cover image upload (stored in Postgres), description in Markdown, Windows/Linux build links,
  GitHub source link, optional YouTube/Vimeo gameplay video, engine modules used.
- Developer submissions start as **pending** and show up for admins under *Admin → Games*. Rejections carry a reason;
  editing a rejected game sends it back to the queue.
- Search by title/tagline/author, filter by **engine modules** (AND logic: games using every selected module),
  official vs community, sort by featured / downloads / rating / newest. Filters are kept in the URL.
- Download buttons go through `/api/games/:id/download`, which records the download (for analytics) and redirects to the binary.
- Ratings & reviews: 1–5 stars + text, one review per user per game (posting again edits it), no self-reviews.
- Favourites.

### Tutorials
- Markdown editor with toolbar, live split preview and C# syntax highlighting.
- Each `## ` heading becomes a step: the reader shows one step at a time with progress, or all steps on one page.
- Filter by difficulty and module, search, sort.
- Bookmarks, "Mark as complete" (feeds the analytics), threaded discussion (comments) per tutorial.

### Profiles
`/u/:username` shows bio, GitHub link, games, tutorials and totals. Owners edit their profile in place and also see
their pending/rejected games there.

### Engine changelog (GitHub sync)
The admin dashboard shows the changelog and a **Sync now** button. The server can pull it from GitHub three ways:
1. **Manual**: an admin presses *Sync now*.
2. **Scheduled**: every `GITHUB_SYNC_INTERVAL_MINUTES` (default 60).
3. **Webhook**: GitHub calls `POST /api/changelog/webhook` on every release or push (signature-verified), so a new
   release shows up within seconds.

It reads **GitHub Releases** (tag, title, release notes in Markdown). If the repo has no releases yet it falls back to
recent commits (`GITHUB_SYNC_MODE=auto`). Synced entries update if the release is edited on GitHub; admins can hide,
edit or delete any entry and still write notes by hand.

### Analytics dashboard
Public page with: totals, **downloads per day** by platform (14/30/90 days), **most downloaded games**,
**most-used engine modules** across community games (or all games), and **tutorial views vs completions**.
Every chart has a *Table* view for accessibility.

---

## Run it locally

Requirements: Node.js 18+ and PostgreSQL 14+ (or Docker).

```bash
# 1. Database (skip if you already have Postgres running)
docker compose up -d            # Postgres on localhost:5432, user/password/db = soulmate

# 2. API
cd server
cp .env.example .env            # then set JWT_SECRET (and GITHUB_REPO if you want sync)
npm install
npm run db:reset                # creates tables + seed data
npm run dev                     # http://localhost:5000

# 3. Website (new terminal)
cd client
cp .env.example .env            # VITE_API_URL=http://localhost:5000
npm install
npm run dev                     # http://localhost:5173
```

### Seed accounts

| Account | Login | Password |
|---|---|---|
| Core team (admins) | `volkanzeki`, `denizkilicoglu`, `berksonmezates`, `ardagonuldinc`, `alarakilicarslan` | `SEED_ADMIN_PASSWORD` from `.env` (default `ChangeMe123!`) |

The seed creates the engine modules, the core team, the six official demos (Nimecraft and Flappy Bird by Volkan,
Rocket Game by Arda, Ordinary Life by Alara, Snake by Deniz, Clicker Game by Berk), the starter tutorials and the
changelog. Downloads, reviews, comments and community games start empty and fill up as people use the site.
To try the developer role, register a new account.

### Scripts (server)
| | |
|---|---|
| `npm run dev` | API with auto-restart |
| `npm run db:migrate` | create missing tables (also runs automatically on server start) |
| `npm run db:seed` | seed an empty database |
| `npm run db:reset` | **drop everything**, recreate, seed |
| `npm test` | API tests. Uses `TEST_DATABASE_URL` (default `postgres://soulmate:soulmate@localhost:5432/soulmate_test`), which it wipes |

---

## Folder structure

```
soulmate-web/
├── client/                    React + Tailwind SPA
│   └── src/
│       ├── components/        layout/, games/, tutorials/, home/, ui/ (shared pieces)
│       ├── context/           AuthContext (JWT session), ToastContext
│       ├── hooks/             useAsync, useDebounce, useModules
│       ├── pages/             one file per route; pages/admin/ for the dashboard tabs
│       ├── services/          api.js (fetch wrapper) + one service per resource
│       └── utils/             formatting, markdown step splitting
├── server/                    Express REST API
│   ├── config/                env.js (all env vars), db.js (pg pool, transactions)
│   ├── db/                    schema.sql, migrate.js, seed.js
│   ├── models/                all SQL lives here
│   ├── controllers/           request handling, ownership checks
│   ├── routes/                URL → middleware → controller
│   ├── middleware/            auth (JWT, roles), validate (Zod), upload, errors
│   ├── validators/            Zod schemas for every body/query
│   ├── services/              GitHub client, changelog sync + scheduler + webhook verification
│   └── tests/                 API tests
├── docs/                      ARCHITECTURE.md, API.md
└── docker-compose.yml         local Postgres
```
