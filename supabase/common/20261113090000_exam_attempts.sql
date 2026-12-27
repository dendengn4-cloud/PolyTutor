-- Попытки пробных экзаменов (на гражданство — civics_exam, по языку — language_exam): ученик видит свои прошлые
-- результаты и лучший результат на экране экзамена. Хранятся последние 50 попыток каждого вида на ученика.
create table if not exists public.exam_attempts (
  id bigint generated always as identity primary key,
  user_id uuid not null references public.profiles (id) on delete cascade,
  kind text not null check (kind in ('civics', 'lang')),
  part text not null default '',
  ok int not null check (ok >= 0),
  total int not null check (total > 0 and ok <= total),
  passed boolean not null default false,
  grade text,
  created_at timestamptz not null default now()
);
create index if not exists exam_attempts_user_idx on public.exam_attempts (user_id, kind, created_at desc);
alter table public.exam_attempts enable row level security;
revoke all on public.exam_attempts from anon, authenticated;

-- сохранить попытку; возвращает обновлённую сводку
create or replace function public.exam_attempt_save(p_kind text, p_part text, p_ok int, p_total int, p_passed boolean, p_grade text default null)
returns jsonb language plpgsql volatile security definer set search_path = '' as $$
declare v_uid uuid := auth.uid();
begin
  if v_uid is null then return jsonb_build_object('error', 'not_authenticated'); end if;
  if p_kind not in ('civics', 'lang') or p_total is null or p_total <= 0 or p_total > 200 or p_ok is null or p_ok < 0 or p_ok > p_total then
    return jsonb_build_object('error', 'bad_args');
  end if;
  perform public.rate_hit('exam_attempt_save', 60);
  insert into public.exam_attempts (user_id, kind, part, ok, total, passed, grade)
  values (v_uid, p_kind, left(coalesce(p_part, ''), 20), p_ok, p_total, coalesce(p_passed, false), left(p_grade, 20));
  delete from public.exam_attempts a where a.user_id = v_uid and a.kind = p_kind and a.id not in (
    select b.id from public.exam_attempts b where b.user_id = v_uid and b.kind = p_kind order by b.created_at desc, b.id desc limit 50);
  return public.exam_attempts_list(p_kind);
end $$;

-- сводка по виду экзамена: по каждой части — число попыток, лучший процент и уровень, 5 последних попыток
create or replace function public.exam_attempts_list(p_kind text)
returns jsonb language sql stable security definer set search_path = '' as $$
  select coalesce(jsonb_object_agg(x.part, jsonb_build_object(
           'count', x.cnt, 'best', x.best, 'best_grade', x.best_grade, 'passed', x.any_passed, 'last', x.last)), '{}'::jsonb)
    from (
      select a.part, count(*) as cnt,
             max(round(a.ok * 100.0 / a.total)) as best,
             (array_agg(a.grade order by a.ok * 1.0 / a.total desc, a.created_at desc) filter (where a.grade is not null))[1] as best_grade,
             bool_or(a.passed) as any_passed,
             (select jsonb_agg(jsonb_build_object('ok', b.ok, 'total', b.total, 'passed', b.passed, 'grade', b.grade, 'at', b.created_at)
                               order by b.created_at desc)
                from (select * from public.exam_attempts c where c.user_id = auth.uid() and c.kind = p_kind and c.part = a.part
                       order by c.created_at desc limit 5) b) as last
        from public.exam_attempts a
       where a.user_id = auth.uid() and a.kind = p_kind
       group by a.part) x
$$;
revoke execute on function public.exam_attempt_save(text, text, int, int, boolean, text) from public, anon;
revoke execute on function public.exam_attempts_list(text) from public, anon;
grant execute on function public.exam_attempt_save(text, text, int, int, boolean, text) to authenticated;
grant execute on function public.exam_attempts_list(text) to authenticated;
