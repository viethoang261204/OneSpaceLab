import type { AnswerResult, AnswerValue, GameId, LessonContent, PracticeTask, Question } from '../shared/types.ts';
import { GAME_IDS } from '../shared/types.ts';
import { SKINS } from '../shared/catalog.ts';
import type { Db, Q, Row } from './db.ts';
import { hashPassword } from './auth.ts';
import { grade, lessons, solution } from './content.ts';

/* Dữ liệu giả để dùng thử. Mọi tên người đều là tên bịa.
   Tất định: cùng nội dung bài và cùng thời điểm `now` thì ra cùng dữ liệu. Mỗi học sinh được "chơi lại" từng việc
   theo thứ tự thời gian với đúng luật thưởng của server, nên sao, mảnh sao, huy hiệu luôn khớp phần đã làm. */

const DAY = 864e5, VN = 7 * 36e5, QUIZ_LEN = 14;
type Rng = () => number;
/** Mỗi việc có hạt giống riêng, để sửa nội dung một bài không làm xáo trộn dữ liệu bài khác. */
function rngOf(key: string): Rng {
  let s = 2166136261; for (const c of key) s = Math.imul(s ^ c.codePointAt(0)!, 16777619);
  return () => { s = (s + 0x6d2b79f5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}
const pick = <T>(r: Rng, xs: readonly T[]) => xs[Math.floor(r() * xs.length)];
const between = (r: Rng, a: number, b: number) => a + Math.floor(r() * (b - a + 1));
const plain = (s: string) => s.normalize('NFD').replace(/\p{M}/gu, '').replace(/[đĐ]/g, 'd').toLowerCase();

/* ---------- Người và lớp ---------- */
const TEACHERS = [{ username: 'colinh', name: 'Trần Khánh Linh', self: 'cô' }, { username: 'thaynam', name: 'Vũ Hoài Nam', self: 'thầy' }];
interface Student {
  username: string; name: string; cls: number; ability: number; done: number; part: number; // part: số phần đã làm ở bài đang học (0-4)
  last: number; gap: number; streak: number; diligence: number; days?: number[]; active: boolean;
}
const CLASSES = [
  { name: 'Python Sao Mai', teacher: 0, base: [3, 6], students: ['Phạm Quốc Bảo', 'Nguyễn Bảo Châu', 'Lê Hoàng Long', 'Hoàng Thảo Vy', 'Bùi Đức Anh', 'Đỗ Ngọc Diệp', 'Phan Tuấn Kiệt', 'Võ Minh Thư', 'Ngô Hải Đăng', 'Dương Khánh Ngân', 'Trịnh Gia Huy', 'Mai Phương Linh'] },
  { name: 'Python Sao Thổ', teacher: 0, base: [5, 7], students: ['Đinh Nhật Minh', 'Hồ Tường Vi', 'Lý Thành Đạt', 'Cao Yến Nhi', 'Tạ Quang Vinh', 'Chu Hà My', 'Đoàn Trung Hiếu', 'Lâm Tuệ An', 'Kiều Anh Thư', 'Nguyễn Phúc Khang', 'Quách Thiên Ân'] },
  { name: 'Python Sao Băng', teacher: 1, base: [0, 3], students: ['Tô Bích Ngọc', 'Vương Gia Bảo', 'Hà Thu Trang', 'Trần Đình Phong', 'Phùng Mai Chi', 'La Hữu Nghĩa', 'Nguyễn Thanh Trúc', 'Bạch Tiến Dũng', 'Đào Cẩm Tú', 'Lương Nhật Nam', 'Thái Hồng Nhung'] },
];
const EARLY = 'quocbao'; // được mở bài 8 sớm bằng luật riêng
const MAX_OPEN = 7;

function roster(): Student[] {
  const out: Student[] = [
    { username: 'minhkhoi', name: 'Đặng Minh Khôi', cls: 0, ability: .86, done: 4, part: 1, last: 0, gap: 4, streak: 5, diligence: 0, days: [16, 12, 8, 4, 1], active: true },
    { username: 'hocsinhmoi', name: 'Lưu Gia Hân', cls: 0, ability: .7, done: 0, part: 0, last: 99, gap: 4, streak: 0, diligence: 0, active: true },
  ];
  CLASSES.forEach((c, cls) => c.students.forEach((name, i) => {
    const username = plain(name).split(' ').slice(-2).join(''), r = rngOf('hs:' + username);
    let done = between(r, c.base[0], c.base[1]), part = between(r, 0, 3);
    if (username === EARLY) { done = 7; part = 2; }
    if (done + (part ? 1 : 0) > MAX_OPEN && cls !== 1 && username !== EARLY) part = 0;
    const last = i % 5 === 4 ? between(r, 4, 9) : i % 3 === 0 ? 0 : between(r, 0, 2);
    out.push({ username, name, cls, ability: .42 + r() * .56, done, part, last, gap: between(r, 2, 4), diligence: r() * .6, streak: last ? 0 : pick(r, [0, 2, 3, 4, 7, 9]), active: username !== 'huunghia' });
  }));
  return out;
}

/* ---------- Bài ôn tập ---------- */
function wrongAnswer(q: Question, r: Rng): AnswerValue {
  const swap = (xs: string[]) => { const a = [...xs], i = between(r, 0, a.length - 2); [a[i], a[i + 1]] = [a[i + 1], a[i]]; return a; };
  const typo = (s: string) => /^-?\d+$/.test(s) ? String(Number(s) + 1) : s.length > 2 ? s.slice(0, -2) + s.at(-1) + s.at(-2) : s + s;
  switch (q.kind) {
    case 'choice': return (q.answer + between(r, 1, q.options.length - 1)) % q.options.length;
    case 'bool': return !q.answer;
    case 'output': { const ls = q.answer.split('\n'); return ls.length > 1 && r() < .5 ? ls.slice(0, -1).join('\n') : [...ls.slice(0, -1), typo(ls.at(-1)!)].join('\n'); }
    case 'blank': { const a = q.answers.map((x) => x[0]), i = between(r, 0, a.length - 1); a[i] = typo(a[i]); return a; }
    case 'order': return swap(q.lines);
    case 'match': return swap(q.pairs.map((p) => p[1]));
  }
}
/** wrong: số câu sai; upTo: chỉ trả lời chừng ấy câu đầu (lượt làm dở). */
function quizAttempt(l: LessonContent | undefined, wrong: number, r: Rng, upTo = Infinity) {
  if (!l) return { answers: {}, score: Math.round((QUIZ_LEN - wrong) / QUIZ_LEN * 100) };
  const order = l.questions.map((q) => [r(), q.id] as const).sort((a, b) => a[0] - b[0]).map((x) => x[1]), bad = new Set(order.slice(0, wrong));
  const answers: Record<string, { value: AnswerValue; result: AnswerResult }> = {}; let right = 0;
  for (const q of l.questions.slice(0, upTo)) {
    let value = solution(q);
    if (bad.has(q.id)) { value = wrongAnswer(q, r); if (grade(q, value) && q.kind === 'output') value = 'Lỗi'; }
    const correct = grade(q, value); if (correct) right++;
    answers[q.id] = { value, result: { correct, explain: q.explain, solution: solution(q), alreadyAnswered: false } };
  }
  return { answers, score: Math.round(right / l.questions.length * 100) };
}

/* ---------- Bài thực hành ---------- */
// Dùng khi bài chưa có nội dung trong content/.
const SPARE: [string, string][] = [
  ['ten = input("Tên của bạn: ")\nprint("Chào", ten)\nprint("Chúc bạn học vui!")', 'ten = input("Tên: ")\nmon = input("Món yêu thích: ")\nprint("=" * 20)\nprint(ten, "thích", mon)'],
  ['ten = input("Tên: ")\ntuoi = int(input("Tuổi: "))\nprint(ten, "sang năm", tuoi + 1, "tuổi")', 'ten = input("Tên: ")\ncao = float(input("Chiều cao (m): "))\nprint(ten, "cao", cao, "m")'],
  ['gia = int(input("Giá một quyển vở: "))\nso = int(input("Số quyển: "))\nprint("Tổng:", gia * so)', 'tong = int(input("Tổng tiền: "))\ngiam = tong * 10 / 100\nprint("Phải trả:", tong - giam)'],
  ['diem = int(input("Điểm: "))\nif diem >= 5:\n    print("Đạt")\nelse:\n    print("Cố thêm nhé")', 'tuoi = int(input("Tuổi: "))\nif tuoi >= 12:\n    print("Vé người lớn")\nelse:\n    print("Vé trẻ em")'],
  ['n = int(input("Đếm tới: "))\nfor i in range(1, n + 1):\n    print(i)\nprint("Xong!")', 'n = int(input("Bảng nhân số: "))\nfor i in range(1, 11):\n    print(n, "x", i, "=", n * i)'],
  ['n = int(input("Đếm ngược từ: "))\nwhile n >= 1:\n    print(n)\n    n = n - 1\nprint("Phóng!")', 'dap_an = "sao"\ndoan = input("Đoán: ")\nwhile doan != dap_an:\n    doan = input("Đoán lại: ")\nprint("Đúng rồi!")'],
  ['def chao(ten):\n    return "Chào " + ten\n\nten = input("Tên: ")\nprint(chao(ten))', 'ds = input("Các món, cách nhau bằng dấu phẩy: ").split(",")\nfor mon in ds:\n    print("-", mon.strip())'],
  ['ban = {"ten": "An", "tuoi": 11}\nkhoa = input("Muốn xem gì: ")\nprint(ban.get(khoa, "Không có"))', 'import json\nten = input("Tên: ")\nprint(json.dumps({"ten": ten}, ensure_ascii=False))'],
];
type Flaw = 'none' | 'hard' | 'edge' | 'cut' | 'short';
interface Work { code: string; passed: number; total: number; auto: number; flaw: Flaw; line: number; name: string; value: string }
/** Tạo bài nộp từ bài giải: đúng hết, hoặc có một lỗi nhẹ mà học sinh hay mắc. */
function work(task: PracticeTask | undefined, lesson: number, no: 1 | 2, ok: boolean, r: Rng): Work {
  const full = (task?.solution ?? SPARE[lesson - 1]?.[no - 1] ?? SPARE[0][no - 1]).trimEnd();
  const total = !task ? 3 : task.kind === 'python' ? task.tests.length : task.checks.length;
  const make = (code: string, passed: number, flaw: Flaw, line = 0, name = '', value = ''): Work => ({ code, passed, total, auto: Math.round(passed / total * 100), flaw, line, name, value });
  const lines = full.split('\n');
  if (task?.kind === 'prompt') {
    const score = (s: string) => task.checks.filter((c) => new RegExp(c.pattern, 'iu').test(s) === c.must).length;
    if (ok) return make(full, score(full), 'none');
    const parts = full.split(/(?<=[.!?:\n])\s*/).filter(Boolean), short = parts.slice(0, Math.max(1, Math.ceil(parts.length * (.35 + r() * .35)))).join('\n');
    return make(short, score(short), 'short');
  }
  if (ok) return make((r() < .35 ? pick(r, ['# Bài làm của em\n', '# Em đã chạy thử rồi ạ\n', `# Bài ${lesson}, thực hành ${no}\n`]) : '') + full, total, 'none', 0, /^([a-z_]\w*) *=/m.exec(full)?.[1] ?? '');
  const flaws: (() => Work)[] = [];
  const asks = lines.findIndex((l) => /^\w+ *= *(int\(|float\()?input\(.*\)$/.test(l));
  if (asks >= 0) flaws.push(() => { // gán sẵn giá trị nên chỉ đúng với một trường hợp
    const [, name, cast] = /^(\w+) *= *(int\(|float\()?/.exec(lines[asks])!, before = lines.slice(0, asks).filter((l) => l.includes('input(')).length;
    const tests = task?.tests ?? [], given = tests[0]?.inputs[before] ?? (cast ? '5' : 'An'), value = cast ? String(Number(given) || 0) : JSON.stringify(given);
    const ask = lines[asks].slice(lines[asks].indexOf('input('), cast ? -1 : undefined);
    return make([...lines.slice(0, asks), ask, `${name} = ${value}`, ...lines.slice(asks + 1)].join('\n'), tests.length ? tests.filter((t) => t.inputs[before] === given).length : 1, 'hard', asks + 2, name, value);
  });
  // So sánh với một mốc: chỉ sai ở những kiểm tra nhập đúng con số đó.
  const edge = lines.findIndex((l) => /^\s*(if|elif)\b[^&]*[<>]= *\d+ *:$/.test(l) && !/\b(and|or|not)\b/.test(l));
  if (edge >= 0) {
    const [, op, mark] = /([<>])= *(\d+)/.exec(lines[edge])!, hit = task ? task.tests.filter((t) => t.inputs.includes(mark)).length : 1;
    if (hit) flaws.push(() => make(lines.map((l, i) => i === edge ? l.replace(/([<>])=/, '$1') : l).join('\n'), total - hit, 'edge', edge + 1, op));
  }
  // Bỏ dở phần cuối: cắt lùi theo khối cho tới khi mọi kiểm tra đều mất ít nhất một dòng in.
  const missing = (tail: string) => !task || task.tests.every((t) => t.expect.some((e) => /\p{L}/u.test(e) && tail.includes(e.slice(0, 5))));
  let end = lines.length; do end--; while (end > 0 && (/^(\s|$|else|elif|except|\))/.test(lines[end]) || !missing(lines.slice(end).join('\n'))));
  const cut = () => make(end > 0 ? lines.slice(0, end).join('\n').trimEnd() + '\n# em chưa làm xong phần cuối' : task?.starter.trimEnd() || '# em chưa làm được', 0, 'cut', end);
  if (!flaws.length || r() < .2) flaws.unshift(cut), flaws.length = 1;
  return pick(r, flaws)();
}
const cap = (s: string) => s[0].toUpperCase() + s.slice(1);
/** Lời nhắn nói đúng chỗ sai trong bài. */
function review(w: Work, self: string, task: PracticeTask | undefined, r: Rng): { score: number; comment: string } {
  const S = cap(self), step = task?.steps.filter((x) => !/sáng tạo|không bắt buộc/i.test(x)).at(-1)?.replace(/[.…]+$/, '');
  switch (w.flaw) {
    case 'none': return { score: pick(r, [92, 95, 96, 98, 100, 100]), comment: pick(r, [
      `Cả ${w.total} kiểm tra đều đạt. ${w.name ? `Tên biến ${w.name} rõ nghĩa, ${self} đọc là hiểu ngay.` : 'Bài gọn và dễ đọc.'}`,
      `Bài chạy đúng, trình bày gọn. Em thử tự đổi dữ liệu nhập vào xem kết quả có còn đúng không nhé.`,
      `${S} đã chạy thử với số liệu khác, vẫn đúng. Lần sau em thêm một dòng ghi chú cho đoạn khó nhất nhé.`]) };
    case 'hard': return { score: between(r, 45, 60), comment: `Dòng ${w.line}: em gán sẵn ${w.name} = ${w.value} nên chương trình chỉ đúng với một trường hợp. Em bỏ dòng này và cất kết quả của input() vào ${w.name} nhé.` };
    case 'edge': return { score: between(r, 65, 78), comment: `Dòng ${w.line}: em dùng ${w.name} nên bỏ sót trường hợp bằng đúng mốc. Em đổi thành ${w.name}= rồi thử lại với đúng con số đó nhé.` };
    case 'cut': return { score: between(r, 35, 50), comment: w.line > 0 ? `Phần đầu ổn, nhưng bài dừng sau dòng ${w.line} nên chưa ra kết quả cuối.${step ? ` Em xem lại bước "${step}" rồi viết tiếp nhé.` : ' Em viết tiếp phần in kết quả nhé.'}` : `Bài mới có phần mở đầu. Em làm lần lượt từng bước trong đề, vướng ở đâu nhắn ${self}.` };
    case 'short': return { score: between(r, 50, 65), comment: `Lời nhắc đạt ${w.passed}/${w.total} yêu cầu.${step ? ` Em bổ sung ý này: "${step}".` : ' Em ghi rõ thêm mình muốn kết quả trông thế nào nhé.'}` };
  }
}

/* ---------- Diễn lại quá trình học ---------- */
interface Sub { user: string; lesson: number; task: number; w: Work; t: number; score: number | null; comment: string | null; by: string | null; gradedAt: number | null }
interface Quiz { user: string; lesson: number; answers: object; score: number | null; t0: number; t: number | null }
type Ev = { t: number } & ({ k: 'quiz'; quiz: Quiz } | { k: 'sub'; sub: Sub } | { k: 'game'; lesson: number; game: GameId; score: number } | { k: 'replay'; r: Rng });

export async function seedDemo(db: Db, now = Date.now()) {
  const [t, s] = await Promise.all([hashPassword('giangvien123'), hashPassword('hocsinh123')]);
  await db.tx(async (q) => {
    await q.query('select pg_advisory_xact_lock(4180)'); // hai máy chủ cùng khởi động thì chỉ một bên tạo dữ liệu
    if ((await q.query("select 1 from users where role='student' limit 1")).length) return;
    await write(q, t, s, now);
  });
}

function simulate(st: Student, now: number) {
  const midnight = Math.floor((now + VN) / DAY) * DAY - VN, self = TEACHERS[CLASSES[st.cls].teacher].self, by = TEACHERS[CLASSES[st.cls].teacher].username;
  // Việc của hôm nay được co lại để luôn nằm giữa 0 giờ và lúc này.
  const at = (day: number, min: number) => Math.round(day > 0 ? midnight - day * DAY + min * 6e4 : midnight + (now - midnight) * Math.min(.98, min / 1440));
  const evs: Ev[] = [], cur = st.done + (st.part ? 1 : 0), khoi = st.username === 'minhkhoi';
  for (let n = 1; n <= cur; n++) {
    const r = rngOf(`${st.username}:${n}`), l = lessons.get(n), parts = n <= st.done ? 9 : st.part;
    const day = Math.max(st.last, st.days?.[n - 1] ?? st.last + st.gap * (cur - n) + between(r, 0, 1)), next = Math.max(st.last, day - 1), start = between(r, 960, 1110);
    const game = (g: GameId, d: number, m: number) => evs.push({ k: 'game', t: at(d, m), lesson: n, game: g, score: Math.max(12, Math.min(100, Math.round(32 + st.ability * 58 + (r() * 34 - 14)))) });
    const quiz = (wrong: number, d: number, m: number, upTo?: number) => { const a = quizAttempt(l, wrong, r, upTo); evs.push({ k: 'quiz', t: at(d, m), quiz: { user: st.username, lesson: n, answers: a.answers, score: upTo ? null : a.score, t0: at(d, m - 14), t: upTo ? null : at(d, m) } }); };
    const submit = (task: 1 | 2, d: number, m: number, ok: boolean) => {
      const p = l?.practice.find((x) => x.id === task), w = work(p, n, task, ok, r), when = at(d, m), low = khoi && n === 3 && task === 2;
      const sub: Sub = { user: st.username, lesson: n, task, w, t: when, score: null, comment: null, by: null, gradedAt: null };
      const reply = when + between(r, 12, 40) * 36e5;
      if (reply < now - 6e5 && (low || (khoi ? n < 4 : r() < .84))) {
        const v = review(w, self, p, r); Object.assign(sub, { score: low ? 45 : v.score, comment: low ? `${v.comment} Em sửa rồi nộp lại, ${self} chấm lại cho em.` : w.flaw === 'none' && r() < .3 ? null : v.comment, by, gradedAt: reply });
      }
      evs.push({ k: 'sub', t: when, sub });
      // Được nhắn sửa thì phần lớn các bạn nộp lại vào ngày sau.
      if (!ok && !low && d - 2 >= st.last && r() < .65) submit(task, d - 2, m + 7, true);
    };
    const games = l?.games ?? [GAME_IDS[(n * 2) % 7], GAME_IDS[(n * 2 + 3) % 7], GAME_IDS[(n * 2 + 5) % 7], 'boss' as GameId];
    const good = () => khoi || r() < .3 + st.ability * .6;
    const wrong = khoi ? [1, 0, 2, 1][n - 1] : Math.min(11, Math.round((1 - st.ability) * 11 + r() * 3 - 1.2)), miss = Math.max(0, wrong);
    if (khoi && n === 5) { game(games[0], next, start); quiz(1, next, start + 20, 7); continue; }
    if (parts === 1) { if (r() < .5) quiz(miss, day, start, between(r, 3, 9)); else game(games[0], day, start); continue; }
    quiz(miss, day, start); game(games[0], day, start + 12);
    if (miss > 4 && r() < .6) quiz(Math.max(1, miss - between(r, 2, 4)), next, start + 5);
    if (parts >= 2) submit(1, day, start + 45, good());
    if (parts >= 3) { game(games[1], next, start + 20); if (r() < .4 + st.ability / 2) game(games[2], next, start + 32); }
    if (parts >= 4) { submit(2, next, start + 60, khoi ? n !== 3 : good()); if (khoi || r() < .25 + st.ability * .7) game(games[3], next, start + 90); }
  }
  // Những hôm chỉ vào chơi lại, để có chuỗi ngày học.
  const r = rngOf(st.username + ':replay');
  if (cur) for (let d = st.last; d < 14; d++) if (d < st.streak ? !evs.some((e) => e.t >= at(d, 0) && e.t < (d ? at(d, 1440) : now)) : r() < st.diligence) evs.push({ k: 'replay', t: at(d, between(r, 900, 1230)), r });
  evs.sort((a, b) => a.t - b.t);

  const best = new Map<string, number>(), games = new Map<string, { lesson: number; game: GameId; best: number; stars: number; plays: number; t: number }>(), badges = new Map<string, number>(), days = new Set<string>();
  const quizzes: Quiz[] = [], subs: Sub[] = [], finished = new Set<number>(), tasks = new Set<string>();
  let stars = 0, coins = 0, streak = 0, streakDay = '', cleanCode = false, last = 0;
  const improve = (key: string, score: number) => { const gain = Math.max(0, score - (best.get(key) ?? 0)); best.set(key, Math.max(score, best.get(key) ?? 0)); stars += Math.round(gain / 10); coins += Math.round(gain / 5); };
  const play = (lesson: number, game: GameId, score: number, t: number) => {
    const n = score >= 90 ? 3 : score >= 70 ? 2 : score >= 40 ? 1 : 0, k = lesson + ':' + game, g = games.get(k) ?? { lesson, game, best: 0, stars: 0, plays: 0, t }, gain = Math.max(0, n - g.stars);
    stars += gain * 2; coins += gain * 5; games.set(k, { ...g, best: Math.max(g.best, score), stars: Math.max(g.stars, n), plays: g.plays + 1, t });
  };
  for (const e of evs) {
    last = e.t;
    if (e.k === 'quiz') { quizzes.push(e.quiz); if (e.quiz.score == null) continue; improve('q' + e.quiz.lesson, e.quiz.score); finished.add(e.quiz.lesson); }
    else if (e.k === 'sub') { subs.push(e.sub); improve(`t${e.sub.lesson}:${e.sub.task}`, e.sub.w.auto); tasks.add(e.sub.lesson + ':' + e.sub.task); cleanCode ||= e.sub.w.auto === 100; }
    else if (e.k === 'game') play(e.lesson, e.game, e.score, e.t);
    else { const g = games.size ? pick(e.r, [...games.values()]) : null; play(g?.lesson ?? 1, g?.game ?? lessons.get(1)?.games[0] ?? 'meteor', Math.min(100, (g?.best ?? 50) + between(e.r, -18, 8)), e.t); }
    const dayOf = (x: number) => new Date(x + VN).toISOString().slice(0, 10), day = dayOf(e.t);
    if (day !== streakDay) { streak = streakDay === dayOf(e.t - DAY) ? streak + 1 : 1; streakDay = day; days.add(day); }
    const gs = [...games.values()], done = [...finished].filter((n) => tasks.has(n + ':1') && tasks.has(n + ':2')).length;
    const earned: Record<string, boolean> = {
      'first-quiz': finished.size > 0, 'perfect-quiz': [...finished].some((n) => best.get('q' + n) === 100), 'first-code': tasks.size > 0, 'clean-code': cleanCode, 'game-3': gs.some((g) => g.stars === 3),
      'boss-1': gs.some((g) => g.game === 'boss' && g.stars > 0), 'games-all': new Set(gs.map((g) => g.game)).size >= GAME_IDS.length, 'streak-3': streak >= 3, 'streak-7': streak >= 7, 'half-way': done >= 5, journey: done >= 10,
    };
    for (const [b, ok] of Object.entries(earned)) if (ok && !badges.has(b)) badges.set(b, e.t);
  }
  // Mua màu tàu bằng mảnh sao đã có.
  const owned = ['coral'], can = Object.keys(SKINS).filter((k) => k !== 'coral');
  for (let i = 0; i < 2; i++) { const id = khoi ? (i ? '' : 'mint') : r() < .75 ? pick(r, can) : ''; if (id && !owned.includes(id) && SKINS[id].price <= coins) { coins -= SKINS[id].price; owned.push(id); } }
  return { st, stars, coins, streak, streakDay: streakDay || null, last: last || null, badges, days, games: [...games.values()], quizzes, subs, owned, skin: owned.at(-1)! };
}

/* ---------- Góp ý ---------- */
// who: username người gửi; mỗi tin: [người nói hoặc 'admin', số giờ sau khi gửi, nội dung]
const TICKETS: { who: string; topic: string; title: string; status: string; hoursAgo: number; msgs: [string, number, string][] }[] = [
  { who: 'thanhdat', topic: 'loi-ky-thuat', title: 'Âm thanh trò chơi bị rè', status: 'da-xong', hoursAgo: 260, msgs: [['thanhdat', 0, 'Em đeo tai nghe thì tiếng trong trò Bắn thiên thạch bị rè ạ.'], ['colinh', 5, 'Em thử vào Cài đặt giảm âm lượng xuống một nửa xem còn rè không nhé.'], ['thanhdat', 21, 'Hết rè rồi ạ, em cảm ơn cô.']] },
  { who: 'minhkhoi', topic: 'bai-hoc', title: 'Khi nào thì dùng int() ạ?', status: 'da-xong', hoursAgo: 190, msgs: [['minhkhoi', 0, 'Em cộng hai số nhập vào mà 2 với 3 lại ra 23.'], ['colinh', 3, 'input() luôn trả về chữ, nên máy ghép "2" với "3" thành "23". Em bọc int() bên ngoài: so = int(input("Số: ")).'], ['minhkhoi', 4, 'Em hiểu rồi, giờ ra 5 rồi cô ạ!'], ['colinh', 5, 'Giỏi lắm. Với số có dấu chấm như 1.5 thì em dùng float() nhé.']] },
  { who: 'thutrang', topic: 'gop-y', title: 'Cho thêm màu tàu tím ạ', status: 'da-xong', hoursAgo: 150, msgs: [['thutrang', 0, 'Em thích màu tím, cửa hàng có thêm màu tím được không ạ?'], ['admin', 20, 'Cảm ơn em. Em thử xem màu Đêm sao trong cửa hàng nhé, màu đó ngả xanh tím. Ý của em đã được ghi lại cho đợt màu mới.']] },
  { who: 'tuongvi', topic: 'cham-diem', title: 'Bài em nộp lại chưa được chấm', status: 'dang-xu-ly', hoursAgo: 52, msgs: [['tuongvi', 0, 'Em sửa bài thực hành theo lời cô rồi nộp lại, cô xem giúp em với ạ.'], ['colinh', 9, 'Cô thấy bài rồi. Tối nay cô chấm và nhắn cho em nhé.']] },
  { who: 'dinhphong', topic: 'loi-ky-thuat', title: 'Máy ở nhà tải trang lâu', status: 'dang-xu-ly', hoursAgo: 40, msgs: [['dinhphong', 0, 'Lần đầu bấm Chạy code em phải đợi gần một phút ạ.'], ['thaynam', 6, 'Lần đầu máy phải tải Python về nên hơi lâu, các lần sau sẽ nhanh. Em thử lại rồi báo thầy biết nhé.'], ['dinhphong', 24, 'Lần sau nhanh hơn nhưng vẫn mất khoảng 10 giây ạ.']] },
  { who: 'thaynam', topic: 'gop-y', title: 'Xin mở bài 4 sớm cho lớp Sao Băng', status: 'dang-xu-ly', hoursAgo: 30, msgs: [['thaynam', 0, 'Tuần sau lớp nghỉ một buổi, nhờ quản trị xem giúp lịch mở bài của lớp.'], ['admin', 4, 'Bài 4 đang mở cho tất cả các lớp rồi thầy nhé. Thầy cần đổi lịch bài nào nữa thì nhắn tiếp ở đây.']] },
  { who: 'baochau', topic: 'cham-diem', title: 'Em muốn hỏi về điểm thực hành', status: 'moi', hoursAgo: 20, msgs: [['baochau', 0, 'Bài của em chạy đúng trên máy, cô chỉ giúp em phải sửa chỗ nào để được điểm cao hơn ạ?']] },
  { who: 'minhkhoi', topic: 'gop-y', title: 'Thêm phần chơi hai người', status: 'moi', hoursAgo: 9, msgs: [['minhkhoi', 0, 'Em muốn thi Đấu trùm với bạn Bảo, có phần chơi hai người thì vui lắm ạ.']] },
  { who: 'bichngoc', topic: 'bai-hoc', title: 'Em chưa hiểu dấu phẩy trong print', status: 'moi', hoursAgo: 4, msgs: [['bichngoc', 0, 'print("Chào", ten) và print("Chào" + ten) khác nhau thế nào ạ?']] },
];

/* ---------- Ghi vào database ---------- */
/** Ghi nhiều dòng bằng một câu lệnh (database ở xa nên mỗi lượt đi về đều tốn thời gian). Giữ nguyên thứ tự dòng. */
async function bulk(q: Q, table: string, cols: Record<string, string>, rows: Row[], tail = ''): Promise<Row[]> {
  const names = Object.keys(cols).join(','), out: Row[] = [];
  for (let i = 0; i < rows.length; i += 400) out.push(...await q.query(`insert into ${table}(${names}) select ${names} from jsonb_to_recordset($1::jsonb) as x(i_ int, ${Object.entries(cols).map((c) => c.join(' ')).join(', ')}) order by i_ ${tail}`, [JSON.stringify(rows.slice(i, i + 400).map((r, i_) => ({ i_, ...r })))]));
  return out;
}

async function write(q: Q, teacherPass: string, studentPass: string, now: number) {
  const iso = (t: number | null) => t == null ? null : new Date(t).toISOString(), ago = (h: number) => now - h * 36e5;
  const userCols = { username: 'text', name: 'text', role: 'text', pass: 'text', class_id: 'int', active: 'boolean', stars: 'int', coins: 'int', streak: 'int', streak_day: 'date', skin: 'text', owned_skins: 'jsonb', last_active: 'timestamptz', created_at: 'timestamptz' };
  // Database có thể đã có sẵn giảng viên hoặc lớp trùng tên: dùng lại, không ghi đè.
  const keep = 'on conflict (username) do update set username=excluded.username returning id, username';
  const blank = { class_id: null, active: true, stars: 0, coins: 0, streak: 0, streak_day: null, skin: 'coral', owned_skins: ['coral'] };
  const ids = new Map<string, number>();
  for (const u of await bulk(q, 'users', userCols, TEACHERS.map(({ username, name }, i) => ({ ...blank, username, name, role: 'teacher', pass: teacherPass, last_active: iso(ago(2 + i * 19)), created_at: iso(ago(24 * 75)) })), keep)) ids.set(u.username, u.id);
  const classIds = new Map((await bulk(q, 'classes', { name: 'text', teacher_id: 'int' }, CLASSES.map((c) => ({ name: c.name, teacher_id: ids.get(TEACHERS[c.teacher].username) })), 'on conflict (name) do update set name=excluded.name returning id, name')).map((c) => [c.name, c.id]));
  const sims = roster().map((st) => simulate(st, now));
  for (const u of await bulk(q, 'users', userCols, sims.map((x) => ({ username: x.st.username, name: x.st.name, role: 'student', pass: studentPass, class_id: classIds.get(CLASSES[x.st.cls].name), active: x.st.active, stars: x.stars, coins: x.coins, streak: x.streak, streak_day: x.streakDay, skin: x.skin, owned_skins: x.owned, last_active: iso(x.last), created_at: iso(ago(24 * 60)) })), keep)) ids.set(u.username, u.id);
  const [boss] = await q.query("select id from users where role='admin' order by id limit 1"); ids.set('admin', boss?.id ?? ids.get('colinh')!);
  const id = (u: string) => ids.get(u)!;

  // Id tăng theo thời gian, vì server coi bài có id lớn nhất là bài mới nhất.
  await bulk(q, 'quiz_attempts', { user_id: 'int', lesson_id: 'int', answers: 'jsonb', score: 'int', created_at: 'timestamptz', finished_at: 'timestamptz' }, sims.flatMap((x) => x.quizzes).sort((a, b) => (a.t ?? a.t0) - (b.t ?? b.t0)).map((x) => ({ user_id: id(x.user), lesson_id: x.lesson, answers: x.answers, score: x.score, created_at: iso(x.t0), finished_at: iso(x.t) })));
  await bulk(q, 'submissions', { user_id: 'int', lesson_id: 'int', task: 'int', code: 'text', passed: 'int', total: 'int', auto_score: 'int', teacher_score: 'int', comment: 'text', graded_by: 'int', graded_at: 'timestamptz', created_at: 'timestamptz' },
    sims.flatMap((x) => x.subs).sort((a, b) => a.t - b.t).map((x) => ({ user_id: id(x.user), lesson_id: x.lesson, task: x.task, code: x.w.code, passed: x.w.passed, total: x.w.total, auto_score: x.w.auto, teacher_score: x.score, comment: x.comment, graded_by: x.by && id(x.by), graded_at: iso(x.gradedAt), created_at: iso(x.t) })));
  await bulk(q, 'game_scores', { user_id: 'int', lesson_id: 'int', game_id: 'text', best: 'int', stars: 'int', plays: 'int', updated_at: 'timestamptz' }, sims.flatMap((x) => x.games.map((g) => ({ user_id: id(x.st.username), lesson_id: g.lesson, game_id: g.game, best: g.best, stars: g.stars, plays: g.plays, updated_at: iso(g.t) }))));
  await bulk(q, 'badges', { user_id: 'int', badge: 'text', at: 'timestamptz' }, sims.flatMap((x) => [...x.badges].map(([badge, t]) => ({ user_id: id(x.st.username), badge, at: iso(t) }))));
  await bulk(q, 'activity', { user_id: 'int', day: 'date' }, sims.flatMap((x) => [...x.days].map((day) => ({ user_id: id(x.st.username), day }))));

  // 1–7 mở, 8 hẹn 2 ngày nữa, 9–10 khoá; lớp Sao Thổ học nhanh nên được mở bài 8 trước, một bạn lớp Sao Mai cũng vậy.
  await bulk(q, 'access_rules', { scope: 'text', scope_id: 'int', lesson_id: 'int', open: 'boolean', opens_at: 'timestamptz' }, [
    ...Array.from({ length: 10 }, (_, i) => ({ scope: 'all', scope_id: 0, lesson_id: i + 1, open: i < 8, opens_at: i === 7 ? iso(now + 2 * DAY) : null })),
    { scope: 'class', scope_id: classIds.get('Python Sao Thổ'), lesson_id: 8, open: true, opens_at: null }, { scope: 'student', scope_id: id(EARLY), lesson_id: 8, open: true, opens_at: null },
  ], 'on conflict do nothing');

  const fids = (await q.query("select nextval(pg_get_serial_sequence('feedback','id')) id from generate_series(1,$1::int)", [TICKETS.length])).map((r) => Number(r.id));
  await bulk(q, 'feedback', { id: 'int', user_id: 'int', topic: 'text', title: 'text', status: 'text', created_at: 'timestamptz' }, TICKETS.map((f, i) => ({ id: fids[i], user_id: id(f.who), topic: f.topic, title: f.title, status: f.status, created_at: iso(ago(f.hoursAgo)) })));
  await bulk(q, 'feedback_messages', { feedback_id: 'int', user_id: 'int', body: 'text', at: 'timestamptz' }, TICKETS.flatMap((f, i) => f.msgs.map(([who, h, body]) => ({ feedback_id: fids[i], user_id: id(who), body, at: iso(ago(f.hoursAgo - h)) }))));
}
