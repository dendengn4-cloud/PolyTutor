// Пробный экзамен на гражданство (sv, ko, kk, hy, ka): вопросы курса обществознания (у части языков — и истории)
// из civics_exam; число вопросов и порог сдачи задаёт функция языка (pass). Сначала экран с правилами и прошлыми
// попытками, затем вопросы (examrun.js); после каждого ответа — верный вариант и цитата из темы; попытка сохраняется.
import { rpc } from '../api.js';
import { t, getLang, tierName } from '../i18n.js';
import { h, mount, spinner, haptic } from '../ui.js';
import { icon } from '../icons.js';
import { runExam, reviewList, saveAttempt, loadAttempts, attemptsCard, resultIcon } from './examrun.js';

const LL = () => (getLang() === 'en' ? 'en' : getLang() === 'ru' ? 'ru' : 'uz');   // uz — колонки изучаемого языка

export async function renderExam(app) {
  mount(spinner(t('loading')));
  const att = await loadAttempts('civics');
  mount(h('div', { class: 'screen' },
    h('h1', {}, t('examTitle')),
    h('p', {}, t('examShort')),
    h('p', { class: 'small muted' }, t('examNote')),
    attemptsCard(att['']),
    h('button', { class: 'btn btn-big', type: 'button', onClick: () => start(app) }, t('examStart')),
    h('button', { class: 'btn btn-secondary', type: 'button', onClick: () => app.back() }, t('back'))));
}

async function start(app) {
  mount(spinner(t('loading')));
  const data = await rpc('civics_exam');
  if (data.error === 'locked_tier') {
    mount(h('div', { class: 'screen' }, h('h1', {}, t('examTitle')),
      h('div', { class: 'card note gold' }, icon('lock'), h('div', {}, h('div', {}, t('lockedTier', tierName(data.need))),
        h('button', { class: 'btn btn-small', type: 'button', onClick: () => app.go('subscription', { tier: data.need }) }, t('toSubscription'))))));
    return;
  }
  if (data.error) throw new Error(data.error);
  const qs = data.questions || [];
  if (!qs.length) { mount(h('div', { class: 'screen' }, h('div', { class: 'card empty' }, h('p', {}, t('examEmpty'))))); return; }
  const L = LL();
  const pass = data.pass || 0.7;
  runExam({
    qs, L,
    label: (q) => q[`unit_${L}`] || q.unit,
    content: (q) => h('p', {}, h('b', {}, q[`p_${L}`] || q.p_ru)),
    after: (q) => (q.quote ? h('div', { class: 'quote small' }, icon('learn'), h('span', {}, `«${q.quote}»`)) : ''),
    finish: async (res) => {
      const pct = res.ok / res.total;
      const passed = pct >= pass;
      haptic(passed ? 'success' : 'error');
      mount(spinner(t('loading')));
      const att = await saveAttempt('civics', '', res, passed, null);
      mount(h('div', { class: 'screen' },
        h('div', { class: 'card center-text' },
          resultIcon(passed),
          h('h2', {}, t(passed ? 'examPassed' : 'examFailed')),
          h('p', {}, t('examResultP', res.ok, res.total, Math.round(pct * 100), Math.round(pass * 100))),
          h('p', { class: 'small muted' }, t('examNote'))),
        att ? attemptsCard(att['']) : null,
        reviewList(qs, res.answers, L, (q) => q[`p_${L}`] || q.p_ru),
        h('button', { class: 'btn', type: 'button', onClick: () => start(app) }, t('examAgain')),
        h('button', { class: 'btn btn-secondary', type: 'button', onClick: () => app.back() }, t('back'))));
    },
  });
}
