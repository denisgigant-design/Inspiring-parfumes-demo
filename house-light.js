import * as T from './three-showroom.js?v=9.1';

// Each product has its own wall, metal, floor and light temperatures. Use the
// existing scene and update its uniforms to avoid allocating five renderers.
const looks={
  house: ['#e0d6ca','#e8dfd3','#e5d9cd','#fff1d2','#f8fbff',.81,.52,2.18],
  galet: ['#bb825d','#dbad84','#ac6135','#ffd997','#ffeedb',.84,.49,2.06],
  rose: ['#30211e','#533c2a','#805334','#ffc56f','#ffdeb1',.79,.42,1.56],
  terre: ['#8c9a85','#e1dfc4','#b9ac79','#fcf8c3','#edffee',.85,.54,2.02],
  nacre: ['#97b3c2','#d3e2e8','#bbcdd3','#fff8e4','#e6f4ff',.86,.55,2.22],
  iris: ['#d4c3b9','#ede2da','#c6a889','#fff1d5','#fffbf6',.81,.53,1.94]
};
export function lightDirector({M,renderer,scene,sun,ambient,accent,architecture,orbits}){
  const base=new Map();
  for(const [name,m] of Object.entries(M))if(m.color)base.set(name,m.color.clone());
  const keys=['wall','pale','fluted','curvedWall','ivory','fin','fabric','stone','stoneSide','floor','ring','ringInner','ringEdge','metal','silver'];
  return function setLighting(id){
    const [walls,floor,metal,led,white,exposure,env,keyPower]=looks[id]||looks.house;
    scene.environmentIntensity=env;renderer.toneMappingExposure=exposure;
    sun.intensity=keyPower;sun.color.set(white);ambient.color.set(white);
    for(const k of keys){
      if(!base.has(k))continue;
      M[k].color.copy(base.get(k));
      if(id!=='house'){
        const target=/^(stone|stoneSide|floor)$/.test(k)?floor:/ring|metal|silver/.test(k)?metal:walls;
        M[k].color.lerp(new T.Color(target),id==='rose'?.994:.81);
      }
    }
    M.lightBright.emissive.set(led);
    M.diffuser.emissive.set(led);
    M.lightBright.emissiveIntensity=id==='rose'?2.15:4.25;
    M.diffuser.emissiveIntensity=id==='rose'?1.26:2.4;
    accent.color.set(led);
    if(architecture)architecture.traverse(o=>{
      if(o.material?.name==='Studio skylight')o.material.color.set(id==='rose'?'#9c745a':white);
    });
    // The ribbons keep their original sweep and stay behind the flacon.
    const profiles={galet:[1,.86,1],rose:[.91,1,1],terre:[1,.94,1],nacre:[1.07,.91,1],iris:[1,.91,1]};
    orbits.forEach((o,i)=>{o.scale.x=profiles[id]?.[i]||1;});
    renderer.shadowMap.needsUpdate=true;
  };
}

export function softwareRenderer(renderer){
  const g=renderer.getContext();
  const dbg=g.getExtension('WEBGL_debug_renderer_info');
  return !!dbg&&/swiftshader|llvmpipe|software rasterizer/i.test(g.getParameter(dbg.UNMASKED_RENDERER_WEBGL));
}

// For CPU WebGL implementations, shade the same moving geometry using a
// diffuse window and two reflected light strips instead of convolving an HDR
// cubemap on the CPU. The normal device path uses the physical materials.
export function studioPreview(M){
  const byMaterial=new Map();
  for(const [name,m] of Object.entries(M)){
    const stone=!!m.map, isCloth=name==='fabric';
    const light=!!m.emissiveIntensity&&!!m.emissive?.getHex();
    if(!m.isMeshPhysicalMaterial||isCloth)continue;
    const shader=new T.ShaderMaterial({
      uniforms:{
        paint:{value:m.color},emission:{value:m.emissive},power:{value:light?m.emissiveIntensity:0},
        polish:{value:m.metalness},stone:{value:stone?1:0},albedo:{value:m.map||M.stone.map}
      },
      side:T.DoubleSide,
      vertexShader:`varying vec3 N,P,W;
      void main(){N=normalMatrix*normal;W=(modelMatrix*vec4(position,1.)).xyz;
      vec4 v=modelViewMatrix*vec4(position,1.);P=v.xyz;gl_Position=projectionMatrix*v;}`,
      fragmentShader:`varying vec3 N,P,W;
      uniform vec3 paint,emission;
      uniform float power,polish,stone;
      uniform sampler2D albedo;
      void main(){
        vec3 n=normalize(N)*(gl_FrontFacing?1.:-1.);
        vec3 v=normalize(-P);
        float sun=max(0.,dot(n,normalize(vec3(-.84,.74,.58))));
        float rim=pow(1.-clamp(dot(n,v),0.,1.),3.);
        vec3 r=reflect(-v,n);
        float s=pow(abs(r.x),6.)+.36*pow(max(0.,r.y),4.);
        vec2 uv=abs(n.y)>.63?W.xz:abs(n.x)>.63?W.zy:W.xy;
        vec3 marble=texture2D(albedo,uv*.28).rgb;
        float g=sin(W.x*2.35+W.z*1.1+W.y*.4)*.5+.5;
        float local=1.-.41*exp(-abs(W.y)*1.8);
        vec3 ambient=vec3(.39,.36,.33)+vec3(.72,.68,.63)*sun;
        vec3 c=paint*mix(vec3(1.),marble,stone)*ambient*local*(.77+.23*g);
        c+=s*vec3(.94,.82,.71)*(.07+.4*polish)+.12*rim;
        c+=emission*power;gl_FragColor=vec4(c,1.);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`
    });
    byMaterial.set(m,shader);
  }
  return function apply(root){
    root.traverse(o=>{
      if(!o.isMesh)return;
      const map=m=>byMaterial.get(m)||m;
      o.material=Array.isArray(o.material)?o.material.map(map):map(o.material);
    });
  };
}
