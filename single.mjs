// Packs the whole game into one HTML file that plays by double-clicking it, and puts the same file
// at the top of the repository, where GitHub Pages serves it.
import { build } from 'vite';
import { mkdirSync, writeFileSync } from 'node:fs';

const out = await build({ logLevel: 'warn', build: { write: false, assetsInlineLimit: 1e8 } });
const files = (Array.isArray(out) ? out[0] : out).output;
const js = files.filter((f) => f.type === 'chunk').map((f) => f.code).join('\n').replaceAll('</script', '<\\/script');
const css = files.filter((f) => f.fileName.endsWith('.css')).map((f) => String(f.source)).join('\n');
const html = String(files.find((f) => f.fileName === 'index.html').source)
  .replace(/<script[^>]*src=[^>]*><\/script>/g, '').replace(/<link rel="stylesheet"[^>]*>/g, '')
  .replace('</head>', () => `<style>${css}</style></head>`)
  .replace('</body>', () => `<script type="module">${js}</script></body>`);
mkdirSync('single', { recursive: true });
writeFileSync('single/king-of-the-hill.html', html);
writeFileSync('index.html', html);
