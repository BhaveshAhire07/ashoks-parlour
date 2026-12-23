-- Supabase schema & Row Level Security setup for Ashok's Men's Parlour

create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  name text,
  phone text,
  role text not null default 'user'
);

alter table public.profiles enable row level security;

drop policy if exists "Users can view own profile" on public.profiles;
create policy "Users can view own profile" on public.profiles
  for select using (auth.uid() = id);

drop policy if exists "Users can update own profile" on public.profiles;
create policy "Users can update own profile" on public.profiles
  for update using (auth.uid() = id)
  with check (auth.uid() = id and role = (select role from public.profiles where id = auth.uid()));

create or replace function public.handle_new_user()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  insert into public.profiles (id, name, phone, role)
  values (
    new.id,
    coalesce(new.raw_user_meta_data->>'full_name', new.raw_user_meta_data->>'name'),
    new.raw_user_meta_data->>'phone',
    'user'
  )
  on conflict (id) do nothing;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute procedure public.handle_new_user();

create table if not exists public.bookings (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references auth.users(id) on delete set null,
  customer_name text,
  customer_phone text,
  customer_email text,
  services text[],
  category text,
  professional_name text,
  date text,
  time text,
  type text,
  total_price text,
  status text default 'Pending',
  created_at timestamptz default now()
);

alter table public.bookings enable row level security;

drop policy if exists "Users manage own bookings" on public.bookings;
create policy "Users manage own bookings" on public.bookings
  for select using (auth.uid() = user_id);

drop policy if exists "Users insert own bookings" on public.bookings;
create policy "Users insert own bookings" on public.bookings
  for insert with check (auth.uid() = user_id and status = 'Pending');

drop policy if exists "Guests insert pending bookings" on public.bookings;
create policy "Guests insert pending bookings" on public.bookings
  for insert to anon with check (user_id is null and status = 'Pending');

drop policy if exists "Admins manage all bookings" on public.bookings;
create policy "Admins manage all bookings" on public.bookings
  for all using (
    exists (
      select 1 from public.profiles
      where id = auth.uid() and role = 'admin'
    )
  );

-- After creating your admin account in Supabase Auth, promote them to admin:
-- update public.profiles
-- set role = 'admin'
-- where id = (select id from auth.users where email = 'admin@ashokparlour.com');
