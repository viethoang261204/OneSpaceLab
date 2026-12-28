// import { open } from '../../scripts/browser.mjs';  const { page, close, errors } = await open('student');  – trình duyệt thật đã đăng nhập.
// Cả dự án chỉ mở tối đa 2 trình duyệt cùng lúc (xếp hàng qua .tmp/khoa) để máy người dùng không bị treo. Nhớ gọi close().
import { mkdirSync, readFileSync, rmdirSync, statSync, utimesSync } from 'node:fs';
import os from 'node:os';
import { chromium } from 'playwright';
export const BASE = process.env.BASE ?? 'http://localhost:5180';
// Tài khoản để thử nằm ở .tmp/tai-khoan.json (không đưa lên git): { "student": ["tên", "mật khẩu"], "teacher": [...], "admin": [...] }
const ACC = (() => { try { return JSON.parse(readFileSync(new URL('../.tmp/tai-khoan.json', import.meta.url), 'utf8')); } catch { return {}; } })();
const root = new URL('../.tmp/khoa/', import.meta.url); mkdirSync(root, { recursive: true });
try { os.setPriority(os.constants.priority.PRIORITY_BELOW_NORMAL); } catch { /* không đổi được thì thôi */ }
async function slot() {
  for (;;) {
    for (const i of [0, 1]) {
      const d = new URL('cho' + i, root);
      try { mkdirSync(d); } catch { try { if (Date.now() - statSync(d).mtimeMs > 40000) rmdirSync(d); } catch { /* vừa được trả */ } continue; }
      const beat = setInterval(() => { try { const t = new Date(); utimesSync(d, t, t); } catch { /* đã trả */ } }, 8000); beat.unref();
      let done = false; const free = () => { if (done) return; done = true; clearInterval(beat); try { rmdirSync(d); } catch { /* đã trả */ } };
      process.once('exit', free); return free;
    }
    await new Promise((r) => setTimeout(r, 700 + Math.random() * 600));
  }
}
export async function open(role, { width = 1440, height = 900, reduced = false } = {}) {
  const free = await slot(); let b;
  try {
    b = await chromium.launch({ channel: 'chrome' }); const ctx = await b.newContext({ viewport: { width, height }, reducedMotion: reduced ? 'reduce' : 'no-preference', baseURL: BASE });
    const errors = []; const page = await ctx.newPage(); page.on('pageerror', (e) => errors.push(e.message)); page.on('console', (m) => m.type() === 'error' && errors.push(m.text())); page.setDefaultTimeout(15000);
    if (role) { const r = await ctx.request.post('/api/login', { data: { username: ACC[role][0], password: ACC[role][1] } }); if (!r.ok()) throw new Error('Đăng nhập hỏng: ' + await r.text()); }
    return { page, ctx, errors, close: async () => { await b.close(); free(); } };
  } catch (e) { await b?.close(); free(); throw e; }
}
