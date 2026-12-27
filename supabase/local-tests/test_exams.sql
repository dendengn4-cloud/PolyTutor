-- Пробные экзамены (любой язык): по языку (language_exam), на гражданство (civics_exam, если есть) и попытки
-- (exam_attempt_save / exam_attempts_list). Запуск после миграций, словаря и курсов:
--   python3 scripts/sqlrender.py <код> < supabase/local-tests/test_exams.sql | psql "$URL"
\set ON_ERROR_STOP 1
insert into public.profiles (id, tg_id, first_name, ui_lang) values ('e1e1e1e1-0000-0000-0000-0000000000e1', 997001, 'Exam', 'ru') on conflict do nothing;
update public.unit_tasks set status = 'approved' where kind = 'choice';
set request.jwt.claim.sub = 'e1e1e1e1-0000-0000-0000-0000000000e1';
do $$
declare i jsonb; p jsonb; e jsonb; q jsonb; s jsonb; n int := 0;
begin
  i := public.language_exam();
  if i->>'error' = 'no_exam' then raise notice 'ok: пробного экзамена по языку нет';
  else
    if public.language_exam(i->'parts'->0->>'code')->>'error' <> 'locked_tier' then raise exception 'FAIL: экзамен по языку без подписки'; end if;
    insert into public.subscriptions (user_id, tier, starts_at, ends_at, source)
    values ('e1e1e1e1-0000-0000-0000-0000000000e1', 'advanced', now() - interval '1 day', now() + interval '1 day', 'manual');
    for p in select * from jsonb_array_elements(i->'parts') loop
      e := public.language_exam(p->>'code');
      if jsonb_array_length(e->'questions') <> (p->>'n')::int then raise exception 'FAIL: часть % — вопросов %', p->>'code', jsonb_array_length(e->'questions'); end if;
      for q in select * from jsonb_array_elements(e->'questions') loop
        if jsonb_array_length(q->'o_ru') <> 4 or jsonb_array_length(q->'o_en') <> 4 or (q->>'c')::int not between 0 and 3 then raise exception 'FAIL: вопрос %', q; end if;
        if (select count(distinct x) from jsonb_array_elements_text(q->'o_ru') x) <> 4 then raise exception 'FAIL: одинаковые варианты %', q; end if;
        if (q->>'sec')::int = 2 and (q->>'full') <> replace(q->>'text', '＿＿＿', q->'o_ru'->>((q->>'c')::int)) then raise exception 'FAIL: пропуск %', q; end if;
      end loop;
      n := n + 1;
    end loop;
    raise notice 'ok: пробный экзамен по языку — частей %', n;
  end if;
  if to_regprocedure('public.civics_exam()') is not null then
    if not exists (select 1 from public.subscriptions where user_id = 'e1e1e1e1-0000-0000-0000-0000000000e1') then
      insert into public.subscriptions (user_id, tier, starts_at, ends_at, source)
      values ('e1e1e1e1-0000-0000-0000-0000000000e1', 'advanced', now() - interval '1 day', now() + interval '1 day', 'manual');
    end if;
    e := public.civics_exam();
    if jsonb_array_length(e->'questions') = 0 or (e->>'pass')::numeric not between 0.5 and 0.9 then raise exception 'FAIL: экзамен на гражданство %', e - 'questions'; end if;
    raise notice 'ok: экзамен на гражданство — % вопросов, порог %', jsonb_array_length(e->'questions'), e->>'pass';
  end if;
  -- попытки
  if public.exam_attempt_save('lang', 'X', 5, 4, true)->>'error' <> 'bad_args' then raise exception 'FAIL: проверка попытки'; end if;
  perform public.exam_attempt_save('lang', 'X', 10, 40, false, null);
  s := public.exam_attempt_save('lang', 'X', 30, 40, true, 'B1');
  if (s->'X'->>'count')::int <> 2 or (s->'X'->>'best')::int <> 75 or s->'X'->>'best_grade' <> 'B1' or jsonb_array_length(s->'X'->'last') <> 2 then raise exception 'FAIL: сводка попыток %', s; end if;
  for n in 1..55 loop perform public.exam_attempt_save('civics', '', 1, 2, false); end loop;
  if (public.exam_attempts_list('civics')->''->>'count')::int <> 50 then raise exception 'FAIL: храним не больше 50 попыток'; end if;
  raise notice 'ok: попытки экзаменов';
end $$;
reset role;
delete from public.profiles where id = 'e1e1e1e1-0000-0000-0000-0000000000e1';
select 'exam checks passed' as result;
