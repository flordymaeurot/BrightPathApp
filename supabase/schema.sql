-- BrightPath schema: tables, Row Level Security, triggers and functions.
-- Run this once in Supabase > SQL Editor (safe to re-run on an empty project).

-- ============================================================
-- TABLES
-- ============================================================
create table if not exists public.profiles (
  id         uuid primary key references auth.users(id) on delete cascade,
  role       text not null default 'student' check (role in ('student','tutor','admin')),
  name       text not null,
  email      text not null,
  created_at timestamptz not null default now()
);

-- Private student info (only the student and the admin can read it)
create table if not exists public.student_details (
  id                uuid primary key references public.profiles(id) on delete cascade,
  first_name        text,
  middle_name       text,
  last_name         text,
  gender            text,
  birthdate         date,
  grade_level       text,
  school            text,
  contact_number    text,
  address           text,
  mode              text,
  schedule          text,
  sessions_per_week text,
  subjects          text[] not null default '{}',
  other_subject     text,
  guardian_name     text,
  guardian_relation text,
  guardian_contact  text,
  notes             text
);

create table if not exists public.tutors (
  id           uuid primary key default gen_random_uuid(),
  account_id   uuid unique references public.profiles(id) on delete cascade, -- null for demo tutors without a login
  name         text not null,
  subject      text not null,
  topic        text,
  rating       text not null default 'New',
  reviews      integer not null default 0,
  price        integer not null check (price between 50 and 5000),
  emoji        text not null default '🧑‍🏫',
  status       text not null default 'pending' check (status in ('pending','approved','rejected')),
  about        text,
  expertise    text[] not null default '{}',
  availability jsonb not null default '{}'::jsonb,  -- { "2026-12-21": ["9:00 AM", "1:00 PM"] }
  created_at   timestamptz not null default now()
);

create table if not exists public.bookings (
  id           uuid primary key default gen_random_uuid(),
  owner_id     uuid not null references public.profiles(id) on delete cascade,
  tutor_id     uuid not null references public.tutors(id) on delete cascade,
  student_name text not null,
  tutor_name   text not null,
  price        integer not null,
  date         date not null,
  time         text not null,
  status       text not null default 'Pending' check (status in ('Pending','Confirmed','Declined')),
  paid         boolean not null default false,
  paid_out     boolean not null default false,
  created_at   timestamptz not null default now()
);

-- Makes double-booking the same tutor slot impossible (declined requests free the slot)
create unique index if not exists bookings_no_double_booking
  on public.bookings (tutor_id, date, time) where status <> 'Declined';

create table if not exists public.messages (
  id         uuid primary key default gen_random_uuid(),
  student_id uuid not null references public.profiles(id) on delete cascade,
  tutor_id   uuid not null references public.tutors(id) on delete cascade,
  sender_id  uuid not null references public.profiles(id) on delete cascade,
  text       text not null check (char_length(text) between 1 and 2000),
  created_at timestamptz not null default now()
);
create index if not exists messages_thread_idx on public.messages (student_id, tutor_id, created_at);

-- ============================================================
-- HELPER FUNCTIONS (security definer so policies can use them without recursion)
-- ============================================================
create or replace function public.my_role()
returns text language sql stable security definer set search_path = '' as $$
  select role from public.profiles where id = auth.uid()
$$;

create or replace function public.is_admin()
returns boolean language sql stable security definer set search_path = '' as $$
  select coalesce((select role = 'admin' from public.profiles where id = auth.uid()), false)
$$;

create or replace function public.my_tutor_id()
returns uuid language sql stable security definer set search_path = '' as $$
  select id from public.tutors where account_id = auth.uid()
$$;

-- ============================================================
-- NEW USER TRIGGER: builds the profile (and student details / tutor row) from signup metadata.
-- Only 'student' or 'tutor' can be requested from the app. Admin is assigned manually (seed.sql).
-- ============================================================
create or replace function public.handle_new_user()
returns trigger language plpgsql security definer set search_path = '' as $$
declare
  meta   jsonb := coalesce(new.raw_user_meta_data, '{}'::jsonb);
  v_role text  := case when meta->>'role' = 'tutor' then 'tutor' else 'student' end;
  v_name text  := coalesce(nullif(trim(meta->>'name'), ''), split_part(new.email, '@', 1));
  v_expertise text[];
begin
  insert into public.profiles (id, role, name, email) values (new.id, v_role, v_name, new.email);

  if v_role = 'student' then
    insert into public.student_details (
      id, first_name, middle_name, last_name, gender, birthdate, grade_level, school,
      contact_number, address, mode, schedule, sessions_per_week, subjects, other_subject,
      guardian_name, guardian_relation, guardian_contact, notes
    ) values (
      new.id, meta->>'first_name', meta->>'middle_name', meta->>'last_name', meta->>'gender',
      nullif(meta->>'birthdate', '')::date, meta->>'grade_level', meta->>'school',
      meta->>'contact_number', meta->>'address', meta->>'mode', meta->>'schedule', meta->>'sessions_per_week',
      array(select jsonb_array_elements_text(coalesce(meta->'subjects', '[]'::jsonb))),
      meta->>'other_subject', meta->>'guardian_name', meta->>'guardian_relation',
      meta->>'guardian_contact', meta->>'notes'
    );
  else
    v_expertise := array(select jsonb_array_elements_text(coalesce(meta->'expertise', '[]'::jsonb)));
    insert into public.tutors (account_id, name, subject, topic, price, about, expertise, status)
    values (
      new.id, v_name, coalesce(meta->>'subject', 'Other'),
      coalesce(v_expertise[1], meta->>'subject'),
      coalesce((meta->>'price')::integer, 0), meta->>'about', v_expertise, 'pending'
    );
  end if;
  return new;
end $$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- ============================================================
-- ROW LEVEL SECURITY
-- ============================================================
alter table public.profiles        enable row level security;
alter table public.student_details enable row level security;
alter table public.tutors          enable row level security;
alter table public.bookings        enable row level security;
alter table public.messages        enable row level security;

-- Lock down writes first, then grant back only what the app needs.
revoke insert, update, delete on public.profiles, public.student_details, public.tutors, public.bookings, public.messages from anon, authenticated;
revoke all on public.profiles, public.student_details, public.tutors, public.bookings, public.messages from anon;
grant update (name)                  on public.profiles        to authenticated;
grant update (grade_level, school)   on public.student_details to authenticated;
grant update (availability, about, topic, expertise) on public.tutors to authenticated;
grant delete                         on public.bookings        to authenticated;
grant insert                         on public.messages        to authenticated;

-- profiles: you see yourself; a tutor sees students they have a booking or chat with; admin sees all
drop policy if exists profiles_select on public.profiles;
create policy profiles_select on public.profiles for select to authenticated using (
  id = auth.uid()
  or public.is_admin()
  or exists (select 1 from public.bookings b where b.owner_id = profiles.id and b.tutor_id = public.my_tutor_id())
  or exists (select 1 from public.messages m where m.student_id = profiles.id and m.tutor_id = public.my_tutor_id())
);
drop policy if exists profiles_update on public.profiles;
create policy profiles_update on public.profiles for update to authenticated
  using (id = auth.uid()) with check (id = auth.uid());

-- student_details: private
drop policy if exists details_select on public.student_details;
create policy details_select on public.student_details for select to authenticated
  using (id = auth.uid() or public.is_admin());
drop policy if exists details_update on public.student_details;
create policy details_update on public.student_details for update to authenticated
  using (id = auth.uid()) with check (id = auth.uid());

-- tutors: everyone sees approved tutors; tutors see their own row; admin sees all
drop policy if exists tutors_select on public.tutors;
create policy tutors_select on public.tutors for select to authenticated
  using (status = 'approved' or account_id = auth.uid() or public.is_admin());
drop policy if exists tutors_update_own on public.tutors;
create policy tutors_update_own on public.tutors for update to authenticated
  using (account_id = auth.uid()) with check (account_id = auth.uid());

-- bookings: owner, the tutor, or admin can read. Students can cancel unpaid bookings.
-- Creating and changing bookings goes through the functions below (the server sets price and names).
drop policy if exists bookings_select on public.bookings;
create policy bookings_select on public.bookings for select to authenticated
  using (owner_id = auth.uid() or tutor_id = public.my_tutor_id() or public.is_admin());
drop policy if exists bookings_cancel on public.bookings;
create policy bookings_cancel on public.bookings for delete to authenticated
  using (owner_id = auth.uid() and paid = false);

-- messages: only the two people in the thread (and admin) can read; you can only send as yourself
drop policy if exists messages_select on public.messages;
create policy messages_select on public.messages for select to authenticated
  using (student_id = auth.uid() or tutor_id = public.my_tutor_id() or public.is_admin());
drop policy if exists messages_insert on public.messages;
create policy messages_insert on public.messages for insert to authenticated
  with check (sender_id = auth.uid() and (student_id = auth.uid() or tutor_id = public.my_tutor_id()));

-- ============================================================
-- FUNCTIONS THE APP CALLS (rpc)
-- ============================================================

-- Student books a slot. The server checks availability, sets the price and the names.
create or replace function public.create_booking(p_tutor uuid, p_date date, p_time text)
returns uuid language plpgsql security definer set search_path = '' as $$
declare
  t         public.tutors;
  slots     jsonb;
  allowed   boolean;
  v_name    text;
  v_id      uuid;
  v_today   date := (now() at time zone 'Asia/Manila')::date;
  v_now     time := (now() at time zone 'Asia/Manila')::time;
begin
  if auth.uid() is null then raise exception 'Please log in first.'; end if;
  if public.my_role() <> 'student' then raise exception 'Only students can book sessions.'; end if;

  select * into t from public.tutors where id = p_tutor and status = 'approved';
  if not found then raise exception 'Please choose a tutor.'; end if;

  if p_time <> all (array['9:00 AM','10:00 AM','1:00 PM','2:00 PM','4:30 PM','6:00 PM']) then
    raise exception 'Invalid time slot.';
  end if;
  if p_date < v_today or (p_date = v_today and to_timestamp(p_time, 'HH12:MI AM')::time <= v_now) then
    raise exception 'That time has already passed.';
  end if;

  slots := t.availability -> to_char(p_date, 'YYYY-MM-DD');
  if slots is not null and jsonb_typeof(slots) = 'array' then
    allowed := slots ? p_time;
  else
    allowed := extract(isodow from p_date) between 1 and 5;  -- default: Mon-Fri open
  end if;
  if not allowed then raise exception 'The tutor is not available at that date and time.'; end if;

  select name into v_name from public.profiles where id = auth.uid();
  begin
    insert into public.bookings (owner_id, tutor_id, student_name, tutor_name, price, date, time)
    values (auth.uid(), t.id, v_name, t.name, t.price, p_date, p_time)
    returning id into v_id;
  exception when unique_violation then
    raise exception 'That time slot is already taken. Please pick another.';
  end;
  return v_id;
end $$;

-- Students need to see which slots other students already took, without seeing who booked.
create or replace function public.get_taken_slots()
returns table (tutor_id uuid, slot_date date, slot_time text)
language sql stable security definer set search_path = '' as $$
  select tutor_id, date, time from public.bookings
  where status <> 'Declined' and date >= (now() at time zone 'Asia/Manila')::date
$$;

-- Tutor confirms or declines a request
create or replace function public.set_booking_status(p_id uuid, p_status text)
returns void language plpgsql security definer set search_path = '' as $$
begin
  if p_status not in ('Confirmed','Declined') then raise exception 'Invalid status.'; end if;
  update public.bookings set status = p_status
  where id = p_id and (tutor_id = public.my_tutor_id() or public.is_admin());
  if not found then raise exception 'Booking not found.'; end if;
end $$;

-- Admin-only actions
create or replace function public.admin_mark_paid(p_id uuid, p_paid boolean)
returns void language plpgsql security definer set search_path = '' as $$
begin
  if not public.is_admin() then raise exception 'Admins only.'; end if;
  update public.bookings set paid = p_paid, paid_out = case when p_paid then paid_out else false end where id = p_id;
end $$;

create or replace function public.admin_payout_tutor(p_tutor uuid)
returns void language plpgsql security definer set search_path = '' as $$
begin
  if not public.is_admin() then raise exception 'Admins only.'; end if;
  update public.bookings set paid_out = true
  where tutor_id = p_tutor and status = 'Confirmed' and paid and not paid_out;
end $$;

create or replace function public.admin_set_tutor_status(p_tutor uuid, p_status text)
returns void language plpgsql security definer set search_path = '' as $$
begin
  if not public.is_admin() then raise exception 'Admins only.'; end if;
  if p_status not in ('pending','approved','rejected') then raise exception 'Invalid status.'; end if;
  update public.tutors set status = p_status where id = p_tutor;
end $$;

create or replace function public.admin_remove_student(p_id uuid)
returns void language plpgsql security definer set search_path = '' as $$
begin
  if not public.is_admin() then raise exception 'Admins only.'; end if;
  if (select role from public.profiles where id = p_id) <> 'student' then raise exception 'Not a student.'; end if;
  delete from auth.users where id = p_id;   -- cascades to profile, bookings, messages
end $$;

create or replace function public.admin_remove_tutor(p_tutor uuid)
returns void language plpgsql security definer set search_path = '' as $$
declare v_account uuid;
begin
  if not public.is_admin() then raise exception 'Admins only.'; end if;
  select account_id into v_account from public.tutors where id = p_tutor;
  delete from public.tutors where id = p_tutor;           -- cascades to bookings and messages
  if v_account is not null then delete from auth.users where id = v_account; end if;
end $$;

-- A user deletes their own account (the app asks for the password first)
create or replace function public.delete_my_account()
returns void language plpgsql security definer set search_path = '' as $$
begin
  if auth.uid() is null then raise exception 'Please log in first.'; end if;
  if public.my_role() = 'admin' then raise exception 'The administrator account can’t be deleted.'; end if;
  delete from auth.users where id = auth.uid();
end $$;

-- Only logged-in users may call these
revoke execute on all functions in schema public from public, anon;
grant execute on function
  public.create_booking(uuid, date, text), public.get_taken_slots(), public.set_booking_status(uuid, text),
  public.admin_mark_paid(uuid, boolean), public.admin_payout_tutor(uuid), public.admin_set_tutor_status(uuid, text),
  public.admin_remove_student(uuid), public.admin_remove_tutor(uuid), public.delete_my_account(),
  public.my_role(), public.is_admin(), public.my_tutor_id()
to authenticated;
