-- HERIZON DEMO MODE SEED DATA.
-- Apply ONLY to a demo/development Supabase project, never production.
-- Every row below belongs to the demo account:
--   email: demo@herizon.app   password: herizon-demo
-- Create that auth user first (Supabase Dashboard -> Authentication -> Add user),
-- then run this file so the seed rows attach to it.

do $$
declare demo_user uuid;
begin
  select id into demo_user from auth.users where email = 'demo@herizon.app';
  if demo_user is null then
    raise notice 'Demo auth user missing; skipping demo seed.';
    return;
  end if;

  insert into public.profiles (id, full_name, email, phone)
  values (demo_user, 'Demo Passenger', 'demo@herizon.app', '+919000000001')
  on conflict (id) do update set full_name = excluded.full_name;

  insert into public.trusted_contacts
    (user_id, contact_name, phone, relationship, is_primary)
  values
    (demo_user, 'Demo Guardian One', '+919000000002', 'Sister', true),
    (demo_user, 'Demo Guardian Two', '+919000000003', 'Friend', false),
    (demo_user, 'Demo Guardian Three', '+919000000004', 'Parent', false);
end;
$$;
