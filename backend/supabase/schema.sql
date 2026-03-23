-- ═══════════════════════════════════════════════════════════════
--  Pi-Mathematics CBC Academy — Supabase Database Schema
--  Run this in Supabase SQL Editor (Dashboard → SQL Editor → New query)
-- ═══════════════════════════════════════════════════════════════

-- Enable required extensions
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";
CREATE EXTENSION IF NOT EXISTS "vector";          -- for Aluga 2.0 RAG
CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- ─────────────────────────────────────────────────────────────────
--  USERS
-- ─────────────────────────────────────────────────────────────────
CREATE TABLE users (
  id              UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  email           TEXT UNIQUE NOT NULL,
  password_hash   TEXT NOT NULL,
  full_name       TEXT NOT NULL,
  role            TEXT NOT NULL CHECK (role IN ('student', 'teacher', 'admin')),

  -- Student fields
  level           TEXT CHECK (level IN ('olevel', 'alevel')),
  class           TEXT CHECK (class IN ('s1','s2','s3','s4','s5','s6')),
  subject         TEXT CHECK (subject IN ('principal','applied','subsidiary')),

  -- Subscription
  plan            TEXT NOT NULL DEFAULT 'trial'
                  CHECK (plan IN ('guest','trial','weekly','monthly','pro')),
  trial_start     TIMESTAMPTZ DEFAULT NOW(),
  plan_expires    TIMESTAMPTZ,
  ai_questions_used   INTEGER DEFAULT 0,
  ai_questions_limit  INTEGER DEFAULT 50,     -- 50 for trial, 200 weekly, unlimited monthly

  -- Meta
  initials        TEXT,
  created_at      TIMESTAMPTZ DEFAULT NOW(),
  updated_at      TIMESTAMPTZ DEFAULT NOW(),
  last_login      TIMESTAMPTZ,
  is_active       BOOLEAN DEFAULT TRUE
);

CREATE INDEX idx_users_email ON users(email);
CREATE INDEX idx_users_class ON users(class);
CREATE INDEX idx_users_plan ON users(plan);

-- ─────────────────────────────────────────────────────────────────
--  GUEST SESSIONS (48-hour previews — no account required)
-- ─────────────────────────────────────────────────────────────────
CREATE TABLE guest_sessions (
  id              UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  session_token   TEXT UNIQUE NOT NULL,
  ip_address      TEXT,
  ai_used         INTEGER DEFAULT 0,
  ai_limit        INTEGER DEFAULT 5,
  created_at      TIMESTAMPTZ DEFAULT NOW(),
  expires_at      TIMESTAMPTZ DEFAULT NOW() + INTERVAL '48 hours'
);

CREATE INDEX idx_guest_token ON guest_sessions(session_token);
CREATE INDEX idx_guest_expires ON guest_sessions(expires_at);

-- ─────────────────────────────────────────────────────────────────
--  CONTENT (videos, notes, assignments, past papers)
-- ─────────────────────────────────────────────────────────────────
CREATE TABLE content (
  id              UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  teacher_id      UUID REFERENCES users(id) ON DELETE SET NULL,
  type            TEXT NOT NULL CHECK (type IN ('video','notes','assignment','past_paper')),
  title           TEXT NOT NULL,
  description     TEXT,

  -- Curriculum location
  level           TEXT NOT NULL CHECK (level IN ('olevel','alevel')),
  class           TEXT NOT NULL,
  subject         TEXT,
  topic_id        TEXT NOT NULL,       -- e.g. 's5t5' matches syllabus
  term            TEXT,                -- 'Term 1', 'Term 2', 'Term 3'

  -- File / URL
  video_url       TEXT,                -- YouTube / Vimeo URL
  file_path       TEXT,                -- Supabase Storage path for PDFs
  file_size_kb    INTEGER,
  duration_mins   INTEGER,             -- For videos
  page_count      INTEGER,             -- For PDFs

  -- Access
  is_published    BOOLEAN DEFAULT FALSE,
  allowed_classes TEXT[],              -- Restrict to specific classes if needed

  -- Meta
  view_count      INTEGER DEFAULT 0,
  download_count  INTEGER DEFAULT 0,
  created_at      TIMESTAMPTZ DEFAULT NOW(),
  updated_at      TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX idx_content_topic ON content(topic_id);
CREATE INDEX idx_content_class ON content(class);
CREATE INDEX idx_content_type ON content(type);
CREATE INDEX idx_content_published ON content(is_published);

-- ─────────────────────────────────────────────────────────────────
--  OFFLINE DOWNLOADS (46-hour sessions)
-- ─────────────────────────────────────────────────────────────────
CREATE TABLE offline_downloads (
  id              UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id         UUID REFERENCES users(id) ON DELETE CASCADE,
  content_id      UUID REFERENCES content(id) ON DELETE CASCADE,
  downloaded_at   TIMESTAMPTZ DEFAULT NOW(),
  expires_at      TIMESTAMPTZ DEFAULT NOW() + INTERVAL '46 hours',
  UNIQUE(user_id, content_id)
);

CREATE INDEX idx_offline_user ON offline_downloads(user_id);
CREATE INDEX idx_offline_expires ON offline_downloads(expires_at);

-- ─────────────────────────────────────────────────────────────────
--  CLASS DISCUSSION GROUPS
-- ─────────────────────────────────────────────────────────────────
CREATE TABLE discussion_groups (
  id              UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  class           TEXT NOT NULL,       -- 's5p', 's6p', 's4', etc.
  label           TEXT NOT NULL,       -- 'S5 Principal', 'S6 Applied'
  max_members     INTEGER DEFAULT 120,
  current_count   INTEGER DEFAULT 0,
  academic_year   INTEGER DEFAULT EXTRACT(YEAR FROM NOW())::INTEGER,
  is_active       BOOLEAN DEFAULT TRUE,
  created_at      TIMESTAMPTZ DEFAULT NOW()
);

INSERT INTO discussion_groups (class, label) VALUES
  ('s5p', 'S5 Principal'),
  ('s5a', 'S5 Applied'),
  ('s5s', 'S5 Subsidiary'),
  ('s6p', 'S6 Principal'),
  ('s6a', 'S6 Applied'),
  ('s6s', 'S6 Subsidiary'),
  ('s4',  'S4 O-Level'),
  ('s3',  'S3 O-Level'),
  ('s2',  'S2 O-Level'),
  ('s1',  'S1 O-Level');

-- ─────────────────────────────────────────────────────────────────
--  DISCUSSION POSTS
-- ─────────────────────────────────────────────────────────────────
CREATE TABLE discussion_posts (
  id              UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  group_id        UUID REFERENCES discussion_groups(id) ON DELETE CASCADE,
  author_id       UUID REFERENCES users(id) ON DELETE SET NULL,
  text            TEXT,
  image_path      TEXT,                -- Supabase Storage path for photo
  likes           INTEGER DEFAULT 0,
  is_pinned       BOOLEAN DEFAULT FALSE,
  is_flagged      BOOLEAN DEFAULT FALSE,
  tags            TEXT[],
  topic_ref       TEXT,                -- e.g. 's5t5' — which topic this relates to
  created_at      TIMESTAMPTZ DEFAULT NOW(),
  updated_at      TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX idx_posts_group ON discussion_posts(group_id);
CREATE INDEX idx_posts_author ON discussion_posts(author_id);
CREATE INDEX idx_posts_created ON discussion_posts(created_at DESC);

-- ─────────────────────────────────────────────────────────────────
--  DISCUSSION REPLIES
-- ─────────────────────────────────────────────────────────────────
CREATE TABLE discussion_replies (
  id              UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  post_id         UUID REFERENCES discussion_posts(id) ON DELETE CASCADE,
  author_id       UUID REFERENCES users(id) ON DELETE SET NULL,
  text            TEXT NOT NULL,
  is_ai           BOOLEAN DEFAULT FALSE,   -- TRUE = Aluga 2.0 auto-reply
  image_path      TEXT,
  created_at      TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX idx_replies_post ON discussion_replies(post_id);

-- ─────────────────────────────────────────────────────────────────
--  ALUGA 2.0 CHAT HISTORY
-- ─────────────────────────────────────────────────────────────────
CREATE TABLE aluga_sessions (
  id              UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id         UUID REFERENCES users(id) ON DELETE CASCADE,
  topic_context   TEXT,                -- Which topic they were studying
  messages        JSONB NOT NULL DEFAULT '[]',
  question_count  INTEGER DEFAULT 0,
  created_at      TIMESTAMPTZ DEFAULT NOW(),
  updated_at      TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE aluga_messages (
  id              UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  session_id      UUID REFERENCES aluga_sessions(id) ON DELETE CASCADE,
  user_id         UUID REFERENCES users(id) ON DELETE CASCADE,
  role            TEXT NOT NULL CHECK (role IN ('user','assistant')),
  content         TEXT NOT NULL,
  has_image       BOOLEAN DEFAULT FALSE,
  image_path      TEXT,
  tokens_used     INTEGER,
  created_at      TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX idx_aluga_user ON aluga_messages(user_id);
CREATE INDEX idx_aluga_session ON aluga_messages(session_id);

-- ─────────────────────────────────────────────────────────────────
--  ALUGA RAG KNOWLEDGE BASE (pgvector)
-- ─────────────────────────────────────────────────────────────────
CREATE TABLE knowledge_chunks (
  id              UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  source_type     TEXT NOT NULL CHECK (source_type IN ('teacher_notes','discussion','assignment','past_paper')),
  source_id       UUID,                -- References content.id or discussion_posts.id
  topic_id        TEXT,                -- e.g. 's5t5' for Trigonometry
  class           TEXT,
  content_text    TEXT NOT NULL,       -- The raw chunk text (max ~500 tokens)
  question        TEXT,                -- If Q&A pair, the question
  answer          TEXT,                -- If Q&A pair, the answer
  embedding       vector(1536),        -- OpenAI text-embedding-3-small dimension
  quality_score   INTEGER DEFAULT 0 CHECK (quality_score BETWEEN 0 AND 100),
  status          TEXT DEFAULT 'pending' CHECK (status IN ('pending','approved','rejected')),
  approved_by     UUID REFERENCES users(id),
  approved_at     TIMESTAMPTZ,
  created_at      TIMESTAMPTZ DEFAULT NOW()
);

-- Vector similarity search index (cosine distance)
CREATE INDEX idx_knowledge_embedding ON knowledge_chunks
  USING ivfflat (embedding vector_cosine_ops) WITH (lists = 100);
CREATE INDEX idx_knowledge_topic ON knowledge_chunks(topic_id);
CREATE INDEX idx_knowledge_status ON knowledge_chunks(status);

-- ─────────────────────────────────────────────────────────────────
--  QUESTION PAPERS & ASSIGNMENTS
-- ─────────────────────────────────────────────────────────────────
CREATE TABLE question_papers (
  id              UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  teacher_id      UUID REFERENCES users(id) ON DELETE SET NULL,
  title           TEXT NOT NULL,
  level           TEXT NOT NULL,
  class           TEXT NOT NULL,
  subject         TEXT,
  time_allowed    TEXT,
  instructions    TEXT,
  questions       JSONB NOT NULL DEFAULT '[]',   -- [{text, marks, type}]
  total_marks     INTEGER DEFAULT 0,
  is_published    BOOLEAN DEFAULT FALSE,
  due_date        TIMESTAMPTZ,
  created_at      TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE student_submissions (
  id              UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  paper_id        UUID REFERENCES question_papers(id) ON DELETE CASCADE,
  student_id      UUID REFERENCES users(id) ON DELETE CASCADE,
  answers         JSONB NOT NULL DEFAULT '[]',
  score           NUMERIC(5,2),
  percentage      NUMERIC(5,2),
  submitted_at    TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE(paper_id, student_id)
);

-- ─────────────────────────────────────────────────────────────────
--  SUBSCRIPTIONS & PAYMENTS
-- ─────────────────────────────────────────────────────────────────
CREATE TABLE subscriptions (
  id              UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id         UUID REFERENCES users(id) ON DELETE CASCADE,
  plan            TEXT NOT NULL CHECK (plan IN ('weekly','monthly')),
  amount_ugx      INTEGER NOT NULL,
  phone_number    TEXT NOT NULL,       -- MTN/Airtel number
  provider        TEXT NOT NULL CHECK (provider IN ('mtn','airtel')),
  status          TEXT DEFAULT 'pending' CHECK (status IN ('pending','paid','failed','cancelled')),
  transaction_id  TEXT,                -- From MTN/Airtel API
  external_ref    TEXT,                -- Our reference sent to provider
  starts_at       TIMESTAMPTZ,
  expires_at      TIMESTAMPTZ,
  created_at      TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX idx_subs_user ON subscriptions(user_id);
CREATE INDEX idx_subs_status ON subscriptions(status);
CREATE INDEX idx_subs_expires ON subscriptions(expires_at);

-- ─────────────────────────────────────────────────────────────────
--  PROMOTION HISTORY (auto-promotion audit trail)
-- ─────────────────────────────────────────────────────────────────
CREATE TABLE promotion_events (
  id              UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  from_class      TEXT NOT NULL,
  to_class        TEXT NOT NULL,
  from_year       INTEGER NOT NULL,
  to_year         INTEGER NOT NULL,
  student_count   INTEGER NOT NULL,
  promoted_by     UUID REFERENCES users(id),
  promoted_at     TIMESTAMPTZ DEFAULT NOW()
);

-- ─────────────────────────────────────────────────────────────────
--  PROGRESS TRACKING
-- ─────────────────────────────────────────────────────────────────
CREATE TABLE topic_progress (
  id              UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id         UUID REFERENCES users(id) ON DELETE CASCADE,
  topic_id        TEXT NOT NULL,
  videos_watched  INTEGER DEFAULT 0,
  notes_read      INTEGER DEFAULT 0,
  assignments_done INTEGER DEFAULT 0,
  completion_pct  NUMERIC(5,2) DEFAULT 0,
  last_activity   TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE(user_id, topic_id)
);

-- ─────────────────────────────────────────────────────────────────
--  HELPER FUNCTIONS
-- ─────────────────────────────────────────────────────────────────

-- Auto-update updated_at timestamp
CREATE OR REPLACE FUNCTION update_updated_at()
RETURNS TRIGGER AS $$
BEGIN NEW.updated_at = NOW(); RETURN NEW; END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER trg_users_updated BEFORE UPDATE ON users
  FOR EACH ROW EXECUTE FUNCTION update_updated_at();
CREATE TRIGGER trg_content_updated BEFORE UPDATE ON content
  FOR EACH ROW EXECUTE FUNCTION update_updated_at();
CREATE TRIGGER trg_posts_updated BEFORE UPDATE ON discussion_posts
  FOR EACH ROW EXECUTE FUNCTION update_updated_at();

-- Semantic search function for Aluga RAG
CREATE OR REPLACE FUNCTION search_knowledge(
  query_embedding vector(1536),
  topic_filter    TEXT DEFAULT NULL,
  match_count     INTEGER DEFAULT 5,
  similarity_threshold FLOAT DEFAULT 0.75
)
RETURNS TABLE (
  id          UUID,
  content_text TEXT,
  question    TEXT,
  answer      TEXT,
  topic_id    TEXT,
  similarity  FLOAT
) AS $$
BEGIN
  RETURN QUERY
  SELECT
    kc.id,
    kc.content_text,
    kc.question,
    kc.answer,
    kc.topic_id,
    1 - (kc.embedding <=> query_embedding) AS similarity
  FROM knowledge_chunks kc
  WHERE kc.status = 'approved'
    AND (topic_filter IS NULL OR kc.topic_id = topic_filter)
    AND 1 - (kc.embedding <=> query_embedding) > similarity_threshold
  ORDER BY kc.embedding <=> query_embedding
  LIMIT match_count;
END;
$$ LANGUAGE plpgsql;
