void (async () => {
  const checks = [];
  const $ = selector => document.querySelector(selector);
  const $$ = selector => [...document.querySelectorAll(selector)];
  const check = (condition, message) => {
    if (!condition) throw new Error(message);
    checks.push(message);
  };
  const delay = ms => new Promise(resolve => setTimeout(resolve, ms));
  async function waitFor(predicate, description, timeout = 7000) {
    const until = Date.now() + timeout;
    while (!predicate()) {
      if (Date.now() > until) throw new Error('Timed out: ' + description);
      await delay(35);
    }
    return predicate();
  }
  const click = selector => {
    const node = typeof selector === 'string' ? $(selector) : selector;
    if (!node) throw new Error('Could not find ' + selector);
    node.click();
  };
  const set = (selector, value, event = 'input') => {
    const node = $(selector);
    if (!node) throw new Error('Could not find ' + selector);
    node.value = value;
    node.dispatchEvent(new Event(event, { bubbles: true }));
  };
  const checkbox = (selector, value) => {
    const node = $(selector);
    if (node.checked !== value) node.click();
  };
  const nav = key => click(`#sidebar [data-view="${key}"]`);
  const open = selector => click(selector);
  const field = (name, value) => set(`#entity-form [name="${name}"]`, value);
  const save = () => {
    $('#entity-form').requestSubmit();
    if ($('#editor').open) throw new Error('Editor stayed open: ' + ($('#form-error')?.textContent || 'field validation'));
  };
  const row = title => $$('.task-row').find(item => item.querySelector('.row-title strong')?.textContent === title);
  const titled = (selector, title) => $$(selector).find(item => item.textContent.trim() === title);
  const keyboard = (key, more = {}) => document.dispatchEvent(new KeyboardEvent('keydown', { key, bubbles: true, ...more }));
  const date = window.DayFlowModel.day();
  const later = window.DayFlowModel.shift(date, 3);
  try {
    await waitFor(() => $('#orbit')?.width > 150, 'the native dashboard and 3D canvas');
    check($('#live-time').textContent.length > 3, 'The desktop dashboard and live clock loaded');
    const orbit = $('#orbit');
    const before = orbit.toDataURL();
    await delay(100);
    check(orbit.toDataURL() !== before, 'The 3D orbit renders live frames');
    orbit.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowLeft', bubbles: true }));
    click('[data-action="clearSamples"]');
    click('[data-action="confirm"]');
    check(!$('#main').textContent.includes('Review lecture notes'), 'Sample data clears');

    nav('tasks');
    keyboard('n', { ctrlKey: true });
    field('title', 'Biology reading');
    field('description', 'Pages 45–67 and index notes');
    field('start', '15:20');
    field('duration', '45');
    field('due', later);
    field('dueTime', '19:30');
    field('priority', 'urgent');
    field('category', 'College');
    field('tags', 'biology, revision, biology');
    checkbox('[name="useColor"]', true);
    field('color', '#87d7ff');
    click('[data-line="subtask"]');
    set('[data-list-item="subtask"] input[type="text"]', 'Summarize chapter');
    checkbox('[data-list-item="subtask"] input[type="checkbox"]', true);
    click('[data-line="alert"]');
    set('[data-list-item="alert"] input', `${later}T09:00`);
    click('[data-line="alert"]');
    set('[data-list-item="alert"]:last-child input', `${later}T10:00`);
    click('[data-line="link"]');
    set('[data-list-item="link"] input', 'https://example.org/study');
    save();
    check(row('Biology reading')?.textContent.includes('1/1'), 'Task creation saves details, tags, color, and checklist');
    click(row('Biology reading').querySelector('[data-action="edit"]'));
    check($$('[data-list-item="alert"]').length === 2 && $('[data-list-item="link"] input').value === 'https://example.org/study',
      'Task editor reloads multiple reminders and website links');
    field('description', 'Pages 45–70');
    save();
    click(row('Biology reading').querySelector('[data-action="toggle"]'));
    check(row('Biology reading').classList.contains('complete'), 'Task completes');
    keyboard('z', { ctrlKey: true });
    check(!row('Biology reading').classList.contains('complete'), 'Keyboard undo reopens the task');
    $('#list-search').focus();
    set('#list-search', 'revision');
    check(Boolean(row('Biology reading')), 'Task search matches tags');
    set('#list-search', 'unmatchable');
    check(!row('Biology reading'), 'Task search filters nonmatching items');
    set('#list-search', '');
    set('[data-filter="priority"]', 'low', 'change');
    check(!row('Biology reading'), 'Priority filtering works');
    set('[data-filter="priority"]', 'all', 'change');
    click(row('Biology reading').querySelector('[data-action="rowmenu"]'));
    click('[data-action="duplicate"]');
    check(Boolean(row('Biology reading (copy)')), 'Task duplication creates a separate task');
    const source = row('Biology reading (copy)');
    const target = row('Biology reading');
    const dataTransfer = new DataTransfer();
    source.dispatchEvent(new DragEvent('dragstart', { bubbles: true, dataTransfer }));
    target.dispatchEvent(new DragEvent('dragover', { bubbles: true, dataTransfer, clientY: target.getBoundingClientRect().top }));
    target.dispatchEvent(new DragEvent('drop', { bubbles: true, dataTransfer }));
    check($('.task-row strong').textContent === 'Biology reading (copy)', 'Task drag and drop changes manual order');
    click(row('Biology reading (copy)').querySelector('[data-action="rowmenu"]'));
    click('[data-action="confirmDelete"]');
    click('[data-action="confirm"]');
    check(!row('Biology reading (copy)'), 'Delete removes the selected task');
    click('#toasts [data-undo] button');
    check(Boolean(row('Biology reading (copy)')), 'Delete can be undone from its confirmation toast');
    set('#selected-date', later, 'change');
    click('.page-actions [data-kind="task"]');
    check($('input[name="date"]').value === later, 'New tasks use the chosen calendar date');
    click('#editor [data-action="close"]');

    nav('routines');
    click('[data-action="today"]');
    click('.page-actions [data-kind="routine"]');
    field('title', 'Morning revision');
    field('start', '08:00');
    checkbox('[name="alert"]', true);
    save();
    click(row('Morning revision').querySelector('[data-action="toggle"]'));
    check(row('Morning revision').textContent.includes('1 day'), 'Routine check-in starts a streak');
    click(row('Morning revision').querySelector('[data-action="pause"]'));
    check(row('Morning revision').textContent.includes('Paused'), 'Routine can pause without losing history');

    nav('notes');
    click('.page-actions [data-kind="note"]');
    field('title', 'Lecture ideas');
    field('body', 'Draw the diagrams and explain each step.');
    checkbox('[name="pinned"]', true);
    save();
    check($('.note-card').textContent.includes('Pinned'), 'Notes can be saved and pinned');
    nav('school');
    click('.page-actions [data-type="exam"]');
    field('title', 'Statistics final');
    field('course', 'Statistics');
    field('date', later);
    field('time', '10:00');
    save();
    check(row('Statistics final').textContent.includes('Exam'), 'Coursework tracks exams');
    click('.page-actions [data-kind="school"]:not([data-type])');
    field('title', 'Chemistry lab report');
    field('course', 'Chemistry');
    field('date', later);
    save();
    check(row('Chemistry lab report').textContent.includes('Assignment'), 'Coursework tracks assignments');

    keyboard('k', { ctrlKey: true });
    set('#global-search', 'lecture ideas');
    check(Boolean(titled('#global-results strong', 'Lecture ideas')), 'Workspace search finds notes across views');
    click('#editor [data-action="close"]');
    nav('settings');
    set('[data-setting="theme"]', 'amoled', 'change');
    check(document.documentElement.dataset.theme === 'amoled', 'AMOLED theme applies');
    set('[data-setting="theme"]', 'light', 'change');
    check(document.documentElement.dataset.theme === 'light', 'Light theme applies');
    set('[data-setting="theme"]', 'dark', 'change');
    click('[data-value="ocean"]');
    check(document.documentElement.style.getPropertyValue('--accent') === '#87d7ff', 'Accent controls update the workspace');
    click('[data-value="lime"]');
    set('[data-setting="name"]', 'Avery', 'change');
    set('[data-setting="font"]', '110', 'change');
    checkbox('[data-setting="compact"]', true);
    check(document.documentElement.classList.contains('compact') && document.documentElement.style.getPropertyValue('--base-font') === '17.6px',
      'Compact mode and larger font sizes apply');
    checkbox('[data-setting="compact"]', false);
    set('[data-setting="font"]', '100', 'change');
    click('#topbar [data-action="sidebar"]');
    check($('#shell').classList.contains('collapsed'), 'Sidebar collapses');
    click('#topbar [data-action="sidebar"]');
    click('#topbar [data-action="fullscreen"]');
    await waitFor(() => $('#topbar [title="Exit full screen"]'), 'enter full screen');
    click('#topbar [data-action="fullscreen"]');
    await waitFor(() => $('#topbar [title="Full screen"]'), 'exit full screen');
    check(true, 'Native full screen enters and exits');

    nav('dashboard');
    click('[data-action="widgets"]');
    checkbox('[data-widget="quote"]', false);
    click('[data-key="score"][data-step="-1"]');
    click('#editor [data-action="close"]');
    check(!$('.widget-quote') && $('.widget-grid section').dataset.id === 'score', 'Dashboard widgets can be hidden and reordered');
    click('[data-action="widgets"]');
    click('[data-action="resetWidgets"]');
    click('#editor [data-action="close"]');
    check($('.widget-quote') && $('.hero h2').textContent.includes('Avery'), 'Widget reset and personalized greetings work');
    nav('insights');
    check($$('.weekly-chart .chart-col').length === 7, 'Insights displays the latest seven daily scores');

    nav('reminders');
    click('.page-actions [data-kind="reminder"]');
    field('title', 'Desktop smoke scheduled reminder');
    const now = new Date();
    const pad = x => String(x).padStart(2, '0');
    field('at', `${date}T${pad(now.getHours())}:${pad(now.getMinutes())}`);
    save();
    await waitFor(() => $('#toasts').textContent.includes('Desktop smoke scheduled reminder'), 'scheduled native reminder', 8500);
    check(true, 'The Windows reminder scheduler dispatched a due reminder');
    nav('dashboard');
    await delay(400);
    window.dayFlowSmoke = { ok: true, checks };
  } catch (error) {
    window.dayFlowSmoke = { ok: false, error: error.stack, checks };
  }
})();
