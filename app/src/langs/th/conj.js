// В тайском слова не изменяются: таблиц форм глаголов и существительных нет (FEATURES.MORPH = false).
// Файл нужен общему коду — те же функции, что у других языков; кнопки форм не показываются, экран форм пустой.
import { h, mount } from '../ui.js';

export function setConjApp() {}
export const loadMorph = () => Promise.resolve({});
export const canConjugate = () => false;
export const canDecline = () => false;
export async function conjSheet() {}
export async function declSheet() {}
export async function renderConj() {
  mount(h('div', { class: 'screen' }));
}
