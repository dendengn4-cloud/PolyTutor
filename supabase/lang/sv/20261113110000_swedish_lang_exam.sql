-- Пробный экзамен по шведскому языку (требование к гражданству с 6 июня 2026 года).
-- Описание для общего пробного экзамена по языку (common/20261112090000_lang_exam.sql); пороги уровней — ориентир тренажёра.
insert into public.app_config (key, value, note) values ('lang_exam', $j$
{
 "name": {
  "ru": "Пробный экзамен по шведскому",
  "uz": "Provexamen i svenska",
  "en": "Swedish practice test"
 },
 "note": {
  "ru": "Тренажёр словаря и грамматики по уровням A1–B2. С 6 июня 2026 года для гражданства Швеции нужно знать шведский язык и общество (в возрасте 16–66 лет). Языковой экзамен UHR вводится позже; пока знание шведского подтверждают иначе, например курсом SFI или тестом Tisus. Пороги уровней здесь — ориентир тренажёра.",
  "uz": "Övning i ordförråd och grammatik på nivåerna A1–B2. Sedan den 6 juni 2026 krävs kunskaper i svenska och om det svenska samhället för medborgarskap (16–66 år). UHR:s språkprov införs senare; tills vidare visar man sina kunskaper på andra sätt, till exempel med sfi eller Tisus. Nivågränserna här är ungefärliga.",
  "en": "Practice of vocabulary and grammar at levels A1–B2. Since 6 June 2026 Swedish citizenship requires knowledge of Swedish and of Swedish society (ages 16–66). UHR's language test comes later; for now knowledge is shown in other ways, for example SFI or the Tisus test. The level thresholds here are the trainer's estimate."
 },
 "min_tier": "advanced",
 "prompts": {
  "vocab": {
   "ru": "Что значит это слово?",
   "uz": "Vad betyder ordet?",
   "en": "What does this word mean?"
  },
  "fill": {
   "ru": "Выберите слово для пропуска",
   "uz": "Välj rätt ord till luckan.",
   "en": "Choose the word for the gap"
  }
 },
 "skip_units": [],
 "parts": [
  {
   "code": "A",
   "title": {
    "ru": "Уровни A1–A2",
    "uz": "Nivå A1–A2",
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
    "uz": "Nivå B1–B2",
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
