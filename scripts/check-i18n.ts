// node scripts/check-i18n.ts – mọi câu tiếng Việt trong app đã có bản tiếng Anh chưa. Thêm --ngo để xem các câu không dấu cần tự quyết.
import { readdirSync, readFileSync } from 'node:fs';
import { scan } from '../i18n/scan.ts';
const root = new URL('../', import.meta.url), dict: Record<string, string> = JSON.parse(readFileSync(new URL('i18n/en.json', root), 'utf8'));
const list = (d: string) => readdirSync(new URL(d + '/', root), { recursive: true }).map((f) => d + '/' + String(f).replaceAll('\\', '/'));
export const files = [...list('src'), ...list('shared')].filter((f) => /\.tsx?$/.test(f) && !/worker\.ts$|lib\/(i18n|cert-text)\.ts$|navigator\/check\.ts$/.test(f)).concat(['app', 'auth', 'check', 'projects'].map((f) => `server/${f}.ts`));
const used = new Map<string, string>(), holes = (s: string) => [...new Set(s.match(/\{\d+/g))].sort().join();
for (const f of files) for (const x of scan(f, readFileSync(new URL(f, root), 'utf8'), (k) => Object.hasOwn(dict, k))) if (!used.has(x.key)) used.set(x.key, f);
const missing = [...used].filter(([k]) => !dict[k]), extra = Object.keys(dict).filter((k) => !used.has(k)), broken = Object.entries(dict).filter(([k, v]) => [...holes(v).split(',')].some((h) => h && !holes(k).includes(h)));
if (process.argv.includes('--json')) console.log(JSON.stringify(missing));
else { for (const [k, f] of missing) console.log(`CHƯA DỊCH ${f}: ${k}`); for (const k of extra) console.log('THỪA: ' + k); for (const [k] of broken) console.log('SAI CHỖ TRỐNG: ' + k); console.log(`${used.size} câu, thiếu ${missing.length}, thừa ${extra.length}, sai ${broken.length}`); }
process.exitCode = missing.length || broken.length ? 1 : 0;
