import {Color,Vector3} from './three-showroom.js?v=9.1';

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
  vec3 ray = normalize(bottlePoint - bottleEye);
  vec3 safeRay = mix(vec3(1.),sign(ray),step(.00001,abs(ray))) * max(vec3(.00001),abs(ray));
  vec3 a=(fluidMin-bottlePoint)/safeRay, b=(fluidMax-bottlePoint)/safeRay;
  vec3 nearHit=min(a,b), farHit=max(a,b);
  float nearT=max(0.,max(nearHit.x,max(nearHit.y,nearHit.z)));
  float farT=min(farHit.x,min(farHit.y,farHit.z));
  depth=0.; rim=0.;
  if(farT<=nearT)return;
  vec3 halfSize=(fluidMax-fluidMin)*.5, center=(fluidMax+fluidMin)*.5;
  float stepLength=(farT-nearT)/32.;
  float slopeWidth=max(.003,stepLength*(.7+abs(ray.y-dot(ray.xz,fluidMotion.xy))));
  for(int i=0;i<32;i++){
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
    float edgeWidth=max(.004,stepLength*.85);float flatEdge=smoothstep(-edgeWidth,edgeWidth,wallGap-heelInset);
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

export function addLiquidRefraction(mesh, definition, product) {
  const b=definition.bounds;
  const amber = ['galet','rose'].includes(product.key) && !definition.cylinder;
  const eye=new Vector3();
  const uniforms={
    finishDensity:{value:definition.cylinder ? .58 : amber ? .59 : .92},idleMotion:{value:matchMedia('(prefers-reduced-motion: reduce)').matches?0:1},bottleEye:{value:eye},fluidMin:{value:new Vector3(...b.slice(0,3))},
    fluidMax:{value:new Vector3(...b.slice(3))},fluidTint:{value:new Color(definition.color)},
    fluidMotion:{value:product.fluidMotion},fluidLight:product.fluidLight,
    taper:{value:definition.taper??[0,0]},heel:{value:definition.heel??[0,0]},cornerCut:{value:definition.chamfer??0},heelBevel:{value:definition.heel ? 0 : (definition.chamfer ? .016 : 0)},
    fillHeight:{value:definition.level},cylindrical:{value:definition.cylinder?1:0}
  };
  mesh.userData.liquidEye=eye;
  mesh.material.customProgramCacheKey=()=>'gradient-frost-premium-v12';
  mesh.material.onBeforeCompile=shader=>{
    Object.assign(shader.uniforms,uniforms,{frost:finish.frost, blur:finish.blur, whiteness:finish.whiteness, opacityControl:finish.opacity});
    shader.vertexShader=shader.vertexShader.replace('#include <common>','#include <common>\nvarying vec3 bottlePoint, glassNormal;')
      .replace('#include <begin_vertex>','#include <begin_vertex>\nbottlePoint=position; glassNormal=normal;');
    shader.fragmentShader=shader.fragmentShader.replace('#include <common>','#include <common>\n'+volume)
      .replace('#include <roughnessmap_fragment>',`#include <roughnessmap_fragment>
      vec3 halfBounds=(fluidMax-fluidMin)*.5;
      vec3 coord=(bottlePoint-(fluidMin+fluidMax)*.5)/halfBounds;
      vec2 viewFace=abs(normalize(bottleEye-bottlePoint).xz);
      float across=mix(abs(coord.z),abs(coord.x),smoothstep(-.25,.25,viewFace.y-viewFace.x));
      float sideHaze=smoothstep(.70,1.19,mix(across,length(coord.xz),cylindrical));
      float heelHaze=1.-smoothstep(-1.16,-.64,coord.y);
      float gradient=clamp(.24+.54*heelHaze+.28*sideHaze+.12*smoothstep(.78,1.05,coord.y),0.,1.);
      float satin=frost*gradient*finishDensity;
      // Smooth polished faces, with satin scattering confined to the original frosted regions.
      float glassGrain=sin(bottlePoint.x*137.1)*sin(bottlePoint.y*153.7)*sin(bottlePoint.z*119.3);
      roughnessFactor=clamp(.055+blur*finishDensity*(.28+.56*gradient)+satin*.15+glassGrain*.010*finishDensity,.05,.90);`)
      .replace('#include <transmission_fragment>',`#include <transmission_fragment>
      float pathDepth, waterline;
      sampleFragrance(pathDepth,waterline);
      vec3 pass=exp(log(max(fluidTint,vec3(.012)))*pathDepth*.98);
      float wet=1.-exp(-pathDepth*2.);
      // Preserve transmitted rock/label detail. The broad studio highlights
      // belong to the air/glass surface; the narrow highlight follows the fill.
      float reverseView=(1.-cylindrical)*smoothstep(.15,.85,-normalize(bottleEye-bottlePoint).z);
      if(pathDepth>.0001){
        // Re-sample the scene behind the wet part at the liquid's IOR. Thicker
        // paths and grazing angles bend the background more than the headspace.
        float liquidThickness=min(pathDepth,2.)*(fluidMax.z-fluidMin.z);
        vec3 surfaceNormal=normalize(n+waterline*.035*vec3(fluidMotion.x,1.,fluidMotion.y));
        vec4 throughFluid=getIBLVolumeRefraction(surfaceNormal,v,material.roughness,
          material.diffuseColor,material.specularColor,material.specularF90,pos,
          modelMatrix,viewMatrix,projectionMatrix,material.dispersion,1.36,
          material.thickness+liquidThickness*.65,vec3(1.),10000.);
        totalDiffuse=mix(min(totalDiffuse,vec3(1.75)),min(throughFluid.rgb,vec3(1.75)),wet*.76);
      }
      totalDiffuse=totalDiffuse*pass+fluidTint*wet*(.078+.052*min(fluidLight,2.))*mix(1.,.24,reverseView);
      // Diffuse scattering is strongest in the thick heel, with softer shoulders.
      vec3 scatter=mix(totalDiffuse*.82,vec3(.96,.95,.93),whiteness);
      totalDiffuse=mix(totalDiffuse,scatter,satin);
      totalDiffuse=mix(totalDiffuse,mix(fluidTint*.22,vec3(.86,.84,.82),whiteness),
                       opacityControl*finishDensity*gradient*.78);
      // Thick glass returns the dark side of the studio at its inner heel and
      // along the bevel. Leave the broad front face clear for the liquid.
      float bevelBand = smoothstep(.83,.96,across)*(1.-smoothstep(1.02,1.20,across));
      float heelBand = exp(-pow((coord.y+1.015)/.075,2.));
      float clearFinish = 1.-finishDensity;
      totalDiffuse *= 1.-clearFinish*(.46*heelBand+.42*bevelBand);
      // A subtle bright inner boundary next to the darker thick glass heel.
      float innerHeel=exp(-pow((coord.y+.91)/.042,2.));
      float innerEdge=exp(-pow((across-.86)/.035,2.));
      float grazing=pow(1.-clamp(abs(dot(normalize(n),normalize(v))),0.,1.),4.);
      totalSpecular+=vec3(.82,.87,.94)*clearFinish*(.06*innerHeel+.05*innerEdge)*(.35+.65*grazing);
      vec2 uv=(bottlePoint.xz-(fluidMax.xz+fluidMin.xz)*.5)/(fluidMax.xz-fluidMin.xz);
      float crest=.5+.5*cos(8.*uv.x+3.*uv.y-fluidMotion.z*.95*idleMotion);
      totalSpecular=min(totalSpecular,vec3(2.9));totalSpecular+=mix(vec3(.42,.51,.60),vec3(1.0,.95,.84),crest)*waterline*(.04+.21*pow(crest,4.));
      material.transmissionAlpha=max(material.transmissionAlpha,opacityControl*finishDensity*gradient);
      material.transmissionAlpha=max(material.transmissionAlpha,wet*.78+waterline*.12);`);
  };
}
export function bindLiquidCamera(bottle){
  const eye=new Vector3();
  bottle.traverse(mesh=>{
    if(!mesh.userData.liquidEye)return;
    mesh.onBeforeRender=(_r,_s,camera)=>{
      camera.getWorldPosition(eye);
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
