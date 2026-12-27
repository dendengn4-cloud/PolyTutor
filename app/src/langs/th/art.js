// Рисунки языка: города на карте пути, украшения, картинки знакомства. Общий icons.js берёт их отсюда.
// ---------------------------------------------------------------- рисунки для карты пути (64×64)
// .fa — мягкая заливка акцентным цветом, .fb — заливка «золотом»

export const ART = {
  // Бангкок: пранг храма Ват Арун над рекой Чао Прайя
  bangkok: '<path class="fa" d="M24 50c0-14 3-28 8-40 5 12 8 26 8 40z"/><path class="fb" d="M32 4v6M29 18h6M28 26h8M27 34h10M26 42h12"/><path class="fa" d="M12 50c0-8 2-14 4-18 2 4 4 10 4 18zM44 50c0-8 2-14 4-18 2 4 4 10 4 18z"/><path d="M6 50h52"/><path d="M4 56c5-3 10-3 14 0s9 3 14 0 9-3 14 0 9 3 14 0" opacity=".55"/><path d="M10 61c5-2 9-2 13 0s9 2 13 0 9-2 13 0" opacity=".35"/>',
  // Аюттхая: древняя ступа (чеди) из кирпича и руины колонн
  ayutthaya: '<path class="fa" d="M18 56V46h28v10"/><path class="fa" d="M22 46c0-10 4-16 10-18 6 2 10 8 10 18z"/><path class="fb" d="M30 28h4l-1-10h-2z"/><path d="M32 18V8"/><path d="M24 40h16M26 34h12"/><path d="M6 56V40M12 56V44M52 56V42M58 56V46" stroke-width="3"/><path d="M2 56h60"/>',
  // Чиангмай: горы Дой Сутхеп и золотая ступа на вершине
  chiangmai: '<path class="fa" d="M2 56 20 26l10 12 12-22 20 40z"/><path class="fb" d="M40 18c0-4 1-6 2-8 1 2 2 4 2 8z"/><path class="fb" d="M38 20h8l-1 4h-6z"/><path d="M42 10V5"/><path d="M14 46c4-2 8-2 12 0M36 48c4-2 8-2 12 0" opacity=".55"/><path d="M2 56h60"/>',
  // Сукхотхай: ступа в форме бутона лотоса и сидящий Будда
  sukhothai: '<path class="fa" d="M38 56V40h16v16"/><path class="fa" d="M40 40c0-6 2-10 6-14 4 4 6 8 6 14z"/><path class="fb" d="M44 26c0-4 1-8 2-12 1 4 2 8 2 12z"/><path class="fa" d="M10 56c0-6 4-10 10-10s10 4 10 10z"/><circle class="fb" cx="20" cy="38" r="5"/><path d="M20 33v-4"/><path d="M14 52h12" opacity=".55"/><path d="M2 56h60"/>',
  // тук-тук
  tuktuk: '<path class="fa" d="M10 46V30c0-6 4-10 10-10h24c4 0 8 4 8 10v16z"/><path class="fb" d="M14 30h14v8H14zM32 30h14v8H32z"/><circle cx="18" cy="48" r="6"/><circle cx="46" cy="48" r="6"/><path d="M52 34h6v12"/><path d="M4 54h56"/>',
  // слон
  elephant: '<path class="fa" d="M12 44c0-12 8-20 20-20 8 0 14 4 16 10 4 0 8 4 8 10v12h-4v-8c-2 2-4 2-6 0v8h-4V46H26v10h-4V46c-2 0-4 0-6-2v12h-4z"/><path d="M48 34c4 4 6 10 4 16"/><path class="fb" d="M40 30c4 2 6 6 4 10-4 0-6-4-4-10z"/><path d="M44 30h.01" stroke-width="3"/>',
  // цветок лотоса
  lotus: '<path class="fa" d="M32 14c6 6 8 14 6 24-2 4-10 4-12 0-2-10 0-18 6-24z"/><path class="fa" d="M14 26c8 2 14 8 16 16-6 2-14 0-18-6-2-4-2-8 2-10zM50 26c-8 2-14 8-16 16 6 2 14 0 18-6 2-4 2-8-2-10z"/><path class="fb" d="M10 46c8 2 18 2 22-4 4 6 14 6 22 4-6 6-14 8-22 6-8 2-16 0-22-6z"/><path d="M4 56c5-3 10-3 14 0s9 3 14 0 9-3 14 0 9 3 14 0" opacity=".55"/>',
  // длиннохвостая лодка (рыа хан яо)
  longtail: '<path class="fa" d="M4 40h44c4 0 8-2 10-6l2 2c-2 6-8 12-16 12H14c-4 0-8-4-10-8z"/><path class="fb" d="M4 40l-2-8 6 8"/><path d="M48 40l8-12M56 28h4"/><path d="M4 54c5-3 10-3 14 0s9 3 14 0 9-3 14 0 9 3 14 0" opacity=".55"/>',
  // крестьянская шляпа нгоп
  ngop: '<path class="fa" d="M6 42c6-14 16-24 26-26 10 2 20 12 26 26z"/><path class="fb" d="M26 18c2-4 4-6 6-6s4 2 6 6"/><path d="M14 34h36M20 26h24" opacity=".55"/><path d="M4 42h56"/><path d="M22 42c0 8 4 12 10 12s10-4 10-12"/>',
  // манго
  mango: '<path class="fa" d="M20 18c12-6 30 2 32 18 2 14-10 24-22 20S8 42 10 30c1-6 4-10 10-12z"/><path d="M28 16c0-4 2-8 6-10"/><path class="fb" d="M34 10c6-4 14-2 16 2-6 4-12 4-16-2z"/>',
  // кокос
  coconut: '<path d="M30 60c2-14 2-30-2-44"/><path class="fa" d="M28 16C20 8 8 8 4 14c10-2 18 0 24 2zM28 16c6-10 18-12 24-8-10 0-18 4-24 8zM28 16c-8 2-14 8-16 16 6-6 12-10 16-16zM28 16c8 0 16 6 18 14-6-6-12-10-18-14z"/><circle class="fb" cx="26" cy="22" r="4"/><circle class="fb" cx="33" cy="22" r="4"/><path d="M14 60h36"/>',
  // кратонг — плотик из листьев банана с цветами и свечой
  krathong: '<path class="fa" d="M10 44h44l-4 8H14z"/><path class="fa" d="M14 44c0-8 8-14 18-14s18 6 18 14z"/><path class="fb" d="M26 32c0-4 2-6 6-6s6 2 6 6z"/><path d="M32 26v-8"/><path class="fb" d="M32 18c-2-2-2-6 0-8 2 2 2 6 0 8z"/><path d="M4 58c5-3 10-3 14 0s9 3 14 0 9-3 14 0 9 3 14 0" opacity=".55"/>',
  // ворота уровня (тест)
  gate: '<path class="fa" d="M12 60V26h40v34"/><path d="M24 60V45a8 8 0 0 1 16 0v15"/><path d="M10 26h44M13 26v-6h38v6"/><path d="M32 20V7"/><path class="fb" d="M32 7h11l-3 3.5 3 3.5H32z"/>',
  // орнамент «кранок» — язык пламени
  kranok: '<path class="fa" d="M32 58c-12-6-16-18-10-30 2 8 6 10 8 8-4-8-2-18 6-26 0 10 4 14 8 16 4 6 4 18-4 24 4 0 6-4 6-6 2 8-4 14-14 14z"/><path class="fb" d="M32 50c-4-4-4-10 0-16 2 4 4 6 4 10 0 3-2 5-4 6z"/>',
};

export const DECOR = ['tuktuk', 'elephant', 'lotus', 'longtail', 'ngop', 'mango', 'coconut', 'krathong', 'kranok'];
export const CITY_ART = { A1: 'bangkok', A2: 'ayutthaya', B1: 'chiangmai', B2: 'sukhothai' };

// рисунок по умолчанию (неизвестное имя, финиш пути)
export const FALLBACK_ART = 'lotus';
// картинки экранов знакомства (screens/welcome.js)
export const WELCOME_ART = { w1: 'bangkok', w2: 'mango', w3: 'gate', wP: 'elephant', w4: 'lotus' };
