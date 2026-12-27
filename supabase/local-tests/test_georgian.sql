-- Проверка грузинской версии на локальной базе: после local_stubs.sql, миграций и импорта словаря и курсов
-- (scripts/load_vocab.sql, scripts/load_courses.sql). Любая ошибка останавливает файл (ON_ERROR_STOP).
-- Узбекские test_step*.sql рассчитаны на узбекские слова — для грузинской копии запускается этот файл.
-- Запуск: python3 scripts/sqlrender.py ka < supabase/local-tests/test_georgian.sql | psql "$URL"
\set ON_ERROR_STOP 1

-- ---------------------------------------------------------------- данные
do $$
declare n int;
begin
  select count(*) into n from public.words;
  if n < 4000 then raise exception 'FAIL: words %', n; end if;
  if exists (select 1 from public.words where uz ~ '[А-Яа-яЁёA-Za-zա-և]') then raise exception 'FAIL: в грузинском слове чужие буквы'; end if;
  if exists (select 1 from public.words where uz_key <> public.key_uz(uz)) then raise exception 'FAIL: uz_key ≠ key_uz(uz)'; end if;
  select count(*) into n from public.course_units where coalesce(title_uz, '') = '' or coalesce(express_uz, '') = '';
  if n > 0 then raise exception 'FAIL: % тем курсов без грузинского текста', n; end if;
  if (select count(*) from public.course_units where course_id = 'dialogs') <> 30 then raise exception 'FAIL: диалогов не 30'; end if;
  raise notice 'ok: данные (% слов)', (select count(*) from public.words);
end $$;

-- ---------------------------------------------------------------- нормализация (та же, что в build_vocab.py и normalize.js)
do $$ begin
  if public.key_uz('ᲡᲐᲥᲐᲠᲗᲕᲔᲚᲝ, თბილ-ისი!') <> 'საქართველო თბილ ისი' then raise exception 'FAIL: key_uz %', public.key_uz('ᲡᲐᲥᲐᲠᲗᲕᲔᲚᲝ, თბილ-ისი!'); end if;
  if public.key_uz('  ქართული  ') <> 'ქართული' then raise exception 'FAIL: key_uz пробелы %', public.key_uz('  ქართული  '); end if;
  if regexp_replace(public.uz_strip_pron('მე მივდივარ'), '\s+', ' ', 'g') <> 'მივდივარ' then raise exception 'FAIL: uz_strip_pron'; end if;
  if not public.uz_same('მე მივდივარ', 'მივდივარ') then raise exception 'FAIL: uz_same მე'; end if;
  if not public.is_cognate(public.key_uz('ტაქსი'), array['такси']) then raise exception 'FAIL: is_cognate'; end if;
  raise notice 'ok: нормализация';
end $$;

-- ---------------------------------------------------------------- цены, язык, часовой пояс
do $$ begin
  if (select price_uzs from public.plans where tier = 'basic' and months = 1 and seats = 1 and not all_langs) <> 23 then raise exception 'FAIL: цена в лари'; end if;
  if (select value #>> '{}' from public.app_config where key = 'target_language') <> 'ka' then raise exception 'FAIL: target_language'; end if;
  raise notice 'ok: цены и настройки';
end $$;

-- ---------------------------------------------------------------- пользователь: интерфейс ka, сеанс, ответы, план дня
insert into public.profiles (id, tg_id, first_name, ui_lang) values ('a1a1a1a1-0000-0000-0000-000000000001', 990001, 'Test', 'ka')
on conflict (id) do nothing;
set role authenticated;
set request.jwt.claim.sub = 'a1a1a1a1-0000-0000-0000-000000000001';

do $$
declare s jsonb; me jsonb; nxt jsonb; items jsonb; ev jsonb := '[]'; it jsonb; r jsonb;
begin
  me := public.update_settings('ka', '{"onboarded": true}'::jsonb);
  if me->>'ui_lang' <> 'ka' then raise exception 'FAIL: ui_lang ka не сохранился: %', me->>'ui_lang'; end if;

  s := public.start_session('normal', null);
  items := s->'items';
  if jsonb_array_length(items) = 0 then raise exception 'FAIL: пустой сеанс: %', s; end if;
  if (items->0->>'uz') !~ '[ა-ჰ]' then raise exception 'FAIL: в сеансе не грузинское слово: %', items->0; end if;

  -- показ и верный ответ на каждую карточку сеанса (формат событий — как у приложения)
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

-- тест уровня A1 собирается из грузинских слов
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
  m := public.weekly_text('ka', null, 1);
  if m !~ 'კვირ' then raise exception 'FAIL: еженедельное сообщение на грузинском: %', m; end if;
  select count(*) into n from public.words where test_ok;
  if n < 2500 then raise exception 'FAIL: слов для тестов мало: %', n; end if;
  if exists (select 1 from public.words w join public.topics t on t.id = w.topic_id where w.test_ok and t.name_ru = 'Грузинские имена') then
    raise exception 'FAIL: имена попали в тесты'; end if;
  raise notice 'ok: сообщение недели, слова для тестов (%)', n;
end $$;

-- формы слов: глаголы и существительные с формами, потолок по темам
set role authenticated;
set request.jwt.claim.sub = 'a1a1a1a1-0000-0000-0000-000000000001';
do $$ declare v jsonb; n jsonb; m jsonb; vs int; vb int; vh int; begin
  v := public.get_verbs(); n := public.get_nouns();
  if jsonb_array_length(v->'verbs') < 100 then raise exception 'FAIL: мало глаголов с формами: %', jsonb_array_length(v->'verbs'); end if;
  if jsonb_array_length(n->'nouns') < 1200 then raise exception 'FAIL: мало существительных с формами: %', jsonb_array_length(n->'nouns'); end if;
  select (x->>'i')::int into vs from jsonb_array_elements(v->'verbs') x where x->>'u' = 'წერა';
  select (x->>'i')::int into vb from jsonb_array_elements(n->'nouns') x where x->>'u' = 'სახლი';
  select (x->>'i')::int into vh from jsonb_array_elements(n->'nouns') x where x->>'u' = 'მეგობარი';
  m := public.get_morph(jsonb_build_array(vs, vb, vh));
  if (select count(*) from jsonb_each(m)) <> 3 then raise exception 'FAIL: get_morph: %', m; end if;
  if m->vs::text->'v'->'aor'->>2 <> 'დაწერა' or m->vs::text->'v'->'perf'->>0 <> 'დამიწერია' then raise exception 'FAIL: წერა %', m->vs::text->'v'; end if;
  if m->vb::text->'n'->'sg'->>3 <> 'სახლის' or m->vb::text->'n'->'post'->>0 <> 'სახლში' then raise exception 'FAIL: სახლი %', m->vb::text->'n'; end if;
  if m->vh::text->'n'->'sg'->>3 <> 'მეგობრის' or m->vh::text->'n'->'pl'->>0 <> 'მეგობრები' then raise exception 'FAIL: მეგობარი %', m->vh::text->'n'; end if;
  if (v->'state'->>'conj_cap')::int < 1 then raise exception 'FAIL: conj_cap'; end if;
  if public.answer_morph(vs, 'form', 4, 5)->>'ok' <> 'true' then raise exception 'FAIL: answer_morph'; end if;
  raise notice 'ok: формы слов (% гл., % сущ.)', jsonb_array_length(v->'verbs'), jsonb_array_length(n->'nouns');
end $$;
reset role;

delete from public.profiles where id = 'a1a1a1a1-0000-0000-0000-000000000001';
select 'georgian checks passed' as result;
