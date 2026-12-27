-- Проверка тайской версии на локальной базе: после local_stubs.sql, миграций и импорта словаря и курсов
-- (scripts/langs/th/load_vocab.sql, data/th/build/courses.sql). Любая ошибка останавливает файл (ON_ERROR_STOP).
-- Узбекские test_step*.sql рассчитаны на узбекские слова — для тайской копии запускается этот файл (и общий test_exams.sql).
-- Запуск: python3 scripts/sqlrender.py th < supabase/local-tests/test_thai.sql | psql "$URL"
\set ON_ERROR_STOP 1

-- ---------------------------------------------------------------- данные
do $$
declare n int;
begin
  select count(*) into n from public.words;
  if n < 4000 then raise exception 'FAIL: words %', n; end if;
  if exists (select 1 from public.words where uz ~ '[A-Za-zА-Яа-яա-ևა-ჰ]') then raise exception 'FAIL: в тайском слове чужие буквы'; end if;
  if exists (select 1 from public.words where uz_key <> public.key_uz(uz)) then raise exception 'FAIL: uz_key ≠ key_uz(uz)'; end if;
  if exists (select 1 from public.words where uz_key ~ '\s') then raise exception 'FAIL: пробел в ключе тайского слова'; end if;
  select count(*) into n from public.course_units where coalesce(title_uz, '') = '' or coalesce(express_uz, '') = '';
  if n > 0 then raise exception 'FAIL: % тем курсов без тайского текста', n; end if;
  if exists (select 1 from public.course_units where course_id <> 'dialogs' and express_uz !~ '[ก-ฮ]') then raise exception 'FAIL: тема без тайских букв'; end if;
  if (select count(*) from public.course_units where course_id = 'dialogs') <> 30 then raise exception 'FAIL: диалогов не 30'; end if;
  if (select count(*) from public.course_units where course_id = 'grammar' and example_pattern is not null) <> 35 then raise exception 'FAIL: шаблоны грамматики'; end if;
  select count(*) into n from public.unit_tasks where kind = 'choice';
  if n < 500 then raise exception 'FAIL: вопросов викторины %', n; end if;
  if (select count(*) from public.timeline_events) < 30 then raise exception 'FAIL: хронология'; end if;
  if (select count(*) from public.reference_items where kind = 'contact') < 20 then raise exception 'FAIL: справочник контактов'; end if;
  raise notice 'ok: данные (% слов, % вопросов)', (select count(*) from public.words), n;
end $$;

-- шаблоны примеров грамматики находят примеры в словаре
do $$
declare r record; n int; bad int := 0;
begin
  for r in select source_no, example_pattern from public.course_units where course_id = 'grammar' order by source_no loop
    select count(*) into n from public.examples where uz ~ r.example_pattern;
    if n < 3 then bad := bad + 1; raise notice 'мало примеров для темы %: %', r.source_no, n; end if;
  end loop;
  if bad > 0 then raise exception 'FAIL: шаблоны без примеров: %', bad; end if;
  raise notice 'ok: шаблоны примеров грамматики';
end $$;

-- ---------------------------------------------------------------- нормализация (та же, что в build_vocab.py и normalize.js)
do $$ begin
  if public.key_uz('ฉัน ชอบ แมว') <> 'ฉันชอบแมว' then raise exception 'FAIL: key_uz пробелы %', public.key_uz('ฉัน ชอบ แมว'); end if;
  if public.key_uz('ทํา') <> public.key_uz('ทำ') then raise exception 'FAIL: key_uz ํา → ำ'; end if;
  if public.key_uz('  กรุงเทพฯ!  ') <> 'กรุงเทพฯ' then raise exception 'FAIL: key_uz знаки %', public.key_uz('  กรุงเทพฯ!  '); end if;
  if not public.uz_same('ฉัน ไป ตลาด', 'ฉันไปตลาด') then raise exception 'FAIL: uz_same пробелы'; end if;
  raise notice 'ok: нормализация';
end $$;

-- ---------------------------------------------------------------- цены, язык
do $$ begin
  if (select price_uzs from public.plans where tier = 'basic' and months = 1 and seats = 1 and not all_langs) <> 290 then raise exception 'FAIL: цена в батах'; end if;
  if (select value #>> '{}' from public.app_config where key = 'target_language') <> 'th' then raise exception 'FAIL: target_language'; end if;
  if (select value->'name'->>'en' from public.app_config where key = 'lang_exam') <> 'CU-TFL practice test' then raise exception 'FAIL: lang_exam'; end if;
  raise notice 'ok: цены и настройки';
end $$;

-- ---------------------------------------------------------------- пользователь: интерфейс th, сеанс, ответы, план дня
insert into public.profiles (id, tg_id, first_name, ui_lang) values ('a1a1a1a1-0000-0000-0000-000000000001', 990001, 'Test', 'th')
on conflict (id) do nothing;
set role authenticated;
set request.jwt.claim.sub = 'a1a1a1a1-0000-0000-0000-000000000001';

do $$
declare s jsonb; me jsonb; nxt jsonb; items jsonb; ev jsonb := '[]'; it jsonb; r jsonb;
begin
  me := public.update_settings('th', '{"onboarded": true}'::jsonb);
  if me->>'ui_lang' <> 'th' then raise exception 'FAIL: ui_lang th не сохранился: %', me->>'ui_lang'; end if;

  s := public.start_session('normal', null);
  items := s->'items';
  if jsonb_array_length(items) = 0 then raise exception 'FAIL: пустой сеанс: %', s; end if;
  if (items->0->>'uz') !~ '[ก-ฮ]' then raise exception 'FAIL: в сеансе не тайское слово: %', items->0; end if;

  for it in select * from jsonb_array_elements(items) loop
    ev := ev || jsonb_build_array(
      jsonb_build_object('seq', jsonb_array_length(ev) + 1, 'kind', 'shown', 'word_id', (it->>'id')::int),
      jsonb_build_object('seq', jsonb_array_length(ev) + 2, 'kind', 'answer', 'word_id', (it->>'id')::int,
                         'ex_type', 'uz_ru_choice', 'target', 'ru', 'answer', it->>'ru', 'attempt', 'first'));
  end loop;
  r := public.submit_answers((s->>'session_id')::uuid, ev);
  if (select count(*) from public.word_progress where user_id = auth.uid()) = 0 then raise exception 'FAIL: прогресс не записан: %', r; end if;

  nxt := public.get_next_step();
  if nxt->'next'->>'kind' = 'consolidate' and nxt->'next'->>'what' in ('conj', 'decl') then raise exception 'FAIL: план предлагает формы слов'; end if;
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

-- ответ «фишками» с пробелами засчитывается (тайский пишется слитно)
do $$ begin
  if not public.uz_same('ข้าวเหนียวมะม่วง', 'ข้าว เหนียว มะม่วง') then raise exception 'FAIL: сравнение с пробелами'; end if;
  raise notice 'ok: ответ с пробелами';
end $$;

do $$
declare m text; n int;
begin
  m := public.weekly_text('th', null, 1);
  if m !~ '[ก-ฮ]' then raise exception 'FAIL: еженедельное сообщение на тайском: %', m; end if;
  select count(*) into n from public.words where test_ok;
  if n < 2500 then raise exception 'FAIL: слов для тестов мало: %', n; end if;
  raise notice 'ok: сообщение недели, слова для тестов (%)', n;
end $$;

delete from public.profiles where id = 'a1a1a1a1-0000-0000-0000-000000000001';
select 'thai checks passed' as result;
