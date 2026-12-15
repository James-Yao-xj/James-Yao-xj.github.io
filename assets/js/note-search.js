(() => {
  const search = document.querySelector('.note-search');
  if (!search) return;
  const input = search.querySelector('input');
  const clear = search.querySelector('button');
  const status = search.querySelector('[role="status"]');
  const results = document.querySelector('#note-results');
  const directory = document.querySelector('#note-directory');
  const translate = window.siteI18n?.translate ?? (text => text);
  const normalize = text => text.normalize('NFKC').toLowerCase().replace(/[-/]/g, ' ');
  const entries = [...results.children];

  function filter() {
    const terms = normalize(input.value).trim().split(/\s+/).filter(Boolean);
    const active = terms.length > 0;
    directory.hidden = active;
    clear.hidden = !input.value;
    let count = 0;
    if (active) {
      for (const entry of entries) {
        const keywords = normalize(entry.dataset.keywords + ' ' + entry.textContent);
        entry.hidden = !terms.every(term => keywords.includes(term));
        if (!entry.hidden) count++;
      }
    }
    results.hidden = !count;
    status.textContent = !active ? '' : count
      ? translate('匹配结果') + ' (' + count + ')'
      : translate('没有匹配的笔记，请尝试更短的关键词。');
  }

  input.addEventListener('input', filter);
  clear.addEventListener('click', () => {
    input.value = '';
    filter();
    input.focus();
  });
  document.addEventListener('site:language', filter);
  window.addEventListener('pageshow', filter);
  search.hidden = false;
  filter();
})();
