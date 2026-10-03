import { chromium } from 'playwright';
import { mkdir, writeFile } from 'node:fs/promises';
import { resolve } from 'node:path';

const output = resolve(process.cwd(), '../../test-results/screenshots/design-correction-2026-09-26');
await mkdir(output, { recursive: true });
const browser = await chromium.launch({ channel: 'chrome' });
const results = [];
for (const locale of ['de', 'en', 'ar', 'ru']) {
  for (const width of [320, 390, 600, 768, 900, 1024, 1280, 1440, 1920]) {
    const page = await browser.newPage({ viewport: { width, height: 900 }, reducedMotion: 'reduce' });
    const errors = [];
    page.on('pageerror', error => errors.push(error.message));
    await page.goto(`http://127.0.0.1:4322/${locale}/`, { waitUntil: 'networkidle' });
    await page.addStyleTag({ content: 'astro-dev-toolbar{display:none!important}' });
    const metrics = await page.evaluate(() => {
      const rect = (selector) => { const element = document.querySelector(selector); if (!element) return null; const r = element.getBoundingClientRect(); return { x: r.x, y: r.y, width: r.width, height: r.height }; };
      const width = document.documentElement.clientWidth;
      const overflow = [...document.querySelectorAll('body *')].filter(element => { const r = element.getBoundingClientRect(); return r.width > 0 && (r.left < -2 || r.right > width + 2); }).slice(0, 15).map(element => `${element.tagName}.${element.className?.baseVal ?? element.className}`);
      const branch = document.querySelector('.branch-connectors');
      const paths = [...document.querySelectorAll('.branch-connectors path')].map(path => { const point = path.getPointAtLength(path.getTotalLength()); const matrix = path.getScreenCTM(); const screen = point.matrixTransform(matrix); return { x: screen.x, y: screen.y }; });
      const dots = [...document.querySelectorAll('.branch-card')].map(card => { const r = card.getBoundingClientRect(); return { x: r.x + r.width/2, y: r.y }; });
      const shell = rect('.local-device-shell'); const review = rect('.local-review');
      const localContained = !!shell && !!review && review.x >= shell.x - 1 && review.x + review.width <= shell.x + shell.width + 1;
      return { bodyHeight: document.body.scrollHeight, overflow, sections: Object.fromEntries(['.hero','.product-preview','#workflow','#features','.faq','#download','.site-footer'].map(s => [s, rect(s)?.height])), localShell: shell, localReview: review, localContained, paths, dots, heroFont: getComputedStyle(document.querySelector('.hero .description')).fontSize, branchDisplay: branch ? getComputedStyle(branch).display : null };
    });
    results.push({ locale, width, errors, ...metrics });
    if (['de','ar'].includes(locale) && [390,768,1024,1280,1440].includes(width)) await page.screenshot({ path: resolve(output, `${locale}-${width}-full.png`), fullPage: true });
    if (locale === 'de' && width === 390) {
      const menu = page.locator('[data-menu-toggle]');
      await menu.click();
      await page.screenshot({ path: resolve(output, 'de-390-menu.png') });
    }
    await page.close();
  }
}
await writeFile(resolve(output, 'measurements.json'), JSON.stringify(results, null, 2));
await browser.close();
console.log(`Captured ${results.length} home routes in ${output}`);
