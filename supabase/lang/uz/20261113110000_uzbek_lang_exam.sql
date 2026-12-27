-- Пробный экзамен на уровень узбекского языка (для иностранцев: A1, A2, B1; с 2026 года).
-- Описание для общего пробного экзамена по языку (common/20261112090000_lang_exam.sql); пороги уровней — ориентир тренажёра.
insert into public.app_config (key, value, note) values ('lang_exam', $j$
{
 "name": {
  "ru": "Пробный экзамен по узбекскому",
  "uz": "Oʻzbek tili darajasi: sinov imtihoni",
  "en": "Uzbek practice test"
 },
 "note": {
  "ru": "Тренажёр словаря и грамматики по уровням A1–B1. С 2026 года иностранцы могут сдать экзамен на уровень узбекского языка (A1, A2 или B1) и получить сертификат. С 1 апреля 2026 года обладатели сертификата не ниже B1 освобождаются от экзамена по государственному языку при приёме в гражданство Узбекистана. Пороги уровней здесь — ориентир тренажёра.",
  "uz": "A1–B1 darajalarida lugʻat va grammatika boʻyicha mashq. 2026-yildan chet el fuqarolari oʻzbek tilini bilish darajasi (A1, A2 yoki B1) boʻyicha imtihon topshirib, sertifikat olishlari mumkin. 2026-yil 1-apreldan kamida B1 darajadagi sertifikatga ega boʻlganlar Oʻzbekiston fuqaroligiga qabul qilishda davlat tilini bilish imtihonidan ozod etiladi. Bu yerdagi daraja chegaralari taxminiy.",
  "en": "Practice of vocabulary and grammar at levels A1–B1. Since 2026 foreigners can take an Uzbek proficiency exam (A1, A2 or B1) and get a certificate. From 1 April 2026 holders of at least a B1 certificate are exempt from the state language exam when applying for Uzbek citizenship. The level thresholds here are the trainer's estimate."
 },
 "min_tier": "advanced",
 "prompts": {
  "vocab": {
   "ru": "Что значит это слово?",
   "uz": "Bu soʻz nimani anglatadi?",
   "en": "What does this word mean?"
  },
  "fill": {
   "ru": "Выберите слово для пропуска",
   "uz": "Boʻsh joyga mos soʻzni tanlang.",
   "en": "Choose the word for the gap"
  }
 },
 "skip_units": [],
 "parts": [
  {
   "code": "A",
   "title": {
    "ru": "Уровни A1–A2",
    "uz": "A1–A2 darajalari",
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
   "code": "B1",
   "title": {
    "ru": "Уровень B1",
    "uz": "B1 darajasi",
    "en": "Level B1"
   },
   "cefr": [
    "B1"
   ],
   "vocab": 15,
   "fill": 15,
   "grammar": 10,
   "grades": [
    {
     "min": 0.6,
     "label": "B1"
    }
   ]
  }
 ]
}
$j$::jsonb, 'Пробный экзамен по языку')
on conflict (key) do update set value = excluded.value, note = excluded.note;
