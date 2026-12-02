create extension if not exists pgcrypto;
create table if not exists public.exam_attempts (
 id uuid primary key default gen_random_uuid(),
 session_id text not null,
 vehicle_type text not null check(vehicle_type in ('std','mt')),
 score integer not null default 100 check(score between 0 and 100),
 passed boolean not null default false,
 duration_seconds integer not null default 0,
 mistakes jsonb not null default '[]'::jsonb,
 completed_at timestamptz not null default now()
);
create index if not exists exam_attempts_session_idx on public.exam_attempts(session_id,completed_at desc);
create table if not exists public.practice_progress (
 id uuid primary key default gen_random_uuid(),
 session_id text not null,
 vehicle_type text not null check(vehicle_type in ('std','mt')),
 lesson_number integer not null check(lesson_number between 1 and 11),
 best_score integer not null default 0 check(best_score between 0 and 100),
 attempts integer not null default 0,
 updated_at timestamptz not null default now(),
 unique(session_id,vehicle_type,lesson_number)
);
alter table public.exam_attempts enable row level security;
alter table public.practice_progress enable row level security;
drop policy if exists "public insert exam attempts" on public.exam_attempts;
create policy "public insert exam attempts" on public.exam_attempts for insert to anon with check(true);
drop policy if exists "public read exam attempts" on public.exam_attempts;
create policy "public read exam attempts" on public.exam_attempts for select to anon using(true);
drop policy if exists "public read practice progress" on public.practice_progress;
create policy "public read practice progress" on public.practice_progress for select to anon using(true);
drop policy if exists "public insert practice progress" on public.practice_progress;
create policy "public insert practice progress" on public.practice_progress for insert to anon with check(true);
drop policy if exists "public update practice progress" on public.practice_progress;
create policy "public update practice progress" on public.practice_progress for update to anon using(true) with check(true);
