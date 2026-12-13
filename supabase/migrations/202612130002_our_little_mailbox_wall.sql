-- Our Little Mailbox private posting wall
create table if not exists public.kara_wall_posts (
  id uuid primary key default gen_random_uuid(),
  author_role text not null check (author_role in ('auntie','kara')),
  body text not null check (length(trim(body)) between 1 and 5000),
  image_url text,
  created_at timestamptz not null default now()
);
create table if not exists public.kara_wall_comments (
  id uuid primary key default gen_random_uuid(),
  post_id uuid not null references public.kara_wall_posts(id) on delete cascade,
  author_role text not null check (author_role in ('auntie','kara')),
  body text not null check (length(trim(body)) between 1 and 2000),
  created_at timestamptz not null default now()
);
alter table public.kara_wall_posts enable row level security;
alter table public.kara_wall_comments enable row level security;

drop policy if exists "approved pair read wall posts" on public.kara_wall_posts;
create policy "approved pair read wall posts" on public.kara_wall_posts
for select to authenticated using (
  exists(select 1 from public.kara_mailbox_allowed_users a
  where a.email=lower(coalesce(auth.jwt()->>'email','')) and a.role in ('auntie','kara'))
);
drop policy if exists "approved pair create wall posts" on public.kara_wall_posts;
create policy "approved pair create wall posts" on public.kara_wall_posts
for insert to authenticated with check (
  exists(select 1 from public.kara_mailbox_allowed_users a
  where a.email=lower(coalesce(auth.jwt()->>'email','')) and a.role=author_role)
);
drop policy if exists "approved pair read wall comments" on public.kara_wall_comments;
create policy "approved pair read wall comments" on public.kara_wall_comments
for select to authenticated using (
  exists(select 1 from public.kara_mailbox_allowed_users a
  where a.email=lower(coalesce(auth.jwt()->>'email','')) and a.role in ('auntie','kara'))
);
drop policy if exists "approved pair create wall comments" on public.kara_wall_comments;
create policy "approved pair create wall comments" on public.kara_wall_comments
for insert to authenticated with check (
  exists(select 1 from public.kara_mailbox_allowed_users a
  where a.email=lower(coalesce(auth.jwt()->>'email','')) and a.role=author_role)
);
