// Формы финских слов: тексты разделов «Формы глагола» и «Формы существительного», строки таблиц, проверка ответов.
// Сами формы приходят из базы (words.morph, собраны из data/fi/forms.json — scripts/langs/fi/fi_forms.py):
//   глагол  {v: {inf, type, pres[6], neg[6], past[6], perf[6], cond[6], imp[4], pass[2], ptc}}
//           лица: minä, sinä, hän, me, te, he; imp: (sinä), (te), älä …, älkää …; pass: настоящее, прошедшее
//   сущ.    {n: {sg[11], pl[11], poss[6]}} — падежи: nominatiivi, genetiivi, partitiivi, inessiivi, elatiivi, illatiivi,
//           adessiivi, ablatiivi, allatiivi, essiivi, translatiivi; poss: -ni, -si, -nsa, -mme, -nne, -nsa
//   Вариантные формы — через « / » (omenoiden / omenojen): верна любая.
import { getLang } from '../i18n.js';

// ---------------------------------------------------------------- тексты (ru / fi / en)
const TX = {
  ru: {
    conjTitle: 'Формы глагола', conjSub: 'Времена и наклонения каждого глагола словаря по лицам. Уровни упражнений — свои у каждого глагола.',
    declTitle: 'Формы существительного', declSub: 'Падежи в единственном и множественном числе и притяжательные формы каждого существительного словаря.',
    inf: 'Инфинитив', pres: 'Настоящее время (preesens)', neg: 'Отрицание (en, et, ei…)', past: 'Прошедшее время (imperfekti)',
    perf: 'Перфект (olen + -nut)', cond: 'Кондиционал -isi- (бы)', imp: 'Повелительное (imperatiivi)', pass: 'Пассив (passiivi)',
    nom: 'Номинатив (кто? что?)', gen: 'Генитив (чей?)', part: 'Партитив (часть, сколько?)', ine: 'Инессив (где? в чём?)',
    ela: 'Элатив (откуда? из чего?)', ill: 'Иллатив (куда? во что?)', ade: 'Адессив (где? на чём? у кого?)',
    abl: 'Аблатив (откуда? с чего? от кого?)', all: 'Аллатив (куда? на что? кому?)', ess: 'Эссив (кем? в качестве)',
    transl: 'Транслатив (кем стать? во что?)', sgCol: 'ед. ч.', plCol: 'мн. ч.', poss: 'Притяжательные суффиксы', pl: 'Множественное число',
    persons: ['minä', 'sinä', 'hän', 'me', 'te', 'he'], impPersons: ['sinä', 'te', 'älä …', 'älkää …'],
    passPersons: ['нынче (preesens)', 'раньше (imperfekti)'],
    possPersons: ['minun', 'sinun', 'hänen', 'meidän', 'teidän', 'heidän'],
    personRu: ['я', 'ты', 'он, она', 'мы', 'вы', 'они'],
    vtype: (n) => `${n}-й тип спряжения`,
    lvWord: 'слово', lvForm: 'форма', lvTable: 'таблица', lvDecl: 'формы',
    trainForm: 'Напишите форму', trainTable: 'Все лица', trainDecl: 'Формы существительных',
    trainFormThis: 'Напишите форму', trainTableThis: 'Все лица', trainDeclThis: 'Тренировать формы',
    search: 'Поиск: финское или русское слово', nVerbs: (n) => `${n} гл.`, nNouns: (n) => `${n} сущ.`,
    open: (n, all) => `Открыто времён: ${n} из ${all}. Новые открываются, когда вы читаете темы грамматики о глаголе или сдаёте тест уровня.`,
    openNoun: (n, all) => `Открыто групп форм: ${n} из ${all}. Новые открываются с темами грамматики о множественном числе, партитиве, генитиве, местных падежах, притяжательных суффиксах, эссиве и транслативе.`,
    openNone: 'Формы откроются, когда вы прочитаете тему грамматики «Настоящее время и типы глаголов».',
    openNoneNoun: 'Формы откроются с темами грамматики «Множественное число» и «Партитив».',
    cap: (n) => `Максимальный уровень упражнений сейчас: ${n} из 15 — растёт с пройденными темами.`,
    notStudied: 'тема не пройдена', showAll: (n) => `Показать ещё ${n}`, hideAll: 'Скрыть непройденные',
    check: 'Проверить', next: 'Далее', done: 'Готово', again: 'Ещё раз', back: 'К списку', dontKnow: 'Не знаю',
    right: 'Верно', wrong: 'Правильно:', result: (a, b) => `Верно ${a} из ${b}`, levelNow: (l) => `Уровень: ${l}`,
    noWords: 'Пока нет слов для тренировки: начните учить слова — и они появятся здесь.',
    noOpen: 'Сначала прочитайте темы грамматики — формы откроются для тренировки.',
    writeForm: (label) => `Напишите: ${label}`, fillAll: 'Напишите все формы', gfTitle: 'Как образуется',
    hint: 'Формы построены по типам склонения и спряжения; у части слов есть варианты (через « / ») и исключения. Если форма неверна, нажмите ⚑.',
  },
  fi: {
    conjTitle: 'Verbin taivutus', conjSub: 'Sanaston jokaisen verbin aikamuodot ja tapaluokat persoonittain. Jokaisella verbillä on omat harjoitustasonsa.',
    declTitle: 'Substantiivin taivutus', declSub: 'Sanaston jokaisen substantiivin sijamuodot yksikössä ja monikossa sekä omistusliitteet.',
    inf: 'Perusmuoto', pres: 'Preesens', neg: 'Kielteinen preesens (en, et, ei…)', past: 'Imperfekti',
    perf: 'Perfekti (olen + -nut)', cond: 'Konditionaali -isi-', imp: 'Imperatiivi', pass: 'Passiivi',
    nom: 'Nominatiivi', gen: 'Genetiivi (-n)', part: 'Partitiivi (-a, -ta)', ine: 'Inessiivi (-ssa)', ela: 'Elatiivi (-sta)',
    ill: 'Illatiivi (-Vn, -hVn, -seen)', ade: 'Adessiivi (-lla)', abl: 'Ablatiivi (-lta)', all: 'Allatiivi (-lle)',
    ess: 'Essiivi (-na)', transl: 'Translatiivi (-ksi)', sgCol: 'yksikkö', plCol: 'monikko', poss: 'Omistusliitteet', pl: 'Monikko',
    persons: ['minä', 'sinä', 'hän', 'me', 'te', 'he'], impPersons: ['sinä', 'te', 'älä …', 'älkää …'],
    passPersons: ['preesens', 'imperfekti'],
    possPersons: ['minun', 'sinun', 'hänen', 'meidän', 'teidän', 'heidän'],
    personRu: ['', '', '', '', '', ''],
    vtype: (n) => `${n}. verbityyppi`,
    lvWord: 'sana', lvForm: 'muoto', lvTable: 'taulukko', lvDecl: 'muodot',
    trainForm: 'Kirjoita muoto', trainTable: 'Kaikki persoonat', trainDecl: 'Substantiivin muodot',
    trainFormThis: 'Kirjoita muoto', trainTableThis: 'Kaikki persoonat', trainDeclThis: 'Harjoittele muotoja',
    search: 'Haku: suomen- tai venäjänkielinen sana', nVerbs: (n) => `${n} verbiä`, nNouns: (n) => `${n} substantiivia`,
    open: (n, all) => `Avattuja aikamuotoja: ${n} / ${all}. Uusia avautuu, kun luet verbin kielioppiaiheita tai läpäiset tasokokeen.`,
    openNoun: (n, all) => `Avattuja muotoryhmiä: ${n} / ${all}. Uusia avautuu monikon, partitiivin, genetiivin, paikallissijojen, omistusliitteiden sekä essiivin ja translatiivin aiheiden myötä.`,
    openNone: 'Muodot avautuvat, kun luet kielioppiaiheen ”Preesens ja verbityypit”.',
    openNoneNoun: 'Muodot avautuvat aiheiden ”Monikko” ja ”Partitiivi” myötä.',
    cap: (n) => `Harjoitusten korkein taso nyt: ${n} / 15 — nousee luettujen aiheiden myötä.`,
    notStudied: 'aihetta ei ole luettu', showAll: (n) => `Näytä vielä ${n}`, hideAll: 'Piilota lukemattomat',
    check: 'Tarkista', next: 'Seuraava', done: 'Valmis', again: 'Uudelleen', back: 'Luetteloon', dontKnow: 'En tiedä',
    right: 'Oikein', wrong: 'Oikea vastaus:', result: (a, b) => `Oikein ${a} / ${b}`, levelNow: (l) => `Taso: ${l}`,
    noWords: 'Harjoiteltavia sanoja ei vielä ole: aloita sanojen opiskelu, niin ne näkyvät täällä.',
    noOpen: 'Lue ensin kielioppiaiheita — muodot avautuvat harjoiteltaviksi.',
    writeForm: (label) => `Kirjoita: ${label}`, fillAll: 'Kirjoita kaikki muodot', gfTitle: 'Miten muodostetaan',
    hint: 'Muodot on muodostettu taivutustyyppien mukaan; joillakin sanoilla on rinnakkaismuotoja (” / ”) ja poikkeuksia. Jos muoto on väärin, napauta ⚑.',
  },
  en: {
    conjTitle: 'Verb forms', conjSub: 'Tenses and moods of every verb in the dictionary, by person. Each verb has its own exercise levels.',
    declTitle: 'Noun forms', declSub: 'Cases in the singular and plural and possessive forms of every noun in the dictionary.',
    inf: 'Infinitive', pres: 'Present (preesens)', neg: 'Negative (en, et, ei…)', past: 'Past (imperfekti)',
    perf: 'Perfect (olen + -nut)', cond: 'Conditional -isi-', imp: 'Imperative', pass: 'Passive',
    nom: 'Nominative', gen: 'Genitive (-n)', part: 'Partitive (-a, -ta)', ine: 'Inessive (-ssa, in)', ela: 'Elative (-sta, out of)',
    ill: 'Illative (into)', ade: 'Adessive (-lla, on, at)', abl: 'Ablative (-lta, off, from)', all: 'Allative (-lle, onto, to)',
    ess: 'Essive (-na, as)', transl: 'Translative (-ksi, into, becoming)', sgCol: 'sg.', plCol: 'pl.', poss: 'Possessive suffixes', pl: 'Plural',
    persons: ['minä', 'sinä', 'hän', 'me', 'te', 'he'], impPersons: ['sinä', 'te', 'älä …', 'älkää …'],
    passPersons: ['present', 'past'],
    possPersons: ['minun', 'sinun', 'hänen', 'meidän', 'teidän', 'heidän'],
    personRu: ['I', 'you', 'he/she', 'we', 'you (pl.)', 'they'],
    vtype: (n) => `verb type ${n}`,
    lvWord: 'word', lvForm: 'form', lvTable: 'table', lvDecl: 'forms',
    trainForm: 'Type the form', trainTable: 'All persons', trainDecl: 'Noun forms',
    trainFormThis: 'Type the form', trainTableThis: 'All persons', trainDeclThis: 'Practise forms',
    search: 'Search: Finnish or Russian word', nVerbs: (n) => `${n} verbs`, nNouns: (n) => `${n} nouns`,
    open: (n, all) => `Open tenses: ${n} of ${all}. New ones open as you read grammar topics on the verb or pass a level test.`,
    openNoun: (n, all) => `Open form groups: ${n} of ${all}. New ones open with the grammar topics on the plural, partitive, genitive, local cases, possessive suffixes, essive and translative.`,
    openNone: 'The forms open once you read the grammar topic “Present tense and verb types”.',
    openNoneNoun: 'The forms open with the grammar topics “Plural” and “Partitive”.',
    cap: (n) => `Highest exercise level now: ${n} of 15 — it grows with the topics you read.`,
    notStudied: 'topic not read', showAll: (n) => `Show ${n} more`, hideAll: 'Hide unread',
    check: 'Check', next: 'Next', done: 'Done', again: 'Again', back: 'Back to the list', dontKnow: 'Don’t know',
    right: 'Correct', wrong: 'Correct answer:', result: (a, b) => `${a} of ${b} correct`, levelNow: (l) => `Level: ${l}`,
    noWords: 'No words to practise yet: start learning words and they will appear here.',
    noOpen: 'Read the grammar topics first — then the forms open for practice.',
    writeForm: (label) => `Type: ${label}`, fillAll: 'Type all the forms', gfTitle: 'How the forms are built',
    hint: 'The forms follow the declension and conjugation types; some words have variants (shown with “ / ”) and exceptions. If a form is wrong, tap ⚑.',
  },
};
export function tx(key, ...args) {
  const l = getLang();
  const d = TX[l] || TX.ru;
  const v = d[key] ?? TX.ru[key] ?? key;
  return typeof v === 'function' ? v(...args) : v;
}

// ---------------------------------------------------------------- какие формы открыты (по темам грамматики)
// Темы финской грамматики: 6 настоящее время, 7 отрицание, 9 множественное число, 10 партитив, 11 генитив,
// 12 внутренние местные падежи, 13 внешние местные падежи, 14 притяжательные суффиксы, 15 имперфект, 16 перфект,
// 17 императив, 18 кондиционал, 19 пассив, 20 эссив и транслатив.
export const VERB_TOPIC = { pres: 6, neg: 7, past: 15, perf: 16, imp: 17, cond: 18, pass: 19 };
export const TENSES = ['pres', 'neg', 'past', 'perf', 'imp', 'cond', 'pass'];
export const NOUN_TOPIC = { pl: 9, part: 10, gen: 11, inner: 12, outer: 13, poss: 14, esstr: 20 };
export const CASES = ['nom', 'gen', 'part', 'ine', 'ela', 'ill', 'ade', 'abl', 'all', 'ess', 'transl'];
// группа падежа — тема, с которой он открывается (именительный открыт всегда)
export const CASE_GROUP = { nom: null, gen: 'gen', part: 'part', ine: 'inner', ela: 'inner', ill: 'inner',
  ade: 'outer', abl: 'outer', all: 'outer', ess: 'esstr', transl: 'esstr' };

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
export const personsOf = (key) => (key === 'imp' ? tx('impPersons') : key === 'pass' ? tx('passPersons') : tx('persons'));

// тип спряжения (1–6): подпись над таблицей
export function verbType(v) {
  return v && v.type ? tx('vtype', v.type) : '';
}

// строки таблицы глагола: [{key, label, forms:[{p, f}]}]
export function verbRows(m) {
  const v = m && m.v;
  if (!v) return [];
  return [{ key: 'inf', label: tx('inf'), forms: [{ p: '', f: v.inf }] },
    ...TENSES.filter((k) => Array.isArray(v[k])).map((k) => ({
      key: k, label: tx(k), forms: v[k].map((f, i) => ({ p: personsOf(k)[i], f })),
    }))];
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
  if (open.has('poss')) for (let i = 0; i < 6; i++) out.push(`poss.${i}`);
  return out;
}

// ---------------------------------------------------------------- проверка ответа
// по-фински: регистр, лишние пробелы и знаки не важны; é = e, ü = y; можно написать с личным местоимением:
// «minä puhun» = «puhun». Если в таблице несколько вариантов (omenoiden / omenojen) — верен любой.
const PRON = /^(minä|sinä|hän|me|te|he|mä|sä|minun|sinun|hänen|meidän|teidän|heidän)\s+/;
const norm = (s) => String(s || '').normalize('NFC').toLowerCase().replace(/[éè]/g, 'e').replace(/ü/g, 'y')
  .replace(/[!.?,]/g, '').replace(/\s+/g, ' ').trim().replace(PRON, '');
export function formOk(answer, correct) {
  const a = norm(answer);
  return Boolean(a) && String(correct || '').split(' / ').some((c) => norm(c) && norm(c) === a);
}
