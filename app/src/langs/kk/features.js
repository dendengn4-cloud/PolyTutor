// Разделы, которые зависят от изучаемого языка.
//   MORPH          — «Формы глагола» и «Формы существительного» — включено (формы строит scripts/langs/kk/kk_forms.py);
//   GRAMMAR_FORMS  — блок «Как образуется» в темах грамматики (grammar-forms.js) — включено;
//   DIALOGS        — раздел «Диалоги» (data/kk/source/dialogs.json) — включено;
//   COLLOQUIAL     — разговорная лексика и настройка «Сначала разговорные формы» — включено;
//   CIVICS_EXAM    — пробный экзамен на гражданство — включено: с 2026 года для приёма в гражданство сдают тест
//                    (казахский язык, основы Конституции, история); тренажёр берёт вопросы курсов civics и history
//                    (base/kazakh/20261109090000_kazakh_exam.sql).
export const FEATURES = {
  MORPH: true,
  GRAMMAR_FORMS: true,
  DIALOGS: true,
  COLLOQUIAL: true,
  CIVICS_EXAM: true,
  LANG_EXAM: true,   // пробный экзамен по языку (описание — supabase/lang/<код>)
};
