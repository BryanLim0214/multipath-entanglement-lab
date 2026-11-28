# Rebuilding the 3D assets

These scripts produce everything in `presentation/assets/models/` and `presentation/assets/textures/`. You need Blender 5.2.3 (`E:\Tools\Blender-5.2.3\blender.exe`), Node 22 and Python 3. Downloads, raw exports and Node packages all go in a scratch folder outside the repo, called `<work>` below; only the final files land in `presentation/assets/`. Sources and licenses are in `presentation/assets/ATTRIBUTION.md`.

1. Fetch the sources (Kenney packs, one NASA model, two ambientCG sets). Each archive is extracted into its own new folder under `<work>/src/` and never executed; `<work>/src/manifest.json` records every URL and sha256.

```
python presentation/tools/assets/fetch_sources.py <work>
npm install --prefix <work>/node @gltf-transform/cli@4.5.1 @gltf-transform/core@4.5.1 @gltf-transform/extensions@4.5.1 meshoptimizer@1.3.0 sharp@0.35.5
```

2. Build the raw models in Blender. `build_procedural.py` makes ours (tower, pumpjack, wind_turbine, paper_plane, optical_table, desk_objects); `clean_and_export.py` normalises the third-party ones (water_tower, buildings, person_a, person_b, satellite). Add model names after `<work>/raw` to rebuild only those.

```
blender -b --factory-startup --python presentation/tools/assets/build_procedural.py -- <work>/raw
blender -b --factory-startup --python presentation/tools/assets/clean_and_export.py -- <work>/src <work>/raw
```

3. Compress and check. `optimize.mjs` runs `gltf-transform optimize` (meshopt, WebP textures at 1024 px, no flattening, joining, instancing, palette merging or simplification) and writes the WebP texture sets. `check_models.mjs` reads every model back, prints triangles, nodes and clips, fails on any budget or pivot problem, and ends with the sha256 lines to paste into ATTRIBUTION.md.

```
node presentation/tools/assets/optimize.mjs <work>/raw <work>/src presentation/assets <work>/node/node_modules
node presentation/tools/assets/check_models.mjs presentation/assets <work>/node/node_modules
```

Loading: use the vendored `vendor/three/examples/jsm/loaders/GLTFLoader.js` with `setMeshoptDecoder(MeshoptDecoder)` from `vendor/three/examples/jsm/libs/meshopt_decoder.module.js`. All models are Y-up with the origin at the base centre (the satellite's origin is the centre of its bus). Each named node is a mesh-less pivot with its geometry in a `<name>_mesh` child, so you can set position, rotation and scale on the named node freely. In `buildings.glb` (b0 to b5) and `desk_objects.glb` (paper, chalkboard, medal), every item sits at the origin, so clone one by name and place it. Sizes: tower 1 x 6; wind turbine hub at 8 (blade tips reach 11.65); pumpjack 2.5 long and 1.36 tall; water tower 2.0 tall; buildings 1 x 1 footprint; people 0.35 tall, facing +Z; satellite 1.0 across; paper plane 0.4 long, nose +X; optical table 1.2 x 0.8 with its top at 0.78 and optics at 0.88.

Animating: the wind turbine's `rotor` spins about its local Z (the rotor faces +Z). On the pumpjack, `counterweight` turns about Z at the crank shaft; for crank angle phi, set `beam.rotation.z = asin(0.22 / 0.85 * sin(phi))` (crank radius 0.22, rear arm 0.85), move `rod` to y = 1.04 + 1.05 * sin(beam angle) (horse head radius 1.05 about the beam pivot), and point `pitman` from the equalizer (beam pivot plus the rotated offset (-0.85, -0.03)) to the crank pin (shaft (-0.63, 0.42) plus the rotated offset (-0.22, 0)). The people have clips `idle` (1.33 s) and `wave` (1.5 s), both loops. Lights use emissive materials named `beacon` (tower, turbine) and `laser_emit` (optical table); the laser fires along +X from the `laser` node's origin.
