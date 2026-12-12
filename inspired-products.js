export const entries = [
  {
    "key": "galet",
    "file": "ombre-nomad.glb",
    "height": 3.04,
    "tone": "#f36c01",
    "liquid": "#f36c01",
    "rest": -0.12,
    "shape": [
      1.05,
      0.72,
      2
    ]
  },
  {
    "key": "rose",
    "file": "black-afgano.glb",
    "height": 3.04,
    "tone": "#e98301",
    "liquid": "#e98301",
    "rest": -0.12,
    "shape": [
      1.05,
      0.72,
      2
    ]
  },
  {
    "key": "iris",
    "file": "discovery-set.glb",
    "height": 1.89,
    "tone": "#dac399",
    "liquid": "#dac399",
    "rest": 0,
    "shape": [
      1.05,
      0.72,
      2
    ]
  },
  {
    "key": "terre",
    "file": "layton.glb",
    "height": 3.04,
    "tone": "#e2e4cb",
    "liquid": "#e2e4cb",
    "rest": -0.12,
    "shape": [
      1.05,
      0.72,
      2
    ]
  },
  {
    "key": "nacre",
    "file": "imagination.glb",
    "height": 3.04,
    "tone": "#e6e5cf",
    "liquid": "#e6e5cf",
    "rest": -0.12,
    "shape": [
      1.05,
      0.72,
      2
    ]
  }
];
export function finishMaterials(bottle, product, THREE, maxAnisotropy) {
  bottle.updateMatrixWorld(true);
  bottle.traverse(mesh => {
    if (!mesh.isMesh) return;
    const material = mesh.material;
    if (material.map) {
      material.map.anisotropy = Math.min(16, maxAnisotropy);
      material.map.generateMipmaps = true;
      material.map.minFilter = 1008;
      material.map.magFilter = 1006;
      material.map.needsUpdate = true;
      mesh.material = new THREE.MeshBasicMaterial({
        name: material.name, map: material.map, side:material.side, toneMapped: false,
        alphaTest: material.alphaTest, polygonOffset: true, polygonOffsetFactor: -1
      });
      mesh.material.onBeforeCompile = shader => { shader.fragmentShader=shader.fragmentShader.replace('#include <map_fragment>', '#include <map_fragment>\n diffuseColor.rgb=pow(max(diffuseColor.rgb,vec3(0.)),vec3(1.13));'); };
      mesh.material.customProgramCacheKey=()=> 'label-contrast-v25';
    }
    if (mesh.userData.volumeProxy) mesh.visible = false;
    if (mesh.userData.liquid) {
      // Each vial needs its own absorption color and camera uniform.
      mesh.material = material.clone();
      mesh.material.thickness = mesh.userData.liquid.cylinder ? .028 : .078;
      mesh.material.side = 0;
      mesh.material.transparent = false;
      mesh.material.depthWrite = true;
      // Keep the original material tint and physical shell; only refine its optical finish.
      mesh.material.envMapIntensity = 1.18;
      mesh.material.ior = 1.49;
      mesh.material.specularIntensity = 1;
      if (mesh.material.isMeshPhysicalMaterial) {
        mesh.material.clearcoat = 0;
        mesh.material.transmission = 1;
      }
      THREE.addLiquidRefraction(mesh, mesh.userData.liquid, product);
    }
    if (material.name === 'Polished black closure') {
      material.roughness = .11;
      material.metalness = 0;
      material.envMapIntensity = 1.42;
      if (material.isMeshPhysicalMaterial) {
        material.clearcoat = .34;
        material.clearcoatRoughness = .055;
        material.specularIntensity = 1;
      }
    }
  });
}
