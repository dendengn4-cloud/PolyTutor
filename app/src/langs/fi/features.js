// Разделы, которые зависят от изучаемого языка.
//   MORPH          — «Формы глагола» и «Формы существительного» (conj.js, decl.js; формы — data/fi/forms.json) — включено;
//   GRAMMAR_FORMS  — блок «Как образуется» в темах грамматики (grammar-forms.js) — включено;
//   DIALOGS        — раздел «Диалоги» (data/fi/source/dialogs.json) — включено;
//   COLLOQUIAL     — разговорная лексика (puhekieli) и настройка «Сначала разговорные формы» — включено;
//   CIVICS_EXAM    — пробный экзамен на гражданство: в Финляндии теста по обществу нет (для гражданства нужен
//                    языковой экзамен YKI) — выключено.
export const FEATURES = {
  MORPH: true,
  GRAMMAR_FORMS: true,
  DIALOGS: true,
  COLLOQUIAL: true,
  CIVICS_EXAM: false,
  LANG_EXAM: true,   // пробный экзамен по языку (описание — supabase/lang/<код>)
};
