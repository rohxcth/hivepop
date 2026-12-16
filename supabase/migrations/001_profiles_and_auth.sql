-- Migration 001: Profiles, private details, age assurance
-- All tables have RLS enabled. Users can only read/write their own data
-- unless explicitly granted (e.g. public profile fields).

-- ─── Extensions ───────────────────────────────────────────────────────────────
create extension if not exists "uuid-ossp";
create extension if not exists "pgcrypto";

-- ─── Profiles ─────────────────────────────────────────────────────────────────
create table profiles (
  id           uuid primary key references auth.users(id) on delete cascade,
  username     text unique not null,
  name         text not null,
  photo_url    text,
  university   text,
  status       text not null default 'active' check (status in ('active','suspended','banned')),
  created_at   timestamptz not null default now(),
  updated_at   timestamptz not null default now()
);

-- Public-readable columns: id, username, name, photo_url (for discovery)
-- Private columns: everything else (enforced by RLS below)

alter table profiles enable row level security;

-- Users can read own full profile
create policy "profiles: own read" on profiles
  for select using (auth.uid() = id);

-- Public can read limited profile (id, username, name, photo_url)
-- We achieve this by a view rather than a policy to avoid leaking university/status
create view public_profiles as
  select id, username, name, photo_url
  from profiles
  where status = 'active';

-- Users can update own profile
create policy "profiles: own update" on profiles
  for update using (auth.uid() = id);

-- Insert is handled by a trigger on auth.users
create policy "profiles: own insert" on profiles
  for insert with check (auth.uid() = id);

-- ─── Auto-create profile row on signup ───────────────────────────────────────
create or replace function handle_new_user()
returns trigger language plpgsql security definer as $$
begin
  insert into profiles (id, username, name)
  values (
    new.id,
    coalesce(new.raw_user_meta_data->>'username', 'user_' || substr(new.id::text, 1, 8)),
    coalesce(new.raw_user_meta_data->>'name', '')
  );
  return new;
end;
$$;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute procedure handle_new_user();

-- ─── Private details ──────────────────────────────────────────────────────────
create table private_details (
  user_id                       uuid primary key references profiles(id) on delete cascade,
  date_of_birth                 date not null,
  age_check_passed              boolean not null default false,
  age_check_method              text not null default 'stub',
  age_check_date                timestamptz,
  gender                        text,                        -- self-described, optional
  gender_preference             text not null default 'none'
                                  check (gender_preference in ('none','at_least_one_same','only_same')),
  emergency_contact_name        text,
  emergency_contact_phone       text,
  emergency_contact_expires_at  timestamptz,
  updated_at                    timestamptz not null default now()
);

alter table private_details enable row level security;

create policy "private_details: own only" on private_details
  for all using (auth.uid() = user_id);

-- ─── Updated_at trigger ───────────────────────────────────────────────────────
create or replace function set_updated_at()
returns trigger language plpgsql as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

create trigger profiles_updated_at
  before update on profiles
  for each row execute procedure set_updated_at();

create trigger private_details_updated_at
  before update on private_details
  for each row execute procedure set_updated_at();
