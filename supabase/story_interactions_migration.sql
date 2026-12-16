-- DEHAGRAM: BALASAN DAN REAKSI STORIES
-- Jalankan satu kali di Supabase Dashboard > SQL Editor setelah stories_migration.sql.
-- Migrasi tambahan: tidak menghapus data Story yang sudah ada.

create table if not exists public.story_reactions (
  story_id uuid not null references public.stories(id) on delete cascade,
  user_id uuid not null references public.profiles(id) on delete cascade,
  reaction text not null check (reaction in ('❤️','👍','😂','😮','👏')),
  created_at timestamptz not null default now(),
  primary key (story_id, user_id)
);
create index if not exists story_reactions_story_idx on public.story_reactions(story_id);
alter table public.story_reactions enable row level security;

drop policy if exists "story reactions visible to participant" on public.story_reactions;
create policy "story reactions visible to participant" on public.story_reactions
for select to authenticated using (
  user_id = auth.uid() or exists (select 1 from public.stories s where s.id = story_id and s.user_id = auth.uid())
);
drop policy if exists "friends react to active stories" on public.story_reactions;
create policy "friends react to active stories" on public.story_reactions
for insert to authenticated with check (
  user_id = auth.uid() and exists (
    select 1 from public.stories s where s.id = story_id and s.user_id <> auth.uid() and s.expires_at > now()
      and exists (select 1 from public.friend_requests f where f.status='accepted'
        and ((f.requester_id=auth.uid() and f.recipient_id=s.user_id) or (f.recipient_id=auth.uid() and f.requester_id=s.user_id)))
  )
);
drop policy if exists "users update own story reaction" on public.story_reactions;
create policy "users update own story reaction" on public.story_reactions
for update to authenticated using (user_id=auth.uid()) with check (user_id=auth.uid());
drop policy if exists "users delete own story reaction" on public.story_reactions;
create policy "users delete own story reaction" on public.story_reactions
for delete to authenticated using (user_id=auth.uid());

create table if not exists public.story_replies (
  id uuid primary key default gen_random_uuid(),
  story_id uuid not null references public.stories(id) on delete cascade,
  sender_id uuid not null references public.profiles(id) on delete cascade,
  body text not null check (char_length(body) between 1 and 1000),
  created_at timestamptz not null default now()
);
create index if not exists story_replies_story_created_idx on public.story_replies(story_id, created_at desc);
alter table public.story_replies enable row level security;

drop policy if exists "story replies visible to sender or owner" on public.story_replies;
create policy "story replies visible to sender or owner" on public.story_replies
for select to authenticated using (
  sender_id=auth.uid() or exists (select 1 from public.stories s where s.id=story_id and s.user_id=auth.uid())
);
drop policy if exists "friends reply to active stories" on public.story_replies;
create policy "friends reply to active stories" on public.story_replies
for insert to authenticated with check (
  sender_id=auth.uid() and exists (
    select 1 from public.stories s where s.id=story_id and s.user_id<>auth.uid() and s.expires_at>now()
      and exists (select 1 from public.friend_requests f where f.status='accepted'
        and ((f.requester_id=auth.uid() and f.recipient_id=s.user_id) or (f.recipient_id=auth.uid() and f.requester_id=s.user_id)))
  )
);

-- Perluas jenis notifikasi untuk interaksi Story.
alter table public.notifications drop constraint if exists notifications_kind_check;
alter table public.notifications add constraint notifications_kind_check
check (kind in ('like','comment','follow','message','friend_request','friend_accepted','story_reply','story_reaction'));

create or replace function public.dehagram_notify_story_reply()
returns trigger language plpgsql security definer set search_path=public as $$
declare story_owner uuid;
begin
  select user_id into story_owner from public.stories where id=new.story_id;
  if story_owner is not null and story_owner<>new.sender_id then
    insert into public.notifications(recipient_id,actor_id,kind,post_id)
    values(story_owner,new.sender_id,'story_reply',null);
  end if;
  return new;
end; $$;
drop trigger if exists dehagram_story_reply_notification on public.story_replies;
create trigger dehagram_story_reply_notification after insert on public.story_replies
for each row execute function public.dehagram_notify_story_reply();

create or replace function public.dehagram_notify_story_reaction()
returns trigger language plpgsql security definer set search_path=public as $$
declare story_owner uuid;
begin
  select user_id into story_owner from public.stories where id=new.story_id;
  if story_owner is not null and story_owner<>new.user_id then
    insert into public.notifications(recipient_id,actor_id,kind,post_id)
    values(story_owner,new.user_id,'story_reaction',null);
  end if;
  return new;
end; $$;
drop trigger if exists dehagram_story_reaction_notification on public.story_reactions;
create trigger dehagram_story_reaction_notification after insert on public.story_reactions
for each row execute function public.dehagram_notify_story_reaction();
