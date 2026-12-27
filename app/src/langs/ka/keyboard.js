// Грузинская экранная клавиатура для ответов на грузинском.
// Грузинской раскладки на телефоне часто нет, поэтому — полная клавиатура: 33 буквы мхедрули в порядке алфавита.
// Включена — системная клавиатура не выскакивает (inputmode="none"); выключить можно кнопкой «⌨».
import { h, haptic } from '../ui.js';
import { t } from '../i18n.js';

const ROWS = [
  ['ა', 'ბ', 'გ', 'დ', 'ე', 'ვ', 'ზ', 'თ', 'ი'],
  ['კ', 'ლ', 'მ', 'ნ', 'ო', 'პ', 'ჟ', 'რ', 'ს'],
  ['ტ', 'უ', 'ფ', 'ქ', 'ღ', 'ყ', 'შ', 'ჩ', 'ც'],
  ['ძ', 'წ', 'ჭ', 'ხ', 'ჯ', 'ჰ', '-', '?'],
];
const PREF = 'ka_keyboard';

function prefOn() {
  try { return localStorage.getItem(PREF) !== 'off'; } catch { return true; }
}
function savePref(on) {
  try { localStorage.setItem(PREF, on ? 'on' : 'off'); } catch { /* приватный режим — без запоминания */ }
}

function insert(input, text) {
  const start = input.selectionStart ?? input.value.length;
  const end = input.selectionEnd ?? input.value.length;
  input.value = input.value.slice(0, start) + text + input.value.slice(end);
  const pos = start + text.length;
  try { input.setSelectionRange(pos, pos); } catch { /* type=text — всегда можно */ }
  input.dispatchEvent(new Event('input', { bubbles: true }));
}
function backspace(input) {
  const start = input.selectionStart ?? input.value.length;
  const end = input.selectionEnd ?? input.value.length;
  if (start !== end) { insert(input, ''); return; }
  if (start === 0) return;
  const cut = 1;
  input.value = input.value.slice(0, start - cut) + input.value.slice(end);
  try { input.setSelectionRange(start - cut, start - cut); } catch { /* ignore */ }
  input.dispatchEvent(new Event('input', { bubbles: true }));
}

// Возвращает элемент: строка с переключателем и (если включена) клавиатура под полем ввода.
// input — поле, массив полей или функция, которая возвращает поле (таблицы форм: пишем туда, где был курсор).
export function langKeyboard(input, { onEnter } = {}) {
  const resolve = typeof input === 'function' ? input : null;
  const fields = resolve ? [] : (Array.isArray(input) ? input.filter(Boolean) : [input]);
  let current = fields[0];
  for (const f of fields) f.addEventListener('focus', () => { current = f; });
  const el = () => (resolve ? resolve() : current);
  input = new Proxy({}, {
    get: (_, k) => { const t0 = el(); const v = t0[k]; return typeof v === 'function' ? v.bind(t0) : v; },
    set: (_, k, v) => { el()[k] = v; return true; },
  });
  let on = prefOn();
  const key = (label, fn, cls = '') => h('button', {
    class: `hk-key ${cls}`, type: 'button', tabindex: '-1',
    onPointerdown: (e) => e.preventDefault(),          // поле ввода не теряет фокус и курсор
    onClick: () => { haptic(); fn(); },
  }, label);
  const grid = h('div', { class: 'hk-grid' },
    ROWS.map((row) => h('div', { class: 'hk-row' }, row.map((ch) => key(ch, () => insert(input, ch))))),
    h('div', { class: 'hk-row' },
      key(t('kbSpace'), () => insert(input, ' '), 'hk-space'),
      key('⌫', () => backspace(input), 'hk-wide'),
      onEnter ? key('↵', () => onEnter(), 'hk-wide hk-enter') : null));
  const toggle = h('button', { class: 'chip-btn hk-toggle', type: 'button' });
  const apply = () => {
    grid.hidden = !on;
    for (const f of fields) f.setAttribute('inputmode', on ? 'none' : 'text');
    toggle.textContent = on ? `⌨ ${t('kbSystem')}` : `⌨ ${t('kbArmenian')}`;   // kbArmenian = «грузинская» (i18n-lang.js)
  };
  toggle.addEventListener('click', () => { on = !on; savePref(on); apply(); input.blur(); setTimeout(() => input.focus(), 30); });
  apply();
  return h('div', { class: 'hk' }, h('div', { class: 'helper-row' }, toggle), grid);
}
