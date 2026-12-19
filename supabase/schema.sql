-- Wedding invitation backend. Run once in Supabase: SQL Editor > New query > paste > Run.
-- Design: all tables are private (RLS on, no public policies). Guests only talk to two
-- SECURITY DEFINER functions that act on ONE invitation, identified by its secret code.
-- Admins (rows in public.admins) get full access through RLS after signing in.

create extension if not exists pgcrypto;

create table if not exists public.guests (
  id uuid primary key default gen_random_uuid(),
  full_name text not null check (char_length(full_name) between 1 and 120),
  code text not null unique check (code ~ '^[A-Z0-9]{8}$'),
  max_guests int not null default 1 check (max_guests between 1 and 10),
  expires_at timestamptz,
  created_at timestamptz not null default now()
);

create table if not exists public.rsvps (
  guest_id uuid primary key references public.guests(id) on delete cascade, -- one RSVP per invitation
  attending boolean not null,
  party_size int not null check (party_size between 0 and 10),
  meal text check (meal in ('Roasted chicken','Herb-crusted fish','Wild mushroom risotto (vegetarian)')),
  dietary text check (char_length(dietary) <= 300),
  message text check (char_length(message) <= 1000),
  responded_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check ((attending and party_size >= 1) or (not attending and party_size = 0))
);

create table if not exists public.admins (user_id uuid primary key references auth.users(id) on delete cascade);
create table if not exists public.rsvp_attempts (ip_addr text not null, at timestamptz not null default now());
create index if not exists rsvp_attempts_idx on public.rsvp_attempts (ip_addr, at);

alter table public.guests enable row level security;
alter table public.rsvps enable row level security;
alter table public.admins enable row level security;
alter table public.rsvp_attempts enable row level security;   -- no policies: nobody but functions can touch it
revoke all on public.guests, public.rsvps, public.admins, public.rsvp_attempts from anon;

create or replace function public.is_admin() returns boolean
language sql stable security definer set search_path = '' as
$$ select exists (select 1 from public.admins where user_id = (select auth.uid())) $$;
revoke all on function public.is_admin() from public, anon;
grant execute on function public.is_admin() to authenticated;

drop policy if exists admin_all on public.guests;
create policy admin_all on public.guests for all to authenticated using (public.is_admin()) with check (public.is_admin());
drop policy if exists admin_all on public.rsvps;
create policy admin_all on public.rsvps for all to authenticated using (public.is_admin()) with check (public.is_admin());
drop policy if exists own_row on public.admins;
create policy own_row on public.admins for select to authenticated using (user_id = (select auth.uid()));

-- Client IP as seen by the Supabase gateway (Cloudflare header first; it cannot be set by the visitor).
create or replace function public._ip() returns text language sql stable security definer set search_path = '' as
$$ select coalesce(
     nullif(nullif(current_setting('request.headers', true), '')::json ->> 'cf-connecting-ip', ''),
     nullif(split_part(coalesce(nullif(current_setting('request.headers', true), '')::json ->> 'x-forwarded-for', ''), ',', 1), ''),
     'unknown') $$;
revoke all on function public._ip() from public, anon, authenticated;

create or replace function public.get_invitation(p_code text) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare g public.guests; r public.rsvps; ip text := public._ip();
begin
  delete from public.rsvp_attempts where at < now() - interval '1 day';
  if (select count(*) from public.rsvp_attempts where ip_addr = ip and at > now() - interval '10 minutes') >= 10 then
    return jsonb_build_object('ok', false, 'error', 'too_many_attempts'); end if;
  select * into g from public.guests where code = upper(btrim(coalesce(p_code, '')));
  if not found then
    insert into public.rsvp_attempts(ip_addr) values (ip);
    return jsonb_build_object('ok', false, 'error', 'invalid_code'); end if;
  if g.expires_at is not null and g.expires_at < now() then
    return jsonb_build_object('ok', false, 'error', 'expired_code'); end if;
  select * into r from public.rsvps where guest_id = g.id;
  return jsonb_build_object('ok', true, 'name', g.full_name, 'max_guests', g.max_guests,
    'rsvp', case when r.guest_id is null then null else jsonb_build_object(
      'attending', r.attending, 'party_size', r.party_size, 'meal', r.meal, 'dietary', r.dietary, 'message', r.message) end);
end $$;

create or replace function public.submit_rsvp(p_code text, p_attending boolean, p_party_size int,
  p_meal text, p_dietary text, p_message text) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare g public.guests; r public.rsvps; ip text := public._ip();
  meal text := nullif(btrim(p_meal), ''); diet text := nullif(btrim(p_dietary), ''); msg text := nullif(btrim(p_message), '');
begin
  if (select count(*) from public.rsvp_attempts where ip_addr = ip and at > now() - interval '10 minutes') >= 10 then
    return jsonb_build_object('ok', false, 'error', 'too_many_attempts'); end if;
  select * into g from public.guests where code = upper(btrim(coalesce(p_code, '')));
  if not found then
    insert into public.rsvp_attempts(ip_addr) values (ip);
    return jsonb_build_object('ok', false, 'error', 'invalid_code'); end if;
  if g.expires_at is not null and g.expires_at < now() then
    return jsonb_build_object('ok', false, 'error', 'expired_code'); end if;
  if p_attending is null or p_party_size is null
     or (p_attending and (p_party_size < 1 or p_party_size > g.max_guests))
     or (not p_attending and p_party_size <> 0) then
    return jsonb_build_object('ok', false, 'error', 'invalid_party_size'); end if;
  if p_attending and (meal is null or meal not in ('Roasted chicken','Herb-crusted fish','Wild mushroom risotto (vegetarian)'))
     or char_length(coalesce(diet, '')) > 300 or char_length(coalesce(msg, '')) > 1000 then
    return jsonb_build_object('ok', false, 'error', 'invalid_input'); end if;
  if not p_attending then meal := null; end if;
  select * into r from public.rsvps where guest_id = g.id;
  if found and r.updated_at > now() - interval '5 seconds' then
    return jsonb_build_object('ok', false, 'error', 'slow_down'); end if;
  insert into public.rsvps(guest_id, attending, party_size, meal, dietary, message)
    values (g.id, p_attending, p_party_size, meal, diet, msg)
  on conflict (guest_id) do update set attending = excluded.attending, party_size = excluded.party_size,
    meal = excluded.meal, dietary = excluded.dietary, message = excluded.message, updated_at = now();
  return jsonb_build_object('ok', true, 'attending', p_attending, 'party_size', p_party_size);
end $$;

revoke all on function public.get_invitation(text), public.submit_rsvp(text, boolean, int, text, text, text) from public;
grant execute on function public.get_invitation(text), public.submit_rsvp(text, boolean, int, text, text, text) to anon, authenticated;
