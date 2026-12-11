import * as T from './three-showroom.js?v=9.1';
import {appleGPU,appleTouch,compactGPU} from './temple-quality-v5.js?v=26';
export function createPhotographicPipeline(renderer,floor,settings){
 const compact=compactGPU;const supported=renderer.extensions.has('EXT_color_buffer_float');
 if(!supported)return {supported:false,render:(s,c)=>{renderer.render(s,c);return {...renderer.info.render};}};
 const sample=floor.getRenderTarget(),RT=sample.constructor,make=(depth)=>new RT(1,1,{type:sample.texture.type,depthBuffer:depth,stencilBuffer:false});
 const main=make(true),bright=make(false),soft=make(false);main.samples=Math.min(renderer.capabilities.maxSamples||0,2);
 // The HDR target, not the default canvas, needs antialiasing. On mobile choose only a supported half-float sample count.
 {main.samples=0;try{const gl=renderer.getContext();const supported=Array.from(gl.getInternalformatParameter(gl.RENDERBUFFER,gl.RGBA16F,gl.SAMPLES)||[]);main.samples=supported.filter(n=>n>0&&n<=(appleGPU?0:compact?2:4)).sort((a,b)=>b-a)[0]||0;}catch{main.samples=0;}}const screen=new T.Scene(),camera=new T.PerspectiveCamera(),quad=new T.Mesh(new T.PlaneGeometry(2,2),new T.MeshBasicMaterial());
 quad.frustumCulled=false;screen.add(quad);
 const vertex='varying vec2 qUV;void main(){qUV=uv;gl_Position=vec4(position.xy,0.,1.);}';
 // Integrate bright subpixels over the downsample footprint before blurring.
 const extract=new T.ShaderMaterial({vertexShader:vertex,fragmentShader:`
 uniform sampler2D image;uniform float threshold;uniform vec2 footprint;varying vec2 qUV;
 void main(){
   vec3 glow=vec3(0.);
   for(int j=0;j<3;j++)for(int i=0;i<3;i++){
     vec3 c=texture2D(image,qUV+(vec2(float(i),float(j))-1.)*footprint/3.).rgb;
     float peak=max(max(c.r,c.g),c.b);
     glow+=min(c,vec3(7.))*smoothstep(threshold*.65,threshold*1.35,peak);
   }
   gl_FragColor=vec4(glow/9.,1.);
 }`,uniforms:{image:{value:main.texture},threshold:{value:1.25},footprint:{value:[1,1]}},depthTest:false,depthWrite:false,toneMapped:false});
 // Blur thresholded light in two directions before compositing. A few isolated
 // samples on the final image turn a narrow LED into a row of bright dots.
 const blur=new T.ShaderMaterial({
  vertexShader:vertex, depthTest:false, depthWrite:false, toneMapped:false,
  uniforms:{image:{value:null},direction:{value:[0,0]}},
  fragmentShader:`uniform sampler2D image; uniform vec2 direction; varying vec2 qUV;
  void main(){
    vec3 glow=texture2D(image,qUV).rgb*.227027;
    glow+=(texture2D(image,qUV+direction*1.384615).rgb+texture2D(image,qUV-direction*1.384615).rgb)*.316216;
    glow+=(texture2D(image,qUV+direction*3.230769).rgb+texture2D(image,qUV-direction*3.230769).rgb)*.070270;
    gl_FragColor=vec4(glow,1.);
  }`
 });
 const output=new T.ShaderMaterial({vertexShader:vertex,fragmentShader:`uniform sampler2D image,bloom;uniform float strength,warmth,highlightWarmth,contrast,saturation,diagnostic,edgeAA;uniform vec2 pixel;uniform sampler2D planar;varying vec2 qUV;
 float aaLuma(vec3 c){float y=dot(c,vec3(.2126,.7152,.0722));return y/(1.+y);}
 vec3 aaScene(vec2 uv){vec3 center=texture2D(image,uv).rgb;if(edgeAA<.01)return center;
 float nw=aaLuma(texture2D(image,uv+pixel*vec2(-1.,1.)).rgb),ne=aaLuma(texture2D(image,uv+pixel).rgb),sw=aaLuma(texture2D(image,uv-pixel).rgb),se=aaLuma(texture2D(image,uv+pixel*vec2(1.,-1.)).rgb),m=aaLuma(center);
 float lo=min(m,min(min(nw,ne),min(sw,se))),hi=max(m,max(max(nw,ne),max(sw,se)));if(hi-lo<max(.014,hi*.075))return center;
 vec2 dir=vec2(-((nw+ne)-(sw+se)),(nw+sw)-(ne+se));float reduce=max((nw+ne+sw+se)*.03125,.0078);dir=clamp(dir/(min(abs(dir.x),abs(dir.y))+reduce),vec2(-4.),vec2(4.))*pixel;
 vec3 a=.5*(texture2D(image,uv-dir/6.).rgb+texture2D(image,uv+dir/6.).rgb);vec3 b=a*.5+.25*(texture2D(image,uv-dir*.5).rgb+texture2D(image,uv+dir*.5).rgb);float y=aaLuma(b);return mix(center,(y<lo||y>hi)?a:b,edgeAA);}
 void main(){vec3 c=aaScene(qUV);vec3 b=texture2D(bloom,qUV).rgb;
 c+=b*strength/(1.+.13*dot(b,vec3(.2126,.7152,.0722)));float y=dot(c,vec3(.2126,.7152,.0722));c=mix(vec3(y),c,saturation);float hi=smoothstep(.35,2.0,y);float lo=1.-smoothstep(.04,.4,y);c*=vec3(1.+warmth*.25+highlightWarmth*.18*hi,1.,1.-warmth*.28-highlightWarmth*.25*hi+lo*.025);c=max(vec3(0.),(c-.18)*contrast+.18);
 if(diagnostic>1.5)c=texture2D(planar,qUV).rgb;else if(diagnostic>.5){float clip=max(max(c.r,c.g),c.b);c=mix(c*.35,vec3(2.,0.,.05),smoothstep(.85,1.25,clip));}gl_FragColor=vec4(c,1.);
 #include <tonemapping_fragment>
 #include <colorspace_fragment>
 }`,uniforms:{image:{value:main.texture},bloom:{value:bright.texture},pixel:{value:[1,1]},edgeAA:{value:main.samples>0?.60:.92},strength:{value:.30},warmth:{value:.035},highlightWarmth:{value:.12},contrast:{value:1.06},saturation:{value:.96},diagnostic:{value:0},planar:{value:sample.texture}},depthTest:false,depthWrite:false,toneMapped:true});
 let w=0,h=0;return {supported:true,render(scene,cam){
  const W=renderer.domElement.width,H=renderer.domElement.height;if(W!==w||H!==h){w=W;h=H;main.setSize(w,h);output.uniforms.pixel.value=[1/Math.max(1,w),1/Math.max(1,h)];bright.setSize(Math.max(1,Math.floor(w/(appleTouch?6:appleGPU?5:compact?4:3))),Math.max(1,Math.floor(h/(compact?4:3))));soft.setSize(bright.width,bright.height);extract.uniforms.footprint.value=[1/bright.width,1/bright.height];}
  const before=renderer.getRenderTarget();let counts;floor.userData.mainTarget=main;
  try{renderer.setRenderTarget(main);renderer.render(scene,cam);counts={...renderer.info.render};extract.uniforms.threshold.value=Math.max(.01,settings.bloomThreshold);quad.material=extract;renderer.setRenderTarget(bright);renderer.render(screen,camera);
  const reach=.65+settings.bloomRadius;
  quad.material=blur;
  blur.uniforms.image.value=bright.texture;blur.uniforms.direction.value=[reach/bright.width,0];
  renderer.setRenderTarget(soft);renderer.render(screen,camera);
  blur.uniforms.image.value=soft.texture;blur.uniforms.direction.value=[0,reach/bright.height];
  renderer.setRenderTarget(bright);renderer.render(screen,camera);
  quad.material=output;
  for(const [u,k] of [['strength','bloomStrength'],['warmth','warmth'],['highlightWarmth','highlightWarmth'],['contrast','contrast'],['saturation','saturation']])output.uniforms[u].value=settings[k];
  output.uniforms.diagnostic.value=settings.debugOutput==='reflection'?2:settings.debugOutput==='clip'?1:0;renderer.setRenderTarget(before);renderer.render(screen,camera);return counts;
  }finally{renderer.setRenderTarget(before);floor.userData.mainTarget=null;}
 }};
}

