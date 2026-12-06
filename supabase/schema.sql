-- Youth for Viksit Bharat — Supabase Database Schema & Atomic Voting RPC
-- Paste this ENTIRE file into Supabase SQL Editor (ensure no partial text is highlighted) and click Run.

-- 1. Global website & voting master configuration (single row id = 'main')
create table if not exists public.site_state (
  id text primary key default 'main',
  config jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default now()
);

-- 2. Voting polls
create table if not exists public.voting_polls (
  id text primary key,
  event_id text not null,
  event_name text not null,
  question text not null,
  status text not null default 'open' check (status in ('open', 'closed')),
  allow_multiple_votes boolean not null default true,
  require_registered_email boolean not null default false,
  created_at timestamptz not null default now()
);

-- 3. Candidate / poll options (with face photo, name, subtitle, and vote count)
create table if not exists public.voting_options (
  id text primary key,
  poll_id text not null references public.voting_polls(id) on delete cascade,
  name text not null,
  subtitle text not null default '',
  photo text,
  votes integer not null default 0,
  sort_order integer not null default 0
);

-- 4. Registered voter email allow-list (fed by Admin Dashboard)
create table if not exists public.registered_voters (
  email text primary key,
  created_at timestamptz not null default now()
);

-- 5. Per-poll email ballot lock (guarantees max 1 vote per registered email per poll)
create table if not exists public.poll_email_votes (
  poll_id text not null references public.voting_polls(id) on delete cascade,
  email text not null references public.registered_voters(email) on delete cascade,
  option_id text not null references public.voting_options(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (poll_id, email)
);

-- 6. Admin allow-list. Add the UUID of each authorized Supabase Auth user here.
create table if not exists public.admin_users (
  user_id uuid primary key references auth.users(id) on delete cascade,
  created_at timestamptz not null default now()
);

-- Enable Row-Level Security
alter table public.site_state enable row level security;
alter table public.voting_polls enable row level security;
alter table public.voting_options enable row level security;
alter table public.registered_voters enable row level security;
alter table public.poll_email_votes enable row level security;
alter table public.admin_users enable row level security;

create or replace function public.is_admin()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from public.admin_users
    where user_id = auth.uid()
  );
$$;

revoke all on function public.is_admin() from public, anon;
grant execute on function public.is_admin() to authenticated;

-- Remove the permissive policies from the previous schema.
drop policy if exists "Public read site_state" on public.site_state;
drop policy if exists "Anon upsert site_state" on public.site_state;
drop policy if exists "Public read voting_polls" on public.voting_polls;
drop policy if exists "Anon manage voting_polls" on public.voting_polls;
drop policy if exists "Public read voting_options" on public.voting_options;
drop policy if exists "Anon manage voting_options" on public.voting_options;
drop policy if exists "Public read registered_voters" on public.registered_voters;
drop policy if exists "Anon manage registered_voters" on public.registered_voters;
drop policy if exists "Public read poll_email_votes" on public.poll_email_votes;
drop policy if exists "Anon manage poll_email_votes" on public.poll_email_votes;
drop policy if exists "Admin manage site_state" on public.site_state;
drop policy if exists "Admin manage voting_polls" on public.voting_polls;
drop policy if exists "Admin manage voting_options" on public.voting_options;
drop policy if exists "Admin manage registered_voters" on public.registered_voters;
drop policy if exists "Admin manage poll_email_votes" on public.poll_email_votes;
drop policy if exists "Read own admin status" on public.admin_users;

create policy "Public read site_state"
  on public.site_state for select to anon, authenticated using (true);
create policy "Admin manage site_state"
  on public.site_state for all to authenticated
  using (public.is_admin()) with check (public.is_admin());

create policy "Public read voting_polls"
  on public.voting_polls for select to anon, authenticated using (true);
create policy "Admin manage voting_polls"
  on public.voting_polls for all to authenticated
  using (public.is_admin()) with check (public.is_admin());

create policy "Admin manage voting_options"
  on public.voting_options for all to authenticated
  using (public.is_admin()) with check (public.is_admin());

create policy "Admin manage registered_voters"
  on public.registered_voters for all to authenticated
  using (public.is_admin()) with check (public.is_admin());

create policy "Admin manage poll_email_votes"
  on public.poll_email_votes for all to authenticated
  using (public.is_admin()) with check (public.is_admin());

create policy "Read own admin status"
  on public.admin_users for select to authenticated
  using (user_id = auth.uid());

-- Public clients can see tallies only after results are published.
create or replace view public.voting_options_public as
select
  o.id,
  o.poll_id,
  o.name,
  o.subtitle,
  o.photo,
  case
    when (
      select s.config -> 'votingConfig' -> 'showResults' = 'true'::jsonb
      from public.site_state as s
      where s.id = 'main'
    ) then o.votes
    else 0
  end as votes,
  o.sort_order
from public.voting_options as o;

revoke all on public.site_state, public.voting_polls, public.voting_options,
  public.registered_voters, public.poll_email_votes, public.admin_users
  from public, anon, authenticated;
revoke all on public.voting_options_public from public, anon, authenticated;
grant select on public.site_state, public.voting_polls to anon, authenticated;
grant select on public.voting_options_public to anon, authenticated;
grant select, insert, update, delete on public.site_state, public.voting_polls,
  public.voting_options, public.registered_voters, public.poll_email_votes
  to authenticated;
grant select on public.admin_users to authenticated;

-- 7. Atomic voting RPC: restricted ballots use the authenticated, confirmed email,
-- never an email address supplied by the browser.
drop function if exists public.cast_poll_vote(text, text, text);
drop function if exists public.cast_poll_vote(text, text);
create or replace function public.cast_poll_vote(
  p_poll_id text,
  p_option_id text
)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_status text;
  v_require_email boolean;
  v_clean_email text;
  v_updated integer;
begin
  select status, require_registered_email
  into v_status, v_require_email
  from public.voting_polls
  where id = p_poll_id;

  if not found then
    return jsonb_build_object('ok', false, 'reason', 'not_found');
  end if;

  if v_status <> 'open' then
    return jsonb_build_object('ok', false, 'reason', 'closed');
  end if;

  if not exists (
    select 1 from public.voting_options
    where id = p_option_id and poll_id = p_poll_id
  ) then
    return jsonb_build_object('ok', false, 'reason', 'invalid_option');
  end if;

  if v_require_email then
    if auth.uid() is null then
      return jsonb_build_object('ok', false, 'reason', 'auth_required');
    end if;

    select lower(btrim(email))
    into v_clean_email
    from auth.users
    where id = auth.uid() and email_confirmed_at is not null;

    if coalesce(v_clean_email, '') = '' then
      return jsonb_build_object('ok', false, 'reason', 'email_unverified');
    end if;

    if not exists (
      select 1 from public.registered_voters where email = v_clean_email
    ) then
      return jsonb_build_object('ok', false, 'reason', 'not_registered');
    end if;

    begin
      insert into public.poll_email_votes (poll_id, email, option_id)
      values (p_poll_id, v_clean_email, p_option_id);
    exception when unique_violation then
      return jsonb_build_object('ok', false, 'reason', 'already_voted');
    end;
  end if;

  update public.voting_options
  set votes = votes + 1
  where id = p_option_id and poll_id = p_poll_id;

  get diagnostics v_updated = row_count;
  if v_updated <> 1 then
    return jsonb_build_object('ok', false, 'reason', 'invalid_option');
  end if;

  return jsonb_build_object('ok', true);
end;
$$;

create or replace function public.get_my_poll_vote(p_poll_id text)
returns text
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_clean_email text;
  v_option_id text;
begin
  if auth.uid() is null then
    return null;
  end if;

  select lower(btrim(email))
  into v_clean_email
  from auth.users
  where id = auth.uid() and email_confirmed_at is not null;

  if coalesce(v_clean_email, '') = '' then
    return null;
  end if;

  select option_id
  into v_option_id
  from public.poll_email_votes
  where poll_id = p_poll_id and email = v_clean_email;

  return v_option_id;
end;
$$;

revoke all on function public.cast_poll_vote(text, text) from public;
grant execute on function public.cast_poll_vote(text, text) to anon, authenticated;
revoke all on function public.get_my_poll_vote(text) from public, anon;
grant execute on function public.get_my_poll_vote(text) to authenticated;
