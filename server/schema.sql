-- 自建 PostgreSQL（替代飞书 Bitable）
-- 部署在廉价 VPS 即可，n8n HTTP 节点 POST 到此 API 写入

CREATE TABLE IF NOT EXISTS posts (
  id            TEXT PRIMARY KEY,
  platform      TEXT NOT NULL,
  title         TEXT NOT NULL,
  link          TEXT NOT NULL UNIQUE,
  author        TEXT DEFAULT '',
  published_at  TIMESTAMPTZ,
  category      TEXT DEFAULT '',
  batch         TEXT DEFAULT '',
  metrics       JSONB DEFAULT '{}',
  level         SMALLINT DEFAULT 4,
  risk_tags     TEXT[] DEFAULT '{}',
  created_at    TIMESTAMPTZ DEFAULT NOW(),
  updated_at    TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_posts_platform ON posts(platform);
CREATE INDEX IF NOT EXISTS idx_posts_category ON posts(category);
CREATE INDEX IF NOT EXISTS idx_posts_published ON posts(published_at DESC);

-- 知识库同步（供后续 RAG 定时拉取）
CREATE TABLE IF NOT EXISTS ingest_batches (
  id            SERIAL PRIMARY KEY,
  batch         TEXT NOT NULL,
  platform      TEXT,
  count         INT DEFAULT 0,
  status        TEXT DEFAULT 'ok',
  created_at    TIMESTAMPTZ DEFAULT NOW()
);
