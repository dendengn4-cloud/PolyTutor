-- Проверка казахской версии на локальной базе: после local_stubs.sql, миграций и импорта словаря и курсов
-- (scripts/langs/kk/load_vocab.sql, data/kk/build/courses.sql). Любая ошибка останавливает файл (ON_ERROR_STOP).
-- Узбекские test_step*.sql рассчитаны на узбекские слова — для казахской копии запускается этот файл.
-- Запуск: python3 scripts/sqlrender.py kk < supabase/local-tests/test_kazakh.sql | psql "$URL"
\set ON_ERROR_STOP 1

-- ---------------------------------------------------------------- данные
do $$
declare n int;
begin
  select count(*) into n from public.words;
  if n < 4000 then raise exception 'FAIL: words %', n; end if;
  if exists (select 1 from public.words where uz ~ '[A-Za-zա-ևა-ჰ]') then raise exception 'FAIL: в казахском слове чужие буквы'; end if;
  if exists (select 1 from public.words where uz_key <> public.key_uz(uz)) then raise exception 'FAIL: uz_key ≠ key_uz(uz)'; end if;
  select count(*) into n from public.course_units where coalesce(title_uz, '') = '' or coalesce(express_uz, '') = '';
  if n > 0 then raise exception 'FAIL: % тем курсов без казахского текста', n; end if;
  if (select count(*) from public.course_units where course_id = 'dialogs') <> 30 then raise exception 'FAIL: диалогов не 30'; end if;
  if (select count(*) from public.course_units where course_id = 'grammar' and example_pattern is not null) <> 33 then raise exception 'FAIL: шаблоны грамматики'; end if;
  select count(*) into n from public.unit_tasks where kind = 'choice';
  if n <> 600 then raise exception 'FAIL: вопросов викторины %', n; end if;
  raise notice 'ok: данные (% слов)', (select count(*) from public.words);
end $$;

-- ---------------------------------------------------------------- нормализация (та же, что в build_vocab.py и normalize.js)
do $$ begin
  if public.key_uz('ҚАЗАҚСТАН, Алма-ты!') <> 'қазақстан алма ты' then raise exception 'FAIL: key_uz %', public.key_uz('ҚАЗАҚСТАН, Алма-ты!'); end if;
  if public.key_uz('Iс, hауа, ёлка') <> 'іс һауа елка' then raise exception 'FAIL: key_uz замены %', public.key_uz('Iс, hауа, ёлка'); end if;
  if public.key_uz('  қазақша  ') <> 'қазақша' then raise exception 'FAIL: key_uz пробелы'; end if;
  if regexp_replace(public.uz_strip_pron('мен барамын'), '\s+', ' ', 'g') <> 'барамын' then raise exception 'FAIL: uz_strip_pron'; end if;
  if not public.uz_same('мен барамын', 'барамын') then raise exception 'FAIL: uz_same мен'; end if;
  if not public.is_cognate(public.key_uz('такси'), array['такси']) then raise exception 'FAIL: is_cognate'; end if;
  raise notice 'ok: нормализация';
end $$;

-- ---------------------------------------------------------------- цены, язык, часовой пояс
do $$ begin
  if (select price_uzs from public.plans where tier = 'basic' and months = 1 and seats = 1 and not all_langs) <> 3900 then raise exception 'FAIL: цена в тенге'; end if;
  if (select value #>> '{}' from public.app_config where key = 'target_language') <> 'kk' then raise exception 'FAIL: target_language'; end if;
  raise notice 'ok: цены и настройки';
end $$;

-- ---------------------------------------------------------------- пользователь: интерфейс kk, сеанс, ответы, план дня
insert into public.profiles (id, tg_id, first_name, ui_lang) values ('a1a1a1a1-0000-0000-0000-000000000001', 990001, 'Test', 'kk')
on conflict (id) do nothing;
set role authenticated;
set request.jwt.claim.sub = 'a1a1a1a1-0000-0000-0000-000000000001';

do $$
declare s jsonb; me jsonb; nxt jsonb; items jsonb; ev jsonb := '[]'; it jsonb; r jsonb;
begin
  me := public.update_settings('kk', '{"onboarded": true}'::jsonb);
  if me->>'ui_lang' <> 'kk' then raise exception 'FAIL: ui_lang kk не сохранился: %', me->>'ui_lang'; end if;

  s := public.start_session('normal', null);
  items := s->'items';
  if jsonb_array_length(items) = 0 then raise exception 'FAIL: пустой сеанс: %', s; end if;
  if (items->0->>'uz') !~ '[а-яәғқңөұүһі]' then raise exception 'FAIL: в сеансе не казахское слово: %', items->0; end if;

  for it in select * from jsonb_array_elements(items) loop
    ev := ev || jsonb_build_array(
      jsonb_build_object('seq', jsonb_array_length(ev) + 1, 'kind', 'shown', 'word_id', (it->>'id')::int),
      jsonb_build_object('seq', jsonb_array_length(ev) + 2, 'kind', 'answer', 'word_id', (it->>'id')::int,
                         'ex_type', 'uz_ru_choice', 'target', 'ru', 'answer', it->>'ru', 'attempt', 'first'));
  end loop;
  r := public.submit_answers((s->>'session_id')::uuid, ev);
  if (select count(*) from public.word_progress where user_id = auth.uid()) = 0 then raise exception 'FAIL: прогресс не записан: %', r; end if;

  nxt := public.get_next_step();
  if nxt->'next'->>'kind' = 'consolidate' and nxt->'next'->>'what' = 'conj' then raise exception 'FAIL: план предлагает спряжение'; end if;
  raise notice 'ok: сеанс (% слов), ответы, план: %', jsonb_array_length(items), nxt->'next'->>'kind';
end $$;

do $$
declare t jsonb;
begin
  t := public.start_level_test('A1');
  if t ? 'error' then raise exception 'FAIL: start_level_test: %', t; end if;
  if jsonb_array_length(t->'questions') < 20 then raise exception 'FAIL: мало вопросов теста: %', jsonb_array_length(t->'questions'); end if;
  raise notice 'ok: тест A1 (% вопросов)', jsonb_array_length(t->'questions');
end $$;

reset role;

do $$
declare m text; n int;
begin
  m := public.weekly_text('kk', null, 1);
  if m !~ 'апта' then raise exception 'FAIL: еженедельное сообщение на казахском: %', m; end if;
  select count(*) into n from public.words where test_ok;
  if n < 2500 then raise exception 'FAIL: слов для тестов мало: %', n; end if;
  if exists (select 1 from public.words w join public.topics t on t.id = w.topic_id where w.test_ok and t.name_ru = 'Казахские имена') then
    raise exception 'FAIL: имена попали в тесты'; end if;
  raise notice 'ok: сообщение недели, слова для тестов (%)', n;
end $$;

-- формы слов: 8 времён × 6 лиц, 7 падежей в ед. и мн. числе, 5 форм принадлежности
set role authenticated;
set request.jwt.claim.sub = 'a1a1a1a1-0000-0000-0000-000000000001';
do $$ declare v jsonb; n jsonb; m jsonb; vs int; vb int; vh int; begin
  v := public.get_verbs(); n := public.get_nouns();
  if jsonb_array_length(v->'verbs') < 300 then raise exception 'FAIL: мало глаголов с формами: %', jsonb_array_length(v->'verbs'); end if;
  if jsonb_array_length(n->'nouns') < 1500 then raise exception 'FAIL: мало существительных с формами: %', jsonb_array_length(n->'nouns'); end if;
  select (x->>'i')::int into vs from jsonb_array_elements(v->'verbs') x where x->>'u' = 'жазу';
  select (x->>'i')::int into vb from jsonb_array_elements(n->'nouns') x where x->>'u' = 'үй';
  select (x->>'i')::int into vh from jsonb_array_elements(n->'nouns') x where x->>'u' = 'дос';
  m := public.get_morph(jsonb_build_array(vs, vb, vh));
  if (select count(*) from jsonb_each(m)) <> 3 then raise exception 'FAIL: get_morph: %', m; end if;
  if m->vs::text->'v'->'past'->>3 <> 'жазды' or m->vs::text->'v'->'fut'->>0 <> 'жазбақпын'
     or m->vs::text->'v'->'pres'->>0 <> 'жазып жатырмын' or m->vs::text->'v'->'neg'->>0 <> 'жазбаймын' then
    raise exception 'FAIL: жазу %', m->vs::text->'v'; end if;
  if m->vb::text->'n'->'sg'->>1 <> 'үйдің' or m->vb::text->'n'->'pl'->>0 <> 'үйлер' or m->vb::text->'n'->'poss'->>0 <> 'үйім' then
    raise exception 'FAIL: үй %', m->vb::text->'n'; end if;
  if m->vh::text->'n'->'sg'->>2 <> 'досқа' or m->vh::text->'n'->'sg'->>6 <> 'доспен' or m->vh::text->'n'->'pl'->>0 <> 'достар' then
    raise exception 'FAIL: дос %', m->vh::text->'n'; end if;
  if (v->'state'->>'conj_cap')::int < 1 then raise exception 'FAIL: conj_cap'; end if;
  if public.answer_morph(vs, 'form', 4, 5)->>'ok' <> 'true' then raise exception 'FAIL: answer_morph'; end if;
  raise notice 'ok: формы слов (% гл., % сущ.)', jsonb_array_length(v->'verbs'), jsonb_array_length(n->'nouns');
end $$;
reset role;

delete from public.profiles where id = 'a1a1a1a1-0000-0000-0000-000000000001';

-- пробный экзамен на гражданство: без подписки — закрыт, с подпиской — 40 вопросов (обществознание и история)
insert into public.profiles (id, tg_id, first_name, ui_lang) values ('a1a1a1a1-0000-0000-0000-0000000000e1', 990201, 'Exam', 'ru') on conflict do nothing;
update public.unit_tasks set status = 'approved' where kind = 'choice' and unit_id in (select id from public.course_units where course_id in ('civics', 'history'));
set role authenticated;
set request.jwt.claim.sub = 'a1a1a1a1-0000-0000-0000-0000000000e1';
do $$ begin
  if public.civics_exam()->>'error' <> 'locked_tier' then raise exception 'FAIL: экзамен без подписки'; end if;
end $$;
reset role;
insert into public.subscriptions (user_id, tier, starts_at, ends_at, source) values ('a1a1a1a1-0000-0000-0000-0000000000e1', 'advanced', now() - interval '1 day', now() + interval '1 day', 'manual');
set role authenticated;
do $$ declare e jsonb; q jsonb; begin
  e := public.civics_exam();
  if jsonb_array_length(e->'questions') <> 40 then raise exception 'FAIL: вопросов %', jsonb_array_length(e->'questions'); end if;
  q := e->'questions'->0;
  if (q->>'c')::int not between 0 and 3 or jsonb_array_length(q->'o_ru') <> 4 then raise exception 'FAIL: вопрос %', q; end if;
  raise notice 'ok: пробный экзамен (40 вопросов)';
end $$;
reset role;
delete from public.profiles where id = 'a1a1a1a1-0000-0000-0000-0000000000e1';
select 'kazakh checks passed' as result;
