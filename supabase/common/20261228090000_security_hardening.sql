-- Безопасность (для всех языков):
-- 1) служебные функции (триггеры, хэш ПИН-кода детского режима) нельзя вызвать из приложения напрямую;
-- 2) выдача учебного содержимого ограничена по частоте на пользователя (защита от выкачивания курса скриптом).
--    Пределы с большим запасом: обычный ученик до них не доходит. Пределы меняются в app_config без миграций.

-- 1. Триггерные функции и kids_hash — только для самой базы
do $$
declare r record;
begin
  for r in
    select p.oid::regprocedure as f
      from pg_proc p join pg_namespace n on n.oid = p.pronamespace
     where n.nspname = 'public'
       and (p.prorettype = 'trigger'::regtype or p.proname = 'kids_hash')
  loop
    execute format('revoke execute on function %s from public, anon, authenticated', r.f);
  end loop;
end $$;

-- 2. Ограничение частоты: в начало функции добавляется вызов rate_hit, функция становится volatile
--    (запись счётчика невозможна в stable-функции: Data API вызывает их «только для чтения»).
--    Повторный запуск ничего не меняет.
insert into public.app_config (key, value) values
  ('rate_content_per_hour', '400'::jsonb),
  ('rate_session_per_hour', '240'::jsonb)
on conflict (key) do nothing;

do $$
declare
  r record;
  v_def text;
  v_new text;
  v_key text;
  v_cfg text;
begin
  for r in
    select p.oid, p.proname
      from pg_proc p join pg_language l on l.oid = p.prolang join pg_namespace n on n.oid = p.pronamespace
     where n.nspname = 'public' and l.lanname = 'plpgsql'
       and p.proname in ('get_unit', 'unit_examples', 'get_course', 'marathon_batch',
                         'start_session', 'start_practice', 'start_sentences')
  loop
    v_def := pg_get_functiondef(r.oid);
    v_key := 'c_' || r.proname;
    v_cfg := case when r.proname in ('get_unit', 'unit_examples', 'get_course')
                  then 'rate_content_per_hour' else 'rate_session_per_hour' end;
    v_new := v_def;
    if position(format('rate_hit(%L', v_key) in v_def) = 0 then
      -- перед первой строкой тела после «begin»
      v_new := regexp_replace(v_def, '(\n\s*begin\s*\n)',
                 format(E'\\1  perform public.rate_hit(%L, public.cfg_int(%L, 300));\n', v_key, v_cfg));
      if v_new = v_def then
        raise notice 'rate_hit не добавлен в %', r.proname;
        continue;
      end if;
    end if;
    v_new := regexp_replace(v_new, '\m(STABLE|IMMUTABLE)\M', 'VOLATILE');
    if v_new <> v_def then execute v_new; end if;
  end loop;
end $$;
