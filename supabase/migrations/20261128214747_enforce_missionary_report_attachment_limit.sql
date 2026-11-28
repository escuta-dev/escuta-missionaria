-- Enforce the five-attachment limit in the database, not only in the UI.
-- An advisory transaction lock serializes concurrent inserts for the same report.

create or replace function private.enforce_missionary_report_attachment_limit()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  current_count integer;
begin
  perform pg_catalog.pg_advisory_xact_lock(
    pg_catalog.hashtextextended(new.update_id::text, 0)
  );

  select count(*)::integer
    into current_count
  from public.missionary_update_attachments
  where update_id = new.update_id;

  if current_count >= 5 then
    raise exception using
      errcode = '23514',
      message = 'A report may contain no more than five attachments.';
  end if;

  return new;
end;
$$;

revoke all on function private.enforce_missionary_report_attachment_limit() from public, anon, authenticated;

drop trigger if exists enforce_missionary_report_attachment_limit
  on public.missionary_update_attachments;

create trigger enforce_missionary_report_attachment_limit
before insert on public.missionary_update_attachments
for each row
execute function private.enforce_missionary_report_attachment_limit();
