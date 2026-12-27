-- Пробный TYS (Türkçe Yeterlik Sınavı, Институт Юнуса Эмре).
-- Описание для общего пробного экзамена по языку (common/20261112090000_lang_exam.sql); пороги уровней — ориентир тренажёра.
insert into public.app_config (key, value, note) values ('lang_exam', $j$
{
 "name": {
  "ru": "Пробный TYS",
  "uz": "TYS deneme sınavı",
  "en": "TYS practice test"
 },
 "note": {
  "ru": "Тренажёр словаря и грамматики по уровням A1–B2. Настоящий TYS (Институт Юнуса Эмре) оценивает чтение, аудирование, письмо и говорение по 100-балльной шкале: сертификат B2 — от 55 баллов, C1 — от 70, при не менее 50 % в каждой части. Пороги уровней здесь — ориентир тренажёра.",
  "uz": "A1–B2 seviyelerinde kelime ve dil bilgisi alıştırması. Gerçek TYS (Yunus Emre Enstitüsü) okuma, dinleme, yazma ve konuşmayı 100 puan üzerinden değerlendirir: her beceriden en az %50 ile 55 puandan itibaren B2, 70 puandan itibaren C1 belgesi verilir. Buradaki seviye sınırları yaklaşıktır.",
  "en": "Practice of vocabulary and grammar at levels A1–B2. The real TYS (Yunus Emre Institute) scores reading, listening, writing and speaking out of 100: a B2 certificate from 55 points, C1 from 70, with at least 50% in each skill. The level thresholds here are the trainer's estimate."
 },
 "min_tier": "advanced",
 "prompts": {
  "vocab": {
   "ru": "Что значит это слово?",
   "uz": "Bu kelime ne demek?",
   "en": "What does this word mean?"
  },
  "fill": {
   "ru": "Выберите слово для пропуска",
   "uz": "Boşluğa uygun kelimeyi seçin.",
   "en": "Choose the word for the gap"
  }
 },
 "skip_units": [],
 "parts": [
  {
   "code": "A",
   "title": {
    "ru": "Уровни A1–A2",
    "uz": "A1–A2 seviyeleri",
    "en": "Levels A1–A2"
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
     "label": "A1"
    },
    {
     "min": 0.75,
     "label": "A2"
    }
   ]
  },
  {
   "code": "B",
   "title": {
    "ru": "Уровни B1–B2",
    "uz": "B1–B2 seviyeleri",
    "en": "Levels B1–B2"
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
     "label": "B1"
    },
    {
     "min": 0.75,
     "label": "B2"
    }
   ]
  }
 ]
}
$j$::jsonb, 'Пробный экзамен по языку')
on conflict (key) do update set value = excluded.value, note = excluded.note;
