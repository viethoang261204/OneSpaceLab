// Bộ máy của trò Phi công lập trình: không dính tới React nên bộ kiểm tra (check.ts) chạy được bằng node.
export type Op = 'T' | 'L' | 'R' | 'for' | 'while' | 'if' | 'else';
/** Một dòng code: d = mức thụt lề, n = số lượt của for. */
export interface Row { id: number; op: Op; d: number; n: number }
export interface Sky { w: number; h: number; rocks: boolean[]; stars: number[]; goal: number; at: number; dir: number } // dir: 0 lên, 1 phải, 2 xuống, 3 trái
export interface Frame { line: number; kind: 'act' | 'cond'; op: Op; at: number; dir: number; turn: number; got: number; note: string }
export type End = 'ok' | 'rock' | 'edge' | 'short' | 'passed' | 'stars' | 'loop' | 'long';
export interface Flight { frames: Frame[]; end: End; line: number }
export interface SyntaxFault { line: number; text: string }

export const isHead = (op: Op) => op !== 'T' && op !== 'L' && op !== 'R';
export const MAX_STEPS = 500;
const DR = [-1, 0, 1, 0], DC = [0, 1, 0, -1], HEAD = '^>v<';

export function text(r: Pick<Row, 'op' | 'n'>) {
  switch (r.op) {
    case 'T': return 'tien()'; case 'L': return 're_trai()'; case 'R': return 're_phai()';
    case 'for': return `for i in range(${r.n}):`; case 'while': return 'while not toi_dich():'; case 'if': return 'if co_da():'; case 'else': return 'else:';
  }
}
/** '.' trống, '#' thiên thạch, '*' sao, 'P' hành tinh, '^>v<' tàu */
export function parseSky(map: string[]): Sky {
  const w = map[0].length, all = [...map.join('')], at = all.findIndex((c) => HEAD.includes(c));
  return { w, h: map.length, rocks: all.map((c) => c === '#'), stars: all.flatMap((c, i) => c === '*' ? [i] : []), goal: all.indexOf('P'), at, dir: HEAD.indexOf(all[at]) };
}
/** Lật bản đồ để mỗi ván một khác. Lật một chiều thì trái/phải trong lời giải đổi chỗ cho nhau. */
export function flipMap(map: string[], x: boolean, y: boolean) {
  let m = map;
  if (x) m = m.map((r) => [...r].reverse().map((c) => c === '>' ? '<' : c === '<' ? '>' : c).join(''));
  if (y) m = [...m].reverse().map((r) => r.replace(/[\^v]/g, (c) => c === '^' ? 'v' : '^'));
  return m;
}
/** Viết tắt chương trình: "for3 .T .L" (dấu chấm là một mức thụt). */
export function build(src: string, swap = false): Row[] {
  return src.split(' ').map((s, id) => {
    const d = s.lastIndexOf('.') + 1, w = s.slice(d), n = Number(w.replace(/\D/g, '')) || 3; let op = w.replace(/\d/g, '') as Op;
    if (swap) op = op === 'L' ? 'R' : op === 'R' ? 'L' : op; return { id, op, d, n };
  });
}
/** Ô phía trước; -1 nếu ra khỏi bản đồ. */
export function ahead(s: Sky, at: number, dir: number) {
  const r = Math.floor(at / s.w) + DR[dir], c = at % s.w + DC[dir]; return r < 0 || c < 0 || r >= s.h || c >= s.w ? -1 : r * s.w + c;
}

/** Lỗi khiến Python không chịu chạy (khối rỗng, else lạc chỗ). */
export function checkSyntax(rows: Row[]): SyntaxFault | null {
  for (let i = 0; i < rows.length; i++) {
    const r = rows[i];
    if (r.op === 'else') {
      let j = i - 1; while (j >= 0 && rows[j].d > r.d) j--;
      if (j < 0 || rows[j].op !== 'if' || rows[j].d !== r.d) return { line: i, text: 'else: phải nằm ngay sau phần thụt vào của if, và thẳng hàng với if.' };
    }
    if (isHead(r.op) && !(rows[i + 1]?.d > r.d)) return { line: i, text: `Sau ${text(r)} chưa có lệnh nào thụt vào. Thêm lệnh rồi bấm nút thụt vào.` };
  }
  return null;
}

class Stop extends Error { end: End; line: number; constructor(end: End, line: number) { super(end); this.end = end; this.line = line; } }
/** Bay thử cả chuyến trước, giao diện chỉ việc phát lại từng khung. Luôn dừng: trạng thái lặp lại = lặp vô tận, thêm MAX_STEPS chặn trên. */
export function fly(rows: Row[], s: Sky, withNotes = true): Flight {
  let at = s.at, dir = s.dir, turn = s.dir, got = 0, seenGoal = false, last = 0; const all = (1 << s.stars.length) - 1;
  const frames: Frame[] = [], counters: number[] = [], seen = new Set<string>();
  const push = (line: number, kind: Frame['kind'], note: string) => { frames.push({ line, kind, op: rows[line].op, at, dir, turn, got, note }); if (frames.length >= MAX_STEPS) throw new Stop('long', line); };
  const close = (i: number, to: number) => { let e = i + 1; while (e < to && rows[e].d > rows[i].d) e++; return e; };
  const exec = (from: number, to: number) => {
    for (let i = from; i < to;) {
      const r = rows[i], e = isHead(r.op) ? close(i, to) : i + 1; last = i;
      if (r.op === 'L' || r.op === 'R') { const k = r.op === 'L' ? -1 : 1; dir = (dir + k + 4) % 4; turn += k; push(i, 'act', k < 0 ? 'quay sang trái, vẫn ở ô cũ' : 'quay sang phải, vẫn ở ô cũ'); }
      else if (r.op === 'T') {
        const next = ahead(s, at, dir);
        if (next < 0 || s.rocks[next]) { push(i, 'act', 'bay tới 1 ô'); throw new Stop(next < 0 ? 'edge' : 'rock', i); }
        at = next; const k = s.stars.indexOf(at), fresh = k >= 0 && !(got & 1 << k); if (fresh) got |= 1 << k; if (at === s.goal) seenGoal = true;
        push(i, 'act', fresh ? 'bay tới 1 ô, gom được sao' : 'bay tới 1 ô');
      } else if (r.op === 'for') {
        for (let n = 0; n < r.n; n++) { counters.push(n); push(i, 'cond', `lượt ${n + 1} trên ${r.n}, i = ${n}`); exec(i + 1, e); counters.pop(); }
      } else if (r.op === 'while') {
        for (;;) {
          const key = `${i}|${counters}|${at},${dir},${got}`; if (seen.has(key)) throw new Stop('loop', i); seen.add(key);
          const go = at !== s.goal; push(i, 'cond', go ? 'chưa tới đích, lặp thêm lượt nữa' : 'đã tới đích, dừng lặp'); if (!go) break; exec(i + 1, e);
        }
      } else if (r.op === 'if') {
        const f = ahead(s, at, dir), yes = f < 0 || s.rocks[f], hasElse = rows[e]?.op === 'else' && rows[e].d === r.d && e < to, e2 = hasElse ? close(e, to) : e;
        push(i, 'cond', yes ? 'có đá phía trước, làm phần thụt vào' : hasElse ? 'phía trước trống, nhảy xuống else' : 'phía trước trống, bỏ qua phần thụt vào');
        if (yes) exec(i + 1, e); else if (hasElse) exec(e + 1, e2); i = e2; continue;
      }
      i = e;
    }
  };
  let res: { end: End; line: number };
  try { exec(0, rows.length); res = { end: at !== s.goal ? (seenGoal ? 'passed' : 'short') : got !== all ? 'stars' : 'ok', line: last }; }
  catch (x) { if (!(x instanceof Stop)) throw x; res = { end: x.end, line: x.line }; }
  if (!withNotes) frames.length = 0; return { frames, ...res };
}
