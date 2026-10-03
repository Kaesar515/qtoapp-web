import { chromium } from 'playwright';
import { mkdir, writeFile } from 'node:fs/promises';
import { resolve } from 'node:path';
const output=resolve(process.cwd(),'../../test-results/screenshots/design-correction-2026-09-26');await mkdir(output,{recursive:true});
const browser=await chromium.launch({channel:'chrome'});const states=[];
for(const width of [390,1440]){
 const page=await browser.newPage({viewport:{width,height:900}});
 await page.goto('http://127.0.0.1:4322/de/',{waitUntil:'networkidle'});
 const flow=page.locator('[data-branch-flow]');await flow.scrollIntoViewIfNeeded();
 await page.waitForTimeout(80);await flow.screenshot({path:resolve(output,`de-${width}-branch-start.png`)});
 await page.waitForTimeout(430);await flow.screenshot({path:resolve(output,`de-${width}-branch-middle.png`)});
 await page.waitForTimeout(1100);await flow.screenshot({path:resolve(output,`de-${width}-branch-finish.png`)});
 const label=await flow.locator('[data-branch-play]').textContent();
 await flow.locator('[data-branch-play]').click();await page.waitForTimeout(430);await flow.screenshot({path:resolve(output,`de-${width}-branch-replay.png`)});
 states.push({width,mode:'normal',label,playing:await flow.evaluate(e=>e.classList.contains('is-playing'))});await page.close();
 const reduced=await browser.newPage({viewport:{width,height:900},reducedMotion:'reduce'});await reduced.goto('http://127.0.0.1:4322/de/',{waitUntil:'networkidle'});const reducedFlow=reduced.locator('[data-branch-flow]');await reducedFlow.scrollIntoViewIfNeeded();await reducedFlow.screenshot({path:resolve(output,`de-${width}-branch-reduced.png`)});states.push({width,mode:'reduced',controlHidden:await reducedFlow.locator('[data-branch-play]').isHidden(),destinations:await reducedFlow.locator('[data-branch-card]').count()});await reduced.close();
}
await browser.close();await writeFile(resolve(output,'motion-states.json'),JSON.stringify(states,null,2));console.log(states);
