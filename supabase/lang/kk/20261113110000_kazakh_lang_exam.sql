-- Пробный КАЗТЕСТ: государственная система оценки владения казахским языком (уровни A1–C1).
-- Описание для общего пробного экзамена по языку (common/20261112090000_lang_exam.sql); пороги уровней — ориентир тренажёра.
insert into public.app_config (key, value, note) values ('lang_exam', $j$
{
 "name": {
  "ru": "Пробный КАЗТЕСТ",
  "uz": "ҚАЗТЕСТ сынақ емтиханы",
  "en": "KAZTEST practice test"
 },
 "note": {
  "ru": "Тренажёр словаря и грамматики по уровням КАЗТЕСТ. Настоящий КАЗТЕСТ состоит из пяти частей — аудирование, лексика и грамматика, чтение, письмо и говорение — и даёт уровень от A1 до C1. Пороги уровней здесь — ориентир тренажёра.",
  "uz": "Деңгейлер бойынша сөздік пен грамматиканы жаттықтыратын сынақ. Нағыз ҚАЗТЕСТ бес бөліктен тұрады — тыңдалым, лексика-грамматика, оқылым, жазылым және айтылым — және A1-ден C1-ге дейінгі деңгей береді. Мұндағы деңгей шектері — жаттықтырғыштың бағдары.",
  "en": "Practice of vocabulary and grammar by KAZTEST level. The real KAZTEST has five parts — listening, vocabulary and grammar, reading, writing and speaking — and gives a level from A1 to C1. The level thresholds here are the trainer's estimate."
 },
 "min_tier": "advanced",
 "prompts": {
  "vocab": {
   "ru": "Что значит это слово?",
   "uz": "Бұл сөз нені білдіреді?",
   "en": "What does this word mean?"
  },
  "fill": {
   "ru": "Выберите слово для пропуска",
   "uz": "Бос орынға тиісті сөзді таңдаңыз.",
   "en": "Choose the word for the gap"
  }
 },
 "skip_units": [],
 "parts": [
  {
   "code": "A",
   "title": {
    "ru": "Уровни A1–A2",
    "uz": "A1–A2 деңгейлері",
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
    "uz": "B1–B2 деңгейлері",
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
