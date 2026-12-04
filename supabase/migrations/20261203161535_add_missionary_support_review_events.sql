begin;

create table public.missionary_support_review_events (
  id uuid primary key default gen_random_uuid(),
  support_entry_id uuid not null references public.missionary_support_entries(id) on delete restrict,
  action text not null check (action in ('acknowledged', 'correction_requested')),
  note text check (note is null or length(note) <= 1000),
  recorded_by uuid not null references public.profiles(id),
  created_at timestamptz not null default now()
);

create index missionary_support_review_events_entry_created_idx
  on public.missionary_support_review_events(support_entry_id, created_at desc);

alter table public.missionary_support_review_events enable row level security;

create policy "Admins can view support review events"
on public.missionary_support_review_events
for select to authenticated
using (private.is_admin());

create policy "Missionaries can view review events for their own declarations"
on public.missionary_support_review_events
for select to authenticated
using (
  exists (
    select 1
    from public.missionary_support_entries e
    where e.id = support_entry_id
      and e.source_kind = 'declared_direct'
      and e.missionary_id = private.current_missionary_id()
  )
);

create policy "Admins can append support review events"
on public.missionary_support_review_events
for insert to authenticated
with check (private.is_admin() and recorded_by = auth.uid());

revoke all on public.missionary_support_review_events from anon, authenticated;
grant select, insert on public.missionary_support_review_events to authenticated;

commit;