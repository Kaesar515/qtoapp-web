import { chromium } from 'playwright';
import { mkdir, writeFile } from 'node:fs/promises';
import { resolve } from 'node:path';
const output = resolve(process.cwd(), '../../test-results/screenshots/design-correction-2026-09-26');
await mkdir(output, { recursive: true });
const browser = await chromium.launch({ channel: 'chrome' });
const records = [];
for (const locale of ['de','en','ar','ru']) {
  for (const slug of ['support','beta-feedback','privacy','impressum','ai-reporting','accessibility']) {
    for (const width of [390,768,1440]) {
      const page = await browser.newPage({ viewport: { width, height: 900 }, reducedMotion: 'reduce' });
      const errors=[]; page.on('pageerror', e=>errors.push(e.message));
      await page.goto(`http://127.0.0.1:4322/${locale}/${slug}/`, {waitUntil:'networkidle'});
      await page.addStyleTag({content:'astro-dev-toolbar{display:none!important}'});
      const metrics=await page.evaluate(()=>({height:document.body.scrollHeight, overflow:document.documentElement.scrollWidth>document.documentElement.clientWidth+2, index:document.querySelectorAll('.info-index').length, buttonHeight:[...document.querySelectorAll('main .button')].map(el=>Math.round(el.getBoundingClientRect().height))}));
      records.push({locale,slug,width,errors,...metrics});
      if ((locale==='de' && ['support','beta-feedback','privacy','impressum'].includes(slug)) || (locale==='en' && ['ai-reporting','accessibility'].includes(slug)) || (locale==='ar' && slug==='support') || (locale==='ru' && slug==='beta-feedback')) {
        if (width!==768) await page.screenshot({path:resolve(output,`${locale}-${slug}-${width}.png`),fullPage:true});
      }
      await page.close();
    }
  }
}
await writeFile(resolve(output,'information-measurements.json'),JSON.stringify(records,null,2));
await browser.close();
console.log(`Captured ${records.length} information routes`);
