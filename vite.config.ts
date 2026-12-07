import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';
import { readFileSync } from 'node:fs';
import { devvit } from '@devvit/start/vite';

/** Shown in the main menu's footer. */
const pkg: unknown = JSON.parse(readFileSync('package.json', 'utf8'));
const version =
  typeof pkg === 'object' &&
  pkg !== null &&
  'version' in pkg &&
  typeof pkg.version === 'string'
    ? pkg.version
    : '0.0.0';

/**
 * The default minifier renames functions and classes, which breaks the post-processing
 * composer (bloom, vignette, noise): the 3D view renders solid black. Mangling with names
 * kept fixes it at a small size cost.
 */
const clientMinify = {
  compress: { keepNames: { function: true, class: true } },
  mangle: { keepNames: true },
};

export default defineConfig({
  define: {
    'import.meta.env.VITE_APP_VERSION': JSON.stringify(version),
  },
  plugins: [
    devvit({
      client: {
        build: {
          minify: false,
          chunkSizeWarningLimit: 2500,
          rollupOptions: { output: { minify: clientMinify } },
        },
      },
    }),
    react(),
    tailwindcss(),
  ],
});
