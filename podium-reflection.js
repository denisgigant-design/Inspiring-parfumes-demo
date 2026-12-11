import * as T from './three-showroom.js?v=9.1';
import {appleGPU,appleTouch} from './temple-quality-v5.js?v=26';

// Only product meshes and their lights enter this pass. The architecture already
// contributes to the stone through its environment and the main floor reflector.
export const productReflectionLayer = 1;

export function podiumReflection(radius, camera, floor, compact) {
  const size = appleTouch?256:appleGPU?320:compact?384:640;
  const mirror = new T.Reflector(new T.PlaneGeometry(radius * 2, radius * 2), {
    textureWidth: size, textureHeight: size, multisample: 0, clipBias: .001
  });
  mirror.name = 'Bottle reflection in polished marble';
  mirror.camera.layers.set(productReflectionLayer);
  mirror.rotation.x = -Math.PI / 2;
  const material = mirror.material;
  material.transparent = true;
  material.depthWrite = false;
  material.uniforms.strength = floor.userData.controls.strength;
  material.vertexShader = material.vertexShader
    .replace('varying vec4 vUv;', 'varying vec4 vUv; varying vec2 discUv;')
    .replace('vUv = textureMatrix', 'discUv = uv; vUv = textureMatrix');
  material.fragmentShader = `
    uniform sampler2D tDiffuse;
    uniform float strength;
    varying vec4 vUv;
    varying vec2 discUv;
    void main() {
      float edge = 1.0 - smoothstep(.485, .5, length(discUv - .5));
      if (edge <= 0.) discard;
      vec4 reflected = texture2DProj(tDiffuse, vUv);
      gl_FragColor = vec4(reflected.rgb, reflected.a * edge * strength * .43);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
    }`;
  const capture = mirror.onBeforeRender;
  const clearColor = new T.Color();
  let last = -Infinity;
  mirror.onBeforeRender = function (renderer, scene, view) {
    if (view !== camera || renderer.getRenderTarget() !== (floor.userData.mainTarget || null)) return;
    const now = performance.now();
    if (appleGPU && now-last < 1000/(floor.userData.productMoving?8:floor.userData.controls.frequency.value)) return;
    if (!floor.userData.productMoving && now - last < 1000 / floor.userData.controls.frequency.value) return;
    last = now;
    const background = scene.background;
    const alpha = renderer.getClearAlpha();
    renderer.getClearColor(clearColor);
    scene.background = null;
    renderer.setClearColor(0xe4d9c9, 0);
    try {
      capture.call(this, renderer, scene, view);
    } finally {
      scene.background = background;
      renderer.setClearColor(clearColor, alpha);
    }
  };
  return mirror;
}
