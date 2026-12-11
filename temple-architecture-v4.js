import * as T from './three-showroom.js?v=9.1';
const PI=Math.PI,TAU=2*PI,smooth=t=>{t=Math.max(0,Math.min(1,t));return t*t*(3-2*t);};
const lerp=(a,b,t)=>a+(b-a)*t;
function patch(n,m,fn,mat,shadow=true){if(mobile()){n=Math.max(2,Math.round(n*.65));m=Math.max(2,Math.round(m*.65));}const p=[],uv=[],idx=[];for(let j=0;j<=m;j++)for(let i=0;i<=n;i++){const u=i/n,v=j/m;p.push(...fn(u,v));uv.push(u,v);}for(let j=0;j<m;j++)for(let i=0;i<n;i++){const a=j*(n+1)+i,b=a+n+1;idx.push(a,b,a+1,b,b+1,a+1);}const g=new T.BufferGeometry();g.setAttribute('position',new T.BufferAttribute(new Float32Array(p),3));g.setAttribute('uv',new T.BufferAttribute(new Float32Array(uv),2));g.setIndex(idx);g.computeVertexNormals();const normals=g.attributes.normal;for(let i=0;i<normals.count;i++)if(Math.hypot(normals.getX(i),normals.getY(i),normals.getZ(i))<.001)normals.setXYZ(i,0,1,0);g.computeBoundingBox();g.computeBoundingSphere();const o=new T.Mesh(g,mat);o.castShadow=shadow;o.receiveShadow=true;return o;}
const mobile=()=>typeof innerWidth!=='undefined'&&(innerWidth<850||matchMedia('(pointer:coarse)').matches);
function add(g,o,name){o.name=name;g.add(o);return o;}
function panelSky(){const m=new T.MeshBasicMaterial({color:'#fff',toneMapped:true,side:T.DoubleSide});m.onBeforeCompile=s=>{s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nvarying vec2 skyUv;').replace('#include <begin_vertex>','#include <begin_vertex>\nskyUv=uv;');s.fragmentShader=s.fragmentShader.replace('#include <common>','#include <common>\nvarying vec2 skyUv;').replace('#include <color_fragment>','#include <color_fragment>\nfloat t=smoothstep(0.,1.,skyUv.y);vec3 sky=mix(vec3(1.15,1.30,1.55),vec3(.43,.64,.96),t);float veil=.035*sin(skyUv.x*11.+skyUv.y*7.);diffuseColor.rgb*=sky+veil;');};m.customProgramCacheKey=()=> 'v4-exterior-sky';return m;}
function archWall(g,M,cx,width,spring,rise,z,depth,wallHeight){
 const x0=cx-width/2,x1=cx+width/2,profile=u=>spring+rise*Math.sqrt(Math.max(0,1-Math.pow(u*2-1,2)));
 // Wall above the opening plus deep curved soffit; the opening itself has no mesh.
 add(g,patch(72,1,(u,v)=>[lerp(x0,x1,u),lerp(profile(u),wallHeight,v),z],M.wall),'Arched opening / upper wall');
 add(g,patch(72,1,(u,v)=>[lerp(x0,x1,u),profile(u),z-v*depth],M.pale),'Rounded window soffit');
 for(const [x,sign] of [[x0,-1],[x1,1]]){
 add(g,patch(10,1,(u,v)=>[x+sign*.055*Math.sin(u*PI/2),spring*v,z-depth*u],M.pale),'Deep window jamb');
 }
}
function wallStrip(g,M,a,b,z,H){if(b<=a)return;add(g,patch(40,1,(u,v)=>[lerp(a,b,u),v*H,z-.10*Math.sin(u*PI)],M.wall),'Integrated wall section');}
function flutes(g,M,cx,w,z,H){
 add(g,patch(120,1,(u,v)=>{const a=u*TAU*5;const d=.032*(.5+.5*Math.cos(a));const rounded=.12*Math.pow(Math.abs(u*2-1),5);return [cx+(u-.5)*w,H*v,z-d-rounded];},M.fluted||M.pale),'Broad fluted pilaster');
 for(const side of [-1,1])add(g,patch(8,1,(u,v)=>[cx+side*(w/2+.18*u),H*v,z-.12-.22*u],M.wall),'Pilaster return');
}
function ceiling(g,M){
 // Broad coved vault, running from the back wall all the way beyond the camera.
 const y=(x,z)=>7.65-.85*Math.exp(-Math.pow((x+5.0)/3.3,2))-.30*Math.cos((z+4)*.16)+.20*Math.sin(x*.17);
 const edge=x=>-4.9+1.85*Math.sin((x+4.5)*.17);
 add(g,patch(120,72,(u,v)=>{const x=-13+26*u,z=-10+23*v;return[x,y(x,z),z];},M.wall),'Continuous curved ceiling',false);
 // A broad lower canopy face integrated into the ceiling; the edge runs out of frame.
 const edgeY=x=>y(x,edge(x))-.42-2.25*Math.exp(-Math.pow((x+5.0)/3.2,2));
 add(g,patch(160,28,(u,v)=>{const x=-13+26*u,z=edge(x)-3.2*v;return[x,lerp(edgeY(x),y(x,z),smooth(v)),z];},M.pale),'Sweeping recessed ceiling canopy',false);
 add(g,patch(128,8,(u,v)=>{const x=-13+26*u,z=edge(x)+.16*Math.sin(v*PI/2);return[x,lerp(edgeY(x),y(x,z),v),z];},M.wall),'Continuous rounded canopy transition',false);
 add(g,patch(160,2,(u,v)=>{const x=-13+26*u;return[x,edgeY(x)+.025+v*.025,edge(x)+.012];},M.lightBright,false),'Concealed ceiling LED');
}
function silk(w,h,M,side){
 const U=mobile()?132:192,V=mobile()?96:144;
 const curtain=patch(U,V,(u,v)=>{const left=side<0,gather=left?(1-.47*Math.sin(v*PI*.91)):(1-.52*Math.sin(v*PI*.86));const centre=side*(left?.64*v-.65*Math.sin(v*PI):.52*Math.sin(v*PI*.84)-.68*v);const phase=TAU*(5.8*u+.36*Math.sin(v*3.1+u*5.2)+.22*Math.sin(u*TAU*2)+.18*v*u);const folds=(.22+.20*v+.10*Math.sin(v*PI))*Math.sin(phase)+.032*Math.sin(phase*2+.6)+.004*Math.sin(u*TAU*19+v*6);const y=h*(1-v)+.12*Math.pow(v,12)*(.5+.5*Math.cos(phase));return[(u-.5)*w*gather+centre,y,folds+.26*Math.sin(v*PI)*Math.sin(u*PI)+.17*v*v];},M.fabric,false);
 // Two travelling waves share the top seam. GPU morphs move the silhouette
 // and its normals together, so the weave catches light as a fold turns.
 const geometry=curtain.geometry,rest=geometry.attributes.position;
 const poses=[],normals=[];
 for(let wave=0;wave<2;wave++)for(let quadrature=0;quadrature<2;quadrature++){
   const pose=rest.clone();
   for(let i=0;i<pose.count;i++){
     const u=geometry.attributes.uv.getX(i),v=geometry.attributes.uv.getY(i);
     const phase=(wave?8.2:3.8)*u-(wave?7.1:4.7)*v+side*.69+quadrature*PI/2;
     const free=v*v*(3-2*v),a=free*Math.sin(phase);
     pose.setXYZ(i,rest.getX(i)+a*(wave?.14:.43),rest.getY(i)+a*v*(wave?.035:.09),rest.getZ(i)+a*(wave?.18:.52));
   }
   const temp=new T.BufferGeometry();temp.setIndex(geometry.index);temp.setAttribute('position',pose);
   temp.computeVertexNormals();poses.push(pose);normals.push(temp.attributes.normal);temp.dispose();
 }
 geometry.morphAttributes.position=poses;geometry.morphAttributes.normal=normals;
 curtain.updateMorphTargets();curtain.frustumCulled=false;curtain.receiveShadow=false;curtain.castShadow=false;
 // Render only the nearest fold: alpha-blending intersecting triangles in mesh order creates horizontal bands.
 const depthMaterial=new T.MeshBasicMaterial({side:T.DoubleSide,transparent:true,opacity:1,colorWrite:false,depthWrite:true,depthTest:true});depthMaterial.forceSinglePass=true;
 const depth=new T.Mesh(geometry,depthMaterial);depth.name='Silk nearest-fold depth pass';depth.frustumCulled=false;depth.castShadow=false;depth.receiveShadow=false;depth.renderOrder=30;depth.morphTargetInfluences=curtain.morphTargetInfluences;curtain.add(depth);curtain.renderOrder=31;
 curtain.userData.applyWind=(seconds,strength)=>{
   const gust=(.78+.22*Math.sin(seconds*.60+side*.35))*strength;
   for(let wave=0;wave<2;wave++){
     const phase=seconds*(wave?1.78:1.03);
     curtain.morphTargetInfluences[2*wave]=gust*Math.cos(phase);
     curtain.morphTargetInfluences[2*wave+1]=gust*Math.sin(phase);
   }
 };
 return curtain;
}
export function heroArchitecture(scene,M){
 const g=new T.Group();scene.add(g);
 const z=-6.9,H=8.5,windows=[[-3.0,1.95,4.35,1.0],[.55,1.45,4.65,.78],[5.75,2.1,4.9,.8]];
 let last=-13;for(const [x,w,s,r] of windows){wallStrip(g,M,last,x-w/2,z,H);archWall(g,M,x,w,s,r,z,1.12,H);last=x+w/2;}wallStrip(g,M,last,13,z,H);
 // Exterior backdrop is distant behind real cut-outs; it cannot conceal their depth.
 add(g,patch(2,2,(u,v)=>[-20+40*u,12*v,-15],panelSky(),false),'Exterior daylight sky');
 for(const [x,w,zz] of [[-5.7,1.5,-5.95],[-4.55,.8,-6.12],[-.65,1.05,-6.15],[3.85,1.5,-5.75],[7.3,1.6,-5.8]])flutes(g,M,x,w,zz,H);
 for(const side of [-1,1])add(g,patch(56,1,(u,v)=>{const a=lerp(0,PI/2,u);return[side*(10.3-2.0*Math.sin(a)),v*H,-6.9+13*(1-Math.cos(a))];},M.wall),'Curved side-wall return');
 ceiling(g,M);
 for(const side of [-1,1]){const c=silk(mobile()?2.35:3.3,8.15,M,side);c.position.set(side*(innerWidth<850?2.30:side>0?4.10:3.80),0,1.7);c.rotation.y=side*.19;add(g,c,side<0?'Left draped silk':'Right draped silk');}
 return g;
}
function bayDepth(x,centres){let d=0;for(const c of centres){const t=Math.abs(x-c);d=Math.max(d,.30*(1-smooth((t-.38)/.52)));}return d;}
function sweep(g,M,side,layer,centres){
 const xfn=u=>side*(1.55+9.9*u),top=u=>layer===0?4.7-2.65*smooth(u)+(side>0?1.65*u*u:0):5.55-1.6*smooth(u)+(side>0?3.2*u*u:0),zf=u=>-2.38-.20*u*u+(layer?-1.20:0);
 const surface=(u,v)=>{const x=xfn(u),h=top(u),recess=layer?0:bayDepth(x,centres)*(1-smooth((v*h-2.55)/.27));return[x,v*h,zf(u)-recess];};
 add(g,patch(mobile()?160:320,mobile()?44:88,surface,M.curvedWall||M.wall,false),'Continuous sculpted '+(side<0?'left':'right')+' wall / '+layer);
 add(g,patch(240,8,(u,v)=>[xfn(u),top(u)+.045*Math.sin(v*PI),zf(u)-v*.32],M.ivory),'Rounded sweeping stone crest');
 add(g,patch(240,3,(u,v)=>[xfn(u),top(u)-.06-v*.022,zf(u)+.009],M.lightBright,false),'Continuous crest lighting');
 // Rear bays are lit by the broad display spotlights, not narrow rectangular emissive outlines.
}
export function collectionArchitecture(scene,M){
 const g=new T.Group();scene.add(g);
 add(g,patch(120,1,(u,v)=>{const a=(u-.5)*2.1;return[11*Math.sin(a),v*11.5,-2.1-9*Math.cos(a)];},M.wall),'Curved continuous background');
 const centres=innerWidth<850?[-2.45,-1.30,1.30,2.45]:[-4.8,-2.7,2.7,4.8];
 for(const side of [-1,1])for(const layer of [1,0])sweep(g,M,side,layer,centres);
 // Central ivory alcove has a recessed horizontal ellipse integrated into a curved surface.
 const rx=2.15,ry=.64,cy=4.43,z=-2.7;
 const outer=(u,v)=>{const a=TAU*u,r=1+v*.11;return[rx*Math.cos(a)*r,cy+ry*Math.sin(a)*r,z-.30*v-.18*Math.cos(a)];};
 // Narrow integrated ellipse, no exposed thick floating band.
 add(g,patch(224,5,(u,v)=>{const a=TAU*u,r=.995+v*.025;return[rx*Math.cos(a)*r,cy+ry*Math.sin(a)*r,z-.18*Math.cos(a)-.018];},M.pale),'Narrow elliptical stone reveal',false);
 add(g,patch(224,3,(u,v)=>{const a=TAU*u,r=1.008+v*.012;return[rx*Math.cos(a)*r,cy+ry*Math.sin(a)*r,z+.012-.18*Math.cos(a)];},M.lightBright,false),'Integrated elliptical luminous contour');
 add(g,patch(100,1,(u,v)=>{const a=(u-.5)*1.5;return[4.4*Math.sin(a),v*11.0,-3.18-.48*(1-Math.cos(a))];},M.pale),'Central recessed architectural surface');
 return g;
}
const L=[[-1.28,-.06,.49,.17,-.25],[-1.52,-.20,.62,.18,-.21],[-1.78,-.34,.83,.19,-.12],[-1.96,-.41,1.06,.20,.04],[-2.03,-.52,1.17,.20,.16],[-2.02,-.58,1.26,.20,.29],[-1.96,-.63,1.32,.19,.38],[-1.83,-.68,1.18,.18,.48],[-1.63,-.72,.92,.16,.60],[-1.36,-.76,.55,.13,.69],[-1.19,-.79,.27,.12,.76]];
const R=[[1.27,-.06,.46,.16,.30],[1.48,-.17,.54,.17,.22],[1.66,-.28,.72,.18,.15],[1.82,-.36,.87,.19,.04],[1.90,-.43,.95,.18,-.04],[1.94,-.48,.99,.18,-.14],[1.91,-.52,.88,.17,-.26],[1.82,-.56,.69,.15,-.38],[1.66,-.59,.48,.13,-.49],[1.50,-.62,.26,.12,-.60],[1.35,-.65,.15,.10,-.68]];
function spline(arr,t,k){const v=t*(arr.length-1),i=Math.min(arr.length-2,Math.floor(v)),f=v-i,a=arr[Math.max(0,i-1)][k],b=arr[i][k],c=arr[i+1][k],d=arr[Math.min(arr.length-1,i+2)][k];return .5*((2*b)+(-a+c)*f+(2*a-5*b+4*c-d)*f*f+(-a+3*b-3*c+d)*f*f*f);}
export function loftFin(height,width,side,M){const g=new T.Group(),arr=side<0?L:R,max=side<0?1.32:.99,N=mobile()?112:220;const profile=(u,v)=>{const x=spline(arr,v,0),z=spline(arr,v,1),w=spline(arr,v,2)*width/max*.72,d=spline(arr,v,3),rot=spline(arr,v,4),a=TAU*u,c=Math.cos(a),s=Math.sin(a),b=.029;const px=(w/2-b)*Math.sign(c)+b*c,pz=(d/2-b)*Math.sign(s)+b*s;return[x+px*Math.cos(rot)-pz*Math.sin(rot),v*height,z+px*Math.sin(rot)+pz*Math.cos(rot)];};
 add(g,patch(40,N,profile,M.fin),'Twisted broad asymmetric marble fin');
 for(const v of [0,1])add(g,patch(40,5,(u,r)=>{const p=profile(u,v);return[lerp(spline(arr,v,0),p[0],r),p[1],lerp(spline(arr,v,1),p[2],r)];},M.fin),'Fin end cap');
 const edgeU=side<0?0:.5;
 add(g,patch(4,N,(u,v)=>{const p=profile(edgeU+(u-.5)*.018,v);return[p[0]-side*.005,p[1],p[2]+.006];},M.lightBright,false),'Continuous luminous inner edge');
 return g;
}

