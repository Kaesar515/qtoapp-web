import { chromium } from 'playwright';
const b=await chromium.launch({channel:'chrome'});const p=await b.newPage();await p.goto('http://127.0.0.1:4323/en/',{waitUntil:'networkidle'});console.log(await p.evaluate(()=>performance.getEntriesByType('resource').map(x=>({name:x.name,transfer:x.transferSize,decoded:x.decodedBodySize})).sort((a,b)=>b.transfer-a.transfer).slice(0,20)));await b.close();
