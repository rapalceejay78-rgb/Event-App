-- Run once in Supabase > SQL Editor
create table public.users (
  id uuid primary key references auth.users(id) on delete cascade,
  full_name text not null,
  email text not null,
  created_at timestamptz default now()
);

create table public.events (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references public.users(id) on delete cascade,
  event_name text not null,
  description text not null,
  venue text not null,
  event_date date not null,
  start_time time not null,
  end_time time not null,
  maximum_slots int not null check (maximum_slots > 0),
  registered_count int not null default 0,
  status text not null default 'Open' check (status in ('Open','Closed','Cancelled','Completed')),
  created_at timestamptz default now(),
  constraint end_after_start check (end_time > start_time),
  constraint slots_not_below_registered check (registered_count <= maximum_slots)
);

create table public.participants (
  id uuid primary key default gen_random_uuid(),
  event_id uuid not null references public.events(id) on delete cascade,
  user_id uuid not null default auth.uid() references public.users(id) on delete cascade,
  full_name text not null check (trim(full_name) <> ''),
  email text not null,
  contact_number text not null,
  registration_date timestamptz default now(),
  unique (id, event_id)
);
create unique index one_email_per_event on public.participants (event_id, lower(trim(email)));

create table public.attendance (
  id uuid primary key default gen_random_uuid(),
  event_id uuid not null references public.events(id) on delete cascade,
  participant_id uuid not null unique,
  attendance_status text not null check (attendance_status in ('Present','Absent')),
  marked_at timestamptz default now(),
  foreign key (participant_id, event_id) references public.participants(id, event_id) on delete cascade
);

-- Create a profile row on sign up
create function public.new_user() returns trigger language plpgsql security definer set search_path = public as $$
begin
  insert into users (id, full_name, email)
  values (new.id, coalesce(new.raw_user_meta_data->>'full_name', 'User'), new.email);
  return new;
end $$;
create trigger on_signup after insert on auth.users for each row execute function public.new_user();

-- Block registration if the event is unavailable or full (row lock stops two people taking the last slot)
create function public.check_registration() returns trigger language plpgsql security definer set search_path = public as $$
declare e events;
begin
  select * into e from events where id = new.event_id for update;
  -- Change the time zone if you are elsewhere
  if e.status <> 'Open' or e.event_date < (now() at time zone 'Asia/Manila')::date then
    raise exception 'This event is not open for registration.';
  end if;
  if e.registered_count >= e.maximum_slots then
    raise exception 'This event is already full.';
  end if;
  return new;
end $$;
create trigger before_register before insert on public.participants for each row execute function public.check_registration();

create function public.update_count() returns trigger language plpgsql security definer set search_path = public as $$
begin
  if tg_op = 'INSERT' then
    update events set registered_count = registered_count + 1 where id = new.event_id;
  else
    update events set registered_count = registered_count - 1 where id = old.event_id;
  end if;
  return null;
end $$;
create trigger after_register after insert or delete on public.participants for each row execute function public.update_count();

create function public.is_owner(eid uuid) returns boolean language sql stable as $$
  select exists (select 1 from public.events where id = eid and user_id = auth.uid())
$$;

-- Row Level Security
alter table public.users enable row level security;
alter table public.events enable row level security;
alter table public.participants enable row level security;
alter table public.attendance enable row level security;

create policy "own profile" on public.users for select to authenticated using (id = auth.uid());
create policy "view events" on public.events for select to authenticated using (true);
create policy "create events" on public.events for insert to authenticated with check (user_id = auth.uid());
create policy "edit own events" on public.events for update to authenticated using (user_id = auth.uid()) with check (user_id = auth.uid());
create policy "delete own events" on public.events for delete to authenticated using (user_id = auth.uid());
create policy "view participants" on public.participants for select to authenticated using (user_id = auth.uid() or public.is_owner(event_id));
create policy "register" on public.participants for insert to authenticated with check (user_id = auth.uid());
create policy "view attendance" on public.attendance for select to authenticated using (
  public.is_owner(event_id) or exists (select 1 from public.participants p where p.id = participant_id and p.user_id = auth.uid()));
create policy "organizer marks" on public.attendance for insert to authenticated with check (public.is_owner(event_id));
create policy "organizer updates" on public.attendance for update to authenticated using (public.is_owner(event_id)) with check (public.is_owner(event_id));

-- Users can never edit registered_count directly
revoke insert, update on public.events from anon, authenticated;
grant insert (event_name, description, venue, event_date, start_time, end_time, maximum_slots, status),
      update (event_name, description, venue, event_date, start_time, end_time, maximum_slots, status)
      on public.events to authenticated;
