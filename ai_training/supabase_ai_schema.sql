-- ═══════════════════════════════════════════════════════════════
--  Pi-Mathematics — AI Model Storage Schema
--  Run in Supabase SQL Editor → New query
-- ═══════════════════════════════════════════════════════════════

-- Table: stores every trained version of your model
CREATE TABLE IF NOT EXISTS ai_models (
  id               UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  version          TEXT NOT NULL UNIQUE,        -- 'v1.0', 'v1.1', 'v2.0'
  base_model       TEXT NOT NULL DEFAULT 'phi-3.5-mini-instruct',
  adapter_path     TEXT NOT NULL,               -- Supabase Storage path to .zip
  gguf_path        TEXT,                        -- Path to .gguf file for Ollama
  training_samples INTEGER DEFAULT 0,           -- Total Q&A pairs used
  final_loss       FLOAT,                       -- Training loss (lower = better)
  topics_covered   TEXT[] DEFAULT '{}',         -- NCDC topic IDs covered
  description      TEXT,
  is_active        BOOLEAN DEFAULT FALSE,       -- Only one model active at a time
  created_at       TIMESTAMPTZ DEFAULT NOW(),
  activated_at     TIMESTAMPTZ
);

-- Table: every time you re-train, log what changed
CREATE TABLE IF NOT EXISTS ai_training_runs (
  id                UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  model_id          UUID REFERENCES ai_models(id) ON DELETE CASCADE,
  run_date          TIMESTAMPTZ DEFAULT NOW(),
  new_samples       INTEGER DEFAULT 0,          -- New Q&A pairs added this run
  total_samples     INTEGER DEFAULT 0,          -- Total pairs in dataset
  training_loss     FLOAT,
  eval_loss         FLOAT,
  epochs            INTEGER DEFAULT 3,
  base_model_used   TEXT,
  colab_session_id  TEXT,                       -- For tracking Colab runs
  improvement_notes TEXT,
  data_sources      JSONB DEFAULT '{}'          -- Breakdown: {synthetic: 200, real: 85}
);

-- Table: tracks which questions your model answered vs Claude fallback
CREATE TABLE IF NOT EXISTS ai_inference_log (
  id            UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id       UUID REFERENCES users(id) ON DELETE SET NULL,
  model_used    TEXT NOT NULL,                  -- 'pi-math-aluga' or 'claude-*'
  model_version TEXT,
  topic_id      TEXT,
  had_image     BOOLEAN DEFAULT FALSE,
  tokens_used   INTEGER DEFAULT 0,
  cost_ugx      NUMERIC(8,4) DEFAULT 0,
  latency_ms    INTEGER,
  answered_at   TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX idx_inference_model   ON ai_inference_log(model_used);
CREATE INDEX idx_inference_user    ON ai_inference_log(user_id);
CREATE INDEX idx_inference_date    ON ai_inference_log(answered_at DESC);

-- Function: get stats on custom model vs Claude usage
CREATE OR REPLACE FUNCTION get_ai_cost_stats(since_date TIMESTAMPTZ DEFAULT NOW() - INTERVAL '30 days')
RETURNS TABLE (
  model           TEXT,
  total_questions BIGINT,
  total_cost_ugx  NUMERIC,
  avg_cost_ugx    NUMERIC,
  pct_of_total    NUMERIC
) AS $$
BEGIN
  RETURN QUERY
  WITH totals AS (
    SELECT COUNT(*) AS grand_total FROM ai_inference_log WHERE answered_at >= since_date
  )
  SELECT
    il.model_used,
    COUNT(*)::BIGINT AS total_questions,
    SUM(il.cost_ugx)::NUMERIC AS total_cost_ugx,
    AVG(il.cost_ugx)::NUMERIC AS avg_cost_ugx,
    ROUND(COUNT(*) * 100.0 / t.grand_total, 1)::NUMERIC AS pct_of_total
  FROM ai_inference_log il, totals t
  WHERE il.answered_at >= since_date
  GROUP BY il.model_used, t.grand_total
  ORDER BY total_questions DESC;
END;
$$ LANGUAGE plpgsql;

-- Supabase Storage bucket for model files
-- Run in Supabase Dashboard → Storage → New bucket:
-- Name: pi-models
-- Private: YES (model weights are your intellectual property)
-- File size limit: 5000 MB (GGUF files can be 2-3GB)

-- Insert placeholder for first model version (update after training)
-- INSERT INTO ai_models (version, adapter_path, description) VALUES
-- ('v1.0-pending', '', 'First Pi-Mathematics model — training in progress');
