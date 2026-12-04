-- Financial support ledger and church connection requests for the admin hub.
begin;

create table public.missionary_support_entries (
  id uuid primary key default gen_random_uuid(),
  missionary_id uuid not null references public.missionaries(id) on delete restrict,
  source_kind text not null check (source_kind in ('declared_direct', 'intermediated')),
  entry_status text not null default 'reported'
    check (entry_status in ('reported', 'pledged', 'confirmed', 'rejected')),
  amount numeric(12,2) not null check (amount > 0),
  currency char(3) not null default 'BRL' check (currency = 'BRL'),
  source_name text,
  support_date date not null default current_date,
  is_recurring boolean not null default false,
  recurrence_interval text check (recurrence_interval is null or recurrence_interval in ('monthly', 'quarterly', 'annual')),
  description text,
  recorded_by uuid not null references public.profiles(id),
  created_at timestamptz not null default now(),
  constraint support_recurrence_consistency check (
    (is_recurring = false and recurrence_interval is null)
    or (is_recurring = true and recurrence_interval is not null)
  )
);

create index missionary_support_entries_owner_date_idx
  on public.missionary_support_entries(missionary_id, support_date desc);
create index missionary_support_entries_status_idx
  on public.missionary_support_entries(entry_status, source_kind);

alter table public.missionary_support_entries enable row level security;

create policy "Admins can view all support entries"
on public.missionary_support_entries for select to authenticated
using (private.is_admin());

create policy "Missionaries can view their own declared support"
on public.missionary_support_entries for select to authenticated
using (
  source_kind = 'declared_direct'
  and missionary_id = private.current_missionary_id()
);

create policy "Admins can record support entries"
on public.missionary_support_entries for insert to authenticated
with check (private.is_admin() and recorded_by = auth.uid());

create policy "Missionaries can declare direct support"
on public.missionary_support_entries for insert to authenticated
with check (
  source_kind = 'declared_direct'
  and entry_status = 'reported'
  and recorded_by = auth.uid()
  and missionary_id = private.current_missionary_id()
);

create table public.connection_requests (
  id uuid primary key default gen_random_uuid(),
  organization_name text not null check (length(trim(organization_name)) between 2 and 180),
  contact_name text not null check (length(trim(contact_name)) between 2 and 160),
  contact_email text not null check (length(trim(contact_email)) <= 254),
  contact_phone text,
  missionary_id uuid references public.missionaries(id) on delete set null,
  request_reason text not null check (length(trim(request_reason)) between 10 and 5000),
  support_interest boolean not null default false,
  status text not null default 'pending'
    check (status in ('pending', 'under_review', 'awaiting_missionary_consent', 'introduced', 'declined', 'closed')),
  missionary_consent_at timestamptz,
  contact_shared_at timestamptz,
  admin_notes text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint connection_contact_share_requires_consent check (
    contact_shared_at is null or missionary_consent_at is not null
  )
);

create index connection_requests_status_created_idx
  on public.connection_requests(status, created_at desc);
create index connection_requests_missionary_idx
  on public.connection_requests(missionary_id);

create trigger connection_requests_set_updated_at
before update on public.connection_requests
for each row execute function public.set_updated_at();

alter table public.connection_requests enable row level security;

create policy "Admins can manage connection requests"
on public.connection_requests for all to authenticated
using (private.is_admin())
with check (private.is_admin());

revoke all on public.missionary_support_entries, public.connection_requests from anon, authenticated;
grant select, insert on public.missionary_support_entries to authenticated;
grant select, insert, update on public.connection_requests to authenticated;

commit;