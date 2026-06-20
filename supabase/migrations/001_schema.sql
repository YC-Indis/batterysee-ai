# Supabase Postgres schema (project: wdlikzzeclfbwwwesxcq, region: ap-northeast-1)
# Run in Supabase SQL Editor when migrating off SQLite.

CREATE TABLE IF NOT EXISTS posts (
  id TEXT PRIMARY KEY,
  platform TEXT NOT NULL,
  title TEXT NOT NULL,
  link TEXT NOT NULL UNIQUE,
  author TEXT DEFAULT '',
  published_at TEXT,
  category TEXT DEFAULT '',
  batch TEXT DEFAULT '',
  metrics JSONB DEFAULT '{}',
  level INTEGER DEFAULT 4,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS search_jobs (
  id BIGSERIAL PRIMARY KEY,
  query TEXT NOT NULL,
  category TEXT DEFAULT '',
  platforms JSONB NOT NULL DEFAULT '[]',
  status TEXT DEFAULT 'pending',
  note TEXT DEFAULT '',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS app_settings (
  key TEXT PRIMARY KEY,
  value TEXT NOT NULL,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_posts_platform ON posts(platform);
CREATE INDEX IF NOT EXISTS idx_search_jobs_status ON search_jobs(status);
