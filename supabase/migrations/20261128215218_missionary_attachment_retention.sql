-- Track a fixed 24-month retention window for attachments after report approval.
alter table public.missionary_updates
  add column if not exists approved_at timestamptz,
  add column if not exists attachments_retention_expires_at timestamptz;

-- Backfill the existing approved report using its recorded administrative review timestamp.
update public.missionary_updates
set approved_at = coalesce(reviewed_at, updated_at),
    attachments_retention_expires_at = coalesce(reviewed_at, updated_at) + interval '24 months'
where status = 'approved'
  and approved_at is null;

create or replace function private.set_missionary_report_attachment_retention()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if new.status = 'approved' and old.status is distinct from 'approved' then
    new.approved_at := now();
    new.attachments_retention_expires_at := now() + interval '24 months';
  elsif old.approved_at is not null and old.status = 'approved' and new.status = 'approved' then
    new.approved_at := old.approved_at;
    new.attachments_retention_expires_at := old.attachments_retention_expires_at;
  end if;

  return new;
end;
$$;

revoke all on function private.set_missionary_report_attachment_retention() from public, anon, authenticated;

drop trigger if exists missionary_report_attachment_retention
  on public.missionary_updates;

create trigger missionary_report_attachment_retention
before update of status on public.missionary_updates
for each row
execute function private.set_missionary_report_attachment_retention();
