void (async () => {
  const until = Date.now() + 6000;
  while (!document.querySelector('#orbit') && Date.now() < until) await new Promise(resolve => setTimeout(resolve, 50));
  const $ = selector => document.querySelector(selector);
  $('[data-view="coach"]')?.click();
  $('.coach-tabs [data-value="board"]')?.click();
  const stage = $('[data-stage="active"]')?.textContent.includes('Review <lab> & notes');
  $('#board-scope').value = 'all';
  $('#board-scope').dispatchEvent(new Event('change', { bubbles: true }));
  const blocks = document.querySelectorAll('.board-task').length === 4 && $('.coach-board').textContent.includes('Study for Anatomy exam');
  $('[data-view="notes"]')?.click();
  const notes = $('.note-card')?.textContent.includes('Study with classmates');
  $('[data-view="coach"]')?.click();
  $('.coach-tabs [data-value="review"]')?.click();
  await new Promise(resolve => setTimeout(resolve, 400));
  window.dayFlowSmoke = { ok: Boolean(stage && blocks && notes), checks: [stage, blocks, notes] };
})();
