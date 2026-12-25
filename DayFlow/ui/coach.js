(() => {
  'use strict';
  const M = typeof module === 'object' ? require('./model.js') : window.DayFlowModel;
  const minute = time => Number(time.slice(0, 2)) * 60 + Number(time.slice(3, 5));
  const hhmm = n => [Math.floor(n / 60), n % 60].map(v => String(v).padStart(2, '0')).join(':');
  const count = (n, noun) => `${n} ${noun}${n === 1 ? '' : 's'}`;
  const length = (kind, item) => kind === 'routine' ? 15 : Number(item.duration) || 25;
  const status = item => item.done ? 'done' : item.inProgress ? 'active' : 'todo';
  // A prep task and its course event share one deadline unless edited separately.
  function linkedWork(state) {
    const courses = new Map(state.school.map(item => [item.id, item]));
    return state.tasks.filter(t => {
      const source = courses.get(t.schoolId);
      return source && !source.done && t.due === source.date && t.dueTime === source.time;
    });
  }

  function setStatus(item, stage, today) {
    if (!['todo', 'active', 'done'].includes(stage) || status(item) === stage) return false;
    delete item.sample;
    item.done = stage === 'done';
    item.completed = item.done ? today : '';
    item.inProgress = stage === 'active';
    return true;
  }

  // Keep deadlines separate from the date a student intends to work on a task.
  function candidates(state, date, now = new Date()) {
    const morning = M.timestamp(date, '00:00');
    const instant = Math.max(+now, morning);
    const week = M.shift(date, 7);
    const entries = [];
    const add = (kind, item) => {
      const school = kind === 'school';
      const exam = school && item.type === 'exam';
      const due = (school ? item.date : item.due) || '';
      const time = school ? item.time : item.dueTime;
      const deadline = M.timestamp(due, time);
      if (exam && deadline <= instant) return;
      const late = deadline < instant;
      const start = item.start && kind !== 'school' ? M.timestamp(kind === 'routine' ? date : item.date, item.start) : Infinity;
      const minutes = length(kind, item);
      const urgency = M.priorities[item.priority] || 1;
      const imminent = !late && deadline - instant <= 2 * 3600000;
      const ongoing = start <= instant && start + minutes * 60000 > instant;
      const streak = kind === 'routine' ? M.streak(item, date) : 0;
      const points = (imminent ? 110 : late ? 85 : due === date ? 60 : due === M.shift(date, 1) ? 36 : due && due <= week ? 15 : 0)
        + urgency * 8 + (item.inProgress ? 26 : 0) + (ongoing ? 74 : start <= instant ? 12 : 0)
        + (exam ? 10 : 0) + Math.min(streak, 7) - (start < Infinity && start > instant + 30 * 60000 ? 28 : 0);
      const when = due === date ? 'today' : due === M.shift(date, 1) ? 'tomorrow' : M.human(due);
      const reason = late ? `Overdue since ${when}${time ? ' at ' + M.clock(time) : ''}`
        : due ? `${exam ? 'Exam' : 'Due'} ${when}${time ? ' at ' + M.clock(time) : ''}`
        : item.inProgress ? 'Already in progress'
        : item.start ? `${ongoing ? 'Scheduled now' : 'Planned for ' + M.clock(item.start)}`
        : streak ? `${streak} in a row` : kind === 'routine' ? 'Scheduled routine'
        : `${item.priority[0].toUpperCase() + item.priority.slice(1)} priority`;
      entries.push({ kind, item, due, deadline, start, minutes, points, reason, late, exam, ongoing });
    };
    for (const item of state.tasks) {
      if (!item.done && (item.date <= date || (item.due && item.due <= date))) add('task', item);
    }
    const prepared = new Set(linkedWork(state).filter(t => !t.done || t.completed === date).map(t => t.schoolId));
    for (const item of state.school) if (!item.done && !prepared.has(item.id) && item.date <= week) add('school', item);
    for (const item of state.routines) if (M.scheduled(item, date) && !item.history[date]) add('routine', item);
    return entries.sort((a, b) => b.points - a.points || a.deadline - b.deadline || a.start - b.start);
  }

  function hint(entry) {
    const { item, kind, exam, late } = entry;
    const step = item.subtasks?.find(part => !part.done);
    if (step) return `Start with “${step.title}”.`;
    if (item.schoolId && item.description) return item.description.slice(0, 180);
    if (exam) return 'Close your notes, answer three practice questions, then check the gaps.';
    if (kind === 'school') return late ? 'Check the submission rules, then finish the smallest missing part.'
      : 'Read the rubric and draft the first section before polishing it.';
    if (kind === 'routine') return 'Do the smallest version of this routine, then check it off.';
    if (item.subtasks?.length) return 'Your checklist is complete. Check the result and close this task.';
    if (/\b(send|reply|email|message)\b/i.test(item.title)) return 'Draft the key point in one sentence, check the recipient, then send it.';
    if (/\b(read|study|revise|review)\b/i.test(item.title)) return 'Pick one section. When you finish it, write down three things you remember.';
    return item.inProgress ? 'Pick up where you stopped. Finish one concrete step before switching tasks.'
      : 'Set a small finish line for this session and take the first step.';
  }

  // Drafts stay in the normal task editor until the user saves them.
  function breakdown(item) {
    const text = [item.title, item.category, ...item.tags].join(' ').toLowerCase();
    if (/\b(email|send|reply|message|contact)\b/.test(text))
      return ['Confirm who needs a reply and what they need', 'Draft the main point and any request', 'Check details, links and attachments', 'Send and record any follow-up'];
    if (/\b(essay|paper|write|writing|report|research|thesis)\b/.test(text))
      return ['Read the brief and note the marking criteria', 'Collect sources and write down key evidence', 'Outline the sections and the main argument', 'Draft one section at a time', 'Check citations, proofread and submit'];
    if (/\b(presentation|slides|present|talk|seminar)\b/.test(text))
      return ['Write the one takeaway for the audience', 'Outline the opening, three key points and closing', 'Build the slides and credit sources', 'Rehearse with a timer and revise'];
    if (/\b(code|coding|app|website|build|program|debug)\b/.test(text))
      return ['Write down what a successful result looks like', 'Set up a small example to test', 'Implement the simplest working version', 'Test a normal case and an edge case', 'Save the changes and note what remains'];
    if (/\b(study|read|review|exam|test|quiz|revision|revise|midterm|finals?|chapter|notes)\b/.test(text))
      return ['List the topics and mark the least familiar one', 'Review that topic for ten minutes', 'Answer three questions without looking at notes', 'Check the answers and list gaps', 'Schedule a short follow-up review'];
    if (/\b(assignment|problem|homework|worksheet|lab)\b/.test(text))
      return ['Check the instructions and submission format', 'List the questions and gather the materials', 'Complete the first part and flag any blockers', 'Finish the remaining questions', 'Check answers and submit'];
    return ['Describe what “done” means for this task', 'Gather the information or materials needed', 'Spend five minutes on the first concrete action', 'Finish the remaining work and check the result'];
  }

  function deadlines(state, date, now = new Date()) {
    const end = M.shift(date, 7);
    const linked = new Set(linkedWork(state));
    const tasks = state.tasks.filter(t => !t.done && t.due && t.due <= end && !linked.has(t))
      .map(item => ({ kind: 'task', item, due: item.due, time: item.dueTime }));
    const school = state.school.filter(s => !s.done && s.date <= end &&
      (s.type !== 'exam' || M.timestamp(s.date, s.time) > +now))
      .map(item => ({ kind: 'school', item, due: item.date, time: item.time }));
    return [...tasks, ...school].sort((a, b) => M.timestamp(a.due, a.time) - M.timestamp(b.due, b.time));
  }

  function review(state, date) {
    const days = Array.from({ length: 7 }, (_, i) => {
      const key = M.shift(date, i - 6);
      const tasks = state.tasks.filter(t => t.done && (t.completed || t.date) === key).length;
      const routines = state.routines.filter(r => r.history[key]).length;
      return { key, tasks, routines, total: tasks + routines };
    });
    const sum = key => days.reduce((n, d) => n + d[key], 0);
    const active = days.filter(d => d.total).length;
    const best = [...days].sort((a, b) => b.total - a.total)[0];
    const late = deadlines(state, date, M.dateAt(date, '00:00')).filter(e => e.due < date);
    const advice = late.length ? `Start by resolving “${late[0].item.title}”. Move a lower-priority task if you need space.`
      : !active ? 'Choose one small task to finish today. Try repeating that habit tomorrow.'
      : active < 4 ? 'Try a 10-minute start on three separate days next week. Keep the first step small.'
      : 'Protect a free evening this week. Keep one regular study block on the other days.';
    return { days, tasks: sum('tasks'), routines: sum('routines'), active, best, advice };
  }

  // All slots are local wall-clock minutes. Reserve timed commitments, including
  // anything starting the previous evening and continuing past midnight.
  function busy(state, date) {
    return [M.shift(date, -1), date].flatMap(key => M.timeline(state, key).flatMap(item => {
      if (item.kind === 'school' && item.type !== 'exam') return [];
      const start = minute(item.time) + (key === date ? 0 : -1440);
      const end = start + (item.kind === 'school' ? 60 : length(item.kind, item));
      return end > 0 ? [{ start, end, title: item.title }] : [];
    })).sort((a, b) => a.start - b.start);
  }

  function windowStart(date, now = new Date()) {
    if (date < M.day(now)) return 1440;
    if (date > M.day(now)) return 0;
    return Math.ceil((now.getHours() * 60 + now.getMinutes() + (now.getSeconds() ? 1 : 0)) / 5) * 5;
  }

  function plan(state, date, from, to, now = new Date()) {
    const start = Math.max(minute(from), windowStart(date, now));
    const end = minute(to);
    const spans = busy(state, date);
    const slots = [];
    const skipped = [];
    const entries = candidates(state, date, now).filter(e => e.kind === 'task'
      ? e.item.date === date && !e.item.start : e.kind === 'school');
    let free = 0, last = start;
    for (const span of spans) {
      free += Math.max(0, Math.min(span.start, end) - last);
      last = Math.max(last, span.end);
    }
    free += Math.max(0, end - last);
    for (const entry of entries) {
      let at = start;
      const time = entry.kind === 'task' ? entry.item.dueTime : entry.item.time;
      const limit = entry.due === date && time && !entry.late ? Math.min(minute(time), end) : end;
      for (const span of spans) {
        if (at + entry.minutes <= span.start) break;
        at = Math.max(at, span.end);
      }
      if (at + entry.minutes > limit) { skipped.push(entry); continue; }
      slots.push({ ...entry, at, finish: at + entry.minutes });
      spans.push({ start: at, end: at + entry.minutes + 5 });
      spans.sort((a, b) => a.start - b.start);
    }
    return { slots: slots.sort((a, b) => a.at - b.at), skipped, free, start, end };
  }

  const blockTitle = entry => entry.kind === 'task' ? entry.item.title
    : `${entry.exam ? 'Study for' : 'Work on'} ${entry.item.title}`.slice(0, 160);
  function apply(state, date, slots) {
    for (const slot of slots) {
      let task = slot.item;
      if (slot.kind === 'school') {
        task = { ...M.task(date), title: blockTitle(slot), category: slot.item.course.slice(0, 60) || 'Study',
          schoolId: slot.item.id, priority: slot.item.priority, description: hint(slot),
          due: slot.item.date, dueTime: slot.item.time };
        state.tasks.push(task);
      }
      delete task.sample;
      task.start = hhmm(slot.at);
      task.duration = slot.minutes;
    }
  }

  function answer(state, question, now = new Date()) {
    const date = M.day(now);
    const list = candidates(state, date, now);
    const q = question.toLowerCase().trim();
    const duration = q.match(/\b(\d{1,3})\s*(h(?:ou)?rs?|hours?|h|min(?:ute)?s?|m)\b/);
    if (duration && Number(duration[1])) {
      const n = Number(duration[1]) * (duration[2][0] === 'h' ? 60 : 1);
      const match = list.find(e => e.minutes <= n) || list[0];
      return match ? { text: `${match.minutes > n ? 'Make a start on' : 'Try'} “${match.item.title}” for ${Math.min(n, match.minutes)} min. ${hint(match)}`,
        entry: match, minutes: Math.min(n, match.minutes) } : { text: 'Your queue is clear. Take a break or add something small for today.' };
    }
    if (/\b(week|progress|review|productive|productivity|how am i doing)\b/.test(q) && !/due|deadline|exam|assignment|overdue|routine|habit|schedule|plan/.test(q)) {
      const r = review(state, date);
      return { text: `Over the last seven days you finished ${count(r.tasks, 'task')} and checked off ${count(r.routines, 'routine')}. ${r.advice}`, tab: 'review' };
    }
    if (/habit|routine|streak/.test(q)) {
      const s = M.stats(state, date);
      const next = list.find(e => e.kind === 'routine');
      return { text: s.routines.length ? `${s.routineDone.length} of ${s.routines.length} routines done today. ${next ? 'Next up is “' + next.item.title + '”.' : 'All done for today.'}`
        : 'No routines planned today. Add a repeatable habit in Daily Routines.', entry: next };
    }
    if (/deadline|due|exam|assignment|test\b/.test(q)) {
      const target = q.includes('tomorrow') ? M.shift(date, 1) : q.includes('today') ? date : '';
      const rows = deadlines(state, date, now).filter(e => (!target || e.due === target) &&
        (!q.includes('overdue') || M.timestamp(e.due, e.time) < +now) &&
        (!/exam|test\b/.test(q) || e.item.type === 'exam') && (!q.includes('assignment') || e.item.type === 'assignment'));
      const range = target ? `on ${M.human(target)}` : `through ${M.human(M.shift(date, 7))}`;
      return { text: rows.length ? `${count(rows.length, 'deadline')} ${range}, earliest first.` : `No matching deadlines ${range}.`, rows };
    }
    if (/overload|busy|fit|capacity|too much|schedule|plan|time left|workload/.test(q)) {
      const p = plan(state, date, '00:00', '23:59', now);
      const total = [...p.slots, ...p.skipped].reduce((n, s) => n + s.minutes, 0);
      return { text: `${p.free} min free until midnight around timed commitments. Unscheduled work and study suggestions need about ${total} min. ${p.skipped.length ? 'Review ' + count(p.skipped.length, 'block') + ' that won’t fit before the cutoff.' : 'Choose a realistic stopping time in the planner.'}`, plan: true };
    }
    if (/stuck|start|focus|next|first|prioriti|what (should|can|to|do)|suggest|procrastinat|motivat/.test(q)) {
      const entry = list[0];
      const stuck = /stuck|procrastinat|motivat/.test(q);
      return { text: entry ? `${stuck ? 'Just give five minutes to' : 'Start with'} “${entry.item.title}”. ${entry.reason}. ${hint(entry)}` : 'Your queue is clear. Add a task to get a recommendation.',
        entry, minutes: stuck ? 5 : undefined };
    }
    return { text: 'I can help with your local schedule, deadlines, priorities, routines, and weekly progress. Try “What’s due?” or “I have 20 minutes”.' };
  }

  const api = { candidates, hint, breakdown, status, setStatus, deadlines, review, plan, apply, blockTitle, answer, minute, hhmm, windowStart, count };
  if (typeof module === 'object') module.exports = api;
  else window.DayFlowCoach = api;
})();
