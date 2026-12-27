-- Пробный экзамен по языку (TOPIK, КАЗТЕСТ и т. п.): общий для всех языков механизм.
-- Описание экзамена — app_config 'lang_exam' (задаёт миграция языка в supabase/lang/<код>/); без него экзамена нет.
--   {"name": {ru, uz, en}, "note": {ru, uz, en}, "min_tier": "advanced",
--    "prompts": {"vocab": {ru, uz, en}, "fill": {ru, uz, en}},
--    "skip_units": [номера тем грамматики, которые не входят в экзамен],
--    "parts": [{"code": "I", "title": {ru, uz, en}, "cefr": ["A1", "A2"], "vocab": 15, "fill": 15, "grammar": 10,
--               "grades": [{"min": 0.4, "label": "1급"}, …]}]}
-- language_exam()        — описание (название, пояснение, части с порогами уровней);
-- language_exam('I')     — вопросы части: словарь (значение слова), пропуск в предложении из словаря, вопросы тем грамматики.
-- Тренажёр: результат не сохраняется; верный вариант — c (после перемешивания).

create or replace function public.language_exam(p_part text default null)
returns jsonb language plpgsql volatile security definer set search_path = '' as $$
declare
  v_uid uuid := auth.uid();
  v_cfg jsonb := (select value from public.app_config where key = 'lang_exam');
  v_part jsonb; v_lv text[]; v_skip int[]; v_out jsonb;
begin
  if v_uid is null then return jsonb_build_object('error', 'not_authenticated'); end if;
  if v_cfg is null then return jsonb_build_object('error', 'no_exam'); end if;
  if p_part is null then
    return jsonb_build_object('name', v_cfg->'name', 'note', v_cfg->'note',
      'parts', (select jsonb_agg(jsonb_build_object('code', p->>'code', 'title', p->'title', 'grades', p->'grades',
                  'n', coalesce((p->>'vocab')::int, 0) + coalesce((p->>'fill')::int, 0) + coalesce((p->>'grammar')::int, 0)))
                from jsonb_array_elements(v_cfg->'parts') p));
  end if;
  perform public.rate_hit('language_exam', 30);
  if public.tier_rank(public.current_tier()) < public.tier_rank(coalesce(v_cfg->>'min_tier', 'advanced')) then
    return jsonb_build_object('error', 'locked_tier', 'need', coalesce(v_cfg->>'min_tier', 'advanced'));
  end if;
  select p into v_part from jsonb_array_elements(v_cfg->'parts') p where p->>'code' = p_part;
  if v_part is null then return jsonb_build_object('error', 'bad_part'); end if;
  v_lv := array(select jsonb_array_elements_text(v_part->'cefr'));
  v_skip := array(select (jsonb_array_elements_text(coalesce(v_cfg->'skip_units', '[]'::jsonb)))::int);

  with
  -- 1. словарь: что значит слово (варианты — значения других слов тех же уровней)
  vw as (
    select w.id, w.uz, w.ru, coalesce(nullif(w.en, ''), w.ru) as en, w.word_class
      from public.words w
     where w.canonical_id is null and w.is_active and w.test_ok and w.cefr = any(v_lv) and w.word_class <> 'phrase'
     order by random() limit coalesce((v_part->>'vocab')::int, 0)),
  q1 as (
    select 1 as sec, vw.uz as text, null::text as full_text, null::text as tr_ru, null::text as h_ru, null::text as h_en,
           v_cfg->'prompts'->'vocab'->>'ru' as p_ru, v_cfg->'prompts'->'vocab'->>'uz' as p_uz, v_cfg->'prompts'->'vocab'->>'en' as p_en,
           jsonb_build_array(vw.ru) || d.ru as o_ru, jsonb_build_array(vw.en) || d.en as o_en, jsonb_build_array(vw.en) || d.en as o_uz
      from vw cross join lateral (
        select jsonb_agg(x.ru) as ru, jsonb_agg(x.en) as en from (
          select w2.ru, coalesce(nullif(w2.en, ''), w2.ru) as en
            from public.words w2
           where w2.canonical_id is null and w2.is_active and w2.test_ok and w2.cefr = any(v_lv)
             and w2.word_class = vw.word_class and w2.id <> vw.id and w2.ru <> vw.ru and w2.uz <> vw.uz
           order by random() limit 3) x) d),
  -- 2. пропуск в предложении из словаря с подсказкой — значением пропущенного слова (варианты — слова других тем)
  fe as (
    select e.uz, e.ru, e.blank_start, e.blank_len, e.blank_answer, w.word_class, w.topic_id, w.ru as w_ru, coalesce(nullif(w.en, ''), w.ru) as w_en
      from public.examples e join public.words w on w.id = e.word_id
     where not e.is_hidden and e.blank_answer is not null and e.blank_len > 0 and w.canonical_id is null and w.is_active
       and w.test_ok and w.cefr = any(v_lv) and coalesce(e.n_words, 0) >= 3
       -- не с начала предложения и без заглавной: иначе заглавная буква выдаёт ответ
       and e.blank_start > 0 and e.blank_answer = lower(e.blank_answer)
     order by random() limit coalesce((v_part->>'fill')::int, 0)),
  q2 as (
    select 2 as sec,
           overlay(fe.uz placing '＿＿＿' from fe.blank_start + 1 for fe.blank_len) as text, fe.uz as full_text, fe.ru as tr_ru, fe.w_ru, fe.w_en,
           v_cfg->'prompts'->'fill'->>'ru', v_cfg->'prompts'->'fill'->>'uz', v_cfg->'prompts'->'fill'->>'en',
           jsonb_build_array(fe.blank_answer) || d.o, jsonb_build_array(fe.blank_answer) || d.o, jsonb_build_array(fe.blank_answer) || d.o
      from fe cross join lateral (
        -- другие слова того же класса из других тем (из той же темы вариант может тоже подойти по смыслу)
        select jsonb_agg(x.a) as o from (
          select y.a from (
            select distinct on (e2.blank_answer) e2.blank_answer as a
              from public.examples e2 join public.words w2 on w2.id = e2.word_id
             where not e2.is_hidden and e2.blank_answer is not null and w2.test_ok and w2.cefr = any(v_lv)
               and w2.word_class = fe.word_class and w2.topic_id <> fe.topic_id
               and e2.blank_answer <> fe.blank_answer and position(e2.blank_answer in fe.uz) = 0
               and e2.blank_start > 0 and e2.blank_answer = lower(e2.blank_answer)
             order by e2.blank_answer) y
          order by random() limit 3) x) d),
  -- 3. вопросы тем грамматики (опубликованные администратором)
  q3 as (
    select 3 as sec, null::text, null::text, null::text, null::text, null::text, t.prompt_ru, t.prompt_uz, t.prompt_en, t.options->'ru', t.options->'en', t.options->'uz'
      from public.unit_tasks t join public.course_units u on u.id = t.unit_id
     where u.course_id = 'grammar' and t.kind = 'choice' and t.status = 'approved' and u.cefr = any(v_lv)
       and not (u.source_no = any(v_skip))
     order by random() limit coalesce((v_part->>'grammar')::int, 0)),
  allq as (
    select * from q1 union all select * from q2 union all select * from q3),
  s as (
    select a.*, (select array_agg(i order by random()) from generate_series(0, jsonb_array_length(a.o_ru) - 1) i) as ord
      from allq a where jsonb_array_length(a.o_ru) = 4)
  select coalesce(jsonb_agg(jsonb_build_object(
           'sec', s.sec, 'text', s.text, 'full', s.full_text, 'tr_ru', s.tr_ru, 'h_ru', s.h_ru, 'h_en', s.h_en, 'p_ru', s.p_ru, 'p_uz', s.p_uz, 'p_en', s.p_en,
           'o_ru', (select jsonb_agg(s.o_ru->o order by k) from unnest(s.ord) with ordinality x(o, k)),
           'o_en', (select jsonb_agg(s.o_en->o order by k) from unnest(s.ord) with ordinality x(o, k)),
           'o_uz', (select jsonb_agg(s.o_uz->o order by k) from unnest(s.ord) with ordinality x(o, k)),
           'c', array_position(s.ord, 0) - 1) order by s.sec, random()), '[]'::jsonb)
    into v_out from s;
  return jsonb_build_object('questions', v_out, 'grades', v_part->'grades', 'title', v_part->'title', 'name', v_cfg->'name', 'note', v_cfg->'note');
end $$;
revoke execute on function public.language_exam(text) from public, anon;
grant execute on function public.language_exam(text) to authenticated;
