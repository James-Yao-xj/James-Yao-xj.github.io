/* Shared controls for navigation, theme selection, and course reading. */
(() => {
  const root = document.documentElement;
  const t = window.siteI18n?.translate ?? (text => text);
  const studyToolbar = document.querySelector('.study-toolbar');
  const themeButton = document.querySelector('#theme-toggle') || document.createElement('button');
  if (studyToolbar) {
    themeButton.type = 'button';
    themeButton.id = 'theme-toggle';
    studyToolbar.append(themeButton);
  }
  const systemTheme = window.matchMedia('(prefers-color-scheme: dark)');

  /** Apply a theme and describe the next action on the theme button. */
  function applyTheme(theme) {
    if (theme === 'dark') root.dataset.theme = 'dark';
    else delete root.dataset.theme;
    const label = t(theme === 'dark' ? '切换为浅色主题' : '切换为深色主题');
    themeButton.setAttribute('aria-label', label);
    if (studyToolbar) themeButton.textContent = label;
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
  window.addEventListener('storage', event => {
    if (event.key !== 'theme' && event.key !== null) return;
    preference = event.newValue;
    syncTheme();
  });
  document.addEventListener('site:language', syncTheme);
  if (studyToolbar) return;

  const navigation = document.querySelector('.site-navigation');
  const menuButton = navigation.querySelector('.menu-toggle');
  const desktopNavigation = window.matchMedia('(min-width: 1280px)');
  const primaryLinks = navigation.querySelector('.primary-links');

  /** Keep menu visibility, focus access, and background scrolling in sync. */
  function setMenu(open) {
    menuButton.setAttribute('aria-expanded', String(open));
    menuButton.setAttribute('aria-label', t(open ? '关闭导航菜单' : '打开导航菜单'));
    document.body.classList.toggle('navigation-open', open);
    document.querySelectorAll('#main, .page__footer, .skip-link, .back-to-top')
      .forEach(region => { region.inert = open; });
    if (open) primaryLinks.querySelector('a')?.focus();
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
      menuButton.focus();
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
  if (!window.siteI18n) document.querySelector('#site-language').hidden = true;

  const printButton = document.querySelector('[data-print-button]');
  if (printButton) printButton.addEventListener('click', () => window.print());

  const note = document.querySelector('.course-note');
  if (!note) return;
  const toc = note.querySelector(':scope > .note-toc');
  const breadcrumb = note.querySelector(':scope > nav');
  const body = document.createElement('div');
  body.className = 'note-body';
  body.dir = 'ltr';
  body.lang = location.pathname.includes('/western-philosophy/en/') ? 'en' : 'zh-Hans';
  [...note.childNodes].forEach(child => {
    if (child !== toc && child !== breadcrumb) body.append(child);
  });
  breadcrumb.classList.add('note-breadcrumb');
  note.replaceChildren(breadcrumb, body);
  const languageNotice = document.createElement('p');
  languageNotice.className = 'note-language-notice';
  languageNotice.textContent = t('笔记正文保留原语言。');
  note.before(languageNotice);
  document.addEventListener('site:language', () => {
    languageNotice.textContent = t('笔记正文保留原语言。');
    body.querySelectorAll('.note-pagination, .note-source').forEach(element => { element.dir = root.dir; element.lang = root.lang; });
  });
  body.querySelectorAll('.note-pagination, .note-source').forEach(element => { element.dir = root.dir; element.lang = root.lang; });

  // Reuse one outline so its links and state stay consistent at all widths.
  if (toc) {
    const outline = document.createElement('aside');
    outline.className = 'note-outline';
    outline.setAttribute('aria-label', t('本页目录'));
    toc.querySelector('ul').dir = 'ltr';
    toc.querySelector('ul').lang = body.lang;
    document.addEventListener('site:language', () => outline.setAttribute('aria-label', t('本页目录')));
    outline.append(toc);
    note.insertBefore(outline, body);
    const desktopReading = window.matchMedia('(min-width: 1280px)');
    const summary = toc.querySelector('summary');
    function updateOutline() {
      toc.open = desktopReading.matches;
      summary.tabIndex = desktopReading.matches ? -1 : 0;
    }
    updateOutline();
    desktopReading.addEventListener('change', updateOutline);
    const links = [...toc.querySelectorAll('a')];
    const headings = links.map(link => document.getElementById(decodeURIComponent(link.hash.slice(1))));
    links.forEach((link, index) => link.classList.toggle('toc-subsection', headings[index].tagName === 'H3'));
    // Track the last heading above the reading line, even in long sections.
    let current = -1;
    let pending = false;
    function updateSection() {
      pending = false;
      const line = navigation.getBoundingClientRect().bottom + 48;
      let start = 0;
      let end = headings.length;
      while (start < end) {
        const middle = Math.floor((start + end) / 2);
        if (headings[middle].getBoundingClientRect().top <= line) start = middle + 1;
        else end = middle;
      }
      const index = start - 1;
      if (index === current) return;
      links[current]?.removeAttribute('aria-current');
      current = index;
      const active = links[current];
      if (!active) return;
      active.setAttribute('aria-current', 'location');
      if (!desktopReading.matches || outline.matches(':focus-within, :hover')) return;
      const item = active.getBoundingClientRect();
      const panel = outline.getBoundingClientRect();
      if (item.top < panel.top || item.bottom > panel.bottom) {
        outline.scrollTop += item.top - panel.top - panel.height / 3;
      }
    }
    function scheduleSection() {
      if (!pending) requestAnimationFrame(updateSection);
      pending = true;
    }
    window.addEventListener('scroll', scheduleSection, { passive: true });
    window.addEventListener('resize', scheduleSection);
    window.addEventListener('load', scheduleSection);
    scheduleSection();
  }

  const backToTop = document.createElement('a');
  backToTop.className = 'back-to-top';
  backToTop.href = '#page-top';
  backToTop.textContent = t('↑ 返回顶部');
  document.addEventListener('site:language', () => { backToTop.textContent = t('↑ 返回顶部'); });
  backToTop.hidden = true;
  document.body.append(backToTop);
  const topObserver = new IntersectionObserver(entries => {
    backToTop.hidden = entries[0].isIntersecting;
  });
  topObserver.observe(document.querySelector('.page-top-sentinel'));
})();
