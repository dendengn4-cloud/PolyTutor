// Тексты интерфейса, которые зависят от изучаемого языка, — армянский курс.
// Общие тексты app/src/i18n.js написаны для армянского, поэтому здесь ничего менять не нужно.
// Ключи, которые зависят от языка (их задаёт каждый другой язык, см. langs/uz/i18n-lang.js):
//   hello exRuUz exRuUzInput placeholderUz pathSub cityA1 cityA2 cityB1 cityB2 gameGuessDesc fwFind featAdvanced
//   otherPay codeHint civicsDisclaimer payFailedHint colloquialTopicHint dictSearch exNames w1Title w1Text w1Points
//   w3Title conjGroup_conditional conjGroup_nonfinite conjNote declNote conjNote2 conjOpenNone declCap tableHint
//   declSub declOpenNone declOpenCols dlgTrQ wPTitle refShareText gfHint gfPossTitle gfPossEnd gfPossNote refStoryText
// Пробный экзамен на гражданство (supabase/lang/hy): тест о Конституции — 33 вопроса, нужно больше половины.
export const OVERRIDES = {
  ru: {
    examTitle: 'Пробный тест о Конституции', examShort: '33 вопроса курса «Обществознание», для сдачи — больше половины',
    examNote: 'Это тренажёр по темам курса. Для гражданства Армении сдают тест о Конституции на армянском языке (33 вопроса с выбором ответа); верно больше половины — тест сдан, так же подтверждается знание языка. Вопросы там другие.',
  },
  hy: {
    examTitle: 'Սահմանադրության իմացության փորձնական թեստ', examShort: '«Հասարակագիտություն» դասընթացի 33 հարց, անցնելու համար՝ կեսից ավելին',
    examNote: 'Սա դասընթացի թեմաներով վարժանք է։ ՀՀ քաղաքացիության համար հանձնում են Սահմանադրության իմացության թեստ հայերենով (33 հարց՝ պատասխանների ընտրությամբ)․ կեսից ավելի ճիշտ պատասխանների դեպքում թեստը հանձնված է, և դրանով հաստատվում է նաև հայերենի իմացությունը։ Այնտեղ հարցերն այլ են։',
  },
  en: {
    examTitle: 'Practice Constitution test', examShort: '33 questions from the “Civics” course, more than half to pass',
    examNote: 'This is practice on the course topics. Armenian citizenship requires a test on the Constitution in Armenian (33 multiple-choice questions); more than half correct means a pass, which also confirms knowledge of the language. The real questions are different.',
  },
};
