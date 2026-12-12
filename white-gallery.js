import {softwareRenderer,studioPreview,lightDirector} from './house-light.js?v=51';
import {refineModel} from './atelier-models.js?v=51';
import {collectionRibbons, collectionBotanical} from './collection-refinement.js?v=22';
import {podiumReflection, productReflectionLayer} from './podium-reflection.js?v=14';
import * as T from './three-showroom.js?v=9.1';
import {defaults,ribbonSpecs,podiumSpecs} from './temple-config.js?v=51';
import {registerCalibration} from './temple-calibration.js?v=51';
const params=new URLSearchParams(location.search),testing=params.has('verify'),architectureOnly=params.get('architecture')==='1',inspectionScene=params.get('scene')==='collection'?'collection':'hero';
if(architectureOnly){document.body.classList.add('architecture-only');document.body.dataset.scene=inspectionScene;}
import {createPhotographicPipeline} from './temple-photographic.js?v=51';
import {compactGPU,budgetRatio} from './temple-quality-v5.js?v=25';
import {referenceTools,captureReference,updateReferenceFrame} from './temple-reference-v4.js?v=11.1';
import * as sculpture from './sculpted-gallery.js?v=51';
import {entries,finishMaterials} from './inspired-products.js?v=51';
import {addLiquidRefraction,bindLiquidCamera,updateSurface} from './glass-volume.js?v=51';
const $=s=>document.querySelector(s), $$=s=>[...document.querySelectorAll(s)];
import('./sakura-foreground.js?v=33').then(m=>m.mountSakura()).catch(e=>console.warn('Botanical layer unavailable',e));
const products=[{key:'galet',name:'Ombré Nomad',file:'ombre-nomad',price:175,desc:'Burnt orange liquid in frosted glass with a polished black cap.'},{key:'rose',name:'Black Afgano',file:'black-afgano',price:185,desc:'Golden amber liquid with a warm honey tone.'},{key:'iris',name:'Discovery Set',file:'discovery-set',price:195,desc:'Four vials: Ombré Nomad, Black Afgano, Layton and Imagination.'},{key:'terre',name:'Layton',file:'layton',price:205,desc:'Pale straw liquid behind softly frosted glass.'},{key:'nacre',name:'Imagination',file:'imagination',price:190,desc:'A soft ivory tint in a frosted glass flacon.'}].map(p=>({...entries.find(e=>e.key===p.key),...p,model:entries.find(e=>e.key===p.key).file,img:'./'+p.file+'.png'}));
document.body.classList.toggle('show-calibration',params.has('calibrate')||params.has('reference')||architectureOnly);
const scentInk={galet:'#a94708',rose:'#a76819',iris:'#8c7143',terre:'#6d7751',nacre:'#777762'};
function applyScentColor(el,p){el.style.setProperty('--pip-tone',p.tone);el.style.setProperty('--pip-ink',scentInk[p.key]);}
const full=['galet','rose','terre','nacre','iris'].map(k=>products.find(p=>p.key===k)), byKey=k=>products.find(p=>p.key===k), reduced=matchMedia('(prefers-reduced-motion: reduce)'), money=n=>'€'+n;
let selected=byKey('galet'), heroIndex=full.indexOf(selected), size=100, galleryFocus=null, galleryEngaged=false, pendingGallerySpin=false, heroScene, galleryScene, toastTimer;
const priceFor=(p,s)=>p.key==='iris'||s===100?p.price:Math.round(p.price*({30:.42,50:.62}[s]||1)/5)*5;
function btn(label,fn){const b=document.createElement('button');b.type='button';b.textContent=label;b.onclick=fn;return b;}
function mark(){for(const b of $$('[data-product]'))b.setAttribute('aria-pressed',String(b.dataset.product===(b.closest('#hero-pips')?full[heroIndex].key:galleryFocus)));for(const b of $$('#hotspots button'))b.setAttribute('aria-pressed',String(b.dataset.key===galleryFocus));}
function detail(p){document.documentElement.style.setProperty('--selected-ink',scentInk[p.key]);document.documentElement.style.setProperty('--selected-glow',p.tone);selected=p;size=100;$('#detail-number').textContent='SELECTED / 0'+(products.indexOf(p)+1);$('#profile-appearance').textContent=p.key==='iris'?'Four miniature fragrances':p.desc;$('#detail-name').textContent=p.name;$('#detail-image').src=p.img;$('#detail-desc').textContent=p.desc;$('#sizes').replaceChildren();for(const n of p.key==='iris'?[100]:[30,50,100]){const b=btn(p.key==='iris'?'4 vials':n+' ml',()=>{size=n;for(const x of $$('#sizes button'))x.setAttribute('aria-pressed',String(x===b));$('#price').textContent=money(priceFor(p,size));});b.setAttribute('aria-pressed',String(n===size));$('#sizes').append(b);}$('#price').textContent=money(priceFor(p,size));mark();}
const panel=$('#bottle-detail');
const expand=panel.querySelector('.detail-expand');
function expandDetail(open){
 panel.classList.toggle('expanded',open);
 expand.setAttribute('aria-expanded',String(open));
 expand.innerHTML=open?'Info <span aria-hidden="true">−</span>':'Info <span aria-hidden="true">+</span>';$('#floating-profile').hidden=!open;
}
expand.onclick=()=>expandDetail(!panel.classList.contains('expanded'));
let panelTrigger;
function closeDetail(){
  panel.hidden=true;expandDetail(false);
  if(panel.contains(document.activeElement))panelTrigger?.focus({preventScroll:true});
}
$('.detail-close').onclick=closeDetail;
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&!panel.hidden&&!$('#bag').open)closeDetail();});
function choose(p,focus=true){
  if(!panel.contains(document.activeElement))panelTrigger=document.activeElement;
  detail(p);
  expandDetail(false);
  panel.hidden=false;
galleryFocus=focus?p.key:null;galleryEngaged=!!galleryFocus;pendingGallerySpin=!!galleryFocus;if(galleryScene){galleryScene.select(galleryFocus,pendingGallerySpin);pendingGallerySpin=false;}else ensureGallery();$('#gallery-page').href=productURL(p);$('#gallery-page').dataset.scent=p.file;mark();}
const portraits={
  galet:['Warm amber','Amber in the last light of day. A lingering trail of smoke against warm stone.'],
  rose:['After dark','A curl of smoke rises from dark wood. In its wake, a ribbon of honeyed warmth.'],
  terre:['Pale gold','A cool opening gives way to soft spice, like the first sunlight on a shaded terrace.'],
  nacre:['Morning mist','A breeze through an open window. Cool air, clean linen and the faintest trace of citrus.'],
  iris:['Four vials','Ombré Nomad, Black Afgano, Layton and Imagination. Wear each one for a day before choosing a favourite.']
};
const rootHero=$('.portrait'),order=$('.scent-order'),chooseLink=$('#open-scent');
const fromURL=()=>full.find(p=>p.file===new URL(location.href).searchParams.get('scent'));
let onProduct=!!fromURL(), portraitSize=100;
heroIndex=Math.max(0,full.indexOf(fromURL()));
function heroLook(){return onProduct?full[heroIndex].key:'house'}
function productURL(p){
  const u=new URL(location.href);u.hash='';
  if(p)u.searchParams.set('scent',p.file);else u.searchParams.delete('scent');
  return u.pathname+u.search;
}
function updateHero(spin=true){
  const p=full[heroIndex],kit=p.key==='iris',look=heroLook();
  document.body.dataset.look=look;
  document.title=onProduct?p.name+' — Inspired Parfums':'Inspired Parfums — The collection';
  rootHero.dataset.scent=p.file;
  rootHero.style.setProperty('--scent-tone',p.tone);
  rootHero.style.setProperty('--position',(heroIndex+1)*20+'%');
  $('#hero-number').textContent='0'+(heroIndex+1);
  const title=$('#hero-name'), words=p.name.split(' '),em=document.createElement('em');
  em.textContent=words.pop();
  title.replaceChildren(document.createTextNode(words.length?words.join(' ')+' ':''),em);
  $('#hero-image').src=p.img;$('#hero-image').alt=p.name;
  $('#portrait-kind').textContent=kit?'Discovery set':'Eau de parfum';
  $('#portrait-mood').textContent=portraits[p.key][0];
  $('#portrait-note').textContent=portraits[p.key][1];
  chooseLink.href=productURL(p);chooseLink.dataset.scent=p.file;
  chooseLink.firstChild.nodeValue=kit?'Explore the set ':'Explore fragrance ';
  order.hidden=!onProduct;$('.house-actions').hidden=onProduct;
  const sizes=$('#portrait-sizes');
  sizes.replaceChildren();
  portraitSize=100;
  const price=()=>$('#portrait-price').textContent=money(priceFor(p,portraitSize));
  for(const s of kit?[100]:[30,50,100]){
    const b=btn(kit?'4 vials':s+' ml',()=>{
      portraitSize=s;price();
      for(const x of sizes.children)x.setAttribute('aria-pressed',String(x===b));
    });
    b.setAttribute('aria-pressed',String(s===100));sizes.append(b);
  }
  price();$('#portrait-add').onclick=()=>add(p,portraitSize);
  if(heroScene&&!reduced.matches)title.animate([{opacity:.3,transform:'translateY(8px)'},{opacity:1,transform:'none'}],{duration:450,easing:'ease-out'});
  heroScene?.select(p.key,spin);mark();
}
function navigateProduct(p,asPage=true,push=true){
  if(params.has('calibrate') && (asPage?p.key:'house')!==heroLook()){
    location.assign(productURL(asPage?p:null));return;
  }
  heroIndex=Math.max(0,full.indexOf(p));onProduct=asPage;
  if(push)history.pushState({hero:heroIndex},'',productURL(asPage?p:null));
  closeDetail();updateHero(false);
  window.scrollTo({top:0,behavior:'instant'});
}
function stepHero(delta){
  const next=full[(heroIndex+delta+full.length)%full.length];
  if(onProduct)navigateProduct(next);
  else {heroIndex=full.indexOf(next);updateHero(true)}
}
$('#hero-prev').onclick=()=>stepHero(-1);
$('#hero-next').onclick=()=>stepHero(1);
$('#turn-product').onclick=()=>heroScene?.turn();
for(const p of full){
  const b=document.createElement('a');
  b.setAttribute('aria-label',p.name);b.href=productURL(p);b.dataset.product=p.key;b.dataset.scent=p.file;
  b.textContent=p.name;applyScentColor(b,p);
  $('#hero-pips').append(b);
}
document.addEventListener('click',e=>{
  const link=e.target.closest('a[data-scent],a[data-house]');
  if(!link||e.defaultPrevented||e.metaKey||e.ctrlKey||e.shiftKey||e.altKey||e.button!==0)return;
  const p=full.find(x=>x.file===link.dataset.scent);
  if(!p&&!link.hasAttribute('data-house'))return;
  e.preventDefault();
  history.replaceState({...history.state,hero:heroIndex},'');
  navigateProduct(p||full[0],!!p);
});
addEventListener('popstate',e=>{
  const p=fromURL();
  heroIndex=p?full.indexOf(p):e.state?.hero??0;
  onProduct=!!p;updateHero(false);
});
rootHero.addEventListener('keydown',e=>{
  if(e.key==='ArrowRight'||e.key==='ArrowLeft'){
    e.preventDefault();stepHero(e.key==='ArrowRight'?1:-1);
  }
});
for(const p of products){for(const dest of ['#product-tabs','#collection-fallback']){const b=btn('',()=>choose(p));b.dataset.product=p.key;applyScentColor(b,p);const img=new Image();img.src=p.img;img.alt='';const span=document.createElement('span');span.textContent=p.name;b.append(img,span);$(dest).append(b);}}
$('#reset-gallery').onclick=()=>{closeDetail();galleryFocus=null;galleryEngaged=false;pendingGallerySpin=false;if(galleryScene)galleryScene.select(null);else ensureGallery();mark();};

let bag=[];try{const saved=JSON.parse(localStorage.getItem('unveiled-bag-v2')||'[]');if(Array.isArray(saved))bag=saved.filter(x=>byKey(x.key)&&[30,50,100].includes(x.size)&&Number.isSafeInteger(x.qty)&&x.qty>0);}catch{}
function notice(s){$('#toast').textContent=s;$('#toast').classList.add('visible');clearTimeout(toastTimer);toastTimer=setTimeout(()=>$('#toast').classList.remove('visible'),1900);}
function add(p,s){const old=bag.find(x=>x.key===p.key&&x.size===s);if(old)old.qty++;else bag.push({key:p.key,size:s,qty:1});renderBag();notice(p.name+' added to your bag');}
function renderBag(){try{localStorage.setItem('unveiled-bag-v2',JSON.stringify(bag));}catch{}$('#bag-count').textContent=bag.reduce((n,x)=>n+x.qty,0);$('#bag-total').textContent=money(bag.reduce((n,x)=>n+priceFor(byKey(x.key),x.size)*x.qty,0));const mount=$('#bag-items');mount.replaceChildren();if(!bag.length)mount.textContent='Your bag is empty.';for(const item of bag){const p=byKey(item.key),row=document.createElement('div'),image=new Image(),info=document.createElement('div'),q=document.createElement('div');row.className='bag-row';image.src=p.img;image.alt='';info.textContent=p.name+' · '+(p.key==='iris'?'4 vials':item.size+' ml')+' · '+money(priceFor(p,item.size));q.className='qty';const minus=btn('−',()=>{item.qty--;bag=bag.filter(x=>x.qty>0);renderBag();}),plus=btn('+',()=>{item.qty++;renderBag();});minus.setAttribute('aria-label','Remove one '+p.name);plus.setAttribute('aria-label','Add one '+p.name);q.append(minus,document.createTextNode(item.qty),plus);row.append(image,info,q);mount.append(row);}}
$('#add').onclick=()=>add(selected,size);$('#discovery-add')?.addEventListener('click',()=>add(byKey('iris'),100));$('#bag-open').onclick=()=>$('#bag').showModal();$('#bag-close').onclick=$('#bag-continue').onclick=()=>$('#bag').close();$('#bag').onclick=e=>{if(e.target===$('#bag')){const r=e.target.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)e.target.close();}};
detail(selected);updateHero(false);renderBag();
// A ring mesh generated locally using the same bundled Three.js geometry class.
// No CDN, no changes to the original GLBs or their optical shaders.
function ringGeometry(radius,tube,segments=100,sides=12){const g=new T.BoxGeometry(1,1,1);const A=g.attributes.position.constructor, pos=[],norm=[],uv=[],idx=[];g.clearGroups();for(let i=0;i<=segments;i++){const u=i/segments*Math.PI*2,cu=Math.cos(u),su=Math.sin(u);for(let j=0;j<=sides;j++){const v=j/sides*Math.PI*2,cv=Math.cos(v),sv=Math.sin(v);pos.push((radius+tube*cv)*cu,(radius+tube*cv)*su,tube*sv);norm.push(cv*cu,cv*su,sv);uv.push(i/segments,j/sides);}}for(let i=0;i<segments;i++)for(let j=0;j<sides;j++){const a=i*(sides+1)+j,b=a+sides+1;idx.push(a,b,a+1,b,b+1,a+1);}g.setAttribute('position',new A(new Float32Array(pos),3));g.setAttribute('normal',new A(new Float32Array(norm),3));g.setAttribute('uv',new A(new Float32Array(uv),2));g.setIndex(idx);g.computeBoundingSphere();g.computeBoundingBox();return g;}
const mat=(color,roughness=.65,metalness=0)=>new T.MeshStandardMaterial({color,roughness,metalness});
function cube(w,h,d,m){const mesh=new T.Mesh(new T.BoxGeometry(w,h,d),m);mesh.castShadow=true;mesh.receiveShadow=true;return mesh;}
function ring(radius,tube,material){return new T.Mesh(ringGeometry(radius,tube),material);}

// Sculpted beveled stone, curved architecture and satin ribbon bands.
function meshFrom(pos,norm,uv,idx){const g=new T.BoxGeometry(1,1,1),A=g.attributes.position.constructor;g.clearGroups();g.setAttribute('position',new A(new Float32Array(pos),3));g.setAttribute('normal',new A(new Float32Array(norm),3));g.setAttribute('uv',new A(new Float32Array(uv),2));g.setIndex(idx);g.computeBoundingBox();g.computeBoundingSphere();return g;}
function lathe(profile,segments=96){const p=[],n=[],uv=[],ix=[];for(let i=0;i<=segments;i++){const a=i/segments*Math.PI*2,c=Math.cos(a),s=Math.sin(a);for(let j=0;j<profile.length;j++){const [r,y]=profile[j],lo=profile[Math.max(0,j-1)],hi=profile[Math.min(profile.length-1,j+1)],dr=hi[0]-lo[0],dy=hi[1]-lo[1],l=Math.hypot(dr,dy)||1;p.push(r*c,y,r*s);n.push(dy/l*c,-dr/l,dy/l*s);uv.push(i/segments,j/(profile.length-1));}}for(let i=0;i<segments;i++)for(let j=0;j<profile.length-1;j++){const a=i*profile.length+j,b=a+profile.length;ix.push(a,a+1,b,b,a+1,b+1);}return meshFrom(p,n,uv,ix);}
function disc(r,h,m){const b=Math.min(.055,h*.27),g=lathe([[0,0],[r-b,0],[r,b],[r,h-b],[r-b,h],[0,h]]);const mesh=new T.Mesh(g,m);mesh.castShadow=true;mesh.receiveShadow=true;return mesh;}
function arc(radius,height,span,m){const group=new T.Group();const p=[],n=[],uv=[],ix=[];const steps=48;for(let i=0;i<=steps;i++){const t=(i/steps-.5)*span,c=Math.cos(t),s=Math.sin(t);for(let j=0;j<2;j++){p.push(radius*s,j*height,-radius*c);n.push(-s,0,c);uv.push(i/steps,j);}}for(let i=0;i<steps;i++){let a=i*2;ix.push(a,a+2,a+1,a+2,a+3,a+1);}const g=meshFrom(p,n,uv,ix);const mesh=new T.Mesh(g,m);mesh.castShadow=true;mesh.receiveShadow=true;group.add(mesh);return group;}
function ribbon(radius,width,depth,material){const g=ringGeometry(radius,width/2,120,16);const a=g.attributes.position,nn=g.attributes.normal;const f=depth/width;for(let i=0;i<a.count;i++){a.setZ(i,a.getZ(i)*f);let x=nn.getX(i),y=nn.getY(i),z=nn.getZ(i)/f,l=Math.hypot(x,y,z)||1;nn.setXYZ(i,x/l,y/l,z/l);}g.computeBoundingSphere();g.computeBoundingBox();const mesh=new T.Mesh(g,material);mesh.castShadow=true;mesh.receiveShadow=true;return mesh;}
function marble(){const canvas=document.createElement('canvas');canvas.width=canvas.height=512;const c=canvas.getContext('2d');c.fillStyle='#eeeae2';c.fillRect(0,0,512,512);let seed=71;const rand=()=>{seed=(seed*1664525+1013904223)>>>0;return seed/4294967296;};for(let k=0;k<95;k++){let x=rand()*700-100,y=rand()*700-100;c.beginPath();c.moveTo(x,y);for(let j=0;j<8;j++){x+=25+rand()*35;y+=15+rand()*30;c.lineTo(x,y);}c.strokeStyle=k%7===0?'rgba(147,131,110,.14)':'rgba(172,159,142,.045)';c.lineWidth=k%7===0?1:2+rand()*4;c.stroke();}const tex=new T.CanvasTexture(canvas);tex.colorSpace=T.SRGBColorSpace;return tex;}
function galleryRoom(scene,hero){const stone=mat('#f3eee6',.79,.02),slat=mat('#e2dbce',.62,.08),glow=new T.MeshBasicMaterial({color:new T.Color('#fff1d2').multiplyScalar(2.1),toneMapped:false,side:T.DoubleSide});const wall=cube(42,13,.4,stone);wall.position.set(0,6,-6.8);scene.add(wall);for(let i=-5;i<=5;i++){const x=i*2.7,pi=disc(.33,8.5,stone);pi.position.set(x,-.1,-4.65);scene.add(pi);const light=cube(.025,7.6,.035,glow);light.position.set(x+.38,3.8,-4.62);scene.add(light);if(i%2===0){for(let j=0;j<7;j++){const s=cube(.035,7.8,.12,slat);s.position.set(x+.5+j*.21,3.9,-6.40);scene.add(s);}}}
for(const [x,r] of [[-5.8,4.4],[4.8,5.3]]){const a=ribbon(r,.30,.63,stone);a.position.set(x,.35,-4.1);a.rotation.z=.14;scene.add(a);const e=ring(r-.16,.015,glow);e.position.set(x,.35,-3.76);e.rotation.z=.14;scene.add(e);}
const ceiling=cube(40,.3,13,stone);ceiling.position.set(0,8.4,-3);scene.add(ceiling);
const backdrop=arc(17,9,1.05,new T.MeshStandardMaterial({color:'#e4ded5',roughness:.8,side:T.DoubleSide}));backdrop.position.set(0,-.12,12);scene.add(backdrop);
return glow;}

const modelLoader=new T.GLTFLoader(), softColor=new T.Color('#f6f4ef');
function studio(renderer){
 const scene=new T.Scene();scene.background=new T.Color('#383332');
 // Large luminous windows plus narrow contrasting strips give polished metal
 // and glass the layered specular highlights seen in the reference.
 const sheet=document.createElement('canvas');sheet.width=256;sheet.height=128;
 const ctx=sheet.getContext('2d');
 const pixels=ctx.createImageData(256,128);
 for(let y=0;y<128;y++)for(let x=0;x<256;x++){
   const u=(x+.5)/128-1,v=(y+.5)/64-1;
   const falloff=Math.max(0,1-Math.pow(Math.abs(u),4)-Math.pow(Math.abs(v),4));
   const value=Math.round(255*Math.min(1,falloff*2.7));
   const i=(256*y+x)*4;pixels.data.set([255,255,255,value],i);
 }
 ctx.putImageData(pixels,0,0);
 const diffusion=new T.CanvasTexture(sheet);
 const panels=[[1.5,.45,3.8,4.6,.24,6.2,'#ffb969'],[-2.8,1.1,-2.5,.16,3.8,6.4,'#ffd392'],[-5,3.8,3.2,3.2,7.0,8.8,'#fffbf3'],[-3.4,2.4,5.2,.46,6.1,5.3,'#ffffff'],[4.4,2.8,3.0,2.2,6.2,4.2,'#f4f8ff'],[3.5,2.7,5.0,.82,5.8,.10,'#5d514c'],[0,6.5,.5,7.2,4.0,5.2,'#fff8e9'],[-1.2,2.0,-5,2.8,4.9,5.1,'#ffffff'],[4.0,.7,-3.6,.72,4.2,3.9,'#ffe9c9'],[-5.2,1.8,-1.7,.55,4.9,.34,'#aaa5a0'],[0,2.7,5.8,.22,5.8,6.7,'#ffffff'],[0,1.2,-5.7,.22,4.7,5.8,'#fff9ef'],[-4.1,.85,4.8,.14,3.4,5.9,'#ffffff'],[4.3,1.2,4.6,.14,3.4,5.4,'#ffffff']];
 for(const [x,y,z,w,h,power,color] of panels){const light=new T.Mesh(new T.PlaneGeometry(w,h),new T.MeshBasicMaterial({map:diffusion,transparent:true,depthWrite:false,color:new T.Color(color).multiplyScalar(power),toneMapped:false,side:T.DoubleSide}));light.position.set(x,y,z);light.lookAt(0,1.6,0);scene.add(light);}
 const pmrem=new T.PMREMGenerator(renderer),target=pmrem.fromScene(scene,.022);pmrem.dispose();diffusion.dispose();scene.traverse(o=>{o.geometry?.dispose();o.material?.dispose();});return target;
}
function shadowCylinder(radius,height,segments=40){const p=[],idx=[];for(let i=0;i<segments;i++){const a=i/segments*Math.PI*2,x=radius*Math.cos(a),z=radius*Math.sin(a);p.push(x,-height/2,z,x,height/2,z);}const bottom=p.length/3;p.push(0,-height/2,0,0,height/2,0);for(let i=0;i<segments;i++){const a=i*2,b=((i+1)%segments)*2;idx.push(a,a+1,b,b,a+1,b+1,bottom,a,b,bottom+1,b+1,a+1);}const g=new T.BufferGeometry();g.setAttribute('position',new T.BufferAttribute(new Float32Array(p),3));g.setIndex(idx);g.computeVertexNormals();g.computeBoundingSphere();return g;}
async function load(p,renderer,height,collection=false){const {scene:model}=await modelLoader.loadAsync(new URL(p.model,import.meta.url).href);refineModel(model,p.key);const bottle=new T.Group();bottle.add(model);const bounds=new T.Box3().setFromObject(bottle),center=bounds.getCenter(new T.Vector3()),s=height/Math.max(.001,bounds.max.y-bounds.min.y);const product={...p,fluidMotion:new T.Vector3(),fluidLight:{value:['galet','rose'].includes(p.key)?1.9:1.1}},surface={x:0,y:0,vx:0,vy:0};finishMaterials(bottle,product,{Box3:T.Box3,MeshBasicMaterial:T.MeshBasicMaterial,addLiquidRefraction},renderer.capabilities.getMaxAnisotropy());bottle.scale.setScalar(s);bottle.position.copy(center).multiplyScalar(-s);bindLiquidCamera(bottle);bottle.traverse(o=>{if(o.isMesh){o.layers.enable(productReflectionLayer);o.castShadow=!collection&&!o.userData.liquid&&!o.userData.volumeProxy;o.receiveShadow=false;}});const pivot=new T.Group();pivot.add(bottle);if(collection){const dimensions=bounds.getSize(new T.Vector3()).multiplyScalar(s);const shadowMaterial=new T.MeshBasicMaterial({colorWrite:false,depthWrite:false,transparent:true,opacity:0});const addCaster=(geo,x,y,z)=>{const mesh=new T.Mesh(geo,shadowMaterial);mesh.position.set(x,y,z);mesh.name='Unified bottle shadow proxy';mesh.castShadow=true;mesh.receiveShadow=false;mesh.renderOrder=99;pivot.add(mesh);};if(p.key==='iris'){addCaster(new T.BoxGeometry(dimensions.x*.68,dimensions.y*.99,dimensions.z*.42),-dimensions.x*.15,0,-dimensions.z*.12);for(let n=0;n<4;n++)addCaster(shadowCylinder(.089*s,1.33*s),(.316+n*.229)*s-center.x*s,-.236*s,(.385-center.z)*s);}else{const h=dimensions.y;addCaster(new T.BoxGeometry(dimensions.x*.93,h*.78,dimensions.z*.94),0,-h*.105,0);addCaster(shadowCylinder(dimensions.x*.26,h*.10,32),0,h*.30,0);addCaster(shadowCylinder(dimensions.x*.45,h*.17,48),0,h*.405,0);}}return {pivot,product,surface,height,halfDepth:bounds.getSize(new T.Vector3()).z*s*.5,halfWidth:bounds.getSize(new T.Vector3()).x*s*.5,lastAngle:0,lastPitch:0};}
// Soft procedural wisps: one small shared texture, no external assets, no shadow passes.
function createPodiumSmoke(parent,hero,compact){
 const group=new T.Group();group.name=hero?'Warm fragrance incense smoke':'Collection drifting podium mist';parent.add(group);
 const canvas=document.createElement('canvas');canvas.width=canvas.height=128;
 const ctx=canvas.getContext('2d');if(!ctx)return null;
 const n=128,im=ctx.createImageData(n,n);
 const hash=(x,y)=>{const a=Math.sin(x*127.1+y*311.7+43.17)*43758.5453;return a-Math.floor(a)};
 const smooth=t=>t*t*(3-2*t);
 function noise(x,y){const ix=Math.floor(x),iy=Math.floor(y),u=smooth(x-ix),v=smooth(y-iy);const a=hash(ix,iy),b=hash(ix+1,iy),c=hash(ix,iy+1),d=hash(ix+1,iy+1);return (a+(b-a)*u)*(1-v)+(c+(d-c)*u)*v}
 for(let y=0;y<n;y++)for(let x=0;x<n;x++){const u=(x+.5)/n*2-1,v=(y+.5)/n*2-1,r=Math.sqrt(u*u+v*v);const curl=u+.18*Math.sin(v*5);const f=.57*noise(curl*3+9,v*3+9)+.28*noise(curl*7+3,v*7+3)+.15*noise(curl*13+2,v*13+2);const edge=Math.pow(Math.max(0,1-r*r),1.9),density=Math.max(0,(f-.23)/.77);const i=(y*n+x)*4;im.data[i]=im.data[i+1]=im.data[i+2]=255;im.data[i+3]=Math.round(255*edge*density);}
 ctx.putImageData(im,0,0);const map=new T.CanvasTexture(canvas);map.colorSpace=T.SRGBColorSpace;
 const geo=new T.PlaneGeometry(1,1),wisps=[],count=hero?(compact?7:11):(compact?10:16);
 for(let i=0;i<count;i++){const m=new T.MeshBasicMaterial({map,color:hero?'#c2a18c':'#b7b2ac',transparent:true,opacity:0,depthWrite:false,depthTest:true,toneMapped:false});const mesh=new T.Mesh(geo,m);mesh.name='Soft smoke wisp '+(i+1);mesh.renderOrder=2;group.add(mesh);wisps.push({mesh,m,phase:(i+.43)/count,seed:hash(i,7),side:i%2?1:-1});}
 return {update(time,camera,key,paused){group.visible=!hero||key==='galet';if(!group.visible)return;const t=paused?0:time;
 for(let i=0;i<wisps.length;i++){const {mesh,m,phase,seed,side}=wisps[i],p=(phase+t*(hero?.115:.068))%1,fade=Math.sin(Math.PI*p)**1.4,drift=Math.sin(p*5.1+seed*6.28);
 if(hero){mesh.position.set(side*(.76+p*.82)+drift*.25,.50+p*1.9,-.35+seed*.8);mesh.scale.set(.74+p*.65,1.05+p*.72,1);m.opacity=(.28+seed*.07)*fade;}
 else {const x=(i/(wisps.length-1)-.5)*(key?8.3:7.8);mesh.position.set(x+drift*.48,.18+p*.90,.75+seed*.55+(key?.45:0));mesh.scale.set(1.05+p*1.05,.48+p*.62,1);m.opacity=(.22+seed*.07)*fade;}
 mesh.quaternion.copy(camera.quaternion);mesh.rotateZ(drift*.34+side*p*.30);}
 }};
}
function createScene(type){const hero=type==='hero',stage=$(hero?'#hero-stage':'#collection-stage'),host=$(hero?'#hero-canvas':'#collection-canvas'),renderer=new T.WebGLRenderer({antialias:false,alpha:false,powerPreference:'high-performance',preserveDrawingBuffer:testing});renderer.outputColorSpace=T.SRGBColorSpace;renderer.toneMapping=T.ACESFilmicToneMapping;renderer.toneMappingExposure=defaults[type].exposure;renderer.setPixelRatio(Math.min(devicePixelRatio||1,innerWidth<700?1.25:1.75));renderer.shadowMap.enabled=true;renderer.shadowMap.type=2;renderer.shadowMap.autoUpdate=false;renderer.shadowMap.needsUpdate=true;renderer.setClearColor(softColor);host.append(renderer.domElement);
const cpu=softwareRenderer(renderer);const scene=new T.Scene();scene.background=new T.Color('#e9e8e6');const M=sculpture.materials();const settings={resolution:1,bloomStrength:hero?.205:.18,bloomRadius:.52,bloomThreshold:1.52,warmth:.028,highlightWarmth:.085,contrast:1.045,saturation:1.005,motionPaused:false,cameraOffset:{x:0,y:0,z:0},lookOffset:{x:0,y:0,z:0},fovOffset:0};const lights=[],contactMeshes=[],displayLights=[];
if(!cpu)scene.environment=studio(renderer).texture;scene.environmentIntensity=defaults[type].environment;const ambient=new T.AmbientLight('#f8fbff',defaults[type].ambient);scene.add(ambient);
const architecture=sculpture.room(scene,M,hero);if(!hero)architecture.traverse(o=>{if(o.isMesh){o.receiveShadow=true;o.castShadow=false;}});
 architecture.position.y=0;architecture.name=hero?'Main temple architecture':'Collection temple architecture';const floorReflection=sculpture.floor(scene,M,compactGPU);let pipeline=cpu?{supported:false,render:(s,c)=>{renderer.render(s,c);return {...renderer.info.render};}}:createPhotographicPipeline(renderer,floorReflection,settings);settings.hdrPipeline=pipeline.supported;
if(!hero){for(const m of Object.values(M)){const u=m.userData?.calibration;if(u){u.galleryVeins.value=1.15;u.galleryVeinContrast.value=1.10;}}}
const glow=M.lightBright;const status=document.createElement('div');status.className='render-status';status.textContent='Loading interactive 3D';stage.append(status);function renderError(e){failed=true;stage.classList.remove('live');status.hidden=false;status.textContent='3D unavailable · tap to retry';status.classList.add('render-error');status.onclick=()=>location.reload();console.error('Temple render failed:',e);window.__showroomLoading?.fail(type);}
const shadowCanvas=document.createElement('canvas');shadowCanvas.width=shadowCanvas.height=128;const sc=shadowCanvas.getContext('2d'),grad=sc.createRadialGradient(64,64,5,64,64,63);grad.addColorStop(0,'rgba(42,32,28,.82)');grad.addColorStop(.40,'rgba(57,42,32,.48)');grad.addColorStop(.72,'rgba(57,42,32,.15)');grad.addColorStop(1,'rgba(79,59,38,0)');sc.fillStyle=grad;sc.fillRect(0,0,128,128);const shadowMap=new T.CanvasTexture(shadowCanvas);function contact(radius){const mesh=new T.Mesh(new T.PlaneGeometry(radius*2,radius*2),new T.MeshBasicMaterial({map:shadowMap,transparent:true,depthWrite:false,toneMapped:false}));mesh.rotation.x=-Math.PI/2;mesh.position.y=.006;mesh.renderOrder=3;contactMeshes.push(mesh);return mesh;}
function spot(color,power,x,y,z,shadow=false){const l=new T.SpotLight(color,power,0,.8,.85,1.4);l.position.set(x,y,z);l.target.position.set(hero?1.7:0,1.6,0);l.castShadow=shadow;if(shadow){l.shadow.mapSize.set(innerWidth<850?1024:2048,innerWidth<700?768:1536);l.shadow.bias=-.00008;l.shadow.normalBias=.012;l.shadow.radius=3;l.shadow.camera.near=.1;l.shadow.camera.far=30;}scene.add(l,l.target);lights.push(l);return l;}
const sun=new T.DirectionalLight('#f5f8ff',hero?2.28:2.00);sun.name='Key daylight';sun.position.set(hero?-6.5:-6,7.6,hero?3.5:4.5);sun.target.position.set(hero?1.7:0,1.7,0);sun.castShadow=true;const shadowSize=cpu?512:testing?1024:compactGPU?1280:2048;sun.shadow.mapSize.set(shadowSize,shadowSize);Object.assign(sun.shadow.camera,{left:-10,right:10,top:9,bottom:-9,near:.1,far:35});sun.shadow.camera.updateProjectionMatrix();sun.shadow.bias=-.00015;sun.shadow.normalBias=hero?.010:.005;sun.shadow.radius=hero?3.0:4.0;scene.add(sun,sun.target);lights.push(sun);spot('#edf3ff',hero?5.8:7.25,6.2,5.8,3.1).name='Right soft fill';spot('#fff6e8',hero?42:36,-5,6.0,-3.7).name='Left window';const sweep=spot('#fff4e2',6.5,2.4,4.0,4.0);sweep.name='Soft highlight';sweep.userData.baseIntensity=6.5;const accent=spot('#fff0d7',4,1,3,-4);accent.name='Architectural accent';const camera=new T.PerspectiveCamera(hero?35:36,1,.1,80);floorReflection.userData.presentationCamera=camera;let mobile=innerWidth<850,focus=hero?full[heroIndex].key:galleryFocus,visible=false,ready=false,failed=false,frame=0,last=0,drag=null,spin=0,angle=0,pitch=0,angleTarget=0,pitchTarget=0,clock=0,heroLoad=0;const items=new Map(),pendingModels=new Map(),parts=[],orbits=[],white=mat('#f3f0e9',.48,.06),silver=mat('#c5c1b6',.28,.65),trim=mat('#e6ded0',.38,.35),blocks=mat('#f6f4ef',.55,.02);const origin=new T.Group();scene.add(origin);
ambient.layers.enable(productReflectionLayer);
let centralStage=null,centralFins=null,centralHalo=null,liquidBounce=null,bottleFoot=null,castFoot=null;const heroAmber=hero?new T.PointLight('#f36c01',1.5,3.8,2):null;if(heroAmber){heroAmber.position.set(0,1.65,-.78);origin.add(heroAmber);lights.push(heroAmber);}const podiums=[];let needsClearance=true;const ledSpill=[];function spill(x,y,z){if(compactGPU||ledSpill.length>=1)return null;const l=new T.PointLight('#ffe4bd',.10,1.6,2);l.position.set(x,y,z);l.name='Recessed LED bounce '+(ledSpill.length+1);origin.add(l);ledSpill.push(l);lights.push(l);return l;}
if(hero){
  origin.add(contact(2.65));bottleFoot=contact(.88);bottleFoot.name='Hero bottle soft contact shadow';bottleFoot.position.set(0,.456,0);bottleFoot.scale.y=.68;origin.add(bottleFoot);castFoot=contact(1.38);castFoot.name='Hero directional soft shadow';castFoot.position.set(.28,.458,-.19);castFoot.scale.set(1.15,.42,1);origin.add(castFoot);
  for(const [i,[r,h,y]] of podiumSpecs.entries()){const d=sculpture.pedestal(r,h,M);d.position.y=y;d.name='Main podium '+(i+1);d.userData.dimensions={radius:r,height:h};podiums.push(d);origin.add(d);}
  ribbonSpecs.forEach((s,i)=>{const o=sculpture.orbital(s.rx,s.ry,s.width,s.thickness,M,s.bevel);o.position.set(...s.position);o.rotation.set(...s.rotation);o.name='Architectural ribbon '+(i+1);o.userData.spec={...s,emitterWidth:.016};o.userData.baseZ=s.position[2];o.userData.rebuild=()=>{const p=o.userData.spec,newGroup=sculpture.orbital(p.rx,p.ry,p.width,p.thickness,M,p.bevel,p.emitterWidth);for(const child of [...o.children]){o.remove(child);child.geometry?.dispose();}for(const child of [...newGroup.children])o.add(child);needsClearance=true;};origin.add(o);orbits.push(o);});
  const attachment=new T.Group();attachment.name='ATTACHMENT_HERO';attachment.position.set(0,.45,0);origin.add(attachment);for(const a of [-1.0,-.25,.5,1.25,2.1,3.0])spill(Math.cos(a)*2.55,.06,Math.sin(a)*2.55);
}else{
  centralStage=new T.Group();const b=sculpture.pedestal(2.06,.23,M),b2=sculpture.pedestal(1.42,.13,M);b.position.y=0;b2.position.y=.23;centralStage.add(b,b2,contact(2.45));bottleFoot=contact(.88);bottleFoot.position.y=.365;bottleFoot.scale.y=.74;centralStage.add(bottleFoot);castFoot=contact(1.30);castFoot.name='Collection directional soft shadow';castFoot.position.set(.24,.367,-.17);castFoot.scale.set(1.15,.42,1);centralStage.add(castFoot);centralStage.position.set(0,0,1.65);origin.add(centralStage);
  const ribbons=collectionRibbons(compactGPU);centralFins=ribbons.root;centralStage.add(centralFins);for(const l of ribbons.lights)l.removeFromParent();
  liquidBounce=new T.PointLight('#e38a28',2.2,3.5,2);liquidBounce.name='Fragrance-coloured stone bounce';liquidBounce.position.set(0,1.12,2.1);origin.add(liquidBounce);lights.push(liquidBounce);
  centralHalo=new T.Group();centralHalo.name='Rear ellipse integrated into static architecture';origin.add(centralHalo);
  for(let i=0;i<5;i++){
    const g=new T.Group(),plinth=sculpture.sidePlinth(1.55,.60,1.36,M),top=sculpture.sidePlinth(1.57,.075,1.38,M,false),panel=sculpture.displayBay(1.86,[3.5,4.05,4.2,3.9,3.3][i],M),fin=sculpture.blade(.91,2.9,.83,M,true),support=sculpture.sidePlinth(1.52,2.18,1.30,M,false);
    g.name='Display '+(i+1);top.position.y=.60;panel.position.set(0,0,-.05);fin.position.set(.56,0,.03);support.position.y=-2.18;support.visible=false;
    const attachment=new T.Group();attachment.name='ATTACHMENT_DISPLAY_'+(i+1);attachment.position.y=.675;
    const footShadow=contact(.64);footShadow.scale.y=.64;footShadow.material.opacity=.96;top.add(footShadow);footShadow.position.y=.079;
    const contactShadow=contact(1.1);g.add(plinth,top,panel,support,contactShadow,attachment);origin.add(g);parts.push({g,plinth,top,panel,fin,support,contactShadow,attachment});
    // Tinted light reflected through the base onto each individual shelf.
    const pool=new T.Mesh(new T.PlaneGeometry(.98,.98));pool.rotation.x=-Math.PI/2;
    pool.material=new T.ShaderMaterial({
      uniforms:{tone:{value:new T.Color(products[i].tone)}},
      vertexShader:'varying vec2 v;void main(){v=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
      fragmentShader:'varying vec2 v;uniform vec3 tone;void main(){vec2 p=(v-.5)*2.;float a=exp(-dot(p,p)*3.9);gl_FragColor=vec4(tone*1.35,.55*a);}',
      transparent:true,blending:2,depthWrite:false
    });
    pool.scale.set(1.34,.66,1);
    pool.position.set(.085,.081,.11);top.add(pool);
  }
  for(const a of [-.8,.2,1.2,2.3,3.5])spill(Math.cos(a)*2.06,.06,1.68+Math.sin(a)*2.06);
}
 for(const light of lights) light.layers.enable(productReflectionLayer);
const displayTop = hero ? podiums[podiums.length - 1] : centralStage.children[1];
const sheen = podiumReflection(hero ? 1.27 : 1.39, camera, floorReflection, compactGPU);
sheen.position.y = (hero ? podiumSpecs[podiumSpecs.length - 1][1] : .13) + .002;
// Restored physical podium reflection in addition to the planar floor.
displayTop.add(sheen);
const atmosphere=architectureOnly?null:createPodiumSmoke(origin,hero,compactGPU);if(!hero&&!focus){centralStage.scale.setScalar(.001);centralFins.visible=false;centralHalo.visible=false;liquidBounce.visible=false;}
const setLighting=lightDirector({M,scene,renderer,ambient,sun,accent,architecture,orbits});
if(cpu){
  studioPreview(M)(scene);
  floorReflection.visible=false;
  renderer.shadowMap.enabled=false;
  // Run the real, interactive 3D geometry with the cheaper studio shaders.
  sheen.visible=false;
}
let collectionNormalZ=11.6;const projected=new T.Vector3(),cameraBase=new T.Vector3(),lookBase=new T.Vector3(),pointer={x:0,y:0};let bufferKey='';function resize(){const w=host.clientWidth,h=host.clientHeight;if(!w||!h)return;mobile=innerWidth<850||w/h<.85;const ratio=(cpu?Math.min(1,Math.sqrt(770000/(w*h))):testing?Math.min(1.5,devicePixelRatio||1):budgetRatio(w,h))*(mobile?Math.max(.82,settings.resolution):settings.resolution),key=w+'x'+h+'@'+ratio;if(key!==bufferKey){bufferKey=key;if(typeof renderer.setDrawingBufferSize==='function')renderer.setDrawingBufferSize(w,h,ratio);else{renderer.setPixelRatio(ratio);renderer.setSize(w,h,false);}}camera.aspect=w/h;camera.fov=(hero?(mobile?41:36):(mobile?41:39))+settings.fovOffset;camera.updateProjectionMatrix();needsClearance=true;origin.position.x=hero?(mobile?0:Math.min(2,camera.aspect*1.04)):0;for(const m of Object.values(M)){const u=m.userData?.calibration;if(u){u.gallerySpillCenter.value.set(origin.position.x,.035,hero?0:1.68);u.gallerySpillRadius.value=hero?2.55:2.06;u.gallerySide.value=hero?0:1;}}cameraBase.set(0,hero?2.5:mobile?3.03:2.53,hero?mobile?Math.max(9.7,4.36/camera.aspect):Math.max(9.8,9.8/camera.aspect):mobile?Math.max(9.65,5.25/camera.aspect):Math.max(10.85,13.85/camera.aspect));collectionNormalZ=cameraBase.z;if(!hero&&!focus&&!architectureOnly)cameraBase.z=Math.max(collectionNormalZ,(mobile?10.95:13.85)/camera.aspect);lookBase.set(0,hero?(mobile?2.00:2.01):mobile?1.64:1.76,0);if(architectureOnly){const v=params.get('view');if(v==='window'){cameraBase.set(-1.8,3.8,-.4);lookBase.set(-3,3.8,-6.9);}if(v==='ceiling'){cameraBase.set(-1,4.4,1.2);lookBase.set(-3.2,6.7,-5.4);}if(v==='leftwall'){cameraBase.set(-1.5,2.8,4.5);lookBase.set(-4.7,2.5,-3.1);}if(v==='rightwall'){cameraBase.set(1.5,3.4,4.5);lookBase.set(5,3.0,-3.1);}if(v==='ellipse'){cameraBase.set(0,4.3,4);lookBase.set(0,4.35,-2.7);}if(v==='finleft'||v==='finright'){const s=v==='finleft'?-1:1;cameraBase.set(s*2.7,2.4,3.8);lookBase.set(s*1.6,2.2,.6);}if(v==='marble'){cameraBase.set(origin.position.x+1.6,.95,3.1);lookBase.set(origin.position.x,.27,0);}if(v==='metal'){cameraBase.set(origin.position.x+1.4,2.9,4.2);lookBase.set(origin.position.x+1.5,2.5,0);}if(v==='veil'){cameraBase.set(-3.5,3.0,4.3);lookBase.set(-5.0,3.2,1.7);}if(v==='floor'){cameraBase.set(origin.position.x,.48,6.2);lookBase.set(origin.position.x,1.4,0);}if(v==='side'){cameraBase.set(6.7,3.2,8.2);lookBase.set(origin.position.x,2.2,0);}}cameraBase.x+=settings.cameraOffset.x;cameraBase.y+=settings.cameraOffset.y;cameraBase.z+=settings.cameraOffset.z;lookBase.x+=settings.lookOffset.x;lookBase.y+=settings.lookOffset.y;lookBase.z+=settings.lookOffset.z;camera.position.copy(cameraBase);camera.lookAt(lookBase);wake();}
let resizeTimer;const queueResize=()=>{clearTimeout(resizeTimer);resizeTimer=setTimeout(resize,100)};if('ResizeObserver'in window)new ResizeObserver(queueResize).observe(host);else addEventListener('resize',queueResize,{passive:true});function showLive(){ready=true;verificationFrames=0;if(!hero&&galleryEngaged)interactionUntil=performance.now()+3500;wake();}
let verificationFrames=0,interactionUntil=0;function activeView(){return !stage.closest('.overlap-covered')&&(visible||(!hero&&performance.now()<interactionUntil));}function wake(){if(!frame&&!failed&&activeView()&&!document.hidden&&(!params.has('verify')||verificationFrames<1))frame=requestAnimationFrame(tick);}
function target(i){const p=products[i];if(!mobile){let x=(i-2)*1.95;if(!focus)return {x,y:0,z:0,scale:1,open:0};if(focus===p.key)return {x:0,y:.36,z:1.68,scale:1.43,open:1};const others=products.filter(x=>x.key!==focus),j=others.indexOf(p);return {x:[-4.8,-2.7,2.7,4.8][j],y:0,z:-1.72,scale:.94,open:0};}
if(!focus){return {x:(i-2)*1.65,y:0,z:0,scale:.88,open:0};}
if(focus===p.key)return {x:0,y:.36,z:1.8,scale:1.30,open:1};const others=products.filter(x=>x.key!==focus),j=others.indexOf(p);return {x:[-2.12,-1.13,1.13,2.12][j],y:2.15,z:-1.5,scale:.66,open:0};}
let reflectUntil=0;
const lerp=(a,b,k)=>a+(b-a)*k;
function clearance(item,tilt,yaw){const reach=Math.abs(Math.cos(yaw))*item.halfDepth+Math.abs(Math.sin(yaw))*item.halfWidth;return Math.max(0,Math.abs(Math.cos(tilt))*item.height*.5+Math.abs(Math.sin(tilt))*reach-item.height*.5);}
function pose(dt){const k=reduced.matches||testing?1:1-Math.exp(-dt*5.2);const previousAngle=angle, previousPitch=pitch;
const rotationBlend=drag?.active ? 1 : k;
angle=lerp(angle,angleTarget,rotationBlend);pitch=lerp(pitch,pitchTarget,rotationBlend);
floorReflection.userData.productMoving=!!drag?.active || spin>0 || Math.abs(angle-previousAngle)+Math.abs(pitch-previousPitch)>.0001 || clock<reflectUntil;
if(floorReflection.userData.productMoving) renderer.shadowMap.needsUpdate=true;
const foot=M.stone.userData.footprint.value;
foot.set(origin.position.x,hero ? 0 : centralStage.position.z,hero ? (architectureOnly ? 0 : focus==='iris'?2.1:1.27) : (focus && !architectureOnly ? (focus==='iris'?1.9:1.1) : 0));
M.stone.userData.footprintYaw.value=angle;
if(bottleFoot){const item=items.get(focus);const reach=item?Math.abs(Math.cos(angle))*item.halfWidth+Math.abs(Math.sin(angle))*item.halfDepth:.55;const soft=Math.min(.25,Math.abs(pitch)*.7);bottleFoot.scale.x=.75+reach*.35+soft;bottleFoot.scale.y=.58+soft;bottleFoot.material.opacity=(hero||focus)?(hero?.87:.98):0;if(castFoot){castFoot.material.opacity=(hero||focus)?(hero?.42:.57):0;castFoot.scale.x=1.1+soft;castFoot.scale.y=.42+soft;}}
if(hero){for(const [key,item] of items){item.pivot.visible=key===focus;if(item.pivot.visible){if(!reduced.matches&&!drag&&spin>0){const step=Math.min(spin,dt*(1.9+3.1*Math.sin(spin*.5)));angleTarget+=step;spin-=step;}item.pivot.position.set(0,.45+item.height*.5+.009+clearance(item,pitch,angle)+(drag?.active?.045:0),0);item.pivot.rotation.set(pitch,angle,0);}}}
else{if(centralStage){const show=focus?1:.001;centralStage.scale.setScalar(lerp(centralStage.scale.x,show,k));centralStage.position.z=mobile?1.8:1.68;centralFins.visible=!!focus;centralHalo.visible=!!focus;for(const mount of centralFins.children)mount.children[0].scale.y=mobile?.70:1;
 if(!reduced.matches&&!settings.motionPaused&&focus&&galleryEngaged){
   centralFins.children[0].rotation.y+=dt*.085;
   centralFins.children[1].rotation.y-=dt*.065;
 }
 if(liquidBounce){liquidBounce.visible=!!focus;if(focus){liquidBounce.color.set(byKey(focus).tone);liquidBounce.position.z=centralStage.position.z-.53;liquidBounce.intensity=lerp(liquidBounce.intensity,focus==='galet'||focus==='rose'?1.46:.56,k);}}}parts.forEach((part,i)=>{const a=target(i),p=products[i],item=items.get(p.key);part.g.position.x=lerp(part.g.position.x,a.x,k);part.g.position.y=lerp(part.g.position.y,a.y,k);part.g.position.z=lerp(part.g.position.z,a.z,k);part.g.scale.setScalar(lerp(part.g.scale.x,a.scale,k));part.support.visible=mobile&&part.g.position.y>.7;part.contactShadow.visible=part.g.position.y<.10;part.support.scale.y=Math.max(.01,part.g.position.y/(2.18*part.g.scale.y));part.support.position.y=-2.18*part.support.scale.y;part.panel.position.x=lerp(part.panel.position.x,a.open?-.53:0,k);part.panel.rotation.y=lerp(part.panel.rotation.y,a.open?-.42:0,k);part.fin.position.x=lerp(part.fin.position.x,a.open?.98:.56,k);part.fin.rotation.y=lerp(part.fin.rotation.y,a.open?.53:0,k);part.panel.scale.y=lerp(part.panel.scale.y,(a.open?.8:.93)*(part.panel.userData.heightScale||1),k);part.panel.visible=!a.open&&!focus;part.fin.visible=false;part.plinth.visible=!a.open;part.top.visible=!a.open;part.plinth.scale.y=lerp(part.plinth.scale.y,a.open?.58:1,k);part.top.position.y=lerp(part.top.position.y,a.open?.348:.60,k);part.attachment.position.y=a.open?0:part.top.position.y+.075;const dl=displayLights[i];if(dl){dl.position.x=part.g.position.x+origin.position.x;dl.position.z=part.g.position.z+1.4;dl.target.position.set(part.g.position.x+origin.position.x,part.g.position.y+1.25,part.g.position.z);dl.intensity=lerp(dl.intensity,(dl.userData.baseIntensity||0)*(a.open?1.15:1.08),k);}if(item){const focused=p.key===focus;const lift=focused?.008+clearance(item,pitch,angle)+(drag?.active?.045:0):.008;const minimum=focused?Math.max(0,(.365-part.g.position.y)/Math.max(.01,part.g.scale.y)):part.attachment.position.y;const y=minimum+item.height*.5+lift;item.pivot.position.y=Math.max(y,lerp(item.pivot.position.y,y,k));item.pivot.rotation.y=focused ? angle : lerp(item.pivot.rotation.y,p.rest,k);item.pivot.rotation.x=focused ? pitch : lerp(item.pivot.rotation.x,0,k);if(focused&&spin>0&&!drag&&!reduced.matches){const step=Math.min(spin,dt*(1.9+3.1*Math.sin(spin*.5)));angleTarget+=step;spin-=step;}}});}
if(!hero){for(const m of Object.values(M)){const u=m.userData?.calibration;if(!u)continue;parts.forEach((part,i)=>{const a=target(i),v=u.galleryOcclusionPoints.value[i];if(a.open||part.g.position.y>.25)v.set(100,100,0);else v.set(part.g.position.x+origin.position.x,part.g.position.z,part.g.scale.x);});}}for(const item of items.values()){if(!item.pivot.visible)continue;const yaw=item.pivot.rotation.y,tilt=item.pivot.rotation.x;updateSurface(item.surface,item.product.fluidMotion,(yaw-item.lastAngle)/dt,(tilt-item.lastPitch)/dt,tilt,dt,clock);item.lastAngle=yaw;item.lastPitch=tilt;}}
// Test actual GLB world bounds, conservatively including its full yaw envelope.
// Fixed swept ellipses: no runtime vertex mutation, even when switching products.
const motionAxis=new T.Vector3(0,0,1);let motionReady=false,motionPhase=0;
function prepareRingMotion(){if(!hero)return;orbits.forEach((o,i)=>{const u=o.userData;u.motionRest=o.quaternion.clone();u.motionDelta=o.quaternion.clone();u.motionSpeed=u.motionSpeed??[.07,-.06,.08][i];u.motionPhase=u.motionPhase??[0,35,70][i];u.motionLimit=u.motionLimit??5.7;u.safeAngle=.10;});motionReady=true;}
function animateRings(dt){if(!hero||!motionReady||reduced.matches||settings.motionPaused)return;motionPhase=testing?Number(params.get('phase')||0):motionPhase+dt*1.50;const angles=[];for(const o of orbits){const u=o.userData,limit=Math.min(.10,u.motionLimit*Math.PI/180),ang=limit*Math.sin(motionPhase*u.motionSpeed/Math.max(.02,limit)+u.motionPhase*Math.PI/180);o.quaternion.copy(u.motionRest).multiply(u.motionDelta.setFromAxisAngle(motionAxis,ang));angles.push(ang);}window.__templeRingMotion={angles,phase:motionPhase,mode:'rigid-ellipse',maxAngle:.10};}
function checkRibbonClearance(){if(!hero||!needsClearance)return;needsClearance=false;if(!motionReady)prepareRingMotion();}
function labels(){
 if(hero)return;
 const w=host.clientWidth,h=host.clientHeight;
 for(const [i,p] of products.entries()){
   const b=parts[i].button,item=items.get(p.key);
   if(!b||!item)continue;
   projected.set(0,0,0);item.pivot.localToWorld(projected);projected.project(camera);
   const cx=(projected.x*.5+.5)*w,cy=(.5-projected.y*.5)*h;
   projected.set(0,item.height*.5,0);item.pivot.localToWorld(projected);projected.project(camera);
   const height=Math.abs(cy-(.5-projected.y*.5)*h)*2;
   b.style.left=cx+'px';b.style.top=cy+'px';
   b.style.height=Math.max(42,height)+'px';b.style.width=Math.max(36,height*(p.key==='iris'?1.25:.43))+'px';
   b.hidden=cx<0||cx>w||cy<0||cy>h;
   b.style.pointerEvents=p.key===focus&&!panel.hidden?'none':'auto';
 }
}
function tick(t){frame=0;if(!activeView()||failed||document.hidden)return;if(!ready){return;}if(!testing&&last&&!drag?.active&&t-last<(cpu?70:compactGPU?30:14)){wake();return;}const dt=last?Math.max(.001,Math.min(.12,(t-last)/1000||.016)):.016;last=t;clock+=dt;if(!testing&&compactGPU&&stage.classList.contains('live')){const r=stage.getBoundingClientRect(),mid=innerHeight*.5;const onscreen=Math.max(0,Math.min(innerHeight,r.bottom)-Math.max(0,r.top));const inactive=onscreen<1;if(inactive&&!drag&&spin<=0&&clock>=reflectUntil&&performance.now()>=interactionUntil&&!settings.captureReference&&!settings.referenceFrame){return;}}if(!testing&&!reduced.matches&&clock-(settings.lastShadow||-10)>(compactGPU?.32:.18)){renderer.shadowMap.needsUpdate=true;settings.lastShadow=clock;}
 sculpture.animateMaterials(reduced.matches?0:clock);if(!reduced.matches){sweep.intensity=(sweep.userData.baseIntensity||0)*(1+.03*Math.sin(clock*.42));camera.position.x=lerp(camera.position.x,cameraBase.x+pointer.x*.10,.06);camera.position.y=lerp(camera.position.y,cameraBase.y+pointer.y*.065,.06);camera.lookAt(lookBase);}pose(dt);if(!hero&&!architectureOnly){const distance=Math.max(collectionNormalZ+(settings.cameraOffset.z||0),focus?0:(mobile?10.95:13.85)/camera.aspect+(settings.cameraOffset.z||0));camera.position.z=lerp(camera.position.z,distance,reduced.matches||testing?1:1-Math.exp(-dt*3.4));camera.lookAt(lookBase);}atmosphere?.update(clock,camera,focus,reduced.matches||settings.motionPaused);checkRibbonClearance();animateRings(dt);try{const counts=pipeline.render(scene,camera);if(settings.referenceFrame)updateReferenceFrame(renderer,settings.referenceFrame);if(settings.captureReference){captureReference(renderer,settings.captureReference);settings.captureReference=null;}const firstFrame=!stage.classList.contains('live');stage.classList.add('live');status.hidden=true;window.__showroomLoading?.ready(type);if(hero&&firstFrame&&!testing&&!architectureOnly&&!galleryScene&&!compactGPU){const warm=()=>{if(!galleryScene&&document.querySelector('#collection-stage').getBoundingClientRect().top<innerHeight*2.5)ensureGallery()};if('requestIdleCallback'in window)requestIdleCallback(warm,{timeout:1600});else setTimeout(warm,350);}window.__templeLastFrame=window.__templeLastFrame||{};window.__templeLastFrame[type]={calls:counts.calls,triangles:counts.triangles,time:performance.now(),hdr:pipeline.supported,pixelRatio:renderer.getPixelRatio(),compactGPU,renderedKey:focus&&items.get(focus)?.pivot.visible?focus:null,frames:(window.__templeLastFrame[type]?.frames||0)+1};}catch(e){if(pipeline.supported){console.warn('HDR pipeline fallback',e);pipeline={supported:false,render:(s,c)=>{renderer.render(s,c);return {...renderer.info.render};}};settings.hdrPipeline=false;wake();return;}renderError(e);return;}if(testing)verificationFrames++;labels();if(testing){try{const image=renderer.domElement.toDataURL('image/png');if(image.length<100)throw Error('Empty frame');window.__templeCapturedFrame=window.__templeCapturedFrame||{};window.__templeCapturedFrame[type]=image;}catch(e){console.error('Temple verification capture failed',e);}}if(!reduced.matches||drag||clock<reflectUntil||settings.captureReference)wake();}
function select(key,opening=true){verificationFrames=0;focus=key;if(!hero&&opening)galleryEngaged=!!key;if(!hero){interactionUntil=performance.now()+3500;last=0;}reflectUntil=clock+1.5;renderer.shadowMap.needsUpdate=true;angle=angleTarget=0;pitch=pitchTarget=0;spin=opening&&key&&!reduced.matches?Math.PI*2:0;if(architectureOnly){showLive();wake();return;}for(const m of Object.values(M)){
 const optical=m.userData.bottleReflection;
 if(optical){optical.color.value.set(key?byKey(key).tone:'#ffffff');optical.strength.value=key?1:0;}}
 if(key)accent.color.set(byKey(key).tone);else accent.color.set('#fff5df');accent.intensity=key?(5):(4);if(heroAmber){heroAmber.visible=!!key;if(key){heroAmber.color.set(byKey(key).tone);heroAmber.intensity=key==='galet'||key==='rose'?1.5:.48;}}if(hero){setLighting(heroLook());const token=++heroLoad;if(items.has(key)){for(const [k,item] of items)item.pivot.visible=k===key;showLive();}else{stage.classList.remove('live');ready=false;if(!pendingModels.has(key)){const task=load(byKey(key),renderer,key==='iris'?1.93:3.28).then(item=>{if(!items.has(key)){item.pivot.visible=focus===key;items.set(key,item);origin.add(item.pivot);}return items.get(key);});pendingModels.set(key,task);task.then(()=>pendingModels.delete(key),()=>pendingModels.delete(key));}pendingModels.get(key).then(item=>{if(failed)return;if(token===heroLoad||focus===key){for(const [k,v] of items)v.pivot.visible=k===focus;showLive();}}).catch(e=>{if(token!==heroLoad)return;status.hidden=false;status.textContent='3D product unavailable · tap to retry';status.onclick=()=>location.reload();console.warn('Hero model fallback',e);window.__showroomLoading?.fail('hero');});}}wake();}
if(!hero){for(const [i,p] of products.entries()){const b=btn(p.name,()=>choose(p));b.setAttribute('aria-label','Select '+p.name);b.dataset.key=p.key;parts[i].button=b;$('#hotspots').append(b);const t=target(i);parts[i].g.position.set(t.x,t.y,t.z);parts[i].g.scale.setScalar(t.scale);}if(architectureOnly){showLive();mark();}else Promise.all(products.map((p,i)=>load(p,renderer,p.key==='iris'?1.135:2.02,true).then(item=>{items.set(p.key,item);parts[i].g.add(item.pivot);item.pivot.position.y=.73+item.height*.5;}))).then(()=>{showLive();mark();}).catch(e=>{status.hidden=false;status.textContent='3D products unavailable · tap to retry';status.onclick=()=>location.reload();console.warn('Collection model fallback',e);window.__showroomLoading?.fail('collection');});}else select(focus,false);
let pointerRect=null;function capturePointer(id){try{renderer.domElement.setPointerCapture?.(id)}catch{}}renderer.domElement.addEventListener('pointermove',e=>{pointerRect=host.getBoundingClientRect();const r=pointerRect;if(!r.width||!r.height)return;pointer.x=((e.clientX-r.left)/r.width-.5)*2;pointer.y=(.5-(e.clientY-r.top)/r.height)*2;},{passive:true});renderer.domElement.addEventListener('pointerleave',()=>{pointer.x=pointer.y=0;});renderer.domElement.addEventListener('pointerdown',e=>{if(!e.isPrimary||e.button!==0||(!hero&&!focus))return;drag={id:e.pointerId,x:e.clientX,y:e.clientY,a:angleTarget,p:pitchTarget,active:e.pointerType==='mouse'};if(drag.active)capturePointer(e.pointerId);spin=0;});renderer.domElement.addEventListener('pointermove',e=>{if(!drag||e.pointerId!==drag.id)return;const dx=e.clientX-drag.x,dy=e.clientY-drag.y;if(!drag.active&&Math.abs(dx)>Math.abs(dy)+7){drag.active=true;capturePointer(e.pointerId);}if(!drag.active)return;angleTarget=drag.a+dx*.012;pitchTarget=Math.max(-.35,Math.min(.35,drag.p+dy*.006));wake();});for(const type of ['pointerup','pointercancel','lostpointercapture'])renderer.domElement.addEventListener(type,()=>{drag=null;pitchTarget=0;});renderer.domElement.addEventListener('webglcontextlost',e=>{e.preventDefault();renderError('WebGL context lost');if(frame)cancelAnimationFrame(frame);frame=0;});renderer.domElement.addEventListener('webglcontextrestored',()=>{failed=false;bufferKey='';renderer.shadowMap.needsUpdate=true;status.hidden=false;status.classList.remove('render-error');status.onclick=null;status.textContent='Restoring interactive 3D';resize();wake();});new IntersectionObserver(es=>{visible=es[0].isIntersecting;if(visible){last=0;wake();}},{rootMargin:'0px',threshold:0}).observe(stage);document.addEventListener('visibilitychange',()=>{if(document.hidden){if(frame)cancelAnimationFrame(frame);frame=0}else{last=0;wake()}});window.addEventListener('pageshow',()=>{last=0;resize();wake()});document.addEventListener('showroom-overlap-visibility',e=>{if(e.detail.section.contains(stage)&&!e.detail.covered){last=0;wake()}});resize();if(document.body.classList.contains('show-calibration'))registerCalibration(type,{renderer,scene,M,ambient,lights,floor:floorReflection,orbits,parts,podiums,centralFins,contactMeshes,wake,resize,settings,rebuildMotion:()=>{motionReady=false;needsClearance=true;},});window.__inspiredTemples=window.__inspiredTemples||{};window.__inspiredTemples[type]={renderer,scene,camera,ready:()=>ready&&stage.classList.contains('live'),settings,materials:M,floor:floorReflection};const diagnostic=params.get('diag');if(diagnostic){if(diagnostic==='no-bloom'||diagnostic==='spill'||diagnostic==='no-spill')settings.bloomStrength=0;if(diagnostic==='reflection')settings.debugOutput='reflection';for(const m of Object.values(M)){const u=m.userData?.calibration;if(u){if(diagnostic==='albedo')u.galleryAlbedo.value=1;if(diagnostic==='no-spill')u.gallerySpill.value=0;if(diagnostic==='no-indirect')u.galleryIndirect.value=0;}}if(diagnostic==='emission'){for(const l of lights)l.visible=false;ambient.intensity=0;scene.environmentIntensity=0;for(const m of Object.values(M))if(m.userData?.calibration){m.userData.calibration.galleryIndirect.value=0;m.userData.calibration.gallerySpill.value=0;}}}referenceTools(type,{renderer,scene,camera,host,settings,wake,materials:M,resize});return {select,turn(){
    if(reduced.matches){angleTarget+=Math.PI/2;}else spin=Math.PI*2;
    pitchTarget=0;verificationFrames=0;wake();
  }};}
function startHero(){
  if(heroScene)return;
  try {heroScene=createScene('hero');}
  catch(e){console.warn('Hero uses image fallback',e);window.__showroomLoading?.fail('hero');}
}
if((!architectureOnly&&!testing)||inspectionScene==='hero'){
 const start=new IntersectionObserver(es=>{
   if(es.some(e=>e.isIntersecting)){start.disconnect();requestAnimationFrame(()=>requestAnimationFrame(startHero));}
 },{rootMargin:'160px'});
 start.observe($('#hero-stage'));
}
function ensureGallery(){if(galleryScene)return galleryScene;try{galleryScene=createScene('collection');if(pendingGallerySpin){galleryScene.select(galleryFocus,true);pendingGallerySpin=false;}return galleryScene;}catch(e){console.warn('Gallery uses image fallback',e);window.__showroomLoading?.fail('collection');}}
if((!architectureOnly&&!testing)||inspectionScene==='collection'){const observer=new IntersectionObserver(es=>{if(es.some(e=>e.isIntersecting)){observer.disconnect();requestAnimationFrame(()=>ensureGallery());}},{rootMargin:'650px'});observer.observe($('#collection-stage'));for(const event of ['pointerdown','focusin'])$('#collection').addEventListener(event,()=>ensureGallery(),{passive:true});}

