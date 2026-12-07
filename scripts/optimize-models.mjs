// Prepares the game's 3D models for fast loading: `npm run optimize:models`.
// Reads assets-src/models/*.glb (kept unprocessed so runs are repeatable) and writes public/models/.
//
// - Textures are capped at 1024 px and re-encoded as WebP. The creature's 2048 px maps decoded to
//   about 85 MB of GPU memory; at 1024 they take a quarter of that and decode much faster.
// - Geometry is quantized (KHR_mesh_quantization), which three.js reads natively. Draco, meshopt and
//   KTX2 are avoided on purpose: they need WebAssembly decoders, which Reddit's iframe may not allow.
import fs from 'node:fs';
import path from 'node:path';
import { NodeIO } from '@gltf-transform/core';
import { ALL_EXTENSIONS } from '@gltf-transform/extensions';
import {
  dedup,
  prune,
  quantize,
  textureCompress,
} from '@gltf-transform/functions';
import sharp from 'sharp';

const SOURCE = 'assets-src/models';
const TARGET = 'public/models';
const MAX_TEXTURE = 1024;

const io = new NodeIO().registerExtensions(ALL_EXTENSIONS);
const kb = (bytes) => `${Math.round(bytes / 1024)} KB`;

for (const file of fs.readdirSync(SOURCE).filter((f) => f.endsWith('.glb'))) {
  const from = path.join(SOURCE, file);
  const to = path.join(TARGET, file);
  const document = await io.read(from);
  await document.transform(
    dedup(),
    prune(),
    textureCompress({
      encoder: sharp,
      targetFormat: 'webp',
      resize: [MAX_TEXTURE, MAX_TEXTURE],
      quality: 90,
    }),
    quantize()
  );
  await io.write(to, document);
  const sizes = document
    .getRoot()
    .listTextures()
    .map((t) => t.getSize()?.join('x') ?? '?');
  console.log(
    `${file}: ${kb(fs.statSync(from).size)} -> ${kb(fs.statSync(to).size)}; textures ${sizes.join(', ')}`
  );
}
