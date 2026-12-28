-- 바닷속 수학 달리기(스폰지밥 게임) 랭킹 (2026-12-28 사용자 "점수 토대로 랭킹도 저장 ... 닉네임만 치면 등록", "supabase 랭킹 붙여주고")
-- 쓰는 법: Supabase 대시보드 → SQL Editor → 전체 붙여넣기 → Run. 여러 번 실행해도 괜찮다.
-- 원칙: 방문자는 랭킹을 읽을 수만 있고, 점수는 submit_score 함수로만 넣는다. 이상한 닉네임은 Table Editor에서 지우면 된다.
create table if not exists public.game_scores (
  nickname text primary key check (char_length(nickname) between 1 and 10),   -- 같은 닉네임은 최고 기록 하나만
  score int not null,                                                        -- 게임 점수
  updated_at timestamptz not null default now()
);
alter table public.game_scores drop constraint if exists game_scores_score_check;   -- 예전 문어 게임용(20000 이하) 제한이 있으면 바꿈
alter table public.game_scores add constraint game_scores_score_check check (score between 1 and 1000000);
create index if not exists game_scores_rank on public.game_scores (score desc, updated_at);

alter table public.game_scores enable row level security;
drop policy if exists "누구나 랭킹 읽기" on public.game_scores;
create policy "누구나 랭킹 읽기" on public.game_scores for select to anon, authenticated using (true);
revoke all on public.game_scores from anon, authenticated;
grant select on public.game_scores to anon, authenticated;

-- 점수 넣기: 더 높은 기록일 때만 바뀌고, 지금 몇 위인지 돌려준다
create or replace function public.submit_score(p_nickname text, p_score int)
returns table (best int, place bigint)
language plpgsql security definer set search_path = '' as $$
declare v_name text := btrim(regexp_replace(coalesce(p_nickname, ''), '\s+', ' ', 'g')); v_best int; v_at timestamptz;
begin
  if char_length(v_name) not between 1 and 10 then raise exception '닉네임은 1~10자'; end if;
  if p_score is null or p_score not between 1 and 1000000 then raise exception '점수 범위 밖'; end if;
  insert into public.game_scores as g (nickname, score) values (v_name, p_score)
    on conflict (nickname) do update set score = excluded.score, updated_at = now() where g.score < excluded.score;
  select g.score, g.updated_at into v_best, v_at from public.game_scores g where g.nickname = v_name;
  return query select v_best, count(*) + 1 from public.game_scores g where g.score > v_best or (g.score = v_best and g.updated_at < v_at);
end $$;
revoke all on function public.submit_score(text, int) from public, anon, authenticated;
grant execute on function public.submit_score(text, int) to anon, authenticated;
