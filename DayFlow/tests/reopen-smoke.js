void (async () => {
  const until = Date.now() + 6000;
  while (!document.querySelector('.hero h2') && Date.now() < until) {
    await new Promise(resolve => setTimeout(resolve, 40));
  }
  const heading = document.querySelector('.hero h2')?.textContent || '';
  const content = document.querySelector('#main').textContent;
  const ok = heading.includes('Avery') && content.includes('Biology reading')
    && content.includes('Lecture ideas') && content.includes('Statistics final');
  window.dayFlowSmoke = { ok, checks: ok ? ['Tasks, notes, exams, and preferences survived a full app restart'] : [], heading };
})();
