-- Migration 001: SEIskolar Postgres Schema, RLS Policies, Audit Immutability, and Storage
-- Aligned with 01-srs/SRS.md §2.2, §4.3, and §5.1 (RA 10173).

create extension if not exists pgcrypto with schema extensions;

-- 1. Reference tables: regions & schools
create table if not exists public.regions (
  code text primary key,
  name text not null,
  office text not null,
  address text not null default '',
  run_by text not null default 'A DOST Regional Office',
  in_use_from text not null default '',
  until text not null default '',
  in_use boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.schools (
  id text primary key,
  name text not null,
  short text not null,
  code text not null,
  region text not null default 'DOST-VII',
  portal_address text not null default '',
  coordinator text not null default '',
  scholars_count integer not null default 0,
  cleared_count integer not null default 0,
  not_yet_verified_count integer not null default 0,
  oldest_not_filed_days integer,
  primary_color text not null default '#16365c',
  accent_color text not null default '#f2b705',
  grading_lowest text not null default '1.00',
  grading_highest text not null default '5.00',
  higher_is_better boolean not null default true,
  passing_grade text not null default '3.00',
  threshold text not null default '',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- 2. User profiles linked to auth.users
create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  email text unique not null,
  full_name text not null,
  role text not null default 'unassigned'
    check (role in ('scholar', 'coordinator', 'regional', 'central', 'admin', 'unassigned')),
  region_code text not null default '',
  school_id text references public.schools(id) on delete set null,
  phone text not null default '',
  active boolean not null default true,
  signed_in boolean not null default false,
  last_sign_in_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- Non-recursive SECURITY DEFINER helpers for RLS (SRS §2.2)
create or replace function public.my_role()
returns text
language sql
stable
security definer
set search_path = public
as $$
  select coalesce((select role from public.profiles where id = auth.uid() and active = true), 'unassigned');
$$;

create or replace function public.my_school_id()
returns text
language sql
stable
security definer
set search_path = public
as $$
  select (select school_id from public.profiles where id = auth.uid() and active = true);
$$;

create or replace function public.my_region_code()
returns text
language sql
stable
security definer
set search_path = public
as $$
  select coalesce((select region_code from public.profiles where id = auth.uid() and active = true), '');
$$;

create or replace function public.my_email()
returns text
language sql
stable
security definer
set search_path = public
as $$
  select lower(coalesce((select email from public.profiles where id = auth.uid()), ''));
$$;

-- 3. Requirement names & Academic terms
create table if not exists public.requirement_names (
  key text primary key,
  dost_name text not null,
  school_name text not null,
  instructions text not null default '',
  updated_at timestamptz not null default now()
);

create table if not exists public.terms (
  id text primary key,
  school_id text not null references public.schools(id) on delete cascade,
  name text not null,
  type text not null default 'Semester',
  dates text not null default '',
  filing_opens text not null default '',
  added_label text not null default '',
  deadline text not null default '',
  deadline_short text not null default 'Not set yet',
  days_left_text text not null default '',
  checklist jsonb not null default '{"reg":{"enabled":false,"mandatory":true},"grades":{"enabled":false,"mandatory":true}}'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- 4. Scholars & Periodic Report Filings
create table if not exists public.scholars (
  id text primary key,
  profile_id uuid references public.profiles(id) on delete set null,
  name text not null,
  email text not null,
  scholar_number text not null,
  school_id text not null references public.schools(id) on delete restrict,
  school text not null,
  award_year text not null default '2024',
  year_level text not null default '1st year',
  programme text not null default '',
  scholarship_type text not null default 'RA 7687',
  signed_in boolean not null default false,
  cleared boolean not null default false,
  active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.filings (
  id text primary key,
  scholar_id text not null references public.scholars(id) on delete cascade,
  scholar_name text not null,
  scholar_number text not null,
  school_id text not null references public.schools(id) on delete restrict,
  school_name text not null,
  term text not null,
  requirement_key text not null check (requirement_key in ('reg', 'grades')),
  mandatory boolean not null default true,
  state text not null default 'not_started'
    check (state in ('not_started', 'submitted', 'under_review', 'verified', 'returned')),
  claimed_by text not null default '',
  filed_date text not null default '',
  verified_date text not null default '',
  deadline_label text not null default '',
  cleared boolean not null default false,
  doc_kind text not null default 'registration',
  file_name text not null default '',
  file_size text not null default '',
  storage_path text not null default '',
  return_reason text not null default '',
  return_remarks text not null default '',
  return_date text not null default '',
  return_date_short text not null default '',
  grade_lines jsonb not null default '[]'::jsonb,
  versions jsonb not null default '[]'::jsonb,
  history jsonb not null default '[]'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- 5. Release batches & Tuition remittances
create table if not exists public.release_batches (
  id text primary key,
  region text not null,
  term text not null,
  started_meta text not null default '',
  sent_date text not null default '',
  approved_date text not null default '',
  approved_by text not null default '',
  released_date text not null default '',
  status text not null default 'draft'
    check (status in ('draft', 'sent', 'returned', 'approved', 'released')),
  total_count integer not null default 0,
  benefits jsonb not null default '[]'::jsonb,
  return_reason text not null default '',
  scholars jsonb not null default '[]'::jsonb,
  taken_off jsonb not null default '[]'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.remittances (
  id text primary key,
  number text not null,
  school_id text not null references public.schools(id) on delete restrict,
  school_name text not null,
  term text not null,
  sent_date text not null default '',
  amount text not null default '',
  scholar_count integer not null default 0,
  proof_label text not null default '',
  status text not null default 'sent'
    check (status in ('sent', 'received', 'disputed', 'settled')),
  dispute_date text not null default '',
  dispute_reason text not null default '',
  scholars jsonb not null default '[]'::jsonb,
  credited_total_base integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- 6. Benefits, rules, scholar overrides, proposals, transfers
create table if not exists public.benefits (
  id text primary key,
  name text not null,
  ceiling text not null,
  frequency text not null,
  basis text not null default 'Agreement §VI',
  updated_at timestamptz not null default now()
);

create table if not exists public.benefit_rules (
  id text primary key,
  title text not null,
  summary text not null,
  created_at timestamptz not null default now()
);

create table if not exists public.scholar_benefit_overrides (
  id text primary key,
  scholar_name text not null,
  meta text not null default '',
  from_rule jsonb not null default '[]'::jsonb,
  overrides jsonb not null default '[]'::jsonb,
  updated_at timestamptz not null default now()
);

create table if not exists public.proposals (
  id text primary key,
  title text not null,
  region text not null default 'DOST-VII',
  proposed_by text not null,
  sent_date text not null default '',
  kind text not null,
  target text not null,
  change text not null,
  reason text not null,
  status text not null default 'pending'
    check (status in ('pending', 'approved', 'rejected')),
  decision_reason text not null default '',
  decision_date text not null default '',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.transfers (
  id uuid primary key default gen_random_uuid(),
  scholar text not null,
  detail text not null,
  created_at timestamptz not null default now()
);

-- 7. Append-only immutable Audit Log (SRS §2.2 & NIST AU-2/AU-3)
create table if not exists public.audit_logs (
  id uuid primary key default gen_random_uuid(),
  occurred_at timestamptz not null default now(),
  actor_id uuid references auth.users(id) on delete set null,
  actor_name text not null,
  actor_role text not null,
  action text not null,
  entity_type text not null,
  entity_id text not null default '',
  summary text not null,
  before_state text not null default '',
  after_state text not null default ''
);

create or replace function public.prevent_audit_mutation()
returns trigger
language plpgsql
as $$
begin
  raise exception 'audit_logs is append-only; updates and deletes are prohibited (SRS §2.2)';
end;
$$;

drop trigger if exists trg_audit_logs_immutable on public.audit_logs;
create trigger trg_audit_logs_immutable
  before update or delete on public.audit_logs
  for each row execute function public.prevent_audit_mutation();

-- 8. Enable RLS on all tables
alter table public.regions enable row level security;
alter table public.schools enable row level security;
alter table public.profiles enable row level security;
alter table public.requirement_names enable row level security;
alter table public.terms enable row level security;
alter table public.scholars enable row level security;
alter table public.filings enable row level security;
alter table public.release_batches enable row level security;
alter table public.remittances enable row level security;
alter table public.benefits enable row level security;
alter table public.benefit_rules enable row level security;
alter table public.scholar_benefit_overrides enable row level security;
alter table public.proposals enable row level security;
alter table public.transfers enable row level security;
alter table public.audit_logs enable row level security;

-- Regions policies
create policy "regions_select_auth" on public.regions
  for select to authenticated using (true);
create policy "regions_write_admin" on public.regions
  for all to authenticated using (public.my_role() = 'admin') with check (public.my_role() = 'admin');

-- Schools policies
create policy "schools_select_auth" on public.schools
  for select to authenticated using (true);
create policy "schools_insert_staff" on public.schools
  for insert to authenticated with check (public.my_role() in ('regional', 'admin'));
create policy "schools_update_authorized" on public.schools
  for update to authenticated
  using (
    public.my_role() in ('regional', 'central', 'admin')
    or (public.my_role() = 'coordinator' and id = public.my_school_id())
  )
  with check (
    public.my_role() in ('regional', 'central', 'admin')
    or (public.my_role() = 'coordinator' and id = public.my_school_id())
  );

-- Profiles policies
create policy "profiles_select_scoped" on public.profiles
  for select to authenticated
  using (
    id = auth.uid()
    or public.my_role() in ('central', 'admin', 'regional')
    or (public.my_role() = 'coordinator' and school_id = public.my_school_id())
  );
create policy "profiles_update_self_or_admin" on public.profiles
  for update to authenticated
  using (
    id = auth.uid()
    or public.my_role() in ('admin', 'regional')
  )
  with check (
    id = auth.uid()
    or public.my_role() in ('admin', 'regional')
  );

-- Requirement names policies
create policy "req_names_select_auth" on public.requirement_names
  for select to authenticated using (true);
create policy "req_names_write_coord" on public.requirement_names
  for all to authenticated
  using (public.my_role() in ('coordinator', 'regional', 'admin'))
  with check (public.my_role() in ('coordinator', 'regional', 'admin'));

-- Terms policies
create policy "terms_select_auth" on public.terms
  for select to authenticated using (true);
create policy "terms_write_coord_regional" on public.terms
  for all to authenticated
  using (
    public.my_role() in ('regional', 'admin')
    or (public.my_role() = 'coordinator' and school_id = public.my_school_id())
  )
  with check (
    public.my_role() in ('regional', 'admin')
    or (public.my_role() = 'coordinator' and school_id = public.my_school_id())
  );

-- Scholars policies (SRS §2.2: scholars read own row only; coordinator reads own school; DOST reads all/region)
create policy "scholars_select_scoped" on public.scholars
  for select to authenticated
  using (
    (public.my_role() = 'scholar' and (profile_id = auth.uid() or lower(email) = public.my_email()))
    or (public.my_role() = 'coordinator' and school_id = public.my_school_id())
    or public.my_role() in ('regional', 'central', 'admin')
  );
create policy "scholars_write_dost" on public.scholars
  for all to authenticated
  using (public.my_role() in ('regional', 'central', 'admin'))
  with check (public.my_role() in ('regional', 'central', 'admin'));

-- Filings policies (SRS §2.2: scholars see/update own filings only; coordinator reads own school; DOST checks)
create policy "filings_select_scoped" on public.filings
  for select to authenticated
  using (
    (public.my_role() = 'scholar' and exists (
      select 1 from public.scholars s
      where s.id = filings.scholar_id
        and (s.profile_id = auth.uid() or lower(s.email) = public.my_email())
    ))
    or (public.my_role() = 'coordinator' and school_id = public.my_school_id())
    or public.my_role() in ('regional', 'central', 'admin')
  );
create policy "filings_update_scholar_or_regional" on public.filings
  for update to authenticated
  using (
    public.my_role() = 'regional'
    or (public.my_role() = 'scholar' and exists (
      select 1 from public.scholars s
      where s.id = filings.scholar_id
        and (s.profile_id = auth.uid() or lower(s.email) = public.my_email())
    ))
  )
  with check (
    public.my_role() = 'regional'
    or (public.my_role() = 'scholar' and exists (
      select 1 from public.scholars s
      where s.id = filings.scholar_id
        and (s.profile_id = auth.uid() or lower(s.email) = public.my_email())
    ))
  );
create policy "filings_insert_regional_or_scholar" on public.filings
  for insert to authenticated
  with check (public.my_role() in ('regional', 'scholar', 'admin'));

-- Release batches policies
create policy "batches_select_scoped" on public.release_batches
  for select to authenticated
  using (
    public.my_role() in ('regional', 'central', 'admin', 'scholar')
  );
create policy "batches_write_dost" on public.release_batches
  for all to authenticated
  using (public.my_role() in ('regional', 'central'))
  with check (public.my_role() in ('regional', 'central'));

-- Remittances policies
create policy "remittances_select_scoped" on public.remittances
  for select to authenticated
  using (
    public.my_role() in ('regional', 'central', 'admin')
    or (public.my_role() in ('coordinator', 'scholar') and school_id = public.my_school_id())
  );
create policy "remittances_write_regional_coord" on public.remittances
  for all to authenticated
  using (
    public.my_role() = 'regional'
    or (public.my_role() = 'coordinator' and school_id = public.my_school_id())
  )
  with check (
    public.my_role() = 'regional'
    or (public.my_role() = 'coordinator' and school_id = public.my_school_id())
  );

-- Benefits, rules & overrides policies
create policy "benefits_select_auth" on public.benefits for select to authenticated using (true);
create policy "benefits_write_central" on public.benefits
  for all to authenticated using (public.my_role() = 'central') with check (public.my_role() = 'central');

create policy "benefit_rules_select_auth" on public.benefit_rules for select to authenticated using (true);
create policy "benefit_rules_write_central" on public.benefit_rules
  for all to authenticated using (public.my_role() = 'central') with check (public.my_role() = 'central');

create policy "scholar_overrides_select_auth" on public.scholar_benefit_overrides for select to authenticated using (true);
create policy "scholar_overrides_write_central" on public.scholar_benefit_overrides
  for all to authenticated using (public.my_role() = 'central') with check (public.my_role() = 'central');

-- Proposals policies
create policy "proposals_select_dost" on public.proposals
  for select to authenticated using (public.my_role() in ('regional', 'central', 'admin'));
create policy "proposals_insert_regional" on public.proposals
  for insert to authenticated with check (public.my_role() = 'regional');
create policy "proposals_update_central" on public.proposals
  for update to authenticated using (public.my_role() = 'central') with check (public.my_role() = 'central');

-- Transfers policies
create policy "transfers_select_dost" on public.transfers
  for select to authenticated using (public.my_role() in ('regional', 'central', 'admin'));
create policy "transfers_insert_regional" on public.transfers
  for insert to authenticated with check (public.my_role() = 'regional');

-- Audit logs policies (SRS §2.2: scholars and coordinators have 0 rows!)
create policy "audit_select_dost_only" on public.audit_logs
  for select to authenticated using (public.my_role() in ('regional', 'central', 'admin'));
create policy "audit_insert_authenticated" on public.audit_logs
  for insert to authenticated with check (auth.uid() is not null);

-- 9. Storage bucket for real scholar document uploads
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'submissions',
  'submissions',
  false,
  10485760,
  array['application/pdf', 'image/jpeg', 'image/png', 'image/webp']
)
on conflict (id) do nothing;

create policy "submissions_upload_auth" on storage.objects
  for insert to authenticated
  with check (bucket_id = 'submissions');

create policy "submissions_read_auth" on storage.objects
  for select to authenticated
  using (bucket_id = 'submissions');

-- 10. Server-side RPC for real account provisioning (Admin creates DOST staff; Regional creates Scholar/Coordinator)
create or replace function public.provision_user_account(
  p_email text,
  p_password text,
  p_full_name text,
  p_role text,
  p_region_code text default '',
  p_school_id text default null
)
returns uuid
language plpgsql
security definer
set search_path = public, auth, extensions
as $$
declare
  v_caller_role text;
  v_user_id uuid;
  v_norm_email text := lower(trim(p_email));
begin
  v_caller_role := public.my_role();

  if v_caller_role = 'admin' and p_role not in ('regional', 'central', 'admin') then
    raise exception 'System administrators can only provision DOST staff accounts.';
  elsif v_caller_role = 'regional' and p_role not in ('scholar', 'coordinator') then
    raise exception 'Regional Office staff can only provision Scholar and Coordinator accounts.';
  elsif v_caller_role not in ('admin', 'regional') then
    raise exception 'You are not authorized to create user accounts.';
  end if;

  if exists (select 1 from auth.users where lower(email) = v_norm_email) then
    raise exception 'An account with email % already exists.', v_norm_email;
  end if;

  v_user_id := gen_random_uuid();

  insert into auth.users (
    instance_id,
    id,
    aud,
    role,
    email,
    encrypted_password,
    email_confirmed_at,
    raw_app_meta_data,
    raw_user_meta_data,
    created_at,
    updated_at,
    confirmation_token,
    email_change,
    email_change_token_new,
    recovery_token
  ) values (
    '00000000-0000-0000-0000-000000000000',
    v_user_id,
    'authenticated',
    'authenticated',
    v_norm_email,
    crypt(coalesce(nullif(p_password, ''), 'Seiskolar2026!'), gen_salt('bf')),
    now(),
    jsonb_build_object('provider', 'email', 'providers', array['email'], 'user_role', p_role),
    jsonb_build_object('full_name', trim(p_full_name)),
    now(),
    now(),
    '',
    '',
    '',
    ''
  );

  insert into auth.identities (
    id,
    user_id,
    provider_id,
    identity_data,
    provider,
    last_sign_in_at,
    created_at,
    updated_at
  ) values (
    gen_random_uuid(),
    v_user_id,
    v_user_id::text,
    jsonb_build_object('sub', v_user_id::text, 'email', v_norm_email, 'email_verified', true, 'phone_verified', false),
    'email',
    now(),
    now(),
    now()
  );

  insert into public.profiles (id, email, full_name, role, region_code, school_id, active, signed_in)
  values (v_user_id, v_norm_email, trim(p_full_name), p_role, coalesce(p_region_code, ''), p_school_id, true, false);

  return v_user_id;
end;
$$;

grant execute on function public.provision_user_account(text, text, text, text, text, text) to authenticated;
