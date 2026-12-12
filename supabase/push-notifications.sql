-- Push subscriptions for the Gorod Chudes website.
create table if not exists public.push_subscriptions (
  id bigint generated always as identity primary key,
  endpoint text not null unique,
  p256dh text not null,
  auth text not null,
  created_at timestamptz not null default now()
);
alter table public.push_subscriptions enable row level security;
drop policy if exists "Visitors can register push subscriptions" on public.push_subscriptions;
create policy "Visitors can register push subscriptions"
on public.push_subscriptions for insert to anon, authenticated
with check (length(endpoint)>20 and length(p256dh)>10 and length(auth)>5);
grant insert on public.push_subscriptions to anon, authenticated;

drop policy if exists "Visitors can refresh push subscriptions" on public.push_subscriptions;
create policy "Visitors can refresh push subscriptions"
on public.push_subscriptions for update to anon, authenticated
using (true) with check (length(endpoint)>20 and length(p256dh)>10 and length(auth)>5);
grant update on public.push_subscriptions to anon, authenticated;
