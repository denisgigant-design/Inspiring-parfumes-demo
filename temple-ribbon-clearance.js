import * as T from './three-showroom.js?v=9.1';
// Preserve the reference projection while introducing real, continuous depth into
// a ribbon wherever it would pass across the product's projected silhouette.
// All ring mesh layers are deformed together; no screen-space compositing.
const N=256,TAU=Math.PI*2;
const wrap=i=>(i%N+N)%N;
function bucket(u){return wrap(Math.round(u*N));}
function maxSpread(values,sigma){const out=new Float32Array(N);for(let i=0;i<N;i++){let x=values[i];for(let j=0;j<N;j++){const d=Math.min(Math.abs(i-j),N-Math.abs(i-j));x=Math.max(x,values[j]*Math.exp(-.5*Math.pow(d/sigma,2)));}out[i]=x;}return out;}
function sample(values,u){const x=u*N,i=Math.floor(x),f=x-i;return values[wrap(i)]*(1-f)+values[wrap(i+1)]*f;}
function restore(o){o.traverse(m=>{if(!m.isMesh)return;const p=m.geometry.attributes.position;if(!m.userData.unwarped)m.userData.unwarped=new Float32Array(p.array);else p.array.set(m.userData.unwarped);p.needsUpdate=true;});}
function projectedBounds(camera,box,origin){
 const c=box.getCenter(new T.Vector3()),d=box.getSize(new T.Vector3()),r=Math.hypot(d.x,d.z)*.5;
 const pts=[];for(const x of [c.x-r,c.x+r])for(const y of [box.min.y-.015,box.max.y+.015])for(const z of [c.z-r,c.z+r])pts.push(new T.Vector3(x,y,z));
 const b={left:Infinity,right:-Infinity,bottom:Infinity,top:-Infinity,depth:Infinity,front:-Infinity,center:c.toArray(),radius:r,minY:box.min.y,maxY:box.max.y};
 for(const p of pts){const q=p.clone().project(camera),z=p.clone().applyMatrix4(camera.matrixWorldInverse).z;b.left=Math.min(b.left,q.x);b.right=Math.max(b.right,q.x);b.bottom=Math.min(b.bottom,q.y);b.top=Math.max(b.top,q.y);b.depth=Math.min(b.depth,z);b.front=Math.max(b.front,z);}
 return b;
}
function inside(q,b,pad=.014){return q.x>b.left-pad&&q.x<b.right+pad&&q.y>b.bottom-pad&&q.y<b.top+pad;}
function groundHeight(p,origin){const d=Math.hypot(p.x-origin.position.x,p.z-origin.position.z);return d<1.32?.455:d<2.22?.365:d<2.55?.225:.015;}
export function warpRibbons(orbits,camera,origin,box){
 origin.updateMatrixWorld(true);camera.updateMatrixWorld(true);const b=projectedBounds(camera,box,origin),eye=camera.position.clone(),w=new T.Vector3(),v=new T.Vector3(),q=new T.Vector3(),local=new T.Vector3(),report=[];
 for(const [index,o] of orbits.entries()){
  restore(o);o.updateMatrixWorld(true);const depth=new Float32Array(N),lift=new Float32Array(N);
  // Build a per-path depth constraint from the actual mesh surfaces, including trim.
  o.traverse(m=>{if(!m.isMesh)return;const p=m.geometry.attributes.position,uv=m.geometry.attributes.uv;if(!uv)return;for(let i=0;i<p.count;i++){w.fromBufferAttribute(p,i).applyMatrix4(m.matrixWorld);v.copy(w).applyMatrix4(camera.matrixWorldInverse);q.copy(w).project(camera);if(v.z<-.1&&inside(q,b,.045)){const needed=(b.depth-.22-index*.10)/v.z-1;if(needed>0)depth[bucket(uv.getX(i))]=Math.max(depth[bucket(uv.getX(i))],needed);}}});
  const smoothDepth=maxSpread(depth,9);
  // Preserve actual floor/podium clearance after pushing a section behind.
  o.traverse(m=>{if(!m.isMesh)return;const p=m.geometry.attributes.position,uv=m.geometry.attributes.uv;if(!uv)return;for(let i=0;i<p.count;i++){w.fromBufferAttribute(p,i).applyMatrix4(m.matrixWorld);const f=sample(smoothDepth,uv.getX(i));w.sub(eye).multiplyScalar(1+f).add(eye);const needed=groundHeight(w,origin)+.012-w.y;if(needed>0)lift[bucket(uv.getX(i))]=Math.max(lift[bucket(uv.getX(i))],needed);}});
  const smoothLift=maxSpread(lift,7);
  o.traverse(m=>{if(!m.isMesh)return;const p=m.geometry.attributes.position,uv=m.geometry.attributes.uv,inv=m.matrixWorld.clone().invert();if(!uv)return;for(let i=0;i<p.count;i++){w.fromBufferAttribute(p,i).applyMatrix4(m.matrixWorld);const u=uv.getX(i);w.sub(eye).multiplyScalar(1+sample(smoothDepth,u)).add(eye);w.y+=sample(smoothLift,u);local.copy(w).applyMatrix4(inv);p.setXYZ(i,local.x,local.y,local.z);}p.needsUpdate=true;m.geometry.computeVertexNormals();m.geometry.computeBoundingBox();m.geometry.computeBoundingSphere();});
  const centers=Array.from({length:128},()=>new T.Vector3()),counts=new Uint16Array(128),m=o.children[0],p=m.geometry.attributes.position,uv=m.geometry.attributes.uv,inv=o.matrixWorld.clone().invert();
  for(let i=0;i<p.count;i++){const n=Math.round(uv.getX(i)*128)%128;w.fromBufferAttribute(p,i).applyMatrix4(m.matrixWorld).applyMatrix4(inv);centers[n].add(w);counts[n]++;}
  centers.forEach((v,i)=>{if(counts[i])v.multiplyScalar(1/counts[i]);});o.userData.motionPath=centers;
  let front=0,intersect=0,below=0;
  o.traverse(m=>{if(!m.isMesh)return;const p=m.geometry.attributes.position;for(let i=0;i<p.count;i++){w.fromBufferAttribute(p,i).applyMatrix4(m.matrixWorld);v.copy(w).applyMatrix4(camera.matrixWorldInverse);q.copy(w).project(camera);if(inside(q,b,.008)&&v.z>b.depth-.035)front++;if(w.y>b.minY&&w.y<b.maxY&&Math.hypot(w.x-b.center[0],w.z-b.center[2])<b.radius)intersect++;if(w.y<groundHeight(w,origin)-.015)below++;}});
  report.push({ring:index,front,intersect,below,maxDepthScale:Math.max(...smoothDepth),maxLift:Math.max(...smoothLift)});
 }
 return {bounds:b,clear:report.every(r=>r.front===0&&r.intersect===0&&r.below===0),rings:report};
}
