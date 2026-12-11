-- Protect administrative review and attachment-retention metadata from missionary inserts/updates.

create or replace function private.guard_missionary_update()
returns trigger
language plpgsql
security definer
set search_path = ''
as $function$
begin
  if auth.uid() is not null and not private.is_admin() then
    if old.missionary_id <> private.current_missionary_id()
       or new.id is distinct from old.id
       or new.missionary_id is distinct from old.missionary_id
       or new.reporting_period_id is distinct from old.reporting_period_id
       or new.created_at is distinct from old.created_at
       or new.approved_at is distinct from old.approved_at
       or new.attachments_retention_expires_at is distinct from old.attachments_retention_expires_at
       or old.status not in ('draft', 'revision_requested')
       or new.status not in ('draft', 'submitted') then
      raise exception 'Relatorio indisponivel para edicao ou transicao nao permitida';
    end if;

    if exists (
      select 1
      from public.reporting_periods rp
      where rp.id = old.reporting_period_id
        and rp.period_start > current_date
    ) then
      raise exception 'O periodo de relatorio ainda nao comecou';
    end if;

    if old.status = 'revision_requested' then
      new.reviewed_by := null;
      new.reviewed_at := null;
      new.review_note := null;
    elsif new.reviewed_by is not null
       or new.reviewed_at is not null
       or new.review_note is not null then
      raise exception 'Missionario nao pode alterar dados da avaliacao administrativa';
    end if;
  end if;

  if new.status = 'submitted' and old.status is distinct from 'submitted' then
    new.submitted_at := now();
  elsif new.status = 'draft' then
    new.submitted_at := null;
  end if;

  return new;
end;
$function$;

create or replace function private.guard_new_missionary_update()
returns trigger
language plpgsql
security definer
set search_path = ''
as $function$
begin
  if auth.uid() is not null and not private.is_admin() then
    if new.missionary_id is distinct from private.current_missionary_id() then
      raise exception 'Missionario nao pode criar relatorio para outro cadastro';
    end if;

    if new.status <> 'draft'
       or new.submitted_at is not null
       or new.reviewed_by is not null
       or new.reviewed_at is not null
       or new.review_note is not null
       or new.approved_at is not null
       or new.attachments_retention_expires_at is not null then
      raise exception 'Novo relatorio deve iniciar como rascunho sem dados de revisao';
    end if;

    if not exists (
      select 1
      from public.reporting_periods rp
      where rp.id = new.reporting_period_id
        and rp.missionary_id = new.missionary_id
        and rp.period_start <= current_date
    ) then
      raise exception 'O periodo de relatorio ainda nao comecou ou nao pertence ao missionario';
    end if;
  end if;

  return new;
end;
$function$;

revoke all on function private.guard_new_missionary_update() from public, anon, authenticated;
