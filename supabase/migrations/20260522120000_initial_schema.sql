-- =============================================================================
-- AirLink — Initial schema
-- Tables: profiles, pilot_credentials, aircraft, flights, flight_requests,
--         bookings, ratings, aircraft_rentals, support_tickets
-- All identifiers in English; user-facing strings in Spanish (UI layer).
-- =============================================================================

create extension if not exists "pgcrypto";

-- -----------------------------------------------------------------------------
-- Enums
-- -----------------------------------------------------------------------------

create type user_role        as enum ('passenger', 'pilot', 'both');
create type license_type     as enum ('private', 'commercial');
create type flight_status    as enum ('open', 'full', 'completed', 'cancelled');
create type request_status   as enum ('open', 'accepted', 'cancelled', 'completed');
create type booking_status   as enum ('reserved', 'paid', 'flown', 'cancelled', 'no_show');
create type ticket_status    as enum ('open', 'in_progress', 'resolved', 'closed');

-- -----------------------------------------------------------------------------
-- profiles
-- One row per auth.users. Populated by handle_new_user() on signup.
-- onboarded_at = NULL means the user must complete /onboarding before using the app.
-- -----------------------------------------------------------------------------

create table public.profiles (
  id                  uuid primary key references auth.users (id) on delete cascade,
  full_name           text,
  dni                 text,
  phone               text,
  role                user_role,
  avatar_url          text,
  rating_avg          numeric(3,2),
  rating_count        integer      not null default 0,
  completed_flights   integer      not null default 0,    -- flights actually flown inside the app (anti-cheater)
  terms_accepted_at   timestamptz,                         -- electronic T&C acceptance
  onboarded_at        timestamptz,                         -- onboarding completion flag
  created_at          timestamptz  not null default now(),
  updated_at          timestamptz  not null default now()
);

create index profiles_role_idx on public.profiles (role);

-- -----------------------------------------------------------------------------
-- pilot_credentials
-- Verification by admin sets verified=true. Used by is_verified_commercial_pilot().
-- -----------------------------------------------------------------------------

create table public.pilot_credentials (
  id              uuid primary key default gen_random_uuid(),
  user_id         uuid not null references public.profiles (id) on delete cascade,
  license_type    license_type not null,
  license_number  text not null,
  license_expiry  date,
  verified        boolean not null default false,
  verified_at     timestamptz,
  created_at      timestamptz not null default now(),
  unique (user_id, license_type)
);

create index pilot_credentials_user_idx on public.pilot_credentials (user_id);
create index pilot_credentials_verified_idx on public.pilot_credentials (verified) where verified = true;

-- -----------------------------------------------------------------------------
-- aircraft
-- hourly_cost is the pilot's declared operational cost per hour — used as the
-- ceiling for the anti-lucro warning in the UI when publishing flights.
-- -----------------------------------------------------------------------------

create table public.aircraft (
  id            uuid primary key default gen_random_uuid(),
  owner_id      uuid not null references public.profiles (id) on delete cascade,
  model         text not null,                            -- ej "Cessna 172"
  registration  text not null unique,                     -- matrícula (LV-XXX en Argentina)
  seats         integer not null check (seats between 1 and 20),
  hourly_cost   numeric(12,2) not null check (hourly_cost >= 0),
  base_airport  text not null,
  created_at    timestamptz not null default now()
);

create index aircraft_owner_idx on public.aircraft (owner_id);

-- -----------------------------------------------------------------------------
-- flights
-- price_per_seat is the canonical column. Total revenue = price_per_seat * seats_total.
-- The UI computes price_per_seat = round(declared_total_cost / seats_total).
-- seats_available is maintained automatically by triggers on bookings.
-- -----------------------------------------------------------------------------

create table public.flights (
  id                uuid primary key default gen_random_uuid(),
  pilot_id          uuid not null references public.profiles (id) on delete restrict,
  aircraft_id       uuid not null references public.aircraft (id) on delete restrict,
  origin            text not null,
  destination       text not null,
  departure_at      timestamptz not null,
  seats_total       integer not null check (seats_total > 0),
  seats_available   integer not null check (seats_available >= 0),
  price_per_seat    numeric(12,2) not null check (price_per_seat >= 0),
  status            flight_status not null default 'open',
  notes             text,
  created_at        timestamptz not null default now(),
  check (seats_available <= seats_total)
);

create index flights_pilot_idx       on public.flights (pilot_id);
create index flights_departure_idx   on public.flights (departure_at);
create index flights_status_idx      on public.flights (status);
create index flights_route_idx       on public.flights (origin, destination);

-- -----------------------------------------------------------------------------
-- flight_requests
-- Passenger posts a request. Only verified commercial pilots can accept when
-- requires_commercial = true (enforced in RLS + UI).
-- -----------------------------------------------------------------------------

create table public.flight_requests (
  id                  uuid primary key default gen_random_uuid(),
  passenger_id        uuid not null references public.profiles (id) on delete cascade,
  origin              text not null,
  destination         text not null,
  desired_date        date not null,
  offered_amount      numeric(12,2) not null check (offered_amount >= 0),
  status              request_status not null default 'open',
  accepted_by         uuid references public.profiles (id) on delete set null,
  requires_commercial boolean not null default true,
  notes               text,
  created_at          timestamptz not null default now()
);

create index flight_requests_passenger_idx on public.flight_requests (passenger_id);
create index flight_requests_status_idx    on public.flight_requests (status);

-- -----------------------------------------------------------------------------
-- bookings
-- seat_number must be unique per flight. status='paid' marks a successful
-- simulated payment (payment_simulated_at set). status='flown' is set by the
-- pilot post-flight (triggers the completed_flights counter on the passenger).
-- -----------------------------------------------------------------------------

create table public.bookings (
  id                    uuid primary key default gen_random_uuid(),
  flight_id             uuid not null references public.flights (id) on delete cascade,
  passenger_id          uuid not null references public.profiles (id) on delete cascade,
  seat_number           integer not null check (seat_number > 0),
  status                booking_status not null default 'reserved',
  payment_simulated_at  timestamptz,
  flown_at              timestamptz,
  created_at            timestamptz not null default now(),
  unique (flight_id, seat_number),
  unique (flight_id, passenger_id)
);

create index bookings_passenger_idx on public.bookings (passenger_id);
create index bookings_flight_idx    on public.bookings (flight_id);
create index bookings_status_idx    on public.bookings (status);

-- -----------------------------------------------------------------------------
-- ratings
-- One rating per (booking, from_user, to_user). Only the two parties of a flown
-- booking can rate each other (enforced in RLS).
-- -----------------------------------------------------------------------------

create table public.ratings (
  id          uuid primary key default gen_random_uuid(),
  booking_id  uuid not null references public.bookings (id) on delete cascade,
  from_user   uuid not null references public.profiles (id) on delete cascade,
  to_user     uuid not null references public.profiles (id) on delete cascade,
  stars       integer not null check (stars between 1 and 5),
  comment     text,
  created_at  timestamptz not null default now(),
  unique (booking_id, from_user, to_user),
  check (from_user <> to_user)
);

create index ratings_to_user_idx on public.ratings (to_user);

-- -----------------------------------------------------------------------------
-- aircraft_rentals
-- Marketplace of aircraft for hourly/daily rent between pilots.
-- -----------------------------------------------------------------------------

create table public.aircraft_rentals (
  id            uuid primary key default gen_random_uuid(),
  owner_id      uuid not null references public.profiles (id) on delete cascade,
  aircraft_id   uuid not null references public.aircraft (id) on delete cascade,
  hourly_price  numeric(12,2) check (hourly_price >= 0),
  daily_price   numeric(12,2) check (daily_price >= 0),
  location      text not null,
  available     boolean not null default true,
  notes         text,
  created_at    timestamptz not null default now(),
  check (hourly_price is not null or daily_price is not null)
);

create index aircraft_rentals_owner_idx     on public.aircraft_rentals (owner_id);
create index aircraft_rentals_available_idx on public.aircraft_rentals (available) where available = true;

-- -----------------------------------------------------------------------------
-- support_tickets
-- subject + message. is_emergency=true marks panic-button reports for priority handling.
-- -----------------------------------------------------------------------------

create table public.support_tickets (
  id            uuid primary key default gen_random_uuid(),
  user_id       uuid references public.profiles (id) on delete set null,
  email         text,                                       -- fallback if anonymous
  subject       text not null,
  message       text not null,
  is_emergency  boolean not null default false,
  status        ticket_status not null default 'open',
  created_at    timestamptz not null default now()
);

create index support_tickets_user_idx      on public.support_tickets (user_id);
create index support_tickets_emergency_idx on public.support_tickets (is_emergency) where is_emergency = true;

-- =============================================================================
-- Helper functions
-- =============================================================================

-- Returns true if the given user has a verified, non-expired commercial license.
-- Used by RLS on flight_requests to gate who can accept commercial requests.
create or replace function public.is_verified_commercial_pilot(uid uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1
    from public.pilot_credentials
    where user_id = uid
      and license_type = 'commercial'
      and verified = true
      and (license_expiry is null or license_expiry > current_date)
  );
$$;

-- =============================================================================
-- Triggers
-- =============================================================================

-- Auto-create a profile row when a new auth.users is inserted.
-- For Google OAuth, raw_user_meta_data contains full_name and avatar_url.
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.profiles (id, full_name, avatar_url)
  values (
    new.id,
    coalesce(
      new.raw_user_meta_data->>'full_name',
      new.raw_user_meta_data->>'name',
      split_part(new.email, '@', 1)
    ),
    new.raw_user_meta_data->>'avatar_url'
  )
  on conflict (id) do nothing;
  return new;
end;
$$;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- Decrement seats_available on new booking; flip status to 'full' if it hits zero.
-- SECURITY DEFINER: corre como el owner del schema (postgres), bypassa la RLS de
-- flights. Si corriera como `authenticated`, la policy `flights_update_own` solo
-- dejaría al piloto del vuelo actualizarlo — los pasajeros recibirían 0 rows
-- updated y el contador no bajaría.
create or replace function public.handle_booking_inserted()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  update public.flights
    set seats_available = seats_available - 1,
        status = case when seats_available - 1 = 0 then 'full'::flight_status else status end
  where id = new.flight_id;
  return new;
end;
$$;

create trigger on_booking_inserted
  after insert on public.bookings
  for each row execute function public.handle_booking_inserted();

-- When a booking is cancelled, restore the seat and re-open the flight if it was full.
-- When a booking is marked 'flown', bump the passenger's completed_flights counter.
-- SECURITY DEFINER por la misma razón que handle_booking_inserted (cross-table).
create or replace function public.handle_booking_updated()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if new.status = 'cancelled' and old.status <> 'cancelled' then
    update public.flights
      set seats_available = seats_available + 1,
          status = case when status = 'full' then 'open'::flight_status else status end
    where id = new.flight_id;
  end if;

  if new.status = 'flown' and old.status <> 'flown' then
    update public.profiles
      set completed_flights = completed_flights + 1
    where id = new.passenger_id;

    new.flown_at := coalesce(new.flown_at, now());
  end if;

  return new;
end;
$$;

create trigger on_booking_updated
  before update on public.bookings
  for each row execute function public.handle_booking_updated();

-- Recalculate rating_avg / rating_count whenever a rating is inserted or deleted.
-- SECURITY DEFINER: actualiza profiles.rating_avg del usuario calificado, y la
-- policy profiles_update_own solo deja al user actualizar su propio perfil.
create or replace function public.handle_rating_changed()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  target uuid := coalesce(new.to_user, old.to_user);
begin
  update public.profiles
    set rating_avg   = (select round(avg(stars)::numeric, 2) from public.ratings where to_user = target),
        rating_count = (select count(*) from public.ratings where to_user = target)
  where id = target;
  return coalesce(new, old);
end;
$$;

create trigger on_rating_inserted
  after insert on public.ratings
  for each row execute function public.handle_rating_changed();

create trigger on_rating_deleted
  after delete on public.ratings
  for each row execute function public.handle_rating_changed();

-- Keep profiles.updated_at fresh.
create or replace function public.touch_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at := now();
  return new;
end;
$$;

create trigger profiles_touch_updated_at
  before update on public.profiles
  for each row execute function public.touch_updated_at();
