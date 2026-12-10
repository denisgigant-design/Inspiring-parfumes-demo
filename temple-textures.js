import * as T from './three-showroom.js?v=9.1';
let cached;
function smooth(t){return t*t*(3-2*t);}
function hash(x,y){let v=Math.imul(x,374761393)+Math.imul(y,668265263);v=Math.imul(v^(v>>>13),1274126177);return ((v^(v>>>16))>>>0)/4294967295;}
function noise(x,y){let i=Math.floor(x),j=Math.floor(y),u=smooth(x-i),v=smooth(y-j);return (hash(i,j)*(1-u)+hash(i+1,j)*u)*(1-v)+(hash(i,j+1)*(1-u)+hash(i+1,j+1)*u)*v;}
function fb(x,y){return noise(x,y)*.55+noise(x*2.03+7,y*2.03)*.27+noise(x*4.11,y*4.11+3)*.12+noise(x*8.15,y*8.15)*.06;}
export function marbleMaps(){
 if(cached)return cached;if(typeof document==='undefined')return null;
 const mobile=innerWidth<850||matchMedia('(pointer:coarse)').matches,test=new URLSearchParams(location.search).has('verify'),N=test?256:mobile?384:768,full=test?512:mobile?1024:2048,dataSize=test?512:mobile?512:1024;
 const create=()=>{const c=document.createElement('canvas');c.width=c.height=N;const ctx=c.getContext('2d');return {c,ctx,img:ctx.createImageData(N,N)};};
 const col=create(),rough=create(),normal=create(),height=new Float32Array(N*N);
 for(let y=0;y<N;y++)for(let x=0;x<N;x++){const u=x/N*4,v=y/N*4,f=fb(u*.9,v*.9),w=fb(u*1.1+f*2,v*1.2-f*1.8),q=fb(u*2.7+w,v*2.1-w),phase=u*.56+v*.39+(w-.5)*1.75+(q-.5)*.24;
 const vein=Math.exp(-Math.pow(Math.sin(phase*5.7)/.085,2))*Math.max(0,Math.min(1,(q-.28)*3.2));
 const secondary=Math.exp(-Math.pow(Math.sin(phase*13.4+.12)/.05,2))*.18*Math.max(0,(f-.3)*2);
 const cloud=(f-.5)*15,shade=vein*23+secondary*12,i=(y*N+x)*4;let c=238+cloud-shade;
 col.img.data[i]=c+3;col.img.data[i+1]=c+1;col.img.data[i+2]=c-2;col.img.data[i+3]=255;
 const r=128+(q-.5)*29+vein*13;rough.img.data[i]=rough.img.data[i+1]=rough.img.data[i+2]=r;rough.img.data[i+3]=255;height[y*N+x]=q*.12+vein*.06;
 }
 for(let y=0;y<N;y++)for(let x=0;x<N;x++){const i=(y*N+x)*4,dx=height[y*N+Math.min(N-1,x+1)]-height[y*N+Math.max(0,x-1)],dy=height[Math.min(N-1,y+1)*N+x]-height[Math.max(0,y-1)*N+x],nx=-dx*2,ny=-dy*2,l=Math.hypot(nx,ny,1);normal.img.data[i]=128+127*nx/l;normal.img.data[i+1]=128+127*ny/l;normal.img.data[i+2]=128+127/l;normal.img.data[i+3]=255;}
 function upload(o,size,color=false){o.ctx.putImageData(o.img,0,0);const c=document.createElement('canvas');c.width=c.height=size;const ctx=c.getContext('2d');ctx.imageSmoothingQuality='high';ctx.drawImage(o.c,0,0,size,size);const t=new T.CanvasTexture(c);t.wrapS=t.wrapT=1000;t.anisotropy=8;if(color)t.colorSpace=T.SRGBColorSpace;return t;}
 cached={color:upload(col,full,true),roughness:upload(rough,dataSize),normal:upload(normal,dataSize)};return cached;
}
