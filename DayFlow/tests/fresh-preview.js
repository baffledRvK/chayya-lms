void (async () => {
  const until = Date.now() + 7000;
  while (!document.querySelector('.widget-tasks') && Date.now() < until) {
    await new Promise(resolve => setTimeout(resolve, 50));
  }
  await new Promise(resolve => setTimeout(resolve, 350));
  window.dayFlowSmoke = { ok: Boolean(document.querySelector('.widget-tasks')) };
})();
