-- Reaplica as políticas de Storage de forma explícita e sem consultar
-- storage.objects dentro de subconsultas sobre a própria tabela.
-- Isso evita recursão de RLS e mantém o isolamento por missionary_id/update_id.

drop policy if exists missionary_report_files_read on storage.objects;
drop policy if exists missionary_report_files_insert on storage.objects;
drop policy if exists missionary_report_files_delete on storage.objects;

create policy missionary_report_files_read on storage.objects
for select to authenticated
using (
  bucket_id = 'missionary-report-attachments'
  and (
    private.is_admin()
    or exists (
      select 1
      from public.missionaries m
      join public.missionary_updates u on u.missionary_id = m.id
      where m.id::text = (storage.foldername(name))[1]
        and u.id::text = (storage.foldername(name))[2]
        and m.profile_id = (select auth.uid())
    )
  )
);

create policy missionary_report_files_insert on storage.objects
for insert to authenticated
with check (
  bucket_id = 'missionary-report-attachments'
  and exists (
    select 1
    from public.missionaries m
    join public.missionary_updates u on u.missionary_id = m.id
    where m.id::text = (storage.foldername(name))[1]
      and u.id::text = (storage.foldername(name))[2]
      and m.profile_id = (select auth.uid())
      and u.status in ('draft','revision_requested')
  )
);

create policy missionary_report_files_delete on storage.objects
for delete to authenticated
using (
  bucket_id = 'missionary-report-attachments'
  and exists (
    select 1
    from public.missionaries m
    join public.missionary_updates u on u.missionary_id = m.id
    where m.id::text = (storage.foldername(name))[1]
      and u.id::text = (storage.foldername(name))[2]
      and m.profile_id = (select auth.uid())
      and u.status in ('draft','revision_requested')
  )
);
