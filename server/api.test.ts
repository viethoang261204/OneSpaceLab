import { after, before, describe, test } from 'node:test';
import assert from 'node:assert/strict';
import net from 'node:net';
import type { AddressInfo } from 'node:net';
import type { Server } from 'node:http';
import { openDb, SCHEMA } from './db.ts';
import type { Db } from './db.ts';
import { lessons } from './content.ts';
import { hashPassword } from './auth.ts';
import { createApp } from './app.ts';
import { seedDemo } from './seed.ts';
import type { AnswerValue, GameData, LessonContent, Question } from '../shared/types.ts';

/* ---------- Nội dung bài giả: không phụ thuộc content/ ---------- */
const SECRET = 'BI_MAT_DAP_AN', B = { part: 1 as const, prompt: 'Đề', explain: 'GIAI_THICH_' + SECRET };
const QUESTIONS: Question[] = [
  { ...B, id: 'q1', kind: 'choice', options: ['a', 'b', 'c', 'd'], answer: 2 },
  { ...B, id: 'q2', kind: 'bool', answer: false },
  { ...B, id: 'q3', kind: 'output', code: 'print(1)', answer: SECRET + '\n2' },
  { ...B, id: 'q4', kind: 'blank', code: '___("a" ___ "b")', answers: [['print'], ['+', SECRET]] },
  { ...B, id: 'q5', kind: 'order', lines: ['a = 1', 'if a:', '    print(a)', 'print("x")'] },
  { ...B, id: 'q6', kind: 'match', pairs: [['l1', 'r1'], ['l2', 'r2'], ['l3', 'r3']] },
];
const RIGHT: Record<string, AnswerValue> = { q1: 2, q2: false, q3: SECRET + '\n2', q4: ['print', '+'], q5: ['a = 1', 'if a:', '    print(a)', 'print("x")'], q6: ['r1', 'r2', 'r3'] };
const lesson = (id: number): LessonContent => ({
  id, title: 'Bài ' + id, tagline: '', objectives: [], cards: [], questions: QUESTIONS, games: ['meteor', 'memory', 'typing', 'boss'], gameData: { shots: [], gates: [], pairs: [], puzzles: [], bugs: [], snippets: [] } satisfies GameData,
  practice: [
    { id: 1, kind: 'python', title: 'P', story: '', steps: [], hints: [], starter: 'ten = input()', tests: ['a', 'b', 'c', 'd'].map((name) => ({ name, inputs: ['1'], expect: ['1'] })), sample: { inputs: [], output: '' }, solution: 'ten = input()\nprint(ten) # ' + SECRET },
    { id: 2, kind: 'prompt', title: 'V', story: '', steps: [], hints: [], starter: 'x', checks: [{ name: 'a', pattern: 'robot', must: true, hint: '' }, { name: 'b', pattern: 'mật khẩu', must: false, hint: '' }], solution: 'robot ' + SECRET },
  ],
});
for (let i = 1; i <= 10; i++) lessons.set(i, lesson(i));

let suites = 0;

/* ---------- Nói chuyện với PGlite qua đúng giao thức mạng của Postgres ----------
   Nhờ vậy nhánh DATABASE_URL (gói pg, như khi dùng Neon) cũng được thử thật. PGlite chỉ có một phiên nên các kết nối
   phải xếp hàng theo transaction. Muốn thử trên Postgres thật: TEST_DATABASE_URL trỏ tới một database TRỐNG. */
async function wirePostgres() {
  const { PGlite } = await import('@electric-sql/pglite'); const lite = new PGlite(); await lite.waitReady;
  const msg = (t: string, body: Buffer) => { const h = Buffer.alloc(5); h.write(t); h.writeInt32BE(body.length + 4, 1); return Buffer.concat([h, body]); };
  const param = (k: string, v: string) => msg('S', Buffer.from(`${k}\0${v}\0`));
  let owner: net.Socket | null = null; const queue: (() => void)[] = [], socks = new Set<net.Socket>();
  const take = async (s: net.Socket) => { while (owner && owner !== s) await new Promise<void>((ok) => { queue.push(ok); }); owner = s; };
  const free = () => { owner = null; queue.splice(0).forEach((f) => f()); };
  const server = net.createServer((s) => {
    socks.add(s); let buf = Buffer.alloc(0), hello = false, work: Promise<unknown> = Promise.resolve();
    s.on('error', () => {}); s.on('close', () => { socks.delete(s); if (owner === s) free(); });
    s.on('data', (d) => { work = work.then(async () => {
      buf = Buffer.concat([buf, d as Buffer]);
      if (!hello) {
        if (buf.length < 4 || buf.length < buf.readInt32BE(0)) return; buf = buf.subarray(buf.readInt32BE(0)); hello = true;
        s.write(Buffer.concat([msg('R', Buffer.alloc(4)), param('server_version', '17.0'), param('client_encoding', 'UTF8'), param('DateStyle', 'ISO, MDY'), param('integer_datetimes', 'on'), msg('Z', Buffer.from('I'))]));
      }
      while (buf.length >= 5 && buf.length >= 1 + buf.readInt32BE(1)) {
        const n = 1 + buf.readInt32BE(1), one = Uint8Array.from(buf.subarray(0, n)), type = String.fromCharCode(one[0]); buf = buf.subarray(n);
        if (type === 'X') { s.end(); return; }
        await take(s); const out = Buffer.from(await lite.execProtocolRaw(one)); s.write(out);
        if (type === 'Q' || type === 'S') { // hết một lượt: chỉ nhả phiên khi không còn trong transaction
          let i = 0, idle = false; while (i + 5 <= out.length) { if (out[i] === 90) idle = out[i + 5] === 73; i += 1 + out.readInt32BE(i + 1); } if (idle) free();
        }
      }
    }).catch(() => s.destroy()); });
  });
  await new Promise<void>((ok) => server.listen(0, '127.0.0.1', ok));
  return { url: `postgres://postgres@127.0.0.1:${(server.address() as AddressInfo).port}/postgres`, stop: async () => { socks.forEach((s) => s.destroy()); await new Promise((ok) => server.close(ok)); await lite.close(); } };
}

interface Res { status: number; body: any; text: string; cookie?: string }
type Call = (method: string, path: string, body?: unknown, headers?: Record<string, string>) => Promise<Res>;

function suite(open: () => Promise<{ db: Db; stop?: () => Promise<void> }>) {
  let db: Db, stop: (() => Promise<void>) | undefined, server: Server, base = '', pass = '', n = 0; const mark = 'hs' + ++suites + '_';
  const id: Record<string, number> = {}, as: Record<string, Call> = {};
  const caller = (cookie?: string): Call => async (method, path, body, headers = {}) => {
    const r = await fetch(base + path, { method, headers: { ...(body === undefined ? {} : { 'content-type': 'application/json' }), ...(cookie ? { cookie } : {}), ...headers }, body: body === undefined ? undefined : typeof body === 'string' ? body : JSON.stringify(body) });
    const text = await r.text(); let json: any = null; try { json = JSON.parse(text); } catch { /* không phải JSON */ }
    return { status: r.status, body: json, text, cookie: r.headers.get('set-cookie')?.split(';')[0] };
  };
  const anon: Call = (...a) => caller()(...a);
  const login = async (username: string, password = 'matkhau1') => { const r = await anon('POST', '/login', { username, password }); assert.equal(r.status, 200, r.text); return caller(r.cookie); };
  /** Tạo học sinh mới tinh để các bài test không ảnh hưởng nhau. */
  const student = async (cls: number | null = id.lopA) => { const username = mark + ++n; const [u] = await db.query("insert into users(username,name,role,pass,class_id) values($1,$2,'student',$3,$4) returning id", [username, 'Học sinh ' + n, pass, cls]); return { id: u.id as number, username, call: await login(username) }; };
  const access = async (body: object) => { const r = await as.admin('PUT', '/admin/access', body); assert.equal(r.status, 200, r.text); return r; };
  const ok = async (p: Promise<Res>) => { const r = await p; assert.equal(r.status, 200, r.text); return r.body; };
  const is = async (status: number, p: Promise<Res>, note = '') => { const r = await p; assert.equal(r.status, status, `${note} ${r.text}`); assert.equal(typeof r.body?.error, 'string'); return r; };
  const quiz = async (call: Call, l: number, wrong: string[] = []) => { await ok(call('POST', `/lessons/${l}/quiz/start`, { restart: true })); for (const q of QUESTIONS) await ok(call('POST', `/lessons/${l}/quiz/answer`, { questionId: q.id, value: wrong.includes(q.id) ? 'sai' : RIGHT[q.id] })); return ok(call('POST', `/lessons/${l}/quiz/finish`, {})); };
  const wallet = async (call: Call) => { const m = await ok(call('GET', '/me')); return [m.stars, m.coins]; };

  before(async () => {
    ({ db, stop } = await open()); await db.exec(SCHEMA); pass = await hashPassword('matkhau1');
    for (const [u, role] of [['admin', 'admin'], ['gva', 'teacher'], ['gvb', 'teacher']]) id[u] = (await db.query('insert into users(username,name,role,pass) values($1,$1,$2,$3) returning id', [u, role, pass]))[0].id;
    for (const [c, t] of [['lopA', 'gva'], ['lopB', 'gvb']]) id[c] = (await db.query('insert into classes(name,teacher_id) values($1,$2) returning id', [c, id[t]]))[0].id;
    server = createApp(db).listen(0); await new Promise((r) => server.once('listening', r)); base = `http://127.0.0.1:${(server.address() as AddressInfo).port}/api`;
    for (const u of ['admin', 'gva', 'gvb']) as[u] = await login(u);
    await access({ scope: 'all', lessonIds: [1, 2, 3, 4, 5], open: true });
  });
  after(async () => { server.closeAllConnections(); await new Promise((r) => server.close(r)); await db.close(); await stop?.(); });

  describe('đăng nhập', () => {
    test('đúng, sai, viết hoa, tài khoản khoá, không lộ mật khẩu', async () => {
      const s = await student(); const r = await anon('POST', '/login', { username: ` ${s.username.toUpperCase()} `, password: 'matkhau1' });
      assert.equal(r.status, 200); assert.ok(!r.text.includes(pass) && !('pass' in r.body)); assert.equal(r.body.id, s.id);
      await is(401, anon('POST', '/login', { username: s.username, password: 'sai' })); await is(401, anon('POST', '/login', { username: 'khongco', password: 'sai' }));
      await ok(as.admin('PATCH', `/admin/users/${s.id}`, { active: false }));
      await is(403, anon('POST', '/login', { username: s.username, password: 'matkhau1' })); assert.equal((await s.call('GET', '/me')).body, null); await is(401, s.call('GET', '/lessons'));
    });
    test('sai 10 lần thì bị tạm khoá, kể cả khi sau đó nhập đúng', async () => {
      const s = await student(); for (let i = 0; i < 10; i++) await is(401, anon('POST', '/login', { username: s.username, password: 'sai' + i }));
      await is(429, anon('POST', '/login', { username: s.username, password: 'matkhau1' })); await login('gva'); // người khác không bị ảnh hưởng
    });
    test('đăng xuất huỷ phiên trên máy chủ', async () => { const s = await student(); await ok(s.call('POST', '/logout', {})); await is(401, s.call('GET', '/lessons')); });
    test('phiên hết hạn hoặc bịa thì không vào được', async () => {
      const s = await student(); await db.query("update sessions set expires_at=now()-interval '1 minute' where user_id=$1", [s.id]); await is(401, s.call('GET', '/lessons')); await is(401, caller('os_session=abc')('GET', '/lessons'));
    });
    test('đổi mật khẩu: cần mật khẩu cũ, đăng xuất máy khác, giữ máy này', async () => {
      const s = await student(), other = await login(s.username);
      await is(400, s.call('POST', '/me/password', { current: 'sai', next: 'matkhau2' })); await is(400, s.call('POST', '/me/password', { current: 'matkhau1', next: '123' }));
      await db.query('update users set must_change=true where id=$1', [s.id]); assert.equal((await ok(s.call('POST', '/me/password', { current: 'matkhau1', next: 'matkhau2' }))).mustChangePassword, false);
      await ok(s.call('GET', '/lessons')); await is(401, other('GET', '/lessons')); await is(401, anon('POST', '/login', { username: s.username, password: 'matkhau1' })); await login(s.username, 'matkhau2');
    });
  });

  describe('phân quyền', () => {
    const TEACHER: [string, string, object?][] = [['GET', '/teacher/classes'], ['GET', '/teacher/classes/1/gradebook'], ['GET', '/teacher/pending'], ['GET', '/teacher/students/1/lessons/1'], ['POST', '/teacher/submissions/1/grade', { score: 100 }], ['POST', '/feedback/1/status', { status: 'da-xong' }]];
    const ADMIN: [string, string, object?][] = [['GET', '/admin/overview'], ['GET', '/admin/users'], ['POST', '/admin/users', {}], ['PATCH', '/admin/users/1', {}], ['GET', '/admin/classes'], ['POST', '/admin/classes', {}], ['PATCH', '/admin/classes/1', {}], ['GET', '/admin/access'], ['PUT', '/admin/access', {}], ['PUT', '/admin/games/boss', { enabled: true }]];
    test('chưa đăng nhập: 401 ở mọi nơi', async () => {
      for (const [m, p, b] of [...TEACHER, ...ADMIN, ['GET', '/lessons'], ['GET', '/lessons/1'], ['POST', '/lessons/1/quiz/start', {}], ['POST', '/shop/do-hoodie', {}], ['GET', '/leaderboard'], ['GET', '/feedback'], ['GET', '/certificates'], ['GET', '/shop'], ['POST', '/look', {}], ['POST', '/me/password', {}]] as [string, string, object?][]) await is(401, anon(m, p, b), m + p);
    });
    test('học sinh không vào khu giảng viên, admin; giảng viên không vào khu admin', async () => {
      const s = await student(); for (const [m, p, b] of [...TEACHER, ...ADMIN]) await is(403, s.call(m, p, b), m + p); for (const [m, p, b] of ADMIN) await is(403, as.gva(m, p, b), m + p);
      await is(403, as.gva('POST', '/shop/do-hoodie', {}));
    });
    test('giảng viên chỉ thấy và chấm lớp mình', async () => {
      const s = await student(id.lopB); const sub = (await ok(s.call('POST', '/lessons/1/practice/1', { code: 'print(1)', passed: 2 }))).submission;
      assert.deepEqual((await ok(as.gva('GET', '/teacher/classes'))).map((c: any) => c.id), [id.lopA]);
      await is(404, as.gva('GET', `/teacher/classes/${id.lopB}/gradebook`)); await is(404, as.gva('GET', `/teacher/students/${s.id}/lessons/1`)); await is(404, as.gva('POST', `/teacher/submissions/${sub.id}/grade`, { score: 0 }));
      assert.ok(!(await ok(as.gva('GET', '/teacher/pending'))).some((p: any) => p.studentId === s.id)); assert.ok((await ok(as.gvb('GET', '/teacher/pending'))).some((p: any) => p.submissionId === sub.id));
      const free = await student(null); const sub2 = (await ok(free.call('POST', '/lessons/1/practice/1', { code: 'x', passed: 0 }))).submission; await is(404, as.gva('POST', `/teacher/submissions/${sub2.id}/grade`, { score: 0 }), 'học sinh không lớp');
      const g = await ok(as.gvb('POST', `/teacher/submissions/${sub.id}/grade`, { score: 40, comment: 'Em thử lại nhé' })); assert.equal(g.teacherScore, 40); assert.equal(g.commentBy, 'gvb');
      const d = await ok(s.call('GET', '/lessons/1')); assert.equal(d.th1, 40); assert.equal(d.comments[0].text, 'Em thử lại nhé'); // điểm thầy cô thay điểm máy
      const row = (await ok(as.gvb('GET', `/teacher/classes/${id.lopB}/gradebook`))).rows.find((r: any) => r.id === s.id); assert.deepEqual(row.lessons[1], { score: 40, quiz: null, th1: 40, th2: null, pending: 0 });
      await ok(as.gvb('GET', `/teacher/students/${s.id}/lessons/1`)); await ok(as.admin('GET', `/teacher/students/${s.id}/lessons/1`)); await is(404, as.admin('GET', `/teacher/students/${id.gva}/lessons/1`));
    });
    test('góp ý: chỉ người gửi, giảng viên của lớp và admin', async () => {
      const s = await student(id.lopB), x = await student(id.lopB); const f = await ok(s.call('POST', '/feedback', { topic: 'gop-y', title: 'Tiêu đề', text: 'Nội dung' })); assert.equal(f.status, 'moi');
      for (const c of [x.call, as.gva]) { assert.ok(!(await ok(c('GET', '/feedback'))).some((t: any) => t.id === f.id)); await is(404, c('POST', `/feedback/${f.id}/reply`, { text: 'a' })); }
      await is(404, as.gva('POST', `/feedback/${f.id}/status`, { status: 'da-xong' })); await is(403, s.call('POST', `/feedback/${f.id}/status`, { status: 'da-xong' }));
      const r = await ok(as.gvb('POST', `/feedback/${f.id}/reply`, { text: 'Cô nhận rồi' })); assert.equal(r.status, 'dang-xu-ly'); assert.deepEqual(r.messages.map((m: any) => m.role), ['student', 'teacher']);
      assert.equal((await ok(as.admin('POST', `/feedback/${f.id}/status`, { status: 'da-xong' }))).status, 'da-xong');
    });
  });

  describe('khóa học', () => {
    const list = async (c: Call) => (await ok(c('GET', '/courses'))).map((x: any) => x.open);
    const put = (c: Call, cls: number, body: object) => c('PUT', `/teacher/classes/${cls}/courses`, body);
    test('mặc định chỉ mở Khóa 1; học sinh > lớp > mặc định', async () => {
      const s = await student(), mate = await student(), other = await student(id.lopB); assert.deepEqual(await list(s.call), [true, false]); assert.deepEqual(await list(as.gva), [true, true]);
      await ok(put(as.gva, id.lopA, { courseId: 2, open: true })); assert.deepEqual(await list(s.call), [true, true]); assert.deepEqual(await list(other.call), [true, false]);
      await ok(put(as.gva, id.lopA, { courseId: 2, open: false, studentId: s.id })); assert.deepEqual([await list(s.call), await list(mate.call)], [[true, false], [true, true]]);
      await ok(put(as.gva, id.lopA, { courseId: 2, open: null, studentId: s.id })); assert.deepEqual(await list(s.call), [true, true]);
      await ok(put(as.admin, id.lopA, { courseId: 2, open: null })); assert.deepEqual(await list(s.call), [true, false]);
    });
    test('khoá Khóa 1 thì không vào được bài nào bên trong', async () => {
      const s = await student(); await ok(put(as.gva, id.lopA, { courseId: 1, open: false, studentId: s.id }));
      assert.ok((await ok(s.call('GET', '/lessons'))).every((l: any) => !l.open)); await is(403, s.call('GET', '/lessons/1')); await is(403, s.call('POST', '/lessons/1/quiz/start', {}));
      await ok(put(as.gva, id.lopA, { courseId: 1, open: null, studentId: s.id })); await ok(s.call('GET', '/lessons/1'));
    });
    test('giảng viên chỉ đổi được lớp mình, học sinh không đổi được', async () => {
      const s = await student(), b = await student(id.lopB), body = { courseId: 2, open: true };
      await is(404, put(as.gva, id.lopB, body)); await is(404, put(as.gva, id.lopA, { ...body, studentId: b.id })); await is(403, put(s.call, id.lopA, body)); await is(403, s.call('GET', `/teacher/classes/${id.lopA}/courses`));
      await is(404, put(as.gva, id.lopA, { courseId: 99, open: true })); await is(400, put(as.gva, id.lopA, { courseId: 2 })); await is(400, put(as.gva, id.lopA, { courseId: 2, open: 'x' }));
    });
  });

  test('tiến độ: mỗi phần chỉ tính một lần, đúng quyền xem', async () => {
    const s = await student(id.lopA), at = (l: number, score: number, days: number) => db.query("insert into quiz_attempts(user_id,lesson_id,score,finished_at) values($1,$2,$3,now()-make_interval(days=>$4))", [s.id, l, score, days]);
    const get = async () => { const p = await ok(as.gva('GET', `/teacher/students/${s.id}/progress`)); return { ...p, c: p.courses[0] }; }; let p = await get(); assert.deepEqual([p.c.done, p.c.percent, p.c.score, p.gain], [0, 0, null, null]);
    await at(1, 40, 20); await at(1, 90, 2); await at(2, 70, 1); p = await get(); assert.deepEqual([p.c.done, p.c.week, p.gain, p.c.score], [2, 1, 50, 80]); assert.equal(p.c.percent, Math.round(200 / p.c.total)); assert.equal(p.c.weeks.length, 8); assert.equal(p.c.weeks[7], p.c.percent); assert.equal(p.c.weeks[0], 0); assert.equal(p.c.weeks[6], Math.round(100 / p.c.total));
    assert.deepEqual([p.lessons[0].quizFirst, p.lessons[0].quiz], [40, 90]); assert.equal((await ok(as.gva('GET', `/teacher/classes/${id.lopA}/progress`))).find((x: any) => x.id === s.id).courses[0].done, 2);
    await is(404, as.gvb('GET', `/teacher/students/${s.id}/progress`)); await is(404, as.gvb('GET', `/teacher/classes/${id.lopA}/progress`)); await is(403, as.gva('GET', '/progress')); await is(401, anon('GET', '/progress'));
  });
  describe('mở bài', () => {
    const opened = async (c: Call, l: number) => (await ok(c('GET', '/lessons'))).find((x: any) => x.id === l);
    test('học sinh > lớp > tất cả > mặc định khoá', async () => {
      const s = await student(), mate = await student(), other = await student(id.lopB), L = [6];
      assert.equal((await opened(s.call, 6)).open, false);
      await access({ scope: 'all', lessonIds: L, open: true }); assert.equal((await opened(s.call, 6)).open, true);
      await access({ scope: 'class', scopeId: id.lopA, lessonIds: L, open: false }); assert.equal((await opened(s.call, 6)).open, false); assert.equal((await opened(other.call, 6)).open, true);
      await access({ scope: 'student', scopeId: s.id, lessonIds: L, open: true }); assert.equal((await opened(s.call, 6)).open, true); assert.equal((await opened(mate.call, 6)).open, false);
      await access({ scope: 'student', scopeId: s.id, lessonIds: L, open: null }); assert.equal((await opened(s.call, 6)).open, false, 'open:null trả về luật của lớp');
      const r = await access({ scope: 'all', lessonIds: L, open: true, clearOverrides: true }); assert.equal((await opened(s.call, 6)).open, true); assert.equal(r.body.rules.filter((x: any) => x.lessonId === 6).length, 1);
      await access({ scope: 'all', lessonIds: L, open: null }); assert.equal((await opened(s.call, 6)).open, false);
    });
    test('hẹn giờ: tương lai thì khoá và báo giờ, quá khứ thì mở; luật riêng chưa tới giờ vẫn thắng luật chung', async () => {
      const s = await student(), at = new Date(Date.now() + 36e5).toISOString();
      await access({ scope: 'all', lessonIds: [7], open: true, opensAt: at }); let l = await opened(s.call, 7); assert.equal(l.open, false); assert.equal(l.opensAt, at); await is(403, s.call('GET', '/lessons/7'));
      await access({ scope: 'all', lessonIds: [7], open: true, opensAt: new Date(Date.now() - 1000).toISOString() }); l = await opened(s.call, 7); assert.deepEqual([l.open, l.opensAt], [true, null]);
      await access({ scope: 'class', scopeId: id.lopA, lessonIds: [7], open: true, opensAt: at }); assert.equal((await opened(s.call, 7)).open, false);
      await access({ scope: 'all', lessonIds: [7], open: null, clearOverrides: true });
    });
    test('bài khoá: mọi đường dẫn của bài đều 403, làm dở rồi mới khoá cũng vậy', async () => {
      const s = await student(); await access({ scope: 'student', scopeId: s.id, lessonIds: [8], open: true }); await ok(s.call('POST', '/lessons/8/quiz/start', {})); await access({ scope: 'student', scopeId: s.id, lessonIds: [8], open: false });
      for (const l of [8, 9]) for (const [m, p, b] of [['GET', ''], ['POST', '/quiz/start', {}], ['POST', '/quiz/answer', { questionId: 'q1', value: 2 }], ['POST', '/quiz/finish', {}], ['POST', '/practice/1', { code: 'a', passed: 1 }], ['POST', '/practice/2', { code: 'a' }], ['POST', '/games/boss', { score: 100 }]] as [string, string, object?][]) await is(403, s.call(m, `/lessons/${l}${p}`, b), l + p);
      assert.deepEqual(await wallet(s.call), [0, 0]); await ok(as.gva('GET', '/lessons/8')); // giảng viên xem trước được
    });
    test('luật sai bị từ chối', async () => {
      for (const b of [{}, { scope: 'x', lessonIds: [1], open: true }, { scope: 'all', lessonIds: [], open: true }, { scope: 'all', lessonIds: 'abc', open: true }, { scope: 'all', lessonIds: [1], open: 'true' }, { scope: 'all', lessonIds: [1] }, { scope: 'class', scopeId: 99999, lessonIds: [1], open: true }, { scope: 'class', lessonIds: [1], open: true }, { scope: 'student', scopeId: id.gva, lessonIds: [1], open: true },
        { scope: 'all', lessonIds: [1], open: true, opensAt: 'mai' }, { scope: 'all', lessonIds: [1], open: true, opensAt: 5 }, { scope: 'all', lessonIds: [1], open: true, opensAt: { valueOf: 1, toString: 1 } }, { scope: 'all', lessonIds: [1], open: true, opensAt: '+200000-01-01T00:00:00.000Z' }]) await is(400, as.admin('PUT', '/admin/access', b), JSON.stringify(b));
      await is(404, as.admin('PUT', '/admin/access', { scope: 'all', lessonIds: [77], open: true }));
    });
  });

  describe('ôn tập', () => {
    test('không lộ đáp án, giải thích hay bài giải cho học sinh', async () => {
      const s = await student(); const start = await s.call('POST', '/lessons/1/quiz/start', {}), detail = await s.call('GET', '/lessons/1'); assert.equal(start.status, 200);
      for (const r of [start, detail, await s.call('GET', '/lessons')]) assert.ok(!r.text.includes(SECRET), r.text.slice(0, 300));
      const qs = start.body.questions; for (const q of qs) for (const k of ['answer', 'answers', 'explain', 'pairs']) assert.ok(!(k in q), q.id + '.' + k); assert.ok(detail.body.practice.every((p: any) => !('solution' in p)));
      assert.notDeepEqual(qs[4].lines, RIGHT.q5); assert.deepEqual([...qs[4].lines].sort(), [...RIGHT.q5 as string[]].sort()); assert.notDeepEqual(qs[5].right, RIGHT.q6); assert.equal(qs[3].blanks, 2);
      assert.deepEqual((await ok(s.call('POST', '/lessons/1/quiz/start', {}))).questions, qs, 'tải lại không đổi thứ tự');
      const one = await s.call('POST', '/lessons/1/quiz/answer', { questionId: 'q1', value: 0 }); assert.equal(one.body.solution, 2); // chỉ lộ đáp án của câu vừa làm
      const st = await ok(s.call('POST', '/lessons/1/quiz/start', {})); assert.deepEqual(Object.keys(st.answered), ['q1']);
    });
    test('chấm đúng từng dạng câu hỏi', async () => {
      const s = await student(); const cases: [string, AnswerValue, boolean][] = [
        ['q1', 2, true], ['q1', 1, false], ['q1', '2', false], ['q2', false, true], ['q2', true, false], ['q3', SECRET + '  \r\n2\n', true], ['q3', SECRET + ' 2', false], ['q3', SECRET.toLowerCase() + '\n2', false],
        ['q4', [' print ', '+'], true], ['q4', ['Print', '+'], false], ['q4', ['print'], false], ['q5', RIGHT.q5, true], ['q5', ['if a:', 'a = 1', '    print(a)', 'print("x")'], false], ['q5', ['a = 1', 'if a:', 'print(a)', 'print("x")'], false], ['q6', ['r1', 'r2', 'r3'], true], ['q6', ['r2', 'r1', 'r3'], false],
      ];
      for (const [questionId, value, want] of cases) { await db.query('delete from quiz_attempts where user_id=$1', [s.id]); await ok(s.call('POST', '/lessons/1/quiz/start', {})); assert.equal((await ok(s.call('POST', '/lessons/1/quiz/answer', { questionId, value }))).correct, want, `${questionId} ${JSON.stringify(value)}`); }
    });
    test('chỉ tính câu trả lời đầu tiên, kể cả gửi song song', async () => {
      const s = await student(); await is(400, s.call('POST', '/lessons/1/quiz/answer', { questionId: 'q1', value: 2 }), 'chưa bắt đầu'); await ok(s.call('POST', '/lessons/1/quiz/start', {}));
      assert.equal((await ok(s.call('POST', '/lessons/1/quiz/answer', { questionId: 'q1', value: 0 }))).correct, false);
      const again = await ok(s.call('POST', '/lessons/1/quiz/answer', { questionId: 'q1', value: 2 })); assert.deepEqual([again.correct, again.alreadyAnswered], [false, true]);
      const many = await Promise.all([true, false, true, false, true].map((value) => ok(s.call('POST', '/lessons/1/quiz/answer', { questionId: 'q2', value })))); assert.equal(many.filter((r) => !r.alreadyAnswered).length, 1); assert.equal(new Set(many.map((r) => r.correct)).size, 1);
      await is(400, s.call('POST', '/lessons/1/quiz/finish', {}), 'còn câu trống');
    });
    test('bản đồ biết bài nào đang ôn tập dở', async () => {
      const s = await student(); const going = async () => (await ok(s.call('GET', '/lessons'))).find((l: { id: number }) => l.id === 1).quizGoing;
      await ok(s.call('POST', '/lessons/1/quiz/start', {})); assert.equal(await going(), false);
      for (const q of QUESTIONS) { await ok(s.call('POST', '/lessons/1/quiz/answer', { questionId: q.id, value: RIGHT[q.id] })); assert.equal(await going(), true); }
      await ok(s.call('POST', '/lessons/1/quiz/finish', {})); assert.equal(await going(), false);
    });
    test('bấm bắt đầu nhiều lần cùng lúc vẫn chỉ một lượt làm', async () => { const s = await student(); const rs = await Promise.all(Array.from({ length: 5 }, () => ok(s.call('POST', '/lessons/1/quiz/start', {})))); assert.equal(new Set(rs.map((r) => r.attemptId)).size, 1); });
    test('chỉ thưởng khi tiến bộ; nộp song song không nhân đôi', async () => {
      const s = await student(); const a = await quiz(s.call, 1, ['q1', 'q2', 'q3']); assert.equal(a.score, 50); assert.deepEqual([a.reward.stars, a.reward.coins], [5, 10]); assert.deepEqual(a.reward.newCerts, []);
      assert.deepEqual((await ok(s.call('POST', '/lessons/1/quiz/finish', {}))).reward, { stars: 0, coins: 0, newCerts: [] });
      const worse = await quiz(s.call, 1, ['q1', 'q2', 'q3', 'q4']); assert.equal(worse.reward.stars, 0); assert.equal((await ok(s.call('GET', '/lessons/1'))).quizScore, 50, 'giữ điểm cao nhất');
      await ok(s.call('POST', '/lessons/1/quiz/start', { restart: true })); for (const q of QUESTIONS) await ok(s.call('POST', '/lessons/1/quiz/answer', { questionId: q.id, value: RIGHT[q.id] }));
      const rs = await Promise.all(Array.from({ length: 5 }, () => ok(s.call('POST', '/lessons/1/quiz/finish', {})))); assert.equal(rs.reduce((p, r) => p + r.reward.stars, 0), 5); assert.deepEqual(await wallet(s.call), [10, 20]);
    });
  });

  describe('thực hành và trò chơi', () => {
    test('thực hành: thưởng phần tiến bộ, song song không nhân đôi, prompt do server chấm', async () => {
      const s = await student(); const a = await ok(s.call('POST', '/lessons/1/practice/1', { code: 'x', passed: 2 })); assert.deepEqual([a.submission.autoScore, a.reward.stars, a.reward.coins], [50, 5, 10]);
      const rs = await Promise.all(Array.from({ length: 5 }, () => ok(s.call('POST', '/lessons/1/practice/1', { code: 'x', passed: 999 })))); assert.ok(rs.every((r) => r.submission.passed === 4)); assert.equal(rs.reduce((p, r) => p + r.reward.stars, 0), 5); assert.deepEqual(await wallet(s.call), [10, 20]);
      assert.equal((await ok(s.call('POST', '/lessons/1/practice/2', { code: 'mật khẩu', passed: 2 }))).submission.autoScore, 0); assert.equal((await ok(s.call('POST', '/lessons/1/practice/2', { code: 'Em là ROBOT' }))).submission.autoScore, 100);
      const d = await ok(s.call('GET', '/lessons/1')); assert.equal(d.submissions.length, 2); await is(404, s.call('POST', '/lessons/1/practice/3', { code: 'x', passed: 1 }));
    });
    test('trò chơi: sao theo điểm, chỉ thưởng sao mới, song song không nhân đôi', async () => {
      const s = await student(); assert.deepEqual((await ok(s.call('POST', '/lessons/1/games/boss', { score: 39 }))).reward, { stars: 0, coins: 0, newCerts: [] });
      const a = await ok(s.call('POST', '/lessons/1/games/boss', { score: 70 })); assert.deepEqual([a.stars, a.isBest, a.reward.stars, a.reward.coins], [2, true, 4, 10]);
      const rs = await Promise.all(Array.from({ length: 6 }, () => ok(s.call('POST', '/lessons/1/games/boss', { score: 5000 })))); assert.equal(rs.reduce((p, r) => p + r.reward.stars, 0), 2); assert.ok(rs.every((r) => r.best === 100)); assert.deepEqual(await wallet(s.call), [6, 15]);
      assert.equal((await ok(s.call('GET', '/lessons/1'))).games.find((g: any) => g.id === 'boss').plays, 8);
      await is(404, s.call('POST', '/lessons/1/games/gates', { score: 50 }), 'trò không thuộc bài');
      await ok(as.admin('PUT', '/admin/games/typing', { enabled: false })); await is(403, s.call('POST', '/lessons/1/games/typing', { score: 50 })); await ok(as.admin('PUT', '/admin/games/typing', { enabled: true })); await ok(s.call('POST', '/lessons/1/games/typing', { score: 50 }));
    });
    test('chuỗi ngày: hôm qua thì cộng, bỏ một ngày thì về 1, cùng ngày không đổi', async () => {
      const s = await student(); const play = async () => { await ok(s.call('POST', '/lessons/1/games/memory', { score: 10 })); return (await ok(s.call('GET', '/me'))).streak; };
      assert.equal(await play(), 1); assert.equal(await play(), 1); const back = (d: number, k: number) => db.query("update users set streak=$3::int, streak_day=(now() at time zone 'Asia/Ho_Chi_Minh')::date-$2::int where id=$1", [s.id, d, k]);
      await back(1, 6); assert.equal(await play(), 7); await back(2, 6); assert.equal((await ok(s.call('GET', '/me'))).streak, 0); assert.equal(await play(), 1);
    });
  });

  describe('cửa hàng và bảng xếp hạng', () => {
    const rich = async (coins: number) => { const s = await student(); await db.query('update users set coins=$2 where id=$1', [s.id, coins]); return s; };
    test('thiếu gem thì không mua được; đủ thì trừ đúng; dùng lại miễn phí', async () => {
      const s = await student(); await is(400, s.call('POST', '/shop/do-hoodie', {})); await db.query('update users set coins=100 where id=$1', [s.id]);
      const m = await ok(s.call('POST', '/shop/do-hoodie', {})); assert.deepEqual([m.coins, m.look.do, m.owned], [10, 'do-hoodie', ['do-hoodie']]);
      const back = await ok(s.call('POST', '/shop/do-tap-su', {})); assert.deepEqual([back.coins, back.look.do, back.owned], [10, 'do-tap-su', ['do-hoodie']]); assert.equal((await ok(s.call('POST', '/shop/do-hoodie', {}))).coins, 10);
      for (const x of ['khongco', '__proto__', 'constructor', 'toString']) await is(404, s.call('POST', '/shop/' + x, {}), x);
    });
    test('mua song song: cùng món chỉ trừ một lần, hai món không âm tiền', async () => {
      const s = await rich(100); await Promise.all([1, 2, 3].map(() => ok(s.call('POST', '/shop/do-hoodie', {})))); assert.equal((await wallet(s.call))[1], 10);
      const u = await rich(100); const rs = await Promise.all([u.call('POST', '/shop/do-hoodie', {}), u.call('POST', '/shop/lua-xanh', {})]); assert.deepEqual(rs.map((r) => r.status).sort(), [200, 400]); assert.equal((await wallet(u.call))[1], 10);
    });
    test('món hiếm: dư gem nhưng thiếu thành tích vẫn không mua được', async () => {
      const s = await rich(5000); await is(403, s.call('POST', '/shop/do-dua-xe', {})); assert.deepEqual(await ok(s.call('GET', '/shop')), { lessons: 0, boss: 0, perfect: 0 });
      await db.query("insert into game_scores(user_id,lesson_id,game_id,best,stars) values($1,1,'boss',80,2),($1,2,'boss',30,0)", [s.id]); await is(403, s.call('POST', '/shop/do-dua-xe', {}), 'thua trùm không tính');
      await db.query('update game_scores set stars=1 where user_id=$1', [s.id]); assert.equal((await ok(s.call('POST', '/shop/do-dua-xe', {}))).coins, 5000 - 320);
    });
    test('chọn nam/nữ, đổi tên lửa đổi luôn màu Rô, cất đồ bay quanh', async () => {
      const s = await rich(500); const [m] = [await ok(s.call('GET', '/me'))]; assert.deepEqual([m.look.gender, m.skin, m.owned], [null, 'coral', []]);
      assert.equal((await ok(s.call('POST', '/look', { gender: 'nu' }))).look.gender, 'nu'); assert.equal((await ok(s.call('POST', '/shop/tau-bac-ha', {}))).skin, 'mint');
      assert.equal((await ok(s.call('POST', '/shop/vong-bong-bay', {}))).look.vong, 'vong-bong-bay'); const off = await ok(s.call('POST', '/look', { off: 'vong' })); assert.deepEqual([off.look.vong, off.look.gender, off.owned.length], [null, 'nu', 2]);
      for (const b of [{}, { gender: 'x' }, { off: 'do' }, { gender: null }]) await is(400, s.call('POST', '/look', b), JSON.stringify(b));
    });
    test('chứng nhận: xong đủ ba phần của một bài mới tính, báo đúng một lần', async () => {
      const s = await student(), certs = async () => (await ok(s.call('GET', '/certificates'))).filter((c: any) => c.course === 1), n = (await certs())[2].need; assert.ok(n >= 1); assert.ok((await certs()).every((c: any) => !c.at && !c.done));
      await quiz(s.call, 1, []); await ok(s.call('POST', '/lessons/1/practice/1', { code: 'x', passed: 4 })); assert.equal((await certs())[0].done, 0);
      const last = await ok(s.call('POST', '/lessons/1/practice/2', { code: 'Em là ROBOT' })), now = await certs(); assert.equal(now[0].done, 1);
      assert.deepEqual(last.reward.newCerts.map((c: any) => c.kind), now.filter((c: any) => c.at).map((c: any) => c.kind)); assert.equal(now[0].at != null, now[0].need === 1);
      assert.deepEqual((await ok(s.call('POST', '/lessons/1/practice/2', { code: 'Em là ROBOT' }))).reward.newCerts, []);
    });
    test('nâng cấp từ bản bán màu sơn: trả lại đủ gem', async () => {
      const s = await rich(7); await db.exec(`alter table users add column skin text not null default 'coral', add column owned_skins jsonb not null default '["coral"]'`); await db.query(`update users set owned_skins='["coral","mint","gold"]' where id=$1`, [s.id]);
      await db.exec(SCHEMA); assert.equal((await wallet(s.call))[1], 467); await db.exec(SCHEMA); assert.equal((await wallet(s.call))[1], 467);
    });
    test('bảng xếp hạng theo lớp, không có tài khoản khoá', async () => {
      const s = await student(id.lopB); await db.query('update users set stars=9999 where id=$1', [s.id]); const top = await ok(s.call('GET', '/leaderboard?scope=class')); assert.deepEqual([top[0].id, top[0].me], [s.id, true]); assert.ok(top.every((r: any) => r.className === 'lopB'));
      await ok(as.admin('PATCH', `/admin/users/${s.id}`, { active: false })); assert.ok(!(await ok(as.admin('GET', '/leaderboard'))).some((r: any) => r.id === s.id));
    });
  });

  describe('dữ liệu vào sai kiểu', () => {
    const LONG = 'a'.repeat(100000), WEIRD: unknown[] = [null, '', 'abc', -1, 1.5, 1e20, true, [], [5], {}, { toString: 1, valueOf: 1 }, '__proto__', 'constructor', LONG, 'a\u0000b', '1e2', ' 7'];
    /** Bắt buộc 4xx. */
    const refuse = async (c: Call, m: string, p: string, b: unknown) => { const r = await c(m, p, b); assert.ok(r.status >= 400 && r.status < 500, `${m} ${p.slice(0, 80)} ${String(JSON.stringify(b)).slice(0, 120)} -> ${r.status}`); };
    /** Có thể nhận hoặc từ chối, nhưng không được làm máy chủ lỗi. */
    const survive = async (c: Call, m: string, p: string, b?: unknown) => { const r = await c(m, p, b); assert.ok(r.status < 500, `${m} ${p.slice(0, 80)} ${String(JSON.stringify(b)).slice(0, 120)} -> ${r.status}`); };
    test('số ở những chỗ cần số', async () => {
      const s = await student(); const sub = (await ok(s.call('POST', '/lessons/1/practice/1', { code: 'x', passed: 1 }))).submission;
      for (const v of WEIRD) { await refuse(s.call, 'POST', '/lessons/1/games/boss', { score: v }); await refuse(s.call, 'POST', '/lessons/1/practice/1', { code: 'x', passed: v }); await refuse(as.gva, 'POST', `/teacher/submissions/${sub.id}/grade`, { score: v }); await refuse(as.admin, 'PUT', '/admin/access', { scope: 'all', lessonIds: [v], open: true }); }
      await is(400, as.gva('POST', `/teacher/submissions/${sub.id}/grade`, { score: 101 })); assert.deepEqual(await wallet(s.call), [3, 5]);
    });
    test('chữ ở những chỗ cần chữ', async () => {
      const s = await student(); for (const v of WEIRD.filter((x) => typeof x !== 'string' || x === '' || x === LONG || x.includes('\u0000'))) {
        await refuse(s.call, 'POST', '/lessons/1/practice/1', { code: v, passed: 1 }); await refuse(s.call, 'POST', '/feedback', { topic: 'gop-y', title: v, text: 'a' }); await refuse(s.call, 'POST', '/feedback', { topic: 'gop-y', title: 'a', text: v }); await refuse(anon, 'POST', '/login', { username: v, password: 'x' });
        await refuse(as.admin, 'POST', '/admin/users', { username: v, name: 'a', role: 'student', password: 'matkhau1' }); await refuse(as.admin, 'POST', '/admin/users', { username: 'moi' + ++n, name: v, role: 'student', password: 'matkhau1' }); await refuse(as.admin, 'POST', '/admin/classes', { name: v }); await refuse(as.admin, 'PATCH', `/admin/users/${s.id}`, { name: v });
      }
      for (const v of WEIRD) { await refuse(anon, 'POST', '/login', { username: s.username, password: v }); await refuse(s.call, 'POST', '/feedback', { topic: v, title: 'a', text: 'a' }); await refuse(as.admin, 'PATCH', `/admin/users/${s.id}`, { role: v }); await refuse(s.call, 'POST', '/me/password', { current: v, next: 'matkhau9' }); }
      for (const v of WEIRD.filter((x) => typeof x !== 'boolean')) { await refuse(as.admin, 'PATCH', `/admin/users/${s.id}`, { active: v }); await refuse(as.admin, 'PUT', '/admin/games/boss', { enabled: v }); }
      for (const v of WEIRD.filter((x) => x !== null)) { await refuse(as.admin, 'PATCH', `/admin/users/${s.id}`, { classId: v }); await refuse(as.admin, 'POST', '/admin/classes', { name: 'l' + ++n, teacherId: v }); }
    });
    test('câu trả lời ôn tập', async () => {
      const s = await student(); await ok(s.call('POST', '/lessons/2/quiz/start', {})); for (const v of WEIRD) await refuse(s.call, 'POST', '/lessons/2/quiz/answer', { questionId: v, value: 1 });
      for (const v of [null, {}, { __proto__: 1, x: 1 }, [{ a: 1 }], [1, 2], [[]], LONG, 'a\u0000b', ['a\u0000b'], '\ud800']) await refuse(s.call, 'POST', '/lessons/2/quiz/answer', { questionId: 'q3', value: v });
      assert.deepEqual((await ok(s.call('POST', '/lessons/2/quiz/start', {}))).answered, {}, 'dữ liệu hỏng không được tính là câu trả lời');
    });
    test('đường dẫn và thân yêu cầu hỏng', async () => {
      const s = await student(); for (const v of ['abc', '-1', '1.5', '99999999999', '__proto__', 'constructor', '%00', '%E0%A4%A', 'a'.repeat(3000)]) {
        for (const p of [`/lessons/${v}`, `/teacher/classes/${v}/gradebook`, `/teacher/students/${v}/lessons/1`]) { const r = await as.admin('GET', p); assert.ok(r.status >= 400 && r.status < 500, `${p.slice(0, 60)} -> ${r.status}`); }
        await refuse(s.call, 'POST', `/lessons/1/games/${v}`, { score: 1 }); await refuse(s.call, 'POST', `/feedback/${v}/reply`, { text: 'a' }); await refuse(as.admin, 'PATCH', `/admin/classes/${v}`, { name: 'x' });
      }
      for (const raw of ['{', 'null', '5', '"a"', '', '{"username":']) await refuse(s.call, 'POST', '/feedback', raw);
      await is(413, s.call('POST', '/feedback', { text: 'a'.repeat(300000) })); await refuse(s.call, 'POST', '/feedback', []);
      const J = { 'content-type': 'application/json; charset=latin-9' }; assert.equal((await s.call('POST', '/feedback', '{}', J)).status, 415); assert.equal((await s.call('POST', '/feedback', '{}', { 'content-type': 'application/json', 'content-encoding': 'x' })).status, 415);
      await survive(s.call, 'POST', '/lessons/1/quiz/start', []); await survive(s.call, 'GET', '/leaderboard?scope[]=class&scope[__proto__]=1'); await survive(as.admin, 'PATCH', `/admin/users/${s.id}`, []); await is(404, s.call('GET', '/khong-co'));
      assert.equal(({} as any).x, undefined);
    });
    test('CSRF: không phải JSON thì bị chặn và không đổi gì', async () => {
      const s = await student(); await db.query('update users set coins=500 where id=$1', [s.id]);
      for (const t of ['text/plain', 'application/x-www-form-urlencoded', 'multipart/form-data; boundary=x', 'text/plain; application/json']) { await is(415, s.call('POST', '/shop/do-hoodie', '{}', { 'content-type': t }), t); await is(415, as.admin('PUT', '/admin/games/boss', '{"enabled":false}', { 'content-type': t }), t); await is(415, anon('POST', '/login', '{"username":"admin","password":"matkhau1"}', { 'content-type': t }), t); }
      await is(415, s.call('POST', '/shop/do-hoodie')); assert.equal((await wallet(s.call))[1], 500);
      const r = await fetch(base + '/login', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ username: 'gvb', password: 'matkhau1' }) }); await r.text(); assert.match(r.headers.get('set-cookie')!, /HttpOnly/); assert.match(r.headers.get('set-cookie')!, /SameSite=Lax/);
    });
  });

  describe('admin', () => {
    test('không tự khoá, tự hạ quyền', async () => {
      for (const b of [{ active: false }, { role: 'student' }, { role: 'teacher' }]) await is(400, as.admin('PATCH', `/admin/users/${id.admin}`, b)); await ok(as.admin('PATCH', `/admin/users/${id.admin}`, { name: 'Quản trị' })); await ok(as.admin('GET', '/admin/overview'));
    });
    test('tạo, sửa, đặt lại mật khẩu; lỗi giữa chừng không lưu nửa vời', async () => {
      const u = await ok(as.admin('POST', '/admin/users', { username: 'Moi.Tao', name: 'Người Mới', role: 'student', password: 'matkhau1', classId: id.lopA })); assert.equal(u.username, 'moi.tao'); assert.equal(u.className, 'lopA'); await is(409, as.admin('POST', '/admin/users', { username: 'moi.tao', name: 'X', role: 'student', password: 'matkhau1' })); await is(400, as.admin('POST', '/admin/users', { username: 'có dấu', name: 'X', role: 'student', password: 'matkhau1' }));
      const c = await login('moi.tao'); assert.equal((await ok(c('GET', '/me'))).mustChangePassword, true);
      await is(400, as.admin('PATCH', `/admin/users/${u.id}`, { name: 'Đổi Dở', active: false, password: '1' })); assert.equal((await ok(as.admin('GET', '/admin/users'))).find((x: any) => x.id === u.id).name, 'Người Mới'); await ok(c('GET', '/lessons'));
      await ok(as.admin('PATCH', `/admin/users/${u.id}`, { password: 'matkhau2' })); await is(401, c('GET', '/lessons')); await login('moi.tao', 'matkhau2'); await is(404, as.admin('PATCH', '/admin/users/999999', { name: 'x' }));
    });
    test('lớp: trùng tên, đổi giảng viên thì quyền đổi theo', async () => {
      const c = await ok(as.admin('POST', '/admin/classes', { name: 'Lớp tạm', teacherId: id.gva })), s = await student(c.id); assert.equal(c.teacherName, 'gva'); await is(409, as.admin('POST', '/admin/classes', { name: 'Lớp tạm' })); await is(409, as.admin('PATCH', `/admin/classes/${c.id}`, { name: 'lopA' })); await is(400, as.admin('PATCH', `/admin/classes/${c.id}`, { teacherId: s.id }));
      await ok(as.gva('GET', `/teacher/students/${s.id}/lessons/1`)); const m = await ok(as.admin('PATCH', `/admin/classes/${c.id}`, { teacherId: id.gvb })); assert.deepEqual([m.teacherId, m.students], [id.gvb, 1]); await is(404, as.gva('GET', `/teacher/students/${s.id}/lessons/1`));
    });
    test('tổng quan đếm bằng số, đủ 14 ngày', async () => {
      const o = await ok(as.admin('GET', '/admin/overview')); assert.equal(o.daily.length, 14); for (const k of ['students', 'teachers', 'classes', 'openLessons', 'activeToday', 'submissionsWeek', 'pending', 'openTickets']) assert.equal(typeof o[k], 'number', k); assert.match(o.daily[13].day, /^\d{4}-\d\d-\d\d$/); assert.equal(o.daily[13].active, o.activeToday);
    });
  });
  test('dữ liệu giả ghi được qua kết nối này', async () => {
    await db.exec('truncate users, classes, access_rules, game_rules restart identity cascade'); const t = Date.now(); await seedDemo(db); assert.ok(Date.now() - t < 10000);
    const c = await login('minhkhoi', 'hocsinh123'), ls = await ok(c('GET', '/lessons')); assert.deepEqual(ls.map((l: any) => l.done), [1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map((i) => i <= 4)); await ok(c('GET', '/lessons/3')); const g = await login('colinh', 'giangvien123'); assert.equal((await ok(g('GET', '/teacher/classes'))).length, 2); assert.ok((await ok(g('GET', '/teacher/pending'))).length > 5); assert.ok((await ok(c('GET', '/feedback'))).length >= 2);
  });
}

describe('API trên database nhúng', () => suite(async () => ({ db: await openDb() })));
describe('API qua gói pg như khi dùng Neon', () => suite(async () => {
  const url = process.env.TEST_DATABASE_URL; if (!url) { const w = await wirePostgres(); return { db: await openDb({ url: w.url }), stop: w.stop }; }
  const db = await openDb({ url }); if ((await db.query("select 1 from information_schema.tables where table_schema='public'")).length) { await db.close(); throw new Error('TEST_DATABASE_URL phải là database trống: test sẽ xoá dữ liệu.'); }
  return { db, stop: undefined };
}));
