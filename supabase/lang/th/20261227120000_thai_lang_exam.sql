-- Пробный CU-TFL: экзамен на знание тайского языка для иностранцев Института тайского языка Сириндхорн
-- (Университет Чулалонгкорн). Описание для общего пробного экзамена по языку (common/20261112090000_lang_exam.sql);
-- пороги уровней — ориентир тренажёра.
insert into public.app_config (key, value, note) values ('lang_exam', $j$
{
 "name": {
  "ru": "Пробный CU-TFL",
  "uz": "แบบทดสอบจำลอง CU-TFL",
  "en": "CU-TFL practice test"
 },
 "note": {
  "ru": "Тренажёр словаря и грамматики по уровням. Настоящий CU-TFL проводит Институт тайского языка Сириндхорн Университета Чулалонгкорн: аудирование, чтение, письмо и говорение (навыки можно сдавать по отдельности), уровни — от Novice до Distinguished. Пороги уровней здесь — ориентир тренажёра.",
  "uz": "แบบฝึกคำศัพท์และไวยากรณ์ตามระดับ การสอบ CU-TFL จริงจัดโดยสถาบันภาษาไทยสิรินธร จุฬาลงกรณ์มหาวิทยาลัย ทดสอบการฟัง การอ่าน การเขียน และการพูด (เลือกสอบแยกทักษะได้) ระดับตั้งแต่ Novice ถึง Distinguished เกณฑ์ระดับในแบบฝึกนี้เป็นเพียงแนวทาง",
  "en": "Practice of vocabulary and grammar by level. The real CU-TFL is run by the Sirindhorn Thai Language Institute, Chulalongkorn University: listening, reading, writing and speaking (skills can be taken separately), with levels from Novice to Distinguished. The level thresholds here are the trainer's estimate."
 },
 "min_tier": "advanced",
 "prompts": {
  "vocab": {
   "ru": "Что значит это слово?",
   "uz": "คำนี้แปลว่าอะไร",
   "en": "What does this word mean?"
  },
  "fill": {
   "ru": "Выберите слово для пропуска",
   "uz": "เลือกคำที่เหมาะสมเติมในช่องว่าง",
   "en": "Choose the word for the gap"
  }
 },
 "skip_units": [1, 2, 3, 4, 5, 6, 7],
 "parts": [
  {
   "code": "A",
   "title": {
    "ru": "Начальный уровень (A1–A2)",
    "uz": "ระดับต้น (A1–A2)",
    "en": "Elementary (A1–A2)"
   },
   "cefr": ["A1", "A2"],
   "vocab": 15,
   "fill": 15,
   "grammar": 10,
   "grades": [
    {"min": 0.5, "label": "Novice"},
    {"min": 0.75, "label": "Intermediate"}
   ]
  },
  {
   "code": "B",
   "title": {
    "ru": "Средний уровень (B1–B2)",
    "uz": "ระดับกลาง (B1–B2)",
    "en": "Intermediate (B1–B2)"
   },
   "cefr": ["B1", "B2"],
   "vocab": 15,
   "fill": 15,
   "grammar": 10,
   "grades": [
    {"min": 0.5, "label": "Intermediate"},
    {"min": 0.75, "label": "Advanced"}
   ]
  }
 ]
}
$j$::jsonb, 'Пробный экзамен по языку')
on conflict (key) do update set value = excluded.value, note = excluded.note;
