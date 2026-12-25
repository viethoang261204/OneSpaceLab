import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Download, Lock, Printer, Star } from 'lucide-react';
import type { Certificate, LeaderRow, Me } from '../../shared/types.ts';
import { CERTS } from '../../shared/catalog.ts';
import { useApi } from '../lib/api.ts';
import { CertArt, savePng, printPng } from '../lib/certificate.tsx';
import { useMe } from '../lib/session.tsx';
import { art, Face, Hero, Ship } from '../ui/Hero.tsx';
import { ErrorBox, Port, useToast } from '../ui/kit.tsx';
import '../styles/rewards.css';

const SunStar = ({ size = 20 }: { size?: number }) => <Star size={size} fill="#FFD36E" color="#D99A1C" aria-hidden />;

export default function Rewards() {
  const me = useMe();
  return <div className="page rw">
    <header className="page-head"><h1>Phần thưởng</h1></header>
    {me.role === 'student' && <Certs me={me} />}
    <Leaders me={me} />
  </div>;
}

/* ---------- Chứng nhận ---------- */
function Certs({ me }: { me: Me }) {
  const { data, error, loading, reload } = useApi<Certificate[]>('/certificates'), [open, setOpen] = useState<Certificate | null>(null);
  const courses = [...new Set(data?.map((c) => c.course))];
  return <>{error && <ErrorBox message={error} onRetry={reload} />}{loading && <p role="status" className="rw-wait">Đang mở tủ chứng nhận…</p>}
    {courses.map((id) => { const list = data!.filter((c) => c.course === id), next = list.find((c) => !c.at); return <section key={id} className="rw-certs" aria-labelledby={'rw-c-' + id}>
      <h2 id={'rw-c-' + id}>Chứng nhận {list[0].courseName}</h2>
      <p>{next ? `Học xong thêm ${next.need - next.done} bài để nhận chứng nhận ${CERTS[next.kind].name}.` : 'Em đã nhận đủ chứng nhận của khóa này. Bấm vào để tải về hoặc in ra.'}</p>
      <ul>{list.map((c) => <li key={c.kind}>{c.at
        ? <button onClick={() => setOpen(c)} aria-label={`Mở chứng nhận ${CERTS[c.kind].name}`}><CertArt c={c} name={me.name} /></button>
        : <div className="rw-shut"><img src={art('khung-' + c.kind)} alt="" loading="lazy" /><span><Lock size={24} aria-hidden /><b>{c.done}/{c.need} bài</b></span></div>}
        <h3>{CERTS[c.kind].name}</h3><small>{c.at ? `Nhận ngày ${new Date(c.at).toLocaleDateString('vi-VN')}` : `Học xong ${c.need} bài, đủ ôn tập và hai bài thực hành`}</small></li>)}</ul></section>; })}
    {open && <View c={open} name={me.name} onClose={() => setOpen(null)} />}</>;
}
function View({ c, name, onClose }: { c: Certificate; name: string; onClose: () => void }) {
  const toast = useToast(), [busy, setBusy] = useState(false);
  const run = async (f: typeof savePng) => { setBusy(true); try { await f(c, name); } catch { toast('Chưa tạo được hình. Em thử lại nhé.', 'bad'); } finally { setBusy(false); } };
  return <Port title={`Chứng nhận ${CERTS[c.kind].name}`} onClose={onClose} width={980}><CertArt c={c} name={name} />
    <div className="rw-act"><button className="btn" disabled={busy} onClick={() => void run(savePng)}><Download size={20} aria-hidden />Tải hình về</button><button className="btn quiet" disabled={busy} onClick={() => void run(printPng)}><Printer size={20} aria-hidden />In ra giấy</button></div></Port>;
}

/* ---------- Bảng xếp hạng ---------- */
const TOP = 5, short = (name: string) => name.trim().split(/\s+/).slice(-2).join(' ');
function Leaders({ me }: { me: Me }) {
  const hasClass = me.role === 'student' && !!me.className;
  const [scope, setScope] = useState<'class' | 'all'>(hasClass ? 'class' : 'all'), [all, setAll] = useState(false);
  const { data, error, reload } = useApi<LeaderRow[]>('/leaderboard?scope=' + scope);
  const rows = data?.map((r) => ({ ...r, rank: data.findIndex((x) => x.stars === r.stars) + 1 }));
  const mine = rows?.findIndex((r) => r.me) ?? -1, list = all ? rows : rows?.slice(0, TOP), top = rows?.filter((r) => r.stars).slice(0, 3) ?? [];
  const row = (r: NonNullable<typeof rows>[number]) => <li key={r.id} className={r.me ? 'me' : ''} aria-current={r.me || undefined}>
    <span className={'rw-rank r' + (r.stars ? r.rank : 0)}>{r.rank}</span><span className="rw-face">{r.look.gender ? <Face look={r.look} size={46} /> : <Ship look={r.look} size={30} />}</span>
    <span className="rw-who"><b>{r.name}{r.me && ' (em)'}</b>{scope === 'all' && r.className && <small>{r.className}</small>}</span>
    <span className="rw-pts">{r.stars}<SunStar size={18} /><span className="sr"> sao</span></span></li>;
  return <section className="rw-board on-deep" aria-labelledby="rw-board-h">
    <div className="rw-side"><div className="rw-podium"><img src={art('buc')} alt="" width={1280} height={853} />
      {top.map((r, i) => <div key={r.id} className={'rw-stand s' + (i + 1)}>{r.look.gender ? <Hero look={r.look} /> : <Ship look={r.look} />}<p><b>{short(r.name)}</b><span>{r.stars} <SunStar size={16} /><span className="sr">sao</span></span></p></div>)}</div>
      {me.role === 'student' && <p className="rw-wait">Xếp theo số sao. Mua đồ chỉ trừ gem, không trừ sao. <Link to="/nhan-vat">Thay đồ cho nhân vật</Link></p>}</div>
    <div className="rw-list"><div className="rw-head"><h2 id="rw-board-h">Bảng xếp hạng</h2>
      {hasClass && <div className="rw-seg" role="group" aria-label="Phạm vi">{([['class', 'Lớp em'], ['all', 'Toàn trung tâm']] as const).map(([k, l]) => <button key={k} aria-pressed={scope === k} onClick={() => { setScope(k); setAll(false); }}>{l}</button>)}</div>}</div>
      {error && <ErrorBox message={error} onRetry={reload} />}
      {!rows && !error && <p role="status" className="rw-wait">Đang gọi tàu về bến…</p>}
      {rows && !rows.length && <p className="rw-wait">Chưa có bạn nào trên bảng.</p>}
      {!!rows?.length && <ol className="rw-rows">{list!.map(row)}{!all && mine >= TOP && <>{mine > TOP && <li className="gap" aria-hidden>···</li>}{row(rows[mine])}</>}</ol>}
      {rows && mine < 0 && me.role === 'student' && <p className="rw-wait">Em có {me.stars} sao. Kiếm thêm để vào nhóm 50 bạn dẫn đầu.</p>}
      {rows && rows.length > TOP && <button className="btn quiet small" onClick={() => setAll(!all)}>{all ? 'Thu gọn' : `Xem cả ${rows.length} bạn`}</button>}
</div>
  </section>;
}
