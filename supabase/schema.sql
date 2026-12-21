-- 수학교실 게시판 DB (2026-12-22 사용자 결정: 테이블 4개 + 사진은 Storage)
-- ※ 지금 사이트는 이 DB를 쓰지 않음. 같은 날 내용은 dist/content.js에 직접 적기로 바꿈. 이 SQL은 Supabase에 이미 실행돼 있고, 나중을 위한 기록.
-- 쓰는 법: Supabase 대시보드 → SQL Editor → 전체 붙여넣기 → Run. 새 프로젝트에서 한 번만 실행.
-- 원칙: 방문자는 읽기만 가능. 내용 추가·수정은 Supabase 대시보드의 Table Editor에서만.

-- 1) 수강후기
create table public.reviews (
  id bigint generated always as identity primary key,
  role text not null default '학생' check (role in ('학생', '학부모')),
  author text not null,                          -- 화면에 보일 이름. 예) 김ㅇㅇ
  body text not null,
  photo_path text,                               -- board 보관함 안 경로. 예) reviews/01.webp
  sort_order int not null default 0,             -- 작은 숫자가 먼저
  is_published boolean not null default false,   -- 동의를 받은 후기만 true로 바꾸기. false면 방문자에게 안 보임
  created_at timestamptz not null default now()
);

-- 2) 1년 커리큘럼: 한 달에 한 줄
create table public.curriculums (
  month smallint primary key check (month between 1 and 12),
  subject text not null,                         -- 과목. 같은 과목이 이어지면 막대 하나로 합쳐짐
  progress text not null,                        -- 진도
  goal text not null default '',                 -- 학습 목표
  exam text not null default ''                  -- 시험이 있는 달만. 예) 중간, 기말
);

-- 3) 강사 소개 및 교육철학: 한 명만 (한 줄)
create table public.teacher_profile (
  id smallint primary key default 1 check (id = 1),
  name text not null,
  headline text not null default '',             -- 한 줄 소개
  photo_path text,                               -- 비우면 강의실의 강사 사진을 씀
  career text not null default '',               -- 이력. 줄바꿈 가능
  philosophy text not null default ''            -- 교육 가치관
);

-- 4) 수업방식: 수업 진행, 교재, 숙제, 오답 관리
create table public.teaching_methods (
  id bigint generated always as identity primary key,
  title text not null,
  body text not null,
  sort_order int not null default 0
);

-- 자물쇠(RLS): 켜 두면 아래에서 허락한 것만 됨
alter table public.reviews enable row level security;
alter table public.curriculums enable row level security;
alter table public.teacher_profile enable row level security;
alter table public.teaching_methods enable row level security;

create policy "공개한 후기만 읽기" on public.reviews for select to anon, authenticated using (is_published);
create policy "누구나 읽기" on public.curriculums for select to anon, authenticated using (true);
create policy "누구나 읽기" on public.teacher_profile for select to anon, authenticated using (true);
create policy "누구나 읽기" on public.teaching_methods for select to anon, authenticated using (true);

-- 방문자 권한을 읽기 하나로 줄이기
revoke all on public.reviews, public.curriculums, public.teacher_profile, public.teaching_methods from anon, authenticated;
grant select on public.reviews, public.curriculums, public.teacher_profile, public.teaching_methods to anon, authenticated;

-- 사진 보관함. 주소를 알면 누구나 볼 수 있으니 동의받은 사진만 올리기. 올리는 건 대시보드에서만 가능
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('board', 'board', true, 10485760, array['image/webp', 'image/jpeg', 'image/png']);
