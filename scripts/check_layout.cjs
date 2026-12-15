// Optional browser regression test. Serve the build directly from disk, with no analytics.
const fs = require('node:fs');
const path = require('node:path');
const { chromium } = require('playwright-core');

const root = path.resolve(__dirname, '../_site');
const home = fs.readFileSync(path.join(root, 'index.html'), 'utf8');
const origin = new URL(home.match(/<link rel="canonical" href="([^"]+)"/)[1]).origin;
const cases = [[320, 'zh-Hans'], [390, 'ar'], [768, 'fr'], [1280, 'en'], [1440, 'zh-Hant']];

async function check(browser) {
  const pages = fs.readdirSync(root, { recursive: true }).filter(file =>
    file.endsWith('.html') && fs.readFileSync(path.join(root, file), 'utf8').includes('id="site-language"')
  );
  if (!pages.length) throw new Error('No site pages found');
  const page = await browser.newPage({ reducedMotion: 'reduce' });
  const errors = new Set();
  page.on('pageerror', error => errors.add(page.url() + ' ' + error.message));
  await page.route('**/*', route => {
    const url = new URL(route.request().url());
    if (url.origin !== origin) return route.abort();
    let file = path.resolve(root, '.' + decodeURIComponent(url.pathname));
    if (file !== root && !file.startsWith(root + path.sep)) return route.abort();
    if (url.pathname.endsWith('/')) file = path.join(file, 'index.html');
    if (!fs.existsSync(file) && fs.existsSync(file + '.html')) file += '.html';
    if (!fs.existsSync(file)) {
      errors.add('Missing ' + url.pathname);
      return route.abort();
    }
    return route.fulfill({ path: file });
  });

  for (const file of pages) {
    const url = new URL(file.split(path.sep).join('/').replace(/index\.html$/, ''), origin);
    await page.goto(url.href, { waitUntil: 'domcontentloaded' });
    for (const [width, lang] of cases) {
      await page.setViewportSize({ width, height: 800 });
      const result = await page.evaluate(language => {
        const select = document.querySelector('#site-language');
        select.value = language;
        select.dispatchEvent(new Event('change'));
        const html = document.documentElement;
        return { width: html.scrollWidth, lang: html.lang, dir: html.dir, headings: document.querySelectorAll('h1').length };
      }, lang);
      if (result.width > width + 1 || result.lang !== lang ||
          result.dir !== (lang === 'ar' ? 'rtl' : 'ltr') || result.headings !== 1) {
        errors.add(file + ' ' + width + ' ' + lang + ' ' + JSON.stringify(result));
      }
    }
  }
  console.log(pages.length + ' pages, ' + pages.length * cases.length + ' layout checks');
  if (errors.size) throw new Error([...errors].join('\n'));
}

(async () => {
  const browser = await chromium.launch({ channel: 'chrome' });
  try {
    await check(browser);
  } finally {
    await browser.close();
  }
})().catch(error => {
  console.error(error);
  process.exitCode = 1;
});
