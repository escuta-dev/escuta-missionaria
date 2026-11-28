-- Prevent metadata deletion while its private Storage object still exists.
-- This also blocks cascading report deletion until the physical files are removed
-- through the Supabase Storage API.
create or replace function private.prevent_attachment_metadata_orphan()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if exists (
    select 1
    from storage.objects
    where bucket_id = 'missionary-report-attachments'
      and name = old.storage_path
  ) then
    raise exception 'Remove the attachment from private Storage before deleting its metadata.'
      using errcode = '23514';
  end if;

  return old;
end;
$$;

revoke all on function private.prevent_attachment_metadata_orphan() from public, anon, authenticated;

drop trigger if exists prevent_attachment_metadata_orphan
  on public.missionary_update_attachments;

create trigger prevent_attachment_metadata_orphan
before delete on public.missionary_update_attachments
for each row
execute function private.prevent_attachment_metadata_orphan();
