-- Финская версия (основа — шведская цепочка миграций): то, чего нет в узбекской схеме.
-- Остальные языковые отличия внесены прямо в копии миграций (key_uz — финские буквы, ui_lang 'fi', часовой пояс
-- Хельсинки, финские буквы в регулярных выражениях, fi_word_lat, еженедельное сообщение по-фински) — их видно
-- сравнением с base/swedish. Формы финских слов — отдельная миграция.

-- ---------------------------------------------------------------- транскрипция слова
-- Финский читается как пишется: транскрипция в приложении не показывается; колонки оставлены, чтобы схема была одинаковой.
alter table public.words add column if not exists tr_lat text;
alter table public.words add column if not exists tr_cyr text;

-- ---------------------------------------------------------------- цены в евро
-- Колонка price_uzs оставлена с узбекским именем (схема общая) и хранит цену в местной валюте — евро (€), целыми.
-- ПРЕДЛОЖЕНИЕ (меняется в Table Editor → plans): звёзды и доллары как в других версиях,
-- евро ≈ доллары × 0,86 с округлением до целого евро. Групповая подписка на 3 человек — ×3 и −15%, до целого евро.
update public.plans p set price_uzs = v.eur
from (values
  ('basic', 1,   7), ('basic', 3,  20), ('basic', 6,  37), ('basic', 12,  69),
  ('advanced', 1, 15), ('advanced', 3, 39), ('advanced', 6, 74), ('advanced', 12, 139)
) as v(tier, months, eur)
where p.tier = v.tier and p.months = v.months and p.seats = 1;

update public.plans g set price_uzs = round(p.price_uzs * 3 * 0.85)::int
  from public.plans p
 where g.seats = 3 and p.seats = 1 and p.tier = g.tier and p.months = g.months;

-- ---------------------------------------------------------------- изучаемый язык
insert into public.app_config (key, value, note) values
  ('target_language', '"fi"', 'Изучаемый язык этой копии приложения (fi — финский)')
on conflict (key) do nothing;
