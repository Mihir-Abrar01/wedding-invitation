-- Guestbook / RSVP table for the wedding invitation.
-- Run this once in the Supabase dashboard: SQL Editor -> New query -> Run.

create extension if not exists pgcrypto;

create table if not exists public.guestbook_wishes (
  id          uuid        primary key default gen_random_uuid(),
  created_at  timestamptz not null default now(),
  guest_name  text        not null check (char_length(btrim(guest_name)) between 1 and 60),
  attendance  text        not null check (attendance in ('attending', 'declined')),
  event       text        not null default 'reception' check (event = 'reception'),
  message     text        not null check (char_length(btrim(message)) between 3 and 400),
  is_visible  boolean     not null default true
);

create index if not exists guestbook_wishes_created_at_idx
  on public.guestbook_wishes (created_at desc);

-- Lock the table down, then open only what visitors need.
alter table public.guestbook_wishes enable row level security;

revoke all on table public.guestbook_wishes from anon, authenticated;

-- Visitors may read wishes (the policy below limits this to visible rows;
-- every column in this table is safe to expose) ...
grant select on public.guestbook_wishes to anon;

-- ... and add a wish. Only these columns can be written by visitors, so
-- id, created_at and is_visible always take their server-side defaults.
grant insert (guest_name, attendance, event, message)
  on public.guestbook_wishes to anon;

drop policy if exists "Visitors can read visible wishes" on public.guestbook_wishes;
create policy "Visitors can read visible wishes"
  on public.guestbook_wishes
  for select
  to anon
  using (is_visible = true);

drop policy if exists "Visitors can submit wishes" on public.guestbook_wishes;
create policy "Visitors can submit wishes"
  on public.guestbook_wishes
  for insert
  to anon
  with check (
    is_visible = true
    and event = 'reception'
    and attendance in ('attending', 'declined')
    and char_length(btrim(guest_name)) between 1 and 60
    and char_length(btrim(message)) between 3 and 400
  );

-- There are deliberately NO update or delete policies for visitors.
-- To hide an inappropriate message, open Table Editor -> guestbook_wishes and
-- set is_visible = false (you are using the dashboard, which bypasses RLS).
