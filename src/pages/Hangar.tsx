import { useEffect, useRef, useState } from 'react';
import type { KeyboardEvent, ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { Check, Lock } from 'lucide-react';
import { ITEMS, NEED_TEXT, tierOf, TIERS } from '../../shared/catalog.ts';
import type { Feats, Look, Me, Slot } from '../../shared/types.ts';
import { api, useApi } from '../lib/api.ts';
import { useMe, useSession } from '../lib/session.tsx';
import { sfx } from '../lib/sound.ts';
import { art, Gem, Hero, Ship, wear } from '../ui/Hero.tsx';
import { centerTab, Confetti } from '../ui/kit.tsx';
import '../styles/hangar.css';

const TABS: [Slot, string][] = [['do', 'Trang phục'], ['tau', 'Tên lửa'], ['lua', 'Đuôi lửa'], ['vong', 'Vòng bay'], ['ban', 'Bạn đồng hành'], ['canh', 'Bối cảnh']];
const IDS = Object.keys(ITEMS), of = (s: Slot) => IDS.filter((k) => ITEMS[k].slot === s);

export default function Hangar() {
  const me = useMe(); return me.look.gender ? <Room me={me} /> : <Choose me={me} />;
}

/* ---------- Lần đầu: chọn nhân vật ---------- */
function Choose({ me }: { me: Me }) {
  const { setMe } = useSession(), [busy, setBusy] = useState(false), [error, setError] = useState('');
  const go = async (gender: 'nam' | 'nu') => { setBusy(true); setError(''); try { setMe(await api<Me>('/look', { body: { gender } })); sfx('win'); } catch (e) { setError((e as Error).message); setBusy(false); } };
  return <div className="hg-choose on-deep" style={{ backgroundImage: `url(${art('canh-mat-trang')})` }}>
    <h1>Em chọn phi hành gia nào?</h1>
    <div className="hg-two">{(['nam', 'nu'] as const).map((g) => <button key={g} disabled={busy} onClick={() => void go(g)}><Hero look={{ ...me.look, gender: g }} /><span>{g === 'nam' ? 'Bạn nam' : 'Bạn nữ'}</span></button>)}</div>
    {error && <p role="alert">{error}</p>}
  </div>;
}

/* ---------- Phòng thay đồ ---------- */
function Room({ me }: { me: Me }) {
  const { setMe } = useSession(), { data: feats } = useApi<Feats>('/shop');
  const [tab, setTab] = useState<Slot>('do'), [pick, setPick] = useState<string | null>(null), [sure, setSure] = useState(false);
  const [busy, setBusy] = useState(false), [error, setError] = useState(''), [party, setParty] = useState(0), tabs = useRef<HTMLDivElement>(null);
  useEffect(() => { if (!party) return; const t = setTimeout(() => setParty(0), 4200); return () => clearTimeout(t); }, [party]);
  const has = (id: string) => !ITEMS[id].price || me.owned.includes(id), locked = (id: string) => { const n = ITEMS[id].need; return !!n && !has(id) && (feats?.[n[0]] ?? 0) < n[1]; };
  const look: Look = pick ? { ...me.look, [ITEMS[pick].slot]: pick } : me.look;
  const send = async (path: string, body: unknown = {}) => { setBusy(true); setError(''); try { setMe(await api<Me>(path, { body })); return true; } catch (e) { setError((e as Error).message); sfx('bad'); return false; } finally { setBusy(false); } };
  const open = (s: Slot) => { setTab(s); setPick(null); setSure(false); setError(''); };
  const tap = async (id: string) => {
    if (busy) return; setSure(false); setError(''); sfx('tap');
    if (!has(id)) return setPick(pick === id ? null : id);
    setPick(null); if (me.look[tab] === id) { if (tab === 'vong' || tab === 'ban') await send('/look', { off: tab }); } else await send('/shop/' + id);
  };
  const buy = async () => { if (await send('/shop/' + pick)) { setPick(null); setParty(Date.now()); sfx('win'); } setSure(false); };
  const keys = (e: KeyboardEvent) => {
    const d = e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? -1 : 0; if (!d) return; e.preventDefault();
    const i = (TABS.findIndex(([s]) => s === tab) + d + TABS.length) % TABS.length; open(TABS[i][0]); (tabs.current!.children[i] as HTMLElement).focus();
  };
  const item = pick ? ITEMS[pick] : null, lack = item ? Math.max(0, item.price - me.coins) : 0, need = item?.need, off = tab === 'vong' || tab === 'ban';
  return <div className="hg on-deep">{party > 0 && <Confetti />}
    <section className={'hg-stage look-' + (tab === 'do' ? 'do' : tab === 'ban' ? 'ban' : tab === 'canh' ? 'canh' : 'tau')} aria-label="Nhân vật của em">
      <img key={look.canh} className="hg-scene" src={art(look.canh)} alt="" />
      <div className="hg-ship"><Ship look={look} fly={tab === 'lua'} /></div>
      {look.ban && <img key={look.ban} className="hg-pet" src={art(look.ban)} alt="" />}
      <div className="hg-me" key={look.do + look.gender}><Hero look={look} alt={`Nhân vật mặc bộ ${ITEMS[look.do].name}`} /></div>
      <div className="hg-top"><p className="hg-gem"><Gem size={30} /><b>{me.coins.toLocaleString('vi-VN')}</b><span>gem</span></p>
        <div className="hg-sex" role="group" aria-label="Nhân vật">{(['nam', 'nu'] as const).map((g) => <button key={g} aria-pressed={me.look.gender === g} disabled={busy} onClick={() => me.look.gender !== g && void send('/look', { gender: g })}>{g === 'nam' ? 'Nam' : 'Nữ'}</button>)}</div></div>
    </section>
    <section className="hg-shop">
      <header><h1>Nhân vật của em</h1>
        <ul className="hg-legend" aria-label="Màu nền theo độ hiếm">{TIERS.map((t, i) => <li key={t}><i className={'h' + i} />{t}</li>)}</ul></header>
      <div className="hg-tabs" role="tablist" aria-label="Loại đồ" ref={tabs} onKeyDown={keys}>{TABS.map(([s, name]) => <button key={s} role="tab" ref={tab === s ? centerTab : undefined} id={'hg-t-' + s} aria-controls="hg-panel" aria-selected={tab === s} tabIndex={tab === s ? 0 : -1} onClick={() => open(s)}>{name}<small>{of(s).filter(has).length}/{of(s).length}</small></button>)}</div>
      <ul className={'hg-items ' + tab} role="tabpanel" id="hg-panel" aria-labelledby={'hg-t-' + tab}>{of(tab).map((id) => {
        const it = ITEMS[id], mine = has(id), on = me.look[tab] === id, shut = locked(id);
        return <li key={id}><button className={(on ? 'on' : mine ? 'mine' : shut ? 'shut' : '') + (pick === id ? ' try' : '')} aria-pressed={pick ? pick === id : on} onClick={() => void tap(id)}>
          <span className={'hg-pic h' + tierOf(it.price)}><img src={art(wear(id, me.look))} alt="" loading="lazy" />{shut && <i><Lock size={16} aria-hidden /></i>}</span><b>{it.name}</b>{it.price > 0 && <span className="sr">, {TIERS[tierOf(it.price)]}</span>}
          <span className="hg-cost">{on ? <><Check size={18} aria-hidden />{off ? 'Đang dùng, bấm để cất' : 'Đang dùng'}</> : mine ? 'Của em' : <><Gem size={22} />{it.price.toLocaleString('vi-VN')}</>}</span></button></li>;
      })}</ul>
      {error && !item && <p className="hg-err" role="alert">{error}</p>}
      {item && pick && <div className="hg-buy" role="region" aria-label={'Mua ' + item.name}>
        <div aria-live="polite"><h2>{item.name} <small className={'hg-tier h' + tierOf(item.price)}>{TIERS[tierOf(item.price)]}</small></h2>
          {error ? <p className="hg-err" role="alert">{error}</p> : sure ? <p>Mua xong em còn {me.coins - item.price} gem. Không đổi lại được đâu nhé.</p>
            : <ul>{need && <Need ok={(feats?.[need[0]] ?? 0) >= need[1]}>{NEED_TEXT[need[0]](need[1])} (em có {feats?.[need[0]] ?? 0})</Need>}<Need ok={!lack}>{item.price.toLocaleString('vi-VN')} gem{lack ? `, em còn thiếu ${lack.toLocaleString('vi-VN')}` : ''}</Need></ul>}</div>
        <div className="hg-act">{lack || locked(pick) ? <Link className="btn ring" to="/">Đi học kiếm gem</Link> : sure ? <button className="btn sun" disabled={busy} onClick={() => void buy()} autoFocus>{busy ? 'Đang mua…' : `Trả ${item.price} gem`}</button> : <button className="btn" onClick={() => setSure(true)}>Mua</button>}
          <button className="btn quiet" onClick={() => { setPick(null); setSure(false); setError(''); }}>Bỏ thử</button></div>
      </div>}
    </section>
  </div>;
}
const Need = ({ ok, children }: { ok: boolean; children: ReactNode }) => <li className={ok ? 'ok' : ''}>{ok ? <Check size={18} aria-label="Đã đủ:" /> : <Lock size={18} aria-label="Chưa đủ:" />}<span>{children}</span></li>;
