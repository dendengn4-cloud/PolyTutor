// Общий ход пробных экзаменов (на гражданство — exam.js, по языку — langexam.js): вопрос за вопросом с разбором,
// «Завершить» в любой момент (с подтверждением; вопросы без ответа — ошибки), итог с разбором ошибок
// («ваш ответ» и верный), сохранение попытки (exam_attempt_save) и блок «Ваши попытки» (exam_attempts_list).
import { rpc } from '../api.js';
import { t, formatDate } from '../i18n.js';
import { h, mount, haptic } from '../ui.js';
import { icon } from '../icons.js';

// q: { o_ru, o_uz, o_en, c } + то, что рисует content(q); L — 'ru' | 'uz' | 'en'
export function runExam({ qs, L, label, content, after, finish }) {
  const answers = new Array(qs.length).fill(null);
  let i = 0, ok = 0, done = false;
  const opts = (q) => q[`o_${L}`] || q.o_ru;
  const end = () => {
    if (done) return;
    done = true;
    finish({ ok, total: qs.length, answers, answered: answers.filter((a) => a !== null).length });
  };
  const step = () => {
    if (i >= qs.length) return end();
    const q = qs[i];
    const o = opts(q);
    let answered = false;
    const fb = h('div', {});
    const next = h('button', { class: 'btn btn-big', type: 'button', hidden: true, onClick: () => { i++; step(); } },
      i + 1 < qs.length ? t('next') : t('examFinish'));
    const buttons = o.map((text, k) => h('button', { class: 'option', type: 'button', onClick: () => {
      if (answered) return;
      answered = true;
      answers[i] = k;
      const right = k === q.c;
      if (right) ok++;
      haptic(right ? 'success' : 'error');
      buttons.forEach((b, n) => { b.disabled = true; if (n === q.c) b.classList.add('right'); else if (n === k) b.classList.add('wrong'); });
      score.textContent = t('examScore', ok);
      fb.replaceChildren(h('div', { class: `small ${right ? 'ok' : 'err'}` }, right ? t('examRight') : t('examWrong', o[q.c])), after ? after(q, right) : '');
      next.hidden = false;
      next.focus({ preventScroll: true });
    } }, text));
    // «Завершить»: первое нажатие спрашивает, второе завершает
    let armed = false;
    const stop = h('button', { class: 'btn btn-small btn-secondary', type: 'button', onClick: () => {
      if (!armed) { armed = true; stop.textContent = t('examFinishSure'); stop.classList.add('warn'); return; }
      end();
    } }, t('examFinish'));
    const score = h('span', { class: 'chip' }, t('examScore', ok));
    mount(h('div', { class: 'screen' },
      h('div', { class: 'row' }, h('span', { class: 'muted small' }, `${i + 1}/${qs.length}`), score, h('span', { class: 'spacer' }), stop),
      h('div', { class: 'track', style: { margin: '6px 0 12px' } }, h('div', { class: 'fill strong', style: { width: `${Math.round((i / qs.length) * 100)}%` } })),
      label ? h('div', { class: 'label' }, label(q)) : null,
      h('div', { class: 'card' }, content(q), h('div', { class: 'options' }, buttons)),
      fb, next));
  };
  step();
}

// разбор: вопросы с ошибкой и без ответа — «ваш ответ» и верный
export function reviewList(qs, answers, L, title) {
  const bad = qs.map((q, n) => [q, answers[n]]).filter(([q, a]) => a !== q.c);
  if (!bad.length) return null;
  return [h('h2', {}, t('examReview')), h('div', { class: 'card' }, bad.map(([q, a]) => {
    const o = q[`o_${L}`] || q.o_ru;
    return h('div', { class: 'pay-row' }, h('div', {},
      h('b', {}, title(q)),
      h('div', { class: 'small err' }, t('examYour', a === null ? t('examNoAnswer') : o[a])),
      h('div', { class: 'small ok' }, o[q.c])));
  }))];
}

// сохранить попытку (ошибка сохранения не мешает показать итог)
export async function saveAttempt(kind, part, res, passed, grade) {
  if (!res.answered) return null;
  try {
    const r = await rpc('exam_attempt_save', { p_kind: kind, p_part: part || '', p_ok: res.ok, p_total: res.total, p_passed: !!passed, p_grade: grade || null });
    return r && !r.error ? r : null;
  } catch { return null; }
}

export async function loadAttempts(kind) {
  try { const r = await rpc('exam_attempts_list', { p_kind: kind }); return r && !r.error ? r : {}; } catch { return {}; }
}

// блок «Ваши попытки» одной части: лучший результат и 5 последних
export function attemptsCard(sum) {
  if (!sum || !sum.count) return h('div', { class: 'card' }, h('div', { class: 'small muted' }, t('examNoAttempts')));
  return h('div', { class: 'card' },
    h('div', { class: 'row-between' }, h('b', {}, t('examAttempts')),
      h('span', { class: `chip ${sum.passed ? 'accent' : ''}` }, t('examBest', sum.best), sum.best_grade ? ` · ${sum.best_grade}` : '')),
    (sum.last || []).map((a) => h('div', { class: 'pay-row' },
      h('span', { class: 'small muted' }, formatDate(a.at)),
      h('span', { class: 'small' }, `${a.ok}/${a.total} — ${Math.round((a.ok * 100) / a.total)}%`),
      h('span', { class: `small ${a.passed ? 'ok' : 'err'}` }, a.grade || t(a.passed ? 'examMarkPass' : 'examMarkFail')))));
}

export function bestLine(sum) {
  if (!sum || !sum.count) return '';
  return `${t('examBest', sum.best)}${sum.best_grade ? ` · ${sum.best_grade}` : ''}`;
}

export const resultIcon = (good) => h('div', { class: 'result-icon' }, icon(good ? 'trophy' : 'target'));
