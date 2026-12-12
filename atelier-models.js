import * as T from './three-showroom.js?v=9.1';

// Profiles are in bottle widths. Both the straight section and the tangent
// between the shoulder and the collar are built into the mesh silhouette.
function loft(rows, circle = false) {
  const pos=[], normals=[], uv=[], indices=[];
  const sides=circle?96:40;
  for(let i=0;i<rows.length;i++){
    const [y,x,z=x,r=x]=rows[i];
    const prev=rows[Math.max(i-1,0)], next=rows[Math.min(i+1,rows.length-1)];
    for(let j=0;j<sides;j++){
      const quadrant=Math.floor(4*j/sides);
      const a=circle?2*Math.PI*j/sides:(quadrant+(j%10)/9)*Math.PI/2;
      const nx=Math.cos(a), nz=Math.sin(a);
      const sx=(quadrant===0||quadrant===3)?1:-1, sz=quadrant<2?1:-1;
      const point=row=>{
        const [,w,d=w,b=w]=row;
        return [sx*(w-b)+nx*b,sz*(d-b)+nz*b];
      };
      const [px,pz]=point(rows[i]), [ax,az]=point(prev), [bx,bz]=point(next);
      const slope=(ax-bx)*nx+(az-bz)*nz, rise=next[0]-prev[0];
      const length=Math.hypot(slope,rise)||1;
      pos.push(px,y,pz);normals.push(nx*rise/length,slope/length,nz*rise/length);
      uv.push(j/sides,i/(rows.length-1));
      if(i){
        const c=i*sides+j,d=i*sides+(j+1)%sides;
        indices.push(c-sides,c,d-sides,d-sides,c,d);
      }
    }
  }
  const geo=new T.BufferGeometry();
  for(const [key,data,size] of [['position',pos,3],['normal',normals,3],['uv',uv,2]]){
    geo.setAttribute(key,new T.BufferAttribute(new Float32Array(data),size));
  }
  geo.setIndex(indices);geo.computeBoundingSphere();geo.computeBoundingBox();
  return geo;
}

const flacon=()=>loft([
  [0,0,0,0],[0,.44,.227,.028],[.002,.469,.252,.035],
  [.008,.485,.268,.044],[.021,.496,.279,.05],[.039,.499,.284,.053],
  [.068,.5,.285,.054],[.18,.5,.285,.054],[.7,.499,.284,.053],
  [1.50,.498,.284,.052],[1.91,.497,.283,.051],[1.952,.497,.283,.051],
  [1.971,.494,.28,.05],[1.988,.484,.27,.046],[1.998,.465,.251,.041],
  [2.002,.436,.234,.041],[2.005,.34,.219,.066],[2.01,.248,.202,.16],
  [2.018,.214,.195,.184],[2.03,.203,.193,.19],[2.048,.199,.19,.19],
  [2.049,.18,.18,.18],[2.049,0,0,0]
]);
const cap=()=>loft([
  [2.143,0],[2.143,.38],[2.145,.405],[2.15,.423],[2.16,.432],[2.177,.436],
  [2.20,.436],[2.41,.435],[2.446,.434],[2.46,.431],[2.469,.423],
  [2.475,.408],[2.48,.35],[2.484,.235],[2.486,0]
],true);
const collar=()=>loft([
  [2.016,0],[2.016,.208],[2.02,.224],[2.026,.231],[2.035,.232],
  [2.107,.232],[2.116,.229],[2.12,.222],[2.121,.205],[2.124,.201],
  [2.13,.201],[2.14,.201],[2.146,.212],[2.15,.222],[2.15,0]
],true);

function makeCase(model){
  const vials=new T.Group();
  vials.name='Four travel sprays';
  vials.add(...model.children.slice());
  vials.position.set(.66,0,.385);
  model.add(vials);
  const box=new T.Group();
  box.name='Discovery Set • hinged presentation box';
  box.position.set(-.35,0,-.076);box.rotation.y=.27;
  model.add(box);
  const paper=new T.MeshStandardMaterial({color:'#e4dfda',roughness:.82});
  const edge=new T.MeshStandardMaterial({color:'#a7a29a',roughness:.92});
  function slab(w,h,d,z,m){
    const block=new T.Mesh(new T.BoxGeometry(w,h,d),m);
    block.position.set(0,.902,z);box.add(block);
  }
  slab(1.59,1.79,.187,-.065,paper);
  slab(1.582,1.786,.014,.032,edge);
  slab(1.602,1.804,.130,.103,paper);
  const c=document.createElement('canvas');c.width=1024;c.height=1152;
  const ctx=c.getContext('2d');
  ctx.fillStyle='#fffcfa';ctx.fillRect(0,0,1024,1152);
  ctx.fillStyle='#1b1815';ctx.textAlign='center';
  ctx.font='600 74px monospace';ctx.fillText('INSPIRED',512,572);
  ctx.font='500 27px Arial';ctx.fillText('P A R F U M S',512,620);
  ctx.fillRect(316,609,94,2);ctx.fillRect(614,609,94,2);
  ctx.font='bold 34px Arial';ctx.fillText('DISCOVERY SET',512,1010);
  ctx.font='22px Arial';ctx.fillText('EAU DE PARFUM',512,1050);
  const map=new T.CanvasTexture(c);map.colorSpace=T.SRGBColorSpace;map.anisotropy=4;
  const face=new T.Mesh(new T.PlaneGeometry(1.601,1.802),new T.MeshStandardMaterial({map,roughness:.88}));
  face.position.set(0,.902,.169);box.add(face);
}

export function refineModel(model,key){
  const kit=key==='iris';
  model.traverse(o=>{
    if(!o.isMesh)return;
    const m=o.material;
    if(!kit){
      if(o.userData.liquid){
        o.geometry=flacon();
        Object.assign(o.userData.liquid,{
          bounds:[-.422,.232,-.222,.422,1.976,.222],
          level:.951,taper:[.038,.017],heel:[.125,.064],chamfer:.021
        });
      }
      if(m.name==='Polished black closure'){
        o.geometry=/collar/i.test(o.name)?collar():cap();
      }
      if(m.name==='Pump stem polymer')o.visible=false;
      if(m.name==='Paper label')o.position.z=.0006;
    }
  });
  if(kit)makeCase(model);
}
