-- Reconciles the service_role privileges present in the deployed database.
grant select, update on table public.profiles to service_role;
