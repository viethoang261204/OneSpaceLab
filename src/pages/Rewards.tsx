import { useEffect, useRef, useState } from 'react';
import type { CSSProperties, PointerEvent } from 'react';
import { Link } from 'react-router-dom';
import { Check, Star } from 'lucide-react';
import type { LeaderRow, Me } from '../../shared/types.ts';
import { BADGES, SKINS } from '../../shared/catalog.ts';
import { api, useApi } from '../lib/api.ts';
import { useMe, useSession } from '../lib/session.tsx';
import { sfx } from '../lib/sound.ts';
import { Confetti, ErrorBox, useToast } from '../ui/kit.tsx';
import { Ro } from '../ui/Ro.tsx';
import '../styles/rewards.css';

const IDS = Object.keys(SKINS);
const Shard = ({ size = 20 }: { size?: number }) => <svg width={size} height={size} viewBox="0 0 24 24" aria-hidden><path d="M13 1 21 9 16 23 4 17 3 7Z" fill="#45D0E8" /><path d="M13 1 11 12 3 7Z" fill="#BFEBF5" /><path d="M11 12 21 9 16 23Z" fill="#1F9DB6" /></svg>;
const SunStar = ({ size = 20 }: { size?: number }) => <Star size={size} fill="#FFD36E" color="#D99A1C" aria-hidden />;

export default function Rewards() {
  const me = useMe();
  return <div className="page rw">
    <header className="page-head"><h1>Phần thưởng</h1></header>
    {me.role === 'student' && <Workshop me={me} />}
    <div className="rw-cols">
      <div className="rw-side">{me.role === 'student' && <Streak days={me.streak} />}<Leaders me={me} /></div>
      <Badges />
    </div>
  </div>;
}

/* ---------- Xưởng sơn: viền cửa sổ là vòng chọn màu ---------- */
function Workshop({ me }: { me: Me }) {
  const { setMe } = useSession(); const toast = useToast();
  const [pick, setPick] = useState(me.skin), [hover, setHover] = useState<string | null>(null);
  const [busy, setBusy] = useState(false), [party, setParty] = useState(0), [error, setError] = useState('');
  const dial = useRef<HTMLDivElement>(null), dragging = useRef(false);
  const shown = hover ?? pick;
  const [coat, setCoat] = useState({ now: shown, before: shown });
  if (coat.now !== shown) setCoat({ now: shown, before: coat.now });
  useEffect(() => { if (!party) return; const t = setTimeout(() => setParty(0), 4200); return () => clearTimeout(t); }, [party]);

  const s = SKINS[pick], owned = me.ownedSkins.includes(pick), worn = me.skin === pick, lack = Math.max(0, s.price - me.coins);
  const choose = (id: string) => { if (id !== pick) { setPick(id); setError(''); sfx('tap'); } };
  const at = (e: PointerEvent) => {
    const r = dial.current!.getBoundingClientRect(), a = Math.atan2(e.clientX - r.left - r.width / 2, r.top + r.height / 2 - e.clientY);
    return IDS[Math.round((a / (2 * Math.PI) + 1) * IDS.length) % IDS.length];
  };
  const paint = async () => {
    setBusy(true); setError('');
    try {
      const bought = !owned; setMe(await api<Me>('/shop/' + pick, { body: {} }));
      if (bought) { setParty(Date.now()); sfx('win'); toast(`Đã mua màu ${s.name}. Rô mặc luôn rồi!`); } else { sfx('launch'); toast(`Rô đã đổi sang màu ${s.name}.`); }
    } catch (e) { setError((e as Error).message); sfx('bad'); } finally { setBusy(false); }
  };
  const mood = party ? 'cheer' : 'hi';

  return <section className="rw-shop on-deep" aria-labelledby="rw-shop-h">
    {party > 0 && <Confetti />}
    <div className="rw-dial" ref={dial}>
      <div className="rw-ring" onPointerDown={(e) => { if (e.button) return; dragging.current = true; e.currentTarget.setPointerCapture(e.pointerId); setHover(null); choose(at(e)); }}
        onPointerMove={(e) => { if (dragging.current) choose(at(e)); else if (e.pointerType === 'mouse') setHover(at(e)); }}
        onPointerUp={() => { dragging.current = false; }} onPointerCancel={() => { dragging.current = false; }} onPointerLeave={() => setHover(null)} role="group" aria-label="Chọn màu sơn">
        {IDS.map((id, i) => {
          const c = SKINS[id], has = me.ownedSkins.includes(id), a = i / IDS.length * 2 * Math.PI;
          return <button key={id} type="button" className="rw-pot" aria-pressed={pick === id} onClick={() => choose(id)}
            aria-label={`${c.name}, ${me.skin === id ? 'đang mặc' : has ? 'đã có' : c.price + ' mảnh sao'}`}
            style={{ '--c': c.body, '--f': c.fin, color: id === 'night' ? '#fff' : '#0a1a3c', left: `${50 + 43 * Math.sin(a)}%`, top: `${50 - 43 * Math.cos(a)}%` } as CSSProperties}>
            {has ? <Check size={22} strokeWidth={3.5} /> : c.price}</button>;
        })}
      </div>
      <div className={'rw-sky' + (party ? ' party' : '')}>
        <svg className="rw-stars" viewBox="0 0 200 200" aria-hidden><circle cx="100" cy="262" r="120" fill="#14295A" /><path d="M-10 214a120 120 0 0 1 220 0" fill="none" stroke="#2A4684" strokeWidth="3" />
          <g fill="#A9BFE6"><circle cx="42" cy="58" r="1.6" /><circle cx="158" cy="76" r="1.3" /><circle cx="30" cy="112" r="1.2" /><circle cx="128" cy="24" r="1.5" /><circle cx="172" cy="122" r="1.7" /><circle cx="74" cy="28" r="1.1" /></g><path d="M52 84l2 5 5 2-5 2-2 5-2-5-5-2 5-2ZM150 44l2 4 4 2-4 2-2 4-2-4-4-2 4-2Z" fill="#FFD36E" /></svg>
        <div className="rw-ship"><Ro skin={coat.before} mood={mood} size={200} /><div className="rw-coat" key={coat.now}><Ro skin={coat.now} mood={mood} size={200} title={`Tàu Rô màu ${SKINS[coat.now].name}`} /></div></div>
      </div>
    </div>

    <div className="rw-info">
      <h2 id="rw-shop-h">Xưởng sơn tàu Rô</h2>
      <p className="rw-lead">Rê quanh viền cửa sổ hoặc chạm vào một màu để thử.</p>
      <div className="rw-choice" aria-live="polite">
        <h3>{s.name}</h3>
        <span className="rw-state">{worn ? 'Rô đang mặc màu này' : owned ? 'Em đã có màu này' : <><Shard /> {s.price} mảnh sao</>}</span>
      </div>
      {!owned && lack > 0 && <div className="rw-save"><div className="rw-bar" role="progressbar" aria-label="Mảnh sao đã có" aria-valuemin={0} aria-valuemax={s.price} aria-valuenow={me.coins}><i style={{ width: me.coins / s.price * 100 + '%' }} /></div>
        <p>Em có {me.coins}, còn thiếu <b>{lack} mảnh sao</b>.</p></div>}
      {worn ? null : !owned && lack > 0 ? <Link className="btn ring" to="/tro-choi">Chơi để kiếm thêm</Link>
        : <button className="btn" onClick={() => void paint()} disabled={busy}>{busy ? 'Đang sơn…' : owned ? 'Mặc màu này' : `Mua với ${s.price} mảnh sao`}</button>}
      {error && <p className="rw-err" role="alert">{error}</p>}
      <dl className="rw-wallet">
        <div><dt><SunStar size={26} /><b>{me.stars}</b> sao</dt><dd>Dùng để xếp hạng. Sao không bao giờ bị trừ.</dd></div>
        <div><dt><Shard size={26} /><b>{me.coins}</b> mảnh sao</dt><dd>Dùng để mua màu sơn. Học và chơi đều được cộng thêm.</dd></div>
      </dl>
    </div>
  </section>;
}

/* ---------- Chuỗi ngày ---------- */
function Streak({ days }: { days: number }) {
  const next = days < 3 ? 3 : days < 7 ? 7 : 0;
  return <section className="panel rw-streak" aria-labelledby="rw-streak-h">
    <h2 id="rw-streak-h">{days ? `${days} ngày học liên tiếp` : 'Chuỗi ngày học'}</h2>
    <ol className="rw-days" aria-hidden>{[1, 2, 3, 4, 5, 6, 7].map((d) => <li key={d} className={(d <= days ? 'on ' : '') + (d === 3 || d === 7 ? 'mark' : '')}>{d}</li>)}</ol>
    <p>{!days ? 'Làm một bài hoặc chơi một trò hôm nay để bắt đầu chuỗi.' : next ? `Thêm ${next - days} ngày nữa là em nhận huy hiệu “${BADGES['streak-' + next].name}”.` : 'Em đã đi trọn một tuần. Mai học tiếp để giữ chuỗi nhé!'}</p>
  </section>;
}

/* ---------- Bảng xếp hạng ---------- */
const TOP = 8;
function Leaders({ me }: { me: Me }) {
  const hasClass = me.role === 'student' && !!me.className;
  const [scope, setScope] = useState<'class' | 'all'>(hasClass ? 'class' : 'all'), [all, setAll] = useState(false);
  const { data, error, reload } = useApi<LeaderRow[]>('/leaderboard?scope=' + scope);
  // Màu tàu của em lấy từ phiên hiện tại để đổi ngay khi vừa sơn xong.
  const rows = data?.map((r) => ({ ...r, skin: r.me ? me.skin : r.skin, rank: data.findIndex((x) => x.stars === r.stars) + 1 }));
  const mine = rows?.findIndex((r) => r.me) ?? -1; const list = all ? rows : rows?.slice(0, TOP);
  const row = (r: NonNullable<typeof rows>[number]) => <li key={r.id} className={r.me ? 'me' : ''} aria-current={r.me || undefined}>
    <span className={'rw-rank r' + (r.stars ? r.rank : 0)}>{r.rank}</span><Ro skin={r.skin} mood="fly" size={38} />
    <span className="rw-who"><b>{r.name}{r.me && ' (em)'}</b>{scope === 'all' && r.className && <small>{r.className}</small>}</span>
    <span className="rw-pts">{r.stars}<SunStar size={18} /><span className="sr"> sao</span></span></li>;
  return <section className="panel rw-board" aria-labelledby="rw-board-h">
    <div className="rw-board-head"><h2 id="rw-board-h">Bảng xếp hạng</h2>
      {hasClass && <div className="rw-seg" role="group" aria-label="Phạm vi">{([['class', 'Lớp em'], ['all', 'Toàn trung tâm']] as const).map(([k, l]) => <button key={k} aria-pressed={scope === k} onClick={() => { setScope(k); setAll(false); }}>{l}</button>)}</div>}</div>
    {error && <ErrorBox message={error} onRetry={reload} />}
    {!rows && !error && <p role="status" className="rw-wait">Đang gọi tàu về bến…</p>}
    {rows && !rows.length && <p className="empty">Chưa có bạn nào trên bảng.</p>}
    {!!rows?.length && <ol className="rw-rows">{list!.map(row)}{!all && mine >= TOP && <><li className="gap" aria-hidden>···</li>{row(rows[mine])}</>}</ol>}
    {rows && mine < 0 && me.role === 'student' && <p className="rw-wait">Em có {me.stars} sao. Kiếm thêm để vào nhóm 50 bạn dẫn đầu.</p>}
    {rows && rows.length > TOP && <button className="btn quiet small" onClick={() => setAll(!all)}>{all ? 'Thu gọn' : `Xem cả ${rows.length} bạn`}</button>}
  </section>;
}

/* ---------- Huy hiệu ---------- */
/** Hình trong public/art/huy-hieu-<mã>.webp, cắt tròn trong khung cửa sổ. */
function Medal({ id, on }: { id: string; on: boolean }) {
  const k = 'rw-m-' + id;
  return <svg className={'rw-medal' + (on ? ' on' : '')} viewBox="0 0 120 120" aria-hidden><defs><clipPath id={k}><circle cx="60" cy="60" r="51" /></clipPath></defs>
    <image href={`${import.meta.env.BASE_URL}art/huy-hieu-${id}.webp`} x="9" y="9" width="102" height="102" clipPath={`url(#${k})`} /><circle cx="60" cy="60" r="54" fill="none" stroke={on ? '#45D0E8' : '#9FB3C8'} strokeWidth="8" /></svg>;
}
function Badges() {
  const { data, error, loading, reload } = useApi<{ badges: { id: string; at: string }[] }>('/rewards');
  const got = new Map(data?.badges.map((b) => [b.id, b.at])); const ids = Object.keys(BADGES).sort((a, b) => Number(got.has(b)) - Number(got.has(a)));
  return <section className="panel rw-badges" aria-labelledby="rw-badges-h">
    <div className="rw-board-head"><h2 id="rw-badges-h">Bộ sưu tập huy hiệu</h2>{data && <span className="rw-count">Đã có {got.size} trên {ids.length}</span>}</div>
    {error && <ErrorBox message={error} onRetry={reload} />}{loading && <p role="status" className="rw-wait">Đang mở tủ huy hiệu…</p>}
    {data && <ul>{ids.map((id) => { const at = got.get(id); return <li key={id} className={at ? 'on' : ''}><Medal id={id} on={!!at} /><b>{BADGES[id].name}</b><span>{at ? `Đạt ngày ${new Date(at).toLocaleDateString('vi-VN')}` : BADGES[id].how}</span></li>; })}</ul>}
  </section>;
}
