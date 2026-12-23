import { defineConfig } from 'vite';

// A relative base lets the built files work from any GitHub Pages sub-path.
export default defineConfig({ base: './', build: { chunkSizeWarningLimit: 1200 } });
