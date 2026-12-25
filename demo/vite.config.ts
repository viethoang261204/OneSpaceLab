// npm run build:pages – đóng gói bản dùng thử cho GitHub Pages vào dist-pages/
import { copyFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
const at = (p: string) => fileURLToPath(new URL(p, import.meta.url)), node = at('./node.ts');
export default defineConfig({
  root: at('..'), base: process.env.PAGES_BASE ?? '/OneSpaceLab/',
  define: { 'import.meta.env.VITE_DEMO': 'true' },
  resolve: { alias: [{ find: /^express$/, replacement: at('./express.ts') }, { find: /^(node:(crypto|util|fs|path)|pg)$/, replacement: node }] },
  build: { outDir: 'dist-pages', emptyOutDir: true, chunkSizeWarningLimit: 900 },
  plugins: [react(), {
    name: 'ban-dung-thu',
    transformIndexHtml: { order: 'pre', handler: (h) => h.replace('/src/main.tsx', '/demo/main.ts') },
    closeBundle() { copyFileSync(at('../dist-pages/index.html'), at('../dist-pages/404.html')); writeFileSync(at('../dist-pages/.nojekyll'), ''); }, // 404.html để mở thẳng /bai/3 vẫn vào app
  }],
});
