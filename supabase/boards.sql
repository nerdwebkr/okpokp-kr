-- 자유게시판·질문게시판(글, 댓글, 비밀번호로 수정·삭제)과 별 피하기 랭킹
-- 2026-12-29 처음 만듦. 같은 날 사용자 "나만의 비밀번호를 치게 해서 수정 삭제, 댓글도 수정 삭제, 질문게시판도 똑같이"로 제목·비밀번호·댓글·조회수를 더함
-- 2027-01-02 사용자 "사진도 업로드 … 그림 그릴 수 있는 도구 … 관리자가 글 삭제하거나 관리 … 친구들의 그림들"로 글 사진, 그림 공책, 관리자를 더함
-- 쓰는 법: Supabase 대시보드 → SQL Editor → 전체 붙여넣기 → Run. 여러 번 실행해도 괜찮고, 이미 올라온 글과 점수는 그대로 남는다.
-- 관리자 비밀번호 정하기(바꾸기): 이 파일을 실행한 다음 SQL Editor에 아래 한 줄만 따로 적어 Run. 저장소가 공개라서 진짜 비밀번호를 이 파일에 적으면 안 된다.
--   select public.set_board_admin('여기에 8자 이상 비밀번호');
--   그다음 사이트에서 게시판 창 맨 위 제목(자유게시판·질문게시판·심슨의 공책)을 두 번 누르고 그 비밀번호를 적는다.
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
-- 이달의 학생(month)과 이벤트 일정(event)도 이 표에 둔다. 관리자만 admin_save로 쓴다 (2027-01-02 사용자 "관리자가 사진과 함께 폰트 등록할 수 있게"). label = 몇 월·날짜, look = 글씨체-크기
alter table public.posts add column if not exists label text, add column if not exists look text;
alter table public.posts drop constraint if exists posts_board_check;
alter table public.posts add constraint posts_board_check check (board in ('free', 'question', 'month', 'event'));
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

-- 글에 넣은 사진과 그림. 내용(body) 속 [[사진:1:가로x세로]] 자리에 no가 1인 사진이 보인다. 글을 지우면 사진도 바로 같이 지워지게 저장소(Storage) 대신 표에 둔다
create table if not exists public.board_photos (
  id bigint generated always as identity primary key,
  post_id bigint not null references public.posts (id) on delete cascade,
  no int not null,
  data text not null check (octet_length(data) <= 900000),                    -- data:image/…;base64,…
  created_at timestamptz not null default now()
);
create index if not exists board_photos_list on public.board_photos (post_id, no);
create index if not exists board_photos_time on public.board_photos (created_at);
-- 친구들 그림 공책 (심슨)
create table if not exists public.doodles (
  id bigint generated always as identity primary key,
  nickname text not null check (char_length(nickname) between 1 and 10),
  data text not null check (octet_length(data) <= 900000),
  hidden boolean not null default false,
  created_at timestamptz not null default now()
);
create index if not exists doodles_time on public.doodles (created_at);
alter table public.board_keys add column if not exists doodle_id bigint unique references public.doodles (id) on delete cascade;
alter table public.board_keys drop constraint if exists board_keys_check, drop constraint if exists board_keys_one;
alter table public.board_keys add constraint board_keys_one check (num_nonnulls(post_id, comment_id, doodle_id) = 1);
-- 관리자: 비밀번호(bcrypt)는 한 줄, 들어온 표(token)는 12시간. 둘 다 방문자는 못 읽는다
create table if not exists public.board_admin (
  id boolean primary key default true check (id),
  hash text not null,
  fails int not null default 0,
  locked_until timestamptz
);
create table if not exists public.board_admin_tokens (hash text primary key, until timestamptz not null);

alter table public.board_photos enable row level security;
alter table public.doodles enable row level security;
alter table public.board_admin enable row level security;
alter table public.board_admin_tokens enable row level security;
drop policy if exists "숨기지 않은 글의 사진 읽기" on public.board_photos;
create policy "숨기지 않은 글의 사진 읽기" on public.board_photos for select to anon, authenticated using (exists (select 1 from public.posts p where p.id = post_id and not p.hidden));
drop policy if exists "숨기지 않은 그림 읽기" on public.doodles;
create policy "숨기지 않은 그림 읽기" on public.doodles for select to anon, authenticated using (not hidden);
revoke all on public.board_photos, public.doodles, public.board_admin, public.board_admin_tokens from anon, authenticated;
grant select on public.board_photos, public.doodles to anon, authenticated;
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
drop function if exists public.board_open(bigint, bigint, text);                -- 그림이 없던 예전 것
create or replace function public.board_open(p_post bigint, p_comment bigint, p_password text, p_doodle bigint default null) returns text
language plpgsql security definer set search_path = '' as $$
declare k public.board_keys;
begin
  select * into k from public.board_keys where post_id = p_post or comment_id = p_comment or doodle_id = p_doodle for update;
  if not found then return 'nokey'; end if;
  if k.locked_until > now() then return 'locked'; end if;
  if char_length(coalesce(p_password, '')) <= 20 and k.hash = extensions.crypt(coalesce(p_password, ''), k.hash) then
    update public.board_keys set fails = 0, locked_until = null where id = k.id; return 'ok';
  end if;
  update public.board_keys set fails = case when k.fails >= 4 then 0 else k.fails + 1 end, locked_until = case when k.fails >= 4 then now() + interval '10 minutes' end where id = k.id;
  return case when k.fails >= 4 then 'locked' else 'wrong' end;
end $$;

-- 사진이 맞는지, 너무 많지 않은지. 무료 용량(500MB)을 다 쓰면 게시판 전체가 멈추므로 사진과 그림을 합쳐 300MB에서 막는다
create or replace function public.board_image(p_data text) returns void
language plpgsql set search_path = '' as $$
begin
  if p_data is null or octet_length(p_data) > 900000 then raise exception '사진이 너무 큽니다.'; end if;
  if p_data !~ '^data:image/(jpeg|png|webp);base64,[A-Za-z0-9+/]+=*$' then raise exception '올릴 수 없는 사진입니다.'; end if;
  if pg_total_relation_size('public.board_photos') + pg_total_relation_size('public.doodles') > 300 * 1024 * 1024 then raise exception '사진을 보관할 자리가 가득 찼습니다. 사진 없이 올려 주세요.'; end if;
end $$;
-- 글의 사진을 p_photos(JSON 배열)대로 맞춘다: 글자 = 새 사진, 숫자 = 이미 있던 사진의 id. 배열에 없는 옛 사진은 지운다
create or replace function public.board_photos_save(p_post bigint, p_photos text) returns void
language plpgsql security definer set search_path = '' as $$
declare v jsonb; e record;
begin
  begin v := p_photos::jsonb; exception when others then raise exception '올릴 수 없는 사진입니다.'; end;
  if jsonb_typeof(v) is distinct from 'array' then raise exception '올릴 수 없는 사진입니다.'; end if;
  if jsonb_array_length(v) > 5 then raise exception '사진은 글 하나에 5장까지 넣을 수 있습니다.'; end if;
  delete from public.board_photos b where b.post_id = p_post and not exists (select 1 from jsonb_array_elements(v) x where jsonb_typeof(x) = 'number' and (x #>> '{}') = b.id::text);
  for e in select x, n from jsonb_array_elements(v) with ordinality t(x, n) loop
    if jsonb_typeof(e.x) = 'number' then update public.board_photos set no = e.n where post_id = p_post and id::text = (e.x #>> '{}');
    elsif jsonb_typeof(e.x) = 'string' then
      perform public.board_image(e.x #>> '{}');
      if (select count(*) from public.board_photos where created_at > now() - interval '1 day') >= 150 then raise exception '오늘은 사진이 너무 많이 올라왔습니다. 사진 없이 올리거나 내일 다시 올려 주세요.'; end if;
      insert into public.board_photos (post_id, no, data) values (p_post, e.n, e.x #>> '{}');
    else raise exception '올릴 수 없는 사진입니다.'; end if;
  end loop;
end $$;

-- 5) 사이트가 부르는 함수
drop function if exists public.add_post(text, text, text);                    -- 제목과 비밀번호가 없던 예전 것
drop function if exists public.add_post(text, text, text, text, text);        -- 사진이 없던 예전 것
drop function if exists public.edit_post(bigint, text, text, text);
create or replace function public.add_post(p_board text, p_title text, p_nickname text, p_body text, p_password text, p_photos text default '[]') returns bigint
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
  perform public.board_photos_save(v_id, p_photos);
  return v_id;
end $$;
create or replace function public.edit_post(p_id bigint, p_password text, p_title text, p_body text, p_photos text default null) returns text   -- p_photos가 비어 있으면 사진은 그대로
language plpgsql security definer set search_path = '' as $$
declare v_title text := btrim(regexp_replace(coalesce(p_title, ''), '\s+', ' ', 'g')); v_body text := btrim(coalesce(p_body, ''), E' \t\r\n'); v text;
begin
  if char_length(v_title) not between 1 and 60 then raise exception '제목은 1~60자로 적어 주세요.'; end if;
  if char_length(v_body) not between 1 and 1000 then raise exception '내용은 1~1000자로 적어 주세요.'; end if;
  perform public.board_check(v_title || ' ' || v_body);
  if not exists (select 1 from public.posts where id = p_id and not hidden) then return 'gone'; end if;
  v := public.board_open(p_id, null, p_password);
  if v = 'ok' then
    update public.posts set title = v_title, body = v_body, edited_at = now() where id = p_id;
    if p_photos is not null then perform pg_advisory_xact_lock(20261229); perform public.board_photos_save(p_id, p_photos); end if;
  end if;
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

-- 친구들 그림 공책: 올리기와 지우기. 전체 1분 6장, 하루 100장
create or replace function public.add_doodle(p_nickname text, p_data text, p_password text) returns bigint
language plpgsql security definer set search_path = '' as $$
declare v_name text := public.board_name(p_nickname); v_hash text; v_id bigint;
begin
  perform public.board_check(v_name); perform public.board_image(p_data); v_hash := public.board_hash(p_password);
  perform pg_advisory_xact_lock(20270102);
  if (select count(*) from public.doodles where created_at > now() - interval '1 minute') >= 6
     or (select count(*) from public.doodles where created_at > now() - interval '1 day') >= 100 then raise exception '지금은 그림이 너무 많이 올라오고 있습니다. 잠시 뒤 다시 올려 주세요.'; end if;
  insert into public.doodles (nickname, data) values (v_name, p_data) returning id into v_id;
  insert into public.board_keys (doodle_id, hash) values (v_id, v_hash);
  return v_id;
end $$;
create or replace function public.delete_doodle(p_id bigint, p_password text) returns text
language plpgsql security definer set search_path = '' as $$
declare v text;
begin
  if not exists (select 1 from public.doodles where id = p_id and not hidden) then return 'gone'; end if;
  v := public.board_open(null, null, p_password, p_id);
  if v = 'ok' then delete from public.doodles where id = p_id; end if;
  return v;
end $$;

-- 관리자. set_board_admin은 SQL Editor에서만 부를 수 있다 (아래에서 방문자 권한을 모두 뺀다)
create or replace function public.set_board_admin(p_password text) returns text
language plpgsql security definer set search_path = '' as $$
begin
  if p_password is null or char_length(p_password) not between 8 and 40 or p_password like '여기에%' then raise exception '관리자 비밀번호는 8~40자로 정해 주세요.'; end if;
  insert into public.board_admin (id, hash) values (true, extensions.crypt(p_password, extensions.gen_salt('bf', 10)))
    on conflict (id) do update set hash = excluded.hash, fails = 0, locked_until = null;
  delete from public.board_admin_tokens where until is not null;                                      -- 비밀번호를 바꾸면 들어와 있던 기기는 모두 나간다
  return '관리자 비밀번호를 정했습니다.';
end $$;
-- {"state": "ok" | "wrong" | "locked" | "unset", "token": …}. 10번 이어서 틀리면 5분 잠긴다
create or replace function public.admin_login(p_password text) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare k public.board_admin; v_token text;
begin
  select * into k from public.board_admin for update;
  if not found then return '{"state": "unset"}'; end if;
  if k.locked_until > now() then return '{"state": "locked"}'; end if;
  if char_length(coalesce(p_password, '')) > 40 or k.hash <> extensions.crypt(coalesce(p_password, ''), k.hash) then
    update public.board_admin set fails = case when k.fails >= 9 then 0 else k.fails + 1 end, locked_until = case when k.fails >= 9 then now() + interval '5 minutes' end where id;   -- Supabase는 사이트에서 부를 때 조건(where) 없는 update·delete를 막는다
    return case when k.fails >= 9 then '{"state": "locked"}' else '{"state": "wrong"}' end::jsonb;
  end if;
  update public.board_admin set fails = 0, locked_until = null where id;
  delete from public.board_admin_tokens where until < now();
  v_token := encode(extensions.gen_random_bytes(24), 'hex');
  insert into public.board_admin_tokens values (encode(extensions.digest(v_token, 'sha256'), 'hex'), now() + interval '12 hours');
  return jsonb_build_object('state', 'ok', 'token', v_token);
end $$;
create or replace function public.admin_check(p_token text) returns void
language plpgsql security definer set search_path = '' as $$
begin
  if not exists (select 1 from public.board_admin_tokens where hash = encode(extensions.digest(coalesce(p_token, ''), 'sha256'), 'hex') and until > now()) then raise exception '관리자 시간이 끝났습니다. 다시 들어와 주세요.'; end if;
end $$;
create or replace function public.admin_logout(p_token text) returns void
language sql security definer set search_path = '' as $$ delete from public.board_admin_tokens where hash = encode(extensions.digest(coalesce(p_token, ''), 'sha256'), 'hex') $$;
-- 숨긴 글까지 모두 보는 목록과 글 하나
create or replace function public.admin_list(p_token text, p_board text) returns jsonb
language plpgsql security definer set search_path = '' as $$
begin
  perform public.admin_check(p_token);
  return (select coalesce(jsonb_agg(to_jsonb(t) order by t.id desc), '[]') from (select id, board, title, nickname, body, created_at, views, replies, notice, answer, hidden from public.posts where board = p_board order by id desc limit 1000) t);
end $$;
create or replace function public.admin_post(p_token text, p_id bigint) returns jsonb
language plpgsql security definer set search_path = '' as $$
begin
  perform public.admin_check(p_token);
  return (select to_jsonb(p) || jsonb_build_object(
    'comments', (select coalesce(jsonb_agg(to_jsonb(c) order by c.id), '[]') from public.comments c where c.post_id = p.id),
    'photos', (select coalesce(jsonb_agg(jsonb_build_object('id', b.id, 'no', b.no, 'data', b.data) order by b.no), '[]') from public.board_photos b where b.post_id = p.id)) from public.posts p where p.id = p_id);
end $$;
-- p_kind: post, comment, doodle / p_act: delete, hide, show, notice, unnotice, answer(p_text가 비면 답변 지우기)
create or replace function public.admin_do(p_token text, p_kind text, p_id bigint, p_act text, p_text text default null) returns text
language plpgsql security definer set search_path = '' as $$
declare v_text text := nullif(btrim(coalesce(p_text, ''), E' \t\r\n'), ''); n int;
begin
  perform public.admin_check(p_token);
  if char_length(v_text) > 2000 then raise exception '답변은 2000자까지 적을 수 있습니다.'; end if;
  if p_kind = 'post' and p_act = 'delete' then delete from public.posts where id = p_id;
  elsif p_kind = 'post' and p_act in ('hide', 'show') then update public.posts set hidden = (p_act = 'hide') where id = p_id;
  elsif p_kind = 'post' and p_act in ('notice', 'unnotice') then update public.posts set notice = (p_act = 'notice') where id = p_id;
  elsif p_kind = 'post' and p_act = 'answer' then update public.posts set answer = v_text where id = p_id;
  elsif p_kind = 'comment' and p_act = 'delete' then delete from public.comments where id = p_id;
  elsif p_kind = 'comment' and p_act in ('hide', 'show') then update public.comments set hidden = (p_act = 'hide') where id = p_id;
  elsif p_kind = 'doodle' and p_act = 'delete' then delete from public.doodles where id = p_id;
  else raise exception '할 수 없는 일입니다.'; end if;
  get diagnostics n = row_count; return case when n > 0 then 'ok' else 'gone' end;
end $$;

-- 이달의 학생·이벤트 일정 등록(p_id가 비면 새로, 있으면 고치기)
create or replace function public.admin_save(p_token text, p_board text, p_title text, p_body text, p_label text default null, p_look text default null, p_photos text default '[]', p_id bigint default null) returns bigint
language plpgsql security definer set search_path = '' as $$
declare v_title text := btrim(regexp_replace(coalesce(p_title, ''), '\s+', ' ', 'g')); v_body text := btrim(coalesce(p_body, ''), E' \t\r\n'); v_label text := nullif(btrim(coalesce(p_label, '')), ''); v_look text := nullif(p_look, ''); v_id bigint := p_id;
begin
  perform public.admin_check(p_token);
  if p_board is null or p_board not in ('month', 'event') then raise exception '없는 게시판입니다.'; end if;
  if char_length(v_title) not between 1 and 60 then raise exception '제목은 1~60자로 적어 주세요.'; end if;
  if char_length(v_body) not between 1 and 1000 then raise exception '내용은 1~1000자로 적어 주세요.'; end if;
  if char_length(v_label) > 20 then raise exception '날짜는 20자까지 적을 수 있습니다.'; end if;
  if v_look !~ '^[a-z]{1,12}-[sml]$' then raise exception '없는 글씨체입니다.'; end if;
  perform pg_advisory_xact_lock(20261229);
  if p_id is null then insert into public.posts (board, title, nickname, body, label, look) values (p_board, v_title, '오케이박', v_body, v_label, v_look) returning id into v_id;
  else
    update public.posts set title = v_title, body = v_body, label = v_label, look = v_look, edited_at = now() where id = p_id and board = p_board;
    if not found then raise exception '이미 지워진 글입니다.'; end if;
  end if;
  perform public.board_photos_save(v_id, p_photos);
  return v_id;
end $$;

-- 새 함수는 기본으로 누구나 부를 수 있으므로 모두 막은 뒤 사이트가 쓰는 것만 연다
revoke all on function public.board_count(), public.board_check(text), public.board_name(text), public.board_hash(text), public.board_open(bigint, bigint, text, bigint), public.board_image(text), public.board_photos_save(bigint, text),
  public.add_post(text, text, text, text, text, text), public.edit_post(bigint, text, text, text, text), public.delete_post(bigint, text), public.view_post(bigint),
  public.add_comment(bigint, text, text, text), public.edit_comment(bigint, text, text), public.delete_comment(bigint, text), public.add_doodle(text, text, text), public.delete_doodle(bigint, text),
  public.set_board_admin(text), public.admin_check(text), public.admin_login(text), public.admin_logout(text), public.admin_list(text, text), public.admin_post(text, bigint), public.admin_do(text, text, bigint, text, text), public.admin_save(text, text, text, text, text, text, text, bigint) from public, anon, authenticated;
grant execute on function public.add_post(text, text, text, text, text, text), public.edit_post(bigint, text, text, text, text), public.delete_post(bigint, text), public.view_post(bigint),
  public.add_comment(bigint, text, text, text), public.edit_comment(bigint, text, text), public.delete_comment(bigint, text), public.add_doodle(text, text, text), public.delete_doodle(bigint, text),
  public.admin_login(text), public.admin_logout(text), public.admin_list(text, text), public.admin_post(text, bigint), public.admin_do(text, text, bigint, text, text), public.admin_save(text, text, text, text, text, text, text, bigint) to anon, authenticated;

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
