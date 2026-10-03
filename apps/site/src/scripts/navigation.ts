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
  panel.addEventListener('click', (event) => {
    const link = event.target instanceof Element ? event.target.closest('a') : null;
    if (!link) return;
    const destination = new URL(link.href, window.location.href);
    const samePage = destination.origin === location.origin && destination.pathname === location.pathname && destination.search === location.search;
    close();
    if (samePage && destination.hash) {
      const target = document.getElementById(decodeURIComponent(destination.hash.slice(1)));
      if (target) {
        // Give section links a useful focus destination after hiding the menu.
        if (!target.hasAttribute('tabindex')) {
          target.setAttribute('tabindex', '-1');
          target.addEventListener('blur', () => target.removeAttribute('tabindex'), { once: true });
        }
        target.focus({ preventScroll: true });
      } else button.focus();
    }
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
