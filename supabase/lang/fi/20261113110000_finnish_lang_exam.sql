-- Пробный YKI (Yleinen kielitutkinto): базовый уровень (perustaso) — 1–2, средний (keskitaso) — 3–4.
-- Описание для общего пробного экзамена по языку (common/20261112090000_lang_exam.sql); пороги уровней — ориентир тренажёра.
insert into public.app_config (key, value, note) values ('lang_exam', $j$
{
 "name": {
  "ru": "Пробный YKI",
  "uz": "YKI-harjoituskoe",
  "en": "YKI practice test"
 },
 "note": {
  "ru": "Тренажёр словаря и грамматики по уровням YKI. Настоящий YKI проверяет понимание речи, чтение, письмо и говорение. Для гражданства Финляндии нужен уровень 3 (средний уровень, keskitaso) по двум частям: говорение и письмо, понимание речи и письмо или чтение и говорение. Пороги уровней здесь — ориентир тренажёра.",
  "uz": "Sanaston ja kieliopin harjoituskoe YKI-tasojen mukaan. Oikea YKI-testi mittaa puheen ymmärtämistä, tekstin ymmärtämistä, kirjoittamista ja puhumista. Kansalaisuuteen tarvitaan taso 3 (keskitaso) kahdesta osakokeesta: puhuminen ja kirjoittaminen, puheen ymmärtäminen ja kirjoittaminen tai tekstin ymmärtäminen ja puhuminen. Tasorajat ovat tässä suuntaa antavia.",
  "en": "Practice of vocabulary and grammar by YKI level. The real YKI tests listening, reading, writing and speaking. Finnish citizenship requires level 3 (intermediate) in two subtests: speaking and writing, listening and writing, or reading and speaking. The level thresholds here are the trainer's estimate."
 },
 "min_tier": "advanced",
 "prompts": {
  "vocab": {
   "ru": "Что значит это слово?",
   "uz": "Mitä tämä sana tarkoittaa?",
   "en": "What does this word mean?"
  },
  "fill": {
   "ru": "Выберите слово для пропуска",
   "uz": "Valitse aukkoon sopiva sana.",
   "en": "Choose the word for the gap"
  }
 },
 "skip_units": [],
 "parts": [
  {
   "code": "P",
   "title": {
    "ru": "Базовый уровень (perustaso) — 1–2",
    "uz": "Perustaso — tasot 1–2",
    "en": "Basic level — 1–2"
   },
   "cefr": [
    "A1",
    "A2"
   ],
   "vocab": 15,
   "fill": 15,
   "grammar": 10,
   "grades": [
    {
     "min": 0.5,
     "label": "YKI 1"
    },
    {
     "min": 0.75,
     "label": "YKI 2"
    }
   ]
  },
  {
   "code": "K",
   "title": {
    "ru": "Средний уровень (keskitaso) — 3–4",
    "uz": "Keskitaso — tasot 3–4",
    "en": "Intermediate level — 3–4"
   },
   "cefr": [
    "B1",
    "B2"
   ],
   "vocab": 15,
   "fill": 15,
   "grammar": 10,
   "grades": [
    {
     "min": 0.5,
     "label": "YKI 3"
    },
    {
     "min": 0.75,
     "label": "YKI 4"
    }
   ]
  }
 ]
}
$j$::jsonb, 'Пробный экзамен по языку')
on conflict (key) do update set value = excluded.value, note = excluded.note;
