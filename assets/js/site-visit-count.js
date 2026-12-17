/* The display total is independent of pageview tracking. */
(() => {
  const count = document.querySelector('#site-visit-count');
  if (!count) return;
  const endpoint = count.dataset.site + '/counter/TOTAL.json';

  function show(value) {
    count.textContent = value;
    count.parentElement.hidden = false;
  }

  async function loadTotal() {
    try {
      const cached = JSON.parse(sessionStorage.getItem(endpoint));
      if (cached && cached.expires > Date.now()) return show(cached.count);
    } catch { /* Storage is optional. */ }
    try {
      const response = await fetch(endpoint, { credentials: 'omit', referrerPolicy: 'no-referrer' });
      if (!response.ok) return;
      const data = await response.json();
      if (data.count == null || !String(data.count).trim()) return;
      show(data.count);
      sessionStorage.setItem(endpoint, JSON.stringify({ count: data.count, expires: Date.now() + 60000 }));
    } catch { /* A blocked counter stays hidden. */ }
  }

  // Observe the footer because the counter itself is initially hidden.
  if (!('IntersectionObserver' in window)) return void loadTotal();
  const observer = new IntersectionObserver(entries => {
    if (!entries.some(entry => entry.isIntersecting)) return;
    observer.disconnect();
    loadTotal();
  }, { rootMargin: '120px' });
  observer.observe(count.closest('footer'));
})();
