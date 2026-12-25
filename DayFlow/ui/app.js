(() => {
  'use strict';

  const M = window.DayFlowModel;
  const $ = (selector, root = document) => root.querySelector(selector);
  const $$ = (selector, root = document) => [...root.querySelectorAll(selector)];
  const escape = value => String(value ?? '').replace(/[&<>"']/g, char => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[char]);
  const esc = escape;
  const clean = value => String(value ?? '').trim();
  const cap = value => value ? value[0].toUpperCase() + value.slice(1) : '';
  const paths = {
    board: '<rect x="3" y="4" width="18" height="16" rx="3"/><path d="M9 4v16M15 4v16"/>',
    home: '<rect x="3" y="3" width="7" height="7" rx="1"/><rect x="14" y="3" width="7" height="7" rx="1"/><rect x="3" y="14" width="7" height="7" rx="1"/><rect x="14" y="14" width="7" height="7" rx="1"/>',
    tasks: '<rect x="4" y="4" width="16" height="16" rx="4"/><path d="m8 12 2.5 2.5L16 9"/>',
    repeat: '<path d="m17 2 4 4-4 4M3 11V9a3 3 0 0 1 3-3h15M7 22l-4-4 4-4m14-1v2a3 3 0 0 1-3 3H3"/>',
    note: '<path d="M5 3h14a2 2 0 0 1 2 2v10l-6 6H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2Z"/><path d="M15 21v-6h6M7 8h10M7 12h6"/>',
    school: '<path d="m2 9 10-5 10 5-10 5-10-5Zm4 2v5c3 3 9 3 12 0v-5m4-2v6"/>',
    bell: '<path d="M18 8a6 6 0 1 0-12 0c0 7-3 7-3 9h18c0-2-3-2-3-9m-8 12a2 2 0 0 0 4 0"/>',
    chart: '<path d="M3 3v18h18M8 15v-3m5 3V7m5 8V4"/>',
    gear: '<path d="m9 3-.6 2.4-2 .9-2.2-.9-2 3.4L4 10.5v3l-1.8 1.7 2 3.4 2.2-.9 2 .9L9 21h4l.6-2.4 2-.9 2.2.9 2-3.4-1.8-1.7v-3l1.8-1.7-2-3.4-2.2.9-2-.9L13 3Z"/><circle cx="11" cy="12" r="2.5"/>',
    sidebar: '<rect x="3" y="4" width="18" height="16" rx="2"/><path d="M9 4v16"/>',
    plus: '<path d="M12 5v14M5 12h14"/>', search: '<circle cx="10.5" cy="10.5" r="5.5"/><path d="m15 15 5 5"/>',
    calendar: '<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M16 3v4M8 3v4M3 10h18"/>',
    clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
    chevron: '<path d="m9 6 6 6-6 6"/>', left: '<path d="m15 6-6 6 6 6"/>',
    arrow: '<path d="M4 12h15m-6-6 6 6-6 6"/>', up: '<path d="m6 15 6-6 6 6"/>', down: '<path d="m6 9 6 6 6-6"/>',
    sliders: '<path d="M4 7h16M4 17h16M9 4v6m6 4v6"/>',
    spark: '<path d="M12 2c0 7 3 10 10 10-7 0-10 3-10 10 0-7-3-10-10-10 7 0 10-3 10-10Z"/>',
    fire: '<path d="M12 22c-5 0-8-3.3-8-7 0-3 1.8-5.3 4-7-.3 3 1.2 4.2 2 4.5C8 8 12 5 13 2c.3 3.4 1.9 5.1 4 7 2 1.9 3 3.4 3 6a8 7 0 0 1-8 7Z"/><path d="M9 19c0-2 2.4-2.7 3.5-5 2 1.6 2.8 3.1 2.5 5"/>',
    target: '<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="5"/><circle cx="12" cy="12" r="1"/>',
    check: '<path d="m5 12 4 4L19 6"/>', more: '<circle cx="5" cy="12" r="1"/><circle cx="12" cy="12" r="1"/><circle cx="19" cy="12" r="1"/>',
    flag: '<path d="M5 21V4c5-5 9 4 14 0v10c-5 4-9-5-14 0"/>', x: '<path d="m6 6 12 12M18 6 6 18"/>',
    grip: '<path d="M9 5h.01M15 5h.01M9 12h.01M15 12h.01M9 19h.01M15 19h.01" stroke-width="3"/>',
    trash: '<path d="M4 7h16M9 7V4h6v3m3 0-1 14H7L6 7m4 4v6m4-6v6"/>',
    edit: '<path d="m4 16-1 5 5-1L20 8l-4-4L4 16Zm10-10 4 4"/>',
    copy: '<rect x="8" y="8" width="12" height="12" rx="2"/><path d="M16 4H6a2 2 0 0 0-2 2v10"/>',
    attach: '<path d="m9 13 6-6a3 3 0 0 1 4 4l-8 8a5 5 0 0 1-7-7l8-8m-3 9a1.5 1.5 0 0 0 2 2l6-6"/>',
    link: '<path d="m10 13 4-4m-6 6-1 1a3.5 3.5 0 0 1-5-5l5-5a3.5 3.5 0 0 1 5 0m4 3 1-1a3.5 3.5 0 0 1 5 5l-5 5a3.5 3.5 0 0 1-5 0"/>',
    lock: '<rect x="5" y="10" width="14" height="11" rx="2"/><path d="M8 10V7a4 4 0 0 1 8 0v3"/>',
    full: '<path d="M8 3H3v5m13-5h5v5m-5 13h5v-5M8 21H3v-5"/>',
    undo: '<path d="M9 5 4 10l5 5m-5-5h10a5 5 0 0 1 0 10"/>',
    pin: '<path d="m16 3 5 5-4 1-2 5v3l-2 2-8-8 2-2h3l5-2 1-4ZM9 15l-6 6"/>',
    sun: '<circle cx="12" cy="12" r="4"/><path d="M12 2v2m0 16v2M2 12h2m16 0h2M5 5l1 1m12 12 1 1m0-14-1 1M6 18l-1 1"/>',
    pause: '<path d="M9 5v14m6-14v14"/>', play: '<path d="m8 5 11 7-11 7Z"/>',
    quote: '<path d="M9 6H5l-2 5v6h7v-6H6m13-5h-4l-2 5v6h7v-6h-4"/>',
    warning: '<path d="m12 3 10 18H2L12 3Zm0 6v5m0 3h.01"/>'
  };
  const icon = (name, size = 18) => `<svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${paths[name] || ''}</svg>`;
  const brand = '<svg viewBox="0 0 38 38" width="38" height="38" aria-hidden="true"><rect x="1" y="1" width="36" height="36" rx="12" fill="currentColor"/><path d="M9 23.5c5.2 0 6-9 11.1-9 3.3 0 4.3 4.7 7.9 4.7M10 28c5.9 0 7.2-8.8 11.3-8.8 2 0 3.7 2.7 5.5 2.7M11 18.5c3.6 0 4.5-8.4 9.3-8.4 3.9 0 5.3 5.1 8.7 5.1" stroke="#142013" stroke-width="1.8" fill="none" stroke-linecap="round"/></svg>';
  const nav = {
    dashboard: ['Overview', 'home'], coach: ['Productivity Coach', 'spark'], tasks: ['Daily Tasks', 'tasks'], routines: ['Daily Routines', 'repeat'],
    notes: ['Notes', 'note'], school: ['Assignments & Exams', 'school'], reminders: ['Reminders', 'bell'],
    insights: ['Insights', 'chart'], settings: ['Settings', 'gear']
  };
  const collections = { task: 'tasks', routine: 'routines', note: 'notes', school: 'school', reminder: 'reminders' };
  const quotes = [
    'A small step today makes tomorrow easier.', 'Make time for the things you want to remember.',
    'A good day is built one choice at a time.', 'Protect the hour that matters most.',
    'Leave a little room for the unexpected.', 'Begin with what you can do in ten minutes.',
    'Rest counts toward a sustainable pace.'
  ];
  const browser = window.chrome?.webview;
  const pending = new Map();
  let sequence = 0;
  let state;
  let today = M.day();
  let selected = today;
  let view = 'dashboard';
  let query = '';
  let filters = { status: 'all', priority: 'all', category: '', sort: 'manual', scope: 'day', school: 'all' };
  let trayCount = 0;
  let history = [];
  let unmountOrbit;
  let editor;
  let drag;
  let full = false;
  let saving = Promise.resolve();
  let saveIssue = false;

  function request(action, payload = {}) {
    if (!browser) {
      if (action === 'load') return Promise.resolve(JSON.parse(localStorage.getItem('dayflow') || 'null'));
      if (action === 'save') localStorage.setItem('dayflow', JSON.stringify(payload.state));
      if (action === 'fullscreen') {
        return (document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen())
          .then(() => Boolean(document.fullscreenElement));
      }
      if (action === 'openLink') window.open(M.webLink(payload.url), '_blank', 'noopener');
      if (action === 'pick' || action === 'openAttachment' || action === 'testReminder')
        return Promise.reject(new Error('This feature is available in the installed DayFlow app.'));
      return Promise.resolve(null);
    }
    return new Promise((resolve, reject) => {
      const id = ++sequence;
      const timeout = setTimeout(() => {
        pending.delete(id);
        reject(new Error('DayFlow could not finish that action. Try again.'));
      }, action === 'pick' ? 300000 : 15000);
      pending.set(id, { resolve, reject, timeout });
      browser.postMessage({ id, action, ...payload });
    });
  }

  browser?.addEventListener('message', ({ data }) => {
    if (data.event === 'reminder') {
      trayCount++;
      toast(data.title, 'Open', () => go('reminders'));
      if (state) shell();
      return;
    }
    if (data.event === 'openReminders') { go('reminders'); return; }
    const entry = pending.get(data.id);
    if (!entry) return;
    clearTimeout(entry.timeout);
    pending.delete(data.id);
    if (data.error) entry.reject(new Error(data.error));
    else entry.resolve(data.result);
  });

  function save() {
    const snapshot = structuredClone(state);
    saving = saving.then(() => request('save', { state: snapshot })).then(() => {
      if (saveIssue) toast('Changes saved locally.');
      saveIssue = false;
    }).catch(error => {
      saveIssue = true;
      toast(`Changes are still in memory. ${error.message}`, 'Retry', save, true);
    });
    return saving;
  }

  function toast(message, label, callback, persistent = false) {
    const container = $('#toasts');
    const box = document.createElement('div');
    box.className = 'toast';
    if (label === 'Undo') box.dataset.undo = 'true';
    box.innerHTML = `${icon('spark', 16)} <span>${esc(message)}</span>${label ? `<button type="button">${esc(label)}</button>` : ''}`;
    if (callback) $('button', box).addEventListener('click', () => { box.remove(); callback(); });
    container.append(box);
    if (!persistent) setTimeout(() => box.remove(), 6200);
  }

  function mutate(label, operation) {
    const before = label ? structuredClone(state) : null;
    if (operation() === false) return false;
    if (label) {
      $$('#toasts [data-undo]').forEach(node => node.remove());
      history.push({ before, label });
      if (history.length > 14) history.shift();
    }
    save();
    render();
    return true;
  }

  function undo() {
    const entry = history.pop();
    if (!entry) return;
    const settings = state.settings;
    $$('#toasts [data-undo]').forEach(node => node.remove());
    state = entry.before;
    state.settings = { ...settings, widgets: entry.label.startsWith('widget') ? state.settings.widgets : settings.widgets };
    M.roll(state, today);
    save();
    render();
    toast(`Undid ${entry.label}.`);
  }

  function go(next, date) {
    if (!nav[next]) return;
    view = next;
    query = '';
    if (next === 'reminders') trayCount = 0;
    if (date) { selected = date; filters.scope = 'day'; }
    render();
    window.scrollTo(0, 0);
  }

  const button = (label, action, symbol, extra = '', style = 'secondary') =>
    `<button type="button" class="button ${style}" data-action="${action}" ${extra}>${symbol ? icon(symbol, 16) : ''}<span>${esc(label)}</span></button>`;
  const iconButton = (label, action, symbol, extra = '') =>
    `<button type="button" class="icon-button" data-action="${action}" title="${esc(label)}" aria-label="${esc(label)}" ${extra}>${icon(symbol, 17)}</button>`;
  const entity = (kind, id) => `data-kind="${kind}" data-id="${esc(id)}"`;
  const textButton = (title, action, extra = '') =>
    `<button type="button" class="text-button" data-action="${action}" ${extra}>${esc(title)} ${icon('arrow', 15)}</button>`;
  const pill = (label, tone = '') => `<span class="pill ${tone}">${esc(label)}</span>`;
  const empty = (text, symbol = 'spark') => `<div class="empty">${icon(symbol, 19)}<span>${esc(text)}</span></div>`;
  const priority = value => pill(cap(value), `priority-${Object.hasOwn(M.priorities, value) ? value : 'medium'}`);
  const titleFor = kind => ({ task: 'task', routine: 'routine', note: 'note', school: 'assignment or exam', reminder: 'reminder' })[kind];
  const formatDT = value => value ? `${M.human(value.slice(0, 10))} · ${M.clock(value.slice(11))}` : '';
  const overdue = item => !item.done && M.timestamp(item.due, item.dueTime) < Date.now();
  const byPriority = (left, right) => (M.priorities[right.priority] || 2) - (M.priorities[left.priority] || 2);
  const get = (kind, id) => state[collections[kind]]?.find(item => item.id === id);
  const initials = () => state.settings.name.trim().split(/\s+/).slice(0, 2).map(word => word[0]?.toUpperCase()).join('') || 'D';

  function shell() {
    const settings = state.settings;
    document.documentElement.dataset.theme = settings.theme;
    const accent = M.accents[settings.accent] || (settings.accent === 'custom' && M.correctColor(settings.customAccent)
      ? [settings.customAccent, settings.customAccent] : M.accents.lime);
    document.documentElement.style.setProperty('--accent', accent[0]);
    document.documentElement.style.setProperty('--accent-deep', accent[1]);
    document.documentElement.style.setProperty('--base-font', `${16 * (parseInt(settings.font, 10) || 100) / 100}px`);
    document.documentElement.classList.toggle('compact', settings.compact);
    document.documentElement.classList.toggle('still', !settings.motion);
    $('#shell').classList.toggle('collapsed', settings.sidebar);
    const navItem = key => `<button type="button" class="nav-link ${view === key ? 'selected' : ''}" data-action="navigate" data-view="${key}" title="${nav[key][0]}" ${view === key ? 'aria-current="page"' : ''}>${icon(nav[key][1], 17)}<span>${nav[key][0]}</span>${key === 'reminders' && trayCount ? '<b class="nav-dot"></b>' : ''}</button>`;
    $('#sidebar').innerHTML = `
      <div class="brand-row"><button type="button" class="brand" data-action="navigate" data-view="dashboard" title="DayFlow overview">${brand}<span><strong>DayFlow</strong><small>Personal workspace</small></span></button></div>
      <div class="sidebar-links"><div class="nav-group"><div class="nav-label">WORKSPACE</div>${['dashboard', 'coach', 'tasks', 'routines', 'notes', 'school', 'reminders'].map(navItem).join('')}</div>
      <div class="nav-group"><div class="nav-label">PREFERENCES</div>${['insights', 'settings'].map(navItem).join('')}</div></div>
      <div class="side-foot"><div class="local-label"><i></i><span>Local workspace</span></div><button type="button" class="profile" data-action="navigate" data-view="settings" title="Profile settings"><span class="avatar">${esc(initials())}</span><span class="profile-text"><strong>${esc(settings.name || 'My workspace')}</strong><small>Personal life manager</small></span>${icon('chevron', 14)}</button></div>`;
    $('#topbar').innerHTML = `<div class="breadcrumbs">${iconButton(settings.sidebar ? 'Expand sidebar' : 'Collapse sidebar', 'sidebar', 'sidebar')}<i></i><span>Workspace</span>${icon('chevron', 13)}<strong>${nav[view][0]}</strong></div>
      <div class="top-actions">${coach.timerLink()}<button type="button" class="search-trigger" data-action="search" title="Search workspace (Ctrl+K)">${icon('search', 16)}<span>Search</span><kbd>Ctrl K</kbd></button>
      ${iconButton('Reminders', 'navigate', 'bell', 'data-view="reminders"')}${iconButton(full ? 'Exit full screen' : 'Full screen', 'fullscreen', 'full')}${button('Quick add', 'new', 'plus', 'data-kind="task" title="Quick add (Ctrl+N)"', 'primary')}</div>`;
    return accent[0];
  }

  function greeting() {
    const hour = new Date().getHours();
    const period = hour < 12 ? 'morning' : hour < 18 ? 'afternoon' : 'evening';
    return state.settings[period].replaceAll('{name}', state.settings.name || 'there');
  }

  function header(title, subtitle, actions = '') {
    return `<section class="page-head"><div><h1>${esc(title)}</h1><p>${esc(subtitle)}</p></div><div class="page-actions">${actions}</div></section>`;
  }

  function widget(key, title, symbol, content, action = '', extra = '') {
    return `<section class="card widget widget-${key}" data-drop="widget" data-id="${key}">
      <div class="card-head"><h2>${icon(symbol, 17)}${esc(title)}</h2>${action}</div>${content}${extra}</section>`;
  }

  function taskRow(item, manual = false, details = false) {
    const info = [item.inProgress && !item.done ? 'In progress' : '', item.category, item.start ? M.clock(item.start) : '', item.duration ? `${item.duration} min` : ''].filter(Boolean);
    const progress = item.subtasks.length ? `${item.subtasks.filter(step => step.done).length}/${item.subtasks.length}` : '';
    return `<div class="task-row ${item.done ? 'complete' : ''}" ${manual ? `draggable="true" data-drop="task" data-id="${esc(item.id)}"` : ''}>
      ${manual ? `<span class="grip" title="Drag to reorder">${icon('grip', 14)}</span>` : ''}
      <button type="button" class="check-button" data-action="toggle" ${entity('task', item.id)} aria-label="${item.done ? 'Reopen' : 'Complete'} ${esc(item.title)}" aria-pressed="${item.done}">${item.done ? icon('check', 14) : ''}</button>
      <button type="button" class="row-title" data-action="edit" ${entity('task', item.id)}>
        <strong>${M.correctColor(item.color) ? `<i class="item-dot" style="--item-color:${item.color}"></i>` : ''}${esc(item.title)}</strong>
        <small>${esc(info.join(' · ') || 'Any time')}${details && item.description ? ` · ${esc(item.description.split('\n')[0])}` : ''}</small>
      </button>
      <div class="row-meta">${details && item.tags.length ? `<span class="tags">${item.tags.slice(0, 3).map(tag => pill(tag)).join('')}</span>` : ''}
      ${progress ? `<span class="tiny" title="Checklist">${icon('tasks', 13)} ${progress}</span>` : ''}
      ${overdue(item) ? pill('Overdue', 'priority-urgent') : ''}
      ${priority(item.priority)}${details && item.due ? `<span class="tiny due-label">${esc(M.human(item.due))}</span>` : ''}</div>
      ${details ? iconButton('Task actions', 'rowmenu', 'more', entity('task', item.id)) : ''}
    </div>`;
  }

  function routineRow(item, date = today, details = false) {
    const done = Boolean(item.history[date]);
    const count = M.streak(item, date);
    const available = M.scheduled(item, date) || done;
    return `<div class="task-row ${done ? 'complete' : ''}">
      <button type="button" class="check-button" data-action="toggle" ${entity('routine', item.id)} data-date="${date}" aria-label="${done ? 'Uncheck' : 'Complete'} ${esc(item.title)}" aria-pressed="${done}" ${available && date <= today ? '' : 'disabled'}>${done ? icon('check', 14) : ''}</button>
      <button type="button" class="row-title" data-action="edit" ${entity('routine', item.id)}><strong>${esc(item.title)}</strong><small>${esc([item.start ? M.clock(item.start) : 'Any time', details ? (item.days.length === 7 ? 'Every day' : item.days.map(value => M.weekdays[value]).join(', ')) : '', !item.active ? 'Paused' : ''].filter(Boolean).join(' · '))}</small></button>
      ${count ? `<span class="tiny streak">${icon('fire', 15)} ${count} day${count === 1 ? '' : 's'}</span>` : ''}
      ${details ? iconButton(item.active ? 'Pause routine' : 'Resume routine', 'pause', item.active ? 'pause' : 'play', entity('routine', item.id)) + iconButton('Routine actions', 'rowmenu', 'more', entity('routine', item.id)) : ''}
    </div>`;
  }

  function smallRow(item, kind, detail, symbol, suffix = '') {
    return `<button type="button" class="small-row" data-action="edit" ${entity(kind, item.id)}><span class="small-icon">${icon(symbol, 15)}</span><span><strong>${esc(item.title)}</strong><small>${esc(detail)}</small></span>${suffix}</button>`;
  }

  function dashboard() {
    const stats = M.stats(state, today);
    const next = M.notices(state, today).filter(item => new Date(item.at).getTime() >= Date.now());
    const scheduled = M.timeline(state, today);
    const later = scheduled.filter(item => M.timestamp(today, item.time) >= Date.now() && !item.done);
    const nextEvent = later[0]?.id;
    const schedule = later.length ? later : scheduled;
    const habit = state.routines.map(item => ({ item, count: M.streak(item, today) })).sort((a, b) => b.count - a.count)[0];
    const deadlines = [
      ...state.tasks.filter(item => !item.done && item.due).map(item => ({ ...item, kind: 'task', when: item.due, time: item.dueTime })),
      ...state.school.filter(item => !item.done && item.type === 'assignment').map(item => ({ ...item, kind: 'school', when: item.date }))
    ].sort((a, b) => a.when.localeCompare(b.when));
    const exams = state.school.filter(item => item.type === 'exam' && !item.done && item.date >= today).sort((a, b) => a.date.localeCompare(b.date));
    const rows = (list, formatter, placeholder) => list.length ? list.slice(0, 4).map(formatter).join('') : empty(placeholder);
    const renderWidget = {
      progress: () => widget('progress', 'Daily progress', 'target', `<div class="metric"><div><strong>${stats.percent}<small>%</small></strong><p>${stats.complete} of ${stats.total} items complete</p></div><div class="progress-ring" style="--progress:${stats.percent}%" role="img" aria-label="${stats.percent}% complete">${icon('check', 20)}</div></div>`),
      score: () => widget('score', 'Productivity score', 'chart', `<div class="metric"><div><strong>${stats.score}<small>/100</small></strong><p>Weighted by task priority</p></div><div class="mini-bars" aria-hidden="true">${Array.from({ length: 7 }, (_, index) => {
        const score = M.stats(state, M.shift(today, index - 6)).score;
        return `<i style="--bar:${Math.max(12, score)}%"></i>`;
      }).join('')}</div></div>`),
      streak: () => widget('streak', 'Habit streaks', 'fire', `<div class="metric"><div><strong>${habit?.count || 0} <small>${habit?.count === 1 ? 'day' : 'days'}</small></strong><p>${esc(habit?.count ? habit.item.title : 'Start a routine today')}</p></div><div class="flame-icon">${icon('fire', 25)}</div></div>`),
      tasks: () => widget('tasks', 'Today’s tasks', 'tasks', rows(stats.tasks, item => taskRow(item), 'Your list is open for the day.'), textButton('View all', 'navigate', 'data-view="tasks" data-today="true"'), `<button type="button" class="inline-add" data-action="new" data-kind="task">${icon('plus', 16)} Add a task</button>`),
      timeline: () => widget('timeline', 'Schedule', 'clock', schedule.length ? `<div class="timeline">${schedule.slice(0, 5).map(item => `<button type="button" class="timeline-row ${nextEvent === item.id ? 'next' : ''} ${item.done ? 'past' : ''}" data-action="edit" ${entity(item.kind, item.id)}><time>${esc(M.clock(item.time))}</time><i></i><span><strong>${esc(item.title)}</strong><small>${esc(item.detail)}${nextEvent === item.id ? ' · Up next' : ''}</small></span></button>`).join('')}</div>` : empty('Timed tasks and routines appear here.', 'clock'), pill('Today')),
      routines: () => widget('routines', 'Daily routines', 'repeat', rows(stats.routines, item => routineRow(item), 'No routines scheduled today.'), textButton('View all', 'navigate', 'data-view="routines" data-today="true"')),
      priorities: () => widget('priorities', 'Top three priorities', 'flag', rows(stats.tasks.filter(item => !item.done).sort(byPriority).slice(0, 3), item => smallRow(item, 'task', item.category || 'Task', 'flag', priority(item.priority)), 'No open priorities for today.')),
      reminders: () => widget('reminders', 'Upcoming reminders', 'bell', rows(next, item => smallRow(item, item.kind, formatDT(item.at), 'bell'), 'No reminders coming up.'), textButton('View all', 'navigate', 'data-view="reminders"')),
      overdue: () => widget('overdue', 'Overdue tasks', 'warning', rows(state.tasks.filter(overdue).sort(byPriority), item => smallRow(item, 'task', `Due ${M.human(item.due)}`, 'warning', priority(item.priority)), 'You’re all caught up.')),
      deadlines: () => widget('deadlines', 'Important deadlines', 'calendar', rows(deadlines, item => smallRow(item, item.kind, `Due ${M.human(item.when)}${item.time ? ` · ${M.clock(item.time)}` : ''}`, 'calendar'), 'No pending deadlines.')),
      exams: () => widget('exams', 'Upcoming exams', 'school', rows(exams, item => smallRow(item, 'school', [item.course, M.human(item.date)].filter(Boolean).join(' · '), 'school'), 'No exams on the calendar.')),
      notes: () => widget('notes', 'Quick notes', 'note', rows([...state.notes].sort((a, b) => Number(b.pinned) - Number(a.pinned) || b.updated - a.updated), item => smallRow(item, 'note', item.body.split('\n')[0] || 'Empty note', item.pinned ? 'pin' : 'note'), 'Capture an idea while it’s fresh.'), iconButton('New note', 'new', 'plus', 'data-kind="note"')),
      quote: () => widget('quote', 'Quote of the day', 'quote', `<blockquote>“${quotes[M.dateAt(today).getDay()]}”</blockquote>`)
    };
    return `<div class="overview-bar"><div><h1>Overview</h1><span class="overview-date">${M.human(today, { weekday: 'long', month: 'long', day: 'numeric' })}</span></div><nav class="overview-tools">${button('Ask coach', 'coachHome', 'spark')}${button('Customize', 'widgets', 'sliders')}</nav></div>
      <section class="hero" aria-label="Daily greeting"><div class="hero-grid"></div><canvas id="orbit" tabindex="0" aria-label="Interactive 3D orb. Drag or use arrow keys to rotate."></canvas>
      <div class="hero-copy"><div class="hero-date">${icon('calendar', 15)} ${esc(M.human(today, { weekday: 'long', month: 'short', day: 'numeric', year: 'numeric' }))}</div>
      <h2>${esc(greeting())}</h2><p>${stats.total ? `You’ve completed ${stats.complete} of ${stats.total} planned items today.` : 'Make space for what matters today.'}</p>
      <div class="hero-actions">${button('Add a task', 'new', 'plus', 'data-kind="task"', 'primary')}<span class="live-time">${icon('clock', 15)} <time id="live-time"></time></span></div></div>
      <div class="orb-label"><i></i> LIVE ORBIT <span>·</span> DRAG TO ROTATE</div></section>
      <div class="widget-grid">${state.settings.widgets.filter(item => item.show).map(item => renderWidget[item.key]()).join('')}</div>
      ${state.settings.widgets.every(item => !item.show) ? empty('Enable widgets with Customize.') : ''}
      ${state.onboarded ? '' : `<div class="sample-foot"><span>Sample items are included so you can explore DayFlow.</span>${textButton('Clear sample items', 'clearSamples')}</div>`}`;
  }

  const option = (value, label, current) => `<option value="${esc(value)}" ${value === current ? 'selected' : ''}>${esc(label)}</option>`;
  const select = (values, current) => values.map(([value, label]) => option(value, label, current)).join('');
  const searchBox = placeholder => `<label class="filter-search">${icon('search', 16)}<input id="list-search" type="search" aria-label="${esc(placeholder)}" placeholder="${esc(placeholder)}" value="${esc(query)}"></label>`;
  const filter = (key, label, options) => `<select data-filter="${key}" aria-label="${label}" title="${label}">${select(options, filters[key])}</select>`;
  const dateControl = () => `<div class="date-controls">${iconButton('Previous day', 'dateShift', 'left', 'data-step="-1"')}<input type="date" id="selected-date" aria-label="Selected date" value="${selected}">${iconButton('Next day', 'dateShift', 'chevron', 'data-step="1"')}${button('Today', 'today')}</div>`;
  const matches = (...values) => values.join(' ').toLocaleLowerCase().includes(query.trim().toLocaleLowerCase());

  function taskPage() {
    const dayTasks = state.tasks.filter(item => filters.scope === 'all' || item.date === selected);
    const visible = dayTasks.filter(item =>
      matches(item.title, item.description, item.category, ...item.tags, ...item.subtasks.map(step => step.title))
      && (filters.status === 'all' || (filters.status === 'done' && item.done) || (filters.status === 'open' && !item.done) || (filters.status === 'overdue' && overdue(item)))
      && (filters.priority === 'all' || item.priority === filters.priority)
      && (!filters.category || item.category === filters.category));
    const sorts = {
      priority: byPriority, time: (a, b) => (a.start || '99:00').localeCompare(b.start || '99:00'),
      due: (a, b) => M.timestamp(a.due, a.dueTime) - M.timestamp(b.due, b.dueTime),
      title: (a, b) => a.title.localeCompare(b.title)
    };
    if (sorts[filters.sort]) visible.sort(sorts[filters.sort]);
    const categories = [...new Set(state.tasks.map(item => item.category).filter(Boolean))].sort();
    const manual = filters.sort === 'manual';
    return header('Daily Tasks', 'Plan your day, set priorities, and follow through.', button('New task', 'new', 'plus', 'data-kind="task" data-selected="true"', 'primary'))
      + `<div class="tool-row">${dateControl()}${filter('scope', 'Date scope', [['day', 'Selected day'], ['all', 'All dates']])}</div>
      <section class="card list-card"><div class="filters">${searchBox('Search tasks')}${filter('status', 'Status', [['all', 'All statuses'], ['open', 'Open'], ['done', 'Completed'], ['overdue', 'Overdue']])}
      ${filter('priority', 'Priority', [['all', 'All priorities'], ...Object.keys(M.priorities).map(value => [value, cap(value)])])}
      ${filter('category', 'Category', [['', 'All categories'], ...categories.map(value => [value, value])])}
      ${filter('sort', 'Sort by', [['manual', 'Manual order'], ['priority', 'Priority first'], ['time', 'Start time'], ['due', 'Deadline'], ['title', 'Name']])}</div>
      <div class="list-heading"><h2>${filters.scope === 'all' ? 'All tasks' : esc(M.human(selected, { weekday: 'long', month: 'long', day: 'numeric' }))}</h2><span>${visible.length} shown · ${dayTasks.filter(item => item.done).length} completed</span></div>
      <div id="filtered-list">${visible.length ? visible.map(item => taskRow(item, manual, true)).join('') : empty('No tasks match this view.', 'tasks')}</div>
      <button type="button" class="inline-add" data-action="new" data-kind="task" data-selected="true">${icon('plus', 16)} Add a task</button></section>`;
  }

  function routinePage() {
    const scheduled = state.routines.filter(item => M.scheduled(item, selected) || item.history[selected]);
    const other = state.routines.filter(item => !scheduled.includes(item));
    const summary = `${scheduled.filter(item => item.history[selected]).length} of ${scheduled.length} complete`;
    return header('Daily Routines', 'Build habits with repeat days, reminders, and streaks.', button('New routine', 'new', 'plus', 'data-kind="routine"', 'primary'))
      + `<div class="tool-row">${dateControl()}</div><section class="card list-card"><div class="list-heading"><h2>Scheduled routines</h2><span>${summary}</span></div>
      ${scheduled.length ? scheduled.map(item => routineRow(item, selected, true)).join('') : empty('No routines scheduled for this date.', 'repeat')}
      </section>${other.length ? `<section class="card list-card spaced"><div class="list-heading"><h2>Other routines</h2></div>${other.map(item => routineRow(item, selected, true)).join('')}</section>` : ''}`;
  }

  function notePage() {
    const notes = state.notes.filter(item => matches(item.title, item.body))
      .sort((a, b) => Number(b.pinned) - Number(a.pinned) || b.updated - a.updated);
    return header('Notes', 'A place for ideas, lecture notes, and things to remember.', button('New note', 'new', 'plus', 'data-kind="note"', 'primary'))
      + `<div class="tool-row">${searchBox('Search notes')}</div><div class="note-grid">${notes.length ? notes.map(item => `
      <article class="card note-card" ${M.correctColor(item.color) ? `style="--note-color:${item.color}"` : ''}>
        <div class="note-head"><span class="small-icon">${icon(item.pinned ? 'pin' : 'note', 17)}</span>${iconButton('Note actions', 'rowmenu', 'more', entity('note', item.id))}</div>
        <button type="button" class="note-body" data-action="edit" ${entity('note', item.id)}><h2>${esc(item.title)}</h2><p>${esc(item.body || 'Empty note')}</p></button>
        <div class="note-meta">${esc(new Date(item.updated).toLocaleDateString(undefined, { month: 'short', day: 'numeric' }))}${item.pinned ? ' · Pinned' : ''}</div>
      </article>`).join('') : empty('No notes match this view.', 'note')}</div>`;
  }

  function schoolPage() {
    const entries = state.school.filter(item => matches(item.title, item.description, item.course)
      && (filters.school === 'all' || filters.school === item.type)).sort((a, b) => Number(a.done) - Number(b.done) || a.date.localeCompare(b.date));
    return header('Assignments & Exams', 'Stay ahead of coursework and exam dates.', button('New assignment', 'new', 'plus', 'data-kind="school"', 'primary') + button('New exam', 'new', 'school', 'data-kind="school" data-type="exam"'))
      + `<section class="card list-card"><div class="filters">${searchBox('Search coursework')}${filter('school', 'Coursework type', [['all', 'All coursework'], ['assignment', 'Assignments'], ['exam', 'Exams']])}</div>
      ${entries.length ? entries.map(item => `<div class="task-row ${item.done ? 'complete' : ''}">
        <button type="button" class="check-button" data-action="toggle" ${entity('school', item.id)} aria-label="${item.done ? 'Reopen' : 'Complete'} ${esc(item.title)}" aria-pressed="${item.done}">${item.done ? icon('check', 14) : ''}</button>
        <button type="button" class="row-title" data-action="edit" ${entity('school', item.id)}><strong>${esc(item.title)}</strong><small>${esc([item.course, M.human(item.date), M.clock(item.time)].filter(Boolean).join(' · '))}</small></button>
        ${pill(cap(item.type), item.type === 'exam' ? 'exam' : '')}${priority(item.priority)}
        ${!item.done && M.timestamp(item.date, item.time) < Date.now() ? pill('Overdue', 'priority-urgent') : ''}
        ${iconButton('Coursework actions', 'rowmenu', 'more', entity('school', item.id))}</div>`).join('') : empty('No coursework matches this view.', 'school')}</section>`;
  }

  function remindersPage() {
    const list = M.notices(state);
    const upcoming = list.filter(item => new Date(item.at).getTime() >= Date.now());
    const past = list.filter(item => new Date(item.at).getTime() < Date.now()).reverse();
    const row = item => `<div class="task-row notice-row">${smallRow(item, item.kind, `${formatDT(item.at)} · ${cap(item.kind === 'school' ? 'coursework' : item.kind)}`, 'bell')}${item.kind === 'reminder' ? iconButton('Reminder actions', 'rowmenu', 'more', entity(item.kind, item.id)) : ''}</div>`;
    return header('Reminders', 'Windows alerts for things you want to remember.', button('New reminder', 'new', 'plus', 'data-kind="reminder"', 'primary'))
      + `<section class="card list-card"><div class="list-heading"><h2>Upcoming</h2><span>${upcoming.length} scheduled</span></div>${upcoming.length ? upcoming.map(row).join('') : empty('There are no upcoming alerts.', 'bell')}</section>
      ${past.length ? `<section class="card list-card spaced"><div class="list-heading"><h2>Past reminders</h2></div>${past.map(row).join('')}</section>` : ''}`;
  }

  function insightsPage() {
    const dates = Array.from({ length: 7 }, (_, index) => M.shift(today, index - 6));
    const values = dates.map(date => M.stats(state, date));
    const active = values.filter(value => value.total);
    const mean = active.length ? Math.round(active.reduce((sum, value) => sum + value.score, 0) / active.length) : 0;
    const finished = values.reduce((sum, value) => sum + value.complete, 0);
    return header('Insights', 'See how your plans and habits are progressing.')
      + `<div class="insight-top"><section class="card infocard"><span>Average productivity</span><strong>${mean}<small> / 100</small></strong><p>Days with planned items in the last 7 days</p></section>
      <section class="card infocard"><span>Completed this week</span><strong>${finished}</strong><p>Tasks and routine check-ins in the last 7 days</p></section></div>
      <section class="card chart-card"><div class="list-heading"><h2>Daily productivity score</h2><span>Last 7 days</span></div>
      <div class="weekly-chart">${values.map((value, index) => `<div class="chart-col" title="${value.score}/100 on ${M.human(dates[index])}"><strong>${value.score}</strong><div class="bar-track"><i style="--bar:${value.score}%"></i></div><span>${M.human(dates[index], { weekday: 'short' })}</span></div>`).join('')}</div></section>
      <section class="card list-card spaced"><div class="list-heading"><h2>Routine streaks</h2></div>${state.routines.length ? [...state.routines].sort((a, b) => M.streak(b) - M.streak(a)).map(item => smallRow(item, 'routine', item.active ? 'Active routine' : 'Paused routine', 'fire', pill(`${M.streak(item)} days`, 'exam'))).join('') : empty('Complete a routine to start a streak.', 'fire')}</section>`;
  }

  const settingToggle = (key, label, description) => `<label class="setting-row"><span><strong>${label}</strong><small>${description}</small></span><input type="checkbox" class="switch" data-setting="${key}" ${state.settings[key] ? 'checked' : ''}></label>`;
  const settingInput = (key, label, placeholder = '') => `<label class="field"><span>${label}</span><input data-setting="${key}" value="${esc(state.settings[key])}" placeholder="${esc(placeholder)}" maxlength="90"></label>`;

  function settingsPage() {
    const settings = state.settings;
    return header('Settings', 'Make DayFlow feel like your own workspace.')
      + `<div class="settings-grid">
      <section class="card settings-card"><h2>${icon('sun', 18)} Appearance</h2><div class="setting-inner">
        <label class="setting-row"><span><strong>Theme</strong><small>Choose a light, dark, or pure black workspace.</small></span><select data-setting="theme" aria-label="Theme">${select([['dark', 'Dark'], ['amoled', 'AMOLED black'], ['light', 'Light']], settings.theme)}</select></label>
        <div class="setting-row accent-row"><span><strong>Accent color</strong><small>Used for controls and the live orbit.</small></span><div class="swatches">${Object.entries(M.accents).map(([key, colors]) => `<button type="button" class="swatch" data-action="accent" data-value="${key}" style="--swatch:${colors[0]}" aria-pressed="${settings.accent === key}" title="${cap(key)}" aria-label="${cap(key)}">${settings.accent === key ? icon('check', 14) : ''}</button>`).join('')}<input data-setting="customAccent" type="color" value="${esc(settings.customAccent)}" title="Custom accent" aria-label="Custom accent"></div></div>
        <label class="setting-row"><span><strong>Font size</strong><small>Change the scale of interface text.</small></span><select data-setting="font" aria-label="Font size">${select(['85', '95', '100', '110', '120', '135'].map(size => [size, `${size}%`]), settings.font)}</select></label>
        ${settingToggle('compact', 'Compact mode', 'Reduce spacing for smaller screens.')}
        ${settingToggle('motion', 'Live motion', 'Animate the background orbit and transitions.')}
        ${settingToggle('sidebar', 'Collapsed sidebar', 'Show navigation as icons.')}
        <div class="setting-row"><span><strong>Full screen</strong><small>Hide the Windows title bar.</small></span>${button(full ? 'Exit full screen' : 'Enter full screen', 'fullscreen', 'full')}</div></div></section>
      <section class="card settings-card"><h2>${icon('spark', 18)} Personalization</h2><div class="settings-fields">
        ${settingInput('name', 'Your name', 'Your first name')}
        ${settingInput('morning', 'Morning greeting')}${settingInput('afternoon', 'Afternoon greeting')}${settingInput('evening', 'Evening greeting')}
        <p class="field-help">Use <code>{name}</code> to include your name in a greeting.</p>
        ${button('Dashboard widgets', 'widgets', 'sliders')}</div></section>
      <section class="card settings-card"><h2>${icon('bell', 18)} Planning and reminders</h2><div class="setting-inner">
        ${settingToggle('carry', 'Carry unfinished tasks forward', 'Move unfinished tasks to the new day and keep their deadlines.')}
        ${settingToggle('notifications', 'Windows reminders', 'Show scheduled desktop alerts while DayFlow is running.')}
        ${settingToggle('tray', 'Keep running in the system tray', 'Closing the window keeps reminders active. To quit, use the tray menu.')}
        <div class="setting-row"><span><strong>Test reminder</strong><small>Send a sample Windows desktop alert.</small></span>${button('Send test', 'testReminder', 'bell')}</div>
        ${state.onboarded ? '' : `<div class="setting-row"><span><strong>Sample workspace</strong><small>Remove the example tasks, notes, and coursework.</small></span>${button('Clear samples', 'clearSamples', 'trash')}</div>`}</div></section>
      <section class="card settings-card"><h2>${icon('full', 18)} Keyboard shortcuts</h2><div class="setting-inner">
        ${[['Quick add a task', 'Ctrl + N'], ['Search workspace', 'Ctrl + K'], ['Undo last edit', 'Ctrl + Z'], ['Toggle full screen', 'F11'], ['Go to overview', 'Alt + 1'], ['Go to daily tasks', 'Alt + 2'], ['Productivity Coach', 'Alt + 3'], ['Save open editor', 'Ctrl + Enter']].map(([label, key]) => `<div class="setting-row"><span>${label}</span><kbd>${key}</kbd></div>`).join('')}</div></section>
      </div>`;
  }

  function tick() {
    const now = new Date();
    coach.tick(now);
    const clock = $('#live-time');
    if (clock) clock.textContent = now.toLocaleTimeString(undefined, { hour: 'numeric', minute: '2-digit', second: '2-digit' });
    const date = M.day(now);
    if (date !== today) {
      if (selected === today) selected = date;
      today = date;
      if (date > state.lastDay) {
        const moved = M.roll(state, date);
        if (moved) toast(`${moved} unfinished task${moved === 1 ? '' : 's'} carried forward.`);
        save();
      }
      render();
    }
  }

  function render(preserveSearch = false) {
    const accent = shell();
    const main = $('#main');
    const activeSearch = preserveSearch && document.activeElement?.id === 'list-search';
    const caret = activeSearch ? [document.activeElement.selectionStart, document.activeElement.selectionEnd] : null;
    main.innerHTML = ({ dashboard, coach: coach.page, tasks: taskPage, routines: routinePage, notes: notePage, school: schoolPage,
      reminders: remindersPage, insights: insightsPage, settings: settingsPage })[view]();
    unmountOrbit?.();
    unmountOrbit = $('#orbit') ? window.mountOrbit($('#orbit'), accent, state.settings.motion) : undefined;
    if (activeSearch) {
      const input = $('#list-search');
      input.focus({ preventScroll: true });
      try { input.setSelectionRange(...caret); } catch { /* Selection can be unavailable during native IME composition. */ }
    }
    tick();
  }

  const dialog = $('#editor');
  const input = (label, name, value = '', type = 'text', extra = '') =>
    `<label class="field"><span>${esc(label)}</span><input type="${type}" name="${name}" value="${esc(value)}" ${extra}></label>`;
  const textarea = (label, name, value = '', extra = '') =>
    `<label class="field"><span>${esc(label)}</span><textarea name="${name}" ${extra}>${esc(value)}</textarea></label>`;
  const fieldSelect = (label, name, choices, selectedValue) =>
    `<label class="field"><span>${label}</span><select name="${name}">${select(choices, selectedValue)}</select></label>`;
  const check = (label, name, value) =>
    `<label class="check-label"><input type="checkbox" name="${name}" ${value ? 'checked' : ''}> ${esc(label)}</label>`;
  const two = content => `<div class="form-grid">${content}</div>`;
  const priorityInput = value => fieldSelect('Priority', 'priority', Object.keys(M.priorities).map(key => [key, cap(key)]), value);
  const colorField = (name, value) => `<div class="field"><span>${name}</span><div class="color-field"><input type="color" name="color" aria-label="${name}" value="${M.correctColor(value) ? value : '#d1f879'}">${check('Use color', 'useColor', value)}</div></div>`;
  const section = (title, symbol, content, initiallyOpen = false) => `<details class="form-section" ${initiallyOpen ? 'open' : ''}><summary>${icon(symbol, 16)} ${title} ${icon('down', 15)}</summary><div class="form-section-body">${content}</div></details>`;
  const listItem = (type, value = {}) => `<div class="form-list-row" data-list-item="${type}" data-entry="${esc(value.id || M.id())}">
    ${type === 'subtask' ? `<input type="checkbox" aria-label="Checklist item complete" ${value.done ? 'checked' : ''}><input type="text" aria-label="Checklist item" placeholder="Checklist item" value="${esc(value.title)}" maxlength="160">` : ''}
    ${type === 'alert' ? `<input type="datetime-local" aria-label="Reminder date and time" value="${esc(value.at)}" required>` : ''}
    ${type === 'link' ? `<input type="url" aria-label="Website link" placeholder="https://example.com" value="${esc(value.url || '')}">${iconButton('Open website in browser', 'openLink', 'arrow')}` : ''}
    ${iconButton('Remove item', 'removeLine', 'x')}</div>`;
  const multiline = (type, list, label) => `<div data-lines="${type}">${list.map(value => listItem(type, value)).join('')}</div>${button(label, 'addLine', 'plus', `data-line="${type}"`)}`;
  const alerts = list => section('Reminders', 'bell', multiline('alert', list, 'Add reminder'), list.length > 0);

  function attachmentList() {
    return editor.draft.attachments.map(item => `<div class="form-list-row"><button type="button" class="attachment-name" data-action="openAttachment" data-file="${esc(item.id)}">${icon('attach', 15)} ${esc(item.name)}</button>${iconButton('Remove attachment', 'removeAttachment', 'x', `data-file="${esc(item.id)}"`)}</div>`).join('');
  }

  function formFields(kind, item) {
    const heading = input('Title', 'title', item.title, 'text', 'required maxlength="160" autofocus');
    const description = textarea('Description', 'description', item.description, 'rows="3" maxlength="24000"');
    if (kind === 'task') {
      return heading + description
        + two(input('Planned date', 'date', item.date, 'date', 'required') + priorityInput(item.priority))
        + two(input('Start time', 'start', item.start, 'time') + input('Estimated minutes', 'duration', item.duration, 'number', 'min="1" max="1440" placeholder="e.g. 45"'))
        + two(input('Deadline date', 'due', item.due, 'date') + input('Deadline time', 'dueTime', item.dueTime, 'time'))
        + two(input('Category', 'category', item.category, 'text', 'maxlength="60" placeholder="Study, personal…"') + input('Tags, separated by commas', 'tags', item.tags.join(', '), 'text', 'maxlength="400"'))
        + two(colorField('Task color', item.color) + `<div class="field checkbox-field">${check('Completed', 'done', item.done)}</div>`)
        + section('Checklist', 'tasks', multiline('subtask', item.subtasks, 'Add checklist item'), item.subtasks.length > 0)
        + alerts(item.reminders)
        + section('Attachments', 'attach', `<div id="attachment-list">${attachmentList()}</div>${button('Choose files', 'pick', 'attach')}<p class="field-help">Files are copied into the local workspace.</p>`, item.attachments.length > 0)
        + section('Website links', 'link', multiline('link', item.links.map(url => ({ url })), 'Add link'), item.links.length > 0);
    }
    if (kind === 'routine') {
      return heading + description + two(input('Start date', 'since', item.since, 'date', 'required') + input('Start time', 'start', item.start, 'time'))
        + `<fieldset class="days-field"><legend>Repeat on</legend>${[1, 2, 3, 4, 5, 6, 0].map(day => `<label class="day-chip"><input type="checkbox" name="days" value="${day}" ${item.days.includes(day) ? 'checked' : ''}><span>${M.weekdays[day]}</span></label>`).join('')}</fieldset>`
        + check('Routine is active', 'active', item.active) + check('Send a Windows reminder at the start time', 'alert', item.alert);
    }
    if (kind === 'note') {
      return heading + textarea('Note', 'body', item.body, 'rows="10" maxlength="100000" placeholder="Start writing…"')
        + two(colorField('Note color', item.color) + `<div class="field checkbox-field">${check('Pin note', 'pinned', item.pinned)}</div>`);
    }
    if (kind === 'school') {
      return heading + two(fieldSelect('Type', 'type', [['assignment', 'Assignment'], ['exam', 'Exam']], item.type) + input('Course', 'course', item.course, 'text', 'maxlength="80"'))
        + description + two(input('Date', 'date', item.date, 'date', 'required') + input('Time', 'time', item.time, 'time'))
        + two(priorityInput(item.priority) + `<div class="field checkbox-field">${check('Completed', 'done', item.done)}</div>`) + alerts(item.reminders);
    }
    return heading + description + input('Remind me at', 'at', item.at, 'datetime-local', 'required');
  }

  function dialogBody(title, symbol, content, extraClass = '') {
    dialog.className = extraClass;
    dialog.innerHTML = `<div class="dialog-head"><span class="dialog-icon">${icon(symbol, 19)}</span><h2 id="editor-title">${esc(title)}</h2>${iconButton('Close', 'close', 'x')}</div>${content}`;
    if (!dialog.open) dialog.showModal();
  }

  function showEditor(kind, existingId, options = {}) {
    if (!collections[kind]) return;
    const current = existingId ? get(kind, existingId) : null;
    if (existingId && !current) return;
    const draft = current ? structuredClone(current) : M[kind](options.date || today);
    if (!current && kind === 'note' && options.review) Object.assign(draft, options.review);
    if (kind === 'task' && options.steps && !draft.subtasks.length) {
      draft.subtasks = options.steps.map(title => ({ title, id: M.id(), done: false }));
    }
    if (kind === 'school' && options.type) draft.type = options.type;
    if (kind === 'task' && !current && options.title) draft.title = options.title;
    editor = { kind, current, draft };
    const name = kind === 'school' ? draft.type : titleFor(kind);
    dialogBody(`${current ? 'Edit' : 'New'} ${name}`, nav[collections[kind]][1], `
      <form id="entity-form"><div class="dialog-body form-body">${formFields(kind, draft)}<p class="form-error" id="form-error" role="alert"></p></div>
      <footer class="dialog-foot">${current ? iconButton('Delete', 'confirmDelete', 'trash', entity(kind, current.id)) : ''}<div class="push"></div>${button('Cancel', 'close')}<button class="button primary" type="submit">${icon('check', 17)}<span>${current ? 'Save changes' : `Create ${name}`}</span></button></footer></form>`);
    $('.dialog-body', dialog).scrollTop = 0;
    if (options.steps) {
      const first = $('[data-list-item="subtask"] input[type="text"]', dialog);
      first.focus({ preventScroll: true });
      first.scrollIntoView({ block: 'center' });
    } else $('input[name="title"]', dialog).focus({ preventScroll: true });
  }

  function submitEditor(event) {
    event.preventDefault();
    const form = event.target;
    const fields = new FormData(form);
    const read = key => clean(fields.get(key));
    const checked = key => fields.has(key);
    const { kind, current, draft } = editor;
    const fail = message => { $('#form-error').textContent = message; $('#form-error').scrollIntoView({ block: 'nearest' }); };
    const title = read('title');
    if (!title) return fail('Enter a title.');
    const item = { ...draft, title };
    delete item.sample;
    if (kind !== 'note') item.description = read('description');
    if (kind === 'task' || kind === 'school') {
      item.date = read('date');
      item.priority = read('priority');
      item.done = checked('done');
      item.reminders = $$('[data-list-item="alert"]', form).map(row => ({ id: row.dataset.entry, at: $('input', row).value }));
    }
    if (kind === 'task') {
      for (const key of ['category', 'start', 'due', 'dueTime']) item[key] = read(key);
      if (item.dueTime && !item.due) return fail('Choose a deadline date for the deadline time.');
      item.duration = read('duration') ? Number(read('duration')) : '';
      item.tags = [...new Set(read('tags').split(',').map(clean).filter(Boolean))];
      item.color = checked('useColor') ? read('color') : '';
      item.completed = item.done ? current?.completed || today : '';
      if (item.done || current?.done) delete item.inProgress;
      item.subtasks = $$('[data-list-item="subtask"]', form).map(row => ({
        id: row.dataset.entry, title: clean($('input[type="text"]', row).value), done: $('input[type="checkbox"]', row).checked
      })).filter(step => step.title);
      const links = $$('[data-list-item="link"] input', form).map(element => clean(element.value)).filter(Boolean);
      if (links.some(url => !M.webLink(url))) return fail('Use a full http or https address for each website link.');
      item.links = [...new Set(links.map(M.webLink))];
    }
    if (kind === 'routine') {
      item.start = read('start');
      item.since = read('since');
      item.days = fields.getAll('days').map(Number);
      item.active = checked('active');
      item.alert = checked('alert');
      if (!item.days.length) return fail('Choose at least one repeat day.');
      if (item.alert && !item.start) return fail('Choose a start time for the routine reminder.');
    }
    if (kind === 'note') {
      item.body = read('body');
      item.pinned = checked('pinned');
      item.color = checked('useColor') ? read('color') : '';
      item.updated = Date.now();
    }
    if (kind === 'school') for (const key of ['type', 'course', 'time']) item[key] = read(key);
    if (kind === 'reminder') item.at = read('at');
    const collection = state[collections[kind]];
    mutate(current ? 'edit' : 'creation', () => {
      if (current) collection[collection.findIndex(entry => entry.id === current.id)] = item;
      else collection.push(item);
    });
    dialog.close();
    toast(`${cap(kind === 'school' ? item.type : kind)} ${current ? 'saved' : 'created'}.`);
  }

  function widgetEditor() {
    editor = { kind: 'widgets' };
    const lastScroll = $('.dialog-body', dialog)?.scrollTop || 0;
    const rows = state.settings.widgets.map(({ key, show }, index, list) => `<div class="widget-choice" draggable="true" data-drop="widget" data-id="${key}">
      ${icon('grip', 16)}<label><input type="checkbox" data-widget="${key}" ${show ? 'checked' : ''}> ${esc(M.widgets.find(([name]) => name === key)[1])}</label>
      ${iconButton('Move up', 'moveWidget', 'up', `data-key="${key}" data-step="-1" ${index === 0 ? 'disabled' : ''}`)}
      ${iconButton('Move down', 'moveWidget', 'down', `data-key="${key}" data-step="1" ${index === list.length - 1 ? 'disabled' : ''}`)}</div>`).join('');
    dialogBody('Dashboard widgets', 'sliders', `<div class="dialog-body"><p class="dialog-description">Drag widgets or use the arrow buttons to change their order.</p>${rows}</div><footer class="dialog-foot">${button('Reset layout', 'resetWidgets', 'undo')}<div class="push"></div>${button('Done', 'close', 'check', '', 'primary')}</footer>`, 'short-dialog');
    $('.dialog-body', dialog).scrollTop = lastScroll;
  }

  function confirm(title, description, confirmLabel, callback, danger = false) {
    editor = { kind: 'confirm', callback };
    dialogBody(title, danger ? 'warning' : 'spark', `<div class="dialog-body"><p class="dialog-description">${esc(description)}</p></div>
      <footer class="dialog-foot"><div class="push"></div>${button('Cancel', 'close')}${button(confirmLabel, 'confirm', danger ? 'trash' : 'check', '', danger ? 'danger' : 'primary')}</footer>`, 'short-dialog');
  }

  function rowMenu(kind, id) {
    const item = get(kind, id);
    if (!item) return;
    editor = { kind: 'menu' };
    dialogBody(item.title, nav[collections[kind]][1], `<div class="dialog-body row-menu">
      ${button('Edit', 'edit', 'edit', entity(kind, id))}
      ${kind === 'task' || kind === 'note' || kind === 'school' ? button('Duplicate', 'duplicate', 'copy', entity(kind, id)) : ''}
      ${kind === 'note' ? button(item.pinned ? 'Unpin note' : 'Pin note', 'pinNote', 'pin', entity(kind, id)) : ''}
      ${kind === 'task' ? button('Move earlier', 'moveTask', 'up', entity(kind, id) + ' data-step="-1"') + button('Move later', 'moveTask', 'down', entity(kind, id) + ' data-step="1"') : ''}
      ${button('Delete', 'confirmDelete', 'trash', entity(kind, id), 'danger')}</div>`, 'short-dialog');
  }

  function searchResults(value) {
    const words = value.toLowerCase().trim();
    const results = Object.entries(collections).flatMap(([kind, collection]) => state[collection].map(item => ({ kind, item })))
      .filter(({ item }) => [item.title, item.category, item.course, item.description, item.body, ...(item.tags || [])].join(' ').toLowerCase().includes(words))
      .slice(0, 14);
    $('#global-results').innerHTML = results.length ? results.map(({ kind, item }) => smallRow(item, kind, cap(titleFor(kind)), nav[collections[kind]][1])).join('')
      : empty('No items match your search.', 'search');
  }

  function globalSearch() {
    editor = { kind: 'search' };
    dialogBody('Search workspace', 'search', `<div class="dialog-body"><label class="filter-search global-input">${icon('search', 17)}<input id="global-search" type="search" aria-label="Search workspace" placeholder="Search tasks, routines, notes, and more…" autofocus></label><div id="global-results"></div></div>`);
    searchResults('');
    $('#global-search').focus();
  }

  function toggle(kind, id, date = today) {
    const item = get(kind, id);
    if (!item) return;
    if (kind === 'routine' && (date > today || (!M.scheduled(item, date) && !item.history[date]))) return;
    mutate('completion change', () => {
      delete item.sample;
      if (kind === 'routine') {
        if (item.history[date]) delete item.history[date];
        else item.history[date] = true;
      } else {
        item.done = !item.done;
        if (kind === 'task') {
          item.completed = item.done ? today : '';
          delete item.inProgress;
        }
      }
    });
  }

  function moveTask(id, step) {
    const item = get('task', id);
    if (!item) return;
    const list = state.tasks.filter(entry => entry.date === item.date || filters.scope === 'all');
    const target = list[list.indexOf(item) + step];
    if (!target) return;
    mutate('task reorder', () => M.reorder(state.tasks, id, target.id, 'id', step > 0));
    dialog.close();
  }

  async function act(target) {
    const { action, kind, id, date, step, file, line, value, key } = target.dataset;
    if (action.startsWith('coach')) return coach.act(target);
    switch (action) {
      case 'navigate': go(target.dataset.view, target.dataset.today ? today : undefined); break;
      case 'new': showEditor(kind, '', { date: target.dataset.selected ? selected : today, type: target.dataset.type }); break;
      case 'edit': showEditor(kind, id); break;
      case 'close': dialog.close(); break;
      case 'toggle': toggle(kind, id, date); break;
      case 'sidebar': mutate(null, () => { state.settings.sidebar = !state.settings.sidebar; }); break;
      case 'fullscreen':
        full = await request('fullscreen'); render(); break;
      case 'search': globalSearch(); break;
      case 'dateShift': selected = M.shift(selected, Number(step)); filters.scope = 'day'; render(); break;
      case 'today': selected = today; filters.scope = 'day'; render(); break;
      case 'widgets': widgetEditor(); break;
      case 'resetWidgets':
        mutate('widget reset', () => { state.settings.widgets = M.defaults().widgets; });
        widgetEditor(); break;
      case 'moveWidget': {
        const list = state.settings.widgets;
        const sibling = list[list.findIndex(item => item.key === key) + Number(step)];
        if (sibling) {
          mutate('widget reorder', () => M.reorder(list, key, sibling.key, 'key', Number(step) > 0));
          widgetEditor();
          $(`[data-key="${key}"][data-step="${step}"]`, dialog)?.focus();
        }
        break;
      }
      case 'clearSamples':
        confirm('Clear sample items?', 'Your own tasks, notes, and settings will stay in your workspace.', 'Clear samples', () => {
          mutate('sample removal', () => {
            for (const collection of Object.values(collections)) state[collection] = state[collection].filter(item => !item.sample);
            state.onboarded = true;
          });
          toast('Sample items cleared.', 'Undo', undo);
        });
        break;
      case 'confirmDelete': {
        const item = get(kind, id);
        if (item) confirm(`Delete ${titleFor(kind)}?`, item.title, 'Delete', () => {
          mutate('deletion', () => { state[collections[kind]] = state[collections[kind]].filter(entry => entry.id !== id); });
          toast('Item deleted.', 'Undo', undo);
        }, true);
        break;
      }
      case 'confirm': {
        const callback = editor.callback;
        dialog.close(); callback(); break;
      }
      case 'rowmenu': rowMenu(kind, id); break;
      case 'moveTask': moveTask(id, Number(step)); break;
      case 'duplicate': {
        const item = structuredClone(get(kind, id));
        item.id = M.id();
        item.title = `${item.title.slice(0, 153)} (copy)`;
        delete item.sample;
        if (kind === 'note') { item.updated = Date.now(); delete item.reviewDate; }
        else {
          item.done = false;
          if (kind === 'task') {
            item.completed = '';
            delete item.inProgress;
            delete item.schoolId;
            item.subtasks = item.subtasks.map(entry => ({ ...entry, id: M.id(), done: false }));
          }
          item.reminders = item.reminders.map(entry => ({ ...entry, id: M.id() }));
        }
        mutate('duplication', () => state[collections[kind]].push(item));
        dialog.close(); toast('Item duplicated.'); break;
      }
      case 'pinNote':
      case 'pause': {
        const item = get(kind, id);
        const field = action === 'pause' ? 'active' : 'pinned';
        mutate(action === 'pause' ? 'routine change' : 'pin change', () => { item[field] = !item[field]; delete item.sample; });
        if (dialog.open) dialog.close();
        break;
      }
      case 'accent': mutate(null, () => { state.settings.accent = value; }); break;
      case 'addLine': {
        const box = $(`[data-lines="${line}"]`, dialog);
        box.insertAdjacentHTML('beforeend', listItem(line, line === 'alert' ? { at: `${today}T09:00` } : {}));
        $('input:not([type="checkbox"])', box.lastElementChild).focus(); break;
      }
      case 'removeLine': target.closest('.form-list-row').remove(); break;
      case 'pick': {
        const currentEditor = editor;
        const result = await request('pick');
        if (editor === currentEditor && dialog.open && result?.length) {
          editor.draft.attachments.push(...result);
          $('#attachment-list').innerHTML = attachmentList();
        }
        break;
      }
      case 'removeAttachment':
        editor.draft.attachments = editor.draft.attachments.filter(item => item.id !== file);
        $('#attachment-list').innerHTML = attachmentList(); break;
      case 'openAttachment': await request('openAttachment', { file }); break;
      case 'openLink': {
        const url = M.webLink(clean($('input', target.closest('.form-list-row')).value));
        if (!url) throw new Error('Enter a valid http or https link.');
        await request('openLink', { url }); break;
      }
      case 'testReminder':
        await request('testReminder'); toast('Test alert sent to Windows.'); break;
      default: break;
    }
  }

  document.addEventListener('click', event => {
    const target = event.target.closest('[data-action]');
    if (target && state) act(target).catch(error => toast(error.message));
  });
  document.addEventListener('submit', event => {
    if (event.target.id === 'entity-form') submitEditor(event);
  });
  document.addEventListener('input', event => {
    if (event.isComposing) return;
    if (event.target.id === 'global-search') searchResults(event.target.value);
    if (event.target.id === 'list-search') { query = event.target.value; render(true); }
  });
  document.addEventListener('compositionend', event => {
    if (event.target.id === 'list-search') { query = event.target.value; render(true); }
    if (event.target.id === 'global-search') searchResults(event.target.value);
  });
  document.addEventListener('change', ({ target }) => {
    const { setting, filter: filterKey, widget: widgetKey } = target.dataset;
    if (target.id === 'selected-date' && target.value) {
      selected = target.value; filters.scope = 'day'; render();
    }
    if (filterKey) { filters[filterKey] = target.value; render(); }
    if (setting) {
      const value = target.type === 'checkbox' ? target.checked : clean(target.value);
      if (typeof value === 'string' && target.type === 'text') {
        state.settings[setting] = value || M.defaults()[setting];
        target.value = state.settings[setting];
        shell();
        save();
      } else {
        mutate(null, () => {
          state.settings[setting] = value;
          if (setting === 'customAccent') state.settings.accent = 'custom';
        });
      }
    }
    if (widgetKey) {
      mutate('widget visibility change', () => { state.settings.widgets.find(item => item.key === widgetKey).show = target.checked; });
    }
  });
  dialog.addEventListener('close', () => { if (!dialog.open) editor = null; });

  function dropTarget(event) {
    const row = event.target.closest('[data-drop]');
    return drag && row?.dataset.drop === drag.type ? row : null;
  }
  document.addEventListener('dragstart', event => {
    const row = event.target.closest('[draggable="true"][data-drop]');
    if (!row) return;
    drag = { type: row.dataset.drop, id: row.dataset.id };
    event.dataTransfer.setData('text/plain', row.dataset.id);
    event.dataTransfer.effectAllowed = 'move';
    row.classList.add('dragging');
  });
  document.addEventListener('dragover', event => {
    const row = dropTarget(event);
    if (!row || row.dataset.id === drag.id) return;
    event.preventDefault();
    event.dataTransfer.dropEffect = 'move';
    const box = row.getBoundingClientRect();
    const after = event.clientY > box.top + box.height / 2;
    $$('.drop-before,.drop-after').forEach(node => node.classList.remove('drop-before', 'drop-after'));
    row.classList.add(after ? 'drop-after' : 'drop-before');
  });
  document.addEventListener('dragend', () => {
    drag = null;
    $$('.dragging,.drop-before,.drop-after').forEach(node => node.classList.remove('dragging', 'drop-before', 'drop-after'));
  });
  document.addEventListener('drop', event => {
    const row = dropTarget(event);
    if (!row) return;
    event.preventDefault();
    const after = row.classList.contains('drop-after');
    if (drag.type === 'task') mutate('task reorder', () => M.reorder(state.tasks, drag.id, row.dataset.id, 'id', after));
    else {
      mutate('widget reorder', () => M.reorder(state.settings.widgets, drag.id, row.dataset.id, 'key', after));
      if (dialog.open) widgetEditor();
    }
    drag = null;
  });

  document.addEventListener('keydown', event => {
    if (!state || event.isComposing) return;
    const key = event.key.toLowerCase();
    const control = event.ctrlKey || event.metaKey;
    const typing = event.target instanceof Element && event.target.matches('input,textarea,select,[contenteditable]');
    if (event.key === 'F11') { event.preventDefault(); request('fullscreen').then(value => { full = value; render(); }).catch(error => toast(error.message)); }
    else if (control && key === 'enter' && $('#entity-form')) { event.preventDefault(); $('#entity-form').requestSubmit(); }
    else if (control && key === 'n' && !dialog.open) { event.preventDefault(); showEditor('task', '', { date: view === 'tasks' ? selected : today }); }
    else if (control && key === 'k' && !dialog.open) { event.preventDefault(); globalSearch(); }
    else if (control && key === 'z' && !typing && !dialog.open) { event.preventDefault(); undo(); }
    else if (event.altKey && !dialog.open && ['1', '2', '3'].includes(key)) { event.preventDefault(); go(['', 'dashboard', 'tasks', 'coach'][key], today); }
    else if (event.key === 'Escape' && full && !dialog.open) { request('fullscreen').then(value => { full = value; render(); }).catch(error => toast(error.message)); }
  });

  const coach = window.createCoachView({
    state: () => state, date: () => today, get, go, dialog, dialogBody, showEditor, toggle, mutate, undo, toast,
    render, $, $$, esc, entity, icon, button, iconButton, textButton, priority, empty, input, select
  });

  request('load').then(stored => {
    state = M.normalize(stored);
    M.roll(state, today);
    render();
    save();
    setInterval(tick, 1000);
  }).catch(error => {
    $('#main').innerHTML = `<div class="loading"><h1>DayFlow could not open</h1><p>${esc(error.message)}</p></div>`;
  });
})();
