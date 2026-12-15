/* Read the public site total without exposing an analytics API key. */
(async () => {
  const count = document.querySelector('#site-visit-count');
  if (!count) return;
  try {
    const response = await fetch(`${count.dataset.site}/counter/TOTAL.json`);
    if (!response.ok) return;
    const data = await response.json();
    if (data.count != null) count.textContent = data.count;
  } catch {
    // Keep the placeholder if tracking is blocked or the site is offline.
  }
})();
