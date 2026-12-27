// Транскрипция тайского под словами, примерами и репликами: при русском интерфейсе — кириллица, иначе — латиница
// (согласные как в RTGS, จ = j; гласные อ = ɔ, เออ = ə, อึ = ʉ, как в учебниках Paiboon; долгие гласные удвоены; тон — знаком над гласной: à низкий, â нисходящий,
// á высокий, ǎ восходящий, без знака — средний). Слоги через дефис: สวัสดี → sà-wàt-dii / са̀-ва̀т-дии.
// Тайский пишется без пробелов: текст делится на слова по словарю произношения pron.json (слово → слоги IPA с тоном,
// собран из tltk — /home/claude/work/th/build/extra/mktranslit.py) — берётся самое длинное совпадение.
import PRON from './pron.json';

const MAXLEN = Object.keys(PRON).reduce((m, k) => Math.max(m, k.length), 0);
const THAI = /[\u0e01-\u0e4e]/;

const ONSET = /^(pʰ|tʰ|kʰ|cʰ|p|t|k|c|b|d|ʔ|m|n|ŋ|f|s|h|j|w|l|r)(r|l|w)?/;
const VOWEL = /^(iːa|ɯːa|uːa|ia|ɯa|ua|aː|a|iː|i|ɯː|ɯ|uː|u|eː|e|ɛː|ɛ|oː|o|ᴐː|ᴐ|ɔː|ɔ|ɤː|ɤ)/;
const CODA = /^(p|t|k|m|n|ŋ|j|w|ʔ)?([1-5])$/;

const LAT = {
  on: { 'pʰ': 'ph', 'tʰ': 'th', 'kʰ': 'kh', 'cʰ': 'ch', p: 'p', t: 't', k: 'k', c: 'j', b: 'b', d: 'd', 'ʔ': '', m: 'm', n: 'n',
    'ŋ': 'ng', f: 'f', s: 's', h: 'h', j: 'y', w: 'w', l: 'l', r: 'r' },
  v: { 'iːa': 'ia', 'ɯːa': 'ʉa', 'uːa': 'ua', ia: 'ia', 'ɯa': 'ʉa', ua: 'ua', 'aː': 'aa', a: 'a', 'iː': 'ii', i: 'i',
    'ɯː': 'ʉʉ', 'ɯ': 'ʉ', 'uː': 'uu', u: 'u', 'eː': 'ee', e: 'e', 'ɛː': 'aae', 'ɛ': 'ae', 'oː': 'oo', o: 'o',
    'ᴐː': 'ɔɔ', 'ᴐ': 'ɔ', 'ɔː': 'ɔɔ', 'ɔ': 'ɔ', 'ɤː': 'əə', 'ɤ': 'ə' },
  co: { p: 'p', t: 't', k: 'k', m: 'm', n: 'n', 'ŋ': 'ng', j: 'i', w: 'w', 'ʔ': '' },
};
const CYR = {
  on: { 'pʰ': 'пх', 'tʰ': 'тх', 'kʰ': 'кх', 'cʰ': 'ч', p: 'п', t: 'т', k: 'к', c: 'ч', b: 'б', d: 'д', 'ʔ': '', m: 'м', n: 'н',
    'ŋ': 'нг', f: 'ф', s: 'с', h: 'х', j: 'й', w: 'в', l: 'л', r: 'р' },
  v: { 'iːa': 'иа', 'ɯːa': 'ыа', 'uːa': 'уа', ia: 'иа', 'ɯa': 'ыа', ua: 'уа', 'aː': 'аа', a: 'а', 'iː': 'ии', i: 'и',
    'ɯː': 'ыы', 'ɯ': 'ы', 'uː': 'уу', u: 'у', 'eː': 'ее', e: 'е', 'ɛː': 'ээ', 'ɛ': 'э', 'oː': 'оо', o: 'о',
    'ᴐː': 'оо', 'ᴐ': 'о', 'ɔː': 'оо', 'ɔ': 'о', 'ɤː': 'əə', 'ɤ': 'ə' },
  co: { p: 'п', t: 'т', k: 'к', m: 'м', n: 'н', 'ŋ': 'нг', j: 'й', w: 'у', 'ʔ': '' },
};
const TONE = { 1: '', 2: '\u0300', 3: '\u0302', 4: '\u0301', 5: '\u030c' };

function syllable(s, T, cyr) {
  let m = ONSET.exec(s);
  if (!m) return null;
  let on = T.on[m[1]] + (m[2] ? T.on[m[2]] : '');
  let rest = s.slice(m[0].length);
  const v = VOWEL.exec(rest);
  if (!v) return null;
  rest = rest.slice(v[0].length);
  const c = CODA.exec(rest);
  if (!c) return null;
  let vow = T.v[v[1]];
  if (cyr && on === '' && vow[0] === 'е') vow = 'э' + vow.slice(1);
  let coda = c[1] ? T.co[c[1]] : '';
  if (!cyr && c[1] === 'w' && /^a/.test(v[1])) coda = 'o';        // aw → ao, aːw → aao (ข้าว — khâao)
  const tone = TONE[c[2]];
  return on + vow[0] + tone + vow.slice(1) + coda;
}

function word(ipa, cyr) {
  const T = cyr ? CYR : LAT;
  const out = [];
  for (const s of ipa.split('.')) {
    const r = syllable(s, T, cyr);
    if (r == null) return '';
    out.push(r);
  }
  return out.join('-').normalize('NFC');
}

export function translitFor(text, uiLang) {
  const s = String(text || '');
  if (!THAI.test(s)) return '';
  const cyr = uiLang === 'ru';
  const out = [];
  let i = 0, pending = '';
  const flush = () => { if (pending) { out.push(pending); pending = ''; } };
  while (i < s.length) {
    if (!THAI.test(s[i])) {
      const ch = s[i++];
      if (/\s/.test(ch)) { flush(); continue; }
      if (/[0-9.,!?…:;«»"()-]/.test(ch)) { flush(); out.push(ch); }
      continue;
    }
    let hit = '';
    for (let L = Math.min(MAXLEN, s.length - i); L > 0; L--) {
      const w = s.slice(i, i + L);
      if (PRON[w]) { hit = w; break; }
    }
    if (!hit) { i++; continue; }                         // буква вне словаря произношения — пропускается
    flush();
    const tr = word(PRON[hit], cyr);
    if (tr) out.push(tr);
    i += hit.length;
  }
  flush();
  return out.join(' ').replace(/ ([.,!?…:;»)])/g, '$1').replace(/([«(]) /g, '$1').trim();
}
