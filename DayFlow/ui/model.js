(() => {
  'use strict';

  const priorities = { low: 1, medium: 2, high: 3, urgent: 4 };
  const weekdays = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
  const allDays = [0, 1, 2, 3, 4, 5, 6];
  const widgets = [
    ['progress', 'Daily progress'], ['score', 'Productivity score'], ['streak', 'Habit streaks'],
    ['tasks', 'Today’s tasks'], ['timeline', 'Schedule'], ['routines', 'Daily routines'],
    ['priorities', 'Top priorities'], ['reminders', 'Reminders'], ['overdue', 'Overdue tasks'],
    ['deadlines', 'Important deadlines'], ['exams', 'Upcoming exams'], ['notes', 'Quick notes'],
    ['quote', 'Quote of the day']
  ];
  const accents = {
    lime: ['#d1f879', '#a3ce54'], lilac: ['#cab3ff', '#a483df'],
    ocean: ['#87d7ff', '#38a3d1'], peach: ['#ffbc97', '#d78c65'],
    mint: ['#83ebc2', '#38b58f'], rose: ['#ffabc5', '#dc7395']
  };

  const id = () => crypto.randomUUID();
  const two = number => String(number).padStart(2, '0');
  const day = (date = new Date()) => `${date.getFullYear()}-${two(date.getMonth() + 1)}-${two(date.getDate())}`;
  const dateAt = (key, time = '12:00') => new Date(`${key}T${time}`);
  const shift = (key, amount) => {
    const date = dateAt(key);
    date.setDate(date.getDate() + amount);
    return day(date);
  };
  const human = (key, options = { month: 'short', day: 'numeric' }) => key
    ? dateAt(key).toLocaleDateString(undefined, options) : '';
  const clock = time => time
    ? dateAt('2000-01-01', time).toLocaleTimeString(undefined, { hour: 'numeric', minute: '2-digit' }) : '';
  const timestamp = (date, time = '23:59') => date ? dateAt(date, time || '23:59').getTime() : Infinity;
  const correctColor = value => /^#[0-9a-f]{6}$/i.test(value || '');
  const webLink = value => {
    try {
      const url = new URL(value);
      return ['http:', 'https:'].includes(url.protocol) && url.hostname ? url.href : '';
    } catch { return ''; }
  };
  const defaults = () => ({
    name: '', theme: 'dark', accent: 'lime', customAccent: '#d1f879', font: '100',
    compact: false, sidebar: false, motion: true, carry: true, tray: true, notifications: true,
    morning: 'Good morning, {name}.', afternoon: 'Good afternoon, {name}.', evening: 'Good evening, {name}.',
    widgets: widgets.map(([key]) => ({ key, show: true }))
  });
  const task = (date = day()) => ({
    id: id(), title: '', description: '', date, due: '', dueTime: '', start: '', duration: '',
    priority: 'medium', category: '', tags: [], subtasks: [], reminders: [], attachments: [],
    links: [], color: '', done: false, completed: '', firstDate: ''
  });
  const routine = (date = day()) => ({
    id: id(), title: '', description: '', start: '', since: date, days: [...allDays],
    active: true, alert: false, history: {}
  });
  const note = () => ({ id: id(), title: '', body: '', pinned: false, updated: Date.now(), color: '' });
  const school = (date = day()) => ({
    id: id(), title: '', course: '', description: '', type: 'assignment', date, time: '',
    priority: 'medium', done: false, reminders: []
  });
  const reminder = (date = day()) => ({ id: id(), title: '', description: '', at: `${date}T09:00` });

  function fresh(date = day(), examples = true) {
    const state = {
      version: 1, settings: defaults(), tasks: [], routines: [], notes: [], school: [],
      reminders: [], lastDay: date, onboarded: !examples
    };
    if (!examples) return state;
    const yesterday = shift(date, -1);
    const tomorrow = shift(date, 1);
    const sample = { sample: true };
    state.tasks = [
      { ...task(date), ...sample, title: 'Review lecture notes', category: 'Study', tags: ['Coursework'], start: '09:00', duration: 30, priority: 'high', done: true, completed: date },
      { ...task(date), ...sample, title: 'Outline research assignment', category: 'College', tags: ['Deep work'], start: '13:30', due: tomorrow, duration: 60, priority: 'urgent', color: '#cab3ff', subtasks: [{ id: id(), title: 'Collect references', done: false }] },
      { ...task(date), ...sample, title: 'Read 15 pages', category: 'Personal', start: '17:00', duration: 25 },
      { ...task(date), ...sample, title: 'Organize class files', category: 'College', priority: 'low' },
      { ...task(date), ...sample, title: 'Send lab confirmation', due: yesterday, category: 'College', priority: 'high' }
    ];
    state.routines = [
      { ...routine(shift(date, -3)), ...sample, title: 'Morning planning', start: '08:00', history: Object.fromEntries([0, -1, -2, -3].map(offset => [shift(date, offset), true])) },
      { ...routine(shift(date, -3)), ...sample, title: 'Stretch and reset', start: '18:30', history: { [yesterday]: true } },
      { ...routine(date), ...sample, title: 'Prepare for tomorrow', start: '21:00' }
    ];
    state.notes = [{ ...note(), ...sample, title: 'Ideas for this week', body: 'Block time for the lab report.\nTry a new study spot on Thursday.', pinned: true }];
    state.school = [
      { ...school(shift(date, 3)), ...sample, title: 'Research methods essay', course: 'Research Methods', priority: 'high' },
      { ...school(shift(date, 6)), ...sample, title: 'Statistics midterm', course: 'Statistics', type: 'exam', time: '10:00' }
    ];
    state.reminders = [{ ...reminder(tomorrow), ...sample, title: 'Check the library reservation', at: `${tomorrow}T10:00` }];
    return state;
  }

  function normalize(stored) {
    if (!stored || typeof stored !== 'object') return fresh();
    const state = { ...fresh(day(), false), ...stored };
    for (const collection of ['tasks', 'routines', 'notes', 'school', 'reminders']) {
      if (!Array.isArray(state[collection])) state[collection] = [];
    }
    state.settings = { ...defaults(), ...stored.settings };
    const valid = new Set(widgets.map(([key]) => key));
    const configured = Array.isArray(state.settings.widgets) ? state.settings.widgets : [];
    state.settings.widgets = configured.filter(widget => widget && valid.delete(widget.key));
    state.settings.widgets.push(...[...valid].map(key => ({ key, show: true })));
    return state;
  }

  function roll(state, date = day()) {
    if (date <= state.lastDay) return 0;
    let moved = 0;
    if (state.settings.carry) {
      for (const item of state.tasks) {
        if (!item.done && item.date < date) {
          item.firstDate ||= item.date;
          item.date = date;
          moved++;
        }
      }
    }
    state.lastDay = date;
    return moved;
  }

  const scheduled = (item, date) => item.active && date >= item.since && item.days.includes(dateAt(date).getDay());
  function streak(item, date = day()) {
    let count = 0;
    for (let current = date; current >= item.since; current = shift(current, -1)) {
      if (!item.days.includes(dateAt(current).getDay())) continue;
      if (item.history[current]) count++;
      else if (current !== date) break;
    }
    return count;
  }

  function stats(state, date = day()) {
    const tasks = state.tasks.filter(item => item.date === date);
    const routines = state.routines.filter(item => scheduled(item, date) || item.history[date]);
    const taskDone = tasks.filter(item => item.done);
    const routineDone = routines.filter(item => item.history[date]);
    const total = tasks.length + routines.length;
    const complete = taskDone.length + routineDone.length;
    const weight = list => list.reduce((sum, item) => sum + (priorities[item.priority] || 2), 0);
    const possible = weight(tasks) + routines.length;
    return {
      total, complete, tasks, routines, taskDone, routineDone,
      percent: total ? Math.round(complete * 100 / total) : 0,
      score: possible ? Math.round((weight(taskDone) + routineDone.length) * 100 / possible) : 0
    };
  }

  function timeline(state, date = day()) {
    const items = [
      ...state.tasks.filter(item => item.date === date && item.start)
        .map(item => ({ ...item, kind: 'task', time: item.start, detail: item.category || 'Task' })),
      ...state.routines.filter(item => scheduled(item, date) && item.start)
        .map(item => ({ ...item, kind: 'routine', time: item.start, detail: 'Routine', done: item.history[date] })),
      ...state.school.filter(item => item.date === date && item.time)
        .map(item => ({ ...item, kind: 'school', detail: item.type === 'exam' ? 'Exam' : 'Assignment' }))
    ];
    return items.sort((left, right) => left.time.localeCompare(right.time));
  }

  function notices(state, date = day()) {
    const entries = state.reminders.map(item => ({ ...item, kind: 'reminder' }));
    for (const [collection, kind] of [['tasks', 'task'], ['school', 'school']]) {
      for (const item of state[collection].filter(item => !item.done)) {
        for (const alert of item.reminders) {
          entries.push({ ...alert, title: item.title, kind, id: item.id, alertId: alert.id });
        }
      }
    }
    for (const item of state.routines.filter(item => item.alert && item.start && item.active)) {
      for (let offset = 0; offset < 8; offset++) {
        const current = shift(date, offset);
        if (scheduled(item, current) && !item.history[current]) {
          entries.push({ title: item.title, id: item.id, kind: 'routine', at: `${current}T${item.start}` });
        }
      }
    }
    return entries.sort((left, right) => left.at.localeCompare(right.at));
  }

  function reorder(list, source, target, key = 'id', after = false) {
    if (source === target) return false;
    const from = list.findIndex(item => item[key] === source);
    if (from < 0 || !list.some(item => item[key] === target)) return false;
    const [item] = list.splice(from, 1);
    const to = list.findIndex(entry => entry[key] === target);
    list.splice(to + Number(after), 0, item);
    return true;
  }

  const api = { priorities, weekdays, allDays, widgets, accents, id, day, dateAt, shift, human, clock, timestamp,
    correctColor, webLink, defaults, task, routine, note, school, reminder, fresh, normalize, roll, scheduled,
    streak, stats, timeline, notices, reorder };
  if (typeof module === 'object') module.exports = api;
  else window.DayFlowModel = api;
})();
