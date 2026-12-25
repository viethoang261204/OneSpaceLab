import type { Q } from './db.ts';
import type { Reward } from '../shared/types.ts';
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
