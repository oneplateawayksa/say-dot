-- Edge functions authenticate as service_role. Table GRANTs were only given to
-- authenticated/anon in the init migration, so stripe-webhook upserts failed with
-- 42501 permission denied for table transactions.
grant select, insert, update, delete on all tables in schema public to service_role;
grant usage, select on all sequences in schema public to service_role;
