-- =====================================================================
--  Sola Bistro & Wine Bar — database (Supabase / PostgreSQL)
--  Safe to run more than once.
-- =====================================================================

-- ---------- Tables ----------------------------------------------------

create table if not exists public.settings (
  id         int primary key default 1 check (id = 1),
  data       jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default now()
);

create table if not exists public.slides (
  id         bigint generated always as identity primary key,
  title      text not null default '',
  subtitle   text not null default '',
  image_url  text not null default '',
  cta_label  text not null default '',
  cta_link   text not null default '',
  sort       int  not null default 0,
  active     boolean not null default true,
  created_at timestamptz not null default now()
);

create table if not exists public.menu_categories (
  id          bigint generated always as identity primary key,
  name        text not null,
  description text not null default '',
  sort        int  not null default 0,
  active      boolean not null default true,
  created_at  timestamptz not null default now()
);

create table if not exists public.menu_items (
  id          bigint generated always as identity primary key,
  category_id bigint not null references public.menu_categories(id) on delete cascade,
  name        text not null,
  description text not null default '',
  price       numeric(10,2),
  image_url   text not null default '',
  tags        text[] not null default '{}',
  sort        int  not null default 0,
  available   boolean not null default true,
  created_at  timestamptz not null default now()
);

create table if not exists public.events (
  id          bigint generated always as identity primary key,
  title       text not null,
  event_date  date,
  event_time  text not null default '',
  description text not null default '',
  image_url   text not null default '',
  active      boolean not null default true,
  created_at  timestamptz not null default now()
);

create table if not exists public.gallery (
  id         bigint generated always as identity primary key,
  image_url  text not null,
  caption    text not null default '',
  sort       int  not null default 0,
  created_at timestamptz not null default now()
);

create table if not exists public.reservations (
  id         bigint generated always as identity primary key,
  name       text not null check (char_length(name) between 1 and 120),
  email      text not null default '' check (char_length(email) <= 200),
  phone      text not null check (char_length(phone) between 3 and 40),
  res_date   date not null,
  res_time   text not null check (char_length(res_time) <= 20),
  guests     int  not null check (guests between 1 and 30),
  notes      text not null default '' check (char_length(notes) <= 1000),
  status     text not null default 'new' check (status in ('new','confirmed','declined','done')),
  created_at timestamptz not null default now(),
  notified_at timestamptz
);
alter table public.reservations add column if not exists notified_at timestamptz;

create table if not exists public.subscribers (
  id         bigint generated always as identity primary key,
  email      text not null unique check (char_length(email) between 5 and 200),
  created_at timestamptz not null default now()
);

-- Staff = people who can log in to the admin panel.
create table if not exists public.staff (
  user_id    uuid primary key references auth.users(id) on delete cascade,
  email      text not null,
  full_name  text not null default '',
  role       text not null check (role in ('owner','manager','editor')),
  created_at timestamptz not null default now()
);

-- Invite links. The token is the secret part of the link.
create table if not exists public.invites (
  id         bigint generated always as identity primary key,
  token      text not null unique,
  role       text not null check (role in ('owner','manager','editor')),
  email      text not null default '',
  note       text not null default '',
  created_by uuid references auth.users(id) on delete set null,
  expires_at timestamptz not null,
  used_by    uuid references auth.users(id) on delete set null,
  used_at    timestamptz,
  created_at timestamptz not null default now()
);

-- ---------- Helper functions -----------------------------------------

create or replace function public.my_role()
returns text language sql stable security definer set search_path = public as $$
  select role from public.staff where user_id = auth.uid()
$$;

create or replace function public.is_staff()
returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.staff where user_id = auth.uid())
$$;

create or replace function public.is_manager()
returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.staff where user_id = auth.uid() and role in ('owner','manager'))
$$;

create or replace function public.is_owner()
returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.staff where user_id = auth.uid() and role = 'owner')
$$;

-- First-time setup: the very first person to call this becomes Owner.
-- Works only while there is no staff at all.
create or replace function public.claim_owner(p_name text default '')
returns text language plpgsql security definer set search_path = public as $$
declare v_email text;
begin
  if auth.uid() is null then raise exception 'Please log in first'; end if;
  perform pg_advisory_xact_lock(424242);
  if exists (select 1 from public.staff) then
    raise exception 'Setup is already finished. Ask the owner for an invite link.';
  end if;
  select email into v_email from auth.users where id = auth.uid();
  insert into public.staff(user_id, email, full_name, role)
  values (auth.uid(), coalesce(v_email,''), coalesce(p_name,''), 'owner');
  return 'owner';
end $$;

create or replace function public.setup_needed()
returns boolean language sql stable security definer set search_path = public as $$
  select not exists (select 1 from public.staff)
$$;

-- Create an invite link token. Owner: any role. Manager: editor only.
create or replace function public.create_invite(p_role text, p_email text default '', p_days int default 7, p_note text default '')
returns text language plpgsql security definer set search_path = public as $$
declare v_token text; v_my text;
begin
  v_my := public.my_role();
  if v_my is null or v_my = 'editor' then raise exception 'Not allowed'; end if;
  if p_role not in ('owner','manager','editor') then raise exception 'Bad role'; end if;
  if v_my = 'manager' and p_role <> 'editor' then
    raise exception 'Managers can only invite editors';
  end if;
  v_token := replace(gen_random_uuid()::text,'-','') || replace(gen_random_uuid()::text,'-','');
  insert into public.invites(token, role, email, note, created_by, expires_at)
  values (v_token, p_role, lower(trim(coalesce(p_email,''))), coalesce(p_note,''), auth.uid(),
          now() + make_interval(days => greatest(1, least(coalesce(p_days,7), 30))));
  return v_token;
end $$;

-- Public: check an invite link before signing up.
create or replace function public.invite_info(p_token text)
returns table(role text, email text, valid boolean, reason text)
language plpgsql stable security definer set search_path = public as $$
declare r public.invites;
begin
  select * into r from public.invites where token = p_token;
  if not found then return query select null::text, null::text, false, 'This invite link is not valid.'; return; end if;
  if r.used_at is not null then return query select r.role, r.email, false, 'This invite link was already used.'; return; end if;
  if r.expires_at < now() then return query select r.role, r.email, false, 'This invite link has expired. Ask for a new one.'; return; end if;
  return query select r.role, r.email, true, ''::text;
end $$;

-- Logged-in user redeems the invite → becomes staff.
create or replace function public.accept_invite(p_token text, p_name text default '')
returns text language plpgsql security definer set search_path = public as $$
declare r public.invites; v_email text;
begin
  if auth.uid() is null then raise exception 'Please log in first'; end if;
  select * into r from public.invites where token = p_token for update;
  if not found then raise exception 'This invite link is not valid.'; end if;
  if r.used_at is not null then raise exception 'This invite link was already used.'; end if;
  if r.expires_at < now() then raise exception 'This invite link has expired.'; end if;
  select email into v_email from auth.users where id = auth.uid();
  if r.email <> '' and lower(r.email) <> lower(v_email) then
    raise exception 'This invite is for %. Please sign up with that email.', r.email;
  end if;
  insert into public.staff(user_id, email, full_name, role)
  values (auth.uid(), v_email, coalesce(p_name,''), r.role)
  on conflict (user_id) do update set role = excluded.role,
    full_name = case when excluded.full_name <> '' then excluded.full_name else public.staff.full_name end;
  update public.invites set used_by = auth.uid(), used_at = now() where id = r.id;
  return r.role;
end $$;

-- ---------- Row Level Security ---------------------------------------

alter table public.settings        enable row level security;
alter table public.slides          enable row level security;
alter table public.menu_categories enable row level security;
alter table public.menu_items      enable row level security;
alter table public.events          enable row level security;
alter table public.gallery         enable row level security;
alter table public.reservations    enable row level security;
alter table public.subscribers     enable row level security;
alter table public.staff           enable row level security;
alter table public.invites         enable row level security;

do $$
declare t text; p record;
begin
  -- drop old policies so this file can be re-run
  for p in select policyname, tablename from pg_policies where schemaname = 'public'
    and tablename in ('settings','slides','menu_categories','menu_items','events','gallery','reservations','subscribers','staff','invites')
  loop
    execute format('drop policy if exists %I on public.%I', p.policyname, p.tablename);
  end loop;
end $$;

-- Settings: everyone reads, owner/manager edit
create policy "settings read"  on public.settings for select using (true);
create policy "settings write" on public.settings for all using (public.is_manager()) with check (public.is_manager());

-- Content: public sees active rows, any staff member edits
create policy "slides read"  on public.slides for select using (active or public.is_staff());
create policy "slides write" on public.slides for all using (public.is_staff()) with check (public.is_staff());

create policy "cats read"  on public.menu_categories for select using (active or public.is_staff());
create policy "cats write" on public.menu_categories for all using (public.is_staff()) with check (public.is_staff());

create policy "items read"  on public.menu_items for select using (true);
create policy "items write" on public.menu_items for all using (public.is_staff()) with check (public.is_staff());

create policy "events read"  on public.events for select using (active or public.is_staff());
create policy "events write" on public.events for all using (public.is_staff()) with check (public.is_staff());

create policy "gallery read"  on public.gallery for select using (true);
create policy "gallery write" on public.gallery for all using (public.is_staff()) with check (public.is_staff());

-- Reservations: anyone can send one, only staff can see/update
create policy "res insert" on public.reservations for insert with check (status = 'new');
create policy "res read"   on public.reservations for select using (public.is_staff());
create policy "res update" on public.reservations for update using (public.is_staff()) with check (public.is_staff());
create policy "res delete" on public.reservations for delete using (public.is_manager());

-- Newsletter
create policy "subs insert" on public.subscribers for insert with check (true);
create policy "subs read"   on public.subscribers for select using (public.is_manager());
create policy "subs delete" on public.subscribers for delete using (public.is_manager());

-- Staff: staff can see the team; owner changes roles / removes people (not themselves)
create policy "staff read"   on public.staff for select using (public.is_staff());
create policy "staff update" on public.staff for update using (public.is_owner() or user_id = auth.uid())
  with check (public.is_owner() or (user_id = auth.uid() and role = public.my_role()));
create policy "staff delete" on public.staff for delete using (public.is_owner() and user_id <> auth.uid());

-- Invites: owner/manager see and revoke (creation goes through create_invite)
create policy "inv read"   on public.invites for select using (public.is_manager());
create policy "inv delete" on public.invites for delete using (public.is_manager());

-- Function permissions
revoke all on function public.claim_owner(text)                  from public, anon;
revoke all on function public.create_invite(text,text,int,text)  from public, anon;
revoke all on function public.accept_invite(text,text)           from public, anon;
grant execute on function public.claim_owner(text)                 to authenticated;
grant execute on function public.create_invite(text,text,int,text) to authenticated;
grant execute on function public.accept_invite(text,text)          to authenticated;
grant execute on function public.invite_info(text)                 to anon, authenticated;
grant execute on function public.setup_needed()                    to anon, authenticated;

-- ---------- Table permissions (needed on newer Supabase projects) ------
-- Row-level security above still decides who can do what.
grant usage on schema public to anon, authenticated;
grant select on public.settings, public.slides, public.menu_categories, public.menu_items,
               public.events, public.gallery to anon, authenticated;
grant insert on public.reservations, public.subscribers to anon;
grant select, insert, update, delete on all tables in schema public to authenticated;
grant usage, select on all sequences in schema public to anon, authenticated;

-- ---------- Image storage (free 1 GB) --------------------------------

insert into storage.buckets (id, name, public)
values ('media', 'media', true)
on conflict (id) do update set public = true;

drop policy if exists "media read"   on storage.objects;
drop policy if exists "media insert" on storage.objects;
drop policy if exists "media update" on storage.objects;
drop policy if exists "media delete" on storage.objects;
create policy "media read"   on storage.objects for select using (bucket_id = 'media');
create policy "media insert" on storage.objects for insert to authenticated with check (bucket_id = 'media' and public.is_staff());
create policy "media update" on storage.objects for update to authenticated using (bucket_id = 'media' and public.is_staff());
create policy "media delete" on storage.objects for delete to authenticated using (bucket_id = 'media' and public.is_staff());

-- =====================================================================
--  Starter content (only added when the tables are empty)
-- =====================================================================
insert into public.settings(id, data) values (1, '{"name":"Sola Bistro & Wine Bar","short_name":"Sola","tagline":"Delicious Food. Great Wine.","intro":"A European-inspired bistro and wine bar on St. Pete Beach — seasonal plates, house-made burrata and cured pancetta, Armenian-style khorovats, and a wine list made for lingering.","about_title":"A little corner of Europe on Gulf Boulevard","about_text":"Sola is an eclectic neighborhood bistro where classic French, Italian, Greek and Armenian cooking meet Gulf Coast ease. We make what we can in house — burrata, pancetta, pâté of the week — and pair it with wines chosen to make every plate better.\n\nSettle in on the patio, catch live music, and share a board of cheese and charcuterie. Whether it''s date night or dinner with the whole family (high chairs and a children''s menu are ready), you''ll be treated like a regular from the first visit.","phone":"+1 727-360-7500","email":"Wine@SolaBistroStPete.com","address":"6700 Gulf Blvd, St Pete Beach, FL 33706","maps_link":"https://goo.gl/maps/eQ7fQC3yAGn","hours":"Monday – Saturday: 5:00 PM – 10:00 PM\nSunday: Closed","price_range":"$40–90 per person","features":"Outdoor seating\nLive music\nFull wine bar\nHigh chairs & children''s menu","announcement":"Open Monday – Saturday, 5–10 PM · Reservations 727-360-7500","announcement_active":true,"google_rating":"4.7","google_reviews":"555","facebook_rating":"5.0","facebook_reviews":"146","facebook_url":"https://www.facebook.com/solastpete/","tripadvisor_url":"https://www.tripadvisor.com/Restaurant_Review-g34606-d9748655-Reviews-Sola_Bistro_Wine_Bar-St_Pete_Beach_Florida.html","instagram_url":"https://www.instagram.com/solastpete/","award":"TripAdvisor Certificate of Excellence","menu_notes":"A 20% gratuity may be added to parties of 6 or more.\n$10 sharing charge.\nChildren''s menu available.","reservation_note":"Reservations are confirmed by phone or email. For parties larger than 8, please call us."}'::jsonb)
  on conflict (id) do nothing;

do $seed$
declare c bigint;
begin
  if not exists (select 1 from public.slides) then
    insert into public.slides(title, subtitle, image_url, cta_label, cta_link, sort, active) values ('Delicious Food. Great Wine.', 'European bistro cooking and a wine bar made for lingering — on St. Pete Beach.', 'https://images.unsplash.com/photo-1414235077428-338989a2e8c0?auto=format&fit=crop&w=1600&q=75', 'Reserve a table', '#reserve', 1, true);
    insert into public.slides(title, subtitle, image_url, cta_label, cta_link, sort, active) values ('Pour something wonderful', 'Old-world bottles, coastal evenings, and a glass that fits every plate.', 'https://images.unsplash.com/photo-1510812431401-41d2bd2722f3?auto=format&fit=crop&w=1600&q=75', 'See the menu', '#menu', 2, true);
    insert into public.slides(title, subtitle, image_url, cta_label, cta_link, sort, active) values ('Made in house, every night', 'House-made burrata, cured pancetta, and a pâté of the week.', 'https://images.unsplash.com/photo-1544025162-d76694265947?auto=format&fit=crop&w=1600&q=75', 'Explore the menu', '#menu', 3, true);
    insert into public.slides(title, subtitle, image_url, cta_label, cta_link, sort, active) values ('Patio nights & live music', 'Outdoor tables, good company and live music on Gulf Boulevard.', 'https://images.unsplash.com/photo-1517248135467-4c7edcad34c4?auto=format&fit=crop&w=1600&q=75', 'Plan your visit', '#visit', 4, true);
  end if;

  if not exists (select 1 from public.menu_categories) then
    insert into public.menu_categories(name, description, sort) values ('Soup & Salads', '', 1) returning id into c;
    insert into public.menu_items(category_id, name, description, price, tags, sort, image_url) values (c, 'Soup of the Day', 'Ask your server for today''s soup.', 8, array[]::text[], 1, '');
    insert into public.menu_items(category_id, name, description, price, tags, sort, image_url) values (c, 'House Salad', 'Organic super greens, red onion, cherry tomatoes, crème fraîche blue cheese vinaigrette, pine nuts.', 10, array['vegetarian']::text[], 2, 'https://images.unsplash.com/photo-1540189549336-e6e99c3679fe?auto=format&fit=crop&w=400&q=75');
    insert into public.menu_items(category_id, name, description, price, tags, sort, image_url) values (c, 'Gaya''s Salad', 'Organic super greens, bell peppers, tomatoes, Spanish onion, avocado, cilantro, lemon juice, EVOO.', 11, array['vegan']::text[], 3, 'https://images.unsplash.com/photo-1540189549336-e6e99c3679fe?auto=format&fit=crop&w=400&q=75');
    insert into public.menu_categories(name, description, sort) values ('Starters', 'Made for sharing.', 2) returning id into c;
    insert into public.menu_items(category_id, name, description, price, tags, sort, image_url) values (c, 'Shrimp & Polenta', 'Parmesan and spinach polenta, chili-garlic butter.', 18, array[]::text[], 1, '');
    insert into public.menu_items(category_id, name, description, price, tags, sort, image_url) values (c, 'Moules Marinières', 'Mussels, shallots, garlic, white wine, crème fraîche, herbs.', 19, array[]::text[], 2, '');
    insert into public.menu_items(category_id, name, description, price, tags, sort, image_url) values (c, 'Burrata Caprese', 'House-made burrata, tomatoes, basil, EVOO, balsamic reduction.', 17, array['vegetarian','house-made']::text[], 3, '');
    insert into public.menu_items(category_id, name, description, price, tags, sort, image_url) values (c, 'Beef Carpaccio', 'Arugula, Parmigiano-Reggiano, pomegranate, black pepper, EVOO.', 20, array[]::text[], 4, '');
    insert into public.menu_items(category_id, name, description, price, tags, sort, image_url) values (c, 'Figs & Chorizo', 'Caramelized onions, toasted pine nuts, balsamic, pomegranate.', 16, array[]::text[], 5, '');
    insert into public.menu_items(category_id, name, description, price, tags, sort, image_url) values (c, 'Pork Belly', 'Brined, braised, crisped — Sriracha, honey, arugula daikon salad.', 16, array[]::text[], 6, '');
    insert into public.menu_items(category_id, name, description, price, tags, sort, image_url) values (c, 'Sola Wings', 'Crispy baked, pineapple, Sriracha, blue cheese crumbles.', 15, array[]::text[], 7, '');
    insert into public.menu_items(category_id, name, description, price, tags, sort, image_url) values (c, 'Pâté', 'Ask your server for the pâté of the week.', 16, array['house-made']::text[], 8, '');
    insert into public.menu_categories(name, description, sort) values ('Mains', '', 3) returning id into c;
    insert into public.menu_items(category_id, name, description, price, tags, sort, image_url) values (c, 'Sterling''s Rib Eye', '16 oz. Certified Angus Beef, Maker''s Mark au poivre sauce, black peppercorns, roasted vegetables.', 49, array['signature']::text[], 1, '');
    insert into public.menu_items(category_id, name, description, price, tags, sort, image_url) values (c, 'Bucatini alla Carbonara', 'House-cured pancetta, egg yolk, Pecorino Romano, black pepper.', 24, array[]::text[], 2, 'https://images.unsplash.com/photo-1473093295043-cdd812d0e601?auto=format&fit=crop&w=400&q=75');
    insert into public.menu_items(category_id, name, description, price, tags, sort, image_url) values (c, 'Cast Iron Chicken', 'Half chicken roasted, charred lemon, salsa verde, rosemary fingerling potatoes.', 27, array[]::text[], 3, '');
    insert into public.menu_items(category_id, name, description, price, tags, sort, image_url) values (c, 'Lapin à la Moutarde', 'Rabbit, shallots, garlic, white wine, Dijon and stone-ground mustards, cream, rosemary fingerling potatoes.', 29, array[]::text[], 4, '');
    insert into public.menu_items(category_id, name, description, price, tags, sort, image_url) values (c, 'Pork Khorovats', 'Armenian-style marinated and grilled Duroc pork shoulder, thin-sliced onions, cilantro, pomegranate, fire-roasted eggplant salad.', 28, array['signature']::text[], 5, '');
    insert into public.menu_items(category_id, name, description, price, tags, sort, image_url) values (c, 'Grouper Mykonos', 'Pan-seared, tomatoes, feta, garlic-sautéed spinach, risotto.', 36, array[]::text[], 6, '');
    insert into public.menu_items(category_id, name, description, price, tags, sort, image_url) values (c, 'Filet Mignon', '8 oz., grilled to temperature, mushroom blue cheese sauce, rosemary fingerling potatoes.', 44, array[]::text[], 7, '');
    insert into public.menu_categories(name, description, sort) values ('Cheese & Charcuterie', 'Ask your server for today''s meat and cheese selections.', 4) returning id into c;
    insert into public.menu_items(category_id, name, description, price, tags, sort, image_url) values (c, 'Choice of Two', '', 18, array[]::text[], 1, '');
    insert into public.menu_items(category_id, name, description, price, tags, sort, image_url) values (c, 'Choice of Three', '', 21, array[]::text[], 2, '');
    insert into public.menu_items(category_id, name, description, price, tags, sort, image_url) values (c, 'Choice of Four', '', 25, array[]::text[], 3, '');
    insert into public.menu_items(category_id, name, description, price, tags, sort, image_url) values (c, 'Choice of Five', '', 30, array[]::text[], 4, '');
    insert into public.menu_categories(name, description, sort) values ('Sides', '', 5) returning id into c;
    insert into public.menu_items(category_id, name, description, price, tags, sort, image_url) values (c, 'Rosemary Fingerling Potatoes', '', 9, array[]::text[], 1, '');
    insert into public.menu_items(category_id, name, description, price, tags, sort, image_url) values (c, 'Roasted Vegetables', '', 9, array[]::text[], 2, '');
    insert into public.menu_items(category_id, name, description, price, tags, sort, image_url) values (c, 'Risotto', '', 9, array[]::text[], 3, '');
    insert into public.menu_items(category_id, name, description, price, tags, sort, image_url) values (c, 'Sautéed Spinach', '', 9, array[]::text[], 4, '');
    insert into public.menu_items(category_id, name, description, price, tags, sort, image_url) values (c, 'Fire-Roasted Eggplant Salad', '', 10, array[]::text[], 5, '');
    insert into public.menu_items(category_id, name, description, price, tags, sort, image_url) values (c, 'Grilled Asparagus', '', 10, array[]::text[], 6, '');
    insert into public.menu_items(category_id, name, description, price, tags, sort, image_url) values (c, 'Spinach Polenta', '', 9, array[]::text[], 7, '');
    insert into public.menu_items(category_id, name, description, price, tags, sort, image_url) values (c, 'Sautéed Mushrooms', '', 10, array[]::text[], 8, '');
    insert into public.menu_categories(name, description, sort) values ('Desserts', '', 6) returning id into c;
    insert into public.menu_items(category_id, name, description, price, tags, sort, image_url) values (c, 'Honeycomb Cake', '', 10, array[]::text[], 1, '');
    insert into public.menu_items(category_id, name, description, price, tags, sort, image_url) values (c, 'Crème Brûlée', '', 10, array[]::text[], 2, '');
  end if;

  if not exists (select 1 from public.events) then
    insert into public.events(title, event_date, event_time, description, image_url) values ('Live Music', null, 'Evenings', 'Live music on select nights. Follow us on Facebook or call for this week''s lineup.', 'https://images.unsplash.com/photo-1470337458703-46ad1756a187?auto=format&fit=crop&w=900&q=75');
    insert into public.events(title, event_date, event_time, description, image_url) values ('Private Parties & Groups', null, 'Mon – Sat', 'Celebrating something? We host birthdays, rehearsal dinners and group dinners. Call us to plan your menu.', 'https://images.unsplash.com/photo-1559339352-11d035aa65de?auto=format&fit=crop&w=900&q=75');
  end if;

  if not exists (select 1 from public.gallery) then
    insert into public.gallery(image_url, caption, sort) values ('https://images.unsplash.com/photo-1414235077428-338989a2e8c0?auto=format&fit=crop&w=900&q=75', 'Dinner at Sola', 1);
    insert into public.gallery(image_url, caption, sort) values ('https://images.unsplash.com/photo-1510812431401-41d2bd2722f3?auto=format&fit=crop&w=900&q=75', 'Wine bar', 2);
    insert into public.gallery(image_url, caption, sort) values ('https://images.unsplash.com/photo-1544025162-d76694265947?auto=format&fit=crop&w=900&q=75', 'From the grill', 3);
    insert into public.gallery(image_url, caption, sort) values ('https://images.unsplash.com/photo-1517248135467-4c7edcad34c4?auto=format&fit=crop&w=900&q=75', 'The dining room', 4);
    insert into public.gallery(image_url, caption, sort) values ('https://images.unsplash.com/photo-1473093295043-cdd812d0e601?auto=format&fit=crop&w=900&q=75', 'Fresh pasta', 5);
    insert into public.gallery(image_url, caption, sort) values ('https://images.unsplash.com/photo-1540189549336-e6e99c3679fe?auto=format&fit=crop&w=900&q=75', 'Garden-fresh salads', 6);
  end if;
end $seed$;
