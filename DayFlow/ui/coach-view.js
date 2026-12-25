window.createCoachView = function createCoachView(ui) {
  'use strict';
  const M = window.DayFlowModel;
  const C = window.DayFlowCoach;
  const { state, date, get, go, dialog, dialogBody, showEditor, toggle, mutate, undo, toast, render,
    $, $$, esc, entity, icon, button, iconButton, textButton, priority, empty, input, select } = ui;
  const tabs = { brief: ['Daily brief', 'sun'], board: ['Task board', 'board'], review: ['Weekly review', 'chart'] };
  const stages = [['todo', 'To do'], ['active', 'In progress'], ['done', 'Done']];
  let tab = 'brief', question = '', draft = '', scope = 'today', category = '';
  let focus, preview, dragging;
  const main = $('#main');
  const attr = e => entity(e.kind, e.item.id);
  const iconFor = kind => ({ task: 'tasks', routine: 'repeat', school: 'school' })[kind];
  const isOpen = () => {
    const item = focus && get(focus.kind, focus.id);
    return item && !item.done && !(focus.kind === 'routine' && (item.history[date()] || !M.scheduled(item, date())));
  };

  function page() {
    const details = M.human(date(), { weekday: 'long', month: 'long', day: 'numeric' });
    const action = tab === 'brief' ? button('Plan my day', 'coachPlan', 'calendar', '', 'primary')
      : tab === 'board' ? button('New task', 'new', 'plus', 'data-kind="task"', 'primary')
      : button('Review in Notes', 'coachNote', 'note', '', 'primary');
    return `<div class="coach">
      <header class="coach-title"><div><h1>Productivity Coach</h1><span>${esc(details)}</span></div>${action}</header>
      <nav aria-label="Coach views" class="coach-tabs">${Object.entries(tabs).map(([key, [label, symbol]]) =>
        `<button data-action="coachTab" data-value="${key}" aria-pressed="${tab === key}">${icon(symbol, 16)}${label}</button>`).join('')}</nav>
      ${({ brief, board, review })[tab]()}</div>`;
  }

  function focusButton(entry, minutes) {
    const duration = minutes || Math.min(entry.minutes, 25);
    return button(`Focus · ${duration} min`, 'coachStart', 'play', `${attr(entry)} data-minutes="${duration}"`, 'primary');
  }

  function hero(entry) {
    const current = isOpen() && get(focus.kind, focus.id);
    const task = current ? (focus.kind === 'task' && current) : (entry?.kind === 'task' && entry.item);
    const next = task?.subtasks?.find(step => !step.done);
    const title = current ? current.title : entry?.item.title || 'Your queue is clear';
    const detail = current ? (focus.finished ? 'Take a breather. Choose whether to finish the task or return to it later.'
      : 'Keep this one thing in view. The timer keeps running as you move around DayFlow.')
      : entry ? `${entry.reason}. ${C.hint(entry)}` : 'Enjoy the space, or add a task to get a recommendation.';
    const actions = current ? `<strong class="coach-timer" data-countdown></strong>
        ${focus.finished ? '' : iconButton(focus.paused ? 'Resume' : 'Pause', 'coachPause', focus.paused ? 'play' : 'pause')}
        ${focus.kind !== 'school' ? button('Mark done', 'coachDone', 'check', '', 'primary') : ''}
        ${button('End focus', 'coachStop')}`
      : entry ? focusButton(entry) + button('Open ' + (entry.kind === 'school' ? entry.item.type : entry.kind), 'edit', 'arrow', attr(entry))
        + (task && !task.subtasks.length ? button('Break it down', 'coachSteps', 'tasks', attr(entry)) : '')
      : button('Add a task', 'new', 'plus', 'data-kind="task"', 'primary');
    const step = next ? `<button class="coach-step" data-action="coachCheck" ${entity('task', task.id)} data-step="${esc(next.id)}">
      ${icon('tasks', 16)}<span>${esc(next.title)}</span><small>${task.subtasks.filter(s => s.done).length}/${task.subtasks.length}</small></button>` : '';
    return `<section class="coach-hero">
      <div class="coach-sky"></div><div class="coach-copy">
      <div class="coach-label">${icon(current ? 'clock' : 'spark', 17)}${current ? focus.finished ? 'Focus complete' : focus.paused ? 'Focus paused' : 'In focus' : 'Suggested focus'}</div>
      <h2>${esc(title)}</h2><p>${esc(next && !current ? entry.reason + '. Check off the next step when you finish it.' : detail)}</p>${step}<div class="coach-cta">${actions}</div></div></section>`;
  }

  function row(entry, detail, prefix = '', action = '') {
    return `<div class="coach-row">${prefix || icon(iconFor(entry.kind), 17)}
      <button data-action="edit" ${attr(entry)}><strong>${esc(entry.item.title)}</strong><small>${esc(detail)}</small></button>
      ${action || iconButton('Open ' + entry.item.title, 'edit', 'chevron', attr(entry))}</div>`;
  }

  function deadlineList(rows) {
    return rows.map(e => row(e, [e.item.type === 'exam' ? 'Exam' : 'Due', M.human(e.due), M.clock(e.time)].filter(Boolean).join(' · '))).join('');
  }

  function answer() {
    if (!question) return '';
    const result = C.answer(state(), question);
    return `<section class="coach-answer" aria-live="polite">
      <div>${icon('spark', 16)}<strong>${esc(question)}</strong>${iconButton('Dismiss answer', 'coachDismiss', 'x')}</div>
      <p>${esc(result.text)}</p>${result.rows?.length ? deadlineList(result.rows) : ''}
      ${result.entry ? `<div class="coach-cta">${isOpen() ? '' : focusButton(result.entry, result.minutes)}${textButton('Open item', 'edit', attr(result.entry))}</div>` : ''}
      ${result.tab ? textButton('See weekly review', 'coachTab', 'data-value="review"') : ''}
      ${result.plan ? textButton('Plan my day', 'coachPlan') : ''}</section>`;
  }

  function brief() {
    const entries = C.candidates(state(), date());
    const queue = entries.filter(e => isOpen() ? e.item.id !== focus.id : e !== entries[0]);
    const timeline = M.timeline(state(), date()).filter(item => !item.done);
    const prompts = ['I have 15 minutes', 'What’s due?', 'Am I overloaded?', 'I’m stuck'];
    return `${hero(entries[0])}
      <section class="card coach-ask">
        <form id="coach-question">${icon('spark', 20)}
          <input type="text" aria-label="Ask your coach" autocomplete="off" maxlength="250" placeholder="Ask about your tasks, deadlines or habits…" value="${esc(draft)}">
          <button type="submit" title="Ask coach" aria-label="Ask coach">${icon('arrow', 18)}</button>
        </form>
        <div class="coach-prompts">${prompts.map(text => `<button data-action="coachAsk" data-value="${text}">${text}</button>`).join('')}
          <span title="Answers use local rules and your saved items.">${icon('lock', 13)} Offline</span></div>
        ${answer()}</section>
      <div class="coach-grid"><section class="card">
        <div class="card-head"><h2>${icon('target', 17)}Next in line</h2>${textButton('Board', 'coachTab', 'data-value="board"')}</div>
        ${queue.slice(0, 4).map((e, i) => row(e, e.reason, `<b class="coach-rank">${i + 1}</b>`,
          isOpen() ? '' : iconButton('Focus on ' + e.item.title, 'coachStart', 'play', `${attr(e)} data-minutes="${Math.min(e.minutes, 25)}"`))).join('') || empty('Nothing else waiting.')}
      </section><section class="card">
        <div class="card-head"><h2>${icon('clock', 17)}Today’s schedule</h2>${iconButton('Plan my day', 'coachPlan', 'calendar')}</div>
        ${timeline.map(item => row({ kind: item.kind, item }, item.detail, `<time>${esc(M.clock(item.time))}</time>`)).join('') || empty('Plan your day to add a time block.', 'calendar')}
      </section></div>`;
  }

  function board() {
    const categories = [...new Set(state().tasks.map(t => t.category).filter(Boolean))].sort();
    if (!categories.includes(category)) category = '';
    const tasks = state().tasks.filter(t => (!category || t.category === category) &&
      (scope === 'all' || (scope === 'today' ? t.date === date() : t.date >= date() && t.date <= M.shift(date(), 6))));
    const card = task => `<article draggable="true" class="board-task" data-board-id="${esc(task.id)}">
      <div>${priority(task.priority)}${icon('grip', 15)}</div>
      <button data-action="edit" ${entity('task', task.id)}>${esc(task.title)}</button>
      <p>${esc([task.category, scope !== 'today' ? M.human(task.date) : '', M.clock(task.start), task.duration ? task.duration + ' min' : ''].filter(Boolean).join(' · '))}</p>
      ${task.subtasks.length ? `<small>${icon('tasks', 14)} ${task.subtasks.filter(s => s.done).length} of ${task.subtasks.length} steps</small>` : ''}
      <select aria-label="Status of ${esc(task.title)}" data-status-id="${esc(task.id)}">${select(stages, C.status(task))}</select></article>`;
    return `<div class="board-filters"><select id="board-scope" aria-label="Board dates">${select([['today', 'Today'], ['week', 'Next 7 days'], ['all', 'All dates']], scope)}</select>
      <select id="board-category" aria-label="Board category">${select([['', 'All categories'], ...categories.map(c => [c, c])], category)}</select>
      <span>Drag a task or change its status.</span></div>
      <div class="coach-board">${stages.map(([key, label]) => {
        const items = tasks.filter(task => C.status(task) === key);
        return `<section class="board-column" data-stage="${key}"><h2><i></i>${label}<span>${items.length}</span></h2>
          ${items.map(card).join('') || '<div class="board-empty">Drop a task here</div>'}</section>`;
      }).join('')}</div>`;
  }

  function review() {
    const r = C.review(state(), date());
    const rows = C.deadlines(state(), date());
    const strongest = r.best.total ? `${M.human(r.best.key, { weekday: 'long' })} was your busiest day with ${C.count(r.best.total, 'completion')}. ` : '';
    return `<div class="coach-grid"><section class="card coach-week">
      <div class="card-head"><h2>${icon('chart', 17)}Last seven days</h2><span>${M.human(r.days[0].key)} – ${M.human(date())}</span></div>
      <div class="coach-plot">${r.days.map(d => `<div title="${d.tasks} tasks, ${d.routines} routines">
        <strong>${d.total}</strong><i style="height:${Math.max(3, 94 * d.total / Math.max(1, r.best.total))}px"></i>
        <span>${M.weekdays[M.dateAt(d.key).getDay()]}</span></div>`).join('')}</div>
      <div class="coach-totals">${[[r.tasks, 'Tasks done'], [r.routines, 'Routines done'], [r.active, 'Active days']].map(([n, label]) =>
        `<div><strong>${n}</strong>${label}</div>`).join('')}</div>
      <div class="coach-advice"><h3>${icon('spark', 16)} Coach’s take</h3><p>${esc(strongest + r.advice)}</p>
      ${textButton('Write a reflection', 'coachNote')}</div></section>
      <section class="card"><div class="card-head"><h2>${icon('flag', 17)}Deadlines through ${M.human(M.shift(date(), 7))}</h2></div>
      ${deadlineList(rows) || empty('No outstanding deadlines this week.', 'check')}</section></div>`;
  }

  function reviewNote() {
    const existing = state().notes.find(note => note.reviewDate === date());
    if (existing) return showEditor('note', existing.id);
    const r = C.review(state(), date());
    const upcoming = C.deadlines(state(), date()).slice(0, 5).map(e => `• ${M.human(e.due)}   ${e.item.title}`).join('\n');
    const body = [`${r.tasks} tasks completed · ${r.routines} routines checked off · ${r.active} active days`, r.advice,
      upcoming && 'Deadlines\n' + upcoming, 'What worked well?\n', 'What got in the way?\n', 'My top three priorities\n1. \n2. \n3. '].filter(Boolean).join('\n\n');
    showEditor('note', '', { review: { title: `Weekly review · ${M.human(r.days[0].key)} – ${M.human(date())}`, body, reviewDate: date() } });
  }

  function planDialog() {
    const start = Math.max(480, C.windowStart(date()));
    const late = start > 1380;
    dialogBody('Plan my day', 'calendar', `<div class="dialog-body coach-planner">
      <div class="coach-range">${input('Day', 'plan-day', late ? M.shift(date(), 1) : date(), 'date', `min="${date()}" required`)}
      ${input('From', 'plan-from', late ? '08:00' : C.hhmm(start), 'time', 'required')}
      ${input('Until', 'plan-to', late || start < 1260 ? '22:00' : '23:59', 'time', 'required')}</div>
      <p>Choose blocks to add. Existing times stay put. Untimed tasks without estimates and new study blocks use 25 min. Timed routines reserve 15 min and exams reserve an hour.</p>
      <div id="coach-preview" aria-live="polite"></div></div>
      <footer class="dialog-foot"><span class="coach-selected"></span><div class="push"></div>${button('Cancel', 'close')}${button('Apply plan', 'coachApply', 'check', '', 'primary')}</footer>`);
    refreshPlan();
  }

  function calculate() {
    const [day, from, to] = $$('.coach-range input');
    if (![day, from, to].every(el => el.validity.valid) || day.value < date() || from.value >= to.value) return null;
    return { date: day.value, ...C.plan(state(), day.value, from.value, to.value) };
  }

  function refreshPlan() {
    preview = calculate();
    const p = preview;
    const box = $('#coach-preview');
    if (!p || p.start >= p.end) box.innerHTML = empty('Choose a future time range on the same day.', 'clock');
    else {
      const blocks = p.slots.map((slot, i) => `<label class="coach-block">
        <input type="checkbox" checked value="${i}">
        <span><strong>${esc(C.blockTitle(slot))}</strong><small>${slot.kind === 'school' ? 'New study task · ' : ''}${esc(slot.reason)}</small></span>
        <time>${esc(M.clock(C.hhmm(slot.at)))} – ${esc(M.clock(C.hhmm(slot.finish)))}</time></label>`).join('');
      const skipped = p.skipped.map(e => `<li>${esc(C.blockTitle(e))} · ${e.minutes} min</li>`).join('');
      box.innerHTML = `<h3>${p.free} min free · ${C.count(p.slots.length, 'suggestion')}</h3>
        ${blocks || empty(skipped ? 'Try a longer window or a shorter estimate.' : 'No unscheduled tasks for this day or new coursework to prepare.', 'calendar')}
        ${skipped ? `<h3>Won’t fit before the cutoff</h3><ul>${skipped}</ul>` : ''}`;
    }
    countSelected();
  }

  function countSelected() {
    const n = $$('#coach-preview :checked').length;
    $('.coach-selected').textContent = C.count(n, 'block') + ' selected';
    $('[data-action="coachApply"]').disabled = !n;
  }

  function applyPlan() {
    const current = calculate();
    const signature = plan => JSON.stringify([plan?.date, plan?.slots.map(s => [s.item.id, s.at, s.finish])]);
    if (!current || signature(current) !== signature(preview)) {
      refreshPlan();
      $('#coach-preview').insertAdjacentHTML('afterbegin', '<p role="alert">Times have changed. Review the updated plan.</p>');
      return;
    }
    const slots = $$('#coach-preview :checked').map(el => current.slots[Number(el.value)]);
    if (!slots.length) return;
    dialog.close();
    mutate('day plan', () => C.apply(state(), current.date, slots));
    toast(`Scheduled ${C.count(slots.length, 'block')} for ${M.human(current.date)}.`, 'Undo', undo);
  }

  function timerLink() {
    return isOpen() ? `<button class="coach-link" data-action="coachHome" title="Open focus session">${icon(focus.paused ? 'pause' : 'clock', 14)}<span data-countdown></span></button>` : '';
  }

  function tick(now) {
    if (!focus) return;
    if (!isOpen()) { focus = null; return; }
    const left = Math.max(0, Math.ceil((focus.paused ? focus.remaining : focus.end - now) / 1000));
    if (!left && !focus.finished) {
      focus.finished = true;
      toast('Focus session complete. Take a break.', 'Review', home);
      render();
      return;
    }
    const clock = [Math.floor(left / 60), left % 60].map(v => String(v).padStart(2, '0')).join(':');
    $$('[data-countdown]').forEach(el => { el.textContent = clock; });
  }

  function home() { tab = 'brief'; go('coach'); }
  function ask(text) {
    question = text.trim();
    if (!question) return;
    draft = '';
    render();
    $('.coach-ask').scrollIntoView({ block: 'nearest' });
  }

  function act(target) {
    const { action, kind, id, minutes, value } = target.dataset;
    switch (action) {
      case 'coachHome': home(); if (!focus) $('#coach-question input').focus({ preventScroll: true }); break;
      case 'coachTab': tab = value; render(); window.scrollTo(0, 0); break;
      case 'coachAsk': ask(value); break;
      case 'coachDismiss': question = ''; render(); break;
      case 'coachPlan': planDialog(); break;
      case 'coachApply': applyPlan(); break;
      case 'coachNote': reviewNote(); break;
      case 'coachSteps': showEditor('task', id, { steps: C.breakdown(get('task', id)) }); break;
      case 'coachCheck': {
        const task = get('task', id);
        const step = task?.subtasks.find(s => s.id === target.dataset.step);
        if (step) {
          mutate('checklist step', () => { step.done = true; delete task.sample; });
          toast('Step completed.', 'Undo', undo);
        }
        break;
      }
      case 'coachStart': {
        if (isOpen() || !get(kind, id)) return;
        focus = { kind, id, end: Date.now() + Number(minutes) * 60000 };
        if (kind === 'task' && !get(kind, id).inProgress) move(id, 'active');
        else render();
        window.scrollTo(0, 0);
        break;
      }
      case 'coachDone': {
        const item = focus;
        focus = null;
        toggle(item.kind, item.id);
        break;
      }
      case 'coachPause':
        if (focus.paused) focus.end = Date.now() + focus.remaining;
        else focus.remaining = Math.max(0, focus.end - Date.now());
        focus.paused = !focus.paused;
        render(); break;
      case 'coachStop': focus = null; render(); break;
    }
  }

  function move(id, stage) {
    const item = get('task', id);
    if (item) mutate('task status', () => C.setStatus(item, stage, date()));
  }
  main.addEventListener('submit', event => {
    if (event.target.id !== 'coach-question') return;
    event.preventDefault();
    ask($('input', event.target).value);
  });
  main.addEventListener('input', ({ target }) => {
    if (target.matches('#coach-question input')) draft = target.value;
  });
  main.addEventListener('change', ({ target }) => {
    if (target.id === 'board-scope') { scope = target.value; render(); }
    if (target.id === 'board-category') { category = target.value; render(); }
    if (target.dataset.statusId) move(target.dataset.statusId, target.value);
  });
  dialog.addEventListener('change', ({ target }) => {
    if (target.matches('.coach-range input')) refreshPlan();
    if (target.matches('#coach-preview input')) countSelected();
  });
  function clearDrag() {
    dragging = null;
    $$('.board-over').forEach(col => col.classList.remove('board-over'));
  }
  main.addEventListener('dragstart', event => {
    const card = event.target.closest('[data-board-id]');
    if (!card) return;
    dragging = card.dataset.boardId;
    event.dataTransfer.effectAllowed = 'move';
    event.dataTransfer.setData('text/plain', dragging);
  });
  main.addEventListener('dragover', event => {
    if (!dragging) return;
    const col = event.target.closest('[data-stage]');
    $$('.board-column').forEach(el => el.classList.toggle('board-over', el === col));
    if (col) { event.preventDefault(); event.dataTransfer.dropEffect = 'move'; }
  });
  main.addEventListener('drop', event => {
    const col = event.target.closest('[data-stage]');
    if (!col || !dragging) return;
    event.preventDefault();
    const id = dragging;
    clearDrag();
    move(id, col.dataset.stage);
  });
  main.addEventListener('dragend', clearDrag);
  return { page, act, tick, timerLink };
};
