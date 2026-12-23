create table if not exists public.entries(
 id uuid primary key, user_id uuid not null default auth.uid() references auth.users on delete cascade,
 day date not null, hour smallint not null check(hour between 0 and 23), body text not null,
 tags text[] not null default '{}', pinned boolean not null default false, archived boolean not null default false,
 deleted boolean not null default false, created_at timestamptz not null default now(), updated_at timestamptz not null default now());
create index if not exists entries_user_day on public.entries(user_id,day);
alter table public.entries enable row level security;
drop policy if exists own on public.entries;
create policy own on public.entries for all to authenticated using(auth.uid()=user_id) with check(auth.uid()=user_id);
grant select,insert,update,delete on public.entries to authenticated;
-- An older offline edit never overwrites a newer one.
create or replace function public.keep_newest() returns trigger language plpgsql as
$$begin if new.updated_at<old.updated_at then return null; end if; return new; end$$;
drop trigger if exists keep_newest on public.entries;
create trigger keep_newest before update on public.entries for each row execute function public.keep_newest();
