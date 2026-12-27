// Письменность финского (латиница + ä, ö; å — в шведских именах): буквы, плитки, типичные ошибки, падежные окончания,
// алфавит словаря.

// ---------------------------------------------------------------- буквы и плитки
// Плитки: каждая буква отдельно (ä, ö, å — отдельные буквы алфавита; долгие гласные и согласные — две плитки).
export function mergeTile() { return false; }
export const HAS_LETTER = /[a-zA-ZåäöÅÄÖéÉüÜšŠžŽ]/;
export const isLetterTile = (t) => !t.space && /^[a-zA-ZåäöÅÄÖéÉüÜšŠžŽ]$/.test(t.ch);
export function tileBase(ch) { return String(ch || ''); }
export function tileTail() { return ''; }
export const GUESS_WORD = /^[a-zA-ZåäöÅÄÖ-]+$/;
export const FILWORD_CELL = /^[a-zA-ZåäöÅÄÖ]+$/;
export const cleanWord = (w) => w.replace(/[.,!?;:«»"“”–—()]/g, '');

// ---------------------------------------------------------------- «Найди ошибку»
// Реалистичные замены одной буквы (типичные ошибки изучающих): ä↔a↔e, ö↔o, y↔u↔i, двойная ↔ одинарная (через k/t/p),
// глухая ↔ звонкая (k↔g, t↔d, p↔b)
export const SUBS = {
  ä: ['a', 'e'], a: ['ä'], e: ['ä', 'i'], ö: ['o', 'e'], o: ['ö', 'u'], y: ['u', 'i'], u: ['y', 'o'], i: ['e', 'y'],
  k: ['g'], g: ['k'], t: ['d'], d: ['t'], p: ['b'], b: ['p'], v: ['w'], s: ['z'], h: ['k'],
};

// ---------------------------------------------------------------- глагол
// Подстановка основы глагола в упражнении «Пропуск» не используется: формы финского глагола строятся от основы
// с чередованием ступеней (antaa → annan), и варианты из чужих основ дали бы несуществующие слова.
export const isInfinitive = () => false;
export const verbStem = (uz) => uz;

// ---------------------------------------------------------------- падежные окончания («Выберите окончание»)
// Окончание ищется сразу после слова словаря в примере (talo + ssa). Берутся только основы на гласную, к которым
// окончание прибавляется без изменений; неверные варианты — другие падежи с той же гармонией гласных:
// talo → talossa, talosta, talolla, talolta, talolle, talona, taloksi, talon, taloon / taloa.
const harmonyBack = (s) => {
  for (const ch of [...s].reverse()) {
    if ('aou'.includes(ch)) return true;
    if ('äöy'.includes(ch)) return false;
  }
  return false;
};
const VOW = 'aeiouyäö';
function endings(stem) {
  const s = String(stem || '').toLowerCase();
  const back = harmonyBack(s);
  const a = back ? 'a' : 'ä';
  const last = s.slice(-1);
  const long = s.length >= 2 && VOW.includes(s.slice(-2, -1)) && VOW.includes(last);
  return {
    ine: `ss${a}`, ela: `st${a}`, ade: `ll${a}`, abl: `lt${a}`, all: 'lle', ess: `n${a}`, transl: 'ksi', gen: 'n',
    ill: long ? `h${last}n` : `${last}n`, part: long ? `t${a}` : a,
  };
}
const SUFFIX_GROUP = {};
for (const a of ['a', 'ä']) {
  Object.assign(SUFFIX_GROUP, { [`ss${a}`]: 'ine', [`st${a}`]: 'ela', [`ll${a}`]: 'ade', [`lt${a}`]: 'abl', [`n${a}`]: 'ess', [`t${a}`]: 'part', [a]: 'part' });
}
Object.assign(SUFFIX_GROUP, { lle: 'all', ksi: 'transl', n: 'gen' });
for (const v of VOW) { SUFFIX_GROUP[`${v}n`] = 'ill'; SUFFIX_GROUP[`h${v}n`] = 'ill'; }
export const SUFFIX = {
  re: /^([a-zäö]+)/,
  group: SUFFIX_GROUP,
  // основа на гласную, окончание — то, что даёт правило для этой основы (иначе это не падежное окончание)
  stemOk: (stem) => /[aeiouyäö]$/i.test(stem) && stem.length >= 2,
  pool: (suffix, stem = '') => {
    const set = Object.values(endings(stem || 'talo'));
    return set.includes(suffix) ? set : [];
  },
};

// ---------------------------------------------------------------- словарь
// Финский алфавит: латиница + å, ä, ö в конце (b, c, f, q, w, x, z, š, ž — в заимствованиях)
export const ALPHABET = ['a', 'b', 'c', 'd', 'e', 'f', 'g', 'h', 'i', 'j', 'k', 'l', 'm', 'n', 'o', 'p', 'q', 'r', 's', 't', 'u', 'v', 'w',
  'x', 'y', 'z', 'å', 'ä', 'ö'];
export const COLLATE = 'fi';
export const FIRST_LETTER = /[a-zåäö]/;

// ---------------------------------------------------------------- игра «Угадай слово»: клавиши
export const GUESS_KEYS = ['a', 'b', 'c', 'd', 'e', 'f', 'g', 'h', 'i', 'j', 'k', 'l', 'm', 'n', 'o', 'p', 'q', 'r', 's', 't', 'u', 'v', 'w',
  'x', 'y', 'z', 'å', 'ä', 'ö'];
