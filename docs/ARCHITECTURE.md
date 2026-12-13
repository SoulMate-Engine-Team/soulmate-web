# Architecture

Material for report sections 3 (Architecture), 5 (Backend: middleware, security) and 6 (Database design).
The diagrams are Mermaid; GitHub renders them directly, and [mermaid.live](https://mermaid.live) exports them as PNG for the report.

## System architecture

```mermaid
flowchart LR
  subgraph Browser
    SPA["React SPA (Vite + Tailwind)<br/>pages · components · services"]
  end
  subgraph Vercel
    Static[Static build<br/>index.html + JS/CSS]
  end
  subgraph Render["Render (Node.js)"]
    API["Express REST API<br/>routes → middleware → controllers → models"]
    Sched[Changelog scheduler]
  end
  DB[(PostgreSQL<br/>Neon)]
  GH[GitHub REST API<br/>engine repository]

  Static -- serves --> SPA
  SPA -- "JSON over HTTPS<br/>Authorization: Bearer JWT" --> API
  API -- "SQL (pg, parameterised)" --> DB
  Sched -- "GET releases / commits" --> GH
  GH -- "webhook (HMAC-SHA256 signed)" --> API
  SPA -. "download link → 302 redirect" .-> Bin[(Game binaries<br/>GitHub release assets)]
```

### Request lifecycle (backend)

```
HTTP request
  → helmet (security headers) → cors (allow-listed origins) → express.json (keeps raw body for webhooks)
  → attachUser           reads the Bearer JWT, loads the user from the DB (role changes apply immediately)
  → router               e.g. routes/gameRoutes.js
      → requireAuth / requireRole('developer','admin')   401 / 403
      → validate(zodSchema)                               400 with per-field details
      → controller       business rules, ownership checks (author or admin)
          → model        SQL with $1 placeholders, transactions for multi-table writes
  → errorHandler         every error becomes { message, details? } JSON with the right status
```

### Frontend structure

| Folder | Responsibility |
|---|---|
| `services/` | `api.js` wraps `fetch`: base URL from `VITE_API_URL`, attaches the JWT, throws `ApiError` with the server's message. One service file per resource (`gameService`, `tutorialService`, ...). |
| `context/` | `AuthContext` keeps the signed-in user, restores the session from the stored token on load, exposes `login/register/logout`. `ToastContext` for notifications. |
| `hooks/` | `useAsync` (loading / error / data / reload, ignores stale responses), `useDebounce` (search boxes), `useModules` (cached module list). |
| `components/layout` | Navbar, footer, `ProtectedRoute` (redirects guests to sign-in, blocks non-admins from `/admin`). |
| `pages/` | One component per route; routes are lazy-loaded (code splitting). |

Data fetching: pages call service functions inside `useAsync`. Filters on the Games and Tutorials pages live in the URL query
string, so they survive refresh and can be shared; text search is debounced (300 ms) before it reaches the API.

## Database design

```mermaid
erDiagram
  USERS ||--o{ GAMES : "authors"
  USERS ||--o{ TUTORIALS : "authors"
  USERS ||--o{ REVIEWS : writes
  USERS ||--o{ COMMENTS : writes
  USERS ||--o{ FAVORITES : has
  USERS ||--o{ BOOKMARKS : has
  USERS ||--o{ TUTORIAL_COMPLETIONS : has
  USERS ||--o{ IMAGES : uploads
  USERS ||--o{ CHANGELOG_ENTRIES : "writes (manual)"
  GAMES ||--o{ GAME_MODULES : uses
  ENGINE_MODULES ||--o{ GAME_MODULES : "used by"
  TUTORIALS ||--o{ TUTORIAL_MODULES : covers
  ENGINE_MODULES ||--o{ TUTORIAL_MODULES : "covered by"
  GAMES ||--o{ REVIEWS : receives
  GAMES ||--o{ FAVORITES : "favourited in"
  GAMES ||--o{ DOWNLOAD_EVENTS : "downloaded"
  GAMES |o--o| IMAGES : "cover"
  TUTORIALS ||--o{ COMMENTS : has
  TUTORIALS ||--o{ BOOKMARKS : "bookmarked in"
  TUTORIALS ||--o{ TUTORIAL_COMPLETIONS : "completed in"

  USERS {
    int id PK
    varchar username UK
    varchar email UK
    text password_hash
    varchar display_name
    varchar role "developer|admin"
    text bio
    text github_url
    timestamptz created_at
  }
  ENGINE_MODULES {
    int id PK
    varchar slug UK
    varchar name
    varchar category
    text description
  }
  GAMES {
    int id PK
    int author_id FK
    varchar title
    varchar tagline
    text description
    int cover_image_id FK
    text github_url
    text windows_url
    text linux_url
    text video_url
    varchar version
    varchar status "pending|approved|featured|rejected"
    text rejection_reason
    bool is_official
    int download_count
    int view_count
    timestamptz created_at
    timestamptz updated_at
  }
  GAME_MODULES {
    int game_id PK, FK
    int module_id PK, FK
  }
  DOWNLOAD_EVENTS {
    int id PK
    int game_id FK
    varchar platform "windows|linux"
    timestamptz created_at
  }
  REVIEWS {
    int id PK
    int game_id FK
    int user_id FK
    smallint rating "1-5"
    text body
    timestamptz updated_at
  }
  FAVORITES {
    int user_id PK, FK
    int game_id PK, FK
    timestamptz created_at
  }
  IMAGES {
    int id PK
    int owner_id FK
    varchar mime_type
    int byte_size
    bytea data
  }
  TUTORIALS {
    int id PK
    int author_id FK
    varchar title
    varchar summary
    text content "markdown"
    varchar difficulty
    int estimated_minutes
    int view_count
    timestamptz updated_at
  }
  TUTORIAL_MODULES {
    int tutorial_id PK, FK
    int module_id PK, FK
  }
  BOOKMARKS {
    int user_id PK, FK
    int tutorial_id PK, FK
    timestamptz created_at
  }
  TUTORIAL_COMPLETIONS {
    int user_id PK, FK
    int tutorial_id PK, FK
    timestamptz completed_at
  }
  COMMENTS {
    int id PK
    int tutorial_id FK
    int user_id FK
    text body
    timestamptz created_at
    timestamptz updated_at
  }
  CHANGELOG_ENTRIES {
    int id PK
    varchar version
    varchar title
    text body
    date release_date
    varchar source "manual|github-release|github-commit"
    varchar external_id UK
    text url
    bool is_published
    int created_by FK
  }
  SYNC_RUNS {
    int id PK
    varchar trigger "manual|schedule|webhook"
    varchar status
    int added_count
    int updated_count
    text message
    timestamptz created_at
  }
```

### Tables

| Table | Purpose and key decisions |
|---|---|
| `users` | One row per account. `role` is `developer` or `admin`; guests have no row. Passwords are bcrypt hashes. |
| `engine_modules` | The engine's opt-in modules (from the SOW). A lookup table instead of free-text tags, so filters and the module-usage chart can't be broken by typos. |
| `games` + `game_modules` | Showcase entries and the many-to-many link to modules. `status` drives moderation; `is_official` marks core-team demos. `download_count` is denormalised for fast sorting. |
| `download_events` | One row per download with platform and time. Powers "downloads per day" and the Windows/Linux split. |
| `reviews` | `UNIQUE(game_id, user_id)` enforces one review per user per game; the API upserts. Average rating is computed in SQL, never stored, so it can't drift. |
| `favorites`, `bookmarks`, `tutorial_completions` | Join tables with composite primary keys, so the same item can't be added twice (`ON CONFLICT DO NOTHING`). |
| `tutorials` + `tutorial_modules` | Markdown content; steps are derived from `## ` headings when displayed. |
| `comments` | Discussion under tutorials. |
| `images` | Uploaded covers stored as `bytea` so the API works on hosts without persistent disks (Render free tier). |
| `changelog_entries` | `external_id` (`release:<id>` / `commit:<sha>`) is unique, so repeated GitHub syncs update instead of duplicating. |
| `sync_runs` | Audit log of every sync, shown on the admin dashboard. |

All foreign keys use `ON DELETE CASCADE` (deleting a game removes its reviews, favourites, downloads) or `SET NULL`
where history should survive (changelog author, image owner).

## Security considerations

| Risk | Mitigation |
|---|---|
| Role spoofing | The draft trusted an `x-user-role` header. Now the role comes only from the database via a signed JWT. A test checks a forged header gets 401. |
| Password storage | bcrypt (cost 10). Login returns the same error for unknown user and wrong password. |
| Brute force | `express-rate-limit` on `/auth/login` and `/auth/register` (20 per 15 min per IP). |
| Editing other people's content | Every update/delete loads the record and checks author or admin (`assertOwnerOrAdmin`). Pending/rejected games return 404 to anyone else. |
| SQL injection | Only parameterised queries (`$1, $2`); sort orders come from a fixed whitelist. |
| Invalid input | Zod schema on every body and query; unknown module slugs rejected; ratings 1–5. |
| XSS | React escapes output; Markdown is rendered by react-markdown, which does not render raw HTML; URLs must be `http(s)` (blocks `javascript:` links). |
| Uploads | PNG/JPEG/WebP/GIF only, 3 MB max; a game can only use an image its author uploaded. |
| Webhook forgery | `X-Hub-Signature-256` HMAC verified with a timing-safe compare. |
| Secrets | All in environment variables (`.env`, never committed). Production refuses to start without `JWT_SECRET`. |
| Headers / CORS | `helmet` security headers; CORS limited to `CLIENT_URL`. |

## Testing

`server/tests/api.test.js` runs 42 tests against the real Express app and a throw-away PostgreSQL database, with a fake GitHub
server so no network is needed. They cover registration and login, role and ownership checks, the moderation workflow, module
filtering, download counting, review upsert and validation, bookmarks and completions, comments moderation, profile privacy,
GitHub sync (drafts skipped, repeat sync adds nothing), webhook signatures and analytics output.

```
cd server && npm test
```

The UI was checked end to end in a real browser (register → submit a game with a cover upload → admin features it → it
appears publicly; write a tutorial → bookmark → step through → mark complete → comment; review and favourite a game).
