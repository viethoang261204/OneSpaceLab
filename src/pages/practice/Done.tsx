import { Link } from 'react-router-dom';
import { badgeText, GAMES } from '../../../shared/catalog.ts';
import type { LessonDetail, Reward, SubmissionInfo } from '../../../shared/types.ts';
import type { Task } from './Brief.tsx';
import { Confetti, Port } from '../../ui/kit.tsx';
import { Ro } from '../../ui/Ro.tsx';

export interface Outcome { submission: SubmissionInfo; reward: Reward }
export function Done({ lesson, tasks, outcome: { submission: s, reward }, skin, onClose }: { lesson: LessonDetail; tasks: Task[]; outcome: Outcome; skin: string; onClose: () => void }) {
  const next = tasks.find((p) => p.id > s.task), game = lesson.games.find((g) => g.enabled);
  return <Port title="Bài đã bay tới đích!" onClose={onClose} width={560}>
    <Confetti />
    <div className="pr-done"><Ro mood="cheer" skin={skin} size={130} />
      <div><p className="pr-big"><b>{s.score}</b> điểm</p><p>Đạt cả {s.total} kiểm tra. Máy đã chấm xong, phần này của em hoàn thành.</p>
        <p className="pr-tags">{reward.stars > 0 && <span className="tag warn">+{reward.stars} sao, +{reward.coins} gem</span>}{reward.newBadges.map((b) => <Link key={b} to="/phan-thuong" className="tag ok">Huy hiệu mới: {badgeText(b)}</Link>)}</p></div></div>
    <div className="pr-next">
      {next && <Link className="btn" to={`/bai/${lesson.id}/thuc-hanh/${next.id}`}>Sang thực hành {next.id}</Link>}
      {!next && game && <Link className="btn" to={`/bai/${lesson.id}/choi/${game.id}`}>Chơi {GAMES[game.id].name}</Link>}
      <Link className="btn quiet" to={`/bai/${lesson.id}`}>Về bài học</Link>
    </div></Port>;
}
