// Compress the raw Blender exports and build the WebP texture sets.
//
// Usage: node optimize.mjs <raw_dir> <src_dir> <assets_dir> <node_modules_dir>
//
// <raw_dir>          raw .glb files from build_procedural.py and clean_and_export.py
// <src_dir>          the src/ folder written by fetch_sources.py (for the ambientCG maps)
// <assets_dir>       presentation/assets (writes models/*.glb and textures/<set>/*.webp)
// <node_modules_dir> a scratch install of @gltf-transform/cli@4.5.1 and sharp, kept out of
//                    the repo (see README.md)
//
// Each model goes through `gltf-transform optimize` with meshopt geometry compression and
// WebP textures capped at 1024 px. Flattening, joining, instancing, palette merging and
// simplification are switched off so the named nodes (beam, rotor, beacon, b0..b5, ...)
// and their pivots survive exactly as built.
import { execFileSync } from 'node:child_process';
import { createRequire } from 'node:module';
import fs from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';

const [rawDir, srcDir, assetsDir, nodeModules] = process.argv.slice(2);
if (!nodeModules) {
  console.error('usage: node optimize.mjs <raw_dir> <src_dir> <assets_dir> <node_modules_dir>');
  process.exit(2);
}
const req = createRequire(path.join(path.resolve(nodeModules), '..', 'noop.js'));
const cli = path.join(path.resolve(nodeModules), '@gltf-transform', 'cli', 'bin', 'cli.js');
const sharp = (await import(pathToFileURL(req.resolve('sharp')).href)).default;

const modelsOut = path.join(assetsDir, 'models');
fs.mkdirSync(modelsOut, { recursive: true });
const flags = [
  '--compress', 'meshopt', '--texture-compress', 'webp', '--texture-size', '1024',
  '--flatten', 'false', '--join', 'false', '--instance', 'false',
  '--palette', 'false', '--simplify', 'false',
];
for (const file of fs.readdirSync(rawDir).filter((f) => f.endsWith('.glb')).sort()) {
  execFileSync(process.execPath, [cli, 'optimize', path.join(rawDir, file), path.join(modelsOut, file), ...flags],
    { stdio: ['ignore', 'ignore', 'inherit'] });
  console.log('optimized', file, fs.statSync(path.join(modelsOut, file)).size, 'bytes');
}

// ambientCG sets: colour (sRGB), OpenGL-convention normal (three.js expects +Y up), roughness
const SETS = { desert_ground: 'Ground099', desert_rock: 'Rock061' };
const MAPS = [
  ['color', 'Color', { quality: 82 }],
  ['normal', 'NormalGL', { quality: 92 }],
  ['roughness', 'Roughness', { quality: 85 }],
];
for (const [name, id] of Object.entries(SETS)) {
  const out = path.join(assetsDir, 'textures', name);
  fs.mkdirSync(out, { recursive: true });
  for (const [map, suffix, opts] of MAPS) {
    const input = path.join(srcDir, `ambientcg-${id}`, `${id}_1K-JPG_${suffix}.jpg`);
    const target = path.join(out, `${map}.webp`);
    let img = sharp(input).resize(1024, 1024, { fit: 'fill' });
    if (map === 'roughness') img = img.greyscale();
    await img.webp({ ...opts, effort: 6 }).toFile(target);
    console.log('texture', `${name}/${map}.webp`, fs.statSync(target).size, 'bytes');
  }
}
