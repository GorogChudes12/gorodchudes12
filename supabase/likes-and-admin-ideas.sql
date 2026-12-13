-- Stories likes and administrator-only push notifications for new ideas.
create table if not exists public.story_likes (
  id bigint generated always as identity primary key,
  story_id text not null,
  visitor_id text not null,
  created_at timestamptz not null default now(),
  unique (story_id, visitor_id)
);
alter table public.story_likes enable row level security;
drop policy if exists "Public can read story likes" on public.story_likes;
create policy "Public can read story likes" on public.story_likes for select to anon, authenticated using (true);
drop policy if exists "Visitors can add story likes" on public.story_likes;
create policy "Visitors can add story likes" on public.story_likes for insert to anon, authenticated with check (length(story_id)>0 and length(visitor_id)>10);
drop policy if exists "Visitors can remove their story likes" on public.story_likes;
create policy "Visitors can remove their story likes" on public.story_likes for delete to anon, authenticated using (length(visitor_id)>10);
grant select, insert, delete on public.story_likes to anon, authenticated;
grant usage, select on sequence public.story_likes_id_seq to anon, authenticated;

create table if not exists public.admin_push_subscriptions (
  id bigint generated always as identity primary key,
  admin_user_id uuid not null references auth.users(id) on delete cascade,
  endpoint text not null unique,
  p256dh text not null,
  auth text not null,
  created_at timestamptz not null default now()
);
alter table public.admin_push_subscriptions enable row level security;
revoke all on public.admin_push_subscriptions from anon, authenticated;
grant select, insert, update, delete on public.admin_push_subscriptions to service_role;

create or replace function public.register_admin_push_subscription(
  p_endpoint text, p_p256dh text, p_auth text
) returns void
language plpgsql
security definer
set search_path = public
as $$
declare current_user_id uuid := auth.uid();
begin
  if current_user_id is null or not exists (
    select 1 from public.admin_users where user_id = current_user_id
  ) then
    raise exception 'Administrator access required';
  end if;
  if length(p_endpoint) <= 20 or length(p_p256dh) <= 10 or length(p_auth) <= 5 then
    raise exception 'Invalid push subscription';
  end if;
  insert into public.admin_push_subscriptions(admin_user_id, endpoint, p256dh, auth)
  values(current_user_id, p_endpoint, p_p256dh, p_auth)
  on conflict(endpoint) do update
    set admin_user_id=excluded.admin_user_id, p256dh=excluded.p256dh, auth=excluded.auth;
end;
$$;
revoke all on function public.register_admin_push_subscription(text,text,text) from public, anon;
grant execute on function public.register_admin_push_subscription(text,text,text) to authenticated;

alter table public.idea_submissions
  add column if not exists notification_sent_at timestamptz;
