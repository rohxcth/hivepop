-- Migration 004: Teams, challenges, scoring, submissions

-- ─── Challenge pool ───────────────────────────────────────────────────────────
create table challenges (
  id                       uuid primary key default uuid_generate_v4(),
  title                    text not null,
  instructions             text not null,
  category                 text not null,
  location_name            text,
  location_lat             double precision,
  location_lng             double precision,
  target_time_minutes      int not null check (target_time_minutes > 0),
  base_points              int not null default 100,
  ai_verification_criteria text not null,
  example_photo_url        text,
  involves_strangers       boolean not null default false,
  involves_spending        boolean not null default false,
  accessibility_notes      text,
  ai_required              boolean not null default true,
  active                   boolean not null default true,
  created_at               timestamptz not null default now()
);

alter table challenges enable row level security;
create policy "challenges: public read active" on challenges
  for select using (active = true);

-- ─── Challenge sets ───────────────────────────────────────────────────────────
create table challenge_sets (
  id         uuid primary key default uuid_generate_v4(),
  hive_id    uuid not null references hives(id) on delete cascade,
  created_at timestamptz not null default now()
);

alter table challenge_sets enable row level security;

create table set_items (
  id           uuid primary key default uuid_generate_v4(),
  set_id       uuid not null references challenge_sets(id) on delete cascade,
  challenge_id uuid not null references challenges(id),
  position     int not null,
  unique (set_id, position),
  unique (set_id, challenge_id)
);

alter table set_items enable row level security;

-- ─── Teams ────────────────────────────────────────────────────────────────────
create table teams (
  id               uuid primary key default uuid_generate_v4(),
  hive_id          uuid not null references hives(id),
  name             text not null,
  challenge_set_id uuid references challenge_sets(id),
  status           text not null default 'forming'
                     check (status in ('forming','confirmed','checked_in','active','finished')),
  match_seed       text not null,
  created_at       timestamptz not null default now()
);

create index teams_hive_idx on teams(hive_id);

alter table teams enable row level security;

-- Users see only their own team (via team_members join)
create policy "teams: member read" on teams
  for select using (
    exists (
      select 1 from team_members
      where team_members.team_id = teams.id
        and team_members.user_id = auth.uid()
    )
  );

create table team_members (
  team_id    uuid not null references teams(id) on delete cascade,
  user_id    uuid not null references profiles(id) on delete cascade,
  status     text not null default 'active' check (status in ('active','left','merged')),
  joined_at  timestamptz not null default now(),
  primary key (team_id, user_id)
);

create index team_members_user_idx on team_members(user_id);

alter table team_members enable row level security;

create policy "team_members: own read" on team_members
  for select using (auth.uid() = user_id);

-- See teammates (members of same team)
create policy "team_members: teammates read" on team_members
  for select using (
    exists (
      select 1 from team_members tm2
      where tm2.team_id = team_members.team_id
        and tm2.user_id = auth.uid()
    )
  );

-- ─── Shuffle requests ─────────────────────────────────────────────────────────
create table shuffle_requests (
  id         uuid primary key default uuid_generate_v4(),
  user_id    uuid not null references profiles(id) on delete cascade,
  team_id    uuid not null references teams(id),
  hive_id    uuid not null references hives(id),
  result     text not null default 'pending'
               check (result in ('pending','swapped','stayed','failed')),
  created_at timestamptz not null default now(),
  unique (user_id, hive_id)   -- one shuffle request per user per hive
);

alter table shuffle_requests enable row level security;

create policy "shuffle_requests: own read" on shuffle_requests
  for select using (auth.uid() = user_id);

create policy "shuffle_requests: own insert" on shuffle_requests
  for insert with check (auth.uid() = user_id);

-- ─── Team challenges ──────────────────────────────────────────────────────────
create table team_challenges (
  id           uuid primary key default uuid_generate_v4(),
  team_id      uuid not null references teams(id) on delete cascade,
  challenge_id uuid not null references challenges(id),
  set_item_id  uuid not null references set_items(id),
  status       text not null default 'locked'
                 check (status in ('locked','active','submitted','passed','failed','skipped')),
  unlocked_at  timestamptz,
  submitted_at timestamptz,
  base_points  int not null default 0,
  speed_points int not null default 0,
  total_points int generated always as (base_points + speed_points) stored,
  unique (team_id, set_item_id)
);

create index team_challenges_team_idx on team_challenges(team_id);

alter table team_challenges enable row level security;

create policy "team_challenges: member read" on team_challenges
  for select using (
    exists (
      select 1 from team_members
      where team_members.team_id = team_challenges.team_id
        and team_members.user_id = auth.uid()
    )
  );

-- ─── Submissions ──────────────────────────────────────────────────────────────
create table submissions (
  id                  uuid primary key default uuid_generate_v4(),
  team_challenge_id   uuid not null references team_challenges(id),
  team_id             uuid not null references teams(id),
  photo_path          text not null,
  server_time         timestamptz not null default now(),
  device_time         timestamptz not null,
  ai_decision         text check (ai_decision in ('pass','fail','unsure')),
  ai_confidence       numeric(4,3),
  ai_reason           text,
  ai_safety_flag      boolean not null default false,
  reviewer_id         uuid references profiles(id),
  final_decision      text check (final_decision in ('pass','fail')),
  dispute_requested   boolean not null default false,
  created_at          timestamptz not null default now()
);

create index submissions_team_challenge_idx on submissions(team_challenge_id);
create index submissions_team_idx on submissions(team_id);
create index submissions_pending_review_idx on submissions(id)
  where ai_decision = 'unsure' and final_decision is null;

alter table submissions enable row level security;

create policy "submissions: team member read" on submissions
  for select using (
    exists (
      select 1 from team_members
      where team_members.team_id = submissions.team_id
        and team_members.user_id = auth.uid()
    )
  );

-- ─── Team chat ────────────────────────────────────────────────────────────────
create table messages (
  id         uuid primary key default uuid_generate_v4(),
  team_id    uuid not null references teams(id) on delete cascade,
  sender_id  uuid not null references profiles(id) on delete cascade,
  text       text not null check (length(text) <= 1000),
  created_at timestamptz not null default now()
);

create index messages_team_idx on messages(team_id, created_at desc);

alter table messages enable row level security;

create policy "messages: team member read" on messages
  for select using (
    exists (
      select 1 from team_members
      where team_members.team_id = messages.team_id
        and team_members.user_id = auth.uid()
        and team_members.status = 'active'
    )
  );

create policy "messages: team member send" on messages
  for insert with check (
    auth.uid() = sender_id
    and exists (
      select 1 from team_members
      where team_members.team_id = messages.team_id
        and team_members.user_id = auth.uid()
        and team_members.status = 'active'
    )
  );

-- Auto-delete team chats 30 days after hive ends (called by cron Edge Function)
create or replace function cleanup_old_messages()
returns void language plpgsql security definer as $$
begin
  delete from messages
  where created_at < now() - interval '30 days';
end;
$$;

-- ─── Leaderboard view ─────────────────────────────────────────────────────────
create view leaderboard as
  select
    t.id as team_id,
    t.hive_id,
    t.name as team_name,
    coalesce(sum(tc.total_points), 0) as total_points,
    count(*) filter (where tc.status = 'passed') as challenges_completed,
    max(tc.submitted_at) as last_submission_at
  from teams t
  left join team_challenges tc on tc.team_id = t.id and tc.status = 'passed'
  group by t.id, t.hive_id, t.name;
