import {Color,Vector3,ShaderMaterial} from './three-showroom.js?v=9.1';

// Shared by the showroom and the lazily mounted card renderer.
const finish = Object.fromEntries(Object.entries({frost:78,blur:70,whiteness:42,opacity:56})
  .map(([key, value]) => [key, {value:value / 100}]));
function syncFinish() {
  for (const [key, uniform] of Object.entries(finish)) {
    const value = window.perfumeGlassFinish?.[key];
    if (Number.isFinite(value)) uniform.value = Math.max(0, Math.min(1, value / 100));
  }
}
syncFinish();
window.addEventListener('perfume-glass-change', syncFinish);

// Integrate the tinted liquid along the viewing ray inside the glass shell.
// The clear headspace and glass heel stay outside the integration bounds.
const volume = `
varying vec3 bottlePoint, glassNormal;
uniform vec3 bottleEye, fluidMin, fluidMax, fluidTint, fluidMotion;
uniform float finishDensity, frost, blur, whiteness, opacityControl;
uniform vec2 taper, heel;
uniform float fillHeight, cylindrical, fluidLight, cornerCut, heelBevel, idleMotion;
void sampleFragrance(out float depth, out float rim) {
  vec3 incident = normalize(bottlePoint - bottleEye);
  vec3 ray = mix(incident, refract(incident, normalize(glassNormal), .68), .78);
  vec3 safeRay = mix(vec3(1.),sign(ray),step(.00001,abs(ray))) * max(vec3(.00001),abs(ray));
  vec3 a=(fluidMin-bottlePoint)/safeRay, b=(fluidMax-bottlePoint)/safeRay;
  vec3 nearHit=min(a,b), farHit=max(a,b);
  float nearT=max(0.,max(nearHit.x,max(nearHit.y,nearHit.z)));
  float farT=min(farHit.x,min(farHit.y,farHit.z));
  depth=0.; rim=0.;
  if(farT<=nearT)return;
  vec3 halfSize=(fluidMax-fluidMin)*.5, center=(fluidMax+fluidMin)*.5;
  float stepLength=(farT-nearT)/18.;
  float slopeWidth=max(.003,stepLength*(.7+abs(ray.y-dot(ray.xz,fluidMotion.xy))));
  for(int i=0;i<18;i++){
    vec3 p=bottlePoint+ray*(nearT+(float(i)+.5)*stepLength);
    vec2 pos=(p.xz-center.xz)/halfSize.xz;
    float h=clamp((p.y-fluidMin.y)/max(heel.x,.0001),0.,1.);
    float curve=1.-sqrt(max(0.,1.-(1.-h)*(1.-h)));
    float normalizedY=clamp((p.y-fluidMin.y)/(fluidMax.y-fluidMin.y),0.,1.);
    vec2 sideGap=halfSize.xz-abs(p.xz-center.xz)-taper*(1.-normalizedY)-heel*curve;
    float diagonalGap=(sideGap.x+sideGap.y-cornerCut)*.70710678;
    float wallGap=min(min(sideGap.x,sideGap.y),diagonalGap);
    // The short bevel above the heavy heel meets straight inner walls.
    float heelInset=max(0.,heelBevel-(p.y-fluidMin.y));
    float edgeWidth=max(.004,stepLength*.49);float flatEdge=smoothstep(-edgeWidth,edgeWidth,wallGap-heelInset);
    float radial=length(pos);
    float edge=mix(flatEdge,1.-smoothstep(.94,1.02,radial),cylindrical);
    float level=mix(fluidMin.y,fluidMax.y,fillHeight)+dot(p.xz-center.xz,fluidMotion.xy);
    float meniscus=mix(.005*exp(-max(0.,wallGap)/.008),halfSize.x*.033*pow(min(1.,radial),5.),cylindrical);
    float phase=fluidMotion.z*.95*idleMotion;
    float swell=.007*sin(3.8*pos.x+1.6*pos.y-phase)+.003*cos(6.2*pos.x-2.7*pos.y+.65*phase);
    level+=halfSize.x*swell+meniscus+halfSize.x*.055*length(fluidMotion.xy)*sin(5.*pos.x+3.*pos.y-fluidMotion.z*5.);
    float dh=level-p.y;
    depth+=edge*smoothstep(-slopeWidth,slopeWidth,dh)*stepLength;
    rim=max(rim,edge*(1.-smoothstep(.002*halfSize.y,.008*halfSize.y+slopeWidth,abs(dh))));
  }
  depth/=2.*halfSize.z;
}
`;


// A single forward pass for etched glass. The path inside the bottle, the
// meniscus and the two long reflected windows all move with the viewer.
export function addLiquidRefraction(mesh,definition,product){
  const b=definition.bounds, vial=!!definition.cylinder;
  const amber=new Color(definition.color).b<.28;
  const eye=new Vector3();
  const uniforms={
    bottleEye:{value:eye},fluidMin:{value:new Vector3(...b.slice(0,3))},
    fluidMax:{value:new Vector3(...b.slice(3))},fluidTint:{value:new Color(definition.color)},
    fluidMotion:{value:product.fluidMotion},fluidLight:product.fluidLight,
    taper:{value:definition.taper??[0,0]},heel:{value:definition.heel??[.001,.001]},
    cornerCut:{value:definition.chamfer??0},heelBevel:{value:0},
    fillHeight:{value:definition.level},cylindrical:{value:vial?1:0},
    idleMotion:{value:matchMedia('(prefers-reduced-motion: reduce)').matches?0:1},
    finishDensity:{value:amber?.63:.94},frost:finish.frost,blur:finish.blur,
    whiteness:finish.whiteness,opacityControl:finish.opacity,illumination:{value:1}
  };
  mesh.userData.liquidEye=eye;
  mesh.material=new ShaderMaterial({
    name:'Etched glass and perfume',uniforms,transparent:true,depthWrite:true,
    vertexShader:`
    varying vec3 bottlePoint, glassNormal, viewN, viewP;
    void main(){
      bottlePoint=position;glassNormal=normal;
      vec4 mv=modelViewMatrix*vec4(position,1.);
      viewP=mv.xyz;viewN=normalMatrix*normal;
      gl_Position=projectionMatrix*mv;
    }`,
    fragmentShader:volume+`
    varying vec3 viewN,viewP;
    uniform float illumination;
    float bell(float v){return exp(-v*v);}
    float speck(vec3 v){
      v=fract(v*vec3(.1031,.1030,.0973));
      v+=dot(v,v.yzx+33.33);
      return fract((v.x+v.y)*v.z);
    }
    void main(){
      vec3 N=normalize(viewN),V=normalize(-viewP);
      vec3 R=reflect(-V,N);
      vec3 L=normalize(vec3(-.72,.63,.54));
      float fres=pow(1.-clamp(dot(N,V),0.,1.),3.);
      vec3 halfSize=(fluidMax-fluidMin)*.5, mid=(fluidMin+fluidMax)*.5;
      vec3 q=(bottlePoint-mid)/halfSize;
      vec3 local=normalize(glassNormal);
      vec2 axis=mix(vec2(q.x,q.z),vec2(q.z,q.x),smoothstep(.3,.75,abs(local.x)));
      float border=mix(abs(axis.x),0.,cylindrical);
      float hh=1.-smoothstep(-1.25,-.85,q.y);
      float edge=smoothstep(.72,1.18,border);
      float water,crest;sampleFragrance(water,crest);
      float wet=smoothstep(.01,.83,water);
      float pale=smoothstep(.68,.92,finishDensity);
      float diffusion=clamp(frost*(.26+.28*edge+.50*hh+.21*pale),.0,.95);
      float grain=(speck(floor(bottlePoint*480.))-.5)*.043*diffusion;
      float leftGlow=bell((axis.x+.68)/.62),rightFlag=bell((axis.x-.91)/.21);
      float crown=bell((q.y-1.026)/.057);
      float heel=bell((q.y+1.155)/.115);
      float lower=bell((q.y+.984)/.077);
      float edgeShade=bell((border-1.145)/.046);
      float incident=.65+.26*dot(N,L)+.09*N.y+.09*leftGlow-.145*rightFlag;
      vec3 glass=mix(vec3(.94,.83,.76),vec3(.946,.933,.89),pale)*incident;
      glass*=1.-.26*edgeShade-.20*crown-.18*heel-.14*fres;
      glass+=.13*lower+.28*bell((border-1.075)/.042);
      // Beer–Lambert absorption with diffuse backlight behind the frosted cavity.
      vec3 dye=mix(max(fluidTint,vec3(.00035)),vec3(.8,.802,.616),.21*pale);
      vec3 trans=exp(log(dye)*min(1.7,water)*mix(1.25,1.72,pale));
      vec3 juice=trans*(.86+.21*leftGlow+.095*q.y+.15*bell((q.y+.76)/.29)-.14*rightFlag);
      juice*=mix(vec3(1.4,.91,.64),vec3(.93,.96,.96),pale);
      juice*=1.+.095*(fluidLight-1.);
      juice*=1.-.22*bell((border-.875)/.081)-.18*bell((q.y-.867)/.05);
      float haze=(.010+.095*pale+.12*hh+.036*edge)*diffusion*whiteness*2.35;
      vec3 result=mix(glass,mix(juice,glass,haze),wet);
      // The glass pump is subtly visible at the neck and behind the lower label.
      vec3 sight=normalize(bottleEye-bottlePoint);
      float stemX=bottlePoint.x-(bottlePoint.z-mid.z)*sight.x/max(.35,abs(sight.z))*sign(sight.z);
      float stem=bell((stemX+.018)/(.017+.015*blur))*(1.-cylindrical)*smoothstep(-1.,-.8,q.y);
      result*=1.-stem*(.042+.23*smoothstep(.70,1.05,q.y));
      result*=1.-(1.-cylindrical)*.29*bell(q.x/.44)*smoothstep(.82,1.12,q.y);
      float strip=bell((R.x+.73)/(.08+.08*diffusion))+.56*bell((R.x-.86)/.056);
      float glint=bell((R.y-.84)/.072)+.58*bell((R.y+.77)/.09);
      result+=vec3(.96,.97,1.)*(strip*.62+glint*.65+fres*.21+grain);
      result+=vec3(1.,.80,.52)*crest*(.1+.2*leftGlow);
      result*=illumination;
      float alpha=clamp(.65+.16*diffusion+.13*opacityControl+.22*wet+.08*fres,.54,.998);
      gl_FragColor=vec4(max(result,vec3(0.)),alpha);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
    }`
  });
}
export function bindLiquidCamera(bottle){
  const eye=new Vector3();
  bottle.traverse(mesh=>{
    if(!mesh.userData.liquidEye)return;
    mesh.onBeforeRender=(_r,_s,camera)=>{
      camera.getWorldPosition(eye);
      mesh.material.uniforms.illumination.value=.70+.42*_s.environmentIntensity;
      mesh.userData.liquidEye.copy(mesh.worldToLocal(eye));
    };
  });
}


// A damped surface response shared by the showroom and the smaller card views.
export function updateSurface(state, motion, yawSpeed, pitchSpeed, pitch, dt, time) {
  const x = Math.max(-.145, Math.min(.145,-yawSpeed*.042));
  const y = Math.max(-.18, Math.min(.18,-Math.tan(pitch)-pitchSpeed*.030));
  const duration=Math.min(.09,Math.max(0,dt));
  const steps=Math.max(1,Math.ceil(duration*120));
  const step=duration/steps;
  for(let i=0;i<steps;i++){
    state.vx+=((x-state.x)*118-state.vx*9.5)*step;
    state.vy+=((y-state.y)*118-state.vy*9.5)*step;
    state.x+=state.vx*step;state.y+=state.vy*step;
  }
  // With only 4.5% headspace, limit the slope before it reaches the shoulder.
  const scale=Math.min(1,.073/(Math.abs(state.x)*.42+Math.abs(state.y)*.222+.000001));
  motion.set(state.x*scale,state.y*scale,time);
  return Math.abs(y-state.y)+Math.abs(x-state.x)+Math.abs(state.vx)+Math.abs(state.vy)>.0005;
}
