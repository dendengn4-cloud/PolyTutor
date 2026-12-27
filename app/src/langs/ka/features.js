// Разделы, которые зависят от изучаемого языка.
//   MORPH          — «Формы глагола» (data/ka/verbs.json) и «Формы существительного» (scripts/langs/ka/ka_forms.py) — включено;
//   GRAMMAR_FORMS  — блок «Как образуется» в темах грамматики (grammar-forms.js) — включено;
//   DIALOGS        — раздел «Диалоги» (data/ka/source/dialogs.json) — включено;
//   COLLOQUIAL     — разговорная лексика и настройка «Сначала разговорные формы» — включено;
//   CIVICS_EXAM    — пробный экзамен на гражданство — выключено (как в финском курсе; раздел «Грузия для иностранцев»
//                    остаётся справочным).
export const FEATURES = {
  MORPH: true,
  GRAMMAR_FORMS: true,
  DIALOGS: true,
  COLLOQUIAL: true,
  CIVICS_EXAM: true,
  LANG_EXAM: true,   // пробный экзамен по языку (описание — supabase/lang/<код>)
};
