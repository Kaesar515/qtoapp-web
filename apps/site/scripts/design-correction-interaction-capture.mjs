import { chromium } from 'playwright';
import { resolve } from 'node:path';
const output=resolve(process.cwd(),'../../test-results/screenshots/design-correction-2026-09-26');
const browser=await chromium.launch({channel:'chrome'});
for(const width of [390,1440]){
 const page=await browser.newPage({viewport:{width,height:900},reducedMotion:'reduce'});await page.goto('http://127.0.0.1:4322/de/',{waitUntil:'networkidle'});
 const flow=page.locator('#workflow');
 for(const step of [1,2,3]){await page.locator(`[data-demo-step="${step}"]`).click();await flow.screenshot({path:resolve(output,`de-${width}-workflow-${step}.png`)});}
 await page.locator('[data-demo-selection]').first().check();await flow.screenshot({path:resolve(output,`de-${width}-workflow-selected.png`)});
 await page.locator('[data-demo-confirm]').click();await flow.screenshot({path:resolve(output,`de-${width}-workflow-confirmed.png`)});
 await page.locator('.faq-list summary').first().click();await page.locator('#faq').screenshot({path:resolve(output,`de-${width}-faq-open.png`)});
 await page.close();
}
const noScript=await browser.newContext({javaScriptEnabled:false,viewport:{width:390,height:900},reducedMotion:'reduce'});const page=await noScript.newPage();await page.goto('http://127.0.0.1:4322/de/',{waitUntil:'networkidle'});await page.locator('#workflow').screenshot({path:resolve(output,'de-390-workflow-no-script.png')});await noScript.close();await browser.close();console.log('Workflow, FAQ, and no-script captures complete');
