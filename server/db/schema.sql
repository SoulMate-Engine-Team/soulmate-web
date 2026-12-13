-- Soul-Mate Portal database schema (PostgreSQL 14+)
-- Run with: npm run db:migrate   (or npm run db:reset to drop everything first)

CREATE TABLE IF NOT EXISTS users (
  id             SERIAL PRIMARY KEY,
  username       VARCHAR(32)  NOT NULL UNIQUE,
  email          VARCHAR(255) NOT NULL UNIQUE,
  password_hash  TEXT         NOT NULL,
  display_name   VARCHAR(80)  NOT NULL,
  role           VARCHAR(16)  NOT NULL DEFAULT 'developer'
                 CHECK (role IN ('developer', 'admin')),
  bio            TEXT         NOT NULL DEFAULT '',
  github_url     TEXT,
  created_at     TIMESTAMPTZ  NOT NULL DEFAULT now()
);

-- Engine modules a game or tutorial can declare it uses (RendererModule, InputModule, ...)
CREATE TABLE IF NOT EXISTS engine_modules (
  id           SERIAL PRIMARY KEY,
  slug         VARCHAR(48) NOT NULL UNIQUE,
  name         VARCHAR(80) NOT NULL,
  category     VARCHAR(32) NOT NULL,
  description  TEXT        NOT NULL DEFAULT ''
);

-- Uploaded cover images are stored in the database so the app runs on hosts with no persistent disk
CREATE TABLE IF NOT EXISTS images (
  id          SERIAL PRIMARY KEY,
  owner_id    INTEGER REFERENCES users(id) ON DELETE SET NULL,
  mime_type   VARCHAR(64) NOT NULL,
  byte_size   INTEGER     NOT NULL,
  data        BYTEA       NOT NULL,
  created_at  TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS games (
  id                 SERIAL PRIMARY KEY,
  author_id          INTEGER      NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  title              VARCHAR(100) NOT NULL,
  tagline            VARCHAR(160) NOT NULL DEFAULT '',
  description        TEXT         NOT NULL DEFAULT '',
  cover_image_id     INTEGER      REFERENCES images(id) ON DELETE SET NULL,
  cover_image_url    TEXT,
  github_url         TEXT,
  windows_url        TEXT,
  linux_url          TEXT,
  video_url          TEXT,
  version            VARCHAR(32)  NOT NULL DEFAULT '1.0.0',
  status             VARCHAR(16)  NOT NULL DEFAULT 'pending'
                     CHECK (status IN ('pending', 'approved', 'featured', 'rejected')),
  rejection_reason   TEXT,
  is_official        BOOLEAN      NOT NULL DEFAULT false,
  download_count     INTEGER      NOT NULL DEFAULT 0,
  view_count         INTEGER      NOT NULL DEFAULT 0,
  created_at         TIMESTAMPTZ  NOT NULL DEFAULT now(),
  updated_at         TIMESTAMPTZ  NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS games_status_idx ON games(status);
CREATE INDEX IF NOT EXISTS games_author_idx ON games(author_id);

CREATE TABLE IF NOT EXISTS game_modules (
  game_id    INTEGER NOT NULL REFERENCES games(id) ON DELETE CASCADE,
  module_id  INTEGER NOT NULL REFERENCES engine_modules(id) ON DELETE CASCADE,
  PRIMARY KEY (game_id, module_id)
);

-- One row per binary download, so the analytics page can chart downloads over time
CREATE TABLE IF NOT EXISTS download_events (
  id          SERIAL PRIMARY KEY,
  game_id     INTEGER     NOT NULL REFERENCES games(id) ON DELETE CASCADE,
  platform    VARCHAR(16) NOT NULL CHECK (platform IN ('windows', 'linux')),
  created_at  TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS download_events_game_idx ON download_events(game_id, created_at);

CREATE TABLE IF NOT EXISTS reviews (
  id          SERIAL PRIMARY KEY,
  game_id     INTEGER     NOT NULL REFERENCES games(id) ON DELETE CASCADE,
  user_id     INTEGER     NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  rating      SMALLINT    NOT NULL CHECK (rating BETWEEN 1 AND 5),
  body        TEXT        NOT NULL DEFAULT '',
  created_at  TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at  TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (game_id, user_id)
);

CREATE TABLE IF NOT EXISTS favorites (
  user_id     INTEGER     NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  game_id     INTEGER     NOT NULL REFERENCES games(id) ON DELETE CASCADE,
  created_at  TIMESTAMPTZ NOT NULL DEFAULT now(),
  PRIMARY KEY (user_id, game_id)
);

CREATE TABLE IF NOT EXISTS tutorials (
  id                 SERIAL PRIMARY KEY,
  author_id          INTEGER      NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  title              VARCHAR(140) NOT NULL,
  summary            VARCHAR(280) NOT NULL DEFAULT '',
  content            TEXT         NOT NULL,
  difficulty         VARCHAR(16)  NOT NULL
                     CHECK (difficulty IN ('beginner', 'intermediate', 'advanced')),
  estimated_minutes  INTEGER      NOT NULL DEFAULT 15,
  view_count         INTEGER      NOT NULL DEFAULT 0,
  created_at         TIMESTAMPTZ  NOT NULL DEFAULT now(),
  updated_at         TIMESTAMPTZ  NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS tutorial_modules (
  tutorial_id  INTEGER NOT NULL REFERENCES tutorials(id) ON DELETE CASCADE,
  module_id    INTEGER NOT NULL REFERENCES engine_modules(id) ON DELETE CASCADE,
  PRIMARY KEY (tutorial_id, module_id)
);

CREATE TABLE IF NOT EXISTS bookmarks (
  user_id      INTEGER     NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  tutorial_id  INTEGER     NOT NULL REFERENCES tutorials(id) ON DELETE CASCADE,
  created_at   TIMESTAMPTZ NOT NULL DEFAULT now(),
  PRIMARY KEY (user_id, tutorial_id)
);

CREATE TABLE IF NOT EXISTS tutorial_completions (
  user_id       INTEGER     NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  tutorial_id   INTEGER     NOT NULL REFERENCES tutorials(id) ON DELETE CASCADE,
  completed_at  TIMESTAMPTZ NOT NULL DEFAULT now(),
  PRIMARY KEY (user_id, tutorial_id)
);

CREATE TABLE IF NOT EXISTS comments (
  id           SERIAL PRIMARY KEY,
  tutorial_id  INTEGER     NOT NULL REFERENCES tutorials(id) ON DELETE CASCADE,
  user_id      INTEGER     NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  body         TEXT        NOT NULL,
  created_at   TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at   TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS comments_tutorial_idx ON comments(tutorial_id, created_at);

-- Engine changelog. Entries are written by admins or pulled from GitHub releases/commits.
CREATE TABLE IF NOT EXISTS changelog_entries (
  id            SERIAL PRIMARY KEY,
  version       VARCHAR(64)  NOT NULL,
  title         VARCHAR(200) NOT NULL,
  body          TEXT         NOT NULL DEFAULT '',
  release_date  DATE         NOT NULL DEFAULT CURRENT_DATE,
  source        VARCHAR(16)  NOT NULL DEFAULT 'manual'
                CHECK (source IN ('manual', 'github-release', 'github-commit')),
  external_id   VARCHAR(80)  UNIQUE,
  url           TEXT,
  is_published  BOOLEAN      NOT NULL DEFAULT true,
  created_by    INTEGER      REFERENCES users(id) ON DELETE SET NULL,
  created_at    TIMESTAMPTZ  NOT NULL DEFAULT now(),
  updated_at    TIMESTAMPTZ  NOT NULL DEFAULT now()
);

-- Log of every GitHub sync, shown on the admin dashboard
CREATE TABLE IF NOT EXISTS sync_runs (
  id            SERIAL PRIMARY KEY,
  trigger       VARCHAR(16) NOT NULL CHECK (trigger IN ('manual', 'schedule', 'webhook')),
  status        VARCHAR(16) NOT NULL CHECK (status IN ('success', 'error')),
  added_count   INTEGER     NOT NULL DEFAULT 0,
  updated_count INTEGER     NOT NULL DEFAULT 0,
  message       TEXT        NOT NULL DEFAULT '',
  created_at    TIMESTAMPTZ NOT NULL DEFAULT now()
);
