-- Run once in Supabase SQL Editor for the public idea submission workflow.
create extension if not exists pgcrypto;

create table if not exists public.idea_submissions (
  id uuid primary key default gen_random_uuid(),
  name text not null check (char_length(name) between 1 and 60),
  school_class text not null default '' check (char_length(school_class) <= 20),
  message text not null check (char_length(message) between 1 and 1200),
  status text not null default 'pending' check (status in ('pending','approved','rejected')),
  created_at timestamptz not null default now()
);

alter table public.idea_submissions enable row level security;

drop policy if exists "Anyone can submit an idea" on public.idea_submissions;
create policy "Anyone can submit an idea"
on public.idea_submissions for insert
to anon, authenticated
with check (status = 'pending');

drop policy if exists "Admins can read ideas" on public.idea_submissions;
create policy "Admins can read ideas"
on public.idea_submissions for select
to authenticated
using (exists (
  select 1 from public.admin_users a where a.user_id = auth.uid()
));

drop policy if exists "Admins can update ideas" on public.idea_submissions;
create policy "Admins can update ideas"
on public.idea_submissions for update
to authenticated
using (exists (
  select 1 from public.admin_users a where a.user_id = auth.uid()
))
with check (exists (
  select 1 from public.admin_users a where a.user_id = auth.uid()
));

drop policy if exists "Admins can delete ideas" on public.idea_submissions;
create policy "Admins can delete ideas"
on public.idea_submissions for delete
to authenticated
using (exists (
  select 1 from public.admin_users a where a.user_id = auth.uid()
));

grant insert on public.idea_submissions to anon, authenticated;
grant select, update, delete on public.idea_submissions to authenticated;
