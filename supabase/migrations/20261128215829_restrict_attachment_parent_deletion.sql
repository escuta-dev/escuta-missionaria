alter table public.missionary_update_attachments
  drop constraint if exists missionary_update_attachments_update_id_fkey,
  add constraint missionary_update_attachments_update_id_fkey
    foreign key (update_id) references public.missionary_updates(id) on delete restrict;

alter table public.missionary_update_attachments
  drop constraint if exists missionary_update_attachments_missionary_id_fkey,
  add constraint missionary_update_attachments_missionary_id_fkey
    foreign key (missionary_id) references public.missionaries(id) on delete restrict;
