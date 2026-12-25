void (async () => {
  const until = Date.now() + 7000;
  while (!document.querySelector('[data-view="coach"]') && Date.now() < until) {
    await new Promise(resolve => setTimeout(resolve, 50));
  }
  document.querySelector('[data-view="coach"]')?.click();
  await new Promise(resolve => setTimeout(resolve, 500));
  window.dayFlowSmoke = { ok: Boolean(document.querySelector('.coach-hero')) };
})();
