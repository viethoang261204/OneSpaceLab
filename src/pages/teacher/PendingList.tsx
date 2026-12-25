import { Link, useLocation } from 'react-router-dom';
import { ListChecks } from 'lucide-react';
import type { PendingItem } from '../../../shared/types.ts';
import { fmtDate } from '../../lib/api.ts';
import { ScoreTag } from '../../ui/kit.tsx';
import { Planet } from '../../ui/Planet.tsx';
import { Ro } from '../../ui/Ro.tsx';
import { daysSince, pendingOrder, reviewUrl, waited } from './data.ts';

export function PendingList({ items, className, manyClasses, all, setAll, lessons }: { items: PendingItem[]; className: string; manyClasses: boolean; all: boolean; setAll: (v: boolean) => void; lessons?: { id: number; title: string }[] }) {
  const loc = useLocation(), state = { from: loc.pathname + loc.search };
  const list = items.filter((p) => all || p.className === className).sort(pendingOrder), others = items.length - items.filter((p) => p.className === className).length;
  const to = (p: PendingItem) => reviewUrl(p.studentId, p.lessonId, { phan: p.task, hang: all ? 'moi-lop' : undefined });
  const title = (id: number) => lessons?.find((l) => l.id === id)?.title;
  return <section className="gv-wait" aria-label="Bài chờ chấm">
    <div className="gv-bar">
      <p>{list.length ? <><b>{list.length} bài</b>{items.length >= 200 && ' (đang hiện 200 bài cũ nhất)'}, bài nộp lâu nhất ở trên cùng.</> : 'Không còn bài nào chờ.'}</p>
      {manyClasses && <label className="gv-all"><input type="checkbox" className="switch" checked={all} onChange={(e) => setAll(e.target.checked)} /> Gồm cả lớp khác</label>}
      {list.length > 0 && <Link className="btn" to={to(list[0])} state={state}><ListChecks size={20} aria-hidden /> Chấm lần lượt</Link>}
    </div>
    {list.length ? <ul className="gv-queue">{list.map((p) => <li key={p.submissionId}><Link to={to(p)} state={state}>
      <Planet id={p.lessonId} size={40} />
      <span className="gv-q-who"><b>{p.student}</b>{all && <small>{p.className}</small>}</span>
      <span className="gv-q-what">Bài {p.lessonId}, Thực hành {p.task}{title(p.lessonId) && <small>{title(p.lessonId)}</small>}</span>
      <span className="gv-q-auto">Máy chấm <ScoreTag value={p.autoScore} /></span>
      <span className={'gv-q-at' + (daysSince(p.at) >= 3 ? ' gv-away' : '')} title={fmtDate(p.at)}>{waited(p.at) === 'Vừa nộp' ? 'Vừa nộp' : `Chờ ${waited(p.at)}`}</span>
    </Link></li>)}</ul>
      : <div className="panel empty"><Ro mood="cheer" /><h2>Đã chấm hết</h2><p>{others && !all ? `${className} không còn bài chờ. Lớp khác còn ${others} bài.` : 'Có bài mới nộp thì sẽ hiện ở đây.'}</p>{others > 0 && !all && <button className="btn quiet" onClick={() => setAll(true)}>Xem bài của lớp khác</button>}</div>}
  </section>;
}
