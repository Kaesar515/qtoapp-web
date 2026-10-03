import { chromium } from 'playwright';
const browser=await chromium.launch({channel:'chrome'});
for(const slug of ['support','']){
 const page=await browser.newPage({viewport:{width:390,height:844}});
 await page.goto(`http://127.0.0.1:4322/ru/${slug}`,{waitUntil:'networkidle'});
 const result=await page.evaluate(()=>({width:document.documentElement.clientWidth,scroll:document.documentElement.scrollWidth,bad:[...document.querySelectorAll('body *')].map(e=>({name:e.tagName+'.'+(e.className?.baseVal??e.className),r:e.getBoundingClientRect(),text:e.textContent?.trim()})).filter(x=>x.r.width>0&&(x.r.left < -2 || x.r.right>document.documentElement.clientWidth+2)).slice(0,30).map(x=>({name:x.name,left:x.r.left,right:x.r.right,width:x.r.width,text:x.text}))}));
 console.log(slug,result);await page.close();
}
await browser.close();
