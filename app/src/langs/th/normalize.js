// Нормализация ответов — те же правила, что в базе (public.key_uz / public.key_ru, base/thai)
// и в scripts/langs/th/build_vocab.py: остаётся только тайское письмо (U+0E01–U+0E59); «ํ» + «า», набранные
// по отдельности, = «ำ»; апострофы, пробелы нулевой ширины, знаки, латиница и пробелы убираются
// (тайский пишется слитно: «ฉัน ชอบ แมว» = «ฉันชอบแมว»).
const APOS = /[‘’'ʻʼ`´ʹ\u200b\u200c\u200d]/g;

export function keyUz(s) {
  return String(s ?? '').normalize('NFC')
    .replace(/\u0e4d\u0e32/g, '\u0e33')
    .replace(APOS, '')
    .replace(/[^\u0e01-\u0e59]/g, '');
}

export function keyRu(s) {
  return String(s ?? '')
    .replace(/\([^)]*\)/g, ' ')
    .normalize('NFC')
    .toLowerCase()
    .replace(/ё/g, 'е')
    .replace(/[^0-9a-zа-я \-]/g, ' ')
    .replace(/-/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

// Число слов (без пояснений в скобках) — варианты ответа подбираются той же длины
export function wordCount(s) {
  const t = String(s ?? '').replace(/\([^)]*\)/g, ' ').replace(/[-–—]/g, ' ').trim();
  return t ? t.split(/\s+/).length : 0;
}

// Ответ без личного местоимения в начале тоже верный: «ชอบแมว» = «ฉันชอบแมว»
const PRON = ['พวกเขา', 'พวกเรา', 'ดิฉัน', 'ฉัน', 'ผม', 'เธอ', 'คุณ', 'เขา', 'เรา'];
export function stripPron(s) {
  const k = keyUz(s);
  const p = PRON.find((x) => k.startsWith(x) && k.length > x.length);
  return p ? k.slice(p.length) : k;
}
export function uzSame(a, b) {
  const ka = keyUz(a);
  if (!ka) return false;
  if (ka === keyUz(b)) return true;
  const sa = stripPron(a);
  return sa !== '' && sa === stripPron(b);
}

// Тайский текст с ввода пользователя для показа: NFC, лишние пробелы убраны
export function displayUz(s) {
  return String(s ?? '').normalize('NFC').replace(/\s+/g, ' ').trim();
}

// Посимвольное сравнение для подсветки ошибки: [{ch, kind: 'same'|'wrong'|'missing'|'extra'}]
export function diffChars(answer, correct) {
  const a = [...String(answer ?? '').replace(/\s+/g, '')];
  const b = [...String(correct ?? '').replace(/\s+/g, '')];
  const eq = (x, y) => x === y;
  const dp = Array.from({ length: a.length + 1 }, () => new Array(b.length + 1).fill(0));
  for (let i = 0; i <= a.length; i++) dp[i][0] = i;
  for (let j = 0; j <= b.length; j++) dp[0][j] = j;
  for (let i = 1; i <= a.length; i++)
    for (let j = 1; j <= b.length; j++)
      dp[i][j] = Math.min(dp[i - 1][j] + 1, dp[i][j - 1] + 1, dp[i - 1][j - 1] + (eq(a[i - 1], b[j - 1]) ? 0 : 1));
  const out = [];
  let i = a.length, j = b.length;
  while (i > 0 || j > 0) {
    if (i > 0 && j > 0 && dp[i][j] === dp[i - 1][j - 1] + (eq(a[i - 1], b[j - 1]) ? 0 : 1)) {
      out.push({ ch: b[j - 1], kind: eq(a[i - 1], b[j - 1]) ? 'same' : 'wrong' });
      i--; j--;
    } else if (j > 0 && dp[i][j] === dp[i][j - 1] + 1) {
      out.push({ ch: b[j - 1], kind: 'missing' });
      j--;
    } else {
      out.push({ ch: a[i - 1], kind: 'extra' });
      i--;
    }
  }
  return out.reverse();
}
