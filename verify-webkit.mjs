import {webkit,devices} from 'playwright';
import fs from 'node:fs/promises';
const profile=process.argv[2]||'mac',mobile=profile==='iphone';
const browser=await webkit.launch({headless:true});
const context=await browser.newContext(mobile?{...devices['iPhone 13']}:{...devices['Desktop Safari'],viewport:{width:1440,height:900},deviceScaleFactor:2});
const page=await context.newPage();page.setDefaultTimeout(60000);
const errors=[];page.on('pageerror',e=>{errors.push(String(e));console.log('PAGE ERROR',String(e))});page.on('console',m=>{if(/Temple render failed|Shader Error|WebGL context lost/i.test(m.text())){errors.push(m.text());console.log(m.text())}});
await fs.mkdir('webkit-verification',{recursive:true});
try{
 await page.goto('http://127.0.0.1:8765/',{waitUntil:'domcontentloaded'});
 await page.waitForFunction(()=>window.__templeLastFrame?.hero?.frames>0,{},{timeout:120000});
 const hero=await page.evaluate(()=>window.__templeLastFrame.hero);
 await page.screenshot({path:'webkit-verification/'+profile+'-hero.png'});
 if(await page.locator('#hero-pips a[data-scent]').count()!==5)throw Error('Missing product hero link');
 await page.locator('#hero-pips a[data-scent="black-afgano"]').click();
 await page.waitForURL(/scent=black-afgano/);
 await page.waitForFunction(()=>window.__templeLastFrame.hero.renderedKey==='rose',{},{timeout:90000});
 const overlap=await page.evaluate(()=>({enabled:document.documentElement.classList.contains('has-scroll-overlap'),count:document.querySelectorAll('.scroll-overlap-run').length}));
 if(!overlap.enabled||overlap.count<2)throw Error('Missing scroll overlap');
 await page.evaluate(()=>{const el=document.querySelector('#collection'),target=el.closest('.scroll-overlap-run')||el;window.scrollTo({top:target.getBoundingClientRect().top+scrollY,behavior:'instant'})});
 await page.waitForFunction(()=>window.__templeLastFrame?.collection?.frames>0,{},{timeout:120000});
 await page.locator('#product-tabs button').filter({hasText:'Layton'}).click();
 await page.locator('#bottle-detail').waitFor({state:'visible'});
 await page.waitForFunction(()=>document.querySelector('#detail-name').textContent==='Layton');
 await page.locator('#sizes button').filter({hasText:'50 ml'}).click();
 await page.locator('#add').click();
 if(await page.locator('#bag-count').innerText()!=='1')throw Error('Basket did not update');
 await page.screenshot({path:'webkit-verification/'+profile+'-collection.png'});
 const report=await page.evaluate(()=>({frames:window.__templeLastFrame,overflow:document.documentElement.scrollWidth>innerWidth+2,gl:window.__inspiredTemples.collection.renderer.getContext().getError()}));
 if(report.overflow)throw Error('Horizontal page overflow');
 if(report.gl!==0)throw Error('WebGL error '+report.gl);
 if(errors.length)throw Error(errors.join('\n'));
 console.log(JSON.stringify({profile,hero,overlap,report}));
}finally{await fs.writeFile('webkit-verification/'+profile+'-errors.json',JSON.stringify(errors,null,2));await browser.close()}

