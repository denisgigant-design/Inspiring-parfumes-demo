import * as T from './three-showroom.js?v=2';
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
  const m=physical(c,r,metal);const u={galleryVeins:uniform(1),galleryTexture:uniform(1),galleryAtmosphere:uniform(.008),galleryClothMotion:uniform(1),galleryClothSpeed:uniform(1)};m.userData.calibration=u;m.customProgramCacheKey=()=> 'inspired-materials-v7-'+kind;
  const bump=microTexture(kind==='metal'?'metal':kind==='fabric'?'fabric':'stone');
  if(bump){m.bumpMap=bump;m.bumpScale=kind==='metal'?.009:kind==='fabric'?.021:.008;}
  if(kind==='fabric'){m.transparent=true;m.opacity=.84;m.depthWrite=false;m.forceSinglePass=true;m.sheen=.85;m.sheenColor.set('#f7f1e7');m.sheenRoughness=.45;m.ior=1.46;m.anisotropy=.35;}
  m.onBeforeCompile=s=>{
    s.uniforms.galleryClock=timeUniform;Object.assign(s.uniforms,u);
    s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nvarying vec3 gw; varying vec2 gu; uniform float galleryClock; uniform float galleryClothMotion; uniform float galleryClothSpeed;').replace('#include <begin_vertex>','#include <begin_vertex>\n'+(kind==='fabric'?'transformed.z+=sin(position.x*1.9+galleryClock*.62*galleryClothSpeed)*uv.y*uv.y*.025*galleryClothMotion; transformed.x+=cos(position.x*.83+galleryClock*.41*galleryClothSpeed)*uv.y*uv.y*.008*galleryClothMotion; ':'')+'gw=(modelMatrix*vec4(transformed,1.)).xyz; gu=uv;');
    s.fragmentShader=s.fragmentShader.replace('#include <common>','#include <common>\n'+noise+'\nuniform float galleryClock; uniform float galleryVeins; uniform float galleryTexture; uniform float galleryAtmosphere;');
    if(kind==='marble'||kind==='floor'){
      s.fragmentShader=s.fragmentShader.replace('#include <color_fragment>','#include <color_fragment>\nvec3 p=gw*0.88*galleryTexture; float cloud=gf(p*1.15); float turbulence=gf(p*2.9+vec3(cloud*3.2)); float phase=p.x*.49+p.z*.31+p.y*.23+(cloud-.5)*1.25+(turbulence-.5)*.24; float core=abs(sin(phase*6.6)); float fine=(1.-smoothstep(.012,.065,core))*smoothstep(.38,.62,turbulence); float hair=(1.-smoothstep(.012,.038,abs(sin(phase*13.2+.22))))*smoothstep(.47,.67,cloud)*.35; float smoky=(1.-smoothstep(.03,.38,core))*smoothstep(.35,.68,cloud)*.14; vec3 whiteStone=mix(vec3(.86,.85,.82),vec3(1.,.992,.98),smoothstep(.18,.78,cloud)); vec3 veinColor=mix(vec3(.61,.55,.49),vec3(.78,.74,.68),turbulence); diffuseColor.rgb*=mix(whiteStone,veinColor,min(.65,(fine*.43+hair+smoky)*galleryVeins));')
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
      if(kind==='plaster'||kind==='fabric')finish+='outgoingLight=mix(outgoingLight,vec3(.74,.725,.70),archDist*clamp(galleryAtmosphere*13.,0.,.5));';
      if(kind==='fabric')finish+='float rim=pow(1.-abs(dot(normal,normalize(vViewPosition))),1.7); outgoingLight+=vec3(.28,.25,.21)*rim+vec3(.10,.095,.08)*sunlight;';
      if(kind==='floor')finish+='outgoingLight+=vec3(.055,.042,.026)*exp(-abs(gw.x)*.24)*sunlight;';
    }else{
      finish+='float fres=pow(1.-abs(dot(normal,normalize(vViewPosition))),2.2); outgoingLight+=vec3(.07,.061,.048)*fres;';
    }
    s.fragmentShader=s.fragmentShader.replace('#include <opaque_fragment>',finish+'\n#include <opaque_fragment>');
  };return m;
}
export function materials(){
 const p=(kind,color,r,coat,cr,metal=0)=>{const m=surface(kind,color,r,metal);m.clearcoat=coat;m.clearcoatRoughness=cr;m.specularIntensity=1;return m;};
 const M={stone:p('marble','#faf8f5',.20,.35,.12),stoneSide:p('marble','#eeeae4',.30,.16,.20),floor:p('floor','#f5f3ef',.19,.30,.11),ivory:p('marble','#f5f3ef',.26,.24,.15),wall:p('plaster','#eeeae4',.42,.08,.28),pale:p('marble','#f5f3ef',.36,.12,.24),metal:p('metal','#c6b69c',.24,.12,.18,1),silver:p('metal','#d9d2c6',.12,.10,.10,1),fabric:surface('fabric','#f8f6f1',.52),lightBright:new T.MeshBasicMaterial({color:new T.Color('#fff0d7').multiplyScalar(3.0),toneMapped:false,side:T.DoubleSide}),halo:new T.MeshBasicMaterial({color:'#fff1d2',transparent:true,opacity:.035,depthWrite:false,blending:2,toneMapped:false,side:T.DoubleSide})};
 M.metal.anisotropy=.55;M.silver.anisotropy=.35;M.metal.envMapIntensity=1.15;return M;
}
// Parallel frame for a planar ellipse: tangent, true ellipse normal and fixed binormal.
function band(rx,ry,width,depth,bevel,material,offset=0,steps=320){
 const p=[],uv=[],idx=[],N=steps,K=32,w=width/2,d=depth/2,b=Math.min(bevel,w*.95,d*.95);
 for(let i=0;i<=N;i++){const u=TAU*i/N,c=Math.cos(u),s=Math.sin(u),len=Math.hypot(c/rx,s/ry),nx=c/rx/len,ny=s/ry/len;
 for(let j=0;j<K;j++){const v=TAU*(j+.5)/K,cv=Math.cos(v),sv=Math.sin(v),radial=(d-b)*Math.sign(cv)+b*cv+offset,z=(w-b)*Math.sign(sv)+b*sv;p.push(rx*c+radial*nx,ry*s+radial*ny,z);uv.push(i/N,j/K);}}
 for(let i=0;i<N;i++)for(let j=0;j<K;j++){const a=i*K+j,b=i*K+(j+1)%K,c=a+K,d=b+K;idx.push(a,c,b,c,d,b);}
 return mesh(geom(p,uv,idx),material);
}
export function orbital(rx,ry,width,depth,M,bevel=.018){
 const g=new T.Group(),N=typeof innerWidth!=='undefined'&&innerWidth<850?160:320;
 g.add(band(rx,ry,width,depth,bevel,M.ivory,0,N));
 const inner=band(rx,ry,.022,.018,.005,M.metal,-depth/2-.006,N);inner.position.z=width*.43;g.add(inner);
 const led=band(rx,ry,.016,.009,.003,M.lightBright,-depth/2-.011,N);led.position.z=-width*.44;led.castShadow=false;g.add(led);
 const outer=band(rx,ry,.016,.011,.004,M.silver,depth/2+.004,N);outer.position.z=width*.44;g.add(outer);
 return g;
}
function lathe(profile,m){const p=[],uv=[],idx=[],N=typeof innerWidth!=='undefined'&&innerWidth<850?96:192,K=profile.length;for(let i=0;i<=N;i++){const a=i/N*TAU;for(let j=0;j<K;j++){const [r,y]=profile[j];p.push(r*Math.cos(a),y,r*Math.sin(a));uv.push(i/N,j/(K-1));}}for(let i=0;i<N;i++)for(let j=0;j<K-1;j++){const a=i*K+j,b=a+K;idx.push(a,a+1,b,b,a+1,b+1);}return mesh(geom(p,uv,idx),m);}
export function pedestal(radius,height,M,lit=true){const g=new T.Group(),b=Math.min(.035,height*.18);
 g.add(lathe([[0,0],[radius-b,0],[radius,b],[radius,height-b],[radius-b,height],[0,height]],M.stoneSide));
 const top=lathe([[0,height+.001],[radius-b,height+.001]],M.stone);g.add(top);
 if(lit){g.add(lathe([[radius-.027,.025],[radius-.003,.025],[radius-.003,.043],[radius-.027,.043]],M.lightBright),lathe([[radius-.016,.015],[radius+.001,.015],[radius+.001,.024],[radius-.016,.024]],M.metal));}return g;
}
export function centralFin(height,width,side,M){
 const p=[],uv=[],idx=[],N=120,K=24;
 for(let i=0;i<=N;i++){const t=i/N,y=t*height,x=side*(1.12-.43*Math.sin(t*Math.PI)+.60*t*t),z=-.35-.60*Math.sin(t*Math.PI*.85),w=width*(.63+.37*Math.sin(t*Math.PI))*.5,d=.075;
 for(let j=0;j<K;j++){const a=(j+.5)/K*TAU,ca=Math.cos(a),sa=Math.sin(a),b=.023;p.push(x+(w-b)*Math.sign(ca)+b*ca,y,z+(d-b)*Math.sign(sa)+b*sa);uv.push(t,j/K);}}
 for(let i=0;i<N;i++)for(let j=0;j<K;j++){const a=i*K+j,b=i*K+(j+1)%K,c=a+K,d=b+K;idx.push(a,b,c,b,d,c);}
 const g=new T.Group();g.add(mesh(geom(p,uv,idx),M.ivory));
 const lp=[],lu=[],li=[];for(let i=0;i<=N;i++){const t=i/N,y=t*height,x=side*(1.12-.43*Math.sin(t*Math.PI)+.60*t*t),z=-.35-.60*Math.sin(t*Math.PI*.85),w=width*(.63+.37*Math.sin(t*Math.PI))*.5;for(let j=0;j<2;j++){lp.push(x-side*(w-.027-j*.017),y,z+.077);lu.push(t,j);}if(i<N){const a=i*2;li.push(a,a+2,a+1,a+1,a+2,a+3);}}g.add(mesh(geom(lp,lu,li),M.lightBright,false));return g;
}
export function blade(radius,height,span,M,flip=false){const g=new T.Group(),p=[],uv=[],idx=[],lp=[],lu=[],li=[],N=68;for(let i=0;i<=N;i++){const f=i/N,t=(f-.5)*span,s=Math.sin(t),c=Math.cos(t),v=flip?1-f:f,top=height*(.73+.27*Math.sin(v*PI*.72));for(const [r,y] of [[radius,0],[radius,top],[radius+.15,top],[radius+.15,0]]){p.push(r*s,y,-r*c);uv.push(f,y/height);}for(let j=0;j<2;j++){const r=radius-.007;lp.push(r*s,top-.042+j*.025,-r*c);lu.push(f,j);}}for(let i=0;i<N;i++){for(let j=0;j<4;j++){const a=i*4+j,b=i*4+(j+1)%4;idx.push(a,a+4,b,b,a+4,b+4);}const a=i*2;li.push(a,a+2,a+1,a+2,a+3,a+1);}idx.push(0,1,2,0,2,3);const q=N*4;idx.push(q,q+2,q+1,q,q+3,q+2);g.add(mesh(geom(p,uv,idx),M.ivory),mesh(geom(lp,lu,li),M.lightBright,false));return g;}
function arch(radius,spring,width,depth,M){const p=[],uv=[],idx=[],path=[[-radius,0],[-radius,spring]],lp=[],lu=[],li=[];for(let i=1;i<=64;i++){const a=PI-PI*i/64;path.push([radius*Math.cos(a),spring+radius*Math.sin(a)]);}path.push([radius,0]);for(let i=0;i<path.length;i++){const [x,y]=path[i],above=y>=spring,nx=above?x/radius:Math.sign(x),ny=above?(y-spring)/radius:0;for(const [o,z] of [[0,depth/2],[width,depth/2],[width,-depth/2],[0,-depth/2]]){p.push(x+nx*o,y+ny*o,z);uv.push(i/(path.length-1),o/width);}for(let j=0;j<2;j++){const r=.027+j*.027;lp.push(x+nx*r,y+ny*r,depth/2+.009);lu.push(i/(path.length-1),j);}}for(let i=0;i<path.length-1;i++){for(let j=0;j<4;j++){const a=i*4+j,b=i*4+(j+1)%4;idx.push(a,a+4,b,b,a+4,b+4);}const a=i*2;li.push(a,a+2,a+1,a+1,a+2,a+3);}const g=new T.Group();g.add(mesh(geom(p,uv,idx),M.ivory),mesh(geom(lp,lu,li),M.lightBright,false));return g;}
function curtain(width,height,M,side){const p=[],uv=[],idx=[],U=typeof innerWidth!=='undefined'&&innerWidth<850?70:140,V=typeof innerWidth!=='undefined'&&innerWidth<850?50:100;for(let j=0;j<=V;j++){const v=j/V,y=height*(1-v);for(let i=0;i<=U;i++){const u=i/U,fold=Math.sin(u*TAU*9+v*.78+Math.sin(v*2.4)*.5),gather=.58+.42*Math.pow(v,1.8),sweep=side*.73*Math.sin(v*PI*.87);p.push((u-.5)*width*gather+sweep,y,fold*(.11+.10*v)+Math.sin(u*TAU*2+v*1.5)*.13);uv.push(u,v);}}for(let j=0;j<V;j++)for(let i=0;i<U;i++){const a=j*(U+1)+i,b=a+U+1;idx.push(a,a+1,b,b,a+1,b+1);}return mesh(geom(p,uv,idx),M.fabric,false);}
export function room(scene,M){const g=new T.Group();scene.add(g);g.add(box(46,12,.5,M.wall,0,5.8,-13.1),box(.55,11,25,M.pale,-12.6,5.2,-4),box(.55,11,25,M.pale,12.6,5.2,-4));for(const [x,r,sy] of [[-8.5,2.1,4.2],[-3.9,1.95,4.25],[.5,2.1,4.6],[5.2,2.05,4.2],[9.6,1.85,4.3]]){g.add(box(r*2+.05,sy+r,.08,light('#f5f8fc'),x,(sy+r)*.5,-12.76));const a=arch(r,sy,.43,.58,M);a.position.set(x,-.1,-11.9);g.add(a);for(let i=0;i<9;i++)g.add(box(.055,sy+r*.75,.10,M.pale,x-r+.23+i*(2*r-.46)/8,(sy+r*.75)/2,-12.25));}for(const [x,z,r,sy,w] of [[-7.9,-6.8,3.8,3.6,.57],[7.9,-7.3,4.2,3.8,.58],[0,-8.7,7.7,4.5,.60]]){const a=arch(r,sy,w,.72,M);a.position.set(x,-.12,z);g.add(a);}for(const [x,z,w,h,side] of [[-9.5,-4.8,2.65,7.2,-1],[9.65,-4.8,2.55,7.1,1],[-5.65,-10.65,1.75,6.6,-1],[6.85,-10.7,1.55,6.6,1]]){const c=curtain(w,h,M,side);c.position.set(x,-.10,z);c.rotation.y=side*.13;g.add(c);}for(const x of [-10.8,-6.2,3.25,8,11]){const col=lathe([[0,0],[.38,0],[.38,.13],[.29,.21],[.29,7.3],[.38,7.39],[.38,7.5],[0,7.5]],M.pale);col.position.set(x,-.1,-8.65);g.add(col);for(let j=0;j<8;j++){const a=j/8*TAU;g.add(box(.036,7,.045,M.ivory,x+Math.cos(a)*.292,3.64,-8.65+Math.sin(a)*.292));}g.add(box(.034,6.85,.035,M.lightBright,x+.41,3.5,-8.28));}const canopy=orbital(13.1,7.4,.40,.45,M);canopy.rotation.x=PI/2;canopy.position.set(0,7.7,-5.2);g.add(canopy);const vaultP=[],vaultUV=[],vaultI=[];const N=72,L=12;for(let j=0;j<=L;j++){const z=-14+j*1.62;for(let i=0;i<=N;i++){const a=i/N*PI;vaultP.push(13.25*Math.cos(a),4.3+4.0*Math.sin(a),z);vaultUV.push(i/N,j/L);}}for(let j=0;j<L;j++)for(let i=0;i<N;i++){const a=j*(N+1)+i,b=a+N+1;vaultI.push(a,b,a+1,b,b+1,a+1);}const vault=mesh(geom(vaultP,vaultUV,vaultI),M.wall,false);g.add(vault);return g;}

export function floor(scene,M,mobile){
 const plane=new T.PlaneGeometry(90,90),base=mesh(plane,M.floor);base.rotation.x=-PI/2;base.position.y=0;scene.add(base);
 const r=new T.Reflector(new T.PlaneGeometry(90,90),{textureWidth:mobile?512:1024,textureHeight:mobile?512:1024,multisample:0,color:0xffffff,clipBias:.002});
 r.rotation.x=-PI/2;r.position.y=0;r.material.colorWrite=false;r.material.depthWrite=false;r.renderOrder=-10;
 const controls={strength:uniform(.76),blur:uniform(.003),fresnel:uniform(5),tile:uniform(2.4)};
 r.userData.controls=controls;
 const before=M.floor.onBeforeCompile;
 M.floor.onBeforeCompile=s=>{before(s);Object.assign(s.uniforms,{galleryReflection:r.material.uniforms.tDiffuse,galleryMatrix:r.material.uniforms.textureMatrix,galleryStrength:controls.strength,galleryBlur:controls.blur,galleryFresnel:controls.fresnel,galleryTile:controls.tile});
 s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nvarying vec4 galleryProject; uniform mat4 galleryMatrix;').replace('#include <begin_vertex>','#include <begin_vertex>\ngalleryProject=galleryMatrix*vec4(position,1.);');
 s.fragmentShader=s.fragmentShader.replace('#include <common>','#include <common>\nvarying vec4 galleryProject;uniform sampler2D galleryReflection;uniform float galleryStrength,galleryBlur,galleryFresnel,galleryTile;').replace('#include <opaque_fragment>','vec2 refUV=galleryProject.xy/galleryProject.w; vec2 distort=vec2(gn(gw*9.),gn(gw*9.+vec3(3.)))-.5; refUV+=distort*.0015; vec2 off=vec2(galleryBlur*(.5+roughnessFactor*3.)); vec3 ref=texture2D(galleryReflection,refUV).rgb*.40; ref+=(texture2D(galleryReflection,refUV+vec2(off.x,0.)).rgb+texture2D(galleryReflection,refUV-vec2(off.x,0.)).rgb+texture2D(galleryReflection,refUV+vec2(0.,off.y)).rgb+texture2D(galleryReflection,refUV-vec2(0.,off.y)).rgb)*.15; float f=.04+.96*pow(1.-abs(normalize(cameraPosition-gw).y),galleryFresnel); float inFrame=step(0.,refUV.x)*step(refUV.x,1.)*step(0.,refUV.y)*step(refUV.y,1.); outgoingLight=mix(outgoingLight,ref,clamp(f*galleryStrength*inFrame,0.,.80)); vec2 tile=abs(fract(gw.xz/galleryTile+.5)-.5); float seam=smoothstep(.494,.499,max(tile.x,tile.y)); outgoingLight*=1.-seam*.10;\n#include <opaque_fragment>');
 };
 const original=r.onBeforeRender;let last=-Infinity,active=false;r.onBeforeRender=function(renderer,scene,camera,...rest){const now=performance.now();if(active||renderer.getRenderTarget()!==null||(this.userData.presentationCamera&&camera!==this.userData.presentationCamera)||now-last<(mobile?90:40))return;last=now;active=true;base.visible=false;try{original.call(this,renderer,scene,camera,...rest);}finally{base.visible=true;active=false;}};
 scene.add(r);return r;
}
