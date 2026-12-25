import { chromium } from 'playwright';
const [url, out, w = 1920, h = 1080] = process.argv.slice(2);
const b = await chromium.launch({ channel: 'chrome' }); const p = await b.newPage({ viewport: { width: +w, height: +h } });
p.on('pageerror', (e) => console.log('LỖI', e.message)); await p.goto(url); await p.waitForTimeout(2500);
console.log(await p.evaluate(() => [document.documentElement.scrollHeight, innerHeight, document.documentElement.scrollWidth, innerWidth]));
await p.screenshot({ path: out }); await b.close();
