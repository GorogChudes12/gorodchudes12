-- Add a category to public idea submissions.
-- Run this once in Supabase SQL Editor.
alter table public.idea_submissions
  add column if not exists category text not null default 'school';

alter table public.idea_submissions
  drop constraint if exists idea_submissions_category_check;

alter table public.idea_submissions
  add constraint idea_submissions_category_check
  check (category in ('school', 'website'));
