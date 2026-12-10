import * as T from './three-showroom.js?v=9.1';
const cache=new Map(),clamp=(x,a,b)=>Math.max(a,Math.min(b,x)),smooth=x=>{x=clamp(x,0,1);return x*x*(3-2*x);},mix=(a,b,t)=>a+(b-a)*t,mod=(n,k)=>(n%k+k)%k;
function hash(x,y,seed){let z=Math.imul(x+seed,374761393)+Math.imul(y-seed,668265263);z=Math.imul(z^(z>>>13),1274126177);return ((z^(z>>>16))>>>0)/4294967295;}
function noise(x,y,k,seed){x*=k;y*=k;const i=Math.floor(x),j=Math.floor(y),u=smooth(x-i),v=smooth(y-j),a=mod(i,k),b=mod(j,k),aa=(a+1)%k,bb=(b+1)%k;return mix(mix(hash(a,b,seed),hash(aa,b,seed),u),mix(hash(a,bb,seed),hash(aa,bb,seed),u),v);}
function fb(x,y,seed){return noise(x,y,3,seed)*.52+noise(x,y,7,seed+7)*.28+noise(x,y,17,seed+19)*.14+noise(x,y,41,seed+31)*.06;}
function cells(x,y,k,seed){x*=k;y*=k;const i=Math.floor(x),j=Math.floor(y);let f=99,g=99;for(let b=-1;b<=1;b++)for(let a=-1;a<=1;a++){const ix=i+a,iy=j+b,xx=ix+.16+.68*hash(mod(ix,k),mod(iy,k),seed),yy=iy+.16+.68*hash(mod(ix,k),mod(iy,k),seed+11),d=(xx-x)*(xx-x)+(yy-y)*(yy-y);if(d<f){g=f;f=d;}else if(d<g)g=d;}return Math.sqrt(g)-Math.sqrt(f);}
export function marbleMaps(family='calacatta'){
 if(cache.has(family))return cache.get(family);if(typeof document==='undefined')return null;
 const compact=innerWidth<850||matchMedia('(pointer:coarse)').matches,test=new URLSearchParams(location.search).has('verify');
 const seed={calacatta:101,carrara:237,pearl:391,floor:547,honed:761}[family]||101,strength={calacatta:1,carrara:.70,pearl:.48,floor:.85,honed:.60}[family]||1;
 const N=test?384:compact?512:1024,make=()=>{const c=document.createElement('canvas');c.width=c.height=N;const ctx=c.getContext('2d');if(!ctx)throw Error('Marble texture canvas unavailable');return {c,ctx,im:ctx.createImageData(N,N)};};
 const col=make(),rough=make(),normal=make(),H=new Float32Array(N*N);
 for(let y=0;y<N;y++)for(let x=0;x<N;x++){const u=x/N,v=y/N,f=fb(u,v,seed),w=fb(u+.31,v-.17,seed+81),a=u+(f-.5)*.24,b=v+(w-.5)*.29,q=fb(a,b,seed+99),fine=noise(a,b,61,seed+4),d=cells(a,b,5,seed+19),e=cells(a+.04*(fine-.5),b+.035*(q-.5),11,seed+73);
 const core=(1-smooth(d/(.027+.047*q)))*smooth((q-.24)*2.5),halo=(1-smooth(d/.19))*.24*smooth((f-.25)*2.6),hair=(1-smooth(e/(.012+.019*f)))*.38*smooth((w-.40)*2.8),veins=clamp((core+halo+hair)*strength,0,1),cloud=(f-.5)*17+(q-.5)*12,crystal=(hash(x,y,seed+8)-.5)*2.5,base=246+cloud+crystal,depth=veins*(49+q*19),i=(y*N+x)*4;
 col.im.data[i]=clamp(base-depth+1,0,255);col.im.data[i+1]=clamp(base-depth*1.12-2,0,255);col.im.data[i+2]=clamp(base-depth*1.26-6,0,255);col.im.data[i+3]=255;
 const rr=clamp(128+(q-.5)*67+veins*35,0,255);rough.im.data[i]=rough.im.data[i+1]=rough.im.data[i+2]=rr;rough.im.data[i+3]=255;H[y*N+x]=q*.30+veins*.19+fine*.025;
 }
 for(let y=0;y<N;y++)for(let x=0;x<N;x++){const dx=H[y*N+(x+1)%N]-H[y*N+mod(x-1,N)],dy=H[((y+1)%N)*N+x]-H[mod(y-1,N)*N+x],nx=-dx*2.7,ny=-dy*2.7,k=Math.hypot(nx,ny,1),i=(y*N+x)*4;normal.im.data[i]=128+127*nx/k;normal.im.data[i+1]=128+127*ny/k;normal.im.data[i+2]=128+127/k;normal.im.data[i+3]=255;}
 function upload(o,color=false){o.ctx.putImageData(o.im,0,0);const t=new T.CanvasTexture(o.c);t.wrapS=t.wrapT=1000;t.anisotropy=compact?4:8;if(color)t.colorSpace=T.SRGBColorSpace;return t;}
 const maps={color:upload(col,true),roughness:upload(rough),normal:upload(normal),resolution:N,family};cache.set(family,maps);return maps;
}
