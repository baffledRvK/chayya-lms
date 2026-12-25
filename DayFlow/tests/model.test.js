const test = require('node:test');
const assert = require('node:assert/strict');
const M = require('../ui/model.js');

test('carry-forward moves open tasks exactly once and preserves original dates and deadlines', () => {
  const state = M.fresh('2026-03-06', false);
  const open = { ...M.task('2026-03-06'), due: '2026-03-07', dueTime: '11:00' };
  const closed = { ...M.task('2026-03-06'), done: true };
  const future = M.task('2026-03-11');
  state.tasks.push(open, closed, future);
  assert.equal(M.roll(state, '2026-03-09'), 1);
  assert.deepEqual([open.date, open.firstDate, open.due, open.dueTime], ['2026-03-09', '2026-03-06', '2026-03-07', '11:00']);
  assert.equal(M.roll(state, '2026-03-09'), 0);
  assert.equal(closed.date, '2026-03-06');
  assert.equal(future.date, '2026-03-11');
  state.settings.carry = false;
  assert.equal(M.roll(state, '2026-03-10'), 0);
  assert.equal(open.date, '2026-03-09');
});

test('routine streaks skip nonscheduled days and preserve the current day grace period', () => {
  const routine = { ...M.routine('2026-03-04'), days: [1, 2, 3, 4, 5], history: {
    '2026-03-04': true, '2026-03-05': true, '2026-03-06': true
  } };
  assert.equal(M.scheduled(routine, '2026-03-07'), false);
  assert.equal(M.streak(routine, '2026-03-09'), 3);
  assert.equal(M.streak(routine, '2026-03-10'), 0);
  routine.history['2026-03-09'] = true;
  assert.equal(M.streak(routine, '2026-03-10'), 4);
});

test('daily completion and priority-weighted score use tasks and scheduled routines', () => {
  const date = '2026-03-06';
  const state = M.fresh(date, false);
  state.tasks.push({ ...M.task(date), priority: 'urgent', done: true }, { ...M.task(date), priority: 'low' });
  state.routines.push(M.routine(date));
  const stats = M.stats(state, date);
  assert.equal(stats.percent, 33);
  assert.equal(stats.score, 67);
  assert.equal(M.stats(state, '2026-03-05').score, 0);
});

test('completed tasks and paused routines stop contributing reminders', () => {
  const date = '2026-03-06';
  const state = M.fresh(date, false);
  const at = '2026-03-06T10:00';
  state.tasks.push({ ...M.task(date), done: true, reminders: [{ id: M.id(), at }] });
  state.routines.push({ ...M.routine(date), start: '10:00', alert: true, active: false });
  state.reminders.push({ ...M.reminder(date), at });
  assert.deepEqual(M.notices(state, date).map(item => item.kind), ['reminder']);
});

test('widget order survives normalization and new missing widgets are restored', () => {
  const state = M.fresh('2026-03-06', false);
  state.settings.widgets = [{ key: 'score', show: false }, { key: 'progress', show: true }, { key: 'score', show: true }, { key: 'gone', show: true }];
  const next = M.normalize(state);
  assert.equal(next.settings.widgets.length, M.widgets.length);
  assert.deepEqual(next.settings.widgets.slice(0, 2), [{ key: 'score', show: false }, { key: 'progress', show: true }]);
  assert.equal(M.reorder(next.settings.widgets, 'progress', 'score', 'key'), true);
  assert.equal(next.settings.widgets[0].key, 'progress');
});

test('website links only accept http and https', () => {
  assert.equal(M.webLink('https://example.org'), 'https://example.org/');
  for (const url of ['', 'file:///C:/example.txt', 'javascript:alert(1)', 'data:text/html,example'])
    assert.equal(M.webLink(url), '');
});
