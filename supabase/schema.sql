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
  require_voting_id boolean not null default false,
  created_at timestamptz not null default now()
);

alter table public.voting_polls
  add column if not exists require_voting_id boolean not null default false;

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

-- 5. Private allow-list of voting IDs managed from the Admin Dashboard.
create table if not exists public.registered_voting_ids (
  voting_id text primary key
    check (voting_id = upper(btrim(voting_id)) and length(voting_id) between 8 and 64),
  created_at timestamptz not null default now()
);

-- 6. Per-poll email ballot lock (guarantees max 1 vote per registered email per poll)
create table if not exists public.poll_email_votes (
  poll_id text not null references public.voting_polls(id) on delete cascade,
  email text not null references public.registered_voters(email) on delete cascade,
  option_id text not null references public.voting_options(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (poll_id, email)
);

-- Voting ID locks survive allow-list deletion, preventing ID reuse from restoring a vote.
-- They also survive option deletion; admins must use Reset Votes to clear a used ID.
create table if not exists public.poll_voting_id_votes (
  poll_id text not null references public.voting_polls(id) on delete cascade,
  voting_id text not null,
  option_id text not null,
  created_at timestamptz not null default now(),
  primary key (poll_id, voting_id)
);

-- 7. Admin allow-list. Add the UUID of each authorized Supabase Auth user here.
create table if not exists public.admin_users (
  user_id uuid primary key references auth.users(id) on delete cascade,
  created_at timestamptz not null default now()
);

-- Enable Row-Level Security
alter table public.site_state enable row level security;
alter table public.voting_polls enable row level security;
alter table public.voting_options enable row level security;
alter table public.registered_voters enable row level security;
alter table public.registered_voting_ids enable row level security;
alter table public.poll_email_votes enable row level security;
alter table public.poll_voting_id_votes enable row level security;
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
drop policy if exists "Admin manage registered_voting_ids" on public.registered_voting_ids;
drop policy if exists "Admin manage poll_email_votes" on public.poll_email_votes;
drop policy if exists "Admin manage poll_voting_id_votes" on public.poll_voting_id_votes;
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

create policy "Admin manage registered_voting_ids"
  on public.registered_voting_ids for all to authenticated
  using (public.is_admin()) with check (public.is_admin());

create policy "Admin manage poll_email_votes"
  on public.poll_email_votes for all to authenticated
  using (public.is_admin()) with check (public.is_admin());

create policy "Admin manage poll_voting_id_votes"
  on public.poll_voting_id_votes for all to authenticated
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
  public.registered_voters, public.registered_voting_ids,
  public.poll_email_votes, public.poll_voting_id_votes, public.admin_users
  from public, anon, authenticated;
revoke all on public.voting_options_public from public, anon, authenticated;
grant select on public.site_state, public.voting_polls to anon, authenticated;
grant select on public.voting_options_public to anon, authenticated;
grant select, insert, update, delete on public.site_state, public.voting_polls,
  public.voting_options, public.registered_voters, public.registered_voting_ids,
  public.poll_email_votes, public.poll_voting_id_votes
  to authenticated;
grant select on public.admin_users to authenticated;

-- 9. Atomic voting RPC: restricted ballots validate either a confirmed email or an
-- administrator-issued voting ID; neither identity is trusted from client state.
drop function if exists public.cast_poll_vote(text, text, text);
drop function if exists public.cast_poll_vote(text, text);
create or replace function public.cast_poll_vote(
  p_poll_id text,
  p_option_id text,
  p_voting_id text default null
)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_status text;
  v_require_email boolean;
  v_require_voting_id boolean;
  v_clean_email text;
  v_clean_voting_id text;
  v_updated integer;
begin
  select status, require_registered_email, require_voting_id
  into v_status, v_require_email, v_require_voting_id
  from public.voting_polls
  where id = p_poll_id;

  if not found then
    return jsonb_build_object('ok', false, 'reason', 'not_found');
  end if;

  if v_status <> 'open' then
    return jsonb_build_object('ok', false, 'reason', 'closed');
  end if;

  if v_require_email and v_require_voting_id then
    return jsonb_build_object('ok', false, 'reason', 'invalid_poll_configuration');
  end if;

  if not exists (
    select 1 from public.voting_options
    where id = p_option_id and poll_id = p_poll_id
  ) then
    return jsonb_build_object('ok', false, 'reason', 'invalid_option');
  end if;

  if v_require_voting_id then
    v_clean_voting_id := upper(btrim(coalesce(p_voting_id, '')));
    if v_clean_voting_id = '' then
      return jsonb_build_object('ok', false, 'reason', 'voting_id_required');
    end if;

    if not exists (
      select 1 from public.registered_voting_ids
      where voting_id = v_clean_voting_id
    ) then
      return jsonb_build_object('ok', false, 'reason', 'invalid_voting_id');
    end if;

    begin
      insert into public.poll_voting_id_votes (poll_id, voting_id, option_id)
      values (p_poll_id, v_clean_voting_id, p_option_id);
    exception when unique_violation then
      return jsonb_build_object('ok', false, 'reason', 'already_voted');
    end;
  elsif v_require_email then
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

create or replace function public.check_poll_voting_id(
  p_poll_id text,
  p_voting_id text
)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_status text;
  v_require_voting_id boolean;
  v_clean_voting_id text;
  v_option_id text;
begin
  select status, require_voting_id
  into v_status, v_require_voting_id
  from public.voting_polls
  where id = p_poll_id;

  if not found then
    return jsonb_build_object('ok', false, 'reason', 'not_found');
  end if;

  if v_status <> 'open' then
    return jsonb_build_object('ok', false, 'reason', 'closed');
  end if;

  if not v_require_voting_id then
    return jsonb_build_object('ok', false, 'reason', 'invalid_poll_configuration');
  end if;

  v_clean_voting_id := upper(btrim(coalesce(p_voting_id, '')));
  if not exists (
    select 1 from public.registered_voting_ids
    where voting_id = v_clean_voting_id
  ) then
    return jsonb_build_object('ok', false, 'reason', 'invalid_voting_id');
  end if;

  select option_id
  into v_option_id
  from public.poll_voting_id_votes
  where poll_id = p_poll_id and voting_id = v_clean_voting_id;

  return jsonb_build_object(
    'ok', true,
    'voted_option_id', v_option_id
  );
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

revoke all on function public.cast_poll_vote(text, text, text) from public;
revoke all on function public.check_poll_voting_id(text, text) from public, anon;
grant execute on function public.cast_poll_vote(text, text, text) to anon, authenticated;
grant execute on function public.check_poll_voting_id(text, text) to anon, authenticated;
revoke all on function public.get_my_poll_vote(text) from public, anon;
grant execute on function public.get_my_poll_vote(text) to authenticated;
