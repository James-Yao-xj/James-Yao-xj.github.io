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
  const serveLocal = route => {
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
  };
  await page.route('**/*', serveLocal);

  const staticPage = await browser.newPage({ javaScriptEnabled: false, viewport: { width: 320, height: 568 } });
  await staticPage.route('**/*', serveLocal);
  for (const file of pages) {
    await staticPage.goto(origin + '/' + file);
    const usable = await staticPage.evaluate(() =>
      document.documentElement.scrollWidth <= innerWidth &&
      document.querySelectorAll('h1').length === 1 &&
      !document.querySelector('.site-controls').getClientRects().length &&
      !document.querySelector('[data-print-button]')?.getClientRects().length &&
      document.querySelectorAll('.primary-links a').length > 0 &&
      [...document.querySelectorAll('.primary-links a')].every(a => a.getClientRects().length));
    if (!usable) errors.add(file + ' static layout or controls');
    await staticPage.keyboard.press('Tab');
    await staticPage.keyboard.press('Enter');
    const skipped = await staticPage.evaluate(() =>
      document.activeElement === document.querySelector(document.querySelector('.skip-link').hash) &&
      document.activeElement.contains(document.querySelector('h1')) && !document.activeElement.querySelector('.sidebar'));
    if (!skipped) errors.add(file + ' skip link');
  }
  await staticPage.close();

  await page.setViewportSize({ width: 390, height: 620 });
  await page.goto(origin + '/research/');
  await page.locator('.menu-toggle').focus();
  await page.keyboard.press('Enter');
  if (!await page.locator('.primary-links li:first-child a:focus').count()) errors.add('Menu initial focus');
  await page.locator('.primary-links a').last().focus();
  await page.keyboard.press('Tab');
  if (!await page.locator('.site-brand:focus').count()) errors.add('Menu forward Tab');
  await page.keyboard.press('Shift+Tab');
  if (!await page.locator('.primary-links li:last-child a:focus').count()) errors.add('Menu reverse Tab');
  await page.keyboard.press('Escape');
  if (!await page.locator('.menu-toggle[aria-expanded="false"]:focus').count()) errors.add('Menu focus return');

  // The full academic navigation must fit at the desktop breakpoint.
  await page.goto(origin + '/');
  for (const width of [1024, 1279, 1280, 1440]) {
    await page.setViewportSize({ width, height: 800 });
    for (const [, lang] of cases) {
      await page.selectOption('#site-language', lang);
      const fits = await page.locator('.primary-links a').evaluateAll(links => {
        const boxes = links.map(link => link.getBoundingClientRect());
        return boxes.every(box => box.width > 0 && box.left >= 0 && box.right <= innerWidth &&
          Math.abs(box.top - boxes[0].top) < 1);
      });
      if (!fits) errors.add(lang + ' navigation does not fit at ' + width);
    }
  }

  // Check both sides of the portrait breakpoint and short laptop screens.
  await page.locator('.home-intro img').evaluate(image => image.decode());
  for (const [width, height] of [[1280, 720], [900, 600], [681, 800], [680, 800], [390, 844], [320, 568]]) {
    await page.setViewportSize({ width, height });
    for (const [, lang] of cases) {
      await page.selectOption('#site-language', lang);
      const issue = await page.evaluate(() => {
        const box = selector => document.querySelector(selector).getBoundingClientRect();
        const portrait = box('.home-intro img');
        const text = box('.home-identity');
        if (portrait.width < 220 || portrait.height < portrait.width) return 'portrait size';
        if (innerWidth <= 680) {
          if (portrait.top < text.bottom || Math.abs(portrait.width - text.width) > 1) return 'stacked layout';
        } else {
          const rtl = document.documentElement.dir === 'rtl';
          if (rtl ? portrait.right > text.left : portrait.left < text.right) return 'column order';
          if (portrait.bottom > innerHeight) return 'portrait below fold';
        }
      });
      if (issue) errors.add('Home ' + width + ' ' + lang + ' ' + issue);
    }
  }

  // The last link should remain reachable in a short landscape viewport.
  await page.setViewportSize({ width: 568, height: 320 });
  await page.click('.menu-toggle');
  const links = page.locator('.primary-links a');
  if (!await links.first().evaluate(link => link === document.activeElement)) {
    errors.add('Menu did not focus the first link');
  }
  const count = await links.count();
  for (let i = 1; i < count; i++) await page.keyboard.press('Tab');
  if (!await links.last().evaluate(link => link === document.activeElement &&
    link.getBoundingClientRect().bottom <= window.innerHeight)) errors.add('Last menu link unreachable');
  await page.keyboard.press('Escape');
  if (!await page.locator('.menu-toggle').evaluate(toggle =>
    toggle === document.activeElement && toggle.getAttribute('aria-expanded') === 'false'
  )) errors.add('Menu did not restore focus');

  for (const file of pages) {
    const url = new URL(file.split(path.sep).join('/').replace(/index\.html$/, ''), origin);
    await page.goto(url.href, { waitUntil: 'domcontentloaded' });
    const assetsOK = await page.evaluate(async () => {
      const portraits = [...document.querySelectorAll('.profile-avatar img, .home-intro img')];
      await Promise.all(portraits.map(img => img.decode()));
      return portraits.every(img => img.currentSrc.endsWith('.webp')) &&
        [...document.querySelectorAll('.page__share a')].every(link =>
          link.innerText.trim() && link.offsetWidth >= 44 && link.offsetHeight >= 44);
    });
    if (!assetsOK) errors.add(file + ' portrait or share links');
    const titles = await page.evaluate(() => ['zh-Hans', 'en', 'zh-Hant', 'fr', 'ar', 'zh-Hans'].map(lang => {
      const select = document.querySelector('#site-language');
      select.value = lang;
      select.dispatchEvent(new Event('change'));
      if (lang === 'ar') {
        for (const label of document.querySelectorAll('.text-action span:not([aria-hidden])')) {
          if (getComputedStyle(label).transform !== 'none') throw Error('Mirrored text on ' + location.pathname);
        }
        for (const field of document.querySelectorAll('time[dir], .resume-contact, .resume-columns bdi')) {
          if (getComputedStyle(field).direction !== 'ltr') throw Error('Reversed data on ' + location.pathname);
        }
      }
      return document.title;
    }));
    const brand = await page.locator('.site-brand').textContent();
    if (titles[0] !== titles.at(-1) || titles[0] === titles[1] || titles.some(title => !title.includes(brand))) {
      errors.add(file + ' inconsistent localized title');
    }
    const current = await page.locator('.site-navigation [aria-current]').evaluateAll(links =>
      links.map(link => [link.pathname, link.getAttribute('aria-current')])
    );
    const detail = url.pathname.startsWith('/publication/');
    const expected = detail ? [['/publications/', 'location']] :
      url.pathname === '/404.html' ? [] : [[url.pathname, 'page']];
    if (JSON.stringify(current) !== JSON.stringify(expected)) errors.add(file + ' incorrect current section');
    if (detail) {
      const back = await page.locator('.page__content a[href*="/publications/#paper-"]').getAttribute('href');
      await page.goto(new URL(back, origin).href);
      const destination = await page.locator('.publication-entry:target h2 a').getAttribute('href');
      if (destination !== url.pathname.replace(/\.html$/, '')) errors.add(file + ' wrong paper anchor');
      await page.goto(url.href);
    }
    for (const [width, lang] of cases) {
      await page.setViewportSize({ width, height: 800 });
      const result = await page.evaluate(language => {
        const select = document.querySelector('#site-language');
        select.value = language;
        select.dispatchEvent(new Event('change'));
        const html = document.documentElement;
        const sidebar = document.querySelector('#main > .sidebar');
        const content = document.querySelector('#content');
        if (sidebar && content && innerWidth <= 924) {
          const gap = content.getBoundingClientRect().top - sidebar.getBoundingClientRect().bottom;
          if (gap > 33 || gap < 0) throw Error('Unexpected profile spacing on ' + location.pathname);
        }
        return { width: html.scrollWidth, lang: html.lang, dir: html.dir, headings: document.querySelectorAll('h1').length };
      }, lang);
      if (result.width > width + 1 || result.lang !== lang ||
          result.dir !== (lang === 'ar' ? 'rtl' : 'ltr') || result.headings !== 1) {
        errors.add(file + ' ' + width + ' ' + lang + ' ' + JSON.stringify(result));
      }
    }
  }
  // Direct links from the academic pages and PDFs must clear the two-row header.
  await page.setViewportSize({ width: 1024, height: 650 });
  for (const anchor of ['en-education', 'en-internships', 'en-projects', 'en-awards', 'en-skills']) {
    await page.goto(origin + '/cv/?lang=fr#' + anchor);
    const visible = await page.evaluate(() => {
      const target = document.querySelector(':target').getBoundingClientRect();
      return target.top >= document.querySelector('.masthead').getBoundingClientRect().bottom &&
        target.bottom <= innerHeight;
    });
    if (!visible) errors.add('CV anchor obscured: ' + anchor);
  }

  // Opening a shared link, changing language, navigating and going back must
  // not restore the language hint from the first URL.
  for (const blocked of [false, true]) {
    const visitor = await browser.newPage({ viewport: { width: 1440, height: 820 } });
    await visitor.route('**/*', serveLocal);
    if (blocked) await visitor.addInitScript(() => {
      Object.defineProperty(window, 'localStorage', { get() { throw new Error('Storage blocked'); } });
    });
    await visitor.goto(origin + '/research/?lang=fr#navigation');
    await visitor.selectOption('#site-language', 'ar');
    await visitor.click('.primary-links a[href*="/internships/"]');
    for (const action of ['reload', 'goBack', 'goForward']) {
      await visitor[action]();
      if (!await visitor.evaluate(() => document.documentElement.lang === 'ar' &&
          document.documentElement.dir === 'rtl' && document.querySelector('#site-language').value === 'ar')) {
        errors.add('Language lost on ' + action + ' (storage blocked: ' + blocked + ')');
      }
    }
    await visitor.close();
  }

  // Check automatic preferences, overrides, other tabs and the print palette.
  const tabs = await browser.newContext({ colorScheme: 'dark', reducedMotion: 'reduce' });
  await tabs.route('**/*', serveLocal);
  const first = await tabs.newPage();
  const second = await tabs.newPage();
  async function expectTheme(tab, dark) {
    await tab.waitForFunction(expected => {
      const root = document.documentElement;
      const color = document.querySelector('meta[name="theme-color"]').content;
      const style = getComputedStyle(root);
      return (root.dataset.theme === 'dark') === expected &&
        (style.colorScheme === 'dark') === expected &&
        style.getPropertyValue('--global-bg-color').trim() === color;
    }, dark, { timeout: 3000 });
  }
  await first.goto(origin);
  await expectTheme(first, true);
  await first.emulateMedia({ colorScheme: 'light' });
  await expectTheme(first, false);
  await first.click('#theme-toggle');
  await first.reload();
  await expectTheme(first, true);
  await second.goto(origin + '/cv/');
  await second.click('#theme-toggle');
  await expectTheme(first, false);
  await first.goto(origin + '/education/');
  await first.emulateMedia({ colorScheme: 'dark' });
  await expectTheme(first, false);
  await second.evaluate(() => localStorage.removeItem('theme'));
  await expectTheme(first, true);
  for (const file of pages) {
    await first.goto(new URL(file.split(path.sep).join('/'), origin).href);
    await expectTheme(first, true);
    await first.emulateMedia({ media: 'print' });
    const printable = await first.evaluate(() => {
      const style = getComputedStyle(document.querySelector('h1'));
      return getComputedStyle(document.body).backgroundColor === 'rgb(255, 255, 255)' &&
        style.color.match(/\d+/g).slice(0, 3).every(channel => Number(channel) < 128);
    });
    if (!printable) errors.add(file + ' dark theme leaked into print');
    await first.emulateMedia({ media: 'screen' });
  }
  await tabs.close();

  const mobile = await browser.newPage({ hasTouch: true, isMobile: true, reducedMotion: 'reduce' });
  await mobile.route('**/*', serveLocal);
  mobile.on('pageerror', error => errors.add(mobile.url() + ' ' + error.message));
  // A locator tap can auto-scroll the sticky header. Tap its on-screen coordinates.
  async function toggleMenu() {
    const box = await mobile.locator('.menu-toggle').boundingBox();
    await mobile.touchscreen.tap(box.x + box.width / 2, box.y + box.height / 2);
  }
  const screens = [[320, 568], [375, 667], [390, 844], [568, 320], [740, 360]];
  for (const [width, height] of screens) {
    await mobile.setViewportSize({ width, height });
    for (const [, lang] of cases) {
      await mobile.goto(origin + '/project/?lang=' + lang);
      const readingPosition = await mobile.evaluate(() => {
        window.scrollTo({ top: 360, behavior: 'instant' });
        return window.scrollY;
      });
      await toggleMenu();
      const usable = await mobile.evaluate(() => {
        const links = [...document.querySelectorAll('.primary-links a')];
        const header = document.querySelector('.masthead').getBoundingClientRect();
        return document.querySelector('#main').inert && links.length > 0 &&
          [...document.querySelectorAll('.site-controls > *'), ...links].every(el => {
            const r = el.getBoundingClientRect();
            return r.width >= 44 && r.height >= 44 && r.left >= 0 && r.right <= innerWidth &&
              r.bottom <= innerHeight && (!links.includes(el) || r.top >= header.bottom - 1);
          });
      });
      if (!usable) errors.add('Touch targets ' + width + ' ' + lang);
      await toggleMenu();
      if (!await mobile.evaluate(y => scrollY === y && !document.querySelector('#main').inert, readingPosition)) {
        errors.add('Menu did not restore reading position ' + width + ' ' + lang);
      }
    }
  }
  await mobile.close();
  if (process.argv.includes('--axe')) {
    const axePath = require.resolve('axe-core/axe.min.js');
    const audit = await browser.newPage({ reducedMotion: 'reduce' });
    await audit.route('**/*', serveLocal);
    for (const [width, lang] of [[1280, 'zh-Hans'], [390, 'ar']]) {
      await audit.setViewportSize({ width, height: 800 });
      for (const file of pages) {
        await audit.goto(new URL('/' + file + '?lang=' + lang, origin).href);
        await audit.addScriptTag({ path: axePath });
        for (const theme of ['light', 'dark']) {
          await audit.emulateMedia({ colorScheme: theme });
          await audit.waitForFunction(dark =>
            (document.documentElement.dataset.theme === 'dark') === dark, theme === 'dark');
          const issues = await audit.evaluate(async () => {
            const result = await window.axe.run();
            return result.violations.map(v => v.id + ' ' + v.nodes.map(n => n.target.join(' ')).join(', '));
          });
          for (const issue of issues) errors.add([file, lang, theme, issue].join(' '));
        }
      }
    }
    await audit.close();
    console.log(pages.length * 4 + ' axe-core scans');
  }
  console.log(screens.length * cases.length + ' touch navigation checks');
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
