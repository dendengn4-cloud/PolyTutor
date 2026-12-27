// Пробный экзамен по языку (TOPIK, КАЗТЕСТ, YKI и т. п.): описание — app_config 'lang_exam' языка
// (supabase/common/20261112090000_lang_exam.sql, supabase/lang/<код>/). Сначала выбор части (уровня) с лучшим
// результатом, затем вопросы (examrun.js): значение слова, пропуск в предложении (с подсказкой — значением слова),
// вопросы тем грамматики. В конце — процент и уровень по порогам экзамена; попытка сохраняется.
import { rpc } from '../api.js';
import { t, getLang, tierName } from '../i18n.js';
import { h, mount, spinner, haptic } from '../ui.js';
import { icon } from '../icons.js';
import { translitLine } from '../exercise-view.js';
import { runExam, reviewList, saveAttempt, loadAttempts, attemptsCard, bestLine, resultIcon } from './examrun.js';

const LL = () => (getLang() === 'en' ? 'en' : getLang() === 'ru' ? 'ru' : 'uz');   // uz — колонки изучаемого языка
const pickL = (o) => (o ? o[LL()] || o.ru || '' : '');

function locked(need, app) {
  mount(h('div', { class: 'screen' }, h('h1', {}, t('lxTitle')),
    h('div', { class: 'card note gold' }, icon('lock'), h('div', {}, h('div', {}, t('lockedTier', tierName(need))),
      h('button', { class: 'btn btn-small', type: 'button', onClick: () => app.go('subscription', { tier: need }) }, t('toSubscription'))))));
}

export function gradeFor(grades, pct) {
  let g = null;
  for (const x of grades || []) if (pct >= x.min) g = x.label;
  return g;
}

export async function renderLangExam(app) {
  mount(spinner(t('loading')));
  const [info, att] = await Promise.all([rpc('language_exam', {}), loadAttempts('lang')]);
  if (info.error === 'no_exam') { mount(h('div', { class: 'screen' }, h('div', { class: 'card empty' }, h('p', {}, t('examEmpty'))))); return; }
  if (info.error) throw new Error(info.error);
  mount(h('div', { class: 'screen' },
    h('h1', {}, pickL(info.name) || t('lxTitle')),
    h('p', { class: 'small muted' }, pickL(info.note)),
    h('div', { class: 'label' }, t('lxPick')),
    (info.parts || []).map((p) => h('button', { class: 'card sub-card', type: 'button', onClick: () => partScreen(app, p, att[p.code]) },
      h('span', { class: 'tile-icon gold' }, icon('test')),
      h('div', {}, h('b', {}, pickL(p.title)),
        h('div', { class: 'small muted' }, t('lxPartSub', p.n, (p.grades || []).map((g) => g.label).join(' · '))),
        att[p.code] ? h('div', { class: 'small ok' }, bestLine(att[p.code])) : null),
      icon('chevron', 'ic chev'))),
    h('button', { class: 'btn btn-secondary', type: 'button', onClick: () => app.back() }, t('back'))));
}

function partScreen(app, p, sum) {
  mount(h('div', { class: 'screen' },
    h('h1', {}, pickL(p.title)),
    h('p', {}, t('lxPartSub', p.n, (p.grades || []).map((g) => g.label).join(' · '))),
    attemptsCard(sum),
    h('button', { class: 'btn btn-big', type: 'button', onClick: () => runPart(app, p.code) }, t('examStart')),
    h('button', { class: 'btn btn-secondary', type: 'button', onClick: () => renderLangExam(app) }, t('back'))));
}

async function runPart(app, code) {
  mount(spinner(t('loading')));
  const data = await rpc('language_exam', { p_part: code });
  if (data.error === 'locked_tier') return locked(data.need, app);
  if (data.error) throw new Error(data.error);
  const qs = data.questions || [];
  if (!qs.length) { mount(h('div', { class: 'screen' }, h('div', { class: 'card empty' }, h('p', {}, t('examEmpty'))))); return; }
  const L = LL();
  const SEC = { 1: t('lxSecVocab'), 2: t('lxSecFill'), 3: t('lxSecGrammar') };
  runExam({
    qs, L,
    label: (q) => SEC[q.sec] || '',
    content: (q) => {
      const hint = L === 'ru' ? q.h_ru : q.h_en;
      return h('div', {},
        h('p', {}, h('b', {}, q[`p_${L}`] || q.p_ru)),
        q.text ? h('div', { class: q.sec === 1 ? 'word-uz' : 'ex-uz' }, q.text) : null,
        q.text && q.sec === 1 ? translitLine(q.text) : null,
        hint ? h('div', { class: 'small muted' }, t('lxHint', hint)) : null);
    },
    after: (q) => (q.full ? h('div', { class: 'quote small' }, icon('learn'), h('span', {}, q.full, L === 'ru' && q.tr_ru ? ` — ${q.tr_ru}` : '')) : ''),
    finish: async (res) => {
      const pct = res.ok / res.total;
      const grade = gradeFor(data.grades, pct);
      haptic(grade ? 'success' : 'error');
      mount(spinner(t('loading')));
      const att = await saveAttempt('lang', code, res, !!grade, grade);
      mount(h('div', { class: 'screen' },
        h('div', { class: 'card center-text' },
          resultIcon(!!grade),
          h('h2', {}, grade ? t('lxGrade', grade) : t('lxNoGrade')),
          h('p', {}, t('lxResult', res.ok, res.total, Math.round(pct * 100))),
          h('p', { class: 'small muted' }, pickL(data.note))),
        att ? attemptsCard(att[code]) : null,
        reviewList(qs, res.answers, L, (q) => q.full || q.text || q[`p_${L}`] || q.p_ru),
        h('button', { class: 'btn', type: 'button', onClick: () => runPart(app, code) }, t('examAgain')),
        h('button', { class: 'btn btn-secondary', type: 'button', onClick: () => renderLangExam(app) }, t('back'))));
    },
  });
}
