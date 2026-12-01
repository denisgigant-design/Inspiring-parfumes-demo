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
      mesh.material = new THREE.MeshBasicMaterial({
        name: material.name, map: material.map, toneMapped: false,
        alphaTest: material.alphaTest, polygonOffset: true, polygonOffsetFactor: -1
      });
    }
    if (mesh.name === 'Flacon') {
      const fill = bottle.getObjectByName('Fill');
      const bounds = new THREE.Box3().setFromObject(fill);
      bounds.max.y = new THREE.Box3().setFromObject(mesh).max.y;
      THREE.addLiquidRefraction(mesh, bounds, product, .932);
    }
    if (mesh.name === 'Fill' || material.name.endsWith(' fragrance')) {
      // A colored core stays visible in the dark niches and through a second glass surface.
      material.transmission = 0;
      material.emissive.copy(material.color);
      material.emissiveIntensity = .48;
    }
  });
}
