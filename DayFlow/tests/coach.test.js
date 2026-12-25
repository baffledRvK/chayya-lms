const test = require('node:test');
const assert = require('node:assert/strict');
const M = require('../ui/model.js');
const C = require('../ui/coach.js');
const day = '2026-12-31';
const tomorrow = M.shift(day, 1);
const now = M.dateAt(day, '08:01');
const fresh = () => M.fresh(day, false);
const task = (title, extra = {}) => ({ ...M.task(day), title, ...extra });

test('suggestions prioritize imminent work and skip completed items, past exams and paused routines', () => {
  const s = fresh();
  s.tasks.push(task('Late', { due: M.shift(day, -1) }), task('First', { due: day, dueTime: '09:00' }),
    task('Complete', { done: true, due: day }), task('Later', { date: tomorrow }));
  s.school.push({ ...M.school(day), type: 'exam', time: '07:30' });
  s.routines.push({ ...M.routine(day), active: false });
  assert.deepEqual(C.candidates(s, day, now).map(e => e.item.title), ['First', 'Late']);
});

test('planning is read only and respects crossing midnight, routines, exams and task duration', () => {
  const s = fresh();
  s.tasks.push(task('Overnight', { start: '23:30', duration: 90 }),
    task('Untimed', { date: tomorrow, duration: 25 }), task('Lecture', { start: '01:10', date: tomorrow, duration: 25 }));
  s.routines.push({ ...M.routine(day), start: '01:35' });
  s.school.push({ ...M.school(tomorrow), title: 'Exam', type: 'exam', time: '02:00' });
  const before = structuredClone(s);
  const p = C.plan(s, tomorrow, '00:00', '04:00', now);
  assert.deepEqual(s, before);
  assert.equal(p.free, 80);
  assert.deepEqual(p.slots.map(e => [e.item.title, C.hhmm(e.at)]), [['Untimed', '03:00']]);
  assert.equal(p.skipped[0].item.title, 'Exam');
});

test('unavailable work is flagged, minute rounding avoids the past and smaller blocks fill gaps', () => {
  const s = fresh();
  s.tasks.push(task('Too long', { duration: 60, due: day, dueTime: '08:50' }),
    task('Small', { duration: 15 }), task('Medium', { duration: 30 }));
  const p = C.plan(s, day, '07:00', '12:00', now);
  assert.equal(p.skipped[0].item.title, 'Too long');
  assert.deepEqual(p.slots.map(e => C.hhmm(e.at)), ['08:05', '08:25']);
  assert.equal(C.plan(s, day, '07:00', '08:00', now).slots.length, 0);
});

test('study blocks preserve coursework, share deadlines and are idempotent after reload', () => {
  const s = fresh();
  s.school.push({ ...M.school(tomorrow), title: 'Chemistry', course: 'A'.repeat(80), type: 'exam', time: '12:00' });
  const original = structuredClone(s.school);
  const p = C.plan(s, day, '09:00', '12:00', now);
  C.apply(s, day, p.slots);
  const restored = M.normalize(JSON.parse(JSON.stringify(s)));
  assert.deepEqual(restored.school, original);
  assert.equal(restored.tasks[0].category.length, 60);
  assert.equal(restored.tasks[0].due, tomorrow);
  assert.equal(C.deadlines(restored, day, now).length, 1);
  assert.equal(C.candidates(restored, day, now).length, 1);
  assert.equal(C.plan(restored, day, '09:00', '12:00', now).slots.length, 0);
  restored.tasks[0].due = day;
  assert.equal(C.deadlines(restored, day, now).length, 2);
});

test('time budgets, checklist tips, deadlines and unsupported questions use current data', () => {
  const s = fresh();
  s.tasks.push(task('Long', { priority: 'urgent', duration: 60, due: day }),
    task('Quick', { duration: 10, due: tomorrow, subtasks: [{ title: 'First step', done: false }] }));
  assert.match(C.answer(s, 'I have 15 mins', now).text, /First step/);
  assert.equal(C.answer(s, 'I have 1 hour', now).entry.item.title, 'Long');
  assert.equal(C.answer(s, 'What is due tomorrow?', now).rows[0].item.title, 'Quick');
  assert.equal(C.answer(s, 'I’m stuck', now).minutes, 5);
  assert.match(C.answer(s, 'weather forecast', now).text, /local schedule/);
});

test('board and review use actual completion dates and do not count reopened tasks', () => {
  const s = fresh();
  const item = task('Test', { date: M.shift(day, -8) });
  s.tasks.push(item);
  s.routines.push({ ...M.routine(day), history: { [day]: true } });
  C.setStatus(item, 'active', day);
  assert.equal(C.status(item), 'active');
  C.setStatus(item, 'done', day);
  assert.equal(C.review(s, day).best.total, 2);
  assert.equal(C.setStatus(item, 'done', tomorrow), false);
  assert.equal(item.completed, day);
  C.setStatus(item, 'todo', day);
  assert.equal(item.completed, '');
  assert.equal(C.review(s, day).tasks, 0);
});

test('a full evening has no free time and future planning starts afresh', () => {
  const s = fresh();
  s.tasks.push(task('Late reading'));
  const atNight = M.dateAt(day, '23:59');
  const p = C.plan(s, day, '21:00', '23:59', atNight);
  assert.equal(p.slots.length, 0);
  assert.equal(p.free, 0);
  assert.equal(C.windowStart(tomorrow, atNight), 0);
});

test('overlapping sessions reserve each minute once and no proposal crosses a commitment', () => {
  const s = fresh();
  s.tasks.push(task('Lecture', { start: '09:00', duration: 90 }), task('Meeting', { start: '09:15', duration: 20 }));
  for (let i = 1; i <= 10; i++) s.tasks.push(task(String(i), { duration: i * 5 }));
  const p = C.plan(s, day, '08:45', '12:00', now);
  assert.equal(p.free, 105);
  for (const [i, slot] of p.slots.entries()) {
    assert.ok(slot.finish <= 540 || slot.at >= 630);
    if (i) assert.ok(slot.at >= p.slots[i - 1].finish + 5);
  }
});
