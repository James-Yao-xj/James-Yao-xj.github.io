// Run after Jekyll, then rebuild to copy the public PDFs into _site.
const fs = require('node:fs');
const path = require('node:path');
const { chromium } = require('playwright-core');
const root = path.resolve(__dirname, '../_site');
const html = fs.readFileSync(path.join(root, 'cv/index.html'), 'utf8');
const url = new URL(html.match(/<link rel="canonical" href="([^"]+)"/)[1]);

(async () => {
  const browser = await chromium.launch({ channel: 'chrome' });
  try {
    const page = await browser.newPage({ reducedMotion: 'reduce', colorScheme: 'light' });
    await page.route('**/*', route => {
      const request = new URL(route.request().url());
      if (request.origin !== url.origin) return route.abort();
      const file = path.resolve(root, '.' + request.pathname.replace(/\/$/, '/index.html'));
      if (!file.startsWith(root + path.sep) || !fs.existsSync(file)) return route.abort();
      return route.fulfill({ path: file });
    });
    await page.goto(url.href);
    await page.emulateMedia({ media: 'print' });
    for (const [lang, filename] of [['zh-Hans', 'cv-zh.pdf'], ['en', 'cv-en.pdf']]) {
      await page.selectOption('#site-language', lang, { force: true });
      await page.evaluate(async language => {
        if (document.documentElement.lang !== language || !window.siteI18n) throw Error('Language switch failed');
        const sheet = document.querySelector('.resume-sheet');
        if (sheet.querySelector('a[href^="tel:"]') || /\d{8,}|@stu\./.test(sheet.innerText)) {
          throw Error('Review personal details before exporting');
        }
        await document.fonts.ready;
      }, lang);
      await page.pdf({ path: path.resolve(__dirname, '../files', filename), preferCSSPageSize: true, printBackground: true });
    }
  } finally {
    await browser.close();
  }
})().catch(error => { console.error(error); process.exitCode = 1; });
