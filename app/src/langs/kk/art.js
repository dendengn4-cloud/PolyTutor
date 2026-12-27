// Рисунки языка: города на карте пути, украшения, картинки знакомства. Общий icons.js берёт их отсюда.
// ---------------------------------------------------------------- рисунки для карты пути (64×64)
// .fa — мягкая заливка акцентным цветом, .fb — заливка «золотом»

export const ART = {
  // Алматы: горы Заилийского Алатау и телебашня на Кок-Тобе
  almaty: '<path class="fa" d="M2 56 18 28l8 10 12-20 24 38z"/><path class="fb" d="M38 18l-6 10 6-3 6 3zM18 28l-4 7 4-2 4 2z"/><path d="M50 56V20"/><path d="M47 30h6M48 24h4"/><path d="M50 20v-8"/><path d="M44 56l6-26 6 26"/><path d="M2 56h60"/>',
  // Туркестан: мавзолей Ходжи Ахмеда Ясави — портал и бирюзовые купола
  turkistan: '<path class="fa" d="M8 60V30h48v30"/><path class="fa" d="M20 60V18h24v42"/><path d="M27 60V40a5 5 0 0 1 10 0v20"/><path class="fb" d="M44 30a8 7 0 0 1 12 0z"/><path class="fb" d="M8 34a6 5 0 0 1 10 0z"/><path d="M20 18h24M20 24h24"/><path d="M4 60h56"/>',
  // Бурабай: скала Окжетпес над озером и сосны
  burabay: '<path class="fa" d="M18 46c0-10 2-20 8-26 4 2 6 8 6 14 2-4 6-6 8-4 2 6 0 12 0 16z"/><path class="fb" d="M8 46l4-14 4 14zM46 46l4-16 4 16zM54 46l3-10 3 10z"/><path d="M2 46h60"/><path d="M4 52c5-3 10-3 14 0s9 3 14 0 9-3 14 0 9 3 14 0" opacity=".55"/><path d="M10 58c5-2 9-2 13 0s9 2 13 0 9-2 13 0" opacity=".35"/>',
  // Астана: монумент «Байтерек» — ствол и золотой шар в кроне
  astana: '<path class="fa" d="M30 60V30h4v30"/><path d="M26 60c2-10 4-20 4-30M38 60c-2-10-4-20-4-30"/><path class="fa" d="M20 26c2-8 6-14 12-16 6 2 10 8 12 16-4 4-8 6-12 6s-8-2-12-6z"/><circle class="fb" cx="32" cy="20" r="6"/><path d="M18 60h28"/><path d="M4 60h10M50 60h10"/>',
  // юрта (киіз үй) с шаныраком
  yurt: '<path class="fa" d="M8 46c0-10 10-20 24-22 14 2 24 12 24 22z"/><path class="fa" d="M8 46h48v12H8z"/><path class="fb" d="M27 25a5 3 0 0 1 10 0"/><path d="M28 58V48h8v10"/><path d="M14 40l8-10M50 40l-8-10M32 24v-4"/><path d="M14 52h8M42 52h8" opacity=".55"/>',
  // домбра — двухструнный инструмент
  dombra: '<path class="fa" d="M22 42c0-8 4-14 10-14s10 6 10 14-4 16-10 16-10-8-10-16z"/><path class="fa" d="M30 6h4v24h-4z"/><path d="M31 8v44M33 8v44"/><path class="fb" d="M27 4h10v4H27z"/><path d="M27 48h10"/><path d="M30 14h4M30 20h4" opacity=".55"/>',
  // шанырак — купол юрты (как на гербе)
  shanyrak: '<circle class="fa" cx="32" cy="32" r="22"/><circle cx="32" cy="32" r="10"/><path class="fb" d="M22 32h20M32 22v20M25 25l14 14M39 25 25 39" stroke-width="2.4"/><path d="M10 32h-6M54 32h6M32 10V4M32 54v6M16 16l-4-4M48 16l4-4M16 48l-4 4M48 48l4 4"/>',
  // баурсаки на блюде
  baursak: '<path d="M6 46c6 8 46 8 52 0"/><path class="fa" d="M6 46h52"/><path class="fb" d="M12 44c0-5 4-8 8-8s8 3 8 8zM26 44c0-6 4-10 8-10s8 4 8 10zM40 44c0-5 4-8 8-8s8 3 8 8z"/><path class="fb" d="M20 36c0-4 3-7 7-7s7 3 7 7zM32 34c0-4 3-7 7-7s7 3 7 7z"/>',
  // кесе с кумысом
  kese: '<path class="fa" d="M12 30h40c0 12-8 20-20 20S12 42 12 30z"/><path class="fb" d="M14 30c4-2 32-2 36 0"/><path d="M24 50l-2 6h20l-2-6"/><path d="M18 38c6 2 22 2 28 0" opacity=".55"/><path d="M28 24c0-3 2-4 2-7M36 24c0-3 2-4 2-7"/>',
  // беркут
  berkut: '<path class="fa" d="M32 18c-6 0-10 4-10 10v10c0 8 4 14 10 18 6-4 10-10 10-18V28c0-6-4-10-10-10z"/><path class="fa" d="M22 30C14 26 6 28 2 34c8 0 14 2 20 8M42 30c8-4 16-2 20 4-8 0-14 2-20 8"/><path class="fb" d="M32 22l6 4-6 2z"/><path d="M28 24h.01" stroke-width="3"/><path d="M28 56l-2 4M36 56l2 4"/>',
  // алматинское яблоко (апорт)
  apple: '<path class="fa" d="M32 20c-6-4-20-2-20 14 0 12 8 22 14 22 3 0 4-2 6-2s3 2 6 2c6 0 14-10 14-22 0-16-14-18-20-14z"/><path d="M32 20c0-6 2-10 6-12"/><path class="fb" d="M34 16c4-6 12-6 14-4-4 6-10 6-14 4z"/>',
  // конь
  horse: '<path class="fa" d="M14 30c4-10 14-16 24-16l6-6 2 8c6 4 8 10 6 16l-6-2-4-6c-4 4-6 8-6 12v20h-4V44c-6 2-10 2-14 0v12h-4z"/><path d="M40 20h.01" stroke-width="3"/><path class="fb" d="M38 14c-4 2-8 6-10 10"/><path d="M10 34c-4 2-6 8-4 14"/><path d="M4 60h56"/>',
  // тюльпан Шренка — степной тюльпан
  tulip: '<path class="fa" d="M22 14c2 6 4 10 10 12 6-2 8-6 10-12-4 2-6 4-10 4s-6-2-10-4z"/><path class="fa" d="M22 14c0 12 4 18 10 18s10-6 10-18"/><path d="M32 32v26"/><path class="fb" d="M32 48c-6-6-12-6-16-4 4 6 10 8 16 4zM32 44c6-6 12-6 16-4-4 6-10 8-16 4z"/>',
  // ворота уровня (тест)
  gate: '<path class="fa" d="M12 60V26h40v34"/><path d="M24 60V45a8 8 0 0 1 16 0v15"/><path d="M10 26h44M13 26v-6h38v6"/><path d="M32 20V7"/><path class="fb" d="M32 7h11l-3 3.5 3 3.5H32z"/>',
  // орнамент «қошқар мүйіз» (бараньи рога)
  ornament: '<path class="fa" d="M32 52V30"/><path class="fa" d="M32 30c-4-10-14-14-20-8-4 4-2 12 4 12 4 0 6-4 4-6"/><path class="fa" d="M32 30c4-10 14-14 20-8 4 4 2 12-4 12-4 0-6-4-4-6"/><path class="fb" d="M26 52h12l-6 6z"/><path d="M32 30l-4-6h8z"/>',
};

export const DECOR = ['yurt', 'dombra', 'shanyrak', 'baursak', 'kese', 'berkut', 'apple', 'horse', 'tulip', 'ornament'];
export const CITY_ART = { A1: 'almaty', A2: 'turkistan', B1: 'burabay', B2: 'astana' };

// рисунок по умолчанию (неизвестное имя, финиш пути)
export const FALLBACK_ART = 'shanyrak';
// картинки экранов знакомства (screens/welcome.js)
export const WELCOME_ART = { w1: 'almaty', w2: 'baursak', w3: 'gate', wP: 'yurt', w4: 'shanyrak' };
