import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { defineConfig } from 'vite';
import type { Plugin } from 'vite';
import react from '@vitejs/plugin-react';
import { apply, scan } from './i18n/scan.ts';

/** Code viết tiếng Việt như thường, plugin này bọc từng câu bằng hàm dịch. Bản dịch ở i18n/en.json. */
export function i18n(): Plugin {
  const file = new URL('./i18n/en.json', import.meta.url);
  return { name: 'os-i18n', enforce: 'pre', transform(code, id) {
    const path = id.split('?')[0].replaceAll('\\', '/'); if (!/\/(src|shared)\/.*\.tsx?$/.test(path) || /node_modules|worker\.ts$|lib\/(i18n|cert-text)\.ts$/.test(path)) return;
    this.addWatchFile(fileURLToPath(file)); // sửa bản dịch thì các trang đang mở cũng biên dịch lại
    const dict = JSON.parse(readFileSync(file, 'utf8')), found = scan(path, code, (k) => Object.hasOwn(dict, k)); if (!found.length) return;
    return { code: `import { tr as __tr } from '/src/lib/i18n.ts';` + apply(code, found), map: null };
  } };
}
export default defineConfig({ plugins: [i18n(), react()], server: { port: 5180, strictPort: true, proxy: { '/api': 'http://localhost:4180' } }, build: { chunkSizeWarningLimit: 900, target: 'es2022' } });
