begin;

-- Administrative support creation is limited to the intermediary workflow.
drop policy if exists "Admins can record support entries"
  on public.missionary_support_entries;

create policy "Admins can record intermediary pledged support"
  on public.missionary_support_entries
  for insert to authenticated
  with check (
    (select private.is_admin())
    and source_kind = 'intermediated'
    and entry_status = 'pledged'
    and recorded_by = (select auth.uid())
  );

-- Review events may only reference a direct declaration.
drop policy if exists "Admins can append support review events"
  on public.missionary_support_review_events;

create policy "Admins can append review events for direct declarations"
  on public.missionary_support_review_events
  for insert to authenticated
  with check (
    (select private.is_admin())
    and recorded_by = (select auth.uid())
    and exists (
      select 1
      from public.missionary_support_entries e
      where e.id = missionary_support_review_events.support_entry_id
        and e.source_kind = 'declared_direct'
    )
  );

-- Status events are append-only records produced by the trusted trigger.
drop policy if exists "Admins can append support status events"
  on public.missionary_support_status_events;

-- SECURITY DEFINER is required because authenticated users no longer have
-- a direct INSERT policy on the status-event table. The fixed empty search_path
-- and schema-qualified objects prevent search_path substitution.
create or replace function public.log_missionary_support_status_change()
returns trigger
language plpgsql
security definer
set search_path = ''
as $function$
begin
  if old.entry_status = 'pledged'
     and new.entry_status = 'confirmed'
     and old.source_kind = 'intermediated'
     and new.source_kind = 'intermediated' then
    insert into public.missionary_support_status_events
      (support_entry_id, old_status, new_status, recorded_by)
    values
      (new.id, old.entry_status, new.entry_status, (select auth.uid()));
  else
    raise exception 'Unsupported support status transition';
  end if;
  return new;
end;
$function$;

commit;
