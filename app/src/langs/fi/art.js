// Рисунки языка: города на карте пути, украшения, картинки знакомства. Общий icons.js берёт их отсюда.
// ---------------------------------------------------------------- рисунки для карты пути (64×64)
// .fa — мягкая заливка акцентным цветом, .fb — заливка «золотом»

export const ART = {
  // Хельсинки: Кафедральный собор — белое здание с зелёным куполом и четырьмя малыми куполами
  helsinki: '<path class="fa" d="M14 60V34h36v26"/><path class="fb" d="M22 26a10 8 0 0 1 20 0z"/><path d="M22 26h20v8H22z"/><path d="M32 18v-6M30 12h4"/><path class="fb" d="M10 34a4 4 0 0 1 8 0zM46 34a4 4 0 0 1 8 0z"/><path d="M20 40v14M26 40v14M32 40v14M38 40v14M44 40v14"/><path d="M12 34h40M10 60h44"/><path d="M4 62h56"/>',
  // Турку: средневековый замок — две башни и стена
  turku: '<path class="fa" d="M10 60V26h12v34M42 60V20h12v40"/><path class="fa" d="M22 60V38h20v22"/><path class="fb" d="M10 26 16 18l6 8zM42 20l6-8 6 8z"/><path d="M10 26h12M42 20h12"/><path d="M26 38v-3h3v3M35 38v-3h3v3"/><path d="M15 34h.01M15 44h.01M48 30h.01M48 42h.01" stroke-width="2.6"/><path d="M29 60v-8a3 3 0 0 1 6 0v8"/><path d="M4 60h56"/>',
  // Савонлинна: крепость Олавинлинна на острове посреди озера
  olavinlinna: '<path class="fa" d="M14 46V24h10v22M40 46V18h10v28"/><path class="fa" d="M24 46V32h16v14"/><path class="fb" d="M14 24l5-6 5 6zM40 18l5-7 5 7z"/><path d="M24 32h16"/><path d="M8 46h48"/><path d="M4 54c5-3 10-3 14 0s9 3 14 0 9-3 14 0 9 3 14 0M4 60c5-3 10-3 14 0s9 3 14 0 9-3 14 0 9 3 14 0" opacity=".55"/>',
  // Лапландия: сопка-тунтури и северное сияние
  lappi: '<path class="fb" d="M4 20c10-8 22-10 30-4s16 4 26-4" opacity=".7"/><path class="fa" d="M6 26c10-6 20-6 28-2s14 2 24-4" opacity=".55"/><path class="fa" d="M2 58 22 30l10 12 8-8 22 24z"/><path d="M22 30l-4 8 4-2 4 2z"/><path d="M2 58h60"/>',
  // ворота уровня (тест)
  gate: '<path class="fa" d="M12 60V26h40v34"/><path d="M24 60V45a8 8 0 0 1 16 0v15"/><path d="M10 26h44M13 26v-6h38v6"/><path d="M32 20V7"/><path class="fb" d="M32 7h11l-3 3.5 3 3.5H32z"/>',
  // сауна: деревянная шайка (kiulu) с ковшом и пар
  sauna: '<path class="fa" d="M14 34h30l-3 22H17z"/><path d="M14 40h30M15 48h28"/><path d="M44 36l10-14"/><path class="fb" d="M52 18a4 3 0 1 1 6 6 4 3 0 1 1-6-6z"/><path d="M22 26c0-4 3-5 3-9M30 26c0-4 3-5 3-9M38 26c0-4 3-5 3-9"/>',
  // чашка кофе
  kahvi: '<path class="fa" d="M14 26h30v14a12 12 0 0 1-12 12h-6a12 12 0 0 1-12-12z"/><path d="M44 30h4a6 6 0 0 1 0 12h-5"/><path d="M10 56h40"/><path d="M24 20c0-3 2-4 2-7M32 20c0-3 2-4 2-7"/>',
  // булочка с корицей (korvapuusti)
  pulla: '<path class="fa" d="M10 42c0-12 10-20 22-20s22 8 22 20c0 6-10 10-22 10S10 48 10 42z"/><path class="fb" d="M32 30c-6 0-9 4-7 8 2 3 8 3 9-1 1-3-2-4-4-3"/><path d="M20 30c2 4 2 10-2 14M44 30c-2 4-2 10 2 14"/><path d="M26 22h.01M36 24h.01M30 46h.01" stroke-width="3"/>',
  // ель
  kuusi: '<path class="fa" d="M32 6 20 24h6L16 38h8L12 52h40L40 38h8L38 24h6z"/><path class="fb" d="M28 52h8v8h-8z"/><path d="M8 60h48"/>',
  // озеро с островом и соснами
  jarvi: '<path class="fa" d="M4 44c8-4 20-6 28-6s20 2 28 6v12H4z"/><path class="fb" d="M22 40c2-4 6-6 10-6s8 2 10 6z"/><path d="M28 34V22M28 22l-4 6h8zM36 34V24M36 24l-3 5h6z"/><path d="M8 52c4-2 8-2 12 0s8 2 12 0 8-2 12 0 8 2 12 0" opacity=".55"/><path d="M48 14a6 6 0 1 0 .01 0z"/>',
  // северное сияние над лесом
  revontulet: '<path class="fa" d="M6 24c8-10 18-12 26-6s18 6 26-4" opacity=".6"/><path class="fb" d="M6 32c8-8 18-10 26-4s18 4 26-4" opacity=".6"/><path d="M14 58V46M14 46l-4 6h8zM26 58V42M26 42l-5 8h10zM40 58V44M40 44l-4 7h8zM52 58V46M52 46l-4 6h8z"/><path d="M4 58h56"/><path d="M46 10h.01M18 12h.01M56 20h.01" stroke-width="2.6"/>',
  // кантеле
  kantele: '<path class="fa" d="M8 46 46 18c6-4 12 0 10 6L50 46c-2 6-8 8-14 8H14c-6 0-8-4-6-8z"/><path d="M14 46 46 22M18 48 50 26M22 50 52 32M26 52 52 38"/><path class="fb" d="M40 44a4 4 0 1 0 .01 0z"/>',
  // летний домик (мёкки) у воды
  mokki: '<path class="fa" d="M14 42V28l14-10 14 10v14"/><path class="fb" d="M10 30 28 16l18 14"/><path d="M24 42v-8h8v8"/><path d="M36 30h4v4h-4z"/><path d="M44 42h14"/><path d="M4 42h56"/><path d="M6 50c4-2 8-2 12 0s8 2 12 0 8-2 12 0 8 2 12 0M6 56c4-2 8-2 12 0s8 2 12 0 8-2 12 0 8 2 12 0" opacity=".55"/>',
  // северный олень
  poro: '<path class="fa" d="M16 34c0-4 4-6 10-6h14c4 0 6 2 6 6v6c0 3-2 4-4 4H20c-3 0-4-2-4-4z"/><path d="M20 44v12M26 44v12M38 44v12M44 44v12"/><path class="fa" d="M46 30l6-6 4 2-2 6-6 2"/><path d="M52 24l-2-8M50 18l-4-4M52 20l4-6M56 26l4-6M58 22l2-6"/><path d="M54 28h.01" stroke-width="2.6"/>',
  // черника
  mustikka: '<circle class="fa" cx="24" cy="38" r="8"/><circle class="fa" cx="40" cy="40" r="8"/><circle class="fa" cx="32" cy="26" r="7"/><path class="fb" d="M42 14c-6 0-10 4-10 8 6 0 10-4 10-8z"/><path d="M32 19v-4"/><path d="M22 36l2 2 2-2M38 38l2 2 2-2M30 24l2 2 2-2"/>',
};

export const DECOR = ['sauna', 'kahvi', 'pulla', 'kuusi', 'jarvi', 'revontulet', 'kantele', 'mokki', 'poro', 'mustikka'];
export const CITY_ART = { A1: 'helsinki', A2: 'turku', B1: 'olavinlinna', B2: 'lappi' };

// рисунок по умолчанию (неизвестное имя, финиш пути)
export const FALLBACK_ART = 'kuusi';
// картинки экранов знакомства (screens/welcome.js)
export const WELCOME_ART = { w1: 'helsinki', w2: 'kahvi', w3: 'gate', wP: 'mokki', w4: 'sauna' };
