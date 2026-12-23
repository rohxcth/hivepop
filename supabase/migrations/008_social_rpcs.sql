-- ─── count_shared_mutuals ─────────────────────────────────────────────────────
-- Returns the number of users who are mutuals with BOTH p_user_a and p_user_b.

CREATE OR REPLACE FUNCTION count_shared_mutuals(p_user_a uuid, p_user_b uuid)
RETURNS integer LANGUAGE sql STABLE SECURITY DEFINER AS $$
  SELECT COUNT(*)::integer
  FROM mutuals m1
  JOIN mutuals m2
    ON m1.user_a = m2.user_a OR m1.user_a = m2.user_b OR m1.user_b = m2.user_a OR m1.user_b = m2.user_b
  WHERE (m1.user_a = p_user_a OR m1.user_b = p_user_a)
    AND (m2.user_a = p_user_b OR m2.user_b = p_user_b)
    AND m1.user_a != m1.user_b
    AND m2.user_a != m2.user_b;
$$;

-- ─── get_follow_suggestions ───────────────────────────────────────────────────
-- Returns people you don't follow yet, ranked by shared mutual connections.
-- Excludes blocked users and yourself.

CREATE OR REPLACE FUNCTION get_follow_suggestions(p_user_id uuid, p_limit integer DEFAULT 20)
RETURNS TABLE (
  id              uuid,
  name            text,
  username        text,
  photo_url       text,
  occupation      text,
  shared_mutuals  integer
) LANGUAGE sql STABLE SECURITY DEFINER AS $$
  WITH my_mutuals AS (
    SELECT CASE WHEN user_a = p_user_id THEN user_b ELSE user_a END AS mutual_id
    FROM mutuals
    WHERE user_a = p_user_id OR user_b = p_user_id
  ),
  blocked AS (
    SELECT blocked_id AS other_id FROM blocks WHERE blocker_id = p_user_id
    UNION
    SELECT blocker_id FROM blocks WHERE blocked_id = p_user_id
  ),
  already_following AS (
    SELECT followed_id FROM follows WHERE follower_id = p_user_id
  ),
  candidates AS (
    -- Friends-of-friends: mutuals of my mutuals
    SELECT
      CASE WHEN m2.user_a = mm.mutual_id THEN m2.user_b ELSE m2.user_a END AS candidate_id,
      COUNT(*) AS shared_count
    FROM my_mutuals mm
    JOIN mutuals m2 ON m2.user_a = mm.mutual_id OR m2.user_b = mm.mutual_id
    WHERE (CASE WHEN m2.user_a = mm.mutual_id THEN m2.user_b ELSE m2.user_a END) != p_user_id
    GROUP BY candidate_id
  )
  SELECT
    p.id,
    p.name,
    p.username,
    p.photo_url,
    p.occupation,
    COALESCE(c.shared_count, 0)::integer AS shared_mutuals
  FROM candidates c
  JOIN profiles p ON p.id = c.candidate_id
  WHERE p.id NOT IN (SELECT other_id FROM blocked)
    AND p.id NOT IN (SELECT followed_id FROM already_following)
    AND p.status = 'active'
  ORDER BY c.shared_count DESC
  LIMIT p_limit;
$$;

-- ─── count_mutuals_going ──────────────────────────────────────────────────────
-- Returns how many of a user's mutuals have paid tickets for the next upcoming hive.

CREATE OR REPLACE FUNCTION count_mutuals_going(p_user_id uuid)
RETURNS integer LANGUAGE sql STABLE SECURITY DEFINER AS $$
  SELECT COUNT(DISTINCT t.user_id)::integer
  FROM mutuals m
  JOIN tickets t
    ON t.user_id = CASE WHEN m.user_a = p_user_id THEN m.user_b ELSE m.user_a END
  JOIN hives h ON h.id = t.hive_id
  WHERE (m.user_a = p_user_id OR m.user_b = p_user_id)
    AND t.status = 'paid'
    AND h.status IN ('on_sale', 'sales_closed', 'matching', 'revealed');
$$;
