import * as T from './three-showroom.js?v=9.1';
import {marbleMaps} from './temple-textures.js?v=10.2';
const PI=Math.PI,TAU=PI*2;
function geom(p,uv,idx){const g=new T.BufferGeometry(),A=T.BufferAttribute;g.setAttribute('position',new A(new Float32Array(p),3));g.setAttribute('uv',new A(new Float32Array(uv),2));g.deleteAttribute('normal');g.setIndex(idx);g.computeVertexNormals();const normals=g.attributes.normal;for(let i=0;i<normals.count;i++){if(Math.hypot(normals.getX(i),normals.getY(i),normals.getZ(i))<.1)normals.setXYZ(i,0,1,0);}g.computeBoundingBox();g.computeBoundingSphere();return g;}
function mesh(g,m,shadow=true){const o=new T.Mesh(g,m);o.castShadow=shadow;o.receiveShadow=shadow;return o;}
function box(w,h,d,m,x=0,y=0,z=0){const o=mesh(new T.BoxGeometry(w,h,d),m);o.position.set(x,y,z);return o;}
function physical(c,r,metal=0){return new T.MeshPhysicalMaterial({color:c,roughness:r,metalness:metal,side:T.DoubleSide,ior:1.5});}
const light=(c)=>new T.MeshBasicMaterial({color:new T.Color(c),toneMapped:false,side:T.DoubleSide});
const noise='varying vec3 gw; varying vec2 gu; float gh(vec3 p){p=fract(p*.1031);p+=dot(p,p.yzx+33.33);return fract((p.x+p.y)*p.z);} float gn(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(mix(gh(i),gh(i+vec3(1,0,0)),f.x),mix(gh(i+vec3(0,1,0)),gh(i+vec3(1,1,0)),f.x),f.y),mix(mix(gh(i+vec3(0,0,1)),gh(i+vec3(1,0,1)),f.x),mix(gh(i+vec3(0,1,1)),gh(i+vec3(1,1,1)),f.x),f.y),f.z);} float gf(vec3 p){return gn(p)*.54+gn(p*2.03)*.27+gn(p*4.11)*.13+gn(p*8.15)*.06;}';

const timeUniform={value:0};
const uniform=(value)=>({value});
export function animateMaterials(t){timeUniform.value=t;}
const texCache=new Map();
function microTexture(kind){
  if(texCache.has(kind))return texCache.get(kind);
  if(typeof document==='undefined')return null;
  const c=document.createElement('canvas');const N=typeof innerWidth!=='undefined'&&innerWidth>=850?1024:512;c.width=c.height=N;const ctx=c.getContext('2d'),im=ctx.createImageData(N,N);
  let seed=91021;const rand=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;};
  const rows=Array.from({length:N},()=>rand()),cols=Array.from({length:N},()=>rand());
  for(let y=0;y<N;y++)for(let x=0;x<N;x++){
    let v;if(kind==='metal')v=128+38*(rows[y]-.5)+10*Math.sin(y*1.7)+5*(rand()-.5);
    else if(kind==='fabric')v=128+18*Math.sin(x*2.7)*Math.sin(y*2.8)+15*(rand()-.5);
    else v=128+15*(rand()-.5)+8*Math.sin(x*.31+Math.sin(y*.19));
    const i=(y*N+x)*4;im.data[i]=im.data[i+1]=im.data[i+2]=Math.max(0,Math.min(255,v));im.data[i+3]=255;
  }
  ctx.putImageData(im,0,0);const tex=new T.CanvasTexture(c);tex.anisotropy=8;texCache.set(kind,tex);return tex;
}
function surface(kind,c,r,metal=0){
  const m=physical(c,r,metal);const maps=(kind==='marble'||kind==='floor')?marbleMaps():null;if(maps){m.map=maps.color;m.roughnessMap=maps.roughness;m.normalMap=maps.normal;m.normalScale.set(.10,.10);}const u={galleryVeins:uniform(1),galleryTexture:uniform(1),galleryAtmosphere:uniform(.006),galleryClothMotion:uniform(1),galleryClothSpeed:uniform(1),galleryEnv:uniform(1),galleryMineral:uniform(1),galleryRoughnessVariation:uniform(.045),gallerySilkBack:uniform(1),gallerySpill:uniform(1),gallerySpillRadius:uniform(2.3),gallerySpillCenter:uniform(new T.Vector3()),gallerySpillColor:uniform(new T.Color('#ffe4bd')),galleryContact:uniform(1),galleryDaylight:uniform(1),gallerySide:uniform(0),galleryOcclusionPoints:uniform(Array.from({length:5},()=>new T.Vector3(100,100,0)))};m.userData.calibration=u;m.customProgramCacheKey=()=> 'inspired-materials-v102-'+kind;
  const bump=microTexture(kind==='metal'?'metal':kind==='fabric'?'fabric':'stone');
  if(bump){m.bumpMap=bump;m.bumpScale=kind==='metal'?.0025:kind==='fabric'?.012:kind==='satin'?.0035:.004;}
  if(kind==='fabric'){m.transparent=true;m.opacity=.92;m.depthWrite=false;m.forceSinglePass=true;m.sheen=.95;m.sheenColor.set('#fff5e7');m.sheenRoughness=.38;m.ior=1.46;m.anisotropy=.35;}
  m.onBeforeCompile=s=>{
    s.uniforms.galleryClock=timeUniform;Object.assign(s.uniforms,u);
    s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nvarying vec3 gw; varying vec2 gu; uniform float galleryClock; uniform float galleryClothMotion; uniform float galleryClothSpeed;').replace('#include <begin_vertex>','#include <begin_vertex>\n'+(kind==='fabric'?'transformed.z+=sin(position.x*1.9+galleryClock*.503*galleryClothSpeed)*uv.y*uv.y*.025*galleryClothMotion; transformed.x+=cos(position.x*.83+galleryClock*1.068*galleryClothSpeed)*uv.y*uv.y*.008*galleryClothMotion; ':'')+'gw=(modelMatrix*vec4(transformed,1.)).xyz; gu=uv;');
    if(kind==='fabric')s.vertexShader=s.vertexShader.replace('#include <beginnormal_vertex>','#include <beginnormal_vertex>\nobjectNormal=normalize(objectNormal+vec3(-cos(position.x*1.9+galleryClock*.503*galleryClothSpeed)*1.9*uv.y*uv.y*.025*galleryClothMotion*objectNormal.z,0.,0.));');
    s.fragmentShader=s.fragmentShader.replace('#include <common>','#include <common>\n'+noise+'\nuniform float galleryClock; uniform float galleryVeins; uniform float galleryTexture; uniform float galleryAtmosphere; uniform float galleryEnv,galleryMineral,galleryRoughnessVariation,gallerySilkBack,gallerySpill,gallerySpillRadius; uniform vec3 gallerySpillCenter,gallerySpillColor; uniform float galleryContact,galleryDaylight,gallerySide; uniform vec3 galleryOcclusionPoints[5];');
    if(kind==='marble'||kind==='floor'){
      if(maps){s.uniforms.galleryStoneColor={value:maps.color};s.uniforms.galleryStoneRough={value:maps.roughness};s.fragmentShader=s.fragmentShader.replace('#include <common>','#include <common>\nuniform sampler2D galleryStoneColor,galleryStoneRough;').replace('#include <map_fragment>','vec3 tw=pow(abs(normalize(cross(dFdx(gw),dFdy(gw)))),vec3(5.));tw/=max(.001,tw.x+tw.y+tw.z);vec3 tc=texture2D(galleryStoneColor,gw.yz*.23*galleryTexture).rgb*tw.x+texture2D(galleryStoneColor,gw.xz*.23*galleryTexture).rgb*tw.y+texture2D(galleryStoneColor,gw.xy*.23*galleryTexture).rgb*tw.z;diffuseColor.rgb*=mix(vec3(1.),tc,.46);');}
      s.fragmentShader=s.fragmentShader.replace('#include <color_fragment>','#include <color_fragment>\nvec3 p=gw*0.88*galleryTexture; float cloud=gf(p*1.15); float turbulence=gf(p*2.9+vec3(cloud*3.2)); float phase=p.x*.33+p.z*.54+p.y*.19+(cloud-.5)*2.1+(turbulence-.5)*.63; float core=abs(sin(phase*5.4)); float fine=(1.-smoothstep(.015,.095,core))*smoothstep(.30,.66,turbulence); float branch=abs(sin(phase*10.8+.28+gf(p*5.0)*.62)); float hair=(1.-smoothstep(.008,.045,branch))*smoothstep(.38,.72,cloud)*.30; float smoky=(1.-smoothstep(.03,.38,core))*smoothstep(.35,.68,cloud)*.14; vec3 whiteStone=mix(vec3(1.),mix(vec3(.82,.80,.77),vec3(1.02,1.01,1.),smoothstep(.15,.83,cloud)),galleryMineral); vec3 veinColor=mix(vec3(.47,.43,.40),vec3(.73,.69,.65),turbulence); diffuseColor.rgb*=mix(whiteStone,veinColor,min(.65,(fine*.55+hair*.95+smoky)*galleryVeins));')
      .replace('#include <roughnessmap_fragment>','#include <roughnessmap_fragment>\nroughnessFactor=clamp(roughnessFactor+(gf(gw*4.)-.5)*.085,.08,.36);');
      if(maps)s.fragmentShader=s.fragmentShader.replace('#include <roughnessmap_fragment>','float roughnessFactor=roughness;vec2 st=gw.xz*.23*galleryTexture;float tr=texture2D(galleryStoneRough,gw.yz*.23*galleryTexture).g*tw.x+texture2D(galleryStoneRough,st).g*tw.y+texture2D(galleryStoneRough,gw.xy*.23*galleryTexture).g*tw.z;roughnessFactor=clamp(roughnessFactor+(tr-.5)*galleryRoughnessVariation*2.,.08,.8);');
    }else if(kind==='metal'){
      s.fragmentShader=s.fragmentShader.replace('#include <color_fragment>','#include <color_fragment>\nfloat brush=gn(vec3(gu.x*14.,gu.y*890.,1.)); float band=gn(vec3(gu.x*4.,gu.y*180.,1.)); diffuseColor.rgb*=.91+brush*.11+band*.055;')
      .replace('#include <roughnessmap_fragment>','#include <roughnessmap_fragment>\nfloat brushR=gn(vec3(gu.x*7.,gu.y*640.,0.)); roughnessFactor=clamp(roughnessFactor+(brushR-.5)*.105,.075,.32);');
    }else if(kind==='satin'){s.fragmentShader=s.fragmentShader.replace('#include <color_fragment>','#include <color_fragment>\nfloat mineral=gn(gw*9.); diffuseColor.rgb*=.985+.025*mineral;').replace('#include <roughnessmap_fragment>','#include <roughnessmap_fragment>\nroughnessFactor=clamp(roughnessFactor+(gn(gw*14.)-.5)*galleryRoughnessVariation*2.,.09,.5);');
    }else if(kind==='fabric'){
      s.fragmentShader=s.fragmentShader.replace('#include <color_fragment>','#include <color_fragment>\nfloat weave=sin(gu.x*1100.)*sin(gu.y*1150.); float folds=.5+.5*sin(gu.x*50.+gu.y*.65); diffuseColor.rgb*=(.76+.24*folds)+.022*weave+.018*gn(gw*23.); diffuseColor.a*=.84+folds*.15;');
    }else{
      s.fragmentShader=s.fragmentShader.replace('#include <color_fragment>','#include <color_fragment>\nfloat fineGrain=gn(gw*39.); float broadGrain=gf(gw*.9); diffuseColor.rgb*=.965+.022*fineGrain+.025*broadGrain;');
    }
    // Environment multipliers act on reflected IBL, not on all outgoing light.
    s.fragmentShader=s.fragmentShader.replace('#include <lights_fragment_maps>','#include <lights_fragment_maps>\n#ifdef USE_ENVMAP\n radiance*=galleryEnv; iblIrradiance*=sqrt(max(0.,galleryEnv));\n #ifdef USE_CLEARCOAT\n clearcoatRadiance*=galleryEnv;\n #endif\n#endif');
    let finish='';
    // Analytic baked-irradiance approximation: local contact attenuation and broad daylight pools in world space.
    // Apply the occlusion to indirect lighting before the physical BRDF sum, preserving the key light.
    if(kind==='floor'||kind==='marble'||kind==='satin'||kind==='plaster')s.fragmentShader=s.fragmentShader.replace('#include <lights_fragment_end>','#include <lights_fragment_end>\nfloat galleryAO=1.; float distToStage=length(gw.xz-gallerySpillCenter.xz)-gallerySpillRadius; float nearFloor=exp(-max(0.,gw.y)*2.4); float stageAO=exp(-pow(max(0.,abs(distToStage)-.018)*3.9,2.))*nearFloor; galleryAO-=stageAO*.24; for(int i=0;i<5;i++){vec3 oc=galleryOcclusionPoints[i];vec2 q=abs(gw.xz-oc.xy)-vec2(oc.z*.72);float sd=length(max(q,0.))+min(max(q.x,q.y),0.);galleryAO-=.23*exp(-pow(abs(sd)*5.,2.))*nearFloor*step(.01,oc.z);} galleryAO=clamp(1.-(1.-galleryAO)*galleryContact,.42,1.); reflectedLight.indirectDiffuse*=galleryAO; reflectedLight.indirectSpecular*=mix(1.,galleryAO,.65);');
    if(kind!=='metal'){
      finish+='float distFade=smoothstep(3.,16.,max(0.,-gw.z)); float contact=mix(.62,1.,smoothstep(0.,.64,gw.y)); float bounce=.026*exp(-max(0.,gw.y)*1.25); outgoingLight=outgoingLight*contact+vec3(bounce*.95,bounce*.94,bounce*.92);';
      if(kind==='plaster'||kind==='marble')finish+='float windowGlow=exp(-pow((gw.x+4.0)*.28,2.)-pow((gw.y-3.1)*.26,2.)); float reveal=exp(-pow((gw.x-3.6)*.60,2.)); float recess=.78+.22*smoothstep(-10.,-4.,gw.z); outgoingLight*=mix(1.,recess,galleryDaylight*.65); outgoingLight+=galleryDaylight*(vec3(.115,.111,.105)*windowGlow+vec3(.046,.052,.063)*reveal); outgoingLight=mix(outgoingLight,vec3(.72,.70,.68),distFade*clamp(galleryAtmosphere*10.,0.,.15));';
      if(kind==='floor')finish+='float projectedWindow=exp(-pow((gw.x+.72*gw.z+3.1)*.66,2.))*exp(-pow((gw.z-1.6)*.19,2.));float secondWindow=exp(-pow((gw.x+.72*gw.z+.5)*.85,2.))*exp(-pow((gw.z-1.5)*.24,2.));outgoingLight+=galleryDaylight*vec3(.19,.178,.156)*(projectedWindow+secondWindow*.52);';
      if(kind==='fabric')finish+='float rim=pow(1.-abs(dot(normal,normalize(vViewPosition))),1.7); float back=.5+.5*dot(normal,normalize(vec3(-.6,.25,-.9))); outgoingLight+=gallerySilkBack*(vec3(.17,.16,.15)*rim+vec3(.095,.092,.087)*back);';
      if(kind==='floor'||kind==='marble')finish+='float ringDistance=abs(length(gw.xz-gallerySpillCenter.xz)-gallerySpillRadius); float stripFalloff=exp(-ringDistance*5.5)*exp(-abs(gw.y-gallerySpillCenter.y)*7.0); outgoingLight+=gallerySpillColor*stripFalloff*gallerySpill*.13;';
    }
    s.fragmentShader=s.fragmentShader.replace('#include <opaque_fragment>',finish+'\n#include <opaque_fragment>');
  };return m;
}
export function materials(){
 const p=(kind,color,r,coat,cr,metal=0,env=1)=>{const m=surface(kind,color,r,metal);m.clearcoat=coat;m.clearcoatRoughness=cr;m.specularIntensity=1;m.userData.calibration.galleryEnv.value=env;return m;};
 const M={stone:p('marble','#e9e4df',.20,.35,.12),stoneSide:p('marble','#e0d9d1',.24,.32,.13),floor:p('floor','#ded9d3',.21,.34,.14),ivory:p('marble','#f2eee9',.26,.24,.15),fin:p('satin','#ede7df',.23,.38,.14,0,1.15),wall:p('plaster','#e9e4df',.37,.14,.22),pale:p('marble','#f2eee9',.35,.10,.24),ring:p('satin','#e8e1d8',.22,.42,.13,0,1.12),ringInner:p('satin','#d8cfc4',.24,.25,.18,0,1.12),ringEdge:p('satin','#eee9e2',.17,.45,.10,0,1.18),metal:p('metal','#c8b598',.20,.10,.12,1,1.25),silver:p('metal','#d7c8b1',.12,.10,.10,1,1.35),fabric:surface('fabric','#f7f3ed',.45),lightBright:new T.MeshBasicMaterial({color:new T.Color('#ffe4bd').multiplyScalar(4.5),toneMapped:true,side:T.DoubleSide}),diffuser:new T.MeshPhysicalMaterial({color:'#fff3df',roughness:.38,ior:1.46,metalness:0,emissive:'#ffe4bd',emissiveIntensity:2.5,side:T.DoubleSide}),halo:new T.MeshBasicMaterial({color:'#fff1d2',transparent:true,opacity:.035,depthWrite:false,blending:2,toneMapped:true,side:T.DoubleSide})};
 M.metal.anisotropy=.65;M.silver.anisotropy=.30;M.floor.normalScale.set(.08,.08);M.stoneSide.normalScale.set(.12,.12);return M;
}
// Parallel frame for a planar ellipse: tangent, true ellipse normal and fixed binormal.
function band(rx,ry,width,depth,bevel,material,offset=0,steps=320){
 const p=[],uv=[],idx=[],N=steps,K=16,w=width/2,d=depth/2,b=Math.min(bevel,w*.95,d*.95);
 for(let i=0;i<=N;i++){const u=TAU*i/N,c=Math.cos(u),s=Math.sin(u),len=Math.hypot(c/rx,s/ry),nx=c/rx/len,ny=s/ry/len;
 for(let j=0;j<K;j++){const v=TAU*(j+.5)/K,cv=Math.cos(v),sv=Math.sin(v),radial=(d-b)*Math.sign(cv)+b*cv+offset,z=(w-b)*Math.sign(sv)+b*sv;p.push(rx*c+radial*nx,ry*s+radial*ny,z);uv.push(i/N,j/K);}}
 for(let i=0;i<N;i++)for(let j=0;j<K;j++){const a=i*K+j,b=i*K+(j+1)%K,c=a+K,d=b+K;idx.push(a,c,b,c,d,b);}
 const g=geom(p,uv,idx);if(Array.isArray(material)){const buckets=[[],[],[]];for(let i=0;i<N;i++)for(let j=0;j<K;j++){const c=Math.cos(TAU*(j+1)/K),group=Math.abs(c)>.66?(c>0?0:1):2;const a=(i*K+j)*6;buckets[group].push(...idx.slice(a,a+6));}g.clearGroups();let start=0;for(let i=0;i<3;i++){g.addGroup(start,buckets[i].length,i);start+=buckets[i].length;}g.setIndex(buckets.flat());}return mesh(g,material);
}
export function orbital(rx,ry,width,depth,M,bevel=.018){
 const g=new T.Group(),N=typeof innerWidth!=='undefined'&&innerWidth<850?192:384;
 g.add(band(rx,ry,width,depth,bevel,[M.ring,M.ringInner,M.ringEdge],0,N));
 const inner=band(rx,ry,.022,.018,.005,M.metal,-depth/2-.006,N);inner.position.z=width*.43;g.add(inner);
 const led=band(rx,ry,.016,.009,.003,M.lightBright,-depth/2-.011,N);led.position.z=-width*.44;led.castShadow=false;g.add(led);const diffuser=band(rx,ry,.020,.006,.002,M.diffuser,-depth/2-.015,N);diffuser.position.z=led.position.z;diffuser.castShadow=false;g.add(diffuser);
 const outer=band(rx,ry,.016,.011,.004,M.silver,depth/2+.004,N);outer.position.z=width*.44;g.add(outer);
 return g;
}
function lathe(profile,m){const p=[],uv=[],idx=[],N=typeof innerWidth!=='undefined'&&innerWidth<850?96:256,K=profile.length;for(let i=0;i<=N;i++){const a=i/N*TAU;for(let j=0;j<K;j++){const [r,y]=profile[j];p.push(r*Math.cos(a),y,r*Math.sin(a));uv.push(i/N,j/(K-1));}}for(let i=0;i<N;i++)for(let j=0;j<K-1;j++){const a=i*K+j,b=a+K;idx.push(a,a+1,b,b,a+1,b+1);}return mesh(geom(p,uv,idx),m);}
export function pedestal(radius,height,M,lit=true){
 const g=new T.Group(),b=Math.min(.025,height*.16);
 if(lit){
   const low=Math.min(.027,height*.22),high=Math.min(.055,height*.48),ledge=radius-.018;
   g.add(lathe([[0,0],[radius-b,0],[radius,low*.58],[radius,low],[ledge,low],[ledge,high],[radius,high],[radius,height-b],[radius-b,height],[0,height]],M.stoneSide));
   const strip=lathe([[ledge+.001,low+.002],[ledge+.001,high-.002]],M.lightBright);strip.castShadow=false;strip.receiveShadow=false;g.add(strip);
   const upperLip=lathe([[ledge+.002,high-.002],[radius+.001,high-.002],[radius+.001,high+.002]],M.silver);upperLip.castShadow=false;g.add(upperLip);
 }else g.add(lathe([[0,0],[radius-b,0],[radius,b],[radius,height-b],[radius-b,height],[0,height]],M.stoneSide));
 const top=lathe([[0,height+.001],[radius-b,height+.001]],M.stone);g.add(top);return g;
}
export function centralFin(height,width,side,M){
 const p=[],uv=[],idx=[],N=120,K=24;
 for(let i=0;i<=N;i++){const t=i/N,y=t*height,x=side*(1.36-.38*Math.sin(t*Math.PI)+.58*t*t),z=-.35-.60*Math.sin(t*Math.PI*.85),w=width*(.77+.33*Math.sin(t*Math.PI)-.60*Math.pow(t,3))*.5,d=.075;
 for(let j=0;j<K;j++){const a=(j+.5)/K*TAU,ca=Math.cos(a),sa=Math.sin(a),b=.023;p.push(x+(w-b)*Math.sign(ca)+b*ca,y,z+(d-b)*Math.sign(sa)+b*sa);uv.push(t,j/K);}}
 for(let i=0;i<N;i++)for(let j=0;j<K;j++){const a=i*K+j,b=i*K+(j+1)%K,c=a+K,d=b+K;idx.push(a,b,c,b,d,c);}
 const g=new T.Group();g.add(mesh(geom(p,uv,idx),M.fin));
 const lp=[],lu=[],li=[];for(let i=0;i<=N;i++){const t=i/N,y=t*height,x=side*(1.36-.38*Math.sin(t*Math.PI)+.58*t*t),z=-.35-.60*Math.sin(t*Math.PI*.85),w=width*(.77+.33*Math.sin(t*Math.PI)-.60*Math.pow(t,3))*.5;for(let j=0;j<2;j++){lp.push(x-side*(w-.027-j*.017),y,z+.077);lu.push(t,j);}if(i<N){const a=i*2;li.push(a,a+2,a+1,a+1,a+2,a+3);}}g.add(mesh(geom(lp,lu,li),M.lightBright,false));return g;
}
export function blade(radius,height,span,M,flip=false){const g=new T.Group(),p=[],uv=[],idx=[],lp=[],lu=[],li=[],N=68;for(let i=0;i<=N;i++){const f=i/N,t=(f-.5)*span,s=Math.sin(t),c=Math.cos(t),v=flip?1-f:f,top=height*(.73+.27*Math.sin(v*PI*.72));for(const [r,y] of [[radius,0],[radius,top],[radius+.15,top],[radius+.15,0]]){p.push(r*s,y,-r*c);uv.push(f,y/height);}for(let j=0;j<2;j++){const r=radius-.007;lp.push(r*s,top-.042+j*.025,-r*c);lu.push(f,j);}}for(let i=0;i<N;i++){for(let j=0;j<4;j++){const a=i*4+j,b=i*4+(j+1)%4;idx.push(a,a+4,b,b,a+4,b+4);}const a=i*2;li.push(a,a+2,a+1,a+2,a+3,a+1);}idx.push(0,1,2,0,2,3);const q=N*4;idx.push(q,q+2,q+1,q,q+3,q+2);g.add(mesh(geom(p,uv,idx),M.ivory),mesh(geom(lp,lu,li),M.lightBright,false));return g;}
function arch(radius,spring,width,depth,M){const p=[],uv=[],idx=[],path=[[-radius,0],[-radius,spring]],lp=[],lu=[],li=[];for(let i=1;i<=64;i++){const a=PI-PI*i/64;path.push([radius*Math.cos(a),spring+radius*Math.sin(a)]);}path.push([radius,0]);for(let i=0;i<path.length;i++){const [x,y]=path[i],above=y>=spring,nx=above?x/radius:Math.sign(x),ny=above?(y-spring)/radius:0;for(const [o,z] of [[0,depth/2],[width,depth/2],[width,-depth/2],[0,-depth/2]]){p.push(x+nx*o,y+ny*o,z);uv.push(i/(path.length-1),o/width);}for(let j=0;j<2;j++){const r=.027+j*.027;lp.push(x+nx*r,y+ny*r,depth/2+.009);lu.push(i/(path.length-1),j);}}for(let i=0;i<path.length-1;i++){for(let j=0;j<4;j++){const a=i*4+j,b=i*4+(j+1)%4;idx.push(a,a+4,b,b,a+4,b+4);}const a=i*2;li.push(a,a+2,a+1,a+1,a+2,a+3);}const g=new T.Group();g.add(mesh(geom(p,uv,idx),M.ivory),mesh(geom(lp,lu,li),M.lightBright,false));return g;}
function curtain(width,height,M,side){const p=[],uv=[],idx=[],U=typeof innerWidth!=='undefined'&&innerWidth<850?80:160,V=typeof innerWidth!=='undefined'&&innerWidth<850?50:100;for(let j=0;j<=V;j++){const v=j/V,y=height*(1-v);for(let i=0;i<=U;i++){const u=i/U,fold=Math.sin(u*TAU*9+v*.78+Math.sin(v*2.4)*.5+Math.sin(u*12.+v*3.)*.28),gather=.58+.42*Math.pow(v,1.8),sweep=side*.73*Math.sin(v*PI*.87);p.push((u-.5)*width*gather+sweep,y,fold*(.17+.16*v)+Math.sin(u*TAU*2+v*1.5)*.13+Math.sin(u*TAU*21+v*8.)*.012);uv.push(u,v);}}for(let j=0;j<V;j++)for(let i=0;i<U;i++){const a=j*(U+1)+i,b=a+U+1;idx.push(a,a+1,b,b,a+1,b+1);}return mesh(geom(p,uv,idx),M.fabric,false);}

// Large architectural surfaces rather than repeating arches. Curved walls
// are closed extrusions with real thickness and local illuminated reveals.
function curvedWall(radius,span,height,thickness,M,start=0,slope=0){
 const p=[],uv=[],idx=[],N=128;
 for(let i=0;i<=N;i++){const f=i/N,a=start+(f-.5)*span,h=height+slope*Math.sin(f*PI);for(const [r,y] of [[radius,0],[radius,h],[radius+thickness,h],[radius+thickness,0]]){p.push(r*Math.sin(a),y,-r*Math.cos(a));uv.push(f,y/height);}}
 for(let i=0;i<N;i++)for(let j=0;j<4;j++){const a=i*4+j,b=i*4+(j+1)%4;idx.push(a,b,a+4,b,b+4,a+4);}idx.push(0,2,1,0,3,2);const q=N*4;idx.push(q,q+1,q+2,q,q+2,q+3);
 return mesh(geom(p,uv,idx),M.wall);
}
function flutedColumn(radius,height,M){
 const p=[],uv=[],idx=[],N=160,L=20;
 for(let j=0;j<=L;j++){const v=j/L;for(let i=0;i<=N;i++){const a=i/N*TAU,r=radius-.032*(.5+.5*Math.cos(a*14));p.push(r*Math.cos(a),v*height,r*Math.sin(a));uv.push(i/N,v);}}
 for(let j=0;j<L;j++)for(let i=0;i<N;i++){const a=j*(N+1)+i,b=a+N+1;idx.push(a,b,a+1,b,b+1,a+1);}
 const g=new T.Group();g.add(mesh(geom(p,uv,idx),M.pale));return g;
}
function roundedBlock(w,h,d,r,m){
 const g=new T.BoxGeometry(w,h,d,12,8,12),p=g.attributes.position;const hx=w/2-r,hy=h/2-r,hz=d/2-r;
 for(let i=0;i<p.count;i++){const x=p.getX(i),y=p.getY(i),z=p.getZ(i),a=Math.max(-hx,Math.min(hx,x)),b=Math.max(-hy,Math.min(hy,y)),c=Math.max(-hz,Math.min(hz,z)),dx=x-a,dy=y-b,dz=z-c,l=Math.hypot(dx,dy,dz)||1;p.setXYZ(i,a+dx/l*r,b+dy/l*r,c+dz/l*r);}
 g.computeVertexNormals();g.computeBoundingBox();g.computeBoundingSphere();return mesh(g,m);
}
export function sidePlinth(w,h,d,M,lit=true){const g=new T.Group();const b=roundedBlock(w,h,d,.025,M.stoneSide);b.position.y=h/2;g.add(b);const top=roundedBlock(w+.012,.035,d+.012,.012,M.stone);top.position.y=h-.0175;g.add(top);if(lit){const led=box(w-.065,.019,d-.065,M.lightBright,0,.026,0);led.castShadow=false;g.add(led);const front=box(w-.09,.019,.016,M.lightBright,0,.026,d/2+.002);front.castShadow=false;g.add(front);}return g;}
export function displayBay(w,height,M){
 const g=new T.Group();const rear=roundedBlock(w,height,.24,.025,M.pale);rear.position.set(0,height/2,-.89);g.add(rear);
 const inner=roundedBlock(w*.84,height*.77,.09,.024,M.wall);inner.position.set(0,height*.44,-.735);g.add(inner);
 const top=roundedBlock(w*.88,.034,.14,.012,M.lightBright);top.position.set(0,height*.83,-.67);top.castShadow=false;g.add(top);
 const cap=curvedWall(1.38,.95,height*.91,.15,M,0,.12);cap.position.z=.19;g.add(cap);return g;
}
export function rearOpening(M){const o=arch(1.96,2.1,.20,.23,M);o.scale.y=.98;return o;}
function windowMaterial(){const m=new T.MeshBasicMaterial({color:'#ffffff',toneMapped:true});m.onBeforeCompile=s=>{s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nvarying vec2 skyUv;').replace('#include <begin_vertex>','#include <begin_vertex>\nskyUv=uv;');s.fragmentShader=s.fragmentShader.replace('#include <common>','#include <common>\nvarying vec2 skyUv;').replace('#include <color_fragment>','#include <color_fragment>\nfloat fade=smoothstep(0.,1.,skyUv.y);float cloud=.08*sin(skyUv.y*8.+skyUv.x*3.);diffuseColor.rgb*=mix(vec3(1.8,1.72,1.59),vec3(.77,.94,1.30),fade)+cloud;');};m.customProgramCacheKey=()=> 'temple-sky-v10';return m;}
export function room(scene,M,hero=true){
 const g=new T.Group();scene.add(g);
 const back=box(26,11,.35,M.wall,0,5.5,-10.0);back.castShadow=false;g.add(back);
 // Broad pale openings behind actual columns; no narrow bars or repeated arches.
 if(hero){
  for(const [x,w,h] of [[-5.8,3.8,7.3],[.0,2.6,7.5],[5.3,4.3,7.5]]){const panel=box(w,h,.09,windowMaterial(),x,h/2,-9.79);panel.castShadow=false;g.add(panel);}
  const left=curvedWall(7.5,1.10,7.5,.33,M,-.72,.35),right=curvedWall(7.5,.85,7.4,.33,M,.83,.4);left.position.z=-.6;right.position.z=-.6;g.add(left,right);
  for(const [x,z,r] of [[-5.7,-5.7,.53],[-3.8,-7.2,.46],[4.4,-5.8,.54],[6.5,-5.6,.55]]){const col=flutedColumn(r,7.5,M);col.position.set(x,0,z);g.add(col);}
  const canopy=arch(6.7,3.9,.53,.48,M);canopy.scale.y=.73;canopy.position.set(-.3,0,-6.8);canopy.traverse(o=>{if(o.isMesh)o.castShadow=false;});g.add(canopy);
  for(const [x,z,w,side] of ((innerWidth<850||innerWidth/innerHeight<.85)?[[-3.4,.8,2.35,-1],[3.4,.8,2.35,1]]:[[-4.7,1.8,2.85,-1],[6.0,1.25,2.9,1]])){const c=curtain(w,7.0,M,side);c.position.set(x,0,z);c.rotation.y=side*.16;g.add(c);}
 }else{
  const rear=curvedWall(9.2,1.88,6.6,.34,M,0,.55);rear.position.z=2.2;g.add(rear);
  for(const [x,z,w,h] of [[-6.7,-4.1,2.6,5.4],[-3.7,-4.9,2.2,6.2],[3.6,-4.9,2.2,6.0],[6.6,-4.1,2.6,5.0]]){const panel=displayBay(w,h,M);panel.position.set(x,0,z);g.add(panel);}
  const sweep=curvedWall(8.7,1.65,7.0,.22,M,0,.35);sweep.position.z=.2;sweep.traverse(o=>{if(o.isMesh)o.castShadow=false;});g.add(sweep);
 }
 return g;
}
export function floor(scene,M,mobile){
 const plane=new T.PlaneGeometry(90,90),base=mesh(plane,M.floor);base.rotation.x=-PI/2;base.position.y=0;scene.add(base);
 const r=new T.Reflector(new T.PlaneGeometry(90,90),{textureWidth:typeof location!=='undefined'&&new URLSearchParams(location.search).has('verify')?384:mobile?512:1536,textureHeight:typeof location!=='undefined'&&new URLSearchParams(location.search).has('verify')?384:mobile?512:1536,multisample:0,color:0xffffff,clipBias:.002});
 r.rotation.x=-PI/2;r.position.y=.0001;r.material.colorWrite=false;r.material.depthWrite=false;r.renderOrder=-10;
 const controls={strength:uniform(.9),blur:uniform(.0016),fresnel:uniform(3),tile:uniform(2.4),frequency:uniform(mobile?12:24)};
 r.userData.controls=controls;
 const before=M.floor.onBeforeCompile;
 M.floor.onBeforeCompile=s=>{before(s);Object.assign(s.uniforms,{galleryReflection:r.material.uniforms.tDiffuse,galleryMatrix:r.material.uniforms.textureMatrix,galleryStrength:controls.strength,galleryBlur:controls.blur,galleryFresnel:controls.fresnel,galleryTile:controls.tile});
 s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nvarying vec4 galleryProject; uniform mat4 galleryMatrix;').replace('#include <begin_vertex>','#include <begin_vertex>\ngalleryProject=galleryMatrix*vec4(position,1.);');
 s.fragmentShader=s.fragmentShader.replace('#include <common>','#include <common>\nvarying vec4 galleryProject;uniform sampler2D galleryReflection;uniform float galleryStrength,galleryBlur,galleryFresnel,galleryTile;').replace('#include <opaque_fragment>','vec2 refUV=galleryProject.xy/galleryProject.w; vec2 distort=vec2(gn(gw*9.),gn(gw*9.+vec3(3.)))-.5; refUV+=distort*.0015; vec2 off=vec2(galleryBlur*(.75+roughnessFactor*4.5)); vec3 ref=texture2D(galleryReflection,refUV).rgb*.40; ref+=(texture2D(galleryReflection,refUV+vec2(off.x,0.)).rgb+texture2D(galleryReflection,refUV-vec2(off.x,0.)).rgb+texture2D(galleryReflection,refUV+vec2(0.,off.y)).rgb+texture2D(galleryReflection,refUV-vec2(0.,off.y)).rgb)*.15; float cosine=clamp(abs(normalize(cameraPosition-gw).y),0.,1.); float f=.04+.96*pow(1.-cosine,galleryFresnel); float inFrame=step(0.,refUV.x)*step(refUV.x,1.)*step(0.,refUV.y)*step(refUV.y,1.); outgoingLight=mix(outgoingLight,ref,clamp(f*galleryStrength*inFrame,0.,.85)); vec2 tile=abs(fract(gw.xz/galleryTile+.5)-.5); float seam=smoothstep(.495,.499,max(tile.x,tile.y)); outgoingLight*=1.-seam*.14;\n#include <opaque_fragment>');
 };
 const original=r.onBeforeRender;let last=-Infinity,active=false;r.onBeforeRender=function(renderer,scene,camera,...rest){const now=performance.now();if(active||renderer.getRenderTarget()!==(this.userData.mainTarget||null)||(this.userData.presentationCamera&&camera!==this.userData.presentationCamera)||now-last<1000/Math.max(1,controls.frequency.value))return;last=now;active=true;base.visible=false;try{original.call(this,renderer,scene,camera,...rest);}finally{base.visible=true;active=false;}};
 scene.add(r);return r;
}
