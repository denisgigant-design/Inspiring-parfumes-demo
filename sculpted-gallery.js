import * as T from './three-showroom.js?v=2';
const PI=Math.PI,TAU=PI*2;
function geom(p,uv,idx){const g=new T.BoxGeometry(1,1,1),A=g.attributes.position.constructor;g.clearGroups();g.setAttribute('position',new A(new Float32Array(p),3));g.setAttribute('uv',new A(new Float32Array(uv),2));g.deleteAttribute('normal');g.setIndex(idx);g.computeVertexNormals();g.computeBoundingBox();g.computeBoundingSphere();return g;}
function mesh(g,m,shadow=true){const o=new T.Mesh(g,m);o.castShadow=shadow;o.receiveShadow=shadow;return o;}
function box(w,h,d,m,x=0,y=0,z=0){const o=mesh(new T.BoxGeometry(w,h,d),m);o.position.set(x,y,z);return o;}
function physical(c,r,metal=0){return new T.MeshStandardMaterial({color:c,roughness:r,metalness:metal,side:T.DoubleSide});}
const light=(c)=>new T.MeshBasicMaterial({color:new T.Color(c),toneMapped:false,side:T.DoubleSide});
const noise='varying vec3 gw; varying vec2 gu; float gh(vec3 p){p=fract(p*.1031);p+=dot(p,p.yzx+33.33);return fract((p.x+p.y)*p.z);} float gn(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(mix(gh(i),gh(i+vec3(1,0,0)),f.x),mix(gh(i+vec3(0,1,0)),gh(i+vec3(1,1,0)),f.x),f.y),mix(mix(gh(i+vec3(0,0,1)),gh(i+vec3(1,0,1)),f.x),mix(gh(i+vec3(0,1,1)),gh(i+vec3(1,1,1)),f.x),f.y),f.z);} float gf(vec3 p){return gn(p)*.54+gn(p*2.03)*.27+gn(p*4.11)*.13+gn(p*8.15)*.06;}';

const timeUniform={value:0};
export function animateMaterials(t){timeUniform.value=t;}
const texCache=new Map();
function microTexture(kind){
  if(texCache.has(kind))return texCache.get(kind);
  if(typeof document==='undefined')return null;
  const c=document.createElement('canvas');c.width=c.height=512;const ctx=c.getContext('2d'),im=ctx.createImageData(512,512);
  let seed=91021;const rand=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;};
  const rows=Array.from({length:512},()=>rand()),cols=Array.from({length:512},()=>rand());
  for(let y=0;y<512;y++)for(let x=0;x<512;x++){
    let v;if(kind==='metal')v=128+38*(rows[y]-.5)+10*Math.sin(y*1.7)+5*(rand()-.5);
    else if(kind==='fabric')v=128+18*Math.sin(x*2.7)*Math.sin(y*2.8)+15*(rand()-.5);
    else v=128+15*(rand()-.5)+8*Math.sin(x*.31+Math.sin(y*.19));
    const i=(y*512+x)*4;im.data[i]=im.data[i+1]=im.data[i+2]=Math.max(0,Math.min(255,v));im.data[i+3]=255;
  }
  ctx.putImageData(im,0,0);const tex=new T.CanvasTexture(c);tex.anisotropy=8;texCache.set(kind,tex);return tex;
}
function surface(kind,c,r,metal=0){
  const m=physical(c,r,metal);m.customProgramCacheKey=()=> 'inspired-materials-v7-'+kind;
  const bump=microTexture(kind==='metal'?'metal':kind==='fabric'?'fabric':'stone');
  if(bump){m.bumpMap=bump;m.bumpScale=kind==='metal'?.009:kind==='fabric'?.021:.008;}
  if(kind==='fabric'){m.transparent=true;m.opacity=.76;m.depthWrite=false;m.forceSinglePass=true;}
  m.onBeforeCompile=s=>{
    s.uniforms.galleryClock=timeUniform;
    s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nvarying vec3 gw; varying vec2 gu; uniform float galleryClock;').replace('#include <begin_vertex>','#include <begin_vertex>\n'+(kind==='fabric'?'transformed.z+=sin(position.x*1.9+galleryClock*.62)*sin(uv.y*3.14159)*.045; transformed.x+=cos(position.x*.83+galleryClock*.41)*uv.y*.025; ':'')+'gw=(modelMatrix*vec4(transformed,1.)).xyz; gu=uv;');
    s.fragmentShader=s.fragmentShader.replace('#include <common>','#include <common>\n'+noise+'\nuniform float galleryClock;');
    if(kind==='marble'||kind==='floor'){
      s.fragmentShader=s.fragmentShader.replace('#include <color_fragment>','#include <color_fragment>\nvec3 p=gw*0.88; float cloud=gf(p*1.15); float turbulence=gf(p*2.9+vec3(cloud*3.2)); float phase=p.x*.49+p.z*.31+p.y*.23+(cloud-.5)*1.25+(turbulence-.5)*.24; float core=abs(sin(phase*6.6)); float fine=(1.-smoothstep(.012,.065,core))*smoothstep(.38,.62,turbulence); float hair=(1.-smoothstep(.012,.038,abs(sin(phase*13.2+.22))))*smoothstep(.47,.67,cloud)*.35; float smoky=(1.-smoothstep(.03,.38,core))*smoothstep(.35,.68,cloud)*.14; vec3 whiteStone=mix(vec3(.86,.85,.82),vec3(1.,.992,.98),smoothstep(.18,.78,cloud)); vec3 veinColor=mix(vec3(.61,.55,.49),vec3(.78,.74,.68),turbulence); diffuseColor.rgb*=mix(whiteStone,veinColor,min(.52,fine*.43+hair+smoky));')
      .replace('#include <roughnessmap_fragment>','#include <roughnessmap_fragment>\nroughnessFactor=clamp(roughnessFactor+(gf(gw*4.)-.5)*.085,.08,.36);');
    }else if(kind==='metal'){
      s.fragmentShader=s.fragmentShader.replace('#include <color_fragment>','#include <color_fragment>\nfloat brush=gn(vec3(gu.x*14.,gu.y*890.,1.)); float band=gn(vec3(gu.x*4.,gu.y*180.,1.)); diffuseColor.rgb*=.91+brush*.11+band*.055;')
      .replace('#include <roughnessmap_fragment>','#include <roughnessmap_fragment>\nfloat brushR=gn(vec3(gu.x*7.,gu.y*640.,0.)); roughnessFactor=clamp(roughnessFactor+(brushR-.5)*.105,.075,.32);');
    }else if(kind==='fabric'){
      s.fragmentShader=s.fragmentShader.replace('#include <color_fragment>','#include <color_fragment>\nfloat weave=sin(gu.x*1100.)*sin(gu.y*1150.); float folds=.5+.5*sin(gu.x*50.+gu.y*.65); diffuseColor.rgb*=.94+.035*weave+.035*gn(gw*23.); diffuseColor.a*=.78+folds*.20;');
    }else{
      s.fragmentShader=s.fragmentShader.replace('#include <color_fragment>','#include <color_fragment>\nfloat fineGrain=gn(gw*39.); float broadGrain=gf(gw*.9); diffuseColor.rgb*=.965+.022*fineGrain+.025*broadGrain;');
    }
    // Analytic window-light mask: diagonal sun shafts, contact falloff and
    // atmospheric perspective. It supplements, rather than replaces, PBR light.
    let finish='';
    if(kind!=='metal'){
      finish+='float archDist=smoothstep(3.,16.,max(0.,-gw.z)); float sunCoord=gw.x*.70+gw.z*.39+gw.y*.48; float slats=.5+.5*cos(sunCoord*3.9); float sunlight=smoothstep(.22,.80,slats); float sunArea=smoothstep(-9.,-3.,-gw.x+gw.z*.25); float directMask=mix(.77,1.22,sunlight*sunArea); float contactShade=mix(.79,1.,smoothstep(-.13,.85,gw.y)); outgoingLight*=mix(directMask,1.,archDist*.29)*contactShade; outgoingLight=mix(outgoingLight,outgoingLight+vec3(.035,.031,.024)*sunlight*sunArea,.45);';
      if(kind==='plaster'||kind==='fabric')finish+='outgoingLight=mix(outgoingLight,vec3(.74,.725,.70),archDist*.22);';
      if(kind==='fabric')finish+='float rim=pow(1.-abs(dot(normal,normalize(vViewPosition))),1.7); outgoingLight+=vec3(.28,.25,.21)*rim+vec3(.10,.095,.08)*sunlight;';
      if(kind==='floor')finish+='outgoingLight+=vec3(.055,.042,.026)*exp(-abs(gw.x)*.24)*sunlight;';
    }else{
      finish+='float fres=pow(1.-abs(dot(normal,normalize(vViewPosition))),2.2); outgoingLight+=vec3(.07,.061,.048)*fres;';
    }
    s.fragmentShader=s.fragmentShader.replace('#include <opaque_fragment>',finish+'\n#include <opaque_fragment>');
  };return m;
}
export function materials(){return {
  stone:surface('marble','#fcfaf6',.18,.025),
  floor:surface('floor','#f8f6f1',.16,.025),
  ivory:surface('marble','#fdfbf8',.24,.035),
  wall:surface('plaster','#f2efeb',.57),
  pale:surface('marble','#faf8f5',.29,.025),
  metal:surface('metal','#e2d9cb',.16,.84),
  silver:surface('metal','#efede8',.13,.87),
  fabric:surface('fabric','#fffdfb',.64),
  lightBright:new T.MeshBasicMaterial({color:new T.Color('#fff5e3').multiplyScalar(3.2),toneMapped:false,side:T.DoubleSide}),
  halo:new T.MeshBasicMaterial({color:'#fff1d2',transparent:true,opacity:.085,depthWrite:false,blending:2,toneMapped:false,side:T.DoubleSide})
};}
function band(rx,ry,width,depth,bevel,material){const p=[],uv=[],idx=[],N=192,K=32,w=width/2,d=depth/2,b=Math.min(bevel,w*.95,d*.95);for(let i=0;i<=N;i++){const u=TAU*i/N,c=Math.cos(u),s=Math.sin(u);for(let j=0;j<K;j++){const v=TAU*(j+.5)/K,cv=Math.cos(v),sv=Math.sin(v),radial=(w-b)*Math.sign(cv)+b*cv,z=(d-b)*Math.sign(sv)+b*sv;p.push((rx+radial)*c,(ry+radial)*s,z);uv.push(i/N,j/K);}}for(let i=0;i<N;i++)for(let j=0;j<K;j++){const a=i*K+j,b=i*K+(j+1)%K,c=a+K,d=b+K;idx.push(a,c,b,c,d,b);}return mesh(geom(p,uv,idx),material);}
export function orbital(rx,ry,width,depth,M){const g=new T.Group();g.add(band(rx,ry,width,depth,.031,M.metal),band(rx-width*.47,ry-width*.47,.028,depth+.008,.008,M.lightBright),band(rx+width*.48,ry+width*.48,.022,depth+.009,.006,M.silver));const halo=band(rx-width*.47,ry-width*.47,.079,depth+.013,.018,M.halo);halo.castShadow=false;halo.receiveShadow=false;g.add(halo);return g;}
function lathe(profile,m){const p=[],uv=[],idx=[],N=96,K=profile.length;for(let i=0;i<=N;i++){const a=i/N*TAU;for(let j=0;j<K;j++){const [r,y]=profile[j];p.push(r*Math.cos(a),y,r*Math.sin(a));uv.push(i/N,j/(K-1));}}for(let i=0;i<N;i++)for(let j=0;j<K-1;j++){const a=i*K+j,b=a+K;idx.push(a,a+1,b,b,a+1,b+1);}return mesh(geom(p,uv,idx),m);}
export function pedestal(radius,height,M,lit=true){const g=new T.Group(),b=Math.min(.045,height*.18);g.add(lathe([[0,0],[radius-b,0],[radius,b],[radius,height-b],[radius-b,height],[0,height]],M.stone));if(lit){g.add(lathe([[radius-.027,.02],[radius+.004,.02],[radius+.004,.049],[radius-.027,.049]],M.lightBright),lathe([[radius-.025,height-.047],[radius+.005,height-.047],[radius+.005,height-.027],[radius-.025,height-.027]],M.silver));}return g;}
export function blade(radius,height,span,M,flip=false){const g=new T.Group(),p=[],uv=[],idx=[],lp=[],lu=[],li=[],N=68;for(let i=0;i<=N;i++){const f=i/N,t=(f-.5)*span,s=Math.sin(t),c=Math.cos(t),v=flip?1-f:f,top=height*(.73+.27*Math.sin(v*PI*.72));for(const [r,y] of [[radius,0],[radius,top],[radius+.15,top],[radius+.15,0]]){p.push(r*s,y,-r*c);uv.push(f,y/height);}for(let j=0;j<2;j++){const r=radius-.007;lp.push(r*s,top-.042+j*.025,-r*c);lu.push(f,j);}}for(let i=0;i<N;i++){for(let j=0;j<4;j++){const a=i*4+j,b=i*4+(j+1)%4;idx.push(a,a+4,b,b,a+4,b+4);}const a=i*2;li.push(a,a+2,a+1,a+2,a+3,a+1);}idx.push(0,1,2,0,2,3);const q=N*4;idx.push(q,q+2,q+1,q,q+3,q+2);g.add(mesh(geom(p,uv,idx),M.ivory),mesh(geom(lp,lu,li),M.lightBright,false));return g;}
function arch(radius,spring,width,depth,M){const p=[],uv=[],idx=[],path=[[-radius,0],[-radius,spring]],lp=[],lu=[],li=[];for(let i=1;i<=64;i++){const a=PI-PI*i/64;path.push([radius*Math.cos(a),spring+radius*Math.sin(a)]);}path.push([radius,0]);for(let i=0;i<path.length;i++){const [x,y]=path[i],above=y>=spring,nx=above?x/radius:Math.sign(x),ny=above?(y-spring)/radius:0;for(const [o,z] of [[0,depth/2],[width,depth/2],[width,-depth/2],[0,-depth/2]]){p.push(x+nx*o,y+ny*o,z);uv.push(i/(path.length-1),o/width);}for(let j=0;j<2;j++){const r=.027+j*.027;lp.push(x+nx*r,y+ny*r,depth/2+.009);lu.push(i/(path.length-1),j);}}for(let i=0;i<path.length-1;i++){for(let j=0;j<4;j++){const a=i*4+j,b=i*4+(j+1)%4;idx.push(a,a+4,b,b,a+4,b+4);}const a=i*2;li.push(a,a+2,a+1,a+1,a+2,a+3);}const g=new T.Group();g.add(mesh(geom(p,uv,idx),M.ivory),mesh(geom(lp,lu,li),M.lightBright,false));return g;}
function curtain(width,height,M,side){const p=[],uv=[],idx=[],U=68,V=44;for(let j=0;j<=V;j++){const v=j/V,y=height*(1-v);for(let i=0;i<=U;i++){const u=i/U,fold=Math.sin(u*TAU*9+v*.78+Math.sin(v*2.4)*.5),gather=.58+.42*Math.pow(v,1.8),sweep=side*.73*Math.sin(v*PI*.87);p.push((u-.5)*width*gather+sweep,y,fold*(.11+.10*v)+Math.sin(u*TAU*2+v*1.5)*.13);uv.push(u,v);}}for(let j=0;j<V;j++)for(let i=0;i<U;i++){const a=j*(U+1)+i,b=a+U+1;idx.push(a,a+1,b,b,a+1,b+1);}return mesh(geom(p,uv,idx),M.fabric,false);}
export function room(scene,M){const g=new T.Group();scene.add(g);g.add(box(46,12,.5,M.wall,0,5.8,-13.1),box(.55,11,25,M.pale,-12.6,5.2,-4),box(.55,11,25,M.pale,12.6,5.2,-4));for(const [x,r,sy] of [[-8.5,2.1,4.2],[-3.9,1.95,4.25],[.5,2.1,4.6],[5.2,2.05,4.2],[9.6,1.85,4.3]]){g.add(box(r*2+.05,sy+r,.08,light('#f5f8fc'),x,(sy+r)*.5,-12.76));const a=arch(r,sy,.43,.58,M);a.position.set(x,-.1,-11.9);g.add(a);for(let i=0;i<9;i++)g.add(box(.055,sy+r*.75,.10,M.pale,x-r+.23+i*(2*r-.46)/8,(sy+r*.75)/2,-12.25));}for(const [x,z,r,sy,w] of [[-7.9,-6.8,3.8,3.6,.57],[7.9,-7.3,4.2,3.8,.58],[0,-8.7,7.7,4.5,.60]]){const a=arch(r,sy,w,.72,M);a.position.set(x,-.12,z);g.add(a);}for(const [x,z,w,h,side] of [[-9.5,-4.8,2.65,7.2,-1],[9.65,-4.8,2.55,7.1,1],[-5.65,-10.65,1.75,6.6,-1],[6.85,-10.7,1.55,6.6,1]]){const c=curtain(w,h,M,side);c.position.set(x,-.10,z);c.rotation.y=side*.13;g.add(c);}for(const x of [-10.8,-6.2,3.25,8,11]){const col=lathe([[0,0],[.38,0],[.38,.13],[.29,.21],[.29,7.3],[.38,7.39],[.38,7.5],[0,7.5]],M.pale);col.position.set(x,-.1,-8.65);g.add(col);for(let j=0;j<8;j++){const a=j/8*TAU;g.add(box(.036,7,.045,M.ivory,x+Math.cos(a)*.292,3.64,-8.65+Math.sin(a)*.292));}g.add(box(.034,6.85,.035,M.lightBright,x+.41,3.5,-8.28));}const canopy=orbital(13.1,7.4,.40,.45,M);canopy.rotation.x=PI/2;canopy.position.set(0,7.7,-5.2);g.add(canopy);const vaultP=[],vaultUV=[],vaultI=[];const N=72,L=12;for(let j=0;j<=L;j++){const z=-14+j*1.62;for(let i=0;i<=N;i++){const a=i/N*PI;vaultP.push(13.25*Math.cos(a),4.3+4.0*Math.sin(a),z);vaultUV.push(i/N,j/L);}}for(let j=0;j<L;j++)for(let i=0;i<N;i++){const a=j*(N+1)+i,b=a+N+1;vaultI.push(a,b,a+1,b,b+1,a+1);}const vault=mesh(geom(vaultP,vaultUV,vaultI),M.wall,false);g.add(vault);return g;}

export function floor(scene,M,mobile){
 const base=mesh(new T.PlaneGeometry(90,90),M.floor);base.rotation.x=-PI/2;base.position.y=-.12;scene.add(base);
 const r=new T.Reflector(new T.PlaneGeometry(90,90),{textureWidth:mobile?384:768,textureHeight:mobile?384:768,multisample:0,color:0xd9d3c9,clipBias:.003});
 r.rotation.x=-PI/2;r.position.y=-.114;r.material.transparent=true;r.material.depthWrite=false;
 r.material.vertexShader=r.material.vertexShader.replace('varying vec4 vUv;','varying vec4 vUv; varying vec3 galleryFloorWorld;').replace('vUv = textureMatrix * vec4( position, 1.0 );','vUv = textureMatrix * vec4( position, 1.0 ); galleryFloorWorld=(modelMatrix*vec4(position,1.)).xyz;');
 r.material.fragmentShader=r.material.fragmentShader.replace('varying vec4 vUv;','varying vec4 vUv; varying vec3 galleryFloorWorld;').replace('vec4 base = texture2DProj( tDiffuse, vUv );','vec2 uv=vUv.xy/vUv.w; vec2 d=vec2(.0018); vec4 base=texture2D(tDiffuse,uv)*.48; base+=(texture2D(tDiffuse,uv+vec2(d.x,0.))+texture2D(tDiffuse,uv-vec2(d.x,0.))+texture2D(tDiffuse,uv+vec2(0.,d.y))+texture2D(tDiffuse,uv-vec2(0.,d.y)))*.13;').replace('gl_FragColor = vec4( blendOverlay( base.rgb, color ), 1.0 );','float graze=pow(1.-abs(normalize(cameraPosition-galleryFloorWorld).y),2.1); float distanceFade=1.-smoothstep(8.,30.,length(cameraPosition-galleryFloorWorld)); gl_FragColor=vec4(blendOverlay(base.rgb,color),(.30+.43*graze)*mix(.53,1.,distanceFade));');
 const original=r.onBeforeRender;let last=-Infinity,active=false;r.onBeforeRender=function(renderer,scene,camera,...rest){const now=performance.now();if(active||renderer.getRenderTarget()!==null||(this.userData.presentationCamera&&camera!==this.userData.presentationCamera)||now-last<(mobile?120:60))return;last=now;active=true;try{original.call(this,renderer,scene,camera,...rest);}finally{active=false;}};
 scene.add(r);
 return r;
}
