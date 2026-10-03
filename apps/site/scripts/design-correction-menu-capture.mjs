import { chromium } from 'playwright';
import { resolve } from 'node:path';
const output=resolve(process.cwd(),'../../test-results/screenshots/design-correction-2026-09-26');
const browser=await chromium.launch({channel:'chrome'});
for(const locale of ['en','de','ar','ru']){
 const page=await browser.newPage({viewport:{width:390,height:844}});
 await page.goto(`http://127.0.0.1:4322/${locale}/`,{waitUntil:'networkidle'});
 await page.locator('[data-menu-toggle]').click();
 await page.screenshot({path:resolve(output,`${locale}-390-menu-final.png`)});
 console.log(locale,await page.locator('[data-menu-panel] a').count(),await page.locator('[data-menu-toggle]').getAttribute('aria-expanded'));
 await page.close();
}
await browser.close();
