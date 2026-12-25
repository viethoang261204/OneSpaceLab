import { Link } from 'react-router-dom';
import { Award, ChevronDown } from 'lucide-react';
import { CERTS, GAMES } from '../../../shared/catalog.ts';
import type { GameId, LessonDetail, QuizState, Reward } from '../../../shared/types.ts';
import { Code, Confetti } from '../../ui/kit.tsx';
import { Planet } from '../../ui/Planet.tsx';
import { Ro } from '../../ui/Ro.tsx';
import { Answer } from './Answers.tsx';
import { fromValue } from './draft.ts';

type Kind = QuizState['questions'][number]['kind'];
const FIT: Record<Kind, { games: GameId[]; what: string }> = {
  choice: { games: ['meteor', 'boss'], what: 'câu chọn đáp án' }, bool: { games: ['gates', 'meteor'], what: 'câu đúng sai' }, output: { games: ['bughunt', 'navigator'], what: 'câu đoán kết quả in ra' },
  blank: { games: ['typing', 'bughunt'], what: 'câu điền code' }, order: { games: ['assemble', 'navigator'], what: 'câu xếp dòng code' }, match: { games: ['memory', 'meteor'], what: 'câu ghép cặp' },
};
/** Chọn trò hợp với dạng câu sai nhiều nhất; không sai thì gợi ý trò còn ít sao nhất. */
function suggest(l: LessonDetail, wrong: Kind[]) {
  const on = l.games.filter((g) => g.enabled); if (!on.length) return null;
  const count = new Map<Kind, number>(); for (const k of wrong) count.set(k, (count.get(k) ?? 0) + 1);
  for (const [k, n] of [...count].sort((a, b) => b[1] - a[1])) {
    const i = FIT[k].games.findIndex((g) => on.some((x) => x.id === g)); if (i >= 0) return { game: FIT[k].games[i], why: `Em vướng ${n} ${FIT[k].what}. ${i ? 'Chơi trò này để nhớ lại kiến thức trong bài.' : 'Trò này luyện đúng phần đó.'}` };
  }
  const g = [...on].sort((a, b) => a.stars - b.stars)[0]; return { game: g.id, why: wrong.length ? 'Chơi một ván để nhớ lại kiến thức trong bài.' : 'Em nắm bài chắc rồi, thử sức trong trò chơi nhé.' };
}

export function Result({ lesson, quiz, score, reward, skin, onReview, onRestart, busy }: { lesson: LessonDetail; quiz: QuizState; score: number; reward: Reward | null; skin: string; onReview: () => void; onRestart: () => void; busy: boolean }) {
  const wrong = quiz.questions.filter((q) => !quiz.answered[q.id]?.result.correct), right = quiz.questions.length - wrong.length, tip = suggest(lesson, wrong.map((q) => q.kind));
  const next = lesson.th1 == null ? 1 : lesson.th2 == null ? 2 : null;
  return <main className="qz-end">{reward && <Confetti />}
    <section className="qz-land"><div className="qz-gauge" role="img" aria-label={`${score} trên 100 điểm`}>
      <span className="qz-gauge-planet"><Planet id={lesson.id} size={176} /></span>
      <svg viewBox="0 0 240 240" aria-hidden><circle cx="120" cy="120" r="110" stroke="#14295a" /><circle className="fill" cx="120" cy="120" r="110" stroke="#45d0e8" pathLength="100" strokeDasharray={`${score} 100`} strokeLinecap={score ? 'round' : 'butt'} transform="rotate(-90 120 120)" /></svg>
      <span className="qz-gauge-ro"><Ro mood={score >= 50 ? 'cheer' : 'hi'} skin={skin} size={104} /></span></div>
      <div className="qz-land-txt"><h1 tabIndex={-1} data-focus>{score === 100 ? 'Trọn vẹn 100 điểm!' : score >= 80 ? 'Hạ cánh đẹp lắm!' : score >= 50 ? 'Em đã tới nơi!' : 'Tới nơi rồi, mình ôn thêm nhé'}</h1>
        <p className="qz-score"><b>{score}</b> điểm, đúng {right} trên {quiz.questions.length} câu</p>
        {reward && (reward.stars + reward.coins > 0 ? <p className="qz-gain">Em nhận {reward.stars} sao và {reward.coins} gem</p> : <p>Điểm lần này chưa vượt lần tốt nhất nên chưa có thêm sao.</p>)}
        {reward?.newCerts.map((c) => <p key={c.kind} className="qz-badge"><Award size={26} aria-hidden /><span>Chứng nhận mới: <b>{CERTS[c.kind].name}</b><small><Link to="/phan-thuong">Mở xem chứng nhận</Link></small></span></p>)}
        <div className="qz-row">{next ? <Link className="btn" to={`/bai/${lesson.id}/thuc-hanh/${next}`}>Sang Thực hành {next}</Link> : <Link className="btn" to={`/bai/${lesson.id}`}>Về bài học</Link>}
          <button className="btn quiet" onClick={onRestart} disabled={busy}>Làm lại từ đầu</button>{next && <Link className="btn quiet" to={`/bai/${lesson.id}`}>Về bài học</Link>}</div></div></section>
    <div className="qz-end-cols"><section className="panel"><h2>{wrong.length ? `${wrong.length} câu cần xem lại` : 'Không sai câu nào'}</h2>
      {wrong.length > 0 && <ul className="qz-wrong">{wrong.map((q, i) => { const a = quiz.answered[q.id]; return <li key={q.id}><details open={i === 0}><summary><span className="qz-no">Câu {quiz.questions.indexOf(q) + 1}</span><span>{q.prompt}</span><ChevronDown size={20} aria-hidden /></summary>
        <div className="qz-wrong-body">{q.code && q.kind !== 'blank' && <Code>{q.code}</Code>}{a && <><Answer q={q} draft={fromValue(q, a.value)} onChange={() => {}} result={a.result} /><p className="qz-why">{a.result.explain}</p></>}</div></details></li>; })}</ul>}
      <button className="btn quiet" onClick={onReview}>Xem lại cả {quiz.questions.length} câu</button></section>
      {tip && <aside className="qz-tip on-deep"><h2>Ôn tiếp bằng trò chơi</h2><p>{tip.why}</p><h3>{GAMES[tip.game].name}</h3><p>{GAMES[tip.game].blurb}</p><Link className="btn sun" to={`/bai/${lesson.id}/choi/${tip.game}`}>Chơi {GAMES[tip.game].name}</Link></aside>}</div>
  </main>;
}
