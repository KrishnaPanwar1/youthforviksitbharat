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

-- Enable Row-Level Security
alter table public.site_state enable row level security;
alter table public.voting_polls enable row level security;
alter table public.voting_options enable row level security;
alter table public.registered_voters enable row level security;
alter table public.poll_email_votes enable row level security;

-- Read/write policies
drop policy if exists "Public read site_state" on public.site_state;
create policy "Public read site_state" on public.site_state for select using (true);
drop policy if exists "Anon upsert site_state" on public.site_state;
create policy "Anon upsert site_state" on public.site_state for all using (true) with check (true);

drop policy if exists "Public read voting_polls" on public.voting_polls;
create policy "Public read voting_polls" on public.voting_polls for select using (true);
drop policy if exists "Anon manage voting_polls" on public.voting_polls;
create policy "Anon manage voting_polls" on public.voting_polls for all using (true) with check (true);

drop policy if exists "Public read voting_options" on public.voting_options;
create policy "Public read voting_options" on public.voting_options for select using (true);
drop policy if exists "Anon manage voting_options" on public.voting_options;
create policy "Anon manage voting_options" on public.voting_options for all using (true) with check (true);

drop policy if exists "Public read registered_voters" on public.registered_voters;
create policy "Public read registered_voters" on public.registered_voters for select using (true);
drop policy if exists "Anon manage registered_voters" on public.registered_voters;
create policy "Anon manage registered_voters" on public.registered_voters for all using (true) with check (true);

drop policy if exists "Public read poll_email_votes" on public.poll_email_votes;
create policy "Public read poll_email_votes" on public.poll_email_votes for select using (true);
drop policy if exists "Anon manage poll_email_votes" on public.poll_email_votes;
create policy "Anon manage poll_email_votes" on public.poll_email_votes for all using (true) with check (true);

-- 6. Atomic vote casting RPC (uses scalar variables so it compiles cleanly in one batch)
create or replace function public.cast_poll_vote(
  p_poll_id text,
  p_option_id text,
  p_voter_email text default null
)
returns jsonb
language plpgsql
security definer
as $$
declare
  v_status text;
  v_require_email boolean;
  v_clean_email text;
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

  if v_require_email then
    v_clean_email := lower(trim(coalesce(p_voter_email, '')));
    if v_clean_email = '' or not exists (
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

  return jsonb_build_object('ok', true);
end;
$$;
