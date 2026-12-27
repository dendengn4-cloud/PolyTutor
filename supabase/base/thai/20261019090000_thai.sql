-- Тайская версия (основа — грузинская цепочка миграций): то, чего нет в узбекской схеме.
-- Остальные языковые отличия внесены прямо в копии миграций (key_uz — тайское письмо, ui_lang 'th', часовой пояс
-- Бангкока, тайские буквы в регулярных выражениях, пропуск в примере ровно по blank_len, th_word_lat, еженедельное
-- сообщение по-тайски) — их видно сравнением с base/georgian. Форм слов в тайском нет (слова не изменяются).

-- ---------------------------------------------------------------- транскрипция слова
-- Транскрипция (кириллицей при русском интерфейсе, латиницей RTGS при английском) считается в самом приложении
-- (app/src/langs/th/translit.js); колонки оставлены, чтобы схема была одинаковой.
alter table public.words add column if not exists tr_lat text;
alter table public.words add column if not exists tr_cyr text;

-- ---------------------------------------------------------------- цены в батах
-- Колонка price_uzs оставлена с узбекским именем (схема общая) и хранит цену в местной валюте — батах (฿), целыми.
-- ПРЕДЛОЖЕНИЕ (меняется в Table Editor → plans): звёзды и доллары как в других версиях,
-- баты ≈ доллары × 34 (курс Банка Таиланда в конце 2026 г. — около 33–35) с округлением до 10 ฿.
-- Групповая подписка на 3 человек — ×3 и −15%, до 10 ฿.
update public.plans p set price_uzs = v.thb
from (values
  ('basic', 1,  290), ('basic', 3, 780), ('basic', 6, 1460), ('basic', 12, 2750),
  ('advanced', 1, 580), ('advanced', 3, 1560), ('advanced', 6, 2920), ('advanced', 12, 5490)
) as v(tier, months, thb)
where p.tier = v.tier and p.months = v.months and p.seats = 1;

update public.plans g set price_uzs = (round(p.price_uzs * 3 * 0.85 / 10) * 10)::int
  from public.plans p
 where g.seats = 3 and p.seats = 1 and p.tier = g.tier and p.months = g.months;

-- ---------------------------------------------------------------- изучаемый язык
insert into public.app_config (key, value, note) values
  ('target_language', '"th"', 'Изучаемый язык этой копии приложения (th — тайский)')
on conflict (key) do nothing;
