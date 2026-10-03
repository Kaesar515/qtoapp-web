const menus = document.querySelectorAll<HTMLElement>('[data-menu]');

for (const menu of menus) {
  const button = menu.querySelector<HTMLButtonElement>('[data-menu-toggle]');
  const panel = menu.querySelector<HTMLElement>('[data-menu-panel]');
  if (!button || !panel) continue;

  const close = (returnFocus = false) => {
    button.setAttribute('aria-expanded', 'false');
    panel.hidden = true;
    if (returnFocus) button.focus();
  };

  menu.dataset.menuReady = 'true';
  close();
  button.hidden = false;

  button.addEventListener('click', () => {
    const shouldOpen = button.getAttribute('aria-expanded') !== 'true';
    button.setAttribute('aria-expanded', String(shouldOpen));
    panel.hidden = !shouldOpen;
    if (shouldOpen) panel.querySelector<HTMLAnchorElement>('a')?.focus();
  });
  menu.addEventListener('keydown', (event) => {
    if (event.key === 'Escape' && !panel.hidden) {
      event.preventDefault();
      close(true);
    }
  });
  document.addEventListener('click', (event) => {
    if (!panel.hidden && event.target instanceof Node && !menu.contains(event.target)) close();
  });
}
