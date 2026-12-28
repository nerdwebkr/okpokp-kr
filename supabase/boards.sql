-- 자유게시판·질문게시판과 별 피하기 랭킹 (2026-12-29 사용자 할 일 목록 초안)
-- 쓰는 법: Supabase 대시보드 → SQL Editor → 전체 붙여넣기 → Run. 여러 번 실행해도 괜찮다. 실행하면 사이트의 게시판과 전체 랭킹이 바로 켜진다.
-- 관리: Table Editor의 posts에서 answer 칸에 답변을 적으면 "오케이박 답변"으로 보이고, hidden을 true로 바꾸면 사이트에서 사라진다.
-- 원칙: 방문자는 숨기지 않은 글을 읽을 수만 있고, 글과 점수는 아래 함수로만 넣는다. 고치거나 지우는 것은 대시보드에서만.

-- 1) 게시판
create table if not exists public.posts (
  id bigint generated always as identity primary key,
  board text not null check (board in ('free', 'question')),                  -- free = 자유게시판(치이카와), question = 질문게시판(원숭이)
  nickname text not null check (char_length(nickname) between 1 and 10),
  body text not null check (char_length(body) between 1 and 500),
  answer text,                                                                -- 강사 답변
  hidden boolean not null default false,
  created_at timestamptz not null default now()
);
create index if not exists posts_list on public.posts (board, id desc) where not hidden;
create index if not exists posts_time on public.posts (created_at);
alter table public.posts enable row level security;
drop policy if exists "숨기지 않은 글 읽기" on public.posts;
create policy "숨기지 않은 글 읽기" on public.posts for select to anon, authenticated using (not hidden);
revoke all on public.posts from anon, authenticated;
grant select on public.posts to anon, authenticated;

-- 글 올리기. 학생이 많이 보는 곳이라 전화번호·이메일·링크가 든 글은 받지 않고, 도배를 막으려고 전체 글 수를 1분 6개, 하루 200개로 제한한다
create or replace function public.add_post(p_board text, p_nickname text, p_body text)
returns bigint
language plpgsql security definer set search_path = '' as $$
declare v_name text := btrim(regexp_replace(coalesce(p_nickname, ''), '\s+', ' ', 'g')); v_body text := btrim(coalesce(p_body, ''), E' \t\r\n'); v_all text; v_id bigint;
begin
  if p_board is null or p_board not in ('free', 'question') then raise exception '없는 게시판입니다.'; end if;
  if char_length(v_name) not between 1 and 10 then raise exception '닉네임은 1~10자로 적어 주세요.'; end if;
  if char_length(v_body) not between 1 and 500 then raise exception '내용은 500자까지 적을 수 있습니다.'; end if;
  v_all := v_name || ' ' || v_body;
  if v_all ~ '01[016789][^0-9]{0,3}[0-9]{3,4}[^0-9]{0,3}[0-9]{4}' or v_all ~ '[A-Za-z0-9._%+-]+@[A-Za-z0-9-]+\.[A-Za-z]' then raise exception '전화번호나 이메일은 적을 수 없습니다.'; end if;
  if v_all ~* '(https?://|www\.)' then raise exception '링크는 적을 수 없습니다.'; end if;
  perform pg_advisory_xact_lock(20261229);                                    -- 동시에 올려도 개수를 정확히 세도록 한 번에 하나씩
  if (select count(*) from public.posts where created_at > now() - interval '1 minute') >= 6
     or (select count(*) from public.posts where created_at > now() - interval '1 day') >= 200 then raise exception '지금은 글이 너무 많이 올라오고 있습니다. 잠시 뒤 다시 올려 주세요.'; end if;
  insert into public.posts (board, nickname, body) values (p_board, v_name, v_body) returning id into v_id;
  return v_id;
end $$;
revoke all on function public.add_post(text, text, text) from public, anon, authenticated;
grant execute on function public.add_post(text, text, text) to anon, authenticated;

-- 2) 별 피하기(앤트맨) 랭킹: 스폰지밥 게임(game_scores.sql)과 같은 방식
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
