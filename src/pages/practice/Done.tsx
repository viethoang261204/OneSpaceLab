import { Link } from 'react-router-dom';
import { CERTS, GAMES } from '../../../shared/catalog.ts';
import type { LessonDetail, Reward, SubmissionInfo } from '../../../shared/types.ts';
import type { Task } from './Brief.tsx';
import { Confetti, Port } from '../../ui/kit.tsx';
import { Ro } from '../../ui/Ro.tsx';

export interface Outcome { submission: SubmissionInfo; reward: Reward }
export function Done({ lesson, tasks, outcome: { submission: s, reward }, skin, onClose }: { lesson: LessonDetail; tasks: Task[]; outcome: Outcome; skin: string; onClose: () => void }) {
  const full = s.passed === s.total, next = tasks.find((p) => p.id > s.task), game = lesson.games.find((g) => g.enabled);
  return <Port title={full ? 'Bài đã bay tới đích!' : 'Đã nộp bài'} onClose={onClose} width={560}>
    {full && <Confetti />}
    <div className="pr-done"><Ro mood={full ? 'cheer' : 'hi'} skin={skin} size={130} />
      <div><p className="pr-big"><b>{s.autoScore}</b> điểm</p><p>Đạt {s.passed}/{s.total} kiểm tra. {full ? 'Thầy cô sẽ xem và nhắn lại cho em.' : 'Em có thể sửa rồi nộp lại bao nhiêu lần cũng được.'}</p>
        <p className="pr-tags">{reward.stars > 0 && <span className="tag warn">+{reward.stars} sao, +{reward.coins} gem</span>}{reward.newCerts.map((c) => <Link key={c.kind} to="/phan-thuong" className="tag ok">Chứng nhận mới: {CERTS[c.kind].name}</Link>)}</p></div></div>
    <div className="pr-next">
      {!full && <button className="btn" onClick={onClose}>Sửa tiếp cho đạt hết</button>}
      {next && <Link className={full ? 'btn' : 'btn quiet'} to={`/bai/${lesson.id}/thuc-hanh/${next.id}`}>Sang thực hành {next.id}</Link>}
      {!next && game && <Link className={full ? 'btn' : 'btn quiet'} to={`/bai/${lesson.id}/choi/${game.id}`}>Chơi {GAMES[game.id].name}</Link>}
      <Link className="btn quiet" to={`/bai/${lesson.id}`}>Về bài học</Link>
    </div></Port>;
}
