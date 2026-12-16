-- Migration 002: Follows, blocks, reports, contact hashes

-- ─── Follows ──────────────────────────────────────────────────────────────────
create table follows (
  id           uuid primary key default uuid_generate_v4(),
  follower_id  uuid not null references profiles(id) on delete cascade,
  followed_id  uuid not null references profiles(id) on delete cascade,
  status       text not null default 'pending' check (status in ('pending','approved')),
  created_at   timestamptz not null default now(),
  updated_at   timestamptz not null default now(),
  unique (follower_id, followed_id),
  check (follower_id <> followed_id)
);

create index follows_follower_idx on follows(follower_id);
create index follows_followed_idx on follows(followed_id);
-- Fast mutual lookup: find rows where (a,b) and (b,a) both approved
create index follows_mutual_idx on follows(follower_id, followed_id) where status = 'approved';

alter table follows enable row level security;

-- A user can see follows they sent or received
create policy "follows: parties only" on follows
  for select using (auth.uid() = follower_id or auth.uid() = followed_id);

-- Only the follower can create a follow request
create policy "follows: follower insert" on follows
  for insert with check (auth.uid() = follower_id);

-- The followed user can approve/decline; the follower can delete (unfollow)
create policy "follows: parties update" on follows
  for update using (auth.uid() = follower_id or auth.uid() = followed_id);

create policy "follows: parties delete" on follows
  for delete using (auth.uid() = follower_id or auth.uid() = followed_id);

create trigger follows_updated_at
  before update on follows
  for each row execute procedure set_updated_at();

-- ─── View: mutuals ────────────────────────────────────────────────────────────
-- Two users are mutuals when both directions are approved
create view mutuals as
  select a.follower_id as user_a, a.followed_id as user_b
  from follows a
  join follows b
    on b.follower_id = a.followed_id
   and b.followed_id = a.follower_id
   and b.status = 'approved'
  where a.status = 'approved'
    and a.follower_id < a.followed_id;  -- deduplicate pairs

-- ─── Blocks ───────────────────────────────────────────────────────────────────
create table blocks (
  id          uuid primary key default uuid_generate_v4(),
  blocker_id  uuid not null references profiles(id) on delete cascade,
  blocked_id  uuid not null references profiles(id) on delete cascade,
  created_at  timestamptz not null default now(),
  unique (blocker_id, blocked_id),
  check (blocker_id <> blocked_id)
);

create index blocks_blocker_idx on blocks(blocker_id);
create index blocks_blocked_idx on blocks(blocked_id);

alter table blocks enable row level security;

create policy "blocks: blocker only" on blocks
  for all using (auth.uid() = blocker_id);

-- When a block is created, remove both follow directions
create or replace function handle_block()
returns trigger language plpgsql security definer as $$
begin
  delete from follows
  where (follower_id = new.blocker_id and followed_id = new.blocked_id)
     or (follower_id = new.blocked_id and followed_id = new.blocker_id);
  return new;
end;
$$;

create trigger on_block_created
  after insert on blocks
  for each row execute procedure handle_block();

-- ─── Reports ──────────────────────────────────────────────────────────────────
create table reports (
  id           uuid primary key default uuid_generate_v4(),
  reporter_id  uuid not null references profiles(id) on delete cascade,
  target_type  text not null check (target_type in ('profile','photo','chat_message','team')),
  target_id    uuid not null,
  reason       text not null,
  status       text not null default 'open' check (status in ('open','reviewed','actioned','dismissed')),
  created_at   timestamptz not null default now()
);

alter table reports enable row level security;

-- Reporter can create; only admin (service role) can read/update
create policy "reports: reporter insert" on reports
  for insert with check (auth.uid() = reporter_id);

create policy "reports: reporter read own" on reports
  for select using (auth.uid() = reporter_id);

-- ─── Contact hashes ───────────────────────────────────────────────────────────
-- Raw phone numbers are never stored. Only SHA-256 hashes (salted with 'hivepop:').
-- Deleted as soon as matching is done.
create table contact_hashes (
  id         uuid primary key default uuid_generate_v4(),
  user_id    uuid not null references profiles(id) on delete cascade,
  phone_hash text not null,
  created_at timestamptz not null default now(),
  unique (user_id, phone_hash)
);

alter table contact_hashes enable row level security;

-- Users can insert and delete their own hashes; they cannot read them back
create policy "contact_hashes: own insert" on contact_hashes
  for insert with check (auth.uid() = user_id);

create policy "contact_hashes: own delete" on contact_hashes
  for delete using (auth.uid() = user_id);
