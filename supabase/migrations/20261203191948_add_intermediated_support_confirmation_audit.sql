begin;

create table public.missionary_support_status_events (
  id uuid primary key default gen_random_uuid(),
  support_entry_id uuid not null references public.missionary_support_entries(id) on delete restrict,
  old_status text not null check (old_status in ('pledged')),
  new_status text not null check (new_status in ('confirmed')),
  recorded_by uuid not null references public.profiles(id),
  created_at timestamptz not null default now()
);

create index missionary_support_status_events_entry_created_idx
  on public.missionary_support_status_events(support_entry_id, created_at desc);

alter table public.missionary_support_status_events enable row level security;

create policy "Admins can view support status events"
on public.missionary_support_status_events
for select to authenticated
using (private.is_admin());

create policy "Admins can append support status events"
on public.missionary_support_status_events
for insert to authenticated
with check (private.is_admin() and recorded_by = auth.uid());

revoke all on public.missionary_support_status_events from anon, authenticated;
grant select, insert on public.missionary_support_status_events to authenticated;

create policy "Admins can confirm pledged intermediary support"
on public.missionary_support_entries
for update to authenticated
using (
  private.is_admin()
  and source_kind = 'intermediated'
  and entry_status = 'pledged'
)
with check (
  private.is_admin()
  and source_kind = 'intermediated'
  and entry_status = 'confirmed'
);

grant update (entry_status) on public.missionary_support_entries to authenticated;

create or replace function public.log_missionary_support_status_change()
returns trigger
language plpgsql
security invoker
set search_path = public
as $$
begin
  if old.entry_status = 'pledged'
     and new.entry_status = 'confirmed'
     and old.source_kind = 'intermediated'
     and new.source_kind = 'intermediated' then
    insert into public.missionary_support_status_events
      (support_entry_id, old_status, new_status, recorded_by)
    values
      (new.id, old.entry_status, new.entry_status, auth.uid());
  else
    raise exception 'Unsupported support status transition';
  end if;
  return new;
end;
$$;

revoke all on function public.log_missionary_support_status_change() from public, anon, authenticated;

create trigger missionary_support_status_change_audit
after update of entry_status on public.missionary_support_entries
for each row
when (old.entry_status is distinct from new.entry_status)
execute function public.log_missionary_support_status_change();

commit;