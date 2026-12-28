import type { PyTest } from '../../shared/types.ts';
import { LANG } from './i18n.ts';
import type { Lang } from './i18n.ts';
/** out: chữ đã in; phần người dùng gõ nằm giữa \x02 và \x03. needInput: chương trình đang chờ input() tiếp theo → gọi lại runPython với thêm một phần tử inputs và CÙNG seed. */
export interface RunResult { out: string; needInput: boolean; error: { type: string; message: string; line: number | null; tip: string } | null }
let w: Worker | null = null, boot: Promise<void> | null = null, seq = 0;
const waits = new Map<number, (r: any) => void>();
export function warmPython(): Promise<void> {
  return boot ??= new Promise((ok, no) => {
    const x = w = new Worker(new URL('./python.worker.ts', import.meta.url), { type: 'module' });
    const fail = () => { if (w === x) kill(); no(new Error('Chưa tải được Python. Kiểm tra mạng rồi bấm chạy lại.')); };
    x.onerror = fail; x.onmessage = (e) => { if (e.data.ready) ok(); else if (e.data.fatal) fail(); else { waits.get(e.data.id)?.(e.data); waits.delete(e.data.id); } };
  });
}
function kill() { w?.terminate(); w = null; boot = null; for (const f of waits.values()) f(null); waits.clear(); }
const TIPS: Record<string, string> = {
  SyntaxError: 'Kiểm tra dấu ngoặc, dấu nháy và dấu hai chấm ở dòng này (hoặc dòng ngay trên).', IndentationError: 'Thụt lề chưa đúng. Các dòng trong cùng một khối thụt vào 4 dấu cách.', TabError: 'Đừng trộn phím Tab với dấu cách.',
  NameError: 'Có một tên chưa được tạo. Xem em có gõ sai tên biến hoặc quên dấu nháy không.', TypeError: 'Hai kiểu dữ liệu không đi cùng nhau được. Có thể em cần int() hoặc str().', ValueError: 'Giá trị không đổi được, ví dụ int("abc").',
  ZeroDivisionError: 'Không chia được cho 0.', IndexError: 'Vị trí vượt quá độ dài danh sách. Nhớ đếm từ 0.', KeyError: 'Từ điển không có khoá này. Kiểm tra lại tên khoá.', AttributeError: 'Lệnh sau dấu chấm không có. Kiểm tra chính tả.', ModuleNotFoundError: 'Không tìm thấy thư viện này.',
};
export async function runPython(code: string, inputs: string[] = [], seed = 1, timeoutMs = 6000, lang: Lang = LANG): Promise<RunResult> {
  await warmPython(); const id = ++seq;
  const r = await new Promise<any>((ok) => { waits.set(id, ok); w!.postMessage({ id, code, inputs, seed, en: lang === 'en' }); setTimeout(() => { if (waits.has(id)) { waits.delete(id); kill(); ok(null); } }, timeoutMs); });
  if (!r) return { out: '', needInput: false, error: { type: 'Quá lâu', message: 'Chương trình chạy mãi không dừng.', line: null, tip: 'Vòng lặp while có thể thiếu dòng làm điều kiện thành sai.' } };
  return { out: r.out, needInput: r.need, error: r.err ? { type: r.err[0], message: r.err[1], line: r.err[2] ?? null, tip: TIPS[r.err[0]] ?? 'Đọc kỹ dòng báo lỗi rồi thử sửa từng chút.' } : null };
}
export interface TestResult { name: string; ok: boolean; reason: string; out: string }
export const plainOut = (s: string) => s.replace(/[\x02\x03]/g, '');
export async function runTests(code: string, tests: PyTest[], lang: Lang = LANG): Promise<TestResult[]> {
  const res: TestResult[] = []; const bare = code.replace(/#[^\n]*/g, '').normalize('NFC');
  for (const t of tests) {
    const r = await runPython(code, t.inputs, 1, 6000, lang); const out = plainOut(r.out).normalize('NFC'); let reason = '';
    if (r.error) reason = `${r.error.type}${r.error.line ? ` ở dòng ${r.error.line}` : ''}: ${r.error.message}`;
    else if (r.needInput) reason = 'Chương trình hỏi input() nhiều lần hơn đề bài.';
    else { let at = 0; for (const e of t.expect) { const i = out.indexOf(e.normalize('NFC'), at); if (i < 0) { reason = `Chưa thấy in ra: ${e}`; break; } at = i + e.normalize('NFC').length; } }
    if (!reason) for (const e of t.absent ?? []) if (out.includes(e.normalize('NFC'))) { reason = `Lần này không nên in ra: ${e}`; break; }
    if (!reason) for (const m of t.mustUse ?? []) if (!new RegExp(m, 'mu').test(bare)) { reason = 'Bài làm chưa dùng lệnh mà đề yêu cầu.'; break; }
    if (!reason) for (const m of t.forbid ?? []) if (new RegExp(m, 'mu').test(bare)) { reason = 'Bài làm dùng cách mà đề không cho phép.'; break; }
    res.push({ name: t.name, ok: !reason, reason, out });
  }
  return res;
}
