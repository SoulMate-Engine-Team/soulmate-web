# REST API

Base URL: `http://localhost:5000/api` locally, `https://<your-api>.onrender.com/api` in production.
All bodies and responses are JSON. Authenticated requests send `Authorization: Bearer <token>`.

Access: **Public** = anyone · **Dev** = any signed-in user · **Owner** = the author or an admin · **Admin** = core maintainers only.

## Auth

| Method | Path | Access | Body / notes |
|---|---|---|---|
| POST | `/auth/register` | Public | `{ username, email, password, displayName? }` → `201 { token, user }` |
| POST | `/auth/login` | Public | `{ login, password }` (login = email or username) → `{ token, user }` |
| GET | `/auth/me` | Dev | current user |
| PUT | `/auth/password` | Dev | `{ currentPassword, newPassword }` |

## Users

| Method | Path | Access | Notes |
|---|---|---|---|
| GET | `/users/:username` | Public | profile + games + tutorials + stats (email and hidden games only for the owner/admin) |
| PUT | `/users/me` | Dev | `{ displayName?, bio?, githubUrl? }` |
| GET | `/users/me/library` | Dev | `{ favorites, bookmarks, completed }` |

## Games

| Method | Path | Access | Notes |
|---|---|---|---|
| GET | `/games` | Public | query: `search`, `modules=A,B` (game must use all), `official=true\|false`, `sort=featured\|downloads\|rating\|newest\|title` |
| GET | `/games/:id` | Public | pending/rejected games: owner and admins only; counts a view |
| POST | `/games` | Dev | developer → `pending`, admin → `approved`; only admins may set `isOfficial` |
| PUT | `/games/:id` | Owner | a rejected game returns to `pending` when its author edits it |
| DELETE | `/games/:id` | Owner | `204` |
| GET | `/games/:id/download?platform=windows\|linux` | Public | records a download, then `302` to the build URL |
| PUT / DELETE | `/games/:id/favorite` | Dev | add / remove favourite |
| GET | `/games/:id/reviews` | Public | |
| POST | `/games/:id/reviews` | Dev | `{ rating: 1-5, body }`; creates (201) or replaces (200) your review; no self-reviews |
| DELETE | `/reviews/:id` | Owner | |
| GET | `/modules` | Public | engine module list |
| POST | `/uploads/images` | Dev | multipart field `image` (PNG/JPEG/WebP/GIF, ≤3 MB) → `{ id, url }` |
| GET | `/images/:id` | Public | image bytes, cached for a year |

Game body:
```json
{
  "title": "Asteroid Drift",
  "tagline": "Dodge rocks in zero gravity.",
  "description": "## About\nMarkdown…",
  "coverImageId": 12,
  "githubUrl": "https://github.com/me/asteroid-drift",
  "windowsUrl": "https://github.com/me/asteroid-drift/releases/download/v1.0/win.zip",
  "linuxUrl": "",
  "videoUrl": "https://youtu.be/xxxxxxxxxxx",
  "version": "1.0.0",
  "modules": ["EngineCore", "InputModule", "RendererModule", "PhysicsModule"]
}
```

Example: `GET /games?modules=PhysicsModule&sort=downloads` (first item)
```json
{
  "id": 3,
  "title": "Rocket Game",
  "tagline": "Pilot a rocket and keep it in the air.",
  "description": "## About\nA 2D arcade game about steering a rocket…",
  "coverUrl": null,
  "githubUrl": "https://github.com/1unaelumen/soulmate-engine",
  "windowsUrl": "https://github.com/1unaelumen/soulmate-engine/releases/latest",
  "linuxUrl": "https://github.com/1unaelumen/soulmate-engine/releases/latest",
  "videoUrl": null,
  "version": "0.4.0",
  "status": "featured",
  "isOfficial": true,
  "downloadCount": 56,
  "viewCount": 188,
  "modules": ["AudioModule", "EngineCore", "InputModule", "MathLibrary", "ModuleManager", "PhysicsModule", "RendererModule", "WindowManager"],
  "rating": 4,
  "reviewCount": 4,
  "isFavorited": false,
  "author": { "id": 2, "username": "denizkilicoglu", "displayName": "Deniz Kılıçoğlu" },
  "createdAt": "2026-12-13T11:22:10.190Z",
  "updatedAt": "2026-12-13T11:22:10.190Z"
}
```

Example review (`POST /games/1/reviews`):
```json
{
  "id": 33, "gameId": 1, "rating": 4, "body": "Nice demo",
  "author": { "id": 10, "username": "flowtester", "displayName": "flowtester" },
  "game": { "id": 1, "title": "Nimecraft" },
  "createdAt": "2026-12-13T11:23:15.571Z", "updatedAt": "2026-12-13T11:23:15.571Z"
}
```

## Tutorials

| Method | Path | Access | Notes |
|---|---|---|---|
| GET | `/tutorials` | Public | query: `search`, `difficulty=beginner\|intermediate\|advanced`, `module`, `sort=difficulty\|popular\|newest\|title` |
| GET | `/tutorials/:id` | Public | includes `content`; counts a view |
| POST | `/tutorials` | Dev | `{ title, summary, content, difficulty, estimatedMinutes, modules }` |
| PUT / DELETE | `/tutorials/:id` | Owner | |
| PUT / DELETE | `/tutorials/:id/bookmark` | Dev | |
| PUT / DELETE | `/tutorials/:id/complete` | Dev | idempotent |
| GET | `/tutorials/:id/comments` | Public | |
| POST | `/tutorials/:id/comments` | Dev | `{ body }` |
| PUT | `/comments/:id` | Author only | `{ body }` |
| DELETE | `/comments/:id` | Owner | |

## Changelog

| Method | Path | Access | Notes |
|---|---|---|---|
| GET | `/changelog` | Public | published entries; admins can add `?all=true` |
| POST | `/changelog` | Admin | `{ version, title, body, releaseDate?, isPublished }` |
| PUT / DELETE | `/changelog/:id` | Admin | |
| POST | `/changelog/sync` | Admin | pulls from GitHub → `{ ok, added, updated, checked, message }` |
| GET | `/changelog/sync/status` | Admin | repo, mode, interval, webhook on/off, last 10 runs |
| POST | `/changelog/webhook` | GitHub | needs a valid `X-Hub-Signature-256`; handles `release` and `push` events |

## Analytics

`GET /analytics?scope=community|all&days=30` (Public)
```json
{
  "scope": "community",
  "days": 30,
  "totals": { "games": 11, "communityGames": 5, "tutorials": 8, "developers": 10, "downloads": 421, "reviews": 33, "completions": 35 },
  "topDownloads": [
    { "id": 6, "title": "Flappy Bird", "isOfficial": true, "downloads": 76, "windows": 47, "linux": 29 }
  ],
  "moduleUsage": [
    { "module": "EngineCore", "name": "Engine core & game loop", "category": "Core", "games": 5 }
  ],
  "tutorialStats": [
    { "id": 2, "title": "Import only what you need", "difficulty": "beginner", "views": 39, "completions": 5, "bookmarks": 2, "completionRate": 13 }
  ],
  "downloadsOverTime": [
    { "date": "2026-12-12", "windows": 11, "linux": 2 },
    { "date": "2026-12-13", "windows": 8, "linux": 4 }
  ]
}
```

## Admin

All require an admin token.

| Method | Path | Notes |
|---|---|---|
| GET | `/admin/summary` | `{ games: { pending, approved, featured, rejected } }` |
| GET | `/admin/games?status=pending` | moderation queue |
| PATCH | `/admin/games/:id/status` | `{ status, reason? }`; `reason` required for `rejected` |
| GET | `/admin/users` | users with game/tutorial counts |
| PATCH | `/admin/users/:id/role` | `{ role: "developer" \| "admin" }`; the last admin can't be demoted |
| GET | `/admin/activity` | latest reviews and comments to moderate |

## Errors

Every error has the same shape:
```json
{ "message": "Sign in to do this" }
```
Validation errors add per-field details:
```json
{
  "message": "title: Too small: expected string to have >=2 characters",
  "details": [
    { "field": "title", "message": "Too small: expected string to have >=2 characters" },
    { "field": "githubUrl", "message": "Must be an http(s) link" }
  ]
}
```

| Status | Meaning |
|---|---|
| 400 | invalid input |
| 401 | not signed in / bad token / bad webhook signature |
| 403 | signed in but not allowed (wrong role, not the author) |
| 404 | not found (also hidden games) |
| 409 | duplicate username or email |
| 413 | image over 3 MB |
| 429 | too many login attempts |
| 502 | GitHub sync failed (message says why) |
