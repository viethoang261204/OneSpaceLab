import { useEffect, useRef, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ChevronLeft, MessageSquareText, Send } from 'lucide-react';
import { COURSES } from '../../shared/catalog.ts';
import type { ProjectInfo, ProjectSlot } from '../../shared/types.ts';
import { api, fmtDate, useApi } from '../lib/api.ts';
import { Code, ErrorBox, Loading, useToast } from '../ui/kit.tsx';
import { Editor } from './practice/Editor.tsx';
import { useRunner } from './practice/useRunner.ts';
import { ProductLink, ProjectRun, StatusTag } from './project/parts.tsx';

/** Trang làm dự án của một khóa. Chờ duyệt hoặc đã duyệt thì chỉ xem và chạy thử. */
export default function Project() {
  const id = Number(useParams().course), { data, error, reload, setData } = useApi<ProjectSlot[]>('/projects'), s = data?.find((x) => x.courseId === id);
  if (!data) return error ? <div className="page"><ErrorBox message={error} onRetry={reload} /></div> : <Loading label="Đang tải dự án" />;
  const set = (n: ProjectSlot) => setData(data.map((x) => x.courseId === id ? n : x)), p = s?.project, edit = s?.open && (!p || p.status === 'nhap' || p.status === 'can-sua');
  return <div className="page da"><header className="page-head"><div><Link className="da-back" to="/du-an"><ChevronLeft size={18} aria-hidden />Dự án của tôi</Link>
    <h1>{edit || !p ? 'Dự án cuối khóa' : p.title}</h1><p className="da-sub">{s?.courseName ?? 'Không có khóa này'}{p && <StatusTag status={p.status} />}</p></div></header>
    {p?.note && p.status !== 'cho-duyet' && <aside className={'da-note ' + p.status}><MessageSquareText size={24} aria-hidden /><div><b>{p.reviewer ?? 'Thầy cô'} nhắn em</b><p>{p.note}</p></div></aside>}
    {!s || (!edit && !p) ? <p>Phần dự án của khóa này chưa mở với em.</p> : edit ? <Work key={id} s={s} set={set} /> : <Look p={p!} set={set} course={id} />}
  </div>;
}

type Draft = Pick<ProjectInfo, 'title' | 'summary' | 'code' | 'link'>;
function Work({ s, set }: { s: ProjectSlot; set: (s: ProjectSlot) => void }) {
  const p = s.project, path = `/projects/${s.courseId}`, [f, setF] = useState<Draft>({ title: p?.title ?? '', summary: p?.summary ?? '', code: p?.code ?? '', link: p?.link ?? '' });
  const [state, setState] = useState<'saved' | 'saving' | 'bad'>('saved'), [err, setErr] = useState(''), [busy, setBusy] = useState(false), [jump, setJump] = useState(0), r = useRunner(), toast = useToast();
  const cur = useRef(f), dirty = useRef(false), line = useRef<Promise<unknown>>(Promise.resolve()), python = COURSES.find((c) => c.id === s.courseId)?.subject === 'python';
  const put = (k: keyof Draft, v: string) => { cur.current = { ...cur.current, [k]: v }; dirty.current = true; setF(cur.current); setErr(''); setState('saving'); };
  // Mỗi lần chỉ gửi một bản để bản cũ không ghi đè bản mới.
  const save = () => line.current = line.current.then(async () => { if (!dirty.current) return; dirty.current = false; try { await api(path, { method: 'PUT', body: cur.current }); if (!dirty.current) setState('saved'); } catch (e) { dirty.current = true; setState('bad'); setErr((e as Error).message); } });
  useEffect(() => { if (!dirty.current || busy) return; const t = setTimeout(() => void save(), 1200); return () => clearTimeout(t); }, [f, busy]); // eslint-disable-line
  useEffect(() => { const w = (e: BeforeUnloadEvent) => { if (dirty.current) e.preventDefault(); }; addEventListener('beforeunload', w); return () => { removeEventListener('beforeunload', w); void save(); }; }, []); // eslint-disable-line
  const send = async () => {
    setBusy(true); setErr(''); await line.current;
    try { const n = await api<ProjectSlot>(path + '/submit', { body: cur.current }); dirty.current = false; set(n); scrollTo(0, 0); toast('Đã nộp dự án.'); } catch (e) { setErr((e as Error).message); setBusy(false); }
  };
  const bad = r.run.phase === 'done' && r.run.code === f.code ? r.run.error?.line ?? null : null;
  return <>
    <div className="da-head"><label className="field"><span>Tên dự án</span><input className="input" value={f.title} maxLength={80} onChange={(e) => put('title', e.target.value)} /></label>
      <span role="status">{state === 'saving' ? 'Đang lưu' : state === 'bad' ? 'Chưa lưu được' : p ? 'Đã lưu' : ''}</span>
      {state === 'bad' && <button className="btn quiet" onClick={() => { setErr(''); setState('saving'); void save(); }}>Lưu lại</button>}
      <button className="btn" disabled={busy} onClick={() => void send()}><Send size={20} aria-hidden />{busy ? 'Đang nộp' : p?.status === 'can-sua' ? 'Nộp lại' : 'Nộp dự án'}</button></div>
    {err && <p className="error-box" role="alert">{err}</p>}
    {!python && <section className="panel da-form" aria-label="Giới thiệu dự án">
      <label className="field"><span>Đường dẫn tới sản phẩm</span><input className="input" type="url" inputMode="url" value={f.link} maxLength={500} placeholder="https://" onChange={(e) => put('link', e.target.value)} /></label>
      <label className="field"><span>Giới thiệu sản phẩm</span><textarea className="input" rows={4} value={f.summary} maxLength={1500} onChange={(e) => put('summary', e.target.value)} /></label>
    </section>}
    {python && <div className="da-lab big"><section className="da-code on-deep" aria-label="Code của dự án"><div className="da-bar"><b>du_an.py</b><small id="da-keys" className="sr"><kbd>Ctrl</kbd>+<kbd>Enter</kbd> chạy. Bấm <kbd>Esc</kbd> rồi <kbd>Tab</kbd> để ra khỏi ô code.</small></div>
      <div className="pr-edit"><Editor value={f.code} onChange={(v) => put('code', v)} mark={{ line: bad, jump }} label="Ô viết code dự án" describedBy="da-keys" /></div></section>
      <ProjectRun r={r} code={f.code} onJump={() => setJump((n) => n + 1)} /></div>}
  </>;
}

function Look({ p, course, set }: { p: ProjectInfo; course: number; set: (s: ProjectSlot) => void }) {
  const [busy, setBusy] = useState(false), r = useRunner(), toast = useToast();
  const back = async () => { setBusy(true); try { set(await api<ProjectSlot>(`/projects/${course}/withdraw`, { body: {} })); } catch (e) { toast((e as Error).message, 'bad'); setBusy(false); } };
  return <>
    {p.status === 'cho-duyet' && <aside className="da-note"><div><b>Thầy cô đang xem dự án của em</b><p>Gửi lúc {fmtDate(p.submittedAt)}</p></div><button className="btn quiet" disabled={busy} onClick={() => void back()}>Rút lại để sửa</button></aside>}
    {(p.summary || p.link) && <section className="panel da-form">{p.summary && <p className="da-text">{p.summary}</p>}{p.link && <p><b>Đường dẫn:</b> <ProductLink link={p.link} /></p>}</section>}
    {p.code.trim() && <div className="da-lab"><Code className="da-read">{p.code}</Code><ProjectRun r={r} code={p.code} /></div>}
  </>;
}
