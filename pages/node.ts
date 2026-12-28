import en from '../i18n/en.json';
// Thay cho vài hàm của Node khi máy chủ chạy trong trình duyệt. Chỉ dùng cho bản GitHub Pages:
// mật khẩu ở đây KHÔNG được bảo vệ như bản thật (server/auth.ts trên Node dùng scrypt).
class Bytes extends Uint8Array {
  toString(enc?: string) { return enc === 'base64url' ? btoa(String.fromCharCode(...this)).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '') : [...this].map((b) => b.toString(16).padStart(2, '0')).join(''); }
  static hex(s: string) { return new Bytes((s.match(/../g) ?? []).map((x) => parseInt(x, 16))); }
}
(globalThis as any).Buffer ??= { from: (s: string) => Bytes.hex(s) };
const mix = (s: string, n: number) => { const out = new Bytes(n); for (let i = 0; i < n; i++) { let h = 2166136261 ^ Math.imul(i + 1, 0x9e3779b9); for (let k = 0; k < s.length; k++) h = Math.imul(h ^ s.charCodeAt(k), 16777619); h = Math.imul(h ^ (h >>> 15), 2246822507); out[i] = (h ^ (h >>> 13)) & 255; } return out; };
export const randomBytes = (n: number) => crypto.getRandomValues(new Bytes(n));
export const scrypt = (p: string, salt: Bytes, n: number, done: (e: null, k: Bytes) => void) => done(null, mix(salt.toString('hex') + p, n));
export const timingSafeEqual = (a: Uint8Array, b: Uint8Array) => a.length === b.length && a.every((x, i) => x === b[i]);
export const createHash = () => ({ update: (s: string) => ({ digest: () => mix(s, 32).toString('hex') }) });
export const promisify = (fn: any) => (...a: any[]) => new Promise((ok, no) => fn(...a, (e: unknown, v: unknown) => e ? no(e) : ok(v)));
export const mkdirSync = () => {};
export const readFileSync = () => JSON.stringify(en); // server/lang.ts đọc từ điển
export const existsSync = () => false;
export const readdirSync = () => [];
export default {}; // node:path và pg chỉ được gọi ở bản có máy chủ thật
