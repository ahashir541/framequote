-- Stops a customer from making themselves an admin.
-- Migration 2 took away only the "role" column, but Supabase gives users update rights on the whole table,
-- and that wins. So we take away the whole table first, then give back only the safe columns.

revoke update on profiles from anon, authenticated;
grant update (full_name, phone, language) on profiles to authenticated;
