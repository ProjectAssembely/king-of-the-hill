import { defineConfig } from 'vite';

// A relative base lets the built files work from any sub-path. The page lives in src/ because
// index.html in the top folder is the finished game, which GitHub Pages serves as it is.
export default defineConfig({ root: 'src', base: './', build: { outDir: '../dist', emptyOutDir: true, chunkSizeWarningLimit: 1200 } });
