-- MavunoBridge TRANSPORT (delivery + live tracking) -- paste into Supabase > SQL Editor > Run.
-- Safe to run once. Undo script is at the bottom (commented). Nothing existing is changed.
-- Prices are agreed between people; no money moves through the app.

-- 1. Transporters (one row per driver) -------------------------------------------------
create table if not exists public.transporters (
  user_id        uuid primary key references auth.users(id) on delete cascade,
  full_name      text not null check (char_length(trim(full_name)) between 2 and 80),
  phone          text not null check (char_length(trim(phone)) between 7 and 20),
  vehicle_type   text not null check (vehicle_type in ('motorbike','tuktuk','pickup','van','small_truck','lorry')),
  plate          text not null check (char_length(trim(plate)) between 3 and 12),
  capacity_kg    integer not null check (capacity_kg between 1 and 60000),
  counties       text[] not null default '{}',
  photo_url      text,
  status         text not null default 'pending' check (status in ('pending','approved','suspended')),
  online         boolean not null default false,
  created_at     timestamptz not null default now()
);
alter table public.transporters enable row level security;

-- a driver may read/create/edit ONLY their own row, and may never set their own status
drop policy if exists tr_select_own on public.transporters;
create policy tr_select_own on public.transporters for select to authenticated using (user_id = auth.uid());
drop policy if exists tr_insert_own on public.transporters;
create policy tr_insert_own on public.transporters for insert to authenticated
  with check (user_id = auth.uid() and status = 'pending');
drop policy if exists tr_update_own on public.transporters;
create policy tr_update_own on public.transporters for update to authenticated
  using (user_id = auth.uid()) with check (user_id = auth.uid());

create or replace function public.transporters_guard() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if tg_op = 'UPDATE' and auth.uid() is not null and new.status is distinct from old.status then
    raise exception 'Only MavunoBridge can change approval status.';
  end if;
  if tg_op = 'UPDATE' and new.status <> 'approved' then new.online := false; end if;
  if tg_op = 'INSERT' and new.status <> 'pending' and auth.uid() is not null then
    raise exception 'New drivers start as pending.';
  end if;
  new.full_name := trim(new.full_name); new.plate := upper(trim(new.plate)); new.phone := trim(new.phone);
  return new;
end $$;
drop trigger if exists transporters_guard_t on public.transporters;
create trigger transporters_guard_t before insert or update on public.transporters
  for each row execute function public.transporters_guard();

-- public list of APPROVED drivers: no phone number, no plate
create or replace view public.transporters_public as
  select user_id, full_name, vehicle_type, capacity_kg, counties, photo_url, online
  from public.transporters where status = 'approved';
grant select on public.transporters_public to anon, authenticated;

-- 2. Deliveries ------------------------------------------------------------------------
create table if not exists public.deliveries (
  id             uuid primary key default gen_random_uuid(),
  requester_id   uuid not null references auth.users(id) on delete cascade,
  transporter_id uuid references public.transporters(user_id),
  goods          text not null check (char_length(trim(goods)) between 2 and 200),
  weight_kg      integer check (weight_kg between 1 and 60000),
  pickup_county  text not null,
  pickup_place   text not null check (char_length(trim(pickup_place)) between 2 and 120),
  dropoff_county text not null,
  dropoff_place  text not null check (char_length(trim(dropoff_place)) between 2 and 120),
  contact_phone  text not null check (char_length(trim(contact_phone)) between 7 and 20),
  agreed_price   numeric check (agreed_price is null or agreed_price between 0 and 10000000),
  status         text not null default 'open'
                 check (status in ('open','accepted','picked_up','on_the_way','delivered','cancelled')),
  created_at     timestamptz not null default now(),
  updated_at     timestamptz not null default now()
);
create index if not exists deliveries_status_idx on public.deliveries(status, created_at desc);
create index if not exists deliveries_requester_idx on public.deliveries(requester_id);
create index if not exists deliveries_transporter_idx on public.deliveries(transporter_id);
alter table public.deliveries enable row level security;

create or replace function public.is_approved_transporter(u uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.transporters where user_id = u and status = 'approved');
$$;

-- the person who posted a delivery can see the driver who took it (name, phone, plate)
drop policy if exists tr_select_requester on public.transporters;
create policy tr_select_requester on public.transporters for select to authenticated using (
  exists (select 1 from public.deliveries d where d.transporter_id = transporters.user_id and d.requester_id = auth.uid())
);
-- who can see a delivery row (with the phone number): the requester and the assigned driver ONLY
drop policy if exists dl_select on public.deliveries;
create policy dl_select on public.deliveries for select to authenticated using (
  requester_id = auth.uid() or transporter_id = auth.uid()
);
drop policy if exists dl_insert on public.deliveries;
create policy dl_insert on public.deliveries for insert to authenticated
  with check (requester_id = auth.uid() and status = 'open' and transporter_id is null);
-- updates go through the guard trigger below; the policy only decides who may try
drop policy if exists dl_update on public.deliveries;
create policy dl_update on public.deliveries for update to authenticated
  using (requester_id = auth.uid() or transporter_id = auth.uid()) with check (true);

-- the job board: approved drivers see OPEN jobs WITHOUT the phone number or who posted it
create or replace view public.deliveries_board as
  select id, goods, weight_kg, pickup_county, pickup_place, dropoff_county, dropoff_place, agreed_price, created_at
  from public.deliveries
  where status = 'open' and public.is_approved_transporter(auth.uid());
grant select on public.deliveries_board to authenticated;

-- accepting a job: one atomic step (first driver wins)
create or replace function public.accept_delivery(p_id uuid) returns void
language plpgsql security definer set search_path = public as $$
declare n int;
begin
  if not public.is_approved_transporter(auth.uid()) then raise exception 'Only approved drivers can accept jobs.'; end if;
  update public.deliveries set status = 'accepted', transporter_id = auth.uid()
   where id = p_id and status = 'open' and requester_id <> auth.uid();
  get diagnostics n = row_count;
  if n = 0 then raise exception 'That job is no longer available.'; end if;
end $$;
revoke all on function public.accept_delivery(uuid) from public, anon;
grant execute on function public.accept_delivery(uuid) to authenticated;

create or replace function public.deliveries_guard() returns trigger
language plpgsql security definer set search_path = public as $$
declare me uuid := auth.uid();
begin
  if me is null then return new; end if;   -- service role / SQL editor
  -- nothing but status / driver / price may change
  if new.requester_id <> old.requester_id or new.goods <> old.goods or new.pickup_place <> old.pickup_place
     or new.dropoff_place <> old.dropoff_place or new.pickup_county <> old.pickup_county
     or new.dropoff_county <> old.dropoff_county or new.contact_phone <> old.contact_phone
     or new.weight_kg is distinct from old.weight_kg or new.created_at <> old.created_at then
    raise exception 'Delivery details cannot be changed. Cancel it and post a new one.';
  end if;
  if new.status = old.status and new.transporter_id is not distinct from old.transporter_id
     and new.agreed_price is not distinct from old.agreed_price then
    return new;
  end if;
  -- a driver takes an open job
  if old.status = 'open' and new.status = 'accepted' then
    if not public.is_approved_transporter(me) then raise exception 'Only approved drivers can accept jobs.'; end if;
    if new.transporter_id is distinct from me then raise exception 'You can only accept a job for yourself.'; end if;
    if (select count(*) from public.deliveries where transporter_id = me and status in ('accepted','picked_up','on_the_way')) >= 3 then
      raise exception 'Finish your current deliveries before taking more (limit 3).';
    end if;
  -- the requester cancels an open or accepted job
  elsif old.status in ('open','accepted') and new.status = 'cancelled' then
    if old.requester_id <> me then raise exception 'Only the person who posted it can cancel.'; end if;
  -- the driver walks it forward, one step at a time
  elsif (old.status = 'accepted' and new.status = 'picked_up')
     or (old.status = 'picked_up' and new.status = 'on_the_way')
     or (old.status in ('picked_up','on_the_way') and new.status = 'delivered') then
    if old.transporter_id is distinct from me or new.transporter_id is distinct from me then
      raise exception 'Only the assigned driver can update this delivery.';
    end if;
  -- the driver drops an accepted job (goes back to open)
  elsif old.status = 'accepted' and new.status = 'open' then
    if old.transporter_id is distinct from me or new.transporter_id is not null then
      raise exception 'Not allowed.';
    end if;
  elsif new.status = old.status and old.requester_id = me and new.transporter_id is not distinct from old.transporter_id then
    null;   -- requester edits agreed price only
  else
    raise exception 'That status change is not allowed.';
  end if;
  new.updated_at := now();
  return new;
end $$;
drop trigger if exists deliveries_guard_t on public.deliveries;
create trigger deliveries_guard_t before update on public.deliveries
  for each row execute function public.deliveries_guard();

-- limit spam: 10 open deliveries per person
create or replace function public.deliveries_rate() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if (select count(*) from public.deliveries where requester_id = new.requester_id and status = 'open') >= 10 then
    raise exception 'You already have 10 open delivery requests.';
  end if;
  return new;
end $$;
drop trigger if exists deliveries_rate_t on public.deliveries;
create trigger deliveries_rate_t before insert on public.deliveries
  for each row execute function public.deliveries_rate();

-- notify people when something happens (never blocks the update if notifications differ)
create or replace function public.deliveries_notify() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  begin
    if new.status is distinct from old.status then
      if new.status = 'accepted' then
        insert into public.notifications(user_id, type, title, body, link)
        values (new.requester_id, 'delivery', 'A driver accepted your delivery', new.goods || ' - open Deliveries to see your driver.', 'deliveries.html?track=' || new.id);
      elsif new.status in ('picked_up','on_the_way','delivered') then
        insert into public.notifications(user_id, type, title, body, link)
        values (new.requester_id, 'delivery',
          case new.status when 'picked_up' then 'Your goods were picked up' when 'on_the_way' then 'Your delivery is on the way' else 'Delivered' end,
          new.goods, 'deliveries.html?track=' || new.id);
      elsif new.status = 'cancelled' and new.transporter_id is not null then
        insert into public.notifications(user_id, type, title, body, link)
        values (new.transporter_id, 'delivery', 'A delivery was cancelled', new.goods, 'deliveries.html');
      end if;
    end if;
  exception when others then null;
  end;
  return new;
end $$;
drop trigger if exists deliveries_notify_t on public.deliveries;
create trigger deliveries_notify_t after update on public.deliveries
  for each row execute function public.deliveries_notify();

-- 3. Live location: ONE latest row per delivery, no history kept ----------------------------
create table if not exists public.delivery_locations (
  delivery_id uuid primary key references public.deliveries(id) on delete cascade,
  lat         double precision not null check (lat between -5 and 6),
  lng         double precision not null check (lng between 33 and 42),
  heading     real,
  speed_kmh   real,
  updated_at  timestamptz not null default now()
);
alter table public.delivery_locations enable row level security;

-- only the requester and the assigned driver can see it, and only while the trip is active
drop policy if exists dloc_select on public.delivery_locations;
create policy dloc_select on public.delivery_locations for select to authenticated using (
  exists (select 1 from public.deliveries d where d.id = delivery_id
          and (d.requester_id = auth.uid() or d.transporter_id = auth.uid())
          and d.status in ('accepted','picked_up','on_the_way'))
);
drop policy if exists dloc_insert on public.delivery_locations;
create policy dloc_insert on public.delivery_locations for insert to authenticated with check (
  exists (select 1 from public.deliveries d where d.id = delivery_id and d.transporter_id = auth.uid()
          and d.status in ('accepted','picked_up','on_the_way'))
);
drop policy if exists dloc_update on public.delivery_locations;
create policy dloc_update on public.delivery_locations for update to authenticated using (
  exists (select 1 from public.deliveries d where d.id = delivery_id and d.transporter_id = auth.uid()
          and d.status in ('accepted','picked_up','on_the_way'))
) with check (
  exists (select 1 from public.deliveries d where d.id = delivery_id and d.transporter_id = auth.uid()
          and d.status in ('accepted','picked_up','on_the_way'))
);

-- wipe the location as soon as the trip ends or is cancelled
create or replace function public.deliveries_clear_location() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if new.status in ('delivered','cancelled','open') and old.status is distinct from new.status then
    delete from public.delivery_locations where delivery_id = new.id;
  end if;
  return new;
end $$;
drop trigger if exists deliveries_clear_loc_t on public.deliveries;
create trigger deliveries_clear_loc_t after update on public.deliveries
  for each row execute function public.deliveries_clear_location();

-- Live updates for the map (Realtime respects the RLS above)
do $$ begin
  begin alter publication supabase_realtime add table public.delivery_locations; exception when others then null; end;
  begin alter publication supabase_realtime add table public.deliveries; exception when others then null; end;
end $$;

-- 4. Vehicle photos (public bucket, 3 MB, images only, each driver writes only their own folder)
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('vehicle-photos', 'vehicle-photos', true, 3145728, array['image/jpeg','image/png','image/webp'])
on conflict (id) do nothing;
drop policy if exists vp_insert on storage.objects;
create policy vp_insert on storage.objects for insert to authenticated
  with check (bucket_id = 'vehicle-photos' and (storage.foldername(name))[1] = auth.uid()::text);
drop policy if exists vp_update on storage.objects;
create policy vp_update on storage.objects for update to authenticated
  using (bucket_id = 'vehicle-photos' and (storage.foldername(name))[1] = auth.uid()::text);
drop policy if exists vp_delete on storage.objects;
create policy vp_delete on storage.objects for delete to authenticated
  using (bucket_id = 'vehicle-photos' and (storage.foldername(name))[1] = auth.uid()::text);

-- ===== HOW YOU APPROVE A DRIVER (you are the middle man) =====
-- Supabase > SQL Editor:   update public.transporters set status='approved' where user_id='<their user id>';
-- or Table Editor > transporters > change status from pending to approved. Check their ID/plate first.
-- To block someone:        update public.transporters set status='suspended' where user_id='<id>';

-- ===== UNDO (run only if you want to remove the whole feature) =====
-- drop view if exists public.deliveries_board; drop function if exists public.accept_delivery(uuid);
-- drop table if exists public.delivery_locations; drop table if exists public.deliveries;
-- drop view if exists public.transporters_public; drop table if exists public.transporters;
-- drop function if exists public.is_approved_transporter(uuid), public.deliveries_guard(), public.deliveries_rate(),
--   public.deliveries_notify(), public.deliveries_clear_location(), public.transporters_guard();
-- drop policy if exists vp_insert on storage.objects; drop policy if exists vp_update on storage.objects; drop policy if exists vp_delete on storage.objects;
