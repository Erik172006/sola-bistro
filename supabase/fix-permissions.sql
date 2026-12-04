-- Run once in Supabase -> SQL Editor. Safe to run more than once.
alter table public.reservations add column if not exists notified_at timestamptz;
grant usage on schema public to anon, authenticated;
grant select on public.settings, public.slides, public.menu_categories, public.menu_items,
               public.events, public.gallery to anon, authenticated;
grant insert on public.reservations, public.subscribers to anon;
grant select, insert, update, delete on all tables in schema public to authenticated;
grant usage, select on all sequences in schema public to anon, authenticated;
