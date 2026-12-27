-- Пробный экзамен по грузинскому языку (языковая часть теста на гражданство).
-- Описание для общего пробного экзамена по языку (common/20261112090000_lang_exam.sql); пороги уровней — ориентир тренажёра.
insert into public.app_config (key, value, note) values ('lang_exam', $j$
{
 "name": {
  "ru": "Пробный экзамен по грузинскому",
  "uz": "ქართული ენის საცდელი გამოცდა",
  "en": "Georgian practice test"
 },
 "note": {
  "ru": "Тренажёр словаря и грамматики по уровням A1–B2. Для гражданства Грузии сдают электронный тест из трёх частей — грузинский язык, история и основы права; его проводит Агентство развития государственных услуг, результат действует год. Пороги уровней здесь — ориентир тренажёра.",
  "uz": "ლექსიკისა და გრამატიკის სავარჯიშო A1–B2 დონეებზე. საქართველოს მოქალაქეობისთვის აბარებენ ელექტრონულ ტესტს სამ ნაწილად — ქართული ენა, ისტორია და სამართლის საფუძვლები; მას ატარებს სახელმწიფო სერვისების განვითარების სააგენტო, შედეგი ერთი წელი მოქმედებს. დონეების ზღვრები აქ მიახლოებითია.",
  "en": "Practice of vocabulary and grammar at levels A1–B2. Georgian citizenship requires an electronic test in three parts — Georgian language, history and basic law; it is run by the Public Service Development Agency and the result is valid for one year. The level thresholds here are the trainer's estimate."
 },
 "min_tier": "advanced",
 "prompts": {
  "vocab": {
   "ru": "Что значит это слово?",
   "uz": "რას ნიშნავს ეს სიტყვა?",
   "en": "What does this word mean?"
  },
  "fill": {
   "ru": "Выберите слово для пропуска",
   "uz": "აირჩიეთ გამოტოვებული სიტყვა.",
   "en": "Choose the word for the gap"
  }
 },
 "skip_units": [],
 "parts": [
  {
   "code": "A",
   "title": {
    "ru": "Уровни A1–A2",
    "uz": "A1–A2 დონეები",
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
    "uz": "B1–B2 დონეები",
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
