-- Грузинская версия (основа — финская цепочка миграций): то, чего нет в узбекской схеме.
-- Остальные языковые отличия внесены прямо в копии миграций (key_uz — буквы мхедрули, ui_lang 'ka', часовой пояс
-- Тбилиси, грузинские буквы в регулярных выражениях, ka_word_lat, еженедельное сообщение по-грузински) — их видно
-- сравнением с base/finnish. Формы грузинских слов — отдельная миграция.

-- ---------------------------------------------------------------- транскрипция слова
-- Транскрипция показывается в приложении (кириллица при русском интерфейсе, латиница при английском и грузинском)
-- и считается в самом приложении (app/src/langs/ka/translit.js); колонки оставлены, чтобы схема была одинаковой.
alter table public.words add column if not exists tr_lat text;
alter table public.words add column if not exists tr_cyr text;

-- ---------------------------------------------------------------- цены в лари
-- Колонка price_uzs оставлена с узбекским именем (схема общая) и хранит цену в местной валюте — грузинских лари (₾), целыми.
-- ПРЕДЛОЖЕНИЕ (меняется в Table Editor → plans): звёзды и доллары как в других версиях,
-- лари ≈ доллары × 2,7 с округлением до целого лари. Групповая подписка на 3 человек — ×3 и −15%, до целого лари.
update public.plans p set price_uzs = v.gel
from (values
  ('basic', 1,  23), ('basic', 3,  62), ('basic', 6, 116), ('basic', 12, 218),
  ('advanced', 1, 46), ('advanced', 3, 124), ('advanced', 6, 232), ('advanced', 12, 438)
) as v(tier, months, gel)
where p.tier = v.tier and p.months = v.months and p.seats = 1;

update public.plans g set price_uzs = round(p.price_uzs * 3 * 0.85)::int
  from public.plans p
 where g.seats = 3 and p.seats = 1 and p.tier = g.tier and p.months = g.months;

-- ---------------------------------------------------------------- изучаемый язык
insert into public.app_config (key, value, note) values
  ('target_language', '"ka"', 'Изучаемый язык этой копии приложения (ka — грузинский)')
on conflict (key) do nothing;
