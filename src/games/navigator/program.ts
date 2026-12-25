// Các phép sửa chương trình. Chương trình là danh sách dòng phẳng có mức thụt lề, đúng như Python.
import { isHead } from './engine.ts';
import type { Row } from './engine.ts';
export const groupEnd = (rows: Row[], i: number) => { let e = i + 1; while (e < rows.length && rows[e].d > rows[i].d) e++; return e; };
/** Mức thụt cho phép khi chèn vào trước rows[at]. */
export function depthRange(rows: Row[], at: number): [number, number] {
  const p = rows[at - 1], n = rows[at], hi = p ? p.d + (isHead(p.op) ? 1 : 0) : 0; return [Math.min(n ? n.d : 0, hi), hi];
}
export const clampDepth = (rows: Row[], at: number, d: number) => { const [lo, hi] = depthRange(rows, at); return Math.max(lo, Math.min(hi, d)); };
/** Không dòng nào được thụt sâu hơn mức dòng trên cho phép. */
export function tidy(rows: Row[]) {
  const out: Row[] = []; for (const r of rows) { const hi = depthRange(out, out.length)[1]; out.push(r.d > hi ? { ...r, d: hi } : r); } return out;
}
export const insertAt = (rows: Row[], at: number, row: Row) => tidy([...rows.slice(0, at), { ...row, d: clampDepth(rows, at, row.d) }, ...rows.slice(at)]);
/** Xoá một dòng; các lệnh bên trong khối được giữ lại và lùi ra một mức. */
export function removeAt(rows: Row[], i: number) {
  const e = groupEnd(rows, i); return tidy(rows.flatMap((r, k) => k === i ? [] : k > i && k < e ? [{ ...r, d: r.d - 1 }] : [r]));
}
/** Dời cả khối bắt đầu ở i tới trước dòng `to` (chỉ số cũ). */
export function moveTo(rows: Row[], i: number, to: number, d: number) {
  const e = groupEnd(rows, i), grp = rows.slice(i, e), rest = [...rows.slice(0, i), ...rows.slice(e)], at = to <= i ? to : to >= e ? to - grp.length : i;
  const k = clampDepth(rest, at, d) - rows[i].d; return tidy([...rest.slice(0, at), ...grp.map((r) => ({ ...r, d: r.d + k })), ...rest.slice(at)]);
}
export const canShift = (rows: Row[], i: number, k: 1 | -1) => k < 0 ? rows[i].d > 0 : rows[i].d < depthRange(rows, i)[1];
export const shift = (rows: Row[], i: number, k: 1 | -1) => { const e = groupEnd(rows, i); return canShift(rows, i, k) ? tidy(rows.map((r, j) => j >= i && j < e ? { ...r, d: r.d + k } : r)) : rows; };
