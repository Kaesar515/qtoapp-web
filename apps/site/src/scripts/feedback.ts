for (const region of document.querySelectorAll<HTMLElement>('[data-feedback]')) {
  const button = region.querySelector<HTMLButtonElement>('[data-copy-feedback]');
  const template = region.querySelector<HTMLElement>('[data-feedback-template]');
  const status = region.querySelector<HTMLElement>('[data-feedback-status]');
  if (!button || !template || !status) continue;

  button.addEventListener('click', async () => {
    try {
      if (!navigator.clipboard?.writeText) throw new Error('Clipboard API unavailable');
      await navigator.clipboard.writeText(template.dataset.feedbackText ?? template.innerText);
      status.textContent = button.dataset.success ?? '';
    } catch {
      status.textContent = button.dataset.failure ?? '';
      template.focus();
    }
  });
}
