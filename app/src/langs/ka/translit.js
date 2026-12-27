// Транскрипция грузинского текста: латиница (национальная романизация: k' p' t' ts' ch' q' — абруптивные,
// gh kh zh sh ch ts dz j) и кириллица (абруптивные — со знаком ʼ: кʼ пʼ тʼ цʼ чʼ, ყ — къ, ღ — гъ, ჰ — һ).
// Те же правила, что в scripts/langs/ka/build_vocab.py (колонки words.tr_lat / tr_cyr). Ударение не ставится:
// в грузинском оно слабое и смысла не различает.
const LETTERS = 'აბგდევზთიკლმნოპჟრსტუფქღყშჩცძწჭხჯჰ';
const LAT = ['a', 'b', 'g', 'd', 'e', 'v', 'z', 't', 'i', "k'", 'l', 'm', 'n', 'o', "p'", 'zh', 'r', 's', "t'", 'u',
  'p', 'k', 'gh', "q'", 'sh', 'ch', 'ts', 'dz', "ts'", "ch'", 'kh', 'j', 'h'];
const CYR = ['а', 'б', 'г', 'д', 'е', 'в', 'з', 'т', 'и', 'кʼ', 'л', 'м', 'н', 'о', 'пʼ', 'ж', 'р', 'с', 'тʼ', 'у',
  'п', 'к', 'гъ', 'къ', 'ш', 'ч', 'ц', 'дз', 'цʼ', 'чʼ', 'х', 'дж', 'һ'];
const isKa = (c) => /[ა-ჰ]/.test(c || '');

// мтаврули (заглавные, в заголовках) → мхедрули
function mkhedruli(s) {
  let out = '';
  for (const ch of String(s ?? '').normalize('NFC')) {
    const c = ch.codePointAt(0);
    out += c >= 0x1C90 && c <= 0x1CBA ? String.fromCodePoint(c - 0x1C90 + 0x10D0) : ch;
  }
  return out;
}

function convert(text, table, cyr) {
  const s = [...mkhedruli(text)];
  let out = '';
  for (let i = 0; i < s.length; i++) {
    const ch = s[i];
    const k = LETTERS.indexOf(ch);
    if (k < 0) { out += ch; continue; }
    // кириллица: ე в начале слова и после гласной — «э» (ენა → эна, მოემზადე → моэмзаде)
    if (cyr && ch === 'ე' && (i === 0 || 'აეიოუ'.includes(s[i - 1]) || !isKa(s[i - 1]))) { out += 'э'; continue; }
    out += table[k];
  }
  // первая буква предложения — заглавная (в грузинском заглавных нет, в транскрипции так читать легче)
  return out.replace(/(^|[.!?]\s+)([a-zа-яэһ])/g, (m, p, c) => p + c.toUpperCase());
}

export const toLatin = (text) => convert(text, LAT, false);
export const toCyrillic = (text) => convert(text, CYR, true);
// Подсказка для текущего языка интерфейса: русскоязычным — кириллица, остальным — латиница
export function translitFor(text, lang) { return lang === 'ru' ? toCyrillic(text) : toLatin(text); }
