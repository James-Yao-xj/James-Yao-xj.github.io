/* Translate the interface and carry the selected language between pages. */
(() => {
  const languages = ['zh-Hans', 'en', 'zh-Hant', 'fr', 'ar'];
  const root = document.documentElement;
  const selector = document.querySelector('#site-language');
  const phrases = new Map();
  const normalize = text => text.trim().replace(/\s+/g, ' ').replace(/[‘’]/g, "'").replace(/[“”]/g, '"');
  window.siteTranslations.forEach(row => {
    // Both source languages occur in the existing Jekyll pages.
    phrases.set(normalize(row[0]), row);
    phrases.set(normalize(row[1]), row);
  });
  let language = 'zh-Hans';

  /**
   * Translate a source phrase with the current site locale.
   * @param {string} source - Original interface text.
   * @returns {string} Translated copy, or the source when no translation exists.
   */
  function translate(source) {
    const text = normalize(source);
    const row = phrases.get(text);
    if (row) return row[languages.indexOf(language)];
    if (text.startsWith('Share on ')) return translate('Share on') + ' ' + text.slice(9);
    if (text.includes(' · ')) return text.split(' · ').map(translate).join(' · ');
    return source;
  }

  /** Include only interface text outside original-language passages. */
  function isInterface(element) {
    if (element === selector) return true;
    if (element.closest('script, style, svg, code, pre, select')) return false;
    if (element.closest('[data-original-language]')) return false;
    return true;
  }

  // Save source nodes once so repeated switches cannot translate translated text.
  const texts = [];
  const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
  while (walker.nextNode()) {
    const node = walker.currentNode;
    if (node.textContent.trim() && isInterface(node.parentElement)) texts.push([node, node.textContent]);
  }
  const attributes = [];
  document.querySelectorAll('[aria-label], [title], img[alt]').forEach(element => {
    if (!isInterface(element)) return;
    for (const name of ['aria-label', 'title', 'alt']) {
      if (element.hasAttribute(name)) attributes.push([element, name, element.getAttribute(name)]);
    }
  });
  // Translate only the page name. The bilingual site name is a fixed byline.
  const originalTitle = document.title;
  const pageName = document.querySelector('title')?.dataset.pageName;

  // Use the navigation as the list of site routes. Course resources, downloads,
  // fragment-only links and third-party URLs must retain their original href.
  const routes = new Set([...document.querySelectorAll('.site-navigation a')].map(a => a.pathname));
  const links = [...document.links].filter(a =>
    a.origin === location.origin && routes.has(a.pathname) && !a.getAttribute('href').startsWith('#')
  );
  const key = 'site-language';
  function savedLanguage() {
    try { return localStorage.getItem(key); } catch { return null; }
  }

  function updateLinks() {
    for (const link of links) {
      const url = new URL(link.href);
      url.searchParams.set('lang', language);
      link.href = url.href;
    }
  }

  /** Apply a supported locale and keep it for the next page visit. */
  function apply(next, persist = false) {
    language = next;
    root.lang = language;
    root.dir = language === 'ar' ? 'rtl' : 'ltr';
    selector.value = language;
    // Static Chinese controls can appear inside an English article or CV.
    document.querySelectorAll('[data-ui-lang]').forEach(element => { element.lang = language; });
    texts.forEach(([node, source]) => {
      const shortLabel = node.parentElement.getAttribute('data-short-' + language);
      const translated = shortLabel || translate(source);
      node.textContent = source.replace(source.trim(), translated.trim());
    });
    attributes.forEach(([element, name, source]) => element.setAttribute(name, translate(source)));
    if (pageName) document.title = originalTitle.replace(pageName, () => translate(pageName));
    if (persist) {
      try { localStorage.setItem(key, language); } catch { /* Links carry the choice. */ }
    }
    updateLinks();
    document.dispatchEvent(new CustomEvent('site:language', { detail: { language } }));
  }

  window.siteI18n = { translate, get language() { return language; } };

  // Consume shared language hints so Back cannot overwrite a later selection.
  function choose(next) {
    apply(next, true);
    const url = new URL(location.href);
    if (location.protocol === 'file:' || savedLanguage() !== next) url.searchParams.set('lang', next);
    else url.searchParams.delete('lang');
    if (url.href !== location.href) {
      try { history.replaceState(history.state, '', url); } catch { /* Some file viewers prohibit this. */ }
    }
  }

  const requested = new URLSearchParams(location.search).get('lang');
  const saved = savedLanguage();
  const returning = performance.getEntriesByType('navigation')[0]?.type === 'back_forward';
  if (returning && languages.includes(saved)) choose(saved);
  else if (languages.includes(requested)) choose(requested);
  else apply(languages.includes(saved) ? saved : 'zh-Hans');
  window.addEventListener('pageshow', event => {
    const current = savedLanguage();
    if (event.persisted && languages.includes(current)) apply(current);
    selector.value = language;
  });
  window.addEventListener('storage', event => {
    if (event.key === key || event.key === null) {
      apply(languages.includes(event.newValue) ? event.newValue : 'zh-Hans');
    }
  });
  selector.addEventListener('change', () => choose(selector.value));
})();
