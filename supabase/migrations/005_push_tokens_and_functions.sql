-- Migration 005: Push tokens, notifications, and DB helper functions

-- ─── Push tokens ──────────────────────────────────────────────────────────────
create table push_tokens (
  id         uuid primary key default uuid_generate_v4(),
  user_id    uuid not null references profiles(id) on delete cascade,
  token      text not null,
  platform   text not null default 'expo',
  created_at timestamptz not null default now(),
  unique (user_id, token)
);

alter table push_tokens enable row level security;

create policy "push_tokens: own only" on push_tokens
  for all using (auth.uid() = user_id);

-- ─── Notifications log ────────────────────────────────────────────────────────
create table notifications (
  id         uuid primary key default uuid_generate_v4(),
  user_id    uuid not null references profiles(id) on delete cascade,
  title      text not null,
  body       text not null,
  data       jsonb,
  sent_at    timestamptz,
  created_at timestamptz not null default now()
);

alter table notifications enable row level security;

create policy "notifications: own read" on notifications
  for select using (auth.uid() = user_id);

-- ─── Admin log ────────────────────────────────────────────────────────────────
create table admin_log (
  id         uuid primary key default uuid_generate_v4(),
  admin_id   uuid references profiles(id),
  action     text not null,
  target_id  uuid,
  target_type text,
  details    jsonb,
  created_at timestamptz not null default now()
);

alter table admin_log enable row level security;
-- Service role only — no user policies

-- ─── Removal requests (stranger photo removal) ────────────────────────────────
create table removal_requests (
  id          uuid primary key default uuid_generate_v4(),
  contact     text not null,
  details     text not null,
  matched_photo_id uuid references submissions(id),
  status      text not null default 'pending' check (status in ('pending','hidden','reviewed','removed')),
  created_at  timestamptz not null default now()
);

alter table removal_requests enable row level security;
-- Public insert (no account needed), service role reads
create policy "removal_requests: public insert" on removal_requests
  for insert with check (true);

-- ─── Follow suggestions function ──────────────────────────────────────────────
-- Returns profiles ranked by: shared mutuals, contact match, same university, past teammates
create or replace function get_follow_suggestions(p_user_id uuid, p_limit int default 20)
returns table(
  id uuid, name text, username text, photo_url text, shared_mutuals bigint
) language sql security definer as $$
  with
    -- Users already followed or blocked by p_user_id
    excluded as (
      select followed_id as other_id from follows where follower_id = p_user_id
      union
      select blocker_id from blocks where blocked_id = p_user_id
      union
      select blocked_id from blocks where blocker_id = p_user_id
    ),
    -- Mutual friends of p_user_id
    my_mutuals as (
      select case when user_a = p_user_id then user_b else user_a end as mutual_id
      from mutuals
      where user_a = p_user_id or user_b = p_user_id
    ),
    -- Candidates: mutuals-of-mutuals
    candidates as (
      select
        p.id,
        p.name,
        p.username,
        p.photo_url,
        count(distinct mm.mutual_id) as shared_mutuals
      from my_mutuals mm
      join mutuals m2 on (m2.user_a = mm.mutual_id or m2.user_b = mm.mutual_id)
      join profiles p on p.id = case
        when m2.user_a = mm.mutual_id then m2.user_b
        else m2.user_a
      end
      where p.id <> p_user_id
        and p.id not in (select other_id from excluded)
        and p.status = 'active'
      group by p.id, p.name, p.username, p.photo_url
    )
  select id, name, username, photo_url, shared_mutuals
  from candidates
  order by shared_mutuals desc, random()
  limit p_limit;
$$;

-- ─── Count mutuals going to next Hive ─────────────────────────────────────────
create or replace function count_mutuals_going(p_user_id uuid)
returns bigint language sql security definer as $$
  with
    my_mutuals as (
      select case when user_a = p_user_id then user_b else user_a end as mutual_id
      from mutuals
      where user_a = p_user_id or user_b = p_user_id
    ),
    next_hive as (
      select id from hives
      where status in ('announced', 'on_sale')
      order by starts_at asc
      limit 1
    )
  select count(distinct t.user_id)
  from tickets t
  join my_mutuals m on m.mutual_id = t.user_id
  join next_hive h on h.id = t.hive_id
  where t.status = 'paid';
$$;

-- ─── Account deletion ─────────────────────────────────────────────────────────
-- Cascades handled by FK on delete cascade; this removes the auth user
create or replace function delete_my_account()
returns void language plpgsql security definer as $$
begin
  -- Delete contact hashes (also deleted by cascade, but explicit is clearer)
  delete from contact_hashes where user_id = auth.uid();
  -- Remove auth user (cascades to profiles, then everything else)
  delete from auth.users where id = auth.uid();
end;
$$;
