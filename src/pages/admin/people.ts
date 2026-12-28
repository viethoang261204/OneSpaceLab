// Xử lý danh sách tên, tên đăng nhập, mật khẩu và CSV. Hàm thuần để dễ kiểm tra.
export const plain = (s: string) => s.normalize('NFD').replace(/\p{M}/gu, '').replace(/đ/g, 'd').replace(/Đ/g, 'D').toLowerCase().replace(/\s+/g, ' ').trim();

/** "Đặng Minh Khôi" → minhkhoi; trùng thì minhkhoi2, minhkhoi3... Tên mới được ghi luôn vào `taken`. */
export function makeUsername(name: string, taken: Set<string>) {
  const words = plain(name).split(' ').map((w) => w.replace(/[^a-z0-9]/g, '')).filter(Boolean);
  let base = words.slice(-2).join('').slice(0, 40); if (base.length < 3) base = 'hs' + base; if (base.length < 3) base = 'hocsinh';
  let u = base; for (let i = 2; taken.has(u); i++) u = base + i;
  taken.add(u); return u;
}

const A = ['sao', 'tau', 'trang', 'may', 'gio', 'nang', 'bien', 'song', 'rung', 'nui', 'hoa', 'la', 'chim', 'meo', 'tho', 'gau', 'voi', 'cua', 'ong', 'ca'];
const B = ['xanh', 'vang', 'cam', 'hong', 'tim', 'trang', 'nau', 'bac', 'to', 'nho', 'cao', 'nhanh', 'vui', 'hien', 'ngoan', 'khoe', 'tron', 'sang', 'moi', 'dep'];
/** Số ngẫu nhiên đều trong [0, n), không lệch do phép chia dư. */
function rand(n: number) { const b = new Uint32Array(1), top = Math.floor(2 ** 32 / n) * n; do crypto.getRandomValues(b); while (b[0] >= top); return b[0] % n; }
/** Mật khẩu gợi ý cho giáo viên và quản trị (học sinh dùng STUDENT_PASSWORD): hai từ không dấu và bốn chữ số, vd "meo-vang-4827". */
export const makePassword = () => `${A[rand(A.length)]}-${B[rand(B.length)]}-${1000 + rand(9000)}`;

/** Mỗi dòng một em. Chịu được danh sách chép từ Excel (nhiều cột) và có số thứ tự ở đầu. */
export function parseNames(text: string) {
  return text.normalize('NFC').split(/\r?\n/).map((line) => (line.split('\t').find((c) => /\p{L}{2}/u.test(c)) ?? line.replace(/\t/g, ' ')).replace(/^\s*\d+\s*[.)\-:]?\s*/, '').replace(/\s+/g, ' ').trim())
    .filter((n) => /\p{L}/u.test(n) && !/^(họ và tên|họ tên|tên|tên học sinh|stt)$/i.test(n));
}

/** Ô bắt đầu bằng = + - @ bị Excel coi là công thức, nên thêm dấu nháy đơn ở trước. */
const safe = (s: string) => /^\s*[=+\-@\t\r]/.test(s) ? "'" + s : s;
export const toCsv = (rows: string[][]) => '\ufeff' + rows.map((r) => r.map((c) => `"${safe(c).replace(/"/g, '""')}"`).join(',')).join('\r\n') + '\r\n';
export const toTsv = (rows: string[][]) => rows.map((r) => r.map((c) => safe(c.replace(/[\t\r\n]+/g, ' '))).join('\t')).join('\n');
export function download(name: string, text: string) {
  const url = URL.createObjectURL(new Blob([text], { type: 'text/csv;charset=utf-8' })); const a = document.createElement('a');
  a.href = url; a.download = name; a.click(); setTimeout(() => URL.revokeObjectURL(url), 5000);
}
