import type { AnswerValue } from '../../../shared/types.ts';
import { GAMES } from '../../../shared/catalog.ts';
import { Code, ScoreTag, Stars } from '../../ui/kit.tsx';
import type { ReviewData } from './data.ts';

/** Câu chọn đáp án chỉ lưu vị trí, nên hiện chữ cái A, B, C, D theo đúng thứ tự học sinh thấy. */
function Answer({ v, other }: { v: AnswerValue; other?: AnswerValue }) {
  if (typeof v === 'number') return <>Đáp án {String.fromCharCode(65 + v)}</>;
  if (typeof v === 'boolean') return <>{v ? 'Đúng' : 'Sai'}</>;
  if (typeof v === 'string') return <pre>{v || '(để trống)'}</pre>;
  return <ol>{v.map((x, i) => <li key={i} className={Array.isArray(other) && other[i] !== x ? 'gv-off' : ''}><pre>{x || '(để trống)'}</pre></li>)}</ol>;
}
export function QuizGames({ data }: { data: ReviewData }) {
  const { quiz, games } = data;
  return <div className="gv-quizgames">
    <section className="panel" aria-labelledby="gv-quiz-h"><div className="gv-row"><h2 id="gv-quiz-h">Câu ôn tập làm sai</h2>{quiz && (quiz.finished ? <ScoreTag value={quiz.score} /> : <span className="tag warn">Đang làm dở</span>)}</div>
      {!quiz ? <p className="gv-soft">Em chưa làm ôn tập bài này.</p> : !quiz.wrong.length ? <p className="gv-soft">{quiz.finished ? 'Em trả lời đúng tất cả các câu.' : 'Các câu đã làm đều đúng.'}</p>
        : <ol className="gv-wrong">{quiz.wrong.map((w, i) => <li key={i}><h3>{w.prompt}</h3>{w.code && <Code>{w.code}</Code>}<dl><div className="no"><dt>Em trả lời</dt><dd><Answer v={w.value} other={w.solution} /></dd></div><div className="ok"><dt>Đáp án đúng</dt><dd><Answer v={w.solution} /></dd></div></dl></li>)}</ol>}</section>
    <section className="panel" aria-labelledby="gv-game-h"><h2 id="gv-game-h">Trò chơi</h2>
      {games.length ? <ul className="gv-games">{games.map((g) => <li key={g.gameId}><div><b>{GAMES[g.gameId]?.name ?? g.gameId}</b><small>Luyện: {GAMES[g.gameId]?.skill.toLowerCase()}. Đã chơi {g.plays} lần</small></div><Stars n={g.stars} /><b className="gv-best">{g.best}</b></li>)}</ul> : <p className="gv-soft">Em chưa chơi trò nào của bài này.</p>}</section>
  </div>;
}
