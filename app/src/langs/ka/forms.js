// Формы грузинских слов: тексты разделов «Формы глагола» и «Формы существительного», строки таблиц, проверка ответов.
// Сами формы приходят из базы (words.morph):
//   глагол  {v: {pres[6], fut[6], aor[6], imp[2], opt[6], perf[6]}} — data/ka/verbs.json;
//           лица: მე, შენ, ის, ჩვენ, თქვენ, ისინი; imp: შენ, თქვენ
//   сущ.    {n: {sg[7], pl[7], post[5]}} — scripts/langs/ka/ka_forms.py; падежи: სახელობითი, მოთხრობითი, მიცემითი,
//           ნათესაობითი, მოქმედებითი, ვითარებითი, წოდებითი; post — ед. ч. с послелогами -ში, -ზე, -თან, -დან, -თვის
//   Вариантные формы — через « / »: верна любая.
import { getLang } from '../i18n.js';

// ---------------------------------------------------------------- тексты (ru / ka / en)
const TX = {
  ru: {
    conjTitle: 'Формы глагола', conjSub: 'Времена и наклонения глаголов словаря по лицам. Уровни упражнений — свои у каждого глагола.',
    declTitle: 'Формы существительного', declSub: 'Семь падежей в единственном и множественном числе и формы с послелогами каждого существительного словаря.',
    pres: 'Настоящее время (აწმყო)', fut: 'Будущее время (მყოფადი)', aor: 'Аорист — прошедшее законченное (წყვეტილი)',
    imp: 'Повелительное наклонение (ბრძანებითი)', opt: 'Оптатив — сослагательное (II კავშირებითი)', perf: 'Перфект — «оказывается, сделал» (თურმეობითი)',
    nom: 'Именительный (სახელობითი): кто? что?', erg: 'Эргатив (მოთხრობითი): кто сделал? (-მა, -მ)',
    dat: 'Дательный (მიცემითი): кому? кого? (-ს)', gen: 'Родительный (ნათესაობითი): чей? (-ის)',
    ins: 'Творительный (მოქმედებითი): чем? (-ით)', adv: 'Обстоятельственный (ვითარებითი): кем? как? (-ად)',
    voc: 'Звательный (წოდებითი): обращение (-ო)',
    sgCol: 'ед. ч.', plCol: 'мн. ч.', post: 'С послелогами (ед. ч.)', pl: 'Множественное число',
    postLabels: ['-ში в', '-ზე на, о', '-თან у, возле', '-დან из, от', '-თვის для'],
    persons: ['მე', 'შენ', 'ის', 'ჩვენ', 'თქვენ', 'ისინი'], impPersons: ['შენ', 'თქვენ'],
    personRu: ['я', 'ты', 'он, она', 'мы', 'вы', 'они'],
    lvWord: 'слово', lvForm: 'форма', lvTable: 'таблица', lvDecl: 'формы',
    trainForm: 'Напишите форму', trainTable: 'Все лица', trainDecl: 'Формы существительных',
    trainFormThis: 'Напишите форму', trainTableThis: 'Все лица', trainDeclThis: 'Тренировать формы',
    search: 'Поиск: грузинское или русское слово', nVerbs: (n) => `${n} гл.`, nNouns: (n) => `${n} сущ.`,
    open: (n, all) => `Открыто времён: ${n} из ${all}. Новые открываются, когда вы читаете темы грамматики о глаголе или сдаёте тест уровня.`,
    openNoun: (n, all) => `Открыто групп форм: ${n} из ${all}. Новые открываются с темами грамматики о множественном числе, падежах и послелогах.`,
    openNone: 'Формы откроются, когда вы прочитаете тему грамматики «Настоящее время».',
    openNoneNoun: 'Формы откроются с темами грамматики «Множественное число» и «Эргатив и дательный падеж».',
    cap: (n) => `Максимальный уровень упражнений сейчас: ${n} из 15 — растёт с пройденными темами.`,
    notStudied: 'тема не пройдена', showAll: (n) => `Показать ещё ${n}`, hideAll: 'Скрыть непройденные',
    check: 'Проверить', next: 'Далее', done: 'Готово', again: 'Ещё раз', back: 'К списку', dontKnow: 'Не знаю',
    right: 'Верно', wrong: 'Правильно:', result: (a, b) => `Верно ${a} из ${b}`, levelNow: (l) => `Уровень: ${l}`,
    noWords: 'Пока нет слов для тренировки: начните учить слова — и они появятся здесь.',
    noOpen: 'Сначала прочитайте темы грамматики — формы откроются для тренировки.',
    writeForm: (label) => `Напишите: ${label}`, fillAll: 'Напишите все формы', gfTitle: 'Как образуется',
    hint: 'Формы построены по правилам склонения; у части слов основа сокращается (მეგობარი → მეგობრის) или есть исключения. Если форма неверна, нажмите ⚑.',
  },
  ka: {
    conjTitle: 'ზმნის ფორმები', conjSub: 'ლექსიკონის ზმნების მწკრივები პირების მიხედვით. თითოეულ ზმნას თავისი სავარჯიშოს დონეები აქვს.',
    declTitle: 'არსებითი სახელის ფორმები', declSub: 'ლექსიკონის ყოველი არსებითი სახელის შვიდი ბრუნვა მხოლობით და მრავლობით რიცხვში და თანდებულიანი ფორმები.',
    pres: 'აწმყო', fut: 'მყოფადი', aor: 'წყვეტილი', imp: 'ბრძანებითი', opt: 'II კავშირებითი', perf: 'I თურმეობითი',
    nom: 'სახელობითი', erg: 'მოთხრობითი (-მა, -მ)', dat: 'მიცემითი (-ს)', gen: 'ნათესაობითი (-ის)', ins: 'მოქმედებითი (-ით)',
    adv: 'ვითარებითი (-ად)', voc: 'წოდებითი (-ო)',
    sgCol: 'მხოლობითი', plCol: 'მრავლობითი', post: 'თანდებულიანი ფორმები (მხოლ.)', pl: 'მრავლობითი რიცხვი',
    postLabels: ['-ში', '-ზე', '-თან', '-დან', '-თვის'],
    persons: ['მე', 'შენ', 'ის', 'ჩვენ', 'თქვენ', 'ისინი'], impPersons: ['შენ', 'თქვენ'],
    personRu: ['', '', '', '', '', ''],
    lvWord: 'სიტყვა', lvForm: 'ფორმა', lvTable: 'ცხრილი', lvDecl: 'ფორმები',
    trainForm: 'დაწერეთ ფორმა', trainTable: 'ყველა პირი', trainDecl: 'არსებითი სახელის ფორმები',
    trainFormThis: 'დაწერეთ ფორმა', trainTableThis: 'ყველა პირი', trainDeclThis: 'ფორმების ვარჯიში',
    search: 'ძიება: ქართული ან რუსული სიტყვა', nVerbs: (n) => `${n} ზმნა`, nNouns: (n) => `${n} არსებითი`,
    open: (n, all) => `გახსნილი მწკრივები: ${n} / ${all}. ახლები იხსნება, როცა ზმნის გრამატიკულ თემებს კითხულობთ ან დონის ტესტს აბარებთ.`,
    openNoun: (n, all) => `გახსნილი ფორმების ჯგუფები: ${n} / ${all}. ახლები იხსნება მრავლობითი რიცხვის, ბრუნვებისა და თანდებულების თემებთან ერთად.`,
    openNone: 'ფორმები გაიხსნება, როცა წაიკითხავთ გრამატიკულ თემას „აწმყო“.',
    openNoneNoun: 'ფორმები გაიხსნება თემებთან „მრავლობითი რიცხვი“ და „მოთხრობითი და მიცემითი ბრუნვა“.',
    cap: (n) => `სავარჯიშოების უმაღლესი დონე ახლა: ${n} / 15 — იზრდება წაკითხული თემების მიხედვით.`,
    notStudied: 'თემა არ არის წაკითხული', showAll: (n) => `კიდევ ${n}`, hideAll: 'წაუკითხავის დამალვა',
    check: 'შემოწმება', next: 'შემდეგი', done: 'მზადაა', again: 'კიდევ ერთხელ', back: 'სიაში', dontKnow: 'არ ვიცი',
    right: 'სწორია', wrong: 'სწორი პასუხი:', result: (a, b) => `სწორია ${a} / ${b}`, levelNow: (l) => `დონე: ${l}`,
    noWords: 'სავარჯიშო სიტყვები ჯერ არ არის: დაიწყეთ სიტყვების სწავლა და ისინი აქ გამოჩნდება.',
    noOpen: 'ჯერ წაიკითხეთ გრამატიკული თემები — ფორმები ვარჯიშისთვის გაიხსნება.',
    writeForm: (label) => `დაწერეთ: ${label}`, fillAll: 'დაწერეთ ყველა ფორმა', gfTitle: 'როგორ იწარმოება',
    hint: 'ფორმები ბრუნების წესებით არის აგებული; ზოგ სიტყვაში ფუძე იკვეცება (მეგობარი → მეგობრის) ან გამონაკლისია. თუ ფორმა არასწორია, დააჭირეთ ⚑.',
  },
  en: {
    conjTitle: 'Verb forms', conjSub: 'Tenses and moods of the dictionary verbs, by person. Each verb has its own exercise levels.',
    declTitle: 'Noun forms', declSub: 'The seven cases in the singular and plural and the forms with postpositions of every noun in the dictionary.',
    pres: 'Present (აწმყო)', fut: 'Future (მყოფადი)', aor: 'Aorist — completed past (წყვეტილი)', imp: 'Imperative',
    opt: 'Optative — subjunctive (II კავშირებითი)', perf: 'Perfect — “apparently did” (თურმეობითი)',
    nom: 'Nominative: who? what?', erg: 'Ergative: who did it? (-მა, -მ)', dat: 'Dative: to whom? whom? (-ს)',
    gen: 'Genitive: whose? (-ის)', ins: 'Instrumental: with what? (-ით)', adv: 'Adverbial: as what? how? (-ად)',
    voc: 'Vocative: addressing (-ო)',
    sgCol: 'sg.', plCol: 'pl.', post: 'With postpositions (sg.)', pl: 'Plural',
    postLabels: ['-ში in', '-ზე on, about', '-თან at, near', '-დან from', '-თვის for'],
    persons: ['მე', 'შენ', 'ის', 'ჩვენ', 'თქვენ', 'ისინი'], impPersons: ['შენ', 'თქვენ'],
    personRu: ['I', 'you', 'he/she', 'we', 'you (pl.)', 'they'],
    lvWord: 'word', lvForm: 'form', lvTable: 'table', lvDecl: 'forms',
    trainForm: 'Type the form', trainTable: 'All persons', trainDecl: 'Noun forms',
    trainFormThis: 'Type the form', trainTableThis: 'All persons', trainDeclThis: 'Practise forms',
    search: 'Search: Georgian or Russian word', nVerbs: (n) => `${n} verbs`, nNouns: (n) => `${n} nouns`,
    open: (n, all) => `Open tenses: ${n} of ${all}. New ones open as you read grammar topics on the verb or pass a level test.`,
    openNoun: (n, all) => `Open form groups: ${n} of ${all}. New ones open with the grammar topics on the plural, the cases and postpositions.`,
    openNone: 'The forms open once you read the grammar topic “The present tense”.',
    openNoneNoun: 'The forms open with the grammar topics “The plural” and “Ergative and dative cases”.',
    cap: (n) => `Highest exercise level now: ${n} of 15 — it grows with the topics you read.`,
    notStudied: 'topic not read', showAll: (n) => `Show ${n} more`, hideAll: 'Hide unread',
    check: 'Check', next: 'Next', done: 'Done', again: 'Again', back: 'Back to the list', dontKnow: 'Don’t know',
    right: 'Correct', wrong: 'Correct answer:', result: (a, b) => `${a} of ${b} correct`, levelNow: (l) => `Level: ${l}`,
    noWords: 'No words to practise yet: start learning words and they will appear here.',
    noOpen: 'Read the grammar topics first — then the forms open for practice.',
    writeForm: (label) => `Type: ${label}`, fillAll: 'Type all the forms', gfTitle: 'How the forms are built',
    hint: 'The forms follow the declension rules; some stems lose a vowel (მეგობარი → მეგობრის) or are exceptions. If a form is wrong, tap ⚑.',
  },
};
export function tx(key, ...args) {
  const l = getLang();
  const d = TX[l] || TX.ru;
  const v = d[key] ?? TX.ru[key] ?? key;
  return typeof v === 'function' ? v(...args) : v;
}

// ---------------------------------------------------------------- какие формы открыты (по темам грамматики)
// Темы грузинской грамматики: 5 множественное число, 6 эргатив и дательный, 7 остальные падежи, 8 послелоги,
// 14 настоящее время, 17 будущее время, 19 аорист, 20 повелительное наклонение, 21 оптатив, 22 перфект.
export const VERB_TOPIC = { pres: 14, fut: 17, aor: 19, imp: 20, opt: 21, perf: 22 };
export const TENSES = ['pres', 'fut', 'aor', 'imp', 'opt', 'perf'];
export const NOUN_TOPIC = { pl: 5, case1: 6, case2: 7, post: 8 };
export const CASES = ['nom', 'erg', 'dat', 'gen', 'ins', 'adv', 'voc'];
// группа падежа — тема, с которой он открывается (именительный открыт всегда)
export const CASE_GROUP = { nom: null, erg: 'case1', dat: 'case1', gen: 'case2', ins: 'case2', adv: 'case2', voc: 'case2' };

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

// подпись над таблицей: масдар (словарная форма)
export function verbType(v) {
  return v && v.masdar ? v.masdar : '';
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
  return { label: `${tx('post')} · ${tx('postLabels')[x]}`, form: n.post[x] };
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
  if (open.has('post')) for (let i = 0; i < 5; i++) out.push(`post.${i}`);
  return out;
}

// ---------------------------------------------------------------- проверка ответа
// по-грузински: мтаврули = мхедрули, лишние пробелы и знаки не важны; можно написать с личным местоимением:
// «მე ვწერ» = «ვწერ». Если в таблице несколько вариантов (через « / ») — верен любой.
const PRON = /^(მე|შენ|ის|იგი|ჩვენ|თქვენ|ისინი)\s+/;
const mkh = (s) => [...s].map((ch) => { const c = ch.codePointAt(0); return c >= 0x1C90 && c <= 0x1CBA ? String.fromCodePoint(c - 0x1C90 + 0x10D0) : ch; }).join('');
const norm = (s) => mkh(String(s || '').normalize('NFC')).replace(/[!.?,«»„“"]/g, '').replace(/\s+/g, ' ').trim().replace(PRON, '');
export function formOk(answer, correct) {
  const a = norm(answer);
  return Boolean(a) && String(correct || '').split(' / ').some((c) => norm(c) && norm(c) === a);
}
