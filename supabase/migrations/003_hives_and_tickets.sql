-- Migration 003: Hives, tickets, spot reservation

-- ─── Hives ────────────────────────────────────────────────────────────────────
create table hives (
  id                         uuid primary key default uuid_generate_v4(),
  title                      text not null,
  status                     text not null default 'draft'
                               check (status in (
                                 'draft','announced','on_sale','sales_closed',
                                 'matching','revealed','live','paused',
                                 'reviewing','finished','cancelled'
                               )),
  starts_at                  timestamptz not null,
  ends_at                    timestamptz not null,
  start_area                 text not null,
  price_aud_cents            int not null check (price_aud_cents > 0),
  capacity                   int not null default 1000,
  team_size_target           int not null default 5,
  team_size_min              int not null default 4,
  team_size_max              int not null default 6,
  prize_percentage           numeric(5,2) not null default 10 check (prize_percentage between 0 and 100),
  guaranteed_pool_aud_cents  int not null default 0,
  sponsor_top_up_aud_cents   int not null default 0,
  ticket_bar_min_count       int not null default 100,
  sales_close_at             timestamptz not null,
  reveal_at                  timestamptz not null,
  shuffle_open_at            timestamptz not null,
  shuffle_close_at           timestamptz not null,
  created_at                 timestamptz not null default now(),
  updated_at                 timestamptz not null default now(),
  check (ends_at > starts_at),
  check (sales_close_at < starts_at),
  check (reveal_at > sales_close_at),
  check (shuffle_open_at >= reveal_at),
  check (shuffle_close_at > shuffle_open_at),
  check (team_size_min <= team_size_target),
  check (team_size_target <= team_size_max)
);

alter table hives enable row level security;

-- Everyone can read hive details (public event info)
create policy "hives: public read" on hives
  for select using (true);

-- Only service role (admin) can write
-- (admin dashboard uses service role key via Edge Functions)

create trigger hives_updated_at
  before update on hives
  for each row execute procedure set_updated_at();

-- ─── Tickets ──────────────────────────────────────────────────────────────────
create table tickets (
  id                        uuid primary key default uuid_generate_v4(),
  hive_id                   uuid not null references hives(id),
  user_id                   uuid not null references profiles(id) on delete cascade,
  stripe_payment_intent_id  text unique not null,
  stripe_event_id           text unique,                   -- idempotency: webhook event id
  status                    text not null default 'reserved'
                              check (status in ('reserved','paid','refunded','cancelled')),
  gender_preference         text not null default 'none'
                              check (gender_preference in ('none','at_least_one_same','only_same')),
  reserved_at               timestamptz not null default now(),
  reservation_expires_at    timestamptz not null default now() + interval '10 minutes',
  paid_at                   timestamptz,
  refunded_at               timestamptz,
  created_at                timestamptz not null default now(),
  unique (hive_id, user_id, status)   -- one active ticket per user per hive
);

create index tickets_hive_idx on tickets(hive_id);
create index tickets_user_idx on tickets(user_id);
create index tickets_status_idx on tickets(hive_id, status);

alter table tickets enable row level security;

create policy "tickets: own read" on tickets
  for select using (auth.uid() = user_id);

-- Insert and status changes go through Edge Functions (service role) only

-- ─── Live spot count (used by the UI bar) ─────────────────────────────────────
-- View returns only paid, non-refunded tickets for a hive
create view hive_spot_counts as
  select hive_id, count(*) as paid_count
  from tickets
  where status = 'paid'
  group by hive_id;

-- ─── Reservation cleanup ──────────────────────────────────────────────────────
-- Edge Function (cron) calls this to expire stale reservations
create or replace function expire_reservations()
returns void language plpgsql security definer as $$
begin
  update tickets
  set status = 'cancelled'
  where status = 'reserved'
    and reservation_expires_at < now();
end;
$$;

-- ─── Capacity check ───────────────────────────────────────────────────────────
-- Called from the Edge Function before creating a reservation
create or replace function check_hive_capacity(p_hive_id uuid)
returns boolean language plpgsql security definer as $$
declare
  v_capacity int;
  v_paid_count int;
  v_reserved_count int;
begin
  select capacity into v_capacity from hives where id = p_hive_id;

  select count(*) into v_paid_count
  from tickets where hive_id = p_hive_id and status = 'paid';

  select count(*) into v_reserved_count
  from tickets
  where hive_id = p_hive_id
    and status = 'reserved'
    and reservation_expires_at > now();

  return (v_paid_count + v_reserved_count) < v_capacity;
end;
$$;
