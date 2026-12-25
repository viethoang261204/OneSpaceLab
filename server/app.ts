import express from 'express';
import type { Request, Response } from 'express';
import { existsSync } from 'node:fs';
import path from 'node:path';
import type { Db, Q, Row } from './db.ts';
import { courseOf, grade, lessons, publicQuestion, solution } from './content.ts';
import { attachUser, checkPassword, COOKIE, createSession, hashPassword, hashToken, HttpError, loginFailed, loginGate, loginOk, need, readToken } from './auth.ts';
import { courseOpen, loadCourseRules, loadRules, resolveAccess } from './access.ts';
import { certsFor, featsFor, marksFor, mean, progressFor, reward, TODAY } from './progress.ts';
import { GAME_IDS } from '../shared/types.ts';
import type { AnswerResult, CourseBoard, CourseSummary, GameId, LessonSummary, Look, Me } from '../shared/types.ts';
import { COURSES, ITEMS, NEED_TEXT, skinOf, START } from '../shared/catalog.ts';

const iso = (d: any) => d ? new Date(d).toISOString() : null;
const int = (v: unknown, name = 'Mã') => { const n = typeof v === 'number' || (typeof v === 'string' && /^\d{1,10}$/.test(v)) ? Number(v) : NaN; if (!Number.isInteger(n) || n < 0 || n > 2147483647) throw new HttpError(400, `${name} không hợp lệ.`); return n; };
const str = (v: unknown, name: string, max: number, min = 1) => {
  if (typeof v !== 'string') throw new HttpError(400, `Thiếu ${name}.`);
  const s = v.normalize('NFC').trim(); if (s.length < min) throw new HttpError(400, min > 1 ? `${name} cần ít nhất ${min} ký tự.` : `Thiếu ${name}.`);
  if (s.length > max) throw new HttpError(400, `${name} dài quá ${max} ký tự.`); return s;
};
const bool = (v: unknown, name: string) => { if (typeof v !== 'boolean') throw new HttpError(400, `${name} không hợp lệ.`); return v; };
const oneOf = <T extends string>(v: unknown, xs: readonly T[], name: string): T => { if (!xs.includes(v as T)) throw new HttpError(400, `${name} không hợp lệ.`); return v as T; };
const lessonOf = (v: unknown) => { const l = lessons.get(int(v, 'Mã bài')); if (!l) throw new HttpError(404, 'Không có bài này.'); return l; };

const lookOf = (u: Row): Look => ({ ...START, ...u.look });

export function createApp(db: Db, opts: { demo?: boolean; dist?: string } = {}) {
  const app = express();
  app.disable('x-powered-by'); app.set('trust proxy', 1);
  app.use((_q, r, n) => { r.set({ 'X-Content-Type-Options': 'nosniff', 'X-Frame-Options': 'DENY', 'Referrer-Policy': 'same-origin' }); n(); });
  const api = express.Router(); app.use('/api', api);
  api.use(express.json({ limit: '200kb' }));
  // Lệnh ghi phải là JSON: trang lạ không gửi được JSON kèm cookie, nên chặn được CSRF.
  api.use((q, _r, n) => { if (q.method !== 'GET' && !q.is('application/json')) throw new HttpError(415, 'Yêu cầu phải ở dạng JSON.'); n(); });
  api.use((_q, r, n) => { r.set('Cache-Control', 'no-store'); n(); });
  api.get('/health', async (_q, r) => { await db.query('select 1'); r.json({ ok: true, lessons: lessons.size }); });
  api.use(attachUser(db));

  const me = async (id: number): Promise<Me> => {
    const [u] = await db.query(`select u.*, c.name class_name, (streak_day >= ${TODAY}-1) alive from users u left join classes c on c.id=u.class_id where u.id=$1`, [id]);
    return { id: u.id, username: u.username, name: u.name, role: u.role, className: u.class_name, stars: u.stars, coins: u.coins, streak: u.alive ? u.streak : 0, skin: skinOf(lookOf(u)), look: lookOf(u), owned: u.owned, mustChangePassword: u.must_change };
  };
  api.get('/meta', (_q, r) => { r.json({ demo: !!opts.demo }); });
  api.post('/login', async (q, r) => {
    const username = str(q.body?.username, 'tên đăng nhập', 60).toLowerCase(); const password = typeof q.body?.password === 'string' ? q.body.password.slice(0, 200) : '';
    const key = username + '|' + q.ip; loginGate(key);
    const [u] = await db.query('select * from users where username=$1', [username]);
    if (!u || !(await checkPassword(password, u.pass))) { loginFailed(key); throw new HttpError(401, 'Tên đăng nhập hoặc mật khẩu chưa đúng.'); }
    if (!u.active) throw new HttpError(403, 'Tài khoản đang bị khoá. Em báo thầy cô để mở lại.');
    loginOk(key); await createSession(db, r, u.id); await db.query('update users set last_active=now() where id=$1', [u.id]); r.json(await me(u.id));
  });
  api.post('/logout', async (q, r) => { const t = readToken(q); if (t) await db.query('delete from sessions where token=$1', [hashToken(t)]); r.clearCookie(COOKIE, { path: '/' }); r.json({ ok: true }); });
  api.get('/me', async (q, r) => { r.json(q.user ? await me(q.user.id) : null); });
  api.post('/me/password', need(), async (q, r) => {
    const next = typeof q.body?.next === 'string' ? q.body.next : ''; if (next.length < 6 || next.length > 200) throw new HttpError(400, 'Mật khẩu mới cần ít nhất 6 ký tự.');
    if (!(await checkPassword(typeof q.body?.current === 'string' ? q.body.current : '', q.user.pass))) throw new HttpError(400, 'Mật khẩu hiện tại chưa đúng.');
    await db.query('update users set pass=$2, must_change=false where id=$1', [q.user.id, await hashPassword(next)]);
    await db.query('delete from sessions where user_id=$1 and token<>$2', [q.user.id, hashToken(readToken(q)!)]); r.json(await me(q.user.id));
  });

  /* ---------- Học sinh ---------- */
  const summaries = async (u: Row): Promise<LessonSummary[]> => {
    const [rules, marks, courses] = [await loadRules(db), await marksFor(db, [u.id]), await loadCourseRules(db)];
    const going = new Set((await db.query("select lesson_id from quiz_attempts where user_id=$1 and finished_at is null and answers<>'{}'::jsonb", [u.id])).map((r) => r.lesson_id));
    return [...lessons.values()].map((l) => {
      const m = marks.get(u.id + ':' + l.id); const a = u.role !== 'student' ? { open: true, opensAt: null } : courseOpen(courses, u as any, courseOf(l)) ? resolveAccess(rules, u as any, l.id) : { open: false, opensAt: null };
      const [quizScore, th1, th2] = [m?.quiz ?? null, m?.th1 ?? null, m?.th2 ?? null];
      return { id: l.id, course: courseOf(l), title: l.title, tagline: l.tagline, ...a, quizScore, th1, th2, score: mean([quizScore, th1, th2]), gameStars: m?.stars ?? 0, quizGoing: going.has(l.id), done: quizScore != null && th1 != null && th2 != null };
    });
  };
  api.get('/progress', need('student'), async (q, r) => { r.json((await progressFor(db, [q.user]))[0]); });
  const openLesson = async (q: Request) => {
    const l = lessonOf(q.params.id);
    if (q.user.role === 'student' && !courseOpen(await loadCourseRules(db), q.user as any, courseOf(l))) throw new HttpError(403, 'Khóa học này chưa mở. Em đợi thầy cô mở nhé.');
    if (q.user.role === 'student' && !resolveAccess(await loadRules(db), q.user as any, l.id).open) throw new HttpError(403, 'Bài này chưa mở. Em đợi thầy cô mở nhé.');
    return l;
  };
  const enabledGames = async () => { const off = new Set((await db.query('select game_id from game_rules where not enabled')).map((r) => r.game_id)); return (g: GameId) => !off.has(g); };
  const subInfo = (s: Row) => ({ id: s.id, task: s.task, code: s.code, passed: s.passed, total: s.total, autoScore: s.auto_score, teacherScore: s.teacher_score, comment: s.comment, commentBy: s.comment_by ?? null, at: iso(s.created_at)! });
  const latestSubs = async (uid: number, lid: number) => (await db.query('select distinct on (s.task) s.*, g.name comment_by from submissions s left join users g on g.id=s.graded_by where s.user_id=$1 and s.lesson_id=$2 order by s.task, s.id desc', [uid, lid])).map(subInfo);
  const currentAttempt = async (q: Q, uid: number, lid: number, lock = false) => (await q.query(`select * from quiz_attempts where user_id=$1 and lesson_id=$2 order by id desc limit 1${lock ? ' for update' : ''}`, [uid, lid]))[0];

  api.get('/courses', need(), async (q, r) => {
    const rules = await loadCourseRules(db), all = await summaries(q.user);
    r.json(COURSES.map((c): CourseSummary => {
      const ls = all.filter((l) => l.course === c.id);
      return { id: c.id, name: c.name, blurb: c.blurb, open: q.user.role !== 'student' || courseOpen(rules, q.user as any, c.id), lessons: ls.length, openLessons: ls.filter((l) => l.open).length, done: ls.filter((l) => l.done).length, score: mean(ls.map((l) => l.score)) };
    }));
  });
  api.get('/lessons', need(), async (q, r) => { r.json(await summaries(q.user)); });
  api.get('/lessons/:id', need(), async (q, r) => {
    const l = await openLesson(q); const sum = (await summaries(q.user)).find((s) => s.id === l.id)!;
    const on = await enabledGames(); const scores = await db.query('select * from game_scores where user_id=$1 and lesson_id=$2', [q.user.id, l.id]);
    const att = await currentAttempt(db, q.user.id, l.id);
    const comments = await db.query('select s.task, s.comment, s.graded_at, g.name from submissions s join users g on g.id=s.graded_by where s.user_id=$1 and s.lesson_id=$2 and s.comment is not null order by s.id desc limit 10', [q.user.id, l.id]);
    r.json({
      ...sum, objectives: l.objectives, cards: l.cards, quizTotal: l.questions.length, quizAnswered: att ? Object.keys(att.answers).length : 0,
      practice: l.practice.map(({ solution: _s, ...t }) => t),
      games: l.games.map((g) => { const s = scores.find((x) => x.game_id === g); return { id: g, enabled: on(g), best: s?.best ?? 0, stars: s?.stars ?? 0, plays: s?.plays ?? 0 }; }),
      gameData: l.gameData, submissions: await latestSubs(q.user.id, l.id),
      comments: comments.map((c) => ({ task: c.task, author: c.name, text: c.comment, at: iso(c.graded_at) })),
    });
  });
  const quizState = (l: ReturnType<typeof lessonOf>, a: Row) => ({ attemptId: a.id, questions: l.questions.map((x, i) => publicQuestion(x, a.id * 31 + i)), answered: a.answers, finished: !!a.finished_at, score: a.score });
  api.post('/lessons/:id/quiz/start', need(), async (q, r) => { // tiếp tục lượt dở, hoặc mở lượt mới nếu restart / đã xong
    const l = await openLesson(q);
    r.json(quizState(l, await db.tx(async (t) => {
      await t.query('select id from users where id=$1 for update', [q.user.id]); // bấm hai lần cùng lúc vẫn chỉ một lượt
      const a = await currentAttempt(t, q.user.id, l.id); if (a && !(q.body?.restart === true && a.finished_at)) return a;
      return (await t.query('insert into quiz_attempts(user_id,lesson_id) values($1,$2) returning *', [q.user.id, l.id]))[0];
    })));
  });
  api.post('/lessons/:id/quiz/answer', need(), async (q, r) => { // chỉ tính lần trả lời đầu tiên
    const l = await openLesson(q); const x = l.questions.find((k) => k.id === q.body?.questionId); if (!x) throw new HttpError(404, 'Không có câu hỏi này.');
    const value = q.body.value; if (!['string', 'number', 'boolean'].includes(typeof value) && !(Array.isArray(value) && value.every((v) => typeof v === 'string')) || JSON.stringify(value).length > 5000) throw new HttpError(400, 'Em chưa trả lời câu này.');
    r.json(await db.tx(async (t) => {
      const a = await currentAttempt(t, q.user.id, l.id, true); if (!a) throw new HttpError(400, 'Em bấm bắt đầu ôn tập trước đã.');
      if (a.answers[x.id]) return { ...a.answers[x.id].result, alreadyAnswered: true };
      if (a.finished_at) throw new HttpError(400, 'Lượt ôn tập này đã xong.');
      const result: AnswerResult = { correct: grade(x, value), explain: x.explain, solution: solution(x), alreadyAnswered: false };
      await t.query('update quiz_attempts set answers = answers || $2::jsonb where id=$1', [a.id, JSON.stringify({ [x.id]: { value, result } })]);
      return result;
    }));
  });
  api.post('/lessons/:id/quiz/finish', need(), async (q, r) => {
    const l = await openLesson(q);
    r.json(await db.tx(async (t) => {
      await t.query('select id from users where id=$1 for update', [q.user.id]);
      const a = await currentAttempt(t, q.user.id, l.id, true); if (!a) throw new HttpError(400, 'Em chưa làm ôn tập.');
      if (a.finished_at) return { score: a.score, reward: { stars: 0, coins: 0, newCerts: [] } };
      if (l.questions.some((x) => !a.answers[x.id])) throw new HttpError(400, 'Còn câu chưa trả lời.');
      const score = Math.round(l.questions.filter((x) => a.answers[x.id].result.correct).length / l.questions.length * 100);
      const [p] = await t.query('select coalesce(max(score),0) s from quiz_attempts where user_id=$1 and lesson_id=$2 and finished_at is not null', [q.user.id, l.id]);
      await t.query('update quiz_attempts set score=$2, finished_at=now() where id=$1', [a.id, score]);
      const gain = Math.max(0, score - p.s); return { score, reward: await reward(t, q.user.id, Math.round(gain / 10), Math.round(gain / 5)) };
    }));
  });
  api.post('/lessons/:id/practice/:task', need(), async (q, r) => {
    const l = await openLesson(q); const task = l.practice.find((t) => t.id === int(q.params.task, 'Bài thực hành')); if (!task) throw new HttpError(404, 'Không có bài thực hành này.');
    const code = typeof q.body?.code === 'string' ? q.body.code.normalize('NFC') : ''; if (!code.trim()) throw new HttpError(400, 'Bài nộp đang trống.'); if (code.length > 20000) throw new HttpError(400, 'Bài nộp dài quá 20.000 ký tự.');
    const total = task.kind === 'python' ? task.tests.length : task.checks.length;
    // Bài prompt server tự chấm được; bài Python chạy trong trình duyệt nên nhận số test đạt, thầy cô duyệt lại.
    const passed = task.kind === 'prompt' ? task.checks.filter((c) => new RegExp(c.pattern, 'iu').test(code) === c.must).length : Math.min(total, int(q.body.passed, 'Số kiểm tra'));
    const auto = Math.round(passed / total * 100);
    r.json(await db.tx(async (t) => {
      await t.query('select id from users where id=$1 for update', [q.user.id]);
      const [p] = await t.query('select coalesce(max(auto_score),0) s from submissions where user_id=$1 and lesson_id=$2 and task=$3', [q.user.id, l.id, task.id]);
      const [s] = await t.query('insert into submissions(user_id,lesson_id,task,code,passed,total,auto_score) values($1,$2,$3,$4,$5,$6,$7) returning *', [q.user.id, l.id, task.id, code, passed, total, auto]);
      const gain = Math.max(0, auto - p.s); return { submission: subInfo(s), reward: await reward(t, q.user.id, Math.round(gain / 10), Math.round(gain / 5)) };
    }));
  });
  api.post('/lessons/:id/games/:game', need(), async (q, r) => {
    const l = await openLesson(q); const g = oneOf(q.params.game, GAME_IDS, 'Trò chơi');
    if (!l.games.includes(g)) throw new HttpError(404, 'Bài này không có trò đó.'); if (!(await enabledGames())(g)) throw new HttpError(403, 'Trò này đang tạm đóng.');
    const score = Math.min(100, int(q.body?.score, 'Điểm')), stars = score >= 90 ? 3 : score >= 70 ? 2 : score >= 40 ? 1 : 0;
    r.json(await db.tx(async (t) => {
      await t.query('select id from users where id=$1 for update', [q.user.id]);
      const [p] = await t.query('select * from game_scores where user_id=$1 and lesson_id=$2 and game_id=$3', [q.user.id, l.id, g]);
      await t.query('insert into game_scores(user_id,lesson_id,game_id,best,stars) values($1,$2,$3,$4,$5) on conflict (user_id,lesson_id,game_id) do update set best=greatest(game_scores.best,excluded.best), stars=greatest(game_scores.stars,excluded.stars), plays=game_scores.plays+1, updated_at=now()', [q.user.id, l.id, g, score, stars]);
      const gain = Math.max(0, stars - (p?.stars ?? 0));
      return { best: Math.max(score, p?.best ?? 0), stars, isBest: score > (p?.best ?? -1), reward: await reward(t, q.user.id, gain * 2, gain * 5) };
    }));
  });
  api.get('/certificates', need('student'), async (q, r) => { r.json(await certsFor(db, q.user.id)); });
  api.get('/shop', need('student'), async (q, r) => { r.json(await featsFor(db, q.user.id)); });
  api.post('/shop/:item', need('student'), async (q, r) => { // mua nếu chưa có, rồi dùng luôn
    const id = String(q.params.item); if (!Object.hasOwn(ITEMS, id)) throw new HttpError(404, 'Cửa hàng không có món này.');
    const { slot, price, need: cond } = ITEMS[id];
    await db.tx(async (t) => {
      const [u] = await t.query('select * from users where id=$1 for update', [q.user.id]), wear = JSON.stringify({ [slot]: id });
      if (!price || u.owned.includes(id)) return void await t.query('update users set look=look||$2::jsonb where id=$1', [u.id, wear]);
      if (cond && (await featsFor(t, u.id))[cond[0]] < cond[1]) throw new HttpError(403, `Món này còn khoá. Em cần: ${NEED_TEXT[cond[0]](cond[1]).toLowerCase()}.`);
      if (u.coins < price) throw new HttpError(400, `Còn thiếu ${price - u.coins} gem.`);
      await t.query('update users set coins=coins-$3, look=look||$2::jsonb, owned=owned||$4::jsonb where id=$1', [u.id, wear, price, JSON.stringify([id])]);
    }); r.json(await me(q.user.id));
  });
  api.post('/look', need('student'), async (q, r) => { // chọn nam/nữ, hoặc cất món không bắt buộc
    const b = q.body ?? {}, set = b.gender !== undefined ? { gender: oneOf(b.gender, ['nam', 'nu'], 'Nhân vật') } : { [oneOf(b.off, ['vong', 'ban'], 'Món đồ')]: null };
    await db.query('update users set look=look||$2::jsonb where id=$1', [q.user.id, JSON.stringify(set)]); r.json(await me(q.user.id));
  });
  api.get('/leaderboard', need(), async (q, r) => {
    const cls = q.query.scope === 'class' && q.user.class_id != null;
    const rows = await db.query(`select u.id,u.name,u.stars,u.look,c.name class_name from users u left join classes c on c.id=u.class_id where u.role='student' and u.active ${cls ? 'and u.class_id=$1' : ''} order by u.stars desc, u.name limit 50`, cls ? [q.user.class_id] : []);
    r.json(rows.map((u) => ({ id: u.id, name: u.name, className: u.class_name, stars: u.stars, look: lookOf(u), me: u.id === q.user.id })));
  });

  /* ---------- Góp ý ---------- */
  const seesTicket = (u: Row) => u.role === 'admin' ? { sql: 'true', p: [] as any[] } : u.role === 'teacher' ? { sql: '(f.user_id=$1 or a.class_id in (select id from classes where teacher_id=$1))', p: [u.id] } : { sql: 'f.user_id=$1', p: [u.id] };
  const tickets = async (u: Row, id?: number) => {
    const s = seesTicket(u); const p = id == null ? s.p : [...s.p, id];
    const fs = await db.query(`select f.*, a.name author, c.name class_name from feedback f join users a on a.id=f.user_id left join classes c on c.id=a.class_id where ${s.sql} ${id == null ? '' : `and f.id=$${p.length}`} order by f.id desc limit 200`, p);
    const ms = fs.length ? await db.query('select m.*, u.name, u.role from feedback_messages m left join users u on u.id=m.user_id where feedback_id=any($1::int[]) order by m.id', [fs.map((f) => f.id)]) : [];
    return fs.map((f) => ({ id: f.id, userId: f.user_id, author: f.author, className: f.class_name, topic: f.topic, title: f.title, status: f.status, createdAt: iso(f.created_at), messages: ms.filter((m) => m.feedback_id === f.id).map((m) => ({ author: m.name ?? 'Tài khoản đã xoá', role: m.role ?? 'student', text: m.body, at: iso(m.at) })) }));
  };
  const ticket = async (q: Request) => { const [t] = await tickets(q.user, int(q.params.id)); if (!t) throw new HttpError(404, 'Không tìm thấy góp ý này.'); return t; };
  api.get('/feedback', need(), async (q, r) => { r.json(await tickets(q.user)); });
  api.post('/feedback', need(), async (q, r) => {
    const topic = oneOf(q.body?.topic, ['bai-hoc', 'cham-diem', 'loi-ky-thuat', 'gop-y'], 'Loại góp ý'), title = str(q.body.title, 'tiêu đề', 120), text = str(q.body.text, 'nội dung', 2000);
    const id = await db.tx(async (t) => { const [f] = await t.query('insert into feedback(user_id,topic,title) values($1,$2,$3) returning id', [q.user.id, topic, title]); await t.query('insert into feedback_messages(feedback_id,user_id,body) values($1,$2,$3)', [f.id, q.user.id, text]); return f.id; });
    r.json((await tickets(q.user, id))[0]);
  });
  api.post('/feedback/:id/reply', need(), async (q, r) => {
    const f = await ticket(q); await db.query('insert into feedback_messages(feedback_id,user_id,body) values($1,$2,$3)', [f.id, q.user.id, str(q.body?.text, 'nội dung', 2000)]);
    if (q.user.role === 'student' ? f.status === 'da-xong' : f.status === 'moi') await db.query("update feedback set status='dang-xu-ly' where id=$1", [f.id]); r.json(await ticket(q));
  });
  api.post('/feedback/:id/status', need('teacher', 'admin'), async (q, r) => { const f = await ticket(q); await db.query('update feedback set status=$2 where id=$1', [f.id, oneOf(q.body?.status, ['moi', 'dang-xu-ly', 'da-xong'], 'Trạng thái')]); r.json(await ticket(q)); });

  /* ---------- Giảng viên (chỉ thấy lớp mình; admin thấy hết) ---------- */
  const staff = need('teacher', 'admin');
  const classList = async (u: Row) => (await db.query(`select c.*, t.name teacher_name, (select count(*) from users s where s.class_id=c.id and s.role='student') n from classes c left join users t on t.id=c.teacher_id ${u.role === 'teacher' ? 'where c.teacher_id=$1' : ''} order by c.name`, u.role === 'teacher' ? [u.id] : [])).map((c) => ({ id: c.id, name: c.name, teacherId: c.teacher_id, teacherName: c.teacher_name, students: c.n }));
  const myStudent = async (q: Request, id: number) => {
    const [s] = await db.query("select u.*, c.name class_name, c.teacher_id from users u left join classes c on c.id=u.class_id where u.id=$1 and u.role='student'", [id]);
    if (!s || (q.user.role === 'teacher' && s.teacher_id !== q.user.id)) throw new HttpError(404, 'Không có học sinh này trong lớp của thầy cô.'); return s;
  };
  api.get('/teacher/classes', staff, async (q, r) => { r.json(await classList(q.user)); });
  api.get('/teacher/classes/:id/gradebook', staff, async (q, r) => {
    const c = (await classList(q.user)).find((x) => x.id === int(q.params.id)); if (!c) throw new HttpError(404, 'Không có lớp này.');
    const ss = await db.query("select * from users where class_id=$1 and role='student' order by name", [c.id]); const m = await marksFor(db, ss.map((s) => s.id));
    r.json({ class: c, lessons: [...lessons.values()].map((l) => ({ id: l.id, title: l.title })), rows: ss.map((s) => ({ id: s.id, name: s.name, username: s.username, stars: s.stars, lastActive: iso(s.last_active), lessons: Object.fromEntries([...lessons.keys()].map((l) => { const k = m.get(s.id + ':' + l); return [l, { score: k ? mean([k.quiz, k.th1, k.th2]) : null, quiz: k?.quiz ?? null, th1: k?.th1 ?? null, th2: k?.th2 ?? null, pending: k?.pending ?? 0 }]; })) })) });
  });
  api.get('/teacher/classes/:id/progress', staff, async (q, r) => {
    const c = (await classList(q.user)).find((x) => x.id === int(q.params.id)); if (!c) throw new HttpError(404, 'Không có lớp này.');
    r.json(await progressFor(db, await db.query("select * from users where class_id=$1 and role='student' order by name", [c.id])));
  });
  api.get('/teacher/students/:id/progress', staff, async (q, r) => { r.json((await progressFor(db, [await myStudent(q, int(q.params.id))]))[0]); });
  /* Mở khóa học: giảng viên tự làm cho lớp mình và từng học sinh của mình. */
  const courseBoard = async (u: Row, id: number): Promise<CourseBoard> => {
    const c = (await classList(u)).find((x) => x.id === id); if (!c) throw new HttpError(404, 'Không có lớp này.');
    const students = await db.query("select id,name,username,active from users where class_id=$1 and role='student' order by name", [id]), mine = new Set(students.map((s) => s.id));
    return { classId: id, courses: COURSES.map((k) => ({ id: k.id, name: k.name, lessons: [...lessons.values()].filter((l) => courseOf(l) === k.id).length, byDefault: k.openByDefault })), students: students as CourseBoard['students'],
      rules: (await loadCourseRules(db)).filter((x) => x.scope === 'class' ? x.scope_id === id : mine.has(x.scope_id)).map((x) => ({ scope: x.scope, scopeId: x.scope_id, courseId: x.course_id, open: x.open })) };
  };
  api.get('/teacher/classes/:id/courses', staff, async (q, r) => { r.json(await courseBoard(q.user, int(q.params.id))); });
  /** body: { courseId, studentId?: chỉ em này, open: true | false | null (null = bỏ luật riêng) } */
  api.put('/teacher/classes/:id/courses', staff, async (q, r) => {
    const id = int(q.params.id), b = q.body ?? {}, courseId = int(b.courseId, 'Khóa học'); const board = await courseBoard(q.user, id);
    if (!COURSES.some((c) => c.id === courseId)) throw new HttpError(404, 'Không có khóa này.');
    const one = b.studentId == null ? null : int(b.studentId, 'Học sinh'); if (one !== null && !board.students.some((s) => s.id === one)) throw new HttpError(404, 'Không có học sinh này trong lớp.');
    const open = b.open === null ? null : bool(b.open, 'Trạng thái'), key = [one === null ? 'class' : 'student', one ?? id, courseId];
    if (open === null) await db.query('delete from course_rules where scope=$1 and scope_id=$2 and course_id=$3', key);
    else await db.query('insert into course_rules(scope,scope_id,course_id,open) values($1,$2,$3,$4) on conflict (scope,scope_id,course_id) do update set open=excluded.open', [...key, open]);
    r.json(await courseBoard(q.user, id));
  });
  api.get('/teacher/pending', staff, async (q, r) => {
    const rows = await db.query(`select * from (select distinct on (s.user_id,s.lesson_id,s.task) s.*, u.name student, c.name class_name, c.teacher_id from submissions s join users u on u.id=s.user_id join classes c on c.id=u.class_id order by s.user_id,s.lesson_id,s.task,s.id desc) x where teacher_score is null ${q.user.role === 'teacher' ? 'and teacher_id=$1' : ''} order by created_at limit 200`, q.user.role === 'teacher' ? [q.user.id] : []);
    r.json(rows.map((s) => ({ submissionId: s.id, studentId: s.user_id, student: s.student, className: s.class_name, lessonId: s.lesson_id, task: s.task, autoScore: s.auto_score, at: iso(s.created_at) })));
  });
  api.get('/teacher/students/:id/lessons/:lesson', staff, async (q, r) => { // xem bài làm chi tiết để chấm
    const s = await myStudent(q, int(q.params.id)), l = lessonOf(q.params.lesson); const a = await currentAttempt(db, s.id, l.id);
    r.json({ student: { id: s.id, name: s.name, className: s.class_name }, lesson: { id: l.id, title: l.title }, practice: l.practice, submissions: await latestSubs(s.id, l.id),
      quiz: a ? { finished: !!a.finished_at, score: a.score, wrong: l.questions.filter((x) => a.answers[x.id] && !a.answers[x.id].result.correct).map((x) => ({ prompt: x.prompt, code: x.code ?? null, value: a.answers[x.id].value, solution: solution(x) })) } : null,
      games: (await db.query('select * from game_scores where user_id=$1 and lesson_id=$2', [s.id, l.id])).map((g) => ({ gameId: g.game_id, best: g.best, stars: g.stars, plays: g.plays })) });
  });
  api.post('/teacher/submissions/:id/grade', staff, async (q, r) => {
    const [s] = await db.query('select * from submissions where id=$1', [int(q.params.id)]); if (!s) throw new HttpError(404, 'Không có bài nộp này.'); await myStudent(q, s.user_id);
    const score = int(q.body?.score, 'Điểm'); if (score > 100) throw new HttpError(400, 'Điểm từ 0 đến 100.'); const comment = q.body.comment ? str(q.body.comment, 'lời nhắn', 1000) : null;
    const [n] = await db.query('update submissions set teacher_score=$2, comment=$3, graded_by=$4, graded_at=now() where id=$1 returning *', [s.id, score, comment, q.user.id]); r.json(subInfo({ ...n, comment_by: q.user.name }));
  });

  /* ---------- Admin ---------- */
  const admin = express.Router(); api.use('/admin', need('admin'), admin);
  admin.get('/overview', async (_q, r) => {
    const [s] = await db.query(`select (select count(*) from users where role='student' and active) students, (select count(*) from users where role='teacher' and active) teachers, (select count(*) from classes) classes,
      (select count(*) from activity where day=${TODAY}) active_today, (select count(*) from submissions where created_at>now()-interval '7 days') subs, (select count(*) from feedback where status<>'da-xong') tickets,
      (select count(*) from (select distinct on (user_id,lesson_id,task) teacher_score from submissions order by user_id,lesson_id,task,id desc) x where teacher_score is null) pending`);
    const daily = await db.query(`select to_char(d,'YYYY-MM-DD') as day, (select count(*) from activity a where a.day=d::date) active from generate_series(${TODAY}-13, ${TODAY}, interval '1 day') d order by d`);
    const rules = await loadRules(db); r.json({ students: s.students, teachers: s.teachers, classes: s.classes, activeToday: s.active_today, submissionsWeek: s.subs, pending: s.pending, openTickets: s.tickets, openLessons: [...lessons.keys()].filter((l) => resolveAccess(rules, { id: -1, class_id: null }, l).open).length, daily });
  });
  const adminUser = (u: Row) => ({ id: u.id, username: u.username, name: u.name, role: u.role, classId: u.class_id, className: u.class_name ?? null, active: u.active, stars: u.stars, lastActive: iso(u.last_active) });
  const users = async (id?: number) => (await db.query(`select u.*, c.name class_name from users u left join classes c on c.id=u.class_id ${id == null ? '' : 'where u.id=$1'} order by u.role, u.name`, id == null ? [] : [id])).map(adminUser);
  const classId = async (v: unknown) => { if (v == null) return null; const id = int(v, 'Lớp'); if (!(await db.query('select 1 from classes where id=$1', [id])).length) throw new HttpError(400, 'Không có lớp này.'); return id; };
  const pass = (v: unknown) => { if (typeof v !== 'string' || v.length < 6 || v.length > 200) throw new HttpError(400, 'Mật khẩu cần ít nhất 6 ký tự.'); return v; };
  admin.get('/users', async (_q, r) => { r.json(await users()); });
  admin.post('/users', async (q, r) => {
    const username = str(q.body?.username, 'tên đăng nhập', 60, 3).toLowerCase(); if (!/^[a-z0-9._@-]+$/.test(username)) throw new HttpError(400, 'Tên đăng nhập chỉ gồm chữ không dấu, số và . _ - @');
    const role = oneOf(q.body.role, ['student', 'teacher', 'admin'], 'Vai trò');
    const [u] = await db.query('insert into users(username,name,role,pass,class_id,must_change) values($1,$2,$3,$4,$5,true) on conflict (username) do nothing returning id', [username, str(q.body.name, 'họ tên', 80), role, await hashPassword(pass(q.body.password)), role === 'student' ? await classId(q.body.classId) : null]);
    if (!u) throw new HttpError(409, 'Tên đăng nhập này đã có người dùng.'); r.json((await users(u.id))[0]);
  });
  admin.patch('/users/:id', async (q, r) => {
    const id = int(q.params.id); const [u] = await db.query('select * from users where id=$1', [id]); if (!u) throw new HttpError(404, 'Không có tài khoản này.'); const b = q.body ?? {};
    const role = b.role === undefined ? u.role : oneOf(b.role, ['student', 'teacher', 'admin'], 'Vai trò'), active = b.active === undefined ? u.active : bool(b.active, 'Trạng thái');
    if (id === q.user.id && (role !== 'admin' || !active)) throw new HttpError(400, 'Không thể tự khoá hoặc hạ quyền chính mình.');
    const newPass = b.password === undefined ? null : await hashPassword(pass(b.password)); // kiểm tra hết rồi mới ghi
    await db.query('update users set name=$2, role=$3, class_id=$4, active=$5 where id=$1', [id, b.name === undefined ? u.name : str(b.name, 'họ tên', 80), role, role !== 'student' ? null : b.classId === undefined ? u.class_id : await classId(b.classId), active]);
    if (role !== 'teacher') await db.query('update classes set teacher_id=null where teacher_id=$1', [id]);
    if (newPass) await db.query('update users set pass=$2, must_change=$3 where id=$1', [id, newPass, id !== q.user.id]);
    if (!active || (b.password !== undefined && id !== q.user.id)) await db.query('delete from sessions where user_id=$1', [id]); r.json((await users(id))[0]);
  });
  admin.get('/classes', async (q, r) => { r.json(await classList(q.user)); });
  const teacherId = async (v: unknown) => { if (v == null) return null; const id = int(v, 'Giảng viên'); if (!(await db.query("select 1 from users where id=$1 and role='teacher'", [id])).length) throw new HttpError(400, 'Không có giảng viên này.'); return id; };
  admin.post('/classes', async (q, r) => { const [c] = await db.query('insert into classes(name,teacher_id) values($1,$2) on conflict (name) do nothing returning id', [str(q.body?.name, 'tên lớp', 60), await teacherId(q.body.teacherId)]); if (!c) throw new HttpError(409, 'Đã có lớp tên này.'); r.json((await classList(q.user)).find((x) => x.id === c.id)); });
  admin.patch('/classes/:id', async (q, r) => {
    const id = int(q.params.id); const [c] = await db.query('select * from classes where id=$1', [id]); if (!c) throw new HttpError(404, 'Không có lớp này.'); const name = q.body?.name === undefined ? c.name : str(q.body.name, 'tên lớp', 60);
    if ((await db.query('select 1 from classes where name=$1 and id<>$2', [name, id])).length) throw new HttpError(409, 'Đã có lớp tên này.');
    await db.query('update classes set name=$2, teacher_id=$3 where id=$1', [id, name, q.body?.teacherId === undefined ? c.teacher_id : await teacherId(q.body.teacherId)]); r.json((await classList(q.user)).find((x) => x.id === id));
  });
  const ruleOut = (x: Row) => ({ scope: x.scope, scopeId: x.scope_id, lessonId: x.lesson_id, open: x.open, opensAt: iso(x.opens_at) });
  admin.get('/access', async (_q, r) => { r.json({ rules: (await loadRules(db)).map(ruleOut), courseRules: (await loadCourseRules(db)).map((x) => ({ scope: x.scope, scopeId: x.scope_id, courseId: x.course_id, open: x.open })), lessons: [...lessons.values()].map((l) => ({ id: l.id, title: l.title, course: courseOf(l) })), games: await gameList() }); });
  /** body: { scope, scopeId, lessonIds, open: true|false|null (null = xoá luật riêng), opensAt?, clearOverrides? } */
  admin.put('/access', async (q, r) => {
    const b = q.body ?? {}; const scope = oneOf(b.scope, ['all', 'class', 'student'], 'Phạm vi'), scopeId = scope === 'all' ? 0 : int(b.scopeId, 'Đối tượng');
    if (!Array.isArray(b.lessonIds) || !b.lessonIds.length || b.lessonIds.length > 100) throw new HttpError(400, 'Chọn ít nhất một bài.'); const ids: number[] = [...new Set<number>(b.lessonIds.map((x: unknown) => lessonOf(x).id))];
    if (scope === 'class') await classId(scopeId); if (scope === 'student' && !(await db.query("select 1 from users where id=$1 and role='student'", [scopeId])).length) throw new HttpError(400, 'Không có học sinh này.');
    const open = b.open === null ? null : bool(b.open, 'Trạng thái'); let at: string | null = null;
    if (open && b.opensAt != null) { const d = new Date(typeof b.opensAt === 'string' ? b.opensAt : NaN); if (!(+d > 0 && +d < Date.UTC(2100, 0))) throw new HttpError(400, 'Giờ mở không hợp lệ.'); at = d.toISOString(); }
    await db.tx(async (t) => {
      if (scope === 'all' && b.clearOverrides === true) await t.query("delete from access_rules where scope<>'all' and lesson_id=any($1::int[])", [ids]);
      if (open === null) await t.query('delete from access_rules where scope=$1 and scope_id=$2 and lesson_id=any($3::int[])', [scope, scopeId, ids]);
      else await t.query('insert into access_rules(scope,scope_id,lesson_id,open,opens_at) select $1::text,$2::int,unnest($3::int[]),$4::boolean,$5::timestamptz on conflict (scope,scope_id,lesson_id) do update set open=excluded.open, opens_at=excluded.opens_at', [scope, scopeId, ids, open, at]);
    }); r.json({ rules: (await loadRules(db)).map(ruleOut) });
  });
  const gameList = async () => { const on = await enabledGames(); return GAME_IDS.map((id) => ({ id, enabled: on(id) })); };
  admin.put('/games/:id', async (q, r) => { await db.query('insert into game_rules(game_id,enabled) values($1,$2) on conflict (game_id) do update set enabled=excluded.enabled', [oneOf(q.params.id, GAME_IDS, 'Trò chơi'), bool(q.body?.enabled, 'Trạng thái')]); r.json(await gameList()); });

  api.use((_q, _r) => { throw new HttpError(404, 'Không có đường dẫn này.'); });
  api.use((e: any, _q: Request, r: Response, _n: unknown) => {
    if (e instanceof HttpError) return void r.status(e.status).json({ error: e.message });
    if (e?.type === 'entity.too.large') return void r.status(413).json({ error: 'Nội dung gửi lên quá lớn.' }); if (e?.type === 'entity.parse.failed') return void r.status(400).json({ error: 'Dữ liệu gửi lên bị hỏng.' });
    // Lỗi do dữ liệu gửi lên: đường dẫn/bảng mã hỏng (express), ký tự NUL hoặc Unicode hỏng (Postgres).
    if (e?.status >= 400 && e.status < 500) return void r.status(e.status).json({ error: 'Yêu cầu gửi lên không hợp lệ.' }); if (['22021', '22P05', '22P02'].includes(e?.code)) return void r.status(400).json({ error: 'Dữ liệu gửi lên có ký tự không hợp lệ.' });
    console.error(e); r.status(500).json({ error: 'Máy chủ gặp trục trặc. Em thử lại sau ít phút.' });
  });
  if (opts.dist && existsSync(opts.dist)) {
    app.use('/assets', express.static(path.join(opts.dist, 'assets'), { immutable: true, maxAge: '1y', fallthrough: false }));
    app.use(express.static(opts.dist, { maxAge: '1h', index: false }));
    app.get('/{*any}', (_q, r) => { r.set('Cache-Control', 'no-cache').sendFile(path.join(opts.dist!, 'index.html')); });
  }
  return app;
}
