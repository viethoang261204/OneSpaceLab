import type { Q, Row } from './db.ts';
import type { Reward, StudentProgress } from '../shared/types.ts';
import { COURSES } from '../shared/catalog.ts';
import { courseOf, lessons } from './content.ts';
import { GAME_IDS } from '../shared/types.ts';
export const TODAY = "(now() at time zone 'Asia/Ho_Chi_Minh')::date";

export async function touch(q: Q, userId: number) {
  await q.query(`insert into activity(user_id,day) values($1,${TODAY}) on conflict do nothing`, [userId]);
  await q.query(`update users set last_active=now(), streak = case when streak_day=${TODAY} then streak when streak_day=${TODAY}-1 then streak+1 else 1 end, streak_day=${TODAY} where id=$1`, [userId]);
}
/** Cộng sao, mảnh sao và xét huy hiệu. Gọi trong transaction sau khi đã lưu kết quả. */
export async function reward(q: Q, userId: number, stars: number, coins: number): Promise<Reward> {
  await touch(q, userId);
  await q.query('update users set stars=stars+$2, coins=coins+$3 where id=$1', [userId, stars, coins]);
  const [s] = await q.query(`select
    (select count(*) from quiz_attempts where user_id=$1 and finished_at is not null) quizzes,
    (select max(score) from quiz_attempts where user_id=$1) best_quiz,
    (select count(*) from submissions where user_id=$1) subs,
    (select count(*) from submissions where user_id=$1 and auto_score=100) clean,
    (select max(stars) from game_scores where user_id=$1) game_max,
    (select count(*) from game_scores where user_id=$1 and game_id='boss' and stars>0) bosses,
    (select count(distinct game_id) from game_scores where user_id=$1) kinds,
    (select streak from users where id=$1) streak,
    (select count(*) from (select lesson_id from quiz_attempts where user_id=$1 and finished_at is not null
      intersect select lesson_id from submissions where user_id=$1 group by lesson_id having count(distinct task)=2) d) done`, [userId]);
  const earned = Object.entries({
    'first-quiz': s.quizzes > 0, 'perfect-quiz': s.best_quiz === 100, 'first-code': s.subs > 0, 'clean-code': s.clean > 0, 'game-3': s.game_max === 3,
    'boss-1': s.bosses > 0, 'games-all': s.kinds >= GAME_IDS.length, 'streak-3': s.streak >= 3, 'streak-7': s.streak >= 7, 'half-way': s.done >= 5, journey: s.done >= 10,
  }).filter(([, ok]) => ok).map(([k]) => k);
  const fresh = earned.length ? await q.query('insert into badges(user_id,badge) select $1, unnest($2::text[]) on conflict do nothing returning badge', [userId, earned]) : [];
  return { stars, coins, newBadges: fresh.map((r) => r.badge) };
}
export const mean = (xs: (number | null | undefined)[]) => { const a = xs.filter((x): x is number => x != null); return a.length ? Math.round(a.reduce((p, c) => p + c, 0) / a.length) : null; };
export interface Marks { quiz: number | null; th1: number | null; th2: number | null; pending: number; stars: number }
/** Điểm từng bài của nhiều học sinh. Ôn tập lấy lần tốt nhất, thực hành lấy bài nộp mới nhất (điểm thầy cô ưu tiên hơn điểm máy). */
export async function marksFor(q: Q, ids: number[]) {
  const out = new Map<string, Marks>(); if (!ids.length) return out;
  const at = (u: number, l: number) => { const k = u + ':' + l; let m = out.get(k); if (!m) out.set(k, m = { quiz: null, th1: null, th2: null, pending: 0, stars: 0 }); return m; };
  const [a, b, c] = [
    await q.query('select user_id, lesson_id, max(score) s from quiz_attempts where finished_at is not null and user_id=any($1::int[]) group by 1,2', [ids]),
    await q.query('select distinct on (user_id,lesson_id,task) user_id, lesson_id, task, coalesce(teacher_score,auto_score) s, teacher_score from submissions where user_id=any($1::int[]) order by user_id,lesson_id,task,id desc', [ids]),
    await q.query('select user_id, lesson_id, sum(stars)::int s from game_scores where user_id=any($1::int[]) group by 1,2', [ids]),
  ];
  for (const r of a) at(r.user_id, r.lesson_id).quiz = r.s;
  for (const r of b) { const m = at(r.user_id, r.lesson_id); m[r.task === 1 ? 'th1' : 'th2'] = r.s; if (r.teacher_score == null) m.pending++; }
  for (const r of c) at(r.user_id, r.lesson_id).stars = r.s;
  return out;
}

const WEEKS = 8, WEEK = 7 * 864e5;
/** Tiến độ của nhiều học sinh. Mỗi phần chỉ tính một lần, vào lúc em xong nó lần đầu. */
export async function progressFor(q: Q, users: Row[]): Promise<StudentProgress[]> {
  const ids = users.map((u) => u.id); if (!ids.length) return [];
  const marks = await marksFor(q, ids), at = new Map<string, { lesson: number; at: number }[]>(), first = new Map<string, { first: number; best: number; n: number }>(), days = new Map<number, number>();
  const push = (r: Row) => { const k = String(r.user_id), a = at.get(k) ?? []; a.push({ lesson: r.lesson_id, at: new Date(r.at).getTime() }); at.set(k, a); };
  for (const r of await q.query('select user_id, lesson_id, min(finished_at) at, max(score) best, count(*)::int n, (array_agg(score order by finished_at, id))[1] first from quiz_attempts where finished_at is not null and user_id=any($1::int[]) group by 1,2', [ids])) { push(r); first.set(r.user_id + ':' + r.lesson_id, r as any); }
  for (const r of await q.query('select user_id, lesson_id, task, min(created_at) at from submissions where user_id=any($1::int[]) group by 1,2,3', [ids])) push(r);
  for (const r of await q.query(`select user_id, count(*)::int n from activity where user_id=any($1::int[]) and day>${TODAY}-7 group by 1`, [ids])) days.set(r.user_id, r.n);
  const now = Date.now(), all = [...lessons.values()];
  return users.map((u) => {
    const mine = at.get(String(u.id)) ?? [], redone = all.map((l) => first.get(u.id + ':' + l.id)).filter((x) => x && x.n > 1);
    return {
      id: u.id, name: u.name, username: u.username, lastActive: u.last_active ? new Date(u.last_active).toISOString() : null, daysWeek: days.get(u.id) ?? 0,
      gain: redone.length ? Math.round(redone.reduce((n, x) => n + x!.best - x!.first, 0) / redone.length) : null,
      courses: COURSES.flatMap((c) => {
        const ls = all.filter((l) => courseOf(l) === c.id); if (!ls.length) return [];
        const total = ls.length * 3, set = new Set(ls.map((l) => l.id)), times = mine.filter((x) => set.has(x.lesson)).map((x) => x.at), upTo = (t: number) => times.filter((x) => x <= t).length;
        const parts = ls.map((l) => { const m = marks.get(u.id + ':' + l.id); return [m?.quiz, m?.th1, m?.th2]; });
        return [{ id: c.id, name: c.name, done: times.length, total, percent: Math.round(times.length / total * 100), lessonsDone: parts.filter((p) => p.every((x) => x != null)).length, lessons: ls.length, score: mean(parts.map(mean)), week: times.length - upTo(now - WEEK), weeks: Array.from({ length: WEEKS }, (_, i) => Math.round((i === WEEKS - 1 ? times.length : upTo(now - (WEEKS - 1 - i) * WEEK)) / total * 100)) }];
      }),
      lessons: all.map((l) => { const k = u.id + ':' + l.id, m = marks.get(k); return { id: l.id, course: courseOf(l), title: l.title, quizFirst: first.get(k)?.first ?? null, quiz: m?.quiz ?? null, th1: m?.th1 ?? null, th2: m?.th2 ?? null }; }),
    };
  });
}
