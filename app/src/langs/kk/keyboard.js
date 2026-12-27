// Ввод казахских букв, которых может не быть на телефонной клавиатуре: кнопки ә ғ қ ң ө ұ ү һ і под полем ответа.
// Общий код вызывает langKeyboard(input, { onEnter }) — у каждого языка своя «клавиатура».
import { h } from '../ui.js';

// input — поле ответа или функция, которая его возвращает (несколько полей: пишем в то, где был курсор)
export function langKeyboard(input) {
  const add = (s) => () => {
    const el = typeof input === 'function' ? input() : input;
    if (!el) return;
    const start = el.selectionStart ?? el.value.length;
    const end = el.selectionEnd ?? el.value.length;
    el.value = el.value.slice(0, start) + s + el.value.slice(end);
    el.focus();
    try { el.setSelectionRange(start + s.length, start + s.length); } catch { /* поле без выделения */ }
  };
  return h('div', { class: 'helper-row' },
    ...['ә', 'ғ', 'қ', 'ң', 'ө', 'ұ', 'ү', 'һ', 'і'].map((ch) => h('button', { class: 'chip-btn', type: 'button', onClick: add(ch) }, ch)));
}
