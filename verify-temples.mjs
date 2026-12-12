import {chromium} from 'playwright';
import fs from 'node:fs/promises';
const dir='temple-verification',name=process.argv[2]||'hero-desktop',mobile=name.includes('mobile'),desktopTouch=name==='product-desktop-touch',scene=/^(collection|leftwall|rightwall|ellipse|finleft|finright)/.test(name)?'collection':'hero',product=name.startsWith('product')||['collection-mobile','collection-desktop'].includes(name),view=['metal','marble','floor','veil','window','ceiling','leftwall','rightwall','ellipse','finleft','finright'].find(v=>name.startsWith(v)),diag=name.startsWith('diag-')?name.slice(5).replace(/-mobile$/,''):'',phase=name.startsWith('phase')?'&phase='+ (name.includes('30')?30:15):'';await fs.mkdir(dir,{recursive:true});
const browser=await chromium.launch({headless:true,args:['--no-sandbox','--enable-unsafe-swiftshader','--use-angle=swiftshader']});
const page=await browser.newPage({viewport:mobile?(name.includes('430')?{width:430,height:932}:{width:390,height:844}):(name.includes('1920')?{width:1920,height:1080}:{width:1672,height:941}),deviceScaleFactor:mobile?2:1,hasTouch:mobile||desktopTouch,isMobile:mobile});
page.setDefaultTimeout(45000);
const errors=[];page.on('pageerror',e=>{errors.push(String(e));console.log('PAGE ERROR',String(e))});page.on('console',m=>{if(m.type()==='error'||m.type()==='warning'){const s=m.text();console.log(m.type(),s.slice(0,1800));if(/shader error|webglcontextlost|temple render failed|temple verification capture failed/i.test(s))errors.push(s.slice(0,4000));}});
let report={name,errors};try{console.log('Opening',name);await page.goto('http://127.0.0.1:8765/?verify=1&architecture='+(product?'0':'1')+'&scene='+scene+(view?'&view='+view:'')+(diag?'&diag='+diag:'')+phase,{waitUntil:'domcontentloaded',timeout:45000});console.log('Page loaded');
if(product && scene==='collection'){
  await page.locator('#collection-stage').evaluate(el=>window.scrollTo({top:el.getBoundingClientRect().top+scrollY,behavior:'instant'}));
}
await page.waitForFunction(s=>!!window.__templeLastFrame?.[s]&&!!window.__templeCapturedFrame?.[s],scene,{timeout:85000});console.log('First real frame rendered');report.frame=await page.evaluate(s=>window.__templeLastFrame[s],scene);report.clearance=await page.evaluate(()=>window.__templeClearance||null);report.motion=await page.evaluate(()=>window.__templeRingMotion||null);if(scene==='hero'&&(!report.motion||report.motion.angles.length!==3||report.motion.maxAngle<=0))errors.push('Ring animation configuration missing');report.clearanceVerified=report.clearance?.clear??null;report.gl=await page.evaluate(s=>{const r=window.__inspiredTemples[s]?.renderer;return r?.getContext().getError()??-1;},scene);const data=await page.evaluate(s=>window.__templeCapturedFrame[s],scene);if(!data.startsWith('data:image/png;base64,'))throw Error('Invalid captured frame');await fs.writeFile(dir+'/'+name+'-canvas.png',Buffer.from(data.split(',')[1],'base64'));report.capture='actual WebGL canvas from completed frame';report.materials=await page.evaluate(s=>Object.fromEntries(Object.entries(window.__inspiredTemples[s].materials).filter(([k,m])=>m.isMeshPhysicalMaterial).map(([k,m])=>[k,{map:m.map?.image?.width||null,normal:m.normalMap?.image?.width||null,roughness:m.roughness,metalness:m.metalness,emission:m.emissiveIntensity}])),scene);if(!report.frame.hdr)errors.push('HDR pipeline unavailable in verification browser');if(desktopTouch&&!report.frame.compactGPU)errors.push('Desktop-mode touch device did not receive mobile GPU budget');await page.evaluate(async s=>{const r=window.__inspiredTemples[s].renderer,canvas=r.domElement,img=new Image();img.src=window.__templeCapturedFrame[s];await img.decode();img.style.cssText='display:block;width:100%;height:100%;object-fit:fill';canvas.replaceWith(img);},scene);await page.screenshot({path:dir+'/'+name+'.png',timeout:60000,animations:'disabled'});if(product&&scene==='collection'){
 const panel=page.locator('#bottle-detail');
 await page.evaluate(()=>{
   const {renderer}=window.__inspiredTemples.collection;
   document.querySelector('#collection-canvas img').replaceWith(renderer.domElement);
 });
 const initialFrame=await page.evaluate(()=>window.__templeLastFrame.collection.frames);
 if(await panel.isVisible())throw Error('Product details were open on entry');
 await page.getByRole('button',{name:'Select Layton',exact:true}).click();
 await panel.waitFor({state:'visible'});
 if((await panel.locator('h3').innerText())!=='Layton')throw Error('Wrong fragrance details');
 await page.waitForFunction(count=>window.__templeLastFrame.collection.frames>count,initialFrame);
 if(mobile){
   // The new overlay is a transparent, pointer-events:none positioning surface.
   // Test actual controls and their hit areas instead of the full-viewport wrapper.
   const hud=await page.evaluate(()=>{
     const overlay=document.querySelector('#bottle-detail'),bottle=document.querySelector('#hotspots button[data-key="terre"]');
     const b=bottle.getBoundingClientRect(),at=(x,y)=>document.elementFromPoint(x,y),blocked=[];
     for(const fx of [.25,.5,.75])for(const fy of [.2,.45,.65]){
       const hit=at(b.left+b.width*fx,b.top+b.height*fy);
       if(hit?.closest('#bottle-detail'))blocked.push(hit.id||hit.className);
     }
     const controls=[...overlay.querySelectorAll('.floating-actions button,.purchase button,.detail-close')].map(e=>{const r=e.getBoundingClientRect();return {label:e.getAttribute('aria-label')||e.textContent.trim(),left:r.left,right:r.right,width:r.width,height:r.height}});
     return {blocked,controls,background:getComputedStyle(overlay).backgroundColor,pointerEvents:getComputedStyle(overlay).pointerEvents};
   });
   if(hud.pointerEvents!=='none'||hud.background!=='rgba(0, 0, 0, 0)'||hud.blocked.length)throw Error('Floating controls obstruct the selected bottle: '+JSON.stringify(hud));
   if(hud.controls.some(c=>c.left<0||c.right>390+1||c.width<30||c.height<30))throw Error('Floating controls outside mobile viewport: '+JSON.stringify(hud.controls));
   report.floatingControls=hud;
 }
 await page.evaluate(async()=>{
   const r=window.__inspiredTemples.collection.renderer,img=new Image();
   img.src=window.__templeCapturedFrame.collection;await img.decode();
   img.style.cssText='display:block;width:100%;height:100%;object-fit:fill';r.domElement.replaceWith(img);
 });
 await page.screenshot({path:dir+'/'+name+'-selected.png',animations:'disabled'});
 await panel.getByRole('button',{name:'Info',exact:true}).click();
 await panel.locator('#floating-profile').waitFor({state:'visible'});
 await panel.getByRole('button',{name:'Info',exact:true}).click();
 await panel.locator('#floating-profile').waitFor({state:'hidden'});
 await panel.getByRole('button',{name:'50 ml'}).click();
 await panel.locator('#add').click();
 if((await page.locator('#bag-count').innerText())!=='1')throw Error('Bag did not update');
 await panel.getByRole('button',{name:'Close fragrance details'}).click();
 await panel.waitFor({state:'hidden'});
 await page.locator('#product-tabs button').first().click();
 await page.keyboard.press('Escape');
 await panel.waitFor({state:'hidden'});
 if(await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth+1))throw Error('Horizontal page overflow');
 report.interaction='Bottle selection, sizing, add to bag, close button and Escape passed';
}
if(product&&scene==='hero'&&!desktopTouch){
 // Restore the live canvas after the deterministic capture and advance the
 // regular animation loop through repeated renders of the same bottle.
 await page.evaluate(()=>{
   const {renderer}=window.__inspiredTemples.hero;
   document.querySelector('#hero-canvas img').replaceWith(renderer.domElement);
 });
 report.curtainMeshes=await page.evaluate(()=>{let count=0;window.__inspiredTemples.hero.scene.traverse(o=>{if(o.isMesh&&/draped silk|curtain/i.test(o.name))count++;});return count;});
 if(report.curtainMeshes!==0)throw Error('Curtain meshes still present');
 // Verify the live refractive shader, its material parameters and the
 // resulting WebGL frame instead of relying on a built-in material flag.
 report.stableOptics=await page.evaluate(()=>{
   const {scene,renderer}=window.__inspiredTemples.hero;
   let liquids=0,transmitting=0;
   scene.traverse(o=>{
     if(!o.isMesh||!o.userData.liquid)return;
     liquids++;
     const m=o.material,u=m.uniforms;
     if(!m.isShaderMaterial||!m.transparent||!m.depthWrite||!u?.fluidMin||!u.fluidMax)return;
     const span=u.fluidMax.value.clone().sub(u.fluidMin.value);
     const valid=span.toArray().every(v=>Number.isFinite(v)&&v>0)
       &&u.fillHeight.value>0&&u.fillHeight.value<1&&u.frost.value>0
       &&u.fluidTint.value.toArray().every(Number.isFinite)
       &&u.bottleEye.value.length()>0&&u.illumination.value>0;
     if(valid&&m.fragmentShader.includes('refract(')&&m.fragmentShader.includes('sampleFragrance('))transmitting++;
   });
   return {liquids,transmitting,gl:renderer.getContext().getError()};
 });
 if(!report.stableOptics.liquids||report.stableOptics.transmitting!==report.stableOptics.liquids||report.stableOptics.gl!==0)throw Error('Frosted glass refraction failed '+JSON.stringify(report.stableOptics));
 for(let i=0;i<3;i++){
   const frame=await page.evaluate(()=>window.__templeLastFrame.hero.frames);
   await page.locator('#hero-pips a[data-scent]').first().click();
   await page.waitForFunction(f=>window.__templeLastFrame.hero.frames>f,frame);
 }
 const oldFrame=await page.evaluate(()=>window.__templeLastFrame.hero.frames);
 if(await page.locator('#hero-pips a[data-scent]').count()!==5)throw Error('Missing product hero link');
 await page.locator('#hero-pips a[data-scent="black-afgano"]').click();
 await page.waitForURL(/scent=black-afgano/);
 await page.waitForFunction(f=>{const s=window.__inspiredTemples.hero.scene;let visible=false;s.traverse(o=>{if(!o.isMesh||!o.userData.liquid)return;let p=o;while(p&&p.visible)p=p.parent;if(!p)visible=true;});return visible&&window.__templeLastFrame.hero.renderedKey==='rose'&&window.__templeLastFrame.hero.frames>f;},oldFrame);
 const finalImage=await page.evaluate(()=>window.__templeCapturedFrame.hero);
 if(!finalImage || finalImage===data)throw Error('Changing products did not update the rendered bottle');
 await fs.writeFile(dir+'/'+name+'-fragrance-change.png',Buffer.from(finalImage.split(',')[1],'base64'));
}
if(name==='product-mobile'&&process.env.GITHUB_ACTIONS){
 const base='https://denisgigant-design.github.io/Inspiring-parfumes-demo/';
 const files=['index.html','white-gallery.js','portraits.css','atelier-models.js','house-light.js','temple-photographic.js','temple-config.js','sculpted-gallery.js','temple-architecture-v4.js','glass-volume.js','inspired-products.js','showroom-overlap.css','showroom-overlap.js'];
 const source=await Promise.all(files.map(path=>fs.readFile(path,'utf8')));
 for(let attempt=0;attempt<12;attempt++){
   const live=await Promise.all(files.map(async path=>{
     try{return await (await fetch(base+path+'?revision='+process.env.GITHUB_SHA+'&attempt='+attempt,{signal:AbortSignal.timeout(6000)})).text();}catch{return '';}
   }));
   report.publishedFiles=files.filter((_,i)=>live[i].trimEnd()===source[i].trimEnd());
   if(report.publishedFiles.length===files.length)break;
   if(attempt<11)await new Promise(r=>setTimeout(r,4500));
 }
 console.log('Verified published files',report.publishedFiles);
 if(report.publishedFiles.length!==files.length)throw Error('Published files differ: '+files.filter(p=>!report.publishedFiles.includes(p)).join(', '));
}
console.log('Saved screenshot',name,JSON.stringify(report.frame));}catch(e){errors.push(String(e));console.error('Render check failed',e);await page.screenshot({path:dir+'/'+name+'-failure.png',timeout:15000}).catch(()=>{});}finally{await fs.writeFile(dir+'/report.json',JSON.stringify(report,null,2));await browser.close();}if(errors.length||!report.frame?.calls||report.gl!==0)process.exitCode=1;

