// Транскрипция казахского текста латиницей (казахский алфавит 2021 года: ä ğ q ñ ö ū ü ı ş ç; й, и — i; ы — y).
// Показывается только при английском интерфейсе: русскоязычным казахская кириллица читается и так.
// Те же правила, что в scripts/langs/kk/build_vocab.py (колонка words.tr_lat).
const LETTERS = 'аәбвгғдеёжзийкқлмнңоөпрстуұүфхһцчшщъыіьэюя';
const LAT = ['a', 'ä', 'b', 'v', 'g', 'ğ', 'd', 'e', 'io', 'j', 'z', 'i', 'i', 'k', 'q', 'l', 'm', 'n', 'ñ', 'o', 'ö',
  'p', 'r', 's', 't', 'u', 'ū', 'ü', 'f', 'h', 'h', 'ts', 'ç', 'ş', 'şş', '', 'y', 'ı', '', 'e', 'iu', 'ia'];

export function toLatin(text) {
  let out = '';
  for (const ch of String(text ?? '').normalize('NFC')) {
    const lo = ch.toLowerCase();
    const k = LETTERS.indexOf(lo);
    if (k < 0) { out += ch; continue; }
    const t = LAT[k];
    out += ch !== lo && t ? t[0].toUpperCase() + t.slice(1) : t;
  }
  return out;
}
// Подсказка для текущего языка интерфейса: при английском — латиница, иначе ничего
export function translitFor(text, lang) { return lang === 'en' ? toLatin(text) : ''; }
