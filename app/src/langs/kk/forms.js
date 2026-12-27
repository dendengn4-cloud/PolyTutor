// Формы казахских слов: тексты разделов «Формы глагола» и «Формы существительного», строки таблиц, проверка ответов.
// Сами формы приходят из базы (words.morph, собраны scripts/langs/kk/kk_forms.py):
//   глагол  {v: {inf, stem, pres[6], aor[6], neg[6], past[6], perf[6], fut[6], cond[6], imp[6]}}
//           лица: мен, сен, сіз, ол, біз, сендер (imp: мен -айын, сен, сіз, ол -сын, біз -айық, сендер)
//   сущ.    {n: {sg[7], pl[7], poss[5]}} — падежи: атау, ілік, барыс, табыс, жатыс, шығыс, көмектес;
//           poss: менің, сенің, сіздің, оның, біздің (ед. ч.)
import { getLang } from '../i18n.js';
import { keyUz } from './normalize.js';

// ---------------------------------------------------------------- тексты (ru / kk / en)
const TX = {
  ru: {
    conjTitle: 'Формы глагола', conjSub: 'Времена и наклонения глаголов словаря по лицам. Уровни упражнений — свои у каждого глагола.',
    declTitle: 'Формы существительного', declSub: 'Семь падежей в единственном и множественном числе и формы принадлежности каждого существительного словаря.',
    pres: 'Настоящее «сейчас» -ып жатыр (нақ осы шақ)', aor: 'Настояще-будущее -а/-е/-й (ауыспалы осы шақ)',
    neg: 'Настояще-будущее, отрицание -ма/-ме/-ба/-бе/-па/-пе', past: 'Прошедшее -ды/-ді/-ты/-ті (жедел өткен шақ)',
    perf: 'Прошедшее -ған/-ген/-қан/-кен (бұрынғы өткен шақ)', fut: 'Будущее намерения -мақ/-мек (мақсатты келер шақ)',
    cond: 'Условное -са/-се (шартты рай)', imp: 'Повелительное (бұйрық рай)',
    nom: 'Атау септік: кто? что?', gen: 'Ілік септік (родительный): чей? (-ның/-дың/-тың)',
    dat: 'Барыс септік (дательный): куда? кому? (-ға/-қа/-на)', acc: 'Табыс септік (винительный): кого? что? (-ны/-ды/-ты)',
    loc: 'Жатыс септік (местный): где? (-да/-та/-нда)', abl: 'Шығыс септік (исходный): откуда? (-дан/-тан/-нан)',
    ins: 'Көмектес септік (творительный): с кем? чем? (-мен/-бен/-пен)',
    sgCol: 'ед. ч.', plCol: 'мн. ч.', poss: 'Принадлежность (ед. ч.)', pl: 'Множественное число',
    possPersons: ['менің', 'сенің', 'сіздің', 'оның', 'біздің'],
    persons: ['мен', 'сен', 'сіз', 'ол', 'біз', 'сендер'], impPersons: ['мен', 'сен', 'сіз', 'ол', 'біз', 'сендер'],
    personRu: ['я', 'ты', 'вы (вежл.)', 'он, она', 'мы', 'вы (мн.)'],
    lvWord: 'слово', lvForm: 'форма', lvTable: 'таблица', lvDecl: 'формы',
    trainForm: 'Напишите форму', trainTable: 'Все лица', trainDecl: 'Формы существительных',
    trainFormThis: 'Напишите форму', trainTableThis: 'Все лица', trainDeclThis: 'Тренировать формы',
    search: 'Поиск: казахское или русское слово', nVerbs: (n) => `${n} гл.`, nNouns: (n) => `${n} сущ.`,
    open: (n, all) => `Открыто времён: ${n} из ${all}. Новые открываются, когда вы читаете темы грамматики о глаголе или сдаёте тест уровня.`,
    openNoun: (n, all) => `Открыто групп форм: ${n} из ${all}. Новые открываются с темами грамматики о множественном числе, падежах и принадлежности.`,
    openNone: 'Формы откроются, когда вы прочитаете тему грамматики «Настоящее время -ып жатыр».',
    openNoneNoun: 'Формы откроются с темами грамматики «Множественное число» и «Родительный и винительный падежи».',
    cap: (n) => `Максимальный уровень упражнений сейчас: ${n} из 15 — растёт с пройденными темами.`,
    notStudied: 'тема не пройдена', showAll: (n) => `Показать ещё ${n}`, hideAll: 'Скрыть непройденные',
    check: 'Проверить', next: 'Далее', done: 'Готово', again: 'Ещё раз', back: 'К списку', dontKnow: 'Не знаю',
    right: 'Верно', wrong: 'Правильно:', result: (a, b) => `Верно ${a} из ${b}`, levelNow: (l) => `Уровень: ${l}`,
    noWords: 'Пока нет слов для тренировки: начните учить слова — и они появятся здесь.',
    noOpen: 'Сначала прочитайте темы грамматики — формы откроются для тренировки.',
    writeForm: (label) => `Напишите: ${label}`, fillAll: 'Напишите все формы', gfTitle: 'Как образуется',
    hint: 'Формы построены по правилам сингармонизма и чередования согласных (кітап → кітабым, жазу → жазбаймын); у части слов есть исключения. Если форма неверна, нажмите ⚑.',
  },
  kk: {
    conjTitle: 'Етістік формалары', conjSub: 'Сөздіктегі етістіктердің шақтары мен райлары жақтар бойынша. Әр етістіктің жаттығу деңгейлері өзінше.',
    declTitle: 'Зат есім формалары', declSub: 'Сөздіктегі әр зат есімнің жекеше және көпше түрдегі жеті септігі мен тәуелдік формалары.',
    pres: 'Нақ осы шақ (-ып жатыр)', aor: 'Ауыспалы осы шақ (-а/-е/-й)', neg: 'Ауыспалы осы шақ, болымсыз (-ма/-ме)',
    past: 'Жедел өткен шақ (-ды/-ді)', perf: 'Бұрынғы өткен шақ (-ған/-ген)', fut: 'Мақсатты келер шақ (-мақ/-мек)',
    cond: 'Шартты рай (-са/-се)', imp: 'Бұйрық рай',
    nom: 'Атау септік', gen: 'Ілік септік (-ның/-дың/-тың)', dat: 'Барыс септік (-ға/-қа/-на)', acc: 'Табыс септік (-ны/-ды/-ты)',
    loc: 'Жатыс септік (-да/-та/-нда)', abl: 'Шығыс септік (-дан/-тан/-нан)', ins: 'Көмектес септік (-мен/-бен/-пен)',
    sgCol: 'жекеше', plCol: 'көпше', poss: 'Тәуелдік (жекеше)', pl: 'Көпше түр',
    possPersons: ['менің', 'сенің', 'сіздің', 'оның', 'біздің'],
    persons: ['мен', 'сен', 'сіз', 'ол', 'біз', 'сендер'], impPersons: ['мен', 'сен', 'сіз', 'ол', 'біз', 'сендер'],
    personRu: ['', '', '', '', '', ''],
    lvWord: 'сөз', lvForm: 'форма', lvTable: 'кесте', lvDecl: 'формалар',
    trainForm: 'Форманы жазыңыз', trainTable: 'Барлық жақтар', trainDecl: 'Зат есім формалары',
    trainFormThis: 'Форманы жазыңыз', trainTableThis: 'Барлық жақтар', trainDeclThis: 'Формаларды жаттықтыру',
    search: 'Іздеу: қазақша не орысша сөз', nVerbs: (n) => `${n} етістік`, nNouns: (n) => `${n} зат есім`,
    open: (n, all) => `Ашық шақтар: ${n} / ${all}. Етістік туралы грамматика тақырыптарын оқыған сайын не деңгей тестін тапсырғанда жаңалары ашылады.`,
    openNoun: (n, all) => `Ашық форма топтары: ${n} / ${all}. Жаңалары көпше түр, септіктер және тәуелдік тақырыптарымен ашылады.`,
    openNone: 'Формалар «Нақ осы шақ -ып жатыр» тақырыбын оқығанда ашылады.',
    openNoneNoun: 'Формалар «Көпше түр» және «Ілік және табыс септіктері» тақырыптарымен ашылады.',
    cap: (n) => `Қазіргі ең жоғары жаттығу деңгейі: ${n} / 15 — оқылған тақырыптармен өседі.`,
    notStudied: 'тақырып оқылмаған', showAll: (n) => `Тағы ${n} көрсету`, hideAll: 'Оқылмағандарды жасыру',
    check: 'Тексеру', next: 'Әрі қарай', done: 'Дайын', again: 'Қайта', back: 'Тізімге', dontKnow: 'Білмеймін',
    right: 'Дұрыс', wrong: 'Дұрысы:', result: (a, b) => `${b} ішінен ${a} дұрыс`, levelNow: (l) => `Деңгей: ${l}`,
    noWords: 'Әзірге жаттығатын сөз жоқ: сөз үйрене бастаңыз — олар осында шығады.',
    noOpen: 'Алдымен грамматика тақырыптарын оқыңыз — формалар жаттығуға ашылады.',
    writeForm: (label) => `Жазыңыз: ${label}`, fillAll: 'Барлық формаларды жазыңыз', gfTitle: 'Қалай жасалады',
    hint: 'Формалар үндестік заңы мен дыбыс алмасу ережелері бойынша құрылған; кейбір сөздердің ерекшеліктері бар. Форма қате болса, ⚑ белгісін басыңыз.',
  },
  en: {
    conjTitle: 'Verb forms', conjSub: 'Tenses and moods of the dictionary verbs, by person. Each verb has its own exercise levels.',
    declTitle: 'Noun forms', declSub: 'The seven cases in the singular and plural and the possessive forms of every noun in the dictionary.',
    pres: 'Present progressive -ып жатыр', aor: 'Present-future -а/-е/-й', neg: 'Present-future, negative -ма/-ме',
    past: 'Past -ды/-ді (witnessed)', perf: 'Past -ған/-ген (perfect)', fut: 'Future of intention -мақ/-мек',
    cond: 'Conditional -са/-се', imp: 'Imperative',
    nom: 'Nominative: who? what?', gen: 'Genitive: whose? (-ның/-дың/-тың)', dat: 'Dative: where to? to whom? (-ға/-қа/-на)',
    acc: 'Accusative: whom? what? (-ны/-ды/-ты)', loc: 'Locative: where? (-да/-та/-нда)', abl: 'Ablative: where from? (-дан/-тан/-нан)',
    ins: 'Instrumental: with whom? with what? (-мен/-бен/-пен)',
    sgCol: 'sg.', plCol: 'pl.', poss: 'Possessive (sg.)', pl: 'Plural',
    possPersons: ['менің', 'сенің', 'сіздің', 'оның', 'біздің'],
    persons: ['мен', 'сен', 'сіз', 'ол', 'біз', 'сендер'], impPersons: ['мен', 'сен', 'сіз', 'ол', 'біз', 'сендер'],
    personRu: ['I', 'you', 'you (polite)', 'he/she', 'we', 'you (pl.)'],
    lvWord: 'word', lvForm: 'form', lvTable: 'table', lvDecl: 'forms',
    trainForm: 'Type the form', trainTable: 'All persons', trainDecl: 'Noun forms',
    trainFormThis: 'Type the form', trainTableThis: 'All persons', trainDeclThis: 'Practise forms',
    search: 'Search: Kazakh or Russian word', nVerbs: (n) => `${n} verbs`, nNouns: (n) => `${n} nouns`,
    open: (n, all) => `Open tenses: ${n} of ${all}. New ones open as you read grammar topics on the verb or pass a level test.`,
    openNoun: (n, all) => `Open form groups: ${n} of ${all}. New ones open with the grammar topics on the plural, the cases and possession.`,
    openNone: 'The forms open once you read the grammar topic “Present progressive -ып жатыр”.',
    openNoneNoun: 'The forms open with the grammar topics “The plural” and “Genitive and accusative”.',
    cap: (n) => `Highest exercise level now: ${n} of 15 — it grows with the topics you read.`,
    notStudied: 'topic not read', showAll: (n) => `Show ${n} more`, hideAll: 'Hide unread',
    check: 'Check', next: 'Next', done: 'Done', again: 'Again', back: 'Back to the list', dontKnow: 'Don’t know',
    right: 'Correct', wrong: 'Correct answer:', result: (a, b) => `${a} of ${b} correct`, levelNow: (l) => `Level: ${l}`,
    noWords: 'No words to practise yet: start learning words and they will appear here.',
    noOpen: 'Read the grammar topics first — then the forms open for practice.',
    writeForm: (label) => `Type: ${label}`, fillAll: 'Type all the forms', gfTitle: 'How the forms are built',
    hint: 'The forms follow the rules of vowel harmony and consonant alternation (кітап → кітабым); some words have exceptions. If a form is wrong, tap ⚑.',
  },
};
export function tx(key, ...args) {
  const l = getLang();
  const d = TX[l] || TX.ru;
  const v = d[key] ?? TX.ru[key] ?? key;
  return typeof v === 'function' ? v(...args) : v;
}

// ---------------------------------------------------------------- какие формы открыты (по темам грамматики)
// Темы казахской грамматики: 6 множественное число, 7 ілік и табыс, 8 барыс, жатыс, шығыс, 9 көмектес,
// 10 принадлежность; 12 -ып жатыр, 13 -а/-е/-й, 14 отрицание, 15 -ды, 16 -ған, 17 будущее, 18 повелительное, 20 условное.
// Те же номера — в базе (base/kazakh/20261108090000_kazakh_forms.sql).
export const VERB_TOPIC = { pres: 12, aor: 13, neg: 14, past: 15, perf: 16, fut: 17, imp: 18, cond: 20 };
export const TENSES = ['pres', 'aor', 'neg', 'past', 'perf', 'fut', 'imp', 'cond'];
export const NOUN_TOPIC = { pl: 6, case1: 7, case2: 8, case3: 9, poss: 10 };
export const CASES = ['nom', 'gen', 'dat', 'acc', 'loc', 'abl', 'ins'];
// группа падежа — тема, с которой он открывается (атау открыт всегда)
export const CASE_GROUP = { nom: null, gen: 'case1', acc: 'case1', dat: 'case2', loc: 'case2', abl: 'case2', ins: 'case3' };

function passed(state) {
  return new Set((state && Array.isArray(state.grammar) ? state.grammar : []).map(Number));
}
export function openVerbForms(state) {
  const p = passed(state);
  return new Set(TENSES.filter((k) => p.has(VERB_TOPIC[k])));
}
export function openNounForms(state) {
  const p = passed(state);
  return new Set(Object.keys(NOUN_TOPIC).filter((k) => p.has(NOUN_TOPIC[k])));
}
export const caseOpen = (open, c) => !open || CASE_GROUP[c] === null || open.has(CASE_GROUP[c]);

// ---------------------------------------------------------------- глагол
export const personsOf = (key) => (key === 'imp' ? tx('impPersons') : tx('persons'));

// подпись над таблицей: словарная форма на -у и основа
export function verbType(v) {
  return v && v.inf ? `${v.inf} · ${v.stem}-` : '';
}

// строки таблицы глагола: [{key, label, forms:[{p, f}]}]
export function verbRows(m) {
  const v = m && m.v;
  if (!v) return [];
  return TENSES.filter((k) => Array.isArray(v[k])).map((k) => ({
    key: k, label: tx(k), forms: v[k].map((f, i) => ({ p: personsOf(k)[i], f })),
  }));
}
// одна форма: 'pres.0' → {label, form}
export function verbSlot(v, slot) {
  const [k, i] = slot.split('.');
  const n = Number(i);
  return { label: `${tx(k)} · ${personsOf(k)[n]}`, short: personsOf(k)[n], form: v[k][n] };
}

// ---------------------------------------------------------------- существительное
export function nounRows(m) {
  const n = m && m.n;
  if (!n) return [];
  return CASES.map((c, i) => ({ key: c, label: tx(c), sg: n.sg[i], pl: n.pl[i] }));
}
export function nounSlot(n, slot) {
  const [k, i] = slot.split('.');
  const x = Number(i);
  if (k === 'sg') return { label: `${tx(CASES[x])} · ${tx('sgCol')}`, form: n.sg[x] };
  if (k === 'pl') return { label: `${tx(CASES[x])} · ${tx('plCol')}`, form: n.pl[x] };
  return { label: `${tx('poss')} · ${tx('possPersons')[x]}`, form: n.poss[x] };
}
// какие ячейки существительного можно тренировать при открытых темах
export function nounSlots(open) {
  const out = [];
  CASES.forEach((c, i) => {
    if (i === 0 || !caseOpen(open, c)) return;
    out.push(`sg.${i}`);
  });
  if (open.has('pl')) {
    out.push('pl.0');
    CASES.forEach((c, i) => { if (i > 0 && caseOpen(open, c)) out.push(`pl.${i}`); });
  }
  if (open.has('poss')) for (let i = 0; i < 5; i++) out.push(`poss.${i}`);
  return out;
}

// ---------------------------------------------------------------- проверка ответа
// по-казахски: регистр не важен, ё = е, лишние пробелы и знаки не важны; можно написать с личным местоимением:
// «мен жазамын» = «жазамын». Если в таблице несколько вариантов (через « / ») — верен любой.
const PRON = /^(мен|сен|сіз|ол|біз|сендер|сіздер|олар|менің|сенің|сіздің|оның|біздің)\s+/;
const norm = (s) => keyUz(s).replace(PRON, '');
export function formOk(answer, correct) {
  const a = norm(answer);
  return Boolean(a) && String(correct || '').split(' / ').some((c) => norm(c) && norm(c) === a);
}
