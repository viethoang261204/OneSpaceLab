import { useEffect, useRef, useState } from 'react';
import type { FormEvent } from 'react';
import { useSearchParams } from 'react-router-dom';
import { ArrowLeft, Plus, Search, SendHorizontal } from 'lucide-react';
import type { FeedbackTicket } from '../../shared/types.ts';
import { api, fmtDate, useApi } from '../lib/api.ts';
import { useMe } from '../lib/session.tsx';
import { sfx } from '../lib/sound.ts';
import { ErrorBox, Loading, useToast } from '../ui/kit.tsx';
import { Ro } from '../ui/Ro.tsx';
import '../styles/feedback.css';

type Status = FeedbackTicket['status']; type Topic = FeedbackTicket['topic'];
const STATUS: Record<Status, { label: string; tag: string }> = { moi: { label: 'Mới gửi', tag: 'tag' }, 'dang-xu-ly': { label: 'Đang xử lý', tag: 'tag warn' }, 'da-xong': { label: 'Đã xong', tag: 'tag ok' } };
const TOPIC: Record<Topic, { label: string; hint: string }> = {
  'bai-hoc': { label: 'Bài học', hint: 'Bài số mấy, phần nào em chưa hiểu?' }, 'cham-diem': { label: 'Chấm điểm', hint: 'Bài nào, em nghĩ điểm chưa đúng ở chỗ nào?' },
  'loi-ky-thuat': { label: 'Lỗi kỹ thuật', hint: 'Em đang làm gì thì bị lỗi? Màn hình hiện chữ gì?' }, 'gop-y': { label: 'Ý tưởng', hint: 'Em muốn OneSpace Lab có thêm hay thay đổi điều gì?' },
};
const STATUSES = Object.keys(STATUS) as Status[], TOPICS = Object.keys(TOPIC) as Topic[];
/** Bỏ dấu để gõ "bai hoc" vẫn tìm ra "Bài học". */
const plain = (s: string) => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/đ/gi, 'd').toLowerCase();
const lastAt = (t: FeedbackTicket) => t.messages.at(-1)?.at ?? t.createdAt;

export default function Feedback() {
  const me = useMe(), staff = me.role !== 'student';
  const { data, error, loading, reload, setData } = useApi<FeedbackTicket[]>('/feedback');
  const [params, setParams] = useSearchParams(); const open = Number(params.get('id')) || 0, writing = !staff && params.has('moi');
  const [status, setStatus] = useState<Status | ''>(''), [q, setQ] = useState('');
  const drafts = useRef<Record<number, string>>({});
  useEffect(() => { addEventListener('focus', reload); return () => removeEventListener('focus', reload); }, [reload]);

  const waiting = (t: FeedbackTicket) => staff && t.status !== 'da-xong' && t.messages.at(-1)?.role === 'student';
  const found = data?.filter((t) => plain([t.title, t.author, t.className, TOPIC[t.topic].label, ...t.messages.map((m) => m.text)].join(' ')).includes(plain(q.trim())));
  const list = found?.filter((t) => !status || t.status === status).sort((a, b) => Number(waiting(b)) - Number(waiting(a)) || lastAt(b).localeCompare(lastAt(a)));
  const ticket = data?.find((t) => t.id === open);
  const put = (t: FeedbackTicket) => { const old = data ?? []; setData(old.some((x) => x.id === t.id) ? old.map((x) => x.id === t.id ? t : x) : [t, ...old]); };
  const nWait = data?.filter(waiting).length ?? 0;

  return <div className={'page fb' + (open || writing ? ' fb-in' : '')}>
    <header className="page-head"><div><h1>Góp ý</h1><p>{staff ? nWait ? `${nWait} góp ý đang chờ trả lời.` : data?.length ? 'Không còn góp ý nào chờ trả lời.' : 'Góp ý của học sinh sẽ hiện ở đây.' : 'Hỏi bài, báo lỗi hoặc gửi ý tưởng. Thầy cô sẽ trả lời em ngay tại đây.'}</p></div>
      {!staff && <button className="btn" onClick={() => setParams({ moi: '1' })}><Plus size={20} aria-hidden /> Viết góp ý</button>}</header>
    {error && <ErrorBox message={error} onRetry={reload} />}
    {loading && <Loading label="Đang tải góp ý" />}
    {data && <div className="fb-cols">
      <section className="fb-list" aria-label="Danh sách góp ý">
        {!!data.length && <>
          <label className="fb-search"><Search size={20} aria-hidden /><span className="sr">Tìm góp ý</span><input className="input" type="search" placeholder={staff ? 'Tìm theo tên, lớp, nội dung' : 'Tìm trong góp ý của em'} value={q} onChange={(e) => setQ(e.target.value)} /></label>
          <div className="fb-filter" role="group" aria-label="Lọc theo trạng thái">{(['', ...STATUSES] as const).map((s) => <button key={s} aria-pressed={status === s} onClick={() => setStatus(s)}>{s ? STATUS[s].label : 'Tất cả'} <span>{found!.filter((t) => !s || t.status === s).length}</span></button>)}</div>
        </>}
        <ul>{list!.map((t) => <li key={t.id}><button className="fb-item" aria-current={t.id === open || undefined} onClick={() => setParams({ id: String(t.id) })}>
          <b>{t.title}</b>{staff && <span className="fb-by">{t.author}{t.className && `, ${t.className}`}</span>}
          <span className="fb-snip">{t.messages.at(-1)?.text}</span>
          <span className="fb-meta"><span className={STATUS[t.status].tag}>{STATUS[t.status].label}</span>{waiting(t) && <span className="fb-wait">Chờ trả lời</span>}<time>{fmtDate(lastAt(t))}</time></span></button></li>)}</ul>
        {!!data.length && !list!.length && <div className="empty"><p>Không có góp ý nào khớp.</p><button className="btn quiet small" onClick={() => { setQ(''); setStatus(''); }}>Bỏ lọc</button></div>}
        {!data.length && <div className="empty"><p>{staff ? 'Chưa có học sinh nào gửi góp ý.' : 'Em chưa gửi góp ý nào.'}</p></div>}
      </section>
      <section className="fb-pane panel" aria-label={writing ? 'Viết góp ý' : 'Hội thoại'}>
        {(writing || open > 0) && <button className="fb-back" onClick={() => setParams({})}><ArrowLeft size={20} aria-hidden /> Danh sách góp ý</button>}
        {writing ? <NewTicket onDone={(t) => { put(t); setStatus(''); setQ(''); setParams({ id: String(t.id) }, { replace: true }); }} />
          : ticket ? <Thread key={ticket.id} t={ticket} staff={staff} put={put} drafts={drafts.current} />
            : <div className="empty fb-none"><Ro mood={open ? 'sad' : 'hi'} size={110} skin={me.skin} /><p>{open ? 'Không tìm thấy góp ý này. Chọn góp ý khác trong danh sách.' : data.length ? 'Chọn một góp ý để xem hội thoại.' : staff ? 'Khi học sinh gửi góp ý, thầy cô trả lời ở khung này.' : 'Có chỗ nào chưa hiểu hoặc chưa vui? Viết cho thầy cô nhé.'}</p></div>}
      </section>
    </div>}
  </div>;
}

function NewTicket({ onDone }: { onDone: (t: FeedbackTicket) => void }) {
  const toast = useToast(); const [topic, setTopic] = useState<Topic>('bai-hoc'), [title, setTitle] = useState(''), [text, setText] = useState(''), [busy, setBusy] = useState(false), [error, setError] = useState('');
  const send = async (e: FormEvent) => {
    e.preventDefault(); if (!title.trim() || !text.trim()) return setError(!title.trim() ? 'Em thêm tiêu đề để thầy cô biết chuyện gì nhé.' : 'Em viết thêm nội dung rồi gửi nhé.');
    setBusy(true); setError('');
    try { const t = await api<FeedbackTicket>('/feedback', { body: { topic, title, text } }); sfx('launch'); toast('Đã gửi góp ý.'); onDone(t); } catch (x) { setError((x as Error).message); setBusy(false); }
  };
  return <form className="fb-new" onSubmit={(e) => void send(e)} noValidate>
    <h2>Viết góp ý</h2>
    <fieldset><legend>Em muốn nói về</legend><div className="fb-topics">{TOPICS.map((k) => <label key={k}><input type="radio" name="topic" checked={topic === k} onChange={() => setTopic(k)} /><span>{TOPIC[k].label}</span></label>)}</div></fieldset>
    <label className="field"><span>Tiêu đề</span><input className="input" maxLength={120} value={title} onChange={(e) => { setTitle(e.target.value); setError(''); }} autoFocus /></label>
    <label className="field"><span>Nội dung</span><textarea className="input" rows={6} maxLength={2000} value={text} onChange={(e) => { setText(e.target.value); setError(''); }} placeholder={TOPIC[topic].hint} /></label>
    {error && <p className="error-box" role="alert">{error}</p>}
    <button className="btn" disabled={busy}><SendHorizontal size={20} aria-hidden /> {busy ? 'Đang gửi…' : 'Gửi góp ý'}</button>
  </form>;
}

function Thread({ t, staff, put, drafts }: { t: FeedbackTicket; staff: boolean; put: (t: FeedbackTicket) => void; drafts: Record<number, string> }) {
  const me = useMe(), toast = useToast(); const [text, setText] = useState(drafts[t.id] ?? ''), [busy, setBusy] = useState(false), [error, setError] = useState('');
  const log = useRef<HTMLOListElement>(null), head = useRef<HTMLHeadingElement>(null);
  useEffect(() => { head.current?.focus({ preventScroll: true }); if (matchMedia('(max-width: 860px)').matches) scrollTo(0, 0); }, []);
  useEffect(() => { log.current?.scrollTo(0, log.current.scrollHeight); }, [t.messages.length]);
  const write = (s: string) => { drafts[t.id] = s; setText(s); };
  const run = async (path: string, body: unknown, ok: () => void) => { setBusy(true); setError(''); try { put(await api<FeedbackTicket>(`/feedback/${t.id}/${path}`, { body })); ok(); } catch (e) { setError((e as Error).message); } setBusy(false); };
  const send = () => { if (text.trim() && !busy) void run('reply', { text }, () => { write(''); sfx('tap'); }); };
  return <div className="fb-thread">
    <header><div><h2 ref={head} tabIndex={-1}>{t.title}</h2><p>{TOPIC[t.topic].label}{staff && `, ${t.author}${t.className ? ` (${t.className})` : ''}`}, gửi {fmtDate(t.createdAt)}</p></div>
      {staff ? <div className="fb-status" role="group" aria-label="Trạng thái">{STATUSES.map((s) => <button key={s} className={s} aria-pressed={t.status === s} disabled={busy} onClick={() => t.status !== s && void run('status', { status: s }, () => toast(`Đã chuyển sang “${STATUS[s].label}”.`))}>{STATUS[s].label}</button>)}</div>
        : <span className={STATUS[t.status].tag}>{STATUS[t.status].label}</span>}</header>
    <ol className="fb-log" ref={log} tabIndex={0} aria-label="Tin nhắn">{t.messages.map((m, i) => { const mine = m.role === me.role && (!staff || m.author === me.name); return <li key={i} className={mine ? 'mine' : ''}>
      <span className="fb-name">{mine && !staff ? 'Em' : m.author}{m.role !== 'student' && !mine && <span className="fb-role">{m.role === 'admin' ? 'Quản trị' : 'Giảng viên'}</span>}<time>{fmtDate(m.at)}</time></span><p>{m.text}</p></li>; })}</ol>
    {!staff && t.status === 'da-xong' && <p className="fb-done">Góp ý này đã xong. Nếu vẫn cần giúp, em gửi góp ý mới hoặc nhắn tiếp ở dưới.</p>}
    <form className="fb-reply" onSubmit={(e) => { e.preventDefault(); send(); }}>
      <label><span className="sr">Trả lời</span><textarea className="input" rows={2} maxLength={2000} value={text} onChange={(e) => write(e.target.value)} onKeyDown={(e) => { if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) { e.preventDefault(); send(); } }} placeholder={staff ? 'Viết câu trả lời cho học sinh' : 'Nhắn thêm cho thầy cô'} /></label>
      <button className="btn" disabled={busy || !text.trim()}><SendHorizontal size={20} aria-hidden /> Gửi</button>
    </form>
    {error && <p className="error-box" role="alert">{error}</p>}
  </div>;
}
