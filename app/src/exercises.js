// Генерация упражнений из карточки слова (её отдаёт start_session).
// Чистые функции без DOM — их легко проверить и переиспользовать в мобильном приложении.
import { keyRu, keyUz, wordCount, uzSame } from './lang/normalize.js';
import { picOf } from './pics/draw.js';
import { currentLook } from './look.js';
import { mergeTile, isLetterTile, tileBase, tileTail, SUBS, isInfinitive, verbStem, SUFFIX, COLLATE } from './lang/script.js';
import * as SCRIPT_ALL from './lang/script.js';   // splitWords — у языков без пробелов между словами (тайский)
// строчные/прописные — по правилам изучаемого языка (в турецком I ↔ ı, İ ↔ i); у остальных языков — как обычно
const lower = (s) => String(s).toLocaleLowerCase(COLLATE);
const upper = (s) => String(s).toLocaleUpperCase(COLLATE);

// Типы по уровню слова (см. документ: «Упражнения»): от узнавания к вспоминанию
export const TYPES_BY_LEVEL = [
  ['uz_ru_choice', 'pic_choice'],                                                    // 0 → 1
  ['ru_uz_choice', 'audio_choice', 'pic_choice'],                                    // 1 → 2
  ['letters', 'fill_choice', 'find_error', 'uz_ru_choice', 'sentence_choice', 'suffix_choice', 'pic_choice'],   // 2 → 3
  ['letters', 'fill_choice', 'find_error', 'ru_uz_choice', 'sentence_choice', 'sentence_build', 'suffix_choice'], // 3 → 4
  ['ru_uz_input', 'uz_ru_input', 'fill_input', 'dictation', 'letters', 'fix_error', 'sentence_build', 'audio_sentence'], // 4+
];

// Все виды — для режима «Тренировка»
export const ALL_TYPES = [...new Set(TYPES_BY_LEVEL.flat())];

export function typesForLevel(level) {
  return TYPES_BY_LEVEL[Math.min(Math.max(level, 0), TYPES_BY_LEVEL.length - 1)];
}

export function shuffle(arr, rnd = Math.random) {
  const a = arr.slice();
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(rnd() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

// Сначала варианты с тем же числом слов, что и верный ответ, затем самые близкие по длине
function sameLength(list, correct) {
  const n = wordCount(correct);
  list.sort((a, b) => Math.abs(wordCount(a) - n) - Math.abs(wordCount(b) - n));
  return list;
}

// Позиция верного ответа: не больше 2 раз подряд на одном месте
const recentPositions = [];
function placeCorrect(correct, wrong, rnd) {
  const all = shuffle([correct, ...wrong], rnd);
  let idx = all.indexOf(correct);
  const n = recentPositions.length;
  if (n >= 2 && recentPositions[n - 1] === idx && recentPositions[n - 2] === idx) {
    const swap = (idx + 1 + Math.floor(rnd() * (all.length - 1))) % all.length;
    [all[idx], all[swap]] = [all[swap], all[idx]];
    idx = swap;
  }
  recentPositions.push(idx);
  if (recentPositions.length > 10) recentPositions.shift();
  return { options: all, correctIndex: idx };
}

// ---------------------------------------------------------------- буквы
// Плитки слова: каждая буква алфавита — одна плитка; какие знаки склеиваются — правила языка (lang/script.js).
// Примеры в заданиях: короткие (до 3 слов) — всегда; длинные — только когда пользователь уже знает
// большую часть остальных слов предложения (сервер присылает ready). Старые данные без ready — по длине.
export function examplesFor(item) {
  const all = item.examples || [];
  const words = (e) => (e.nw != null ? e.nw : String(e.uz || '').split(/\s+/).filter(Boolean).length);
  return all.filter((e) => words(e) <= 3 || (e.ready != null ? e.ready : (item.level || 0) >= 7));
}

// Примеры на карточке нового слова — для знакомства, самые короткие
export function cardExamples(item, n = 3) {
  const words = (e) => String(e.uz || '').split(/\s+/).filter(Boolean).length;
  return (item.examples || []).slice().sort((a, b) => words(a) - words(b)).slice(0, n);
}

export function tilesOf(text) {
  const tiles = [];
  const chars = [...text];
  for (let i = 0; i < chars.length; i++) {
    const ch = chars[i];
    if (ch === ' ') { tiles.push({ space: true }); continue; }
    const last = tiles.length ? tiles[tiles.length - 1] : null;
    if (mergeTile(ch, last)) { last.ch += ch; continue; }
    tiles.push({ ch });
  }
  return tiles;
}


// ---------------------------------------------------------------- найди ошибку
// Реалистичные замены одной буквы — SUBS в lang/script.js
export function distort(word, forbiddenKeys = new Set(), rnd = Math.random) {
  const tiles = tilesOf(word);
  const candidates = [];
  tiles.forEach((t, i) => {
    if (t.space) return;
    const base = lower(tileBase(t.ch));
    const isUpper = t.ch[0] !== lower(t.ch[0]);
    for (const rep of SUBS[base] || []) candidates.push({ i, rep: isUpper ? upper(rep[0]) + rep.slice(1) : rep });
  });
  for (const c of shuffle(candidates, rnd)) {
    const wrongTiles = tiles.map((t, i) => (i === c.i ? { ch: c.rep + tileTail(t.ch) } : t));
    const text = wrongTiles.map((t) => (t.space ? ' ' : t.ch)).join('');
    const k = keyUz(text);
    if (k !== keyUz(word) && !forbiddenKeys.has(k)) return { tiles: wrongTiles, wrongIndex: c.i, text };
  }
  return null;
}

// ---------------------------------------------------------------- окончания и предложения
// Падежные окончания для «Выберите окончание» — SUFFIX в lang/script.js

// Предложение → «фишки»-слова без знаков препинания по краям; конечный знак показывается отдельно
export function chipsOf(sentence) {
  const text = String(sentence).trim();
  const endMatch = text.match(/[.!?…։]+$/);
  const end = endMatch ? endMatch[0] : '';
  const body = text.slice(0, text.length - end.length);
  const chips = (SCRIPT_ALL.splitWords ? SCRIPT_ALL.splitWords(body) : body.split(/\s+/))
    .map((w) => w.replace(/^[«"“(]+|[»"”),;:.!?՝։]+$/g, ''))
    .filter((w) => keyUz(w) !== '');
  return { chips, end };
}

// ---------------------------------------------------------------- построение упражнения
function firstUpper(s) { return s ? upper(s[0]) + s.slice(1) : s; }

function uniqueBy(list, keyFn, exclude) {
  const seen = new Set(exclude);
  const out = [];
  for (const x of list) {
    const k = keyFn(x);
    if (!k || seen.has(k)) continue;
    seen.add(k);
    out.push(x);
  }
  return out;
}


// Возвращает упражнение или null, если этот тип для слова построить нельзя
export function buildExercise(item, type, opts = {}) {
  const rnd = opts.rnd || Math.random;
  const audioOn = opts.audio !== false && item.audio_ok;
  const ds = item.distractors || [];
  const base = { type, wordId: item.id, word: item };

  switch (type) {
    case 'uz_ru_choice': {
      const wrong = uniqueBy(shuffle(ds, rnd), (d) => keyRu(d.ru), [keyRu(item.ru), ...item.accept_ru])
        .filter((d) => !d.ru.split(',').some((p) => item.accept_ru.includes(keyRu(p))))
        .map((d) => d.ru);
      // варианты той же длины, что и верный ответ (по числу слов)
      sameLength(wrong, item.ru);
      wrong.length = Math.min(wrong.length, 3);
      if (wrong.length < 3) return null;
      const { options, correctIndex } = placeCorrect(item.ru, wrong, rnd);
      return { ...base, target: 'ru', prompt: item.uz, promptKind: 'uz', audio: audioOn, options, correctIndex };
    }
    case 'pic_choice': {
      // «Выберите картинку»: слово → 4 картинки. Только при включённых картинках и если у слова и вариантов есть рисунок.
      if (!(opts.pics !== undefined ? opts.pics : currentLook().pics)) return null;   // картинки выключены — задания нет
      const key = picOf(item);
      if (!key) return null;
      const seen = new Set([key]);
      const wrong = [];
      for (const d of shuffle(ds, rnd)) {
        const k = picOf(d);
        if (!k || seen.has(k) || item.accept_ru.includes(keyRu(d.ru))) continue;
        seen.add(k); wrong.push(d);
        if (wrong.length === 3) break;
      }
      if (wrong.length < 3) return null;
      const { options, correctIndex } = placeCorrect(item.ru, wrong.map((d) => d.ru), rnd);
      const pics = options.map((o) => (o === item.ru ? key : picOf(wrong.find((d) => d.ru === o))));
      return { ...base, target: 'ru', prompt: item.uz, promptKind: 'uz', audio: audioOn, options, correctIndex, pics };
    }
    case 'ru_uz_choice':
    case 'audio_choice': {
      if (type === 'audio_choice' && !audioOn) return null;
      const wrong = uniqueBy(shuffle(ds, rnd), (d) => keyUz(d.uz), [item.uz_key || keyUz(item.uz), ...item.accept_uz])
        .map((d) => d.uz);
      sameLength(wrong, item.uz);
      wrong.length = Math.min(wrong.length, 3);
      if (wrong.length < 3) return null;
      const { options, correctIndex } = placeCorrect(item.uz, wrong, rnd);
      return { ...base, target: 'uz', prompt: type === 'audio_choice' ? null : item.ru,
               promptKind: type === 'audio_choice' ? 'audio' : 'ru', audio: audioOn, options, correctIndex };
    }
    case 'letters': {
      const tiles = tilesOf(item.uz);
      const letters = tiles.filter((t) => !t.space);
      if (letters.length < 3 || letters.length > 14 || !letters.every(isLetterTile)) return null;
      let bank = shuffle(letters.map((t) => t.ch), rnd);
      for (let k = 0; k < 5 && bank.join('') === letters.map((t) => t.ch).join(''); k++) bank = shuffle(bank, rnd);
      return { ...base, target: 'uz', prompt: item.ru, promptKind: 'ru', tiles, bank };
    }
    case 'fill_choice':
    case 'fill_input': {
      const exs = shuffle(examplesFor(item).filter((e) => e.blank_start !== null && e.blank_start !== undefined), rnd);
      const ex = exs[0];
      if (!ex) return null;
      const chars = [...ex.uz];
      const answer = chars.slice(ex.blank_start, ex.blank_start + ex.blank_len).join('');
      const before = chars.slice(0, ex.blank_start).join('');
      const after = chars.slice(ex.blank_start + ex.blank_len).join('');
      const fill = { before, after, ru: ex.ru, example: { word_id: ex.word_id, n: ex.n }, exampleAudio: ex.audio_ok };
      if (type === 'fill_input') return { ...base, target: 'blank', ...fill, answer };
      const cap = ex.blank_start === 0;
      const isStem = keyUz(answer) !== keyUz(item.uz);
      let pool = ds.map((d) => d.uz).filter((u) => !u.includes(' '));
      if (isStem) pool = pool.filter(isInfinitive).map(verbStem);
      const wrong = uniqueBy(shuffle(pool, rnd), keyUz, [keyUz(answer)])
        .filter((u) => keyUz(u).length >= 2).slice(0, 3)
        .map((u) => (cap ? firstUpper(u) : lower(u)));
      if (wrong.length < 3) return null;
      const { options, correctIndex } = placeCorrect(answer, wrong, rnd);
      return { ...base, target: 'blank', ...fill, answer, options, correctIndex };
    }
    case 'find_error': {
      if (item.uz.length < 3) return null;
      const forbidden = new Set(ds.map((d) => keyUz(d.uz)));
      const d = distort(item.uz, forbidden, rnd);
      if (!d) return null;
      return { ...base, target: 'uz', prompt: item.ru, promptKind: 'ru', wrongTiles: d.tiles, wrongIndex: d.wrongIndex, distorted: d.text };
    }
    case 'fix_error': {
      if (item.uz.length < 3) return null;
      const forbidden = new Set(ds.map((d) => keyUz(d.uz)));
      const d = distort(item.uz, forbidden, rnd);
      if (!d) return null;
      return { ...base, target: 'uz', prompt: item.ru, promptKind: 'ru', input: 'uz', distorted: d.text };
    }
    case 'sentence_choice': {
      const exs = shuffle(examplesFor(item).filter((e) => e.ru && e.uz), rnd);
      const ex = exs[0];
      if (!ex) return null;
      const own = new Set(examplesFor(item).map((e) => keyRu(e.ru)));
      const wrong = uniqueBy(shuffle(opts.sentencePool || [], rnd), keyRu, [...own])
        .filter((ru) => ru.length < 140);
      sameLength(wrong, ex.ru);
      wrong.length = Math.min(wrong.length, 3);
      if (wrong.length < 3) return null;
      const { options, correctIndex } = placeCorrect(ex.ru, wrong, rnd);
      return { ...base, target: 'sentence_ru', prompt: ex.uz, promptKind: 'uz_sentence', answer: ex.ru,
               example: { word_id: ex.word_id, n: ex.n }, exampleAudio: ex.audio_ok && audioOn, options, correctIndex };
    }
    case 'sentence_build': {
      const candidates = shuffle(examplesFor(item).filter((e) => {
        const n = chipsOf(e.uz).chips.length;
        return n >= 3 && n <= 8;
      }), rnd);
      const ex = candidates[0];
      if (!ex) return null;
      const { chips, end } = chipsOf(ex.uz);
      let bank = shuffle(chips, rnd);
      for (let k = 0; k < 6 && keyUz(bank.join(' ')) === keyUz(chips.join(' ')); k++) bank = shuffle(chips, rnd);
      return { ...base, target: 'sentence_uz', ru: ex.ru, answer: ex.uz, chips, bank, end,
               example: { word_id: ex.word_id, n: ex.n }, exampleAudio: ex.audio_ok && audioOn };
    }
    case 'suffix_choice': {
      if (item.word_class !== 'other') return null;
      const found = [];
      for (const e of item.examples || []) {
        if (e.blank_start === null || e.blank_start === undefined) continue;
        const chars = [...e.uz];
        const stem = chars.slice(e.blank_start, e.blank_start + e.blank_len).join('');
        if (keyUz(stem) !== keyUz(item.uz)) continue;
        const rest = chars.slice(e.blank_start + e.blank_len).join('');
        const m = rest.match(SUFFIX.re);
        if (!m || !SUFFIX.group[lower(m[1])]) continue;
        if (!SUFFIX.stemOk(stem)) continue;
        found.push({ e, stem, suffix: lower(m[1]), before: chars.slice(0, e.blank_start).join(''), after: rest.slice(m[1].length) });
      }
      const f = shuffle(found, rnd)[0];
      if (!f) return null;
      const group = SUFFIX.group[f.suffix];
      const pool = SUFFIX.pool(f.suffix, f.stem).filter((s) => SUFFIX.group[s] !== group);
      const wrong = shuffle(pool, rnd).slice(0, 3);
      const { options, correctIndex } = placeCorrect(f.suffix, wrong, rnd);
      return { ...base, target: 'token', stem: f.stem, before: f.before, after: f.after, ru: f.e.ru,
               answer: f.stem + f.suffix, suffixes: options, options: options.map((s) => f.stem + s), correctIndex,
               example: { word_id: f.e.word_id, n: f.e.n }, exampleAudio: f.e.audio_ok };
    }
    case 'audio_sentence': {
      if (!audioOn) return null;
      const exs = shuffle(examplesFor(item).filter((e) => e.audio_ok && e.blank_start !== null && e.blank_start !== undefined), rnd);
      const ex = exs[0];
      if (!ex) return null;
      const chars = [...ex.uz];
      return { ...base, target: 'blank', input: 'uz', ru: ex.ru,
               before: chars.slice(0, ex.blank_start).join(''),
               after: chars.slice(ex.blank_start + ex.blank_len).join(''),
               answer: chars.slice(ex.blank_start, ex.blank_start + ex.blank_len).join(''),
               example: { word_id: ex.word_id, n: ex.n }, exampleAudio: true, audio: true };
    }
    case 'ru_uz_input':
      return { ...base, target: 'uz', prompt: item.ru, promptKind: 'ru', input: 'uz' };
    case 'uz_ru_input':
      return { ...base, target: 'ru', prompt: item.uz, promptKind: 'uz', audio: audioOn, input: 'ru' };
    case 'dictation':
      if (!audioOn) return null;
      return { ...base, target: 'uz', prompt: null, promptKind: 'audio', audio: true, input: 'uz' };
    default:
      return null;
  }
}

// Подбор упражнения: тип по уровню, не повторяя прошлый тип этого слова; с запасными вариантами
export function pickExercise(item, level, lastType, opts = {}) {
  const rnd = opts.rnd || Math.random;
  const ok = (t) => t !== lastType && t !== opts.avoid;
  const primary = shuffle(opts.types || typesForLevel(level), rnd).filter(ok);
  const fallback = ['uz_ru_choice', 'ru_uz_choice', 'ru_uz_input', 'uz_ru_input'].filter(ok);
  for (const type of [...primary, ...fallback]) {
    const ex = buildExercise(item, type, opts);
    if (ex) return ex;
  }
  return buildExercise(item, 'ru_uz_input', opts);
}

// Проверка ответа на устройстве (окончательно проверяет сервер теми же правилами)
export function checkAnswer(ex, answer) {
  if (ex.target === 'ru') return keyRu(answer) !== '' && ex.word.accept_ru.includes(keyRu(answer));
  if (ex.target === 'uz') {
    const k = keyUz(answer);
    return k !== '' && (k === keyUz(ex.word.uz) || ex.word.accept_uz.includes(k) || uzSame(answer, ex.word.uz));
  }
  if (ex.target === 'blank' || ex.target === 'token' || ex.target === 'sentence_uz') {
    return uzSame(answer, ex.answer);
  }
  if (ex.target === 'sentence_ru') return keyRu(answer) !== '' && keyRu(answer) === keyRu(ex.answer);
  return false;
}

// Правильный ответ для показа после ошибки
export function correctAnswerText(ex) {
  if (ex.target === 'ru') return ex.word.ru;
  if (ex.target === 'blank' || ex.target === 'token' || ex.target === 'sentence_uz' || ex.target === 'sentence_ru') return ex.answer;
  return ex.word.uz;
}
