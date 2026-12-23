-- Migration 006: Admin flag, waitlist, results, seed challenges

-- ─── Admin flag on profiles ──────────────────────────────────────────────────
alter table profiles add column if not exists is_admin boolean not null default false;

-- ─── Admin log: add missing columns ──────────────────────────────────────────
-- Make sure admin_log has target_type and details
alter table admin_log add column if not exists target_type text;
alter table admin_log add column if not exists details jsonb;

-- RLS: only admins can read admin_log
create policy "admin_log: admin read" on admin_log
  for select using (
    exists (select 1 from profiles where id = auth.uid() and is_admin = true)
  );

-- ─── Waitlist ─────────────────────────────────────────────────────────────────
create table waitlist (
  id         uuid primary key default uuid_generate_v4(),
  user_id    uuid not null references profiles(id) on delete cascade,
  hive_id    uuid not null references hives(id) on delete cascade,
  created_at timestamptz not null default now(),
  unique (user_id, hive_id)
);

alter table waitlist enable row level security;

create policy "waitlist: own read/write" on waitlist
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

-- ─── Results (winners/prize records) ─────────────────────────────────────────
create table results (
  id                   uuid primary key default uuid_generate_v4(),
  hive_id              uuid not null references hives(id),
  team_id              uuid not null references teams(id),
  rank                 int not null,
  prize_aud_cents      int not null default 0,
  prize_paid           boolean not null default false,
  prize_paid_at        timestamptz,
  sponsor_name         text,
  sponsor_logo_url     text,
  sponsor_link_url     text,
  confirmed_by         uuid references profiles(id),
  confirmed_at         timestamptz,
  published_at         timestamptz,
  created_at           timestamptz not null default now(),
  unique (hive_id, rank)
);

alter table results enable row level security;

-- Everyone can see published results
create policy "results: public read published" on results
  for select using (published_at is not null);

-- ─── Seed: 12 sample Sydney challenges ───────────────────────────────────────
insert into challenges (title, instructions, category, location_name, target_time_minutes, base_points, ai_verification_criteria, involves_strangers, involves_spending, accessibility_notes, ai_required, active) values

('Recreate a Sydney statue pose',
 'Find any statue in Sydney and recreate its pose as a team. At least 3 team members must be in frame.',
 'Team pose',
 null,
 20,
 100,
 'A statue visible in background and at least 3 people mimicking a recognisable pose',
 false, false,
 'Can be done from a standing or seated position',
 true, true),

('Spell HIVE with your bodies',
 'Using only your bodies (no props), spell out the word HIVE on the ground or vertically. All 4 letters must be visible.',
 'Team pose',
 null,
 15,
 100,
 'Four capital letters H, I, V, E clearly formed by human bodies',
 false, false,
 'Can be done lying on flat ground',
 true, true),

('Find the oldest carved date in The Rocks',
 'Find a building in The Rocks with the oldest clearly carved or engraved date. Take a photo of it.',
 'Exploration',
 'The Rocks, Sydney',
 25,
 100,
 'A building surface with a clearly readable year carved or engraved into it',
 false, false,
 'All locations in The Rocks are accessible on foot',
 true, true),

('Get a stranger to teach your team a dance move',
 'Ask a willing stranger to teach your whole team one dance move. All team members must be in the shot doing the move. Ask for permission first. Show the consent confirmation tick before submitting.',
 'Community',
 null,
 30,
 100,
 'Team members plus at least one other person all performing the same movement',
 true, false,
 'Can involve seated movement if needed',
 true, true),

('Circular Quay ferry photo',
 'Get a photo of your whole team on or in front of a Sydney Ferries ferry at Circular Quay.',
 'Landmark',
 'Circular Quay Ferry Wharves',
 20,
 100,
 'Group of people visible in front of or aboard a Sydney Ferries vessel',
 false, false,
 'Circular Quay is fully accessible',
 true, true),

('Write a one-sentence review of Sydney',
 'Find a wall, sign, or surface with text. Hold up the message "One sentence review of Sydney: [your review]" written on paper in front of it.',
 'Creative',
 null,
 20,
 100,
 'A handwritten message visible and legible in the photo',
 false, false,
 'No physical requirements',
 true, true),

('Shadow puppet show',
 'Using a lit wall or surface at night, create a group shadow puppet scene. At least 3 team members must cast recognisable shadows.',
 'Creative',
 null,
 20,
 100,
 'Distinct human shadows cast on a surface forming a recognisable scene',
 false, false,
 'Requires a lit wall — locations will be near well-lit areas',
 true, true),

('Find a blue door',
 'Find and photograph a blue door in Sydney CBD or surrounds with your whole team.',
 'Exploration',
 null,
 20,
 100,
 'A clearly blue-coloured door with people standing in front of it',
 false, false,
 'No physical requirements',
 true, true),

('Human bridge',
 'Form a human bridge — at least 3 people in a row, alternating standing and bent-over positions, with a fourth person symbolically crossing.',
 'Team pose',
 null,
 15,
 100,
 'At least 3 people forming a chain/bridge shape and 1 person appearing to cross',
 false, false,
 'Adaptable for participants with limited mobility',
 true, true),

('Photo with a Sydney bus driver',
 'Ask a willing bus driver for a quick photo. Driver must consent. Show consent confirmation. Driver must be in their cab or uniform.',
 'Community',
 null,
 35,
 100,
 'Person in a Sydney bus driver uniform or at the wheel of a bus, with team member',
 true, false,
 'Bus stops are generally accessible',
 true, true),

('Find a rainbow crosswalk',
 'Find and photograph the entire team standing on the rainbow crosswalk in Oxford St, Darlinghurst.',
 'Landmark',
 'Oxford St, Darlinghurst',
 30,
 100,
 'People standing on a visibly rainbow-coloured pedestrian crossing',
 false, false,
 'Oxford St crossings are flat and accessible',
 true, true),

('Mirror a street sign',
 'Find a street sign and have the whole team pose as if they are part of the sign — pointing, standing like arrows, etc.',
 'Creative',
 null,
 20,
 100,
 'Street sign visible with people interacting with or mirroring it in a creative way',
 false, false,
 'Standing pose but adaptable',
 true, true);
