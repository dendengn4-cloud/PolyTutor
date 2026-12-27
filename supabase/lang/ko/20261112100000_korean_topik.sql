-- Пробный TOPIK (한국어능력시험): описание для общего экзамена по языку (common/20261112090000_lang_exam.sql).
-- TOPIK I — уровни 1–2 (1급 от 80 из 200 баллов, 2급 от 140), TOPIK II — уровни 3–6 (3급 от 120 из 300, 4급 от 150,
-- 5급 от 190, 6급 от 230). Тренажёр проверяет словарь и грамматику уровней; темы «Хангыль» (1–10) и «Ханча» (42–49) не входят.
insert into public.app_config (key, value, note) values ('lang_exam', $j$
{
  "name": {"ru": "Пробный TOPIK", "uz": "한국어능력시험(TOPIK) 모의시험", "en": "TOPIK practice test"},
  "note": {"ru": "Тренажёр словаря и грамматики уровней TOPIK. Настоящий TOPIK проводит Национальный институт международного образования Кореи (NIIED): в нём аудирование, чтение и в TOPIK II письмо, а уровень определяется по сумме баллов.",
           "uz": "TOPIK 수준의 어휘와 문법을 연습하는 모의시험입니다. 실제 TOPIK은 국립국제교육원이 시행하며 듣기, 읽기, TOPIK II에서는 쓰기까지 보고 총점으로 등급을 정합니다.",
           "en": "Practice of TOPIK-level vocabulary and grammar. The real TOPIK is run by Korea's National Institute for International Education (NIIED): it has listening, reading and, in TOPIK II, writing, and the level is set by the total score."},
  "min_tier": "advanced",
  "prompts": {
    "vocab": {"ru": "Что значит это слово?", "uz": "이 낱말의 뜻은 무엇입니까?", "en": "What does this word mean?"},
    "fill": {"ru": "Выберите слово для пропуска", "uz": "빈칸에 들어갈 가장 알맞은 것을 고르십시오.", "en": "Choose the word for the gap"}
  },
  "skip_units": [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 42, 43, 44, 45, 46, 47, 48, 49],
  "parts": [
    {"code": "I", "title": {"ru": "TOPIK I — уровни 1–2", "uz": "TOPIK I — 1~2급", "en": "TOPIK I — levels 1–2"},
     "cefr": ["A1", "A2"], "vocab": 15, "fill": 15, "grammar": 10,
     "grades": [{"min": 0.4, "label": "1급"}, {"min": 0.7, "label": "2급"}]},
    {"code": "II", "title": {"ru": "TOPIK II — уровни 3–6", "uz": "TOPIK II — 3~6급", "en": "TOPIK II — levels 3–6"},
     "cefr": ["B1", "B2"], "vocab": 15, "fill": 15, "grammar": 10,
     "grades": [{"min": 0.4, "label": "3급"}, {"min": 0.5, "label": "4급"}, {"min": 0.633, "label": "5급"}, {"min": 0.766, "label": "6급"}]}
  ]
}
$j$::jsonb, 'Пробный экзамен по языку (TOPIK)')
on conflict (key) do update set value = excluded.value, note = excluded.note;
