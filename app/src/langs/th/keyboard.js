// Тайская экранная клавиатура (раскладка Kedmanee, как на тайских телефонах и компьютерах).
// ⇧ — второй ряд знаков раскладки (ฎ ฑ ธ ณ ญ ฐ ฤ ฆ ฏ โ ฌ ็ ๋ ษ ศ ซ ฉ ฮ ์ ฒ ฬ ู ๊ ํ ฯ).
// Огласовки и знаки тонов вводятся после согласной, как на обычной тайской клавиатуре. Включена — системная
// клавиатура не выскакивает (inputmode="none"); выключить — «⌨».
import { h, haptic } from '../ui.js';
import { t } from '../i18n.js';

const ROWS = [
  ['ภ', 'ถ', 'ุ', 'ึ', 'ค', 'ต', 'จ', 'ข', 'ช'],
  ['ๆ', 'ไ', 'ำ', 'พ', 'ะ', 'ั', 'ี', 'ร', 'น', 'ย', 'บ', 'ล'],
  ['ฟ', 'ห', 'ก', 'ด', 'เ', '้', '่', 'า', 'ส', 'ว', 'ง'],
  ['ผ', 'ป', 'แ', 'อ', 'ิ', 'ื', 'ท', 'ม', 'ใ', 'ฝ'],
];
const SHIFT = { 'ุ': 'ู', 'ข': 'ฃ', 'ค': 'ฅ', 'ำ': 'ฎ', 'พ': 'ฑ', 'ะ': 'ธ', 'ั': 'ํ', 'ี': '๊', 'ร': 'ณ', 'น': 'ฯ', 'ย': 'ญ',
  'บ': 'ฐ', 'ฟ': 'ฤ', 'ห': 'ฆ', 'ก': 'ฏ', 'ด': 'โ', 'เ': 'ฌ', '้': '็', '่': '๋', 'า': 'ษ', 'ส': 'ศ', 'ว': 'ซ',
  'แ': 'ฉ', 'อ': 'ฮ', 'ื': '์', 'ม': 'ฒ', 'ใ': 'ฬ', 'ฝ': 'ฦ' };
const MARK = /[\u0e31\u0e34-\u0e3a\u0e47-\u0e4e]/;            // знаки над/под согласной — на клавише с кружком ◌
const label = (ch) => (MARK.test(ch) ? '\u25cc' + ch : ch);
const PREF = 'th_keyboard';

function prefOn() {
  try { return localStorage.getItem(PREF) !== 'off'; } catch { return true; }
}
function savePref(on) {
  try { localStorage.setItem(PREF, on ? 'on' : 'off'); } catch { /* приватный режим */ }
}

// замена n символов перед курсором на text
function replaceBefore(input, n, text) {
  const start = input.selectionStart ?? input.value.length;
  const end = input.selectionEnd ?? input.value.length;
  const from = Math.max(0, start - n);
  input.value = input.value.slice(0, from) + text + input.value.slice(end);
  const pos = from + text.length;
  try { input.setSelectionRange(pos, pos); } catch { /* ignore */ }
  input.dispatchEvent(new Event('input', { bubbles: true }));
}
function backspace(input) {
  const start = input.selectionStart ?? input.value.length;
  const end = input.selectionEnd ?? input.value.length;
  replaceBefore(input, start !== end ? 0 : 1, '');
}

// Элемент: переключатель и (если включена) клавиатура. input — поле, массив полей или функция, которая возвращает поле.
export function langKeyboard(input, { onEnter } = {}) {
  const getter = typeof input === 'function' ? input : null;
  const fields = getter ? [] : (Array.isArray(input) ? input.filter(Boolean) : [input]);
  let current = fields[0];
  for (const f of fields) f.addEventListener('focus', () => { current = f; });
  const target = () => (getter ? getter() : current);
  let on = prefOn();
  let shift = false;
  const keys = [];
  const key = (lbl, fn, cls = '') => h('button', {
    class: `hk-key ${cls}`, type: 'button', tabindex: '-1',
    onPointerdown: (e) => e.preventDefault(),              // поле ввода не теряет фокус и курсор
    onClick: () => { haptic(); const el = target(); if (el) fn(el); },
  }, lbl);
  const drawShift = () => keys.forEach(([b, ch]) => { b.textContent = label(shift && SHIFT[ch] ? SHIFT[ch] : ch); });
  const rows = ROWS.map((row, i) => h('div', { class: 'hk-row' },
    i === 3 ? key('⇧', () => { shift = !shift; drawShift(); }, 'hk-wide hk-shift') : null,
    row.map((ch) => {
      const b = key(label(ch), (el) => { replaceBefore(el, 0, shift && SHIFT[ch] ? SHIFT[ch] : ch); if (shift) { shift = false; drawShift(); } });
      keys.push([b, ch]);
      return b;
    }),
    i === 3 ? key('⌫', (el) => backspace(el), 'hk-wide') : null));
  const grid = h('div', { class: 'hk-grid hk-th' }, rows,
    h('div', { class: 'hk-row' },
      key('?', (el) => replaceBefore(el, 0, '?'), 'hk-wide'),
      key(t('kbSpace'), (el) => replaceBefore(el, 0, ' '), 'hk-space'),
      key('.', (el) => replaceBefore(el, 0, '.'), 'hk-wide'),
      onEnter ? key('↵', () => onEnter(), 'hk-wide hk-enter') : null));
  const toggle = h('button', { class: 'chip-btn hk-toggle', type: 'button' });
  const allFields = () => (getter ? [getter()].filter(Boolean) : fields);
  const apply = () => {
    grid.hidden = !on;
    for (const f of allFields()) f.setAttribute('inputmode', on ? 'none' : 'text');
    toggle.textContent = on ? `⌨ ${t('kbSystem')}` : '⌨ ไทย';
  };
  toggle.addEventListener('click', () => {
    on = !on; savePref(on); apply();
    const el = target(); if (el) { el.blur(); setTimeout(() => el.focus(), 30); }
  });
  apply();
  return h('div', { class: 'hk' }, h('div', { class: 'helper-row' }, toggle), grid);
}
