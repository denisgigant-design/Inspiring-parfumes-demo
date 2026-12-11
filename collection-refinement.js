import * as T from './three-showroom.js?v=9.1';

// Collection-only, custom swept ribbon shells. All geometry is generated in world units.
const V=(x,y,z)=>new T.Vector3(x,y,z);
const mix=(a,b,t)=>a+(b-a)*t;
const clamp=t=>Math.max(0,Math.min(1,t));
function mesh(p,idx,mat,name,shadow=true){
 const geo=new T.BufferGeometry();
 geo.setAttribute('position',new T.BufferAttribute(new Float32Array(p),3));
 geo.setIndex(idx);geo.computeVertexNormals();geo.computeBoundingSphere();
 const o=new T.Mesh(geo,mat);o.name=name;o.castShadow=shadow;o.receiveShadow=true;return o;
}
function sample(a,t){
 const s=clamp(t)*(a.length-1),i=Math.min(a.length-2,Math.floor(s)),f=s-i;
 return a[0].map((_,k)=>{const A=a[Math.max(0,i-1)][k],B=a[i][k],C=a[i+1][k],D=a[Math.min(a.length-1,i+2)][k];return .5*(2*B+(-A+C)*f+(2*A-5*B+4*C-D)*f*f+(-A+3*B-3*C+D)*f*f*f);});
}
function tube(points,r,mat,name,segments=8){
 const p=[],idx=[];
 for(let i=0;i<points.length;i++){
  const c=points[i],t=points[Math.min(i+1,points.length-1)].clone().sub(points[Math.max(0,i-1)]).normalize();
  const a=V(0,0,1).cross(t);if(a.lengthSq()<.001)a.set(1,0,0).cross(t);a.normalize();
  const b=t.clone().cross(a).normalize();
  for(let j=0;j<segments;j++){const h=j*Math.PI*2/segments;const q=c.clone().addScaledVector(a,r*Math.cos(h)).addScaledVector(b,r*Math.sin(h));p.push(q.x,q.y,q.z);}
  if(i)for(let j=0;j<segments;j++){const A=(i-1)*segments+j,B=(i-1)*segments+(j+1)%segments,C=i*segments+j,D=i*segments+(j+1)%segments;idx.push(A,B,C,B,D,C);}
 }
 return mesh(p,idx,mat,name,false);
}
export function collectionRibbons(compact){
 const root=new T.Group();root.name='Open asymmetrical architectural ribbons';
 const ivory=new T.MeshPhysicalMaterial({color:'#f4ede2',roughness:.25,metalness:.15,clearcoat:.50,clearcoatRoughness:.19,side:T.DoubleSide});
 const champagne=new T.MeshPhysicalMaterial({color:'#d8c6aa',metalness:.65,roughness:.27,side:T.DoubleSide});
 const led=new T.MeshPhysicalMaterial({color:'#fff4e3',emissive:'#ffe4b9',emissiveIntensity:3.3,roughness:.45,side:T.DoubleSide});
 const lights=[];
 // x, height fraction, depth, width, twist. Thin shells curve inward at the top.
 const paths=[
 [[-1.10,0,.28,.29,-.20],[-1.40,.17,.08,.44,-.45],[-1.57,.38,-.13,.53,-.68],[-1.48,.61,-.39,.49,-.25],[-1.18,.82,-.66,.35,.32],[-.82,1,-.82,.16,.75]],
 [[1.14,0,.30,.28,.30],[1.43,.19,.04,.43,.55],[1.58,.40,-.18,.47,.70],[1.43,.63,-.43,.40,.30],[1.16,.83,-.59,.26,-.32],[.92,1,-.72,.13,-.65]]
 ];
 paths.forEach((path,j)=>{
  const ribbon=new T.Group();ribbon.name=j?'Short ribbon assembly':'Tall ribbon assembly';const mount=new T.Group();
  mount.name=j?'Upper step orbit':'Lower step orbit';
  mount.position.y=j?.36:.23;
  // The paths start off-axis. Place each foot on its own annular ledge.
  ribbon.position.set(j?.025:-.65,0,-path[0][2]);
  mount.add(ribbon);root.add(mount);
  const side=j?1:-1,H=j?3.12:4.36,N=compact?62:112,S=12,p=[],idx=[],inner=[],outer=[];
  const point=t=>{const a=sample(path,t);return V(a[0],a[1]*H,a[2]);};
  for(let i=0;i<=N;i++){
   const t=i/N,a=sample(path,t),c=point(t),tangent=point(Math.min(1,t+.002)).sub(point(Math.max(0,t-.002))).normalize();
   let w=V(1,0,0).addScaledVector(tangent,-tangent.x).normalize(),n=tangent.clone().cross(w).normalize();
   const wide=w.clone().multiplyScalar(Math.cos(a[4])).addScaledVector(n,Math.sin(a[4]));
   const depth=tangent.clone().cross(wide).normalize();
   const width=a[3]*.5,thick=.032,bevel=.014;
   for(let k=0;k<S;k++){const h=2*Math.PI*k/S,C=Math.cos(h),D=Math.sin(h);const q=c.clone().addScaledVector(wide,(width-bevel)*Math.sign(C)+bevel*C).addScaledVector(depth,(thick-bevel)*Math.sign(D)+bevel*D);p.push(q.x,q.y,q.z);}
   inner.push(c.clone().addScaledVector(wide,-side*(width+.004)));
   outer.push(c.clone().addScaledVector(wide,side*(width+.001)));
   if(i)for(let k=0;k<S;k++){const A=(i-1)*S+k,B=(i-1)*S+(k+1)%S,C=i*S+k,D=i*S+(k+1)%S;idx.push(A,B,C,B,D,C);}
  }
  for(let k=1;k<S-1;k++){idx.push(0,k+1,k,N*S,N*S+k,N*S+k+1);}
  ribbon.add(mesh(p,idx,ivory,j?'Short satin ribbon':'Tall satin ribbon'),tube(outer,.014,champagne,'Champagne outer seam'),tube(inner,.018,champagne,'Champagne inner seam'),tube(inner.map(q=>q.clone().add(V(0,0,.015))),.010,led,'Continuous warm-white luminous seam'));
  for(const t of compact?[.13,.52]:[.08,.32,.61,.85]){const q=inner[Math.round(t*N)],l=new T.PointLight('#ffe4bd',compact?.32:.43,2.4,2);l.position.copy(q).add(V(0,0,.16));l.name='Ribbon indirect warm spill';ribbon.add(l);lights.push(l);}
 });
 return {root,lights};
}

// Real foreground geometry; branch and petal meshes are batched to keep draw calls low.
export function collectionBotanical(compact){
 const root=new T.Group();root.name='Ivory blossom foreground';
 const stem=new T.MeshStandardMaterial({color:'#a48b72',roughness:.85,side:T.DoubleSide});
 const petal=new T.MeshPhysicalMaterial({color:'#f8eee0',roughness:.69,metalness:0,clearcoat:.08,side:T.DoubleSide});
 const core=new T.MeshStandardMaterial({color:'#b8a180',roughness:.85,side:T.DoubleSide});
 let seed=3187;const rand=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;};
 const p=[],idx=[],cp=[],ci=[];
 function blossom(c,r){
  const yaw=rand()*6.28,tilt=(rand()-.5)*.8;
  for(let k=0;k<5;k++){
   const a=yaw+k*6.283/5,base=p.length/3,dir=V(Math.cos(a),Math.sin(a),tilt).normalize(),cross=V(-Math.sin(a),Math.cos(a),.18).normalize();
   for(let i=0;i<=5;i++)for(let j=0;j<=4;j++){const t=i/5,v=j/4*2-1;const q=c.clone().addScaledVector(dir,r*(.20+t*.92)).addScaledVector(cross,r*v*.42*Math.sin(Math.PI*t)).add(V(0,0,r*(.12+.32*t*t+.10*v*v)));p.push(q.x,q.y,q.z);}
   for(let i=0;i<5;i++)for(let j=0;j<4;j++){const a=base+i*5+j;idx.push(a,a+1,a+5,a+1,a+6,a+5);}
  }
  const b=cp.length/3;cp.push(c.x,c.y,c.z+.05);for(let i=0;i<8;i++){const a=i*6.283/8;cp.push(c.x+Math.cos(a)*r*.17,c.y+Math.sin(a)*r*.17,c.z+.025);}for(let i=0;i<8;i++)ci.push(b,b+1+i,b+1+(i+1)%8);
 }
 const stems=compact?3:5;
 for(let i=0;i<stems;i++){
  const h=1.1+rand()*1.25,dx=.18+rand()*.63,base=V(-.30+i*.075,0,-.08+rand()*.20),points=[];
  for(let s=0;s<=20;s++){const t=s/20;points.push(base.clone().add(V(dx*t*t-.16*Math.sin(t*3),h*t,.15*Math.sin(t*2+i))));}
  root.add(tube(points,.010+rand()*.005,stem,'Natural branching stem',6));
  for(let j=0;j<3;j++){
   const b=points[8+j*4],tip=b.clone().add(V((rand()-.30)*.62,.24+rand()*.32,(rand()-.5)*.28)),bend=b.clone().lerp(tip,.55).add(V(0,-.04,.02));
   root.add(tube([b,bend,tip],.006,stem,'Fine botanical twig',5));
   blossom(tip,.065+rand()*.055);if(!compact)blossom(bend,.048+rand()*.035);
  }
  blossom(points[20],.085+rand()*.045);
 }
 const flowers=mesh(p,idx,petal,'Layered ivory blossom petals',false);root.add(flowers,mesh(cp,ci,core,'Flower centres',false));
 return root;
}

