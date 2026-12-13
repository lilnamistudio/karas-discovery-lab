-- KARA'S DISCOVERY LAB — Our Little Mailbox
-- Run this once in Supabase SQL Editor. Add the two approved email addresses below afterwards.

create table if not exists public.kara_mailbox_allowed_users (
  email text primary key check (email = lower(email)),
  role text not null check (role in ('auntie','kara'))
);
alter table public.kara_mailbox_allowed_users enable row level security;
drop policy if exists "mailbox users can read their own allowlist row" on public.kara_mailbox_allowed_users;
create policy "mailbox users can read their own allowlist row"
on public.kara_mailbox_allowed_users for select to authenticated
using (email = lower(coalesce(auth.jwt()->>'email','')));

create table if not exists public.kara_mailbox_messages (
  id uuid primary key default gen_random_uuid(),
  sender_id uuid not null references auth.users(id) on delete cascade,
  sender_role text not null check (sender_role in ('auntie','kara')),
  recipient_role text not null check (recipient_role in ('auntie','kara')),
  subject text not null,
  body text not null,
  reply_to uuid references public.kara_mailbox_messages(id) on delete set null,
  created_at timestamptz not null default now(),
  read_at timestamptz,
  constraint mailbox_roles_differ check (sender_role <> recipient_role)
);
alter table public.kara_mailbox_messages enable row level security;

drop policy if exists "approved users read mailbox" on public.kara_mailbox_messages;
create policy "approved users read mailbox"
on public.kara_mailbox_messages for select to authenticated
using (
  exists (select 1 from public.kara_mailbox_allowed_users a
          where a.email = lower(coalesce(auth.jwt()->>'email',''))
          and a.role in (sender_role, recipient_role))
);
drop policy if exists "approved users send as own role" on public.kara_mailbox_messages;
create policy "approved users send as own role"
on public.kara_mailbox_messages for insert to authenticated
with check (
  sender_id = auth.uid()
  and exists (select 1 from public.kara_mailbox_allowed_users a
              where a.email = lower(coalesce(auth.jwt()->>'email',''))
              and a.role = sender_role)
);
drop policy if exists "recipient can mark message read" on public.kara_mailbox_messages;
create policy "recipient can mark message read"
on public.kara_mailbox_messages for update to authenticated
using (exists (select 1 from public.kara_mailbox_allowed_users a
               where a.email = lower(coalesce(auth.jwt()->>'email',''))
               and a.role = recipient_role))
with check (exists (select 1 from public.kara_mailbox_allowed_users a
                    where a.email = lower(coalesce(auth.jwt()->>'email',''))
                    and a.role = recipient_role));

-- Add only the two addresses approved by the family after the app owner confirms them:
-- insert into public.kara_mailbox_allowed_users (email, role)
-- values ('AUNTIE_EMAIL', 'auntie'), ('KARA_EMAIL', 'kara');
