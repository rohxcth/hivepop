-- ─── Feedback table ───────────────────────────────────────────────────────────

CREATE TABLE IF NOT EXISTS feedback (
  id                uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id           uuid NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  hive_id           uuid NOT NULL REFERENCES hives(id) ON DELETE CASCADE,
  overall_rating    integer CHECK (overall_rating BETWEEN 1 AND 5),
  challenges_rating integer CHECK (challenges_rating BETWEEN 1 AND 5),
  team_rating       integer CHECK (team_rating BETWEEN 1 AND 5),
  would_return      text CHECK (would_return IN ('yes', 'maybe', 'no')),
  comments          text,
  created_at        timestamptz NOT NULL DEFAULT now(),
  UNIQUE (user_id, hive_id)
);

ALTER TABLE feedback ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users insert own feedback"
  ON feedback FOR INSERT WITH CHECK (user_id = auth.uid());

CREATE POLICY "Users read own feedback"
  ON feedback FOR SELECT USING (user_id = auth.uid());

CREATE POLICY "Service role reads all feedback"
  ON feedback FOR SELECT USING (auth.role() = 'service_role');

-- ─── Challenge submissions storage bucket ─────────────────────────────────────
-- (bucket created via Supabase dashboard; RLS policy below)

-- ─── Leaderboard view ─────────────────────────────────────────────────────────

CREATE OR REPLACE VIEW leaderboard AS
SELECT
  t.hive_id,
  t.id                                               AS team_id,
  t.name                                             AS team_name,
  COALESCE(SUM(tc.total_points), 0)::integer         AS total_points,
  RANK() OVER (
    PARTITION BY t.hive_id
    ORDER BY COALESCE(SUM(tc.total_points), 0) DESC
  )::integer                                         AS rank
FROM teams t
LEFT JOIN team_challenges tc
  ON tc.team_id = t.id AND tc.status = 'passed'
GROUP BY t.hive_id, t.id, t.name;

-- Allow anyone authenticated to read the leaderboard view
-- (views inherit table RLS; grant select on the view explicitly)
GRANT SELECT ON leaderboard TO authenticated;

-- ─── admin_log metadata column ────────────────────────────────────────────────

ALTER TABLE admin_log
  ADD COLUMN IF NOT EXISTS metadata jsonb;

-- ─── position column on team_challenges (for ordering) ───────────────────────
-- set_items already has position; store it on team_challenges for fast lookup

ALTER TABLE team_challenges
  ADD COLUMN IF NOT EXISTS position integer DEFAULT 0;

-- ─── Storage policy for challenge-submissions bucket ──────────────────────────
-- Run this after creating the bucket in the Supabase dashboard:
--
-- INSERT INTO storage.buckets (id, name, public) VALUES ('challenge-submissions', 'challenge-submissions', false);
--
-- CREATE POLICY "Team members upload submissions"
--   ON storage.objects FOR INSERT
--   WITH CHECK (
--     bucket_id = 'challenge-submissions'
--     AND auth.role() = 'authenticated'
--   );
--
-- CREATE POLICY "Service role reads submissions"
--   ON storage.objects FOR SELECT
--   USING (bucket_id = 'challenge-submissions' AND auth.role() = 'service_role');
