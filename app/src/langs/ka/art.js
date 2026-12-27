// Рисунки языка: города на карте пути, украшения, картинки знакомства. Общий icons.js берёт их отсюда.
// ---------------------------------------------------------------- рисунки для карты пути (64×64)
// .fa — мягкая заливка акцентным цветом, .fb — заливка «золотом»

export const ART = {
  // Тбилиси: крепость Нарикала на холме и купол собора над Курой
  tbilisi: '<path class="fa" d="M4 52 18 34l10 8 10-14 22 24z"/><path class="fa" d="M30 28V16h4v-3h3v3h4v12"/><path d="M30 20h11M33 16v-3M38 16v-3"/><path class="fb" d="M46 40a5 4 0 0 1 10 0z"/><path d="M47 40h8v8h-8zM51 36v-3"/><path d="M4 56c5-3 10-3 14 0s9 3 14 0 9-3 14 0 9 3 14 0" opacity=".55"/><path d="M4 52h56"/>',
  // Кутаиси: собор Баграти — крестово-купольный храм с высоким барабаном и конусом
  kutaisi: '<path class="fa" d="M12 60V36h40v24"/><path class="fa" d="M24 36V24h16v12"/><path class="fb" d="M24 24l8-10 8 10z"/><path d="M32 14V8M30 10h4"/><path d="M28 30v-3M36 30v-3"/><path d="M29 60v-10a3 3 0 0 1 6 0v10"/><path d="M17 44v6M47 44v6"/><path d="M6 60h52"/>',
  // Батуми: море, пальма и башня Алфавита
  batumi: '<path class="fa" d="M40 50V14h6v36"/><path class="fb" d="M38 14h10l-5-6z"/><path d="M40 22h6M40 30h6M40 38h6"/><path d="M16 50c0-12 2-20 6-26"/><path class="fa" d="M22 24c-6-2-12 0-14 4 5-1 9-1 14-4zM22 24c4-5 10-6 14-4-5 1-9 2-14 4zM22 24c-2 5-1 9 2 12 0-4-1-8-2-12z"/><path d="M4 50h56"/><path d="M4 56c5-3 10-3 14 0s9 3 14 0 9-3 14 0 9 3 14 0" opacity=".55"/>',
  // Сванетия: сванские башни на фоне снежной вершины
  svaneti: '<path class="fa" d="M2 46 24 14l10 12 6-6 22 26z"/><path class="fb" d="M24 14l-5 8 5-2 5 2z"/><path class="fa" d="M14 60V30h8v30M40 60V26h8v34"/><path d="M12 30h12M38 26h12"/><path d="M12 30l2-4h8l2 4M38 26l2-4h8l2 4"/><path d="M18 36v3M44 32v3"/><path d="M4 60h56"/>',
  // ворота уровня (тест)
  gate: '<path class="fa" d="M12 60V26h40v34"/><path d="M24 60V45a8 8 0 0 1 16 0v15"/><path d="M10 26h44M13 26v-6h38v6"/><path d="M32 20V7"/><path class="fb" d="M32 7h11l-3 3.5 3 3.5H32z"/>',
  // хачапури по-аджарски: лодочка с яйцом
  khachapuri: '<path class="fa" d="M4 36c8-10 20-14 28-14s20 4 28 14c-8 10-20 14-28 14S12 46 4 36z"/><path class="fb" d="M14 36c6-6 12-8 18-8s12 2 18 8c-6 6-12 8-18 8s-12-2-18-8z"/><circle cx="32" cy="36" r="5"/>',
  // хинкали
  khinkali: '<path class="fa" d="M12 44c0-10 8-18 20-18s20 8 20 18c0 6-8 10-20 10s-20-4-20-10z"/><path class="fb" d="M28 26c0-4 2-8 4-10 2 2 4 6 4 10"/><path d="M20 30c4 4 6 10 6 20M44 30c-4 4-6 10-6 20M32 26v26"/><path d="M8 58h48"/>',
  // квеври — глиняный кувшин для вина, наполовину в земле
  qvevri: '<path class="fa" d="M22 14h20l2 6c8 6 10 14 10 22 0 10-10 16-22 16S10 52 10 42c0-8 2-16 10-22z"/><path class="fb" d="M22 14h20v4H22z"/><path d="M4 36h56" opacity=".55"/><path d="M14 44h36" opacity=".35"/>',
  // гроздь винограда с листом
  grapes: '<path class="fb" d="M34 8c8 0 14 4 16 10-8 2-14 0-16-10z"/><path d="M32 10v8"/><circle class="fa" cx="26" cy="24" r="5"/><circle class="fa" cx="38" cy="24" r="5"/><circle class="fa" cx="32" cy="32" r="5"/><circle class="fa" cx="22" cy="34" r="5"/><circle class="fa" cx="42" cy="34" r="5"/><circle class="fa" cx="28" cy="42" r="5"/><circle class="fa" cx="36" cy="42" r="5"/><circle class="fa" cx="32" cy="51" r="5"/>',
  // чурчхела
  churchkhela: '<path d="M14 6h36"/><path d="M22 6v4M42 6v4"/><path class="fa" d="M18 10h8v42c0 3-2 5-4 5s-4-2-4-5z"/><path class="fb" d="M38 10h8v42c0 3-2 5-4 5s-4-2-4-5z"/><path d="M18 20h8M18 30h8M18 40h8M38 20h8M38 30h8M38 40h8" opacity=".5"/>',
  // рог для вина (ყანწი)
  qantsi: '<path class="fa" d="M8 18c16 0 32 6 42 18 4 5 6 10 4 14-6-2-10-6-14-10C30 30 18 24 8 24z"/><path class="fb" d="M8 18v6"/><path d="M14 20c2 2 2 4 0 6M24 22c2 3 2 6 0 8" opacity=".55"/><path d="M50 50l4 6"/>',
  // крест святой Нины (виноградная лоза, концы перекладины опущены)
  nino: '<path class="fa" d="M30 6h4v52h-4z"/><path class="fa" d="M14 20c4 2 10 2 16 0h4c6 2 12 2 16 0v4c-6 2-12 2-16 0h-4c-6 2-12 2-16 0z"/><path class="fb" d="M14 20c-2 4-2 8 0 10M50 20c2 4 2 8 0 10"/><path d="M24 58h16"/>',
  // пандури — трёхструнный инструмент
  panduri: '<path class="fa" d="M18 40c0-8 6-12 14-12s14 4 14 12-6 16-14 16-14-8-14-16z"/><path class="fa" d="M29 6h6v24h-6z"/><path d="M30 8v42M32 8v42M34 8v42"/><path class="fb" d="M26 6h12v4H26z"/><circle cx="32" cy="42" r="3"/>',
  // горы Кавказа со снежными вершинами
  mountains: '<path class="fa" d="M2 56 20 22l10 14 10-20 22 40z"/><path class="fb" d="M20 22l-5 9 5-3 5 3zM40 16l-6 10 6-3 6 3z"/><path d="M2 56h60"/>',
  // сванская башня
  tower: '<path class="fa" d="M22 60V16h20v44"/><path class="fb" d="M18 16l4-8h20l4 8z"/><path d="M18 16h28"/><path d="M30 26v4M34 26v4M30 40v4M34 40v4"/><path d="M28 60v-8h8v8"/><path d="M8 60h48"/>',
};

export const DECOR = ['khachapuri', 'khinkali', 'qvevri', 'grapes', 'churchkhela', 'qantsi', 'nino', 'panduri', 'mountains', 'tower'];
export const CITY_ART = { A1: 'tbilisi', A2: 'kutaisi', B1: 'batumi', B2: 'svaneti' };

// рисунок по умолчанию (неизвестное имя, финиш пути)
export const FALLBACK_ART = 'grapes';
// картинки экранов знакомства (screens/welcome.js)
export const WELCOME_ART = { w1: 'tbilisi', w2: 'khachapuri', w3: 'gate', wP: 'qvevri', w4: 'grapes' };
