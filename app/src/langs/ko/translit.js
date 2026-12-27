// Транскрипция корейского под словами и примерами (по произношению): при русском интерфейсе — кириллица по системе
// Концевича (안녕하세요 → аннёнхасеё), при английском и корейском — латиница Revised Romanization (annyeonghaseyo).
// У китайско-корейских слов словаря после транскрипции показываются иероглифы (ханча): 학교 → хаккё · 學校.
// Таблица hanja.json собрана из словаря kengdic (MPL 2.0) с проверкой чтения — см. data/ko/hanja.json.
import { transcribe } from './hangul.js';
import HANJA from './hanja.json';

export function translitFor(text, uiLang) {
  const s = String(text || '').trim();
  if (!/[가-힣]/.test(s)) return '';
  const tr = transcribe(s, uiLang === 'ru' ? 'cyr' : 'lat');
  const hj = HANJA[s];
  return hj ? `${tr} · ${hj}` : tr;
}

export function hanjaOf(word) { return HANJA[String(word || '').trim()] || ''; }
