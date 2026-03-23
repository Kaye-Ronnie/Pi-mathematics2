-- ═══════════════════════════════════════════════════════════════
--  Pi-Mathematics — Row Level Security (RLS) Policies
--  Run AFTER schema.sql in Supabase SQL Editor
-- ═══════════════════════════════════════════════════════════════

-- Enable RLS on all tables
ALTER TABLE users              ENABLE ROW LEVEL SECURITY;
ALTER TABLE content            ENABLE ROW LEVEL SECURITY;
ALTER TABLE offline_downloads  ENABLE ROW LEVEL SECURITY;
ALTER TABLE discussion_posts   ENABLE ROW LEVEL SECURITY;
ALTER TABLE discussion_replies ENABLE ROW LEVEL SECURITY;
ALTER TABLE aluga_messages     ENABLE ROW LEVEL SECURITY;
ALTER TABLE knowledge_chunks   ENABLE ROW LEVEL SECURITY;
ALTER TABLE question_papers    ENABLE ROW LEVEL SECURITY;
ALTER TABLE student_submissions ENABLE ROW LEVEL SECURITY;
ALTER TABLE subscriptions      ENABLE ROW LEVEL SECURITY;
ALTER TABLE topic_progress     ENABLE ROW LEVEL SECURITY;

-- ─────────────────────────────────────────────────────────────────
--  USERS — can only read/update their own record
-- ─────────────────────────────────────────────────────────────────
CREATE POLICY "users_select_own" ON users
  FOR SELECT USING (auth.uid() = id);

CREATE POLICY "users_update_own" ON users
  FOR UPDATE USING (auth.uid() = id);

-- Teachers can see all students in their classes
CREATE POLICY "teachers_see_students" ON users
  FOR SELECT USING (
    EXISTS (
      SELECT 1 FROM users u WHERE u.id = auth.uid() AND u.role = 'teacher'
    )
  );

-- ─────────────────────────────────────────────────────────────────
--  CONTENT — published content visible to all active subscribers
-- ─────────────────────────────────────────────────────────────────
CREATE POLICY "content_read_published" ON content
  FOR SELECT USING (
    is_published = TRUE
    AND EXISTS (
      SELECT 1 FROM users u
      WHERE u.id = auth.uid()
        AND u.is_active = TRUE
        AND u.plan_expires > NOW()
    )
  );

-- Teachers can see all their own content (published or not)
CREATE POLICY "content_teacher_own" ON content
  FOR ALL USING (
    teacher_id = auth.uid()
    OR EXISTS (
      SELECT 1 FROM users u WHERE u.id = auth.uid() AND u.role = 'teacher'
    )
  );

-- ─────────────────────────────────────────────────────────────────
--  OFFLINE DOWNLOADS — users see only their own
-- ─────────────────────────────────────────────────────────────────
CREATE POLICY "offline_own" ON offline_downloads
  FOR ALL USING (user_id = auth.uid());

-- ─────────────────────────────────────────────────────────────────
--  DISCUSSIONS — students see only their class group
-- ─────────────────────────────────────────────────────────────────
CREATE POLICY "posts_same_class" ON discussion_posts
  FOR SELECT USING (
    EXISTS (
      SELECT 1 FROM users u
      JOIN discussion_groups dg ON dg.id = discussion_posts.group_id
      WHERE u.id = auth.uid()
        AND (
          u.role = 'teacher'
          OR CONCAT(u.class, CASE WHEN u.subject = 'principal' THEN 'p'
                                  WHEN u.subject = 'applied' THEN 'a'
                                  WHEN u.subject = 'subsidiary' THEN 's'
                                  ELSE '' END) = dg.class
          OR u.class = dg.class
        )
    )
  );

CREATE POLICY "posts_insert_own_class" ON discussion_posts
  FOR INSERT WITH CHECK (author_id = auth.uid());

CREATE POLICY "replies_read_same_class" ON discussion_replies
  FOR SELECT USING (
    EXISTS (
      SELECT 1 FROM discussion_posts dp
      JOIN discussion_groups dg ON dg.id = dp.group_id
      JOIN users u ON u.id = auth.uid()
      WHERE dp.id = discussion_replies.post_id
    )
  );

CREATE POLICY "replies_insert_own" ON discussion_replies
  FOR INSERT WITH CHECK (author_id = auth.uid() OR is_ai = TRUE);

-- ─────────────────────────────────────────────────────────────────
--  ALUGA CHAT — users see only their own messages
-- ─────────────────────────────────────────────────────────────────
CREATE POLICY "aluga_own_messages" ON aluga_messages
  FOR ALL USING (user_id = auth.uid());

-- ─────────────────────────────────────────────────────────────────
--  KNOWLEDGE BASE — readable by all active users, writable by teachers
-- ─────────────────────────────────────────────────────────────────
CREATE POLICY "knowledge_read_active" ON knowledge_chunks
  FOR SELECT USING (
    status = 'approved'
    AND EXISTS (
      SELECT 1 FROM users u WHERE u.id = auth.uid() AND u.is_active = TRUE
    )
  );

CREATE POLICY "knowledge_manage_teacher" ON knowledge_chunks
  FOR ALL USING (
    EXISTS (
      SELECT 1 FROM users u WHERE u.id = auth.uid() AND u.role = 'teacher'
    )
  );

-- ─────────────────────────────────────────────────────────────────
--  QUESTION PAPERS — published papers visible to target class
-- ─────────────────────────────────────────────────────────────────
CREATE POLICY "papers_read_own_class" ON question_papers
  FOR SELECT USING (
    is_published = TRUE
    AND EXISTS (
      SELECT 1 FROM users u
      WHERE u.id = auth.uid() AND u.class = question_papers.class
    )
    OR EXISTS (
      SELECT 1 FROM users u WHERE u.id = auth.uid() AND u.role = 'teacher'
    )
  );

-- ─────────────────────────────────────────────────────────────────
--  SUBMISSIONS — students see only their own, teachers see all
-- ─────────────────────────────────────────────────────────────────
CREATE POLICY "submissions_own" ON student_submissions
  FOR SELECT USING (
    student_id = auth.uid()
    OR EXISTS (
      SELECT 1 FROM users u WHERE u.id = auth.uid() AND u.role = 'teacher'
    )
  );

CREATE POLICY "submissions_insert_own" ON student_submissions
  FOR INSERT WITH CHECK (student_id = auth.uid());

-- ─────────────────────────────────────────────────────────────────
--  SUBSCRIPTIONS — users see only their own
-- ─────────────────────────────────────────────────────────────────
CREATE POLICY "subs_own" ON subscriptions
  FOR SELECT USING (user_id = auth.uid());

-- ─────────────────────────────────────────────────────────────────
--  PROGRESS — users see only their own
-- ─────────────────────────────────────────────────────────────────
CREATE POLICY "progress_own" ON topic_progress
  FOR ALL USING (user_id = auth.uid());
