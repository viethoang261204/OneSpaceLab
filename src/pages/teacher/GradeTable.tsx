import { useMemo, useRef, useState } from 'react';
import type { KeyboardEvent, ReactNode } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { ArrowDown, ArrowUp, Search, TriangleAlert } from 'lucide-react';
import type { GradebookCell, GradebookRow } from '../../../shared/types.ts';
import { fmtDate } from '../../lib/api.ts';
import { Planet } from '../../ui/Planet.tsx';
import { Ro } from '../../ui/Ro.tsx';
import { ago, attention, band, byName, daysSince, lessonStats, mean, plain, reviewUrl, rowAvg } from './data.ts';
import type { Gradebook } from './data.ts';

const describe = (c: GradebookCell) => c.score == null ? 'chưa làm' : `${c.score} điểm. Ôn tập ${c.quiz ?? 'chưa xong'}, Thực hành 1 ${c.th1 ?? 'chưa nộp'}, Thực hành 2 ${c.th2 ?? 'chưa nộp'}${c.pending ? `. ${c.pending} bài chờ chấm` : ''}`;
const FIRST = 6;

export function GradeTable({ g, params, set }: { g: Gradebook; params: URLSearchParams; set: (n: Record<string, string | null>) => void }) {
  const loc = useLocation(), from = { from: loc.pathname + loc.search };
  const q = params.get('tim') ?? '', [key, dir] = (params.get('xep') ?? 'ten').split('.'), down = dir === 'giam';
  const stats = useMemo(() => lessonStats(g), [g]), watch = useMemo(() => attention(g), [g]);
  const [all, setAll] = useState(false), [spot, setSpot] = useState<number | null>(null), [at, setAt] = useState<[number, number]>([0, 0]);
  const body = useRef<HTMLTableSectionElement>(null);

  const val = (r: GradebookRow) => key === 'tb' ? rowAvg(r) : key === 'cuoi' ? (r.lastActive ? Date.parse(r.lastActive) : null) : r.lessons[Number(key.slice(3))]?.score ?? null;
  const rows = g.rows.filter((r) => plain(r.name + ' ' + r.username).includes(plain(q.trim()))).sort((a, b) => {
    if (key === 'ten') return down ? byName(b, a) : byName(a, b);
    const x = val(a), y = val(b); if (x === y) return byName(a, b); if (x == null) return 1; if (y == null) return -1; return down ? y - x : x - y; // chưa có điểm luôn nằm cuối
  });
  const weak = stats.filter((s) => s.weak).sort((a, b) => a.avg! - b.avg!);
  const lowest = weak.length ? null : stats.filter((s) => s.avg != null && s.done >= 3).sort((a, b) => a.avg! - b.avg!)[0];
  // Cả bảng chỉ chiếm một điểm dừng Tab; phím mũi tên đi giữa các ô.
  const cur: [number, number] = [Math.min(at[0], Math.max(0, rows.length - 1)), at[1]];
  const move = (e: KeyboardEvent) => {
    const d = ({ ArrowUp: [-1, 0], ArrowDown: [1, 0], ArrowLeft: [0, -1], ArrowRight: [0, 1] } as Record<string, [number, number]>)[e.key]; if (!d || e.ctrlKey || e.altKey || e.metaKey) return;
    const r = cur[0] + d[0], c = cur[1] + d[1]; if (r < 0 || c < 0 || r >= rows.length || c >= g.lessons.length) return;
    e.preventDefault(); setAt([r, c]); body.current?.querySelector<HTMLElement>(`[data-at="${r}-${c}"]`)?.focus();
  };
  const show = (id: number) => { set({ tim: null }); setSpot(id); requestAnimationFrame(() => body.current?.querySelector(`[data-row="${id}"]`)?.scrollIntoView({ block: 'center', behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' })); };
  const sortBtn = (k: string, label: string, children: ReactNode, first: 'tang' | 'giam' = 'giam') => {
    const on = key === k; return <button className="gv-sort" title={`Xếp theo ${label}`} aria-label={`Xếp theo ${label}`} onClick={() => set({ xep: `${k}.${on ? (down ? 'tang' : 'giam') : first}` })}>{children}{on && (down ? <ArrowDown size={15} aria-hidden /> : <ArrowUp size={15} aria-hidden />)}</button>;
  };
  const sorted = (k: string) => key !== k ? undefined : down ? 'descending' as const : 'ascending' as const;

  if (!g.rows.length) return <div className="panel empty"><Ro mood="sleep" /><h2>Lớp chưa có học sinh</h2><p>Quản trị viên thêm học sinh vào lớp thì điểm sẽ hiện ở đây.</p></div>;
  return <div className="gv-cols">
    <section className="gv-book" aria-label="Sổ điểm">
      <div className="gv-bar">
        <label className="gv-search"><Search size={20} aria-hidden /><span className="sr">Tìm học sinh</span><input className="input" type="search" placeholder="Tìm học sinh" value={q} onChange={(e) => set({ tim: e.target.value || null })} /></label>
        <ul className="gv-legend" aria-label="Màu theo điểm">{[['Dưới 50', 1], ['50', 2], ['65', 3], ['80', 4], ['90 trở lên', 5]].map(([t, b]) => <li key={b} className={'gv-b' + b}>{t}</li>)}<li className="gv-key"><i className="gv-dot">1</i> chờ chấm</li></ul>
      </div>
      <div className="gv-scroll">
        <table className="gv-table">
          <caption className="sr">Điểm trung bình từng bài của mỗi học sinh. Bấm một ô để xem và chấm bài. Dùng phím mũi tên để đi giữa các ô.</caption>
          <thead>
            <tr><th scope="col" className="gv-name" aria-sort={sorted('ten')}>{sortBtn('ten', 'tên', 'Học sinh', 'tang')}</th><th scope="col" aria-sort={sorted('tb')}>{sortBtn('tb', 'điểm trung bình', 'TB')}</th>
              {g.lessons.map((l) => <th key={l.id} scope="col" aria-sort={sorted('bai' + l.id)} title={`Bài ${l.id}: ${l.title}`}>{sortBtn('bai' + l.id, `điểm bài ${l.id}, ${l.title}`, <><Planet id={l.id} size={24} /> {l.id}</>)}</th>)}
              <th scope="col" className="gv-last" aria-sort={sorted('cuoi')}>{sortBtn('cuoi', 'lần học cuối', 'Học cuối')}</th></tr>
            <tr className="gv-sum"><th scope="row" className="gv-name">Trung bình lớp</th><td><b>{mean(g.rows.map(rowAvg)) ?? '–'}</b></td>
              {stats.map((s) => <td key={s.id} className={s.weak ? 'gv-weak' : ''} title={`${s.done}/${g.rows.length} em đã làm`}><b>{s.avg ?? '–'}</b><small>{s.done}/{g.rows.length}</small></td>)}
              <td className="gv-last"><small>số em đã làm</small></td></tr>
          </thead>
          <tbody ref={body} onKeyDown={move}>
            {rows.map((r, i) => { const avg = rowAvg(r), away = r.lastActive ? daysSince(r.lastActive) : 99; return <tr key={r.id} data-row={r.id} className={spot === r.id ? 'gv-spot' : ''}>
              <th scope="row" className="gv-name" title={`${r.name} (${r.username})`}>{r.name}</th><td><b>{avg ?? '–'}</b></td>
              {g.lessons.map((l, j) => { const c = r.lessons[l.id] ?? { score: null, quiz: null, th1: null, th2: null, pending: 0 }; const text = `Bài ${l.id}: ${describe(c)}`; return <td key={l.id}>
                <Link to={reviewUrl(r.id, l.id)} state={from} className={'gv-cell ' + (c.score == null ? 'gv-none' : 'gv-b' + band(c.score))} data-at={`${i}-${j}`} tabIndex={i === cur[0] && j === cur[1] ? 0 : -1} onFocus={() => setAt([i, j])} title={text} aria-label={`${r.name}, ${text}`}>{c.score ?? '–'}{c.pending > 0 && <i className="gv-dot">{c.pending}</i>}</Link></td>; })}
              <td className={'gv-last' + (away >= 7 ? ' gv-away' : '')} title={fmtDate(r.lastActive)}>{ago(r.lastActive)}</td></tr>; })}
            {!rows.length && <tr><td colSpan={g.lessons.length + 3} className="gv-nobody">Không có em nào tên “{q.trim()}”. <button className="btn quiet small" onClick={() => set({ tim: null })}>Xem cả lớp</button></td></tr>}
          </tbody>
        </table>
      </div>
    </section>
    <aside className="gv-side">
      {lowest && <section aria-labelledby="gv-low-h"><h2 id="gv-low-h">Bài thấp điểm nhất</h2><div className="gv-note"><Planet id={lowest.id} size={38} /><div><b>Bài {lowest.id}: {lowest.title}</b><p>Trung bình {lowest.avg}{lowest.weakPart && `, thấp nhất ở ${lowest.weakPart.name} (${lowest.weakPart.avg})`}</p></div></div></section>}
      {weak.length > 0 && <section aria-labelledby="gv-weak-h"><h2 id="gv-weak-h">Bài cả lớp còn yếu</h2>
        <ul>{weak.slice(0, 3).map((s) => <li key={s.id} className="gv-note"><Planet id={s.id} size={38} /><div><b>Bài {s.id}: {s.title}</b><p>Trung bình {s.avg}{s.weakPart && `, thấp nhất ở ${s.weakPart.name} (${s.weakPart.avg})`}</p></div></li>)}</ul></section>}
      <section aria-labelledby="gv-watch-h"><h2 id="gv-watch-h">Em cần để ý {watch.length > 0 && <span className="tag bad">{watch.length}</span>}</h2>
        {watch.length ? <ul>{(all ? watch : watch.slice(0, FIRST)).map((w) => <li key={w.row.id} className="gv-note"><TriangleAlert size={20} aria-hidden /><div><button className="gv-who" onClick={() => show(w.row.id)} title="Chỉ em này trong sổ điểm">{w.row.name}</button>{w.reasons.map((x) => <p key={x}>{x}</p>)}{w.lesson && <Link to={reviewUrl(w.row.id, w.lesson)} state={from}>Xem Bài {w.lesson}</Link>}</div></li>)}</ul> : <p className="gv-good">Cả lớp học đều và điểm ổn. Chưa có em nào cần nhắc.</p>}
        {watch.length > FIRST && <button className="btn quiet small" onClick={() => setAll(!all)}>{all ? 'Thu gọn' : `Xem thêm ${watch.length - FIRST} em`}</button>}</section>
    </aside>
  </div>;
}
