-- ─── Profile fields ───────────────────────────────────────────────────────────

ALTER TABLE profiles
  ADD COLUMN IF NOT EXISTS occupation         text,
  ADD COLUMN IF NOT EXISTS interests          text[]    DEFAULT '{}',
  ADD COLUMN IF NOT EXISTS mbti               varchar(4),
  ADD COLUMN IF NOT EXISTS fun_question       text,
  ADD COLUMN IF NOT EXISTS fun_question_answer text,
  ADD COLUMN IF NOT EXISTS is_private         boolean   NOT NULL DEFAULT false,
  ADD COLUMN IF NOT EXISTS terms_accepted_at  timestamptz;

-- ─── Notification preferences ─────────────────────────────────────────────────

CREATE TABLE IF NOT EXISTS notification_prefs (
  user_id              uuid PRIMARY KEY REFERENCES profiles(id) ON DELETE CASCADE,
  hive_announcements   boolean NOT NULL DEFAULT true,
  team_revealed        boolean NOT NULL DEFAULT true,
  game_started         boolean NOT NULL DEFAULT true,
  challenge_ready      boolean NOT NULL DEFAULT true,
  follow_requests      boolean NOT NULL DEFAULT true,
  messages             boolean NOT NULL DEFAULT true,
  updated_at           timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE notification_prefs ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users manage own notification prefs"
  ON notification_prefs FOR ALL
  USING (user_id = auth.uid())
  WITH CHECK (user_id = auth.uid());

-- ─── Ticket tiers ─────────────────────────────────────────────────────────────
-- Replaces single price_aud_cents on hives with named tiers per hive.
-- The hive.price_aud_cents column is kept for backwards compat but
-- the active tier's price is used at checkout.

CREATE TABLE IF NOT EXISTS ticket_tiers (
  id              uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  hive_id         uuid NOT NULL REFERENCES hives(id) ON DELETE CASCADE,
  name            text NOT NULL,                 -- 'Early Bird', 'General', 'Last Minute'
  price_aud_cents integer NOT NULL CHECK (price_aud_cents > 0),
  capacity        integer,                       -- null = unlimited within hive capacity
  opens_at        timestamptz NOT NULL,
  closes_at       timestamptz NOT NULL,
  created_at      timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS ticket_tiers_hive_id_idx ON ticket_tiers(hive_id);

ALTER TABLE ticket_tiers ENABLE ROW LEVEL SECURITY;

-- Public read so the app can display current tier price
CREATE POLICY "Anyone can read ticket tiers"
  ON ticket_tiers FOR SELECT USING (true);

-- Only service role writes tiers (admin dashboard uses service role)
CREATE POLICY "Service role manages ticket tiers"
  ON ticket_tiers FOR ALL
  USING (auth.role() = 'service_role')
  WITH CHECK (auth.role() = 'service_role');

-- ─── Shuffle credits ──────────────────────────────────────────────────────────

CREATE TABLE IF NOT EXISTS shuffle_credits (
  user_id     uuid PRIMARY KEY REFERENCES profiles(id) ON DELETE CASCADE,
  balance     integer NOT NULL DEFAULT 0 CHECK (balance >= 0),
  updated_at  timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE shuffle_credits ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users read own shuffle credits"
  ON shuffle_credits FOR SELECT
  USING (user_id = auth.uid());

-- Balance is only modified by Edge Functions (service role)
CREATE POLICY "Service role manages shuffle credits"
  ON shuffle_credits FOR ALL
  USING (auth.role() = 'service_role')
  WITH CHECK (auth.role() = 'service_role');

-- Auto-create a credits row when a profile is created
CREATE OR REPLACE FUNCTION create_shuffle_credits()
RETURNS TRIGGER LANGUAGE plpgsql SECURITY DEFINER AS $$
BEGIN
  INSERT INTO shuffle_credits(user_id) VALUES (NEW.id)
  ON CONFLICT DO NOTHING;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS on_profile_created_credits ON profiles;
CREATE TRIGGER on_profile_created_credits
  AFTER INSERT ON profiles
  FOR EACH ROW EXECUTE FUNCTION create_shuffle_credits();

-- ─── Invite links ─────────────────────────────────────────────────────────────

CREATE TABLE IF NOT EXISTS invites (
  id               uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  inviter_id       uuid NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  code             text NOT NULL UNIQUE,
  invited_user_id  uuid REFERENCES profiles(id) ON DELETE SET NULL,
  rewarded_at      timestamptz,
  created_at       timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS invites_inviter_id_idx ON invites(inviter_id);
CREATE INDEX IF NOT EXISTS invites_code_idx ON invites(code);

ALTER TABLE invites ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users read own invites"
  ON invites FOR SELECT
  USING (inviter_id = auth.uid());

CREATE POLICY "Anyone can read invite by code"
  ON invites FOR SELECT USING (true);

CREATE POLICY "Users create own invites"
  ON invites FOR INSERT
  WITH CHECK (inviter_id = auth.uid());

-- Service role updates invites (marks rewarded_at, sets invited_user_id)
CREATE POLICY "Service role updates invites"
  ON invites FOR UPDATE
  USING (auth.role() = 'service_role')
  WITH CHECK (auth.role() = 'service_role');

-- ─── Helper: get active ticket tier for a hive ────────────────────────────────

-- ─── Helper: increment shuffle credits atomically ────────────────────────────

CREATE OR REPLACE FUNCTION increment_shuffle_credits(p_user_id uuid, p_amount integer DEFAULT 1)
RETURNS void LANGUAGE plpgsql SECURITY DEFINER AS $$
BEGIN
  INSERT INTO shuffle_credits(user_id, balance)
    VALUES (p_user_id, p_amount)
    ON CONFLICT (user_id)
    DO UPDATE SET balance = shuffle_credits.balance + p_amount,
                  updated_at = now();
END;
$$;

-- ─── Helper: get active ticket tier for a hive ────────────────────────────────

CREATE OR REPLACE FUNCTION get_active_ticket_tier(p_hive_id uuid)
RETURNS ticket_tiers LANGUAGE sql STABLE SECURITY DEFINER AS $$
  SELECT * FROM ticket_tiers
  WHERE hive_id = p_hive_id
    AND opens_at <= now()
    AND closes_at > now()
  ORDER BY opens_at DESC
  LIMIT 1;
$$;
