// npm run build:pages – đóng gói bản chạy hoàn toàn trong trình duyệt cho GitHub Pages vào dist-pages/
import { copyFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { i18n } from '../vite.config.ts';
const at = (p: string) => fileURLToPath(new URL(p, import.meta.url));
export default defineConfig({
  root: at('..'), base: process.env.PAGES_BASE ?? '/OneSpaceLab/',
  resolve: { alias: [{ find: /^express$/, replacement: at('./express.ts') }, { find: /^(node:(crypto|util|fs|path)|pg)$/, replacement: at('./node.ts') }] },
  build: { outDir: 'dist-pages', emptyOutDir: true, chunkSizeWarningLimit: 900, target: 'es2022' },
  plugins: [i18n(), react(), {
    name: 'github-pages',
    transformIndexHtml: { order: 'pre', handler: (h) => h.replace('/src/main.tsx', '/pages/main.ts') },
    closeBundle() { copyFileSync(at('../dist-pages/index.html'), at('../dist-pages/404.html')); writeFileSync(at('../dist-pages/.nojekyll'), ''); }, // 404.html để mở thẳng /bai/3 vẫn vào app
  }],
});
