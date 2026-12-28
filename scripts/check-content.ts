// node scripts/check-content.ts [--en] [số bài...]  – kiểm tra cấu trúc và CHẠY THẬT mọi đoạn Python của bài.
import { spawnSync } from 'node:child_process';
import { existsSync, readFileSync } from 'node:fs';
import type { LessonContent } from '../shared/types.ts';
import { GAME_IDS } from '../shared/types.ts';
const EN = process.argv.includes('--en'), args = process.argv.slice(2).filter((a) => a !== '--en');
const ids = args.length ? args.map(Number) : Array.from({ length: 10 }, (_, i) => i + 1);
const worker = readFileSync(new URL('../src/lib/python.worker.ts', import.meta.url), 'utf8');
const setup = /const SETUP = `([\s\S]*?)`;/.exec(worker)![1].replace(/\\\\/g, '\\');
const driver = setup + `
import json
jobs = json.load(open(0, encoding="utf-8")); res = []
for j in jobs:
    if j.get("syntax"):
        try: compile(j["code"], "x", "exec"); res.append(["", False, None])
        except SyntaxError as e: res.append(["", False, ["SyntaxError", e.msg, e.lineno]])
    else: res.append(list(_os_run(j["code"], j["inputs"], 1, ${EN ? 'True' : 'False'})))
sys.stdout.buffer.write(json.dumps(res).encode())`;
type R = [string, boolean, [string, string, number] | null];
function py(jobs: object[]): R[] {
  const r = spawnSync('python', ['-I', '-c', driver], { input: JSON.stringify(jobs), encoding: 'utf8', timeout: 20000 });
  if (r.status !== 0) throw new Error('Python lỗi hoặc chạy quá lâu: ' + (r.stderr || r.error)); return JSON.parse(r.stdout);
}
const plain = (s: string) => s.replace(/[\x02\x03]/g, ''), tidy = (s: string) => s.split('\n').map((l) => l.trimEnd()).join('\n').trim();
let bad = 0;
for (const id of ids) {
  const url = new URL(`../content/${EN ? 'en/' : ''}lesson${String(id).padStart(2, '0')}.ts`, import.meta.url); const errs: string[] = [], warns: string[] = [];
  const no = (c: unknown, m: string) => { if (!c) errs.push(m); };
  if (!existsSync(url)) { console.log(`Bài ${id}: CHƯA CÓ`); bad++; continue; }
  try {
    const l: LessonContent = (await import(url.href)).default; const g = l.gameData;
    no(l.id === id, 'sai id'); no(l.objectives.length >= 4, 'thiếu mục tiêu'); no(l.cards.length >= 8 && l.cards.length <= 10, 'cần 8-10 thẻ');
    no(l.questions.length === 14 && l.questions.filter((q) => q.part === 1).length === 7, 'cần 14 câu, mỗi phần 7'); no(new Set(l.questions.map((q) => q.id)).size === l.questions.length, 'trùng id câu hỏi'); no(new Set(l.questions.map((q) => q.kind)).size >= 5, 'cần ít nhất 5 dạng câu hỏi');
    const choices = l.questions.filter((q) => q.kind === 'choice'); no(new Set(choices.map((q) => q.answer)).size >= Math.min(3, choices.length), 'đáp án trắc nghiệm dồn vào một vị trí');
    const jobs: { code: string; inputs: string[]; syntax?: boolean; then: (r: R) => void }[] = [];
    for (const q of l.questions) {
      no(q.explain && q.prompt, q.id + ': thiếu đề hoặc giải thích');
      if (q.kind === 'choice') no(q.options.length === 4 && new Set(q.options).size === 4 && q.answer >= 0 && q.answer < 4, q.id + ': cần 4 lựa chọn khác nhau');
      if (q.kind === 'output') jobs.push({ code: q.code, inputs: [], then: (r) => no(!r[1] && !r[2] && tidy(plain(r[0])) === tidy(q.answer), `${q.id}: máy in ${JSON.stringify(r[0])} ${r[2] ?? ''} khác đáp án ${JSON.stringify(q.answer)}`) });
      if (q.kind === 'blank') { no((q.code.match(/___/g) ?? []).length === q.answers.length && q.answers.every((a) => a.length), q.id + ': số ___ khác số đáp án'); let i = 0; if (id !== 9) jobs.push({ code: q.code.replace(/___/g, () => q.answers[i++][0]), inputs: [], syntax: true, then: (r) => no(!r[2], `${q.id}: điền xong vẫn lỗi ${r[2]}`) }); }
      if (q.kind === 'order') { no(q.lines.length >= 3 && new Set(q.lines).size === q.lines.length, q.id + ': order cần >=3 dòng, không trùng'); if (id !== 9) jobs.push({ code: q.lines.join('\n'), inputs: [], syntax: true, then: (r) => no(!r[2], `${q.id}: sai cú pháp ${r[2]}`) }); }
      if (q.kind === 'match') no(q.pairs.length >= 3 && q.pairs.length <= 5 && new Set(q.pairs.map((p) => p[1])).size === q.pairs.length, q.id + ': match cần 3-5 cặp, vế phải khác nhau');
    }
    no(g.shots.length >= 14 && g.gates.length >= 14 && g.pairs.length >= 10 && g.puzzles.length >= 5 && g.bugs.length >= 6 && g.snippets.length >= 10, 'gameData chưa đủ số lượng');
    for (const s of g.shots) { no(s.wrong.length === 3 && new Set([s.correct, ...s.wrong]).size === 4, `shot "${s.q}": cần 3 đáp án sai khác nhau`); no([s.correct, ...s.wrong].every((x) => x.length <= 22), `shot "${s.q}": đáp án dài quá 22`); no(s.q.length <= 90, `shot "${s.q}": câu hỏi dài quá 90`); }
    const t = g.gates.filter((x) => x.truth).length; no(t >= g.gates.length * .35 && t <= g.gates.length * .65, 'gates lệch đúng/sai'); for (const x of g.gates) no(x.statement.length <= 80 && x.why, `gate "${x.statement}": dài quá 80 hoặc thiếu why`);
    for (const p of g.pairs) no(p.a.length <= 26 && p.b.length <= 26, `pair "${p.a}": dài quá 26`); no(new Set(g.pairs.flatMap((p) => [p.a, p.b])).size === g.pairs.length * 2, 'pairs bị trùng vế');
    for (const p of g.puzzles) { no(p.lines.length >= 3 && p.lines.length <= 7 && new Set([...p.lines, ...p.distractors]).size === p.lines.length + p.distractors.length, `puzzle "${p.title}": 3-7 dòng, không trùng`); if (id !== 9) jobs.push({ code: p.lines.join('\n'), inputs: [], syntax: true, then: (r) => no(!r[2], `puzzle "${p.title}": sai cú pháp ${r[2]}`) }); }
    for (const b of g.bugs) { no(b.bugLine >= 0 && b.bugLine < b.code.length && b.fixes.length === 3 && b.answer >= 0 && b.answer < 3 && b.code.length >= 3, `bug "${b.title}": sai cấu trúc (3 cách sửa)`); if (id !== 9) { const c = [...b.code]; c[b.bugLine] = b.fixes[b.answer]; jobs.push({ code: c.join('\n'), inputs: [], syntax: true, then: (r) => no(!r[2], `bug "${b.title}": sửa xong vẫn sai cú pháp ${r[2]}`) }); } }
    for (const s of g.snippets) { no(s.length >= 8 && s.length <= 46 && !s.includes('\n'), `snippet "${s}": 8-46 ký tự`); }
    no(l.games.length === 4 && l.games[3] === 'boss' && l.games.every((x) => GAME_IDS.includes(x)) && new Set(l.games).size === 4, 'games: 4 trò, cuối là boss');
    for (const p of l.practice) {
      no(p.steps.length >= 3 && p.hints.length >= 2, `TH${p.id}: thiếu bước hoặc gợi ý`);
      if (p.kind === 'prompt') { const ok = (s: string) => p.checks.filter((c) => new RegExp(c.pattern, 'iu').test(s) === c.must).length; no(p.checks.length >= 4 && ok(p.solution) === p.checks.length, `TH${p.id}: bài giải không đạt hết kiểm tra`); no(ok(p.starter) < p.checks.length, `TH${p.id}: bài khởi đầu đã đạt hết`); continue; }
      no(p.tests.length >= 3, `TH${p.id}: cần >=3 kiểm tra`); let starterOk = 0;
      for (const x of p.tests) for (const [who, code] of [['giải', p.solution], ['đầu', p.starter]] as const) jobs.push({ code, inputs: x.inputs, then: (r) => {
        const out = plain(r[0]); let at = 0, ok = !r[1] && !r[2]; for (const e of x.expect) { const i = out.indexOf(e, at); if (i < 0) ok = false; else at = i + e.length; }
        ok &&= !(x.absent ?? []).some((e) => out.includes(e));
        const bare = code.replace(/#[^\n]*/g, ''); ok &&= (x.mustUse ?? []).every((m) => new RegExp(m, 'mu').test(bare)) && !(x.forbid ?? []).some((m) => new RegExp(m, 'mu').test(bare));
        if (who === 'giải') no(ok, `TH${p.id} "${x.name}": bài giải không đạt, in ra ${JSON.stringify(out)} ${r[2] ?? ''}`); else if (ok && ++starterOk === p.tests.length) errs.push(`TH${p.id}: bài khởi đầu đã đạt hết kiểm tra`); } });
      jobs.push({ code: p.solution, inputs: p.sample.inputs, then: (r) => no(tidy(plain(r[0])) === tidy(p.sample.output), `TH${p.id}: sample.output khác thực tế ${JSON.stringify(plain(r[0]))}`) });
    }
    if (EN) { // bản tiếng Anh phải khớp cấu trúc bản tiếng Việt: điểm và tiến độ dùng chung
      const vi: LessonContent = (await import(url.href.replace('/en/', '/'))).default, shape = (x: LessonContent) => JSON.stringify([x.id, x.course, x.games, x.cards.length, x.objectives.length, x.questions.map((q) => [q.id, q.part, q.kind, q.kind === 'choice' || q.kind === 'bool' ? q.answer : q.kind === 'blank' ? q.answers.length : q.kind === 'order' ? q.lines.length : q.kind === 'match' ? q.pairs.length : 0]), x.practice.map((p) => [p.id, p.kind, p.kind === 'python' ? p.tests.map((t) => t.inputs.length) : p.checks.map((c) => c.must)])]);
      no(shape(l) === shape(vi), 'cấu trúc khác bản tiếng Việt'); const left = JSON.stringify(l).match(/[ăâđêôơưĂÂĐÊÔƠƯạ-ỹẠ-Ỹảẻỉỏủ][^"]{0,40}/g); no(!left, 'còn tiếng Việt: ' + left?.slice(0, 5).join(' | '));
    }
    const out = py(jobs.map(({ then: _t, ...j }) => j)); jobs.forEach((j, i) => j.then(out[i]));
  } catch (e) { errs.push((e as Error).message.slice(0, 600)); }
  console.log(`Bài ${id}: ${errs.length ? 'LỖI' : 'ĐẠT'}`); errs.forEach((e) => console.log('  - ' + e)); warns.forEach((e) => console.log('  ~ ' + e)); if (errs.length) bad++;
}
process.exit(bad ? 1 : 0);
