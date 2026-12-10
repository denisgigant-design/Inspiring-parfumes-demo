# Inspired Parfums — architectural master pass v8
Both temples are real geometry in the existing Three.js engine. Existing bottle GLBs, shader modules, product data, and commerce logic are retained. The renderer bundle only gains exports of its existing classes. Physical marble, metal and silk use procedural world-space colour, micro bump textures, clearcoat, anisotropy and sheen. The reflection pass is sampled inside the floor material using projected coordinates and Fresnel weighting.

## Inspect
- Main: `?architecture=1&scene=hero`
- Collection: `?architecture=1&scene=collection`
- Add `&view=marble`, `metal`, `veil`, `floor` or `side` for close-up/side cameras.
- Calibration: `?calibrate=1` or use the Calibration control. Presets save locally by scene and device; export JSON to share changes. Defaults in temple-config.js are initial numerical calibration, not a visually verified final preset.

## Verification
The GitHub Actions Temple render verification workflow captures eleven actual WebGL screenshots in its artifact, plus a report. A successful syntax or mesh test is not a visual quality guarantee. Screenshots must be reviewed before claiming reference accuracy.
## Current limitations
Raster approximations, not ray tracing. No full GI, SSAO composer, selective bloom composer, separate authored 4K PBR maps, or validated device FPS. Procedural world-space veins and 512/1024 microtextures substitute for authored material maps. Calibration supports active rendering/material/light/reflection and selected transform parameters; geometry topology controls and persistent server-side presets are not implemented. Original products remain on the storefront; inspection mode omits their loading.
