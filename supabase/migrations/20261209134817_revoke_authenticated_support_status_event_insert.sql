-- Status history is written only by the trusted SECURITY DEFINER trigger.
-- Keep SELECT for authenticated admin history views, but remove direct INSERT.
revoke insert on table public.missionary_support_status_events from authenticated;
