import { after, before, describe, test } from 'node:test';
import assert from 'node:assert/strict';
import { openDb, SCHEMA } from './db.ts';
import type { Row } from './db.ts';
import { grade, lessons, loadContent } from './content.ts';
import { checkPassword } from './auth.ts';
import { loadRules, resolveAccess } from './access.ts';
import { marksFor, reward } from './progress.ts';
import { seedDemo } from './seed.ts';
import { SKINS } from '../shared/catalog.ts';
import type { LessonContent, Question } from '../shared/types.ts';

const HOUR = 36e5;
await loadContent(); const real = new Map(lessons);
const use = (m: Map<number, LessonContent>) => { lessons.clear(); for (const [k, v] of m) lessons.set(k, v); };
// Mở PGlite mất vài giây nên cả tệp dùng chung một database, xoá sạch giữa các lần.
const db = await openDb(); after(() => db.close());
const wipe = () => db.exec('drop schema public cascade; create schema public;' + SCHEMA);
const fresh = async (now?: number) => { await wipe(); await seedDemo(db, now); };
const dump = async () => JSON.stringify([
  await db.query('select id,username,name,class_id,stars,coins,streak,streak_day,skin,owned_skins,last_active from users order by id'),
  ...await Promise.all(['quiz_attempts', 'submissions', 'game_scores', 'badges', 'activity', 'access_rules', 'feedback', 'feedback_messages'].map((t) => db.query(`select t.*::text x from ${t} t order by 1`))),
]);

// Kiểm tra cùng một bộ điều kiện khi đủ nội dung và khi thiếu bài.
const some = new Map([...real].filter(([k]) => k % 2 === 0));
for (const [title, content] of [['đủ nội dung bài đang có', real], ['thiếu một nửa số bài', some], ['chưa có bài nào', new Map()]] as [string, Map<number, LessonContent>][]) describe('dữ liệu giả: ' + title, () => {
  let students: Row[];
  before(async () => { use(content); await fresh(); students = await db.query("select * from users where role='student' order by id"); });
  after(() => use(real));
  const who = (u: string) => students.find((s) => s.username === u)!;

  test('đủ người, đủ lớp, mật khẩu đúng', async () => {
    assert.equal(students.length, 36);
    assert.equal((await db.query("select 1 from users where role='teacher'")).length, 2);
    const cs = await db.query('select c.*, (select count(*) from users u where u.class_id=c.id) n from classes c'); assert.equal(cs.length, 3); assert.ok(cs.every((c) => c.n >= 10 && c.teacher_id));
    for (const s of students) assert.match(s.username, /^[a-z]+$/);
    assert.ok(await checkPassword('hocsinh123', who('minhkhoi').pass) && await checkPassword('hocsinh123', who('hocsinhmoi').pass));
    const [linh] = await db.query("select * from users where username='colinh'"); assert.equal(linh.name, 'Trần Khánh Linh'); assert.ok(await checkPassword('giangvien123', linh.pass));
  });

  test('sao, mảnh sao, huy hiệu, chuỗi ngày khớp với phần đã làm', async () => {
    for (const s of students) {
      let stars = 0, coins = 0; const best = new Map<string, number>();
      const add = (k: string, score: number) => { const g = Math.max(0, score - (best.get(k) ?? 0)); best.set(k, Math.max(score, best.get(k) ?? 0)); stars += Math.round(g / 10); coins += Math.round(g / 5); };
      for (const a of await db.query('select * from quiz_attempts where user_id=$1 and finished_at is not null order by id', [s.id])) add('q' + a.lesson_id, a.score);
      for (const a of await db.query('select * from submissions where user_id=$1 order by id', [s.id])) { assert.equal(a.auto_score, Math.round(a.passed / a.total * 100)); add(a.lesson_id + ':' + a.task, a.auto_score); }
      for (const g of await db.query('select * from game_scores where user_id=$1', [s.id])) { assert.equal(g.stars, g.best >= 90 ? 3 : g.best >= 70 ? 2 : g.best >= 40 ? 1 : 0); stars += g.stars * 2; coins += g.stars * 5; }
      assert.equal(s.stars, stars, s.username + ': sao'); assert.equal(s.coins, coins - s.owned_skins.reduce((p: number, k: string) => p + SKINS[k].price, 0), s.username + ': mảnh sao');
      assert.ok(s.coins >= 0 && s.owned_skins.includes(s.skin));
      const days = (await db.query('select day::text d from activity where user_id=$1 order by day desc', [s.id])).map((x) => Date.parse(x.d) / 864e5);
      let n = days.length ? 1 : 0; while (n && n < days.length && days[n] === days[0] - n) n++; assert.equal(s.streak, n, s.username + ': chuỗi ngày');
    }
    // Hỏi lại chính luật huy hiệu của server: không ai được thêm huy hiệu nào, trừ chuyện chuỗi ngày thay đổi vì "học" hôm nay.
    const had = new Map((await db.query('select user_id, count(*) n from badges group by 1')).map((b) => [b.user_id, b.n]));
    await db.tx(async (t) => {
      for (const s of students) { const r = await reward(t, s.id, 0, 0); assert.deepEqual(r.newBadges.filter((b) => !b.startsWith('streak')), [], s.username); if (!s.last_active) assert.equal(had.get(s.id), undefined); }
      throw new Error('hoàn tác');
    }).catch((e) => assert.equal(e.message, 'hoàn tác'));
  });

  test('không có việc nào ở bài đang khoá, không có giờ ở tương lai', async () => {
    const rules = await loadRules(db);
    for (const x of await db.query('select distinct u.id, u.class_id, u.username, w.lesson_id from (select user_id,lesson_id from quiz_attempts union select user_id,lesson_id from submissions union select user_id,lesson_id from game_scores) w join users u on u.id=w.user_id')) assert.ok(resolveAccess(rules, x as any, x.lesson_id).open, `${x.username} bài ${x.lesson_id}`);
    const [f] = await db.query(`select greatest((select max(created_at) from submissions),(select max(graded_at) from submissions),(select max(finished_at) from quiz_attempts),(select max(updated_at) from game_scores),(select max(last_active) from users),(select max(at) from badges),(select max(at) from feedback_messages)) m`);
    assert.ok(new Date(f.m).getTime() <= Date.now());
    assert.equal((await db.query('select 1 from submissions where graded_at<created_at')).length, 0);
  });

  test('minhkhoi và hocsinhmoi đúng như mô tả', async () => {
    const k = who('minhkhoi'), rules = await loadRules(db), m = await marksFor(db, [k.id]);
    for (let l = 1; l <= 10; l++) { const a = resolveAccess(rules, k as any, l), v = m.get(k.id + ':' + l); assert.equal(a.open, l <= 7, 'bài ' + l); assert.equal(!!v && v.quiz != null && v.th1 != null && v.th2 != null, l <= 4, 'xong bài ' + l); }
    const wait = Date.parse(resolveAccess(rules, k as any, 8).opensAt!) - Date.now(); assert.ok(wait > 47 * HOUR && wait <= 48 * HOUR);
    assert.ok(m.get(k.id + ':5')); assert.ok(k.coins >= 300); assert.equal(k.streak, 5);
    const low = await db.query("select s.*, u.username g from submissions s join users u on u.id=s.graded_by where s.user_id=$1 and teacher_score<50", [k.id]); assert.equal(low.length, 1); assert.equal(low[0].g, 'colinh'); assert.match(low[0].comment, /nộp lại/);
    const h = who('hocsinhmoi'); assert.deepEqual([h.stars, h.coins, h.streak, h.last_active], [0, 0, 0, null]);
    for (const t of ['quiz_attempts', 'submissions', 'game_scores', 'badges', 'activity', 'feedback']) assert.equal((await db.query(`select 1 from ${t} where user_id=$1`, [h.id])).length, 0);
    assert.deepEqual((await db.query("select distinct scope from access_rules order by 1")).map((r) => r.scope), ['all', 'class', 'student']);
  });

  test('câu trả lời ôn tập đúng dạng server dùng và chấm lại ra cùng điểm', async () => {
    for (const a of await db.query('select * from quiz_attempts')) {
      const l = lessons.get(a.lesson_id); if (!l) { assert.deepEqual(a.answers, {}); continue; }
      const ks = Object.keys(a.answers); if (a.finished_at) assert.equal(ks.length, l.questions.length); let right = 0;
      for (const id of ks) { const q: Question = l.questions.find((x) => x.id === id)!, { value, result } = a.answers[id]; assert.equal(result.correct, grade(q, value)); assert.deepEqual(Object.keys(result).sort(), ['alreadyAnswered', 'correct', 'explain', 'solution']); if (result.correct) right++; }
      if (a.finished_at) assert.equal(a.score, Math.round(right / l.questions.length * 100));
    }
  });

  test('đa dạng: màu tàu, góp ý, bài đã chấm và đang chờ', async () => {
    assert.ok(new Set(students.map((s) => s.skin)).size >= 5);
    assert.equal((await db.query('select distinct status from feedback')).length, 3); assert.equal((await db.query('select distinct topic from feedback')).length, 4);
    assert.ok((await db.query('select feedback_id from feedback_messages group by 1 having count(*)>=3')).length >= 2);
    const [n] = await db.query('select count(*) filter (where teacher_score is null) pending, count(*) filter (where comment is not null) told, count(*) filter (where passed<total) flawed from submissions'); assert.ok(n.pending >= 15 && n.told >= 60 && n.flawed >= 20, JSON.stringify(n));
    const [d] = await db.query("select count(distinct day) n from activity where day > (now() at time zone 'Asia/Ho_Chi_Minh')::date - 14"); assert.equal(d.n, 14);
  });

  test('gọi lại không tạo thêm', async () => { const a = await dump(); await seedDemo(db); assert.equal(await dump(), a); });
});

test('cùng thời điểm thì ra cùng dữ liệu; chạy được ngay sau nửa đêm', async () => {
  const now = Date.parse('2026-03-01T17:00:30Z'); // 0 giờ 0 phút 30 giây ở Việt Nam
  await fresh(now); const a = await dump(); await fresh(now); assert.equal(await dump(), a);
  const [k] = await db.query("select streak, streak_day::text d from users where username='minhkhoi'"); assert.deepEqual(k, { streak: 5, d: '2026-03-02' });
  assert.ok(new Date((await db.query('select max(last_active) m from users'))[0].m).getTime() <= now);
});

test('không đụng vào dữ liệu có sẵn', async () => {
  await wipe();
  await db.query("insert into users(username,name,role,pass) values('colinh','Người Có Trước','teacher','x')"); await seedDemo(db);
  assert.deepEqual(await db.query("select name,pass from users where username='colinh'"), [{ name: 'Người Có Trước', pass: 'x' }]);
  await wipe(); await db.query("insert into users(username,name,role,pass) values('thatsu','Học sinh thật','student','x')"); await seedDemo(db);
  assert.equal((await db.query('select 1 from users')).length, 1);
});
