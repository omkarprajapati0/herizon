-- HERIZON schema (apply first)
-- Tables, foreign keys, indexes and constraints.

create extension if not exists "pgcrypto";

-- ---------- profiles ----------
create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  full_name text not null check (char_length(full_name) between 1 and 120),
  email text not null,
  phone text,
  emergency_pin_hash text,
  emergency_pin_salt text,
  fake_pin_hash text,
  fake_pin_salt text,
  safety_check_interval_minutes integer not null default 15
    check (safety_check_interval_minutes between 5 and 60),
  created_at timestamptz not null default now()
);

-- ---------- trusted_contacts ----------
create table if not exists public.trusted_contacts (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  contact_name text not null check (char_length(contact_name) between 1 and 120),
  phone text not null,
  relationship text not null default 'Friend',
  is_primary boolean not null default false,
  notify_on_journey_start boolean not null default true,
  created_at timestamptz not null default now(),
  constraint trusted_contacts_phone_format
    check (phone ~ '^\+?[0-9]{7,15}$')
);

-- ---------- journeys ----------
create table if not exists public.journeys (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  start_location text not null,
  start_latitude double precision,
  start_longitude double precision,
  destination text not null,
  dest_latitude double precision,
  dest_longitude double precision,
  transport_type text not null,
  driver_name text,
  vehicle_number text,
  status text not null default 'active'
    check (status in ('active', 'completed', 'cancelled', 'emergency')),
  contacts_to_notify uuid[] not null default '{}',
  route_polyline text,
  expected_duration_seconds integer,
  started_at timestamptz not null default now(),
  ended_at timestamptz,
  share_token uuid not null default gen_random_uuid()
);

create index if not exists idx_journeys_user_started
  on public.journeys (user_id, started_at desc);
create index if not exists idx_journeys_status_active
  on public.journeys (user_id) where status = 'active';

-- ---------- location_updates ----------
create table if not exists public.location_updates (
  id uuid primary key default gen_random_uuid(),
  journey_id uuid not null references public.journeys(id) on delete cascade,
  latitude double precision not null,
  longitude double precision not null,
  accuracy double precision,
  recorded_at timestamptz not null default now(),
  constraint location_updates_lat_range check (latitude between -90 and 90),
  constraint location_updates_lng_range check (longitude between -180 and 180)
);

create index if not exists idx_location_updates_journey_time
  on public.location_updates (journey_id, recorded_at desc);

-- ---------- risk_events ----------
create table if not exists public.risk_events (
  id uuid primary key default gen_random_uuid(),
  journey_id uuid not null references public.journeys(id) on delete cascade,
  event_type text not null check (event_type in (
    'journey_started', 'journey_completed',
    'route_deviation', 'unexpected_stop', 'duration_overdue',
    'gps_interruption', 'safety_verification_prompted',
    'safety_verification_confirmed', 'safety_verification_missed',
    'risk_level_changed', 'silent_sos', 'fake_pin_sos',
    'manual_sos', 'emergency_escalated')),
  risk_score integer check (risk_score between 0 and 100),
  risk_level text check (risk_level in ('low', 'medium', 'high', 'critical')),
  description text not null,
  signals jsonb,
  acknowledged boolean not null default false,
  acknowledged_at timestamptz,
  created_at timestamptz not null default now()
);

create index if not exists idx_risk_events_journey_time
  on public.risk_events (journey_id, created_at desc);

-- ---------- emergency_incidents ----------
create table if not exists public.emergency_incidents (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  journey_id uuid references public.journeys(id) on delete set null,
  incident_type text not null check (incident_type in (
    'silent_sos', 'fake_pin_sos', 'manual_sos', 'escalated_no_response')),
  status text not null default 'active'
    check (status in ('active', 'resolved')),
  last_known_latitude double precision,
  last_known_longitude double precision,
  last_location_at timestamptz,
  resolved_at timestamptz,
  share_token uuid not null default gen_random_uuid(),
  created_at timestamptz not null default now()
);

create index if not exists idx_emergency_incidents_user_time
  on public.emergency_incidents (user_id, created_at desc);

-- ---------- notifications ----------
create table if not exists public.notifications (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  incident_id uuid references public.emergency_incidents(id) on delete cascade,
  journey_id uuid references public.journeys(id) on delete cascade,
  recipient text not null,
  recipient_contact_id uuid references public.trusted_contacts(id) on delete set null,
  notification_type text not null check (notification_type in (
    'journey_started', 'safety_verification', 'emergency',
    'test', 'low_battery_notice')),
  channel text not null default 'push' check (channel in ('push', 'sms', 'inapp')),
  delivery_status text not null default 'pending'
    check (delivery_status in ('pending', 'sent', 'failed', 'simulated')),
  provider_response text,
  created_at timestamptz not null default now(),
  delivered_at timestamptz
);

create index if not exists idx_notifications_user_time
  on public.notifications (user_id, created_at desc);
