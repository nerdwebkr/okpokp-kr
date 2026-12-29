-- 자유게시판·질문게시판(글, 댓글, 비밀번호로 수정·삭제)과 별 피하기 랭킹
-- 2026-12-29 처음 만듦. 같은 날 사용자 "나만의 비밀번호를 치게 해서 수정 삭제, 댓글도 수정 삭제, 질문게시판도 똑같이"로 제목·비밀번호·댓글·조회수를 더함
-- 쓰는 법: Supabase 대시보드 → SQL Editor → 전체 붙여넣기 → Run. 여러 번 실행해도 괜찮고, 이미 올라온 글과 점수는 그대로 남는다.
-- 관리(Table Editor): posts의 answer에 적으면 "오케이박 답변", notice를 true로 하면 맨 위 "공지", posts나 comments의 hidden을 true로 하면 사이트에서 사라진다.
-- 원칙: 방문자는 숨기지 않은 글을 읽을 수만 있고, 쓰기·고치기·지우기는 아래 함수로만 한다. 비밀번호는 되돌릴 수 없는 암호(bcrypt)로 바꿔 아무도 못 읽는 board_keys 표에만 둔다.

create schema if not exists extensions;
create extension if not exists pgcrypto with schema extensions;

-- 1) 글
create table if not exists public.posts (
  id bigint generated always as identity primary key,
  board text not null check (board in ('free', 'question')),                  -- free = 자유게시판(치이카와), question = 질문게시판(원숭이)
  nickname text not null check (char_length(nickname) between 1 and 10),
  body text not null,
  answer text,                                                                -- 강사 답변
  hidden boolean not null default false,
  created_at timestamptz not null default now()
);
alter table public.posts
  add column if not exists title text,
  add column if not exists notice boolean not null default false,             -- 공지로 맨 위에
  add column if not exists views int not null default 0,
  add column if not exists replies int not null default 0,                    -- 보이는 댓글 수 (아래 트리거가 센다)
  add column if not exists edited_at timestamptz;
update public.posts set title = left(split_part(body, E'\n', 1), 60) where title is null;   -- 제목이 없던 때 올라온 글은 첫 줄을 제목으로
alter table public.posts alter column title set not null;
alter table public.posts drop constraint if exists posts_body_check, drop constraint if exists posts_title_check;
alter table public.posts add constraint posts_body_check check (char_length(body) between 1 and 1000), add constraint posts_title_check check (char_length(title) between 1 and 60);
create index if not exists posts_list on public.posts (board, id desc) where not hidden;
create index if not exists posts_time on public.posts (created_at);

-- 2) 댓글
create table if not exists public.comments (
  id bigint generated always as identity primary key,
  post_id bigint not null references public.posts (id) on delete cascade,     -- 글을 지우면 댓글도 같이 지워진다
  nickname text not null check (char_length(nickname) between 1 and 10),
  body text not null check (char_length(body) between 1 and 300),
  hidden boolean not null default false,
  created_at timestamptz not null default now(),
  edited_at timestamptz
);
create index if not exists comments_list on public.comments (post_id, id);
create index if not exists comments_time on public.comments (created_at);

-- 3) 비밀번호: 방문자에게는 읽기 권한도 규칙도 없어서 절대 보이지 않는다
create table if not exists public.board_keys (
  id bigint generated always as identity primary key,
  post_id bigint unique references public.posts (id) on delete cascade,
  comment_id bigint unique references public.comments (id) on delete cascade,
  hash text not null,
  fails int not null default 0,                                               -- 이어서 틀린 횟수
  locked_until timestamptz,
  check (num_nonnulls(post_id, comment_id) = 1)
);

alter table public.posts enable row level security;
alter table public.comments enable row level security;
alter table public.board_keys enable row level security;
drop policy if exists "숨기지 않은 글 읽기" on public.posts;
create policy "숨기지 않은 글 읽기" on public.posts for select to anon, authenticated using (not hidden);
drop policy if exists "숨기지 않은 댓글 읽기" on public.comments;
create policy "숨기지 않은 댓글 읽기" on public.comments for select to anon, authenticated using (not hidden and exists (select 1 from public.posts p where p.id = post_id and not p.hidden));
revoke all on public.posts, public.comments, public.board_keys from anon, authenticated;
grant select on public.posts, public.comments to anon, authenticated;

-- 댓글 수 세기 (숨긴 댓글은 빼고)
create or replace function public.board_count() returns trigger
language plpgsql security definer set search_path = '' as $$
declare v_post bigint := case when tg_op = 'DELETE' then old.post_id else new.post_id end;
begin
  update public.posts set replies = (select count(*) from public.comments c where c.post_id = v_post and not c.hidden) where id = v_post;
  return null;
end $$;
drop trigger if exists comments_count on public.comments;
create trigger comments_count after insert or delete or update of hidden on public.comments for each row execute function public.board_count();

-- 4) 안에서만 쓰는 함수
-- 적으면 안 되는 것: 학생이 많이 보는 곳이라 전화번호·이메일·링크는 받지 않는다
create or replace function public.board_check(p_text text) returns void
language plpgsql set search_path = '' as $$
begin
  if p_text ~ '01[016789][^0-9]{0,3}[0-9]{3,4}[^0-9]{0,3}[0-9]{4}' or p_text ~ '[A-Za-z0-9._%+-]+@[A-Za-z0-9-]+\.[A-Za-z]' then raise exception '전화번호나 이메일은 적을 수 없습니다.'; end if;
  if p_text ~* '(https?://|www\.)' then raise exception '링크는 적을 수 없습니다.'; end if;
end $$;
-- 닉네임 다듬기. 강사인 척하지 못하게 오케이박·관리자 같은 이름은 막는다 (강사는 Table Editor에서 nickname을 바꾸면 된다)
create or replace function public.board_name(p_nickname text) returns text
language plpgsql set search_path = '' as $$
declare v_name text := btrim(regexp_replace(coalesce(p_nickname, ''), '\s+', ' ', 'g'));
begin
  if char_length(v_name) not between 1 and 10 then raise exception '닉네임은 1~10자로 적어 주세요.'; end if;
  if regexp_replace(lower(v_name), '[^a-z0-9가-힣]', '', 'g') ~ '(오케이박|okpokp|관리자|운영자|선생님|admin)' then raise exception '쓸 수 없는 닉네임입니다.'; end if;
  return v_name;
end $$;
create or replace function public.board_hash(p_password text) returns text
language plpgsql set search_path = '' as $$
begin
  if p_password is null or char_length(p_password) not between 4 and 20 then raise exception '비밀번호는 4~20자로 적어 주세요.'; end if;
  return extensions.crypt(p_password, extensions.gen_salt('bf', 8));
end $$;
-- 비밀번호 확인: ok, wrong(틀림), locked(5번 이어서 틀려 10분 잠김), nokey(비밀번호 없이 올린 글). 틀린 횟수가 남아야 하므로 예외를 던지지 않고 글자로 돌려준다
create or replace function public.board_open(p_post bigint, p_comment bigint, p_password text) returns text
language plpgsql security definer set search_path = '' as $$
declare k public.board_keys;
begin
  select * into k from public.board_keys where post_id = p_post or comment_id = p_comment for update;
  if not found then return 'nokey'; end if;
  if k.locked_until > now() then return 'locked'; end if;
  if char_length(coalesce(p_password, '')) <= 20 and k.hash = extensions.crypt(coalesce(p_password, ''), k.hash) then
    update public.board_keys set fails = 0, locked_until = null where id = k.id; return 'ok';
  end if;
  update public.board_keys set fails = case when k.fails >= 4 then 0 else k.fails + 1 end, locked_until = case when k.fails >= 4 then now() + interval '10 minutes' end where id = k.id;
  return case when k.fails >= 4 then 'locked' else 'wrong' end;
end $$;

-- 5) 사이트가 부르는 함수
drop function if exists public.add_post(text, text, text);                    -- 제목과 비밀번호가 없던 예전 것
create or replace function public.add_post(p_board text, p_title text, p_nickname text, p_body text, p_password text) returns bigint
language plpgsql security definer set search_path = '' as $$
declare v_name text := public.board_name(p_nickname); v_title text := btrim(regexp_replace(coalesce(p_title, ''), '\s+', ' ', 'g')); v_body text := btrim(coalesce(p_body, ''), E' \t\r\n'); v_hash text; v_id bigint;
begin
  if p_board is null or p_board not in ('free', 'question') then raise exception '없는 게시판입니다.'; end if;
  if char_length(v_title) not between 1 and 60 then raise exception '제목은 1~60자로 적어 주세요.'; end if;
  if char_length(v_body) not between 1 and 1000 then raise exception '내용은 1~1000자로 적어 주세요.'; end if;
  perform public.board_check(v_name || ' ' || v_title || ' ' || v_body); v_hash := public.board_hash(p_password);
  perform pg_advisory_xact_lock(20261229);                                    -- 동시에 올려도 개수를 정확히 세도록 한 번에 하나씩. 도배를 막으려고 전체 1분 6개, 하루 200개
  if (select count(*) from public.posts where created_at > now() - interval '1 minute') >= 6
     or (select count(*) from public.posts where created_at > now() - interval '1 day') >= 200 then raise exception '지금은 글이 너무 많이 올라오고 있습니다. 잠시 뒤 다시 올려 주세요.'; end if;
  insert into public.posts (board, title, nickname, body) values (p_board, v_title, v_name, v_body) returning id into v_id;
  insert into public.board_keys (post_id, hash) values (v_id, v_hash);
  return v_id;
end $$;
create or replace function public.edit_post(p_id bigint, p_password text, p_title text, p_body text) returns text
language plpgsql security definer set search_path = '' as $$
declare v_title text := btrim(regexp_replace(coalesce(p_title, ''), '\s+', ' ', 'g')); v_body text := btrim(coalesce(p_body, ''), E' \t\r\n'); v text;
begin
  if char_length(v_title) not between 1 and 60 then raise exception '제목은 1~60자로 적어 주세요.'; end if;
  if char_length(v_body) not between 1 and 1000 then raise exception '내용은 1~1000자로 적어 주세요.'; end if;
  perform public.board_check(v_title || ' ' || v_body);
  if not exists (select 1 from public.posts where id = p_id and not hidden) then return 'gone'; end if;
  v := public.board_open(p_id, null, p_password);
  if v = 'ok' then update public.posts set title = v_title, body = v_body, edited_at = now() where id = p_id; end if;
  return v;
end $$;
create or replace function public.delete_post(p_id bigint, p_password text) returns text
language plpgsql security definer set search_path = '' as $$
declare v text;
begin
  if not exists (select 1 from public.posts where id = p_id and not hidden) then return 'gone'; end if;
  v := public.board_open(p_id, null, p_password);
  if v = 'ok' then delete from public.posts where id = p_id; end if;
  return v;
end $$;
create or replace function public.view_post(p_id bigint) returns void
language sql security definer set search_path = '' as $$ update public.posts set views = views + 1 where id = p_id and not hidden $$;

create or replace function public.add_comment(p_post bigint, p_nickname text, p_body text, p_password text) returns bigint
language plpgsql security definer set search_path = '' as $$
declare v_name text := public.board_name(p_nickname); v_body text := btrim(coalesce(p_body, ''), E' \t\r\n'); v_hash text; v_id bigint;
begin
  if char_length(v_body) not between 1 and 300 then raise exception '댓글은 1~300자로 적어 주세요.'; end if;
  perform public.board_check(v_name || ' ' || v_body); v_hash := public.board_hash(p_password);
  if not exists (select 1 from public.posts where id = p_post and not hidden) then raise exception '지워진 글입니다.'; end if;
  perform pg_advisory_xact_lock(20261230);                                    -- 댓글은 전체 1분 15개, 하루 600개
  if (select count(*) from public.comments where created_at > now() - interval '1 minute') >= 15
     or (select count(*) from public.comments where created_at > now() - interval '1 day') >= 600 then raise exception '지금은 댓글이 너무 많이 올라오고 있습니다. 잠시 뒤 다시 올려 주세요.'; end if;
  insert into public.comments (post_id, nickname, body) values (p_post, v_name, v_body) returning id into v_id;
  insert into public.board_keys (comment_id, hash) values (v_id, v_hash);
  return v_id;
end $$;
create or replace function public.edit_comment(p_id bigint, p_password text, p_body text) returns text
language plpgsql security definer set search_path = '' as $$
declare v_body text := btrim(coalesce(p_body, ''), E' \t\r\n'); v text;
begin
  if char_length(v_body) not between 1 and 300 then raise exception '댓글은 1~300자로 적어 주세요.'; end if;
  perform public.board_check(v_body);
  if not exists (select 1 from public.comments where id = p_id and not hidden) then return 'gone'; end if;
  v := public.board_open(null, p_id, p_password);
  if v = 'ok' then update public.comments set body = v_body, edited_at = now() where id = p_id; end if;
  return v;
end $$;
create or replace function public.delete_comment(p_id bigint, p_password text) returns text
language plpgsql security definer set search_path = '' as $$
declare v text;
begin
  if not exists (select 1 from public.comments where id = p_id and not hidden) then return 'gone'; end if;
  v := public.board_open(null, p_id, p_password);
  if v = 'ok' then delete from public.comments where id = p_id; end if;
  return v;
end $$;

-- 새 함수는 기본으로 누구나 부를 수 있으므로 모두 막은 뒤 사이트가 쓰는 것만 연다
revoke all on function public.board_count(), public.board_check(text), public.board_name(text), public.board_hash(text), public.board_open(bigint, bigint, text),
  public.add_post(text, text, text, text, text), public.edit_post(bigint, text, text, text), public.delete_post(bigint, text), public.view_post(bigint),
  public.add_comment(bigint, text, text, text), public.edit_comment(bigint, text, text), public.delete_comment(bigint, text) from public, anon, authenticated;
grant execute on function public.add_post(text, text, text, text, text), public.edit_post(bigint, text, text, text), public.delete_post(bigint, text), public.view_post(bigint),
  public.add_comment(bigint, text, text, text), public.edit_comment(bigint, text, text), public.delete_comment(bigint, text) to anon, authenticated;

-- 6) 별 피하기(앤트맨) 랭킹: 스폰지밥 게임(game_scores.sql)과 같은 방식
create table if not exists public.dodge_scores (
  nickname text primary key check (char_length(nickname) between 1 and 10),
  score int not null check (score between 1 and 100000),
  updated_at timestamptz not null default now()
);
create index if not exists dodge_scores_rank on public.dodge_scores (score desc, updated_at);
alter table public.dodge_scores enable row level security;
drop policy if exists "누구나 랭킹 읽기" on public.dodge_scores;
create policy "누구나 랭킹 읽기" on public.dodge_scores for select to anon, authenticated using (true);
revoke all on public.dodge_scores from anon, authenticated;
grant select on public.dodge_scores to anon, authenticated;

create or replace function public.submit_dodge_score(p_nickname text, p_score int)
returns table (best int, place bigint)
language plpgsql security definer set search_path = '' as $$
declare v_name text := btrim(regexp_replace(coalesce(p_nickname, ''), '\s+', ' ', 'g')); v_best int; v_at timestamptz;
begin
  if char_length(v_name) not between 1 and 10 then raise exception '닉네임은 1~10자'; end if;
  if p_score is null or p_score not between 1 and 100000 then raise exception '점수 범위 밖'; end if;
  insert into public.dodge_scores as g (nickname, score) values (v_name, p_score)
    on conflict (nickname) do update set score = excluded.score, updated_at = now() where g.score < excluded.score;
  select g.score, g.updated_at into v_best, v_at from public.dodge_scores g where g.nickname = v_name;
  return query select v_best, count(*) + 1 from public.dodge_scores g where g.score > v_best or (g.score = v_best and g.updated_at < v_at);
end $$;
revoke all on function public.submit_dodge_score(text, int) from public, anon, authenticated;
grant execute on function public.submit_dodge_score(text, int) to anon, authenticated;

notify pgrst, 'reload schema';   -- 사이트 쪽 주소가 새 표를 바로 알아보게
