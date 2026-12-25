// Bộ giải tự động: chứng minh mọi màn giải được trong giới hạn khối, và màn dạy lặp không giải được nếu không lặp.
// Chạy: node src/games/navigator/check.ts
import { ahead, build, checkSyntax, fly, flipMap, isHead, MAX_STEPS, parseSky } from './engine.ts';
import type { Op, Row, Sky } from './engine.ts';
import { SETS } from './levels.ts';
import { canShift, groupEnd, insertAt, moveTo, removeAt, shift } from './program.ts';

let bad = 0; const fail = (m: string) => { bad++; console.error('  LỖI: ' + m); };
const wins = (rows: Row[], skies: Sky[]) => skies.every((s) => fly(rows, s, false).end === 'ok');

/** Dãy lệnh thẳng (không lặp, không rẽ nhánh) ngắn nhất đúng cho MỌI bản đồ. Vì for có số lượt cố định nên cũng chỉ là một dãy thẳng viết gọn: Infinity = for cũng bó tay. */
function shortest(skies: Sky[]) {
  type P = { at: number; dir: number; got: number }; const key = (ps: P[]) => ps.map((p) => `${p.at},${p.dir},${p.got}`).join(';');
  let layer: P[][] = [skies.map((s) => ({ at: s.at, dir: s.dir, got: 0 }))]; const seen = new Set([key(layer[0])]);
  for (let len = 0; layer.length; len++) {
    const next: P[][] = [];
    for (const ps of layer) {
      if (ps.every((p, i) => p.at === skies[i].goal && p.got === (1 << skies[i].stars.length) - 1)) return len;
      for (const op of ['T', 'L', 'R']) {
        const q = ps.map((p, i) => { if (op !== 'T') return { ...p, dir: (p.dir + (op === 'L' ? 3 : 1)) % 4 }; const s = skies[i], at = ahead(s, p.at, p.dir); if (at < 0 || s.rocks[at]) return null; const k = s.stars.indexOf(at); return { at, dir: p.dir, got: k < 0 ? p.got : p.got | 1 << k }; });
        if (q.some((x) => !x)) continue; const k = key(q as P[]); if (!seen.has(k)) { seen.add(k); next.push(q as P[]); }
      }
    }
    layer = next;
  }
  return Infinity;
}
/** Vét cạn mọi chương trình đúng cú pháp có đúng `len` dòng. */
function* programs(len: number, tools: Op[]): Generator<Row[]> {
  const rows: Row[] = [];
  function* go(): Generator<Row[]> {
    if (rows.length === len) { if (!isHead(rows[len - 1].op)) yield rows; return; }
    const p = rows.at(-1), lo = p && isHead(p.op) ? p.d + 1 : 0, hi = p ? p.d + (isHead(p.op) ? 1 : 0) : 0;
    for (let d = lo; d <= hi; d++) for (const op of tools) for (let n = op === 'for' ? 2 : 1; n <= (op === 'for' ? 9 : 1); n++) {
      rows.push({ id: rows.length, op, d, n }); if (op !== 'else' || !checkSyntax([...rows, { id: 0, op: 'T', d: d + 1, n: 1 }])) yield* go(); rows.pop();
    }
  }
  yield* go();
}
const search = (skies: Sky[], tools: Op[], max: number) => { for (let n = 1; n <= max; n++) for (const p of programs(n, tools)) if (wins(p, skies)) return n; return Infinity; };

for (const [lesson, levels] of Object.entries(SETS)) {
  console.log(`Bài ${lesson}`); if (levels.length !== 6) fail('phải có 6 màn'); let prev = 0;
  levels.forEach((l, i) => {
    const skies = l.maps.map(parseSky), sol = build(l.solution), flat = shortest(skies);
    for (const m of l.maps) if (m.some((r) => r.length !== m[0].length) || (m.join('').match(/P/g) ?? []).length !== 1 || (m.join('').match(/[\^>v<]/g) ?? []).length !== 1 || m[0].length > 7 || m.length > 7) fail(`${i + 1}: bản đồ sai khuôn`);
    if (new Set(l.maps.map((m) => m[0].length + 'x' + m.length)).size > 1) fail(`${i + 1}: hai bản đồ khác cỡ`);
    if (sol.length > l.max || checkSyntax(sol) || sol.some((r) => !l.tools.includes(r.op))) fail(`${i + 1}: lời giải mẫu vượt giới hạn hoặc dùng khối chưa có`);
    for (const x of [false, true]) for (const y of [false, true]) if (!wins(build(l.solution, x !== y), l.maps.map((m) => parseSky(flipMap(m, x, y))))) fail(`${i + 1}: lời giải mẫu hỏng khi lật ${x} ${y}`);
    if (l.start) { const st = build(l.start); if (wins(st, skies) || st.length > l.max || checkSyntax(st)) fail(`${i + 1}: chương trình cho sẵn phải chạy được nhưng sai`); }
    // Vét cạn khi còn nhỏ (<= 5 khối) để chứng minh độc lập với lời giải mẫu.
    const brute = lesson !== '1' && l.max <= 5 ? search(skies, l.tools, l.max) : null;
    if (brute === Infinity) fail(`${i + 1}: vét cạn không thấy lời giải`);
    let noWhile = '';
    if (lesson === '1') { if (flat > l.max) fail(`${i + 1}: không đủ khối (${flat} > ${l.max})`); if (flat < prev && i !== 3) fail(`${i + 1}: dễ hơn màn trước`); prev = flat; }
    else {
      if (flat <= l.max) fail(`${i + 1}: không cần lặp cũng giải được (${flat} <= ${l.max})`);
      if (lesson === '6') {
        // Không có dãy lệnh chung nào thì for chắc chắn thua; nếu có, vét cạn mọi chương trình chỉ dùng for.
        const n = flat === Infinity ? Infinity : search(skies, ['T', 'L', 'R', 'for'], Math.min(l.max, 5)); noWhile = `, bỏ while: ${n === Infinity ? (flat === Infinity || l.max <= 5 ? 'không giải được' : 'không giải được với <= 5 khối') : n}`;
        if (n !== Infinity) fail(`${i + 1}: chỉ dùng for cũng giải được`);
      }
    }
    console.log(`  ${i + 1}. ${l.name}: giới hạn ${l.max}, mẫu ${sol.length}, không lặp cần ${flat}${brute ? `, vét cạn thấy ngắn nhất ${brute}` : ''}${noWhile}`);
  });
}

// Lặp vô tận và chương trình quá dài phải tự dừng.
const s0 = parseSky(['...', '.>.', '..P']);
for (const [src, end] of [['while .L', 'loop'], ['while .for9 ..L', 'loop'], ['while .if ..T', 'loop'], ['for9 .for9 ..for9 ...L', 'long'], ['T T', 'edge'], ['L', 'short']] as const) { const f = fly(build(src), s0); if (f.end !== end || f.frames.length > MAX_STEPS) fail(`${src} -> ${f.end}, chờ ${end}`); }
// Sửa bừa 20.000 lần: mức thụt lề luôn hợp lệ, không mất dòng, bay thử luôn dừng.
let rows: Row[] = [], id = 0; const rnd = (n: number) => Math.floor(Math.random() * n), ops: Op[] = ['T', 'L', 'R', 'for', 'while', 'if', 'else'];
for (let t = 0; t < 20000; t++) {
  const n = rows.length, a = rnd(5), i = rnd(n || 1); let want = n;
  if (!n || (a === 0 && n < 12)) { rows = insertAt(rows, rnd(n + 1), { id: id++, op: ops[rnd(7)], d: rnd(4), n: 2 + rnd(8) }); want++; }
  else if (a === 1) { rows = removeAt(rows, i); want--; } else if (a === 2) rows = moveTo(rows, i, rnd(n + 1), rnd(4)); else { const k = a === 3 ? 1 : -1; if (canShift(rows, i, k)) rows = shift(rows, i, k); }
  if (rows.length !== want || new Set(rows.map((r) => r.id)).size !== want || rows.some((r, k) => r.d < 0 || r.d > (k ? rows[k - 1].d + (isHead(rows[k - 1].op) ? 1 : 0) : 0) || groupEnd(rows, k) <= k)) { fail('phép sửa làm hỏng thụt lề'); break; }
  if (rows.length && !checkSyntax(rows)) fly(rows, s0);
}
console.log(bad ? `\nCòn ${bad} lỗi` : '\nMọi màn đều đạt'); process.exitCode = bad ? 1 : 0;
