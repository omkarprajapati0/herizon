-- HERIZON Row Level Security (apply after 0001_init.sql)
-- Rule: users read and write only their own private data.
-- Guardian access is granted only through an explicit, per-journey /
-- per-incident share token via SECURITY DEFINER functions. Location data is
-- never exposed through any publicly readable query.

alter table public.profiles           enable row level security;
alter table public.trusted_contacts   enable row level security;
alter table public.journeys           enable row level security;
alter table public.location_updates   enable row level security;
alter table public.risk_events        enable row level security;
alter table public.emergency_incidents enable row level security;
alter table public.notifications      enable row level security;

-- ---------- profiles ----------
create policy "profiles_select_own"   on public.profiles for select using (auth.uid() = id);
create policy "profiles_insert_own"   on public.profiles for insert with check (auth.uid() = id);
create policy "profiles_update_own"   on public.profiles for update using (auth.uid() = id);

-- ---------- trusted_contacts ----------
create policy "contacts_select_own"  on public.trusted_contacts for select using (auth.uid() = user_id);
create policy "contacts_insert_own"  on public.trusted_contacts for insert with check (auth.uid() = user_id);
create policy "contacts_update_own"  on public.trusted_contacts for update using (auth.uid() = user_id);
create policy "contacts_delete_own"  on public.trusted_contacts for delete using (auth.uid() = user_id);

-- ---------- journeys ----------
create policy "journeys_select_own"  on public.journeys for select using (auth.uid() = user_id);
create policy "journeys_insert_own"  on public.journeys for insert with check (auth.uid() = user_id);
create policy "journeys_update_own"  on public.journeys for update using (auth.uid() = user_id);
create policy "journeys_delete_own"  on public.journeys for delete using (auth.uid() = user_id);

-- ---------- location_updates (ownership via parent journey) ----------
create policy "locations_select_own" on public.location_updates
  for select using (exists (
    select 1 from public.journeys j
    where j.id = journey_id and j.user_id = auth.uid()));
create policy "locations_insert_own" on public.location_updates
  for insert with check (exists (
    select 1 from public.journeys j
    where j.id = journey_id and j.user_id = auth.uid()));

-- ---------- risk_events (ownership via parent journey) ----------
create policy "risk_select_own" on public.risk_events
  for select using (exists (
    select 1 from public.journeys j
    where j.id = journey_id and j.user_id = auth.uid()));
create policy "risk_insert_own" on public.risk_events
  for insert with check (exists (
    select 1 from public.journeys j
    where j.id = journey_id and j.user_id = auth.uid()));
create policy "risk_update_own" on public.risk_events
  for update using (exists (
    select 1 from public.journeys j
    where j.id = journey_id and j.user_id = auth.uid()));

-- ---------- emergency_incidents ----------
create policy "incidents_select_own" on public.emergency_incidents for select using (auth.uid() = user_id);
create policy "incidents_insert_own" on public.emergency_incidents for insert with check (auth.uid() = user_id);
create policy "incidents_update_own" on public.emergency_incidents for update using (auth.uid() = user_id);

-- ---------- notifications ----------
create policy "notifications_select_own" on public.notifications for select using (auth.uid() = user_id);
create policy "notifications_insert_own" on public.notifications for insert with check (auth.uid() = user_id);
create policy "notifications_update_own" on public.notifications for update using (auth.uid() = user_id);

-- ---------- profile bootstrap on signup ----------
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer set search_path = public
as $$
begin
  insert into public.profiles (id, full_name, email, phone)
  values (
    new.id,
    coalesce(new.raw_user_meta_data->>'full_name', 'HERIZON User'),
    new.email,
    new.raw_user_meta_data->>'phone'
  )
  on conflict (id) do nothing;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- ---------- guardian snapshot (authorized by share token) ----------
-- Returns only what a guardian legitimately needs. No open table access.
create or replace function public.guardian_journey_snapshot(p_token uuid)
returns json
language sql
security definer set search_path = public
as $$
  select json_build_object(
    'passenger_name', p.full_name,
    'journey', json_build_object(
      'destination', j.destination,
      'transport_type', j.transport_type,
      'driver_name', j.driver_name,
      'vehicle_number', j.vehicle_number,
      'started_at', j.started_at,
      'status', j.status),
    'last_location', json_build_object(
      'latitude', lu.latitude,
      'longitude', lu.longitude,
      'recorded_at', lu.recorded_at),
    'last_location_at', lu.recorded_at,
    'emergency', (
      select json_build_object(
        'active', true,
        'incident_type', ei.incident_type,
        'created_at', ei.created_at)
      from public.emergency_incidents ei
      where ei.journey_id = j.id and ei.status = 'active'
      order by ei.created_at desc limit 1)
  )
  from public.journeys j
  join public.profiles p on p.id = j.user_id
  left join lateral (
    select latitude, longitude, recorded_at
    from public.location_updates
    where journey_id = j.id
    order by recorded_at desc limit 1
  ) lu on true
  where j.share_token = p_token;
$$;

create or replace function public.guardian_incident_snapshot(p_token uuid)
returns json
language sql
security definer set search_path = public
as $$
  select json_build_object(
    'passenger_name', p.full_name,
    'passenger_phone', p.phone,
    'incident_type', ei.incident_type,
    'status', ei.status,
    'last_known_latitude', ei.last_known_latitude,
    'last_known_longitude', ei.last_known_longitude,
    'last_location_at', ei.last_location_at,
    'created_at', ei.created_at,
    'journey', (
      select json_build_object(
        'destination', j.destination,
        'transport_type', j.transport_type,
        'driver_name', j.driver_name,
        'vehicle_number', j.vehicle_number,
        'started_at', j.started_at)
      from public.journeys j where j.id = ei.journey_id)
  )
  from public.emergency_incidents ei
  join public.profiles p on p.id = ei.user_id
  where ei.share_token = p_token;
$$;

-- ---------- retention helper ----------
-- Call periodically (pg_cron or backend job) to keep only limited history of
-- precise coordinates, per the privacy policy.
create or replace function public.purge_stale_location_updates(p_days integer default 30)
returns integer
language plpgsql
security definer set search_path = public
as $$
declare deleted integer;
begin
  delete from public.location_updates
  where recorded_at < now() - make_interval(days => p_days);
  get diagnostics deleted = row_count;
  return deleted;
end;
$$;
