import * as T from './three-showroom.js?v=9.1';
export function createPhotographicPipeline(renderer,floor,settings){
 const compact=matchMedia('(pointer:coarse)').matches||innerWidth<850;const supported=renderer.extensions.has('EXT_color_buffer_float');
 if(!supported)return {supported:false,render:(s,c)=>{renderer.render(s,c);return {...renderer.info.render};}};
 const sample=floor.getRenderTarget(),RT=sample.constructor,make=(depth)=>new RT(1,1,{type:sample.texture.type,depthBuffer:depth,stencilBuffer:false});
 const main=make(true),bright=make(false),soft=make(false);main.samples=compact?0:Math.min(renderer.capabilities.maxSamples||0,2);const screen=new T.Scene(),camera=new T.PerspectiveCamera(),quad=new T.Mesh(new T.PlaneGeometry(2,2),new T.MeshBasicMaterial());
 quad.frustumCulled=false;screen.add(quad);
 const vertex='varying vec2 qUV;void main(){qUV=uv;gl_Position=vec4(position.xy,0.,1.);}';
 const extract=new T.ShaderMaterial({vertexShader:vertex,fragmentShader:'uniform sampler2D image;uniform float threshold;varying vec2 qUV;void main(){vec3 c=texture2D(image,qUV).rgb;float y=max(max(c.r,c.g),c.b);float k=smoothstep(threshold*.85,threshold*1.15+0.001,y);gl_FragColor=vec4(min(c,vec3(9.))*k,1.);}',uniforms:{image:{value:main.texture},threshold:{value:1.25}},depthTest:false,depthWrite:false,toneMapped:false});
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
 const output=new T.ShaderMaterial({vertexShader:vertex,fragmentShader:`uniform sampler2D image,bloom;uniform float strength,warmth,highlightWarmth,contrast,saturation,diagnostic;uniform sampler2D planar;varying vec2 qUV;
 void main(){vec3 c=texture2D(image,qUV).rgb;vec3 b=texture2D(bloom,qUV).rgb;
 c+=b*strength/(1.+.13*dot(b,vec3(.2126,.7152,.0722)));float y=dot(c,vec3(.2126,.7152,.0722));c=mix(vec3(y),c,saturation);float hi=smoothstep(.35,2.0,y);float lo=1.-smoothstep(.04,.4,y);c*=vec3(1.+warmth*.25+highlightWarmth*.18*hi,1.,1.-warmth*.28-highlightWarmth*.25*hi+lo*.025);c=max(vec3(0.),(c-.18)*contrast+.18);
 if(diagnostic>1.5)c=texture2D(planar,qUV).rgb;else if(diagnostic>.5){float clip=max(max(c.r,c.g),c.b);c=mix(c*.35,vec3(2.,0.,.05),smoothstep(.85,1.25,clip));}gl_FragColor=vec4(c,1.);
 #include <tonemapping_fragment>
 #include <colorspace_fragment>
 }`,uniforms:{image:{value:main.texture},bloom:{value:bright.texture},strength:{value:.30},warmth:{value:.035},highlightWarmth:{value:.12},contrast:{value:1.06},saturation:{value:.96},diagnostic:{value:0},planar:{value:sample.texture}},depthTest:false,depthWrite:false,toneMapped:true});
 let w=0,h=0;return {supported:true,render(scene,cam){
  const W=renderer.domElement.width,H=renderer.domElement.height;if(W!==w||H!==h){w=W;h=H;main.setSize(w,h);bright.setSize(Math.max(1,Math.floor(w/(compact?5:4))),Math.max(1,Math.floor(h/(compact?5:4))));soft.setSize(bright.width,bright.height);}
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
