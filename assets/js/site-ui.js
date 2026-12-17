/* Shared controls for navigation, theme selection, and printing. */
(() => {
  const root = document.documentElement;
  const t = window.siteI18n?.translate ?? (text => text);
  const themeButton = document.querySelector('#theme-toggle');
  if (!themeButton) return;
  const themeColor = document.querySelector('meta[name="theme-color"]');
  const systemTheme = window.matchMedia('(prefers-color-scheme: dark)');

  /** Apply a theme and describe the next action on the theme button. */
  function applyTheme(theme) {
    if (theme === 'dark') root.dataset.theme = 'dark';
    else delete root.dataset.theme;
    if (themeColor) {
      themeColor.content = getComputedStyle(root).getPropertyValue('--global-bg-color').trim() || '#ffffff';
    }
    const label = t(theme === 'dark' ? '切换为浅色主题' : '切换为深色主题');
    themeButton.setAttribute('aria-label', label);
  }

  let preference;
  try { preference = localStorage.getItem('theme'); } catch (_) { /* Storage is optional. */ }
  function syncTheme() {
    applyTheme(preference === 'dark' || (preference !== 'light' && systemTheme.matches) ? 'dark' : 'light');
  }
  syncTheme();
  themeButton.addEventListener('click', () => {
    const next = root.dataset.theme === 'dark' ? 'light' : 'dark';
    preference = next;
    try { localStorage.setItem('theme', next); } catch (_) { /* Keep the in-page choice. */ }
    applyTheme(next);
  });
  systemTheme.addEventListener('change', syncTheme);
  // Reconcile a restored page with theme changes made while it was cached.
  window.addEventListener('pageshow', event => {
    if (!event.persisted) return;
    try { preference = localStorage.getItem('theme'); } catch (_) { /* Keep the in-memory choice. */ }
    syncTheme();
  });
  window.addEventListener('storage', event => {
    if (event.storageArea !== window.localStorage) return;
    if (event.key !== 'theme' && event.key !== null) return;
    preference = event.newValue;
    syncTheme();
  });
  document.addEventListener('site:language', syncTheme);

  const navigation = document.querySelector('.site-navigation');
  const menuButton = navigation.querySelector('.menu-toggle');
  const desktopNavigation = window.matchMedia('(min-width: 1024px)');
  const primaryLinks = navigation.querySelector('.primary-links');

  const masthead = navigation.closest('.masthead');
  function measureHeader() {
    root.style.setProperty('--header-height', masthead.offsetHeight + 'px');
  }
  if ('ResizeObserver' in window) new ResizeObserver(measureHeader).observe(masthead);

  /** Keep menu visibility, focus access, and background scrolling in sync. */
  function setMenu(open) {
    menuButton.setAttribute('aria-expanded', String(open));
    menuButton.setAttribute('aria-label', t(open ? '关闭导航菜单' : '打开导航菜单'));
    document.body.classList.toggle('navigation-open', open);
    document.querySelectorAll('#main, .page__footer, .skip-link, .back-to-top')
      .forEach(region => { region.inert = open; });
    if (open) {
      primaryLinks.scrollTop = 0;
      primaryLinks.querySelector('a')?.focus({ preventScroll: true });
    }
  }

  menuButton.addEventListener('click', () => setMenu(menuButton.getAttribute('aria-expanded') !== 'true'));
  navigation.querySelectorAll('a').forEach(link => link.addEventListener('click', () => setMenu(false)));
  desktopNavigation.addEventListener('change', event => {
    const focused = document.activeElement;
    setMenu(false);
    if (!event.matches && primaryLinks.contains(focused)) menuButton.focus();
    if (event.matches && focused === menuButton) primaryLinks.querySelector('a')?.focus();
  });
  document.addEventListener('keydown', event => {
    if (menuButton.getAttribute('aria-expanded') !== 'true') return;
    if (event.key === 'Escape') {
      setMenu(false);
      menuButton.focus({ preventScroll: true });
    }
    if (event.key === 'Tab') {
      const controls = [...navigation.querySelectorAll('a, button, select')].filter(element => element.getClientRects().length);
      const first = controls[0];
      const last = controls[controls.length - 1];
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    }
  });

  document.addEventListener('site:language', () => {
    menuButton.setAttribute('aria-label', t(menuButton.getAttribute('aria-expanded') === 'true' ? '关闭导航菜单' : '打开导航菜单'));
  });

  root.classList.replace('no-js', 'js');
  // Initial fragment scrolling can precede the first ResizeObserver callback.
  if (location.hash || !('ResizeObserver' in window)) measureHeader();
  if (!window.siteI18n) document.querySelector('#site-language').hidden = true;

  const printButton = document.querySelector('[data-print-button]');
  if (printButton) printButton.addEventListener('click', () => window.print());
})();
