// LEAD-owned visual narrative only. No persistence, requests or real task creation.
const reduced = window.matchMedia('(prefers-reduced-motion: reduce)');
const targets = document.querySelectorAll<HTMLElement | SVGElement>('[data-reveal], [data-path]');
document.querySelectorAll('[data-path]').forEach((path) => {
  path.addEventListener('animationend', () => path.classList.remove('is-visible'));
});
let observer: IntersectionObserver | undefined;
if ('IntersectionObserver' in window && !reduced.matches) {
  observer = new IntersectionObserver((entries) => {
    for (const entry of entries) {
      if (!entry.isIntersecting) continue;
      entry.target.classList.add('is-visible');
      observer?.unobserve(entry.target);
    }
  }, { threshold: .12 });
  targets.forEach((target) => observer?.observe(target));
}
reduced.addEventListener('change', () => {
  if (!reduced.matches) return;
  observer?.disconnect();
  document.querySelectorAll('.is-visible, .is-changing').forEach((element) => {
    element.classList.remove('is-visible', 'is-changing');
    element.getAnimations().forEach((animation) => animation.cancel());
  });
});

document.querySelectorAll<HTMLElement>('[data-demo]').forEach((demo) => {
  const steps = [...demo.querySelectorAll<HTMLButtonElement>('[data-demo-step]')];
  const panels = [...demo.querySelectorAll<HTMLElement>('[data-demo-panel]')];
  const selections = [...demo.querySelectorAll<HTMLInputElement>('[data-demo-selection]')];
  const confirm = demo.querySelector<HTMLButtonElement>('[data-demo-confirm]');
  const reset = demo.querySelector<HTMLButtonElement>('[data-demo-reset]');
  const status = demo.querySelector<HTMLElement>('[data-demo-status]');
  const fallback = demo.querySelector<HTMLDetailsElement>('[data-demo-fallback]');
  const confirmedItems = demo.querySelector<HTMLElement>('[data-demo-confirmed-items]');
  if (steps.length !== 3 || panels.length !== 4 || !confirm || !reset || !status) return;

  function showStep(step: number, animate = true) {
    steps.forEach((button) => button.setAttribute('aria-pressed', String(Number(button.dataset.demoStep) === step)));
    panels.forEach((panel) => {
      const active = Number(panel.dataset.demoPanel) === step;
      panel.hidden = !active;
      panel.classList.toggle('is-changing', active && animate && !reduced.matches);
    });
    if (status) status.textContent = step === 4 ? status.dataset.confirmed ?? '' : '';
  }
  steps.forEach((button) => button.addEventListener('click', () => showStep(Number(button.dataset.demoStep))));
  selections.forEach((selection) => selection.addEventListener('change', () => {
    confirm.disabled = !selections.some((item) => item.checked);
  }));
  confirm.addEventListener('click', () => {
    if (!selections.some((item) => item.checked)) return;
    if (confirmedItems) confirmedItems.textContent = selections.filter((item) => item.checked).map((item) => item.nextElementSibling?.textContent ?? '').join(' · ');
    showStep(4);
    panels[3]?.focus({ preventScroll: true });
  });
  reset.addEventListener('click', () => {
    selections.forEach((item) => { item.checked = false; });
    confirm.disabled = true;
    if (confirmedItems) confirmedItems.textContent = '';
    showStep(1);
    steps[0]?.focus({ preventScroll: true });
  });
  // Enhance only after all required controls and handlers exist.
  showStep(1, false);
  demo.classList.add('demo-ready');
  if (fallback) fallback.hidden = true;
});

document.querySelectorAll<HTMLElement>('[data-branch-flow]').forEach((flow) => {
  const playButton = flow.querySelector<HTMLButtonElement>('[data-branch-play]');
  if (!playButton) return;
  const playText = playButton.querySelector<HTMLElement>('[data-branch-play-text]');
  const updatePlayVisibility = () => { playButton.hidden = reduced.matches; };
  updatePlayVisibility();
  reduced.addEventListener('change', updatePlayVisibility);

  const play = () => {
    if (reduced.matches) return;
    flow.classList.remove('is-playing');
    void flow.offsetWidth;
    flow.classList.add('is-playing');
    if (playText) playText.textContent = playButton.dataset.replayLabel ?? playText.textContent;
  };

  playButton.addEventListener('click', play);
  if ('IntersectionObserver' in window && !reduced.matches) {
    const branchObserver = new IntersectionObserver((entries) => {
      if (!entries.some((entry) => entry.isIntersecting)) return;
      play();
      branchObserver.disconnect();
    }, { threshold: .28 });
    branchObserver.observe(flow);
  }
});
