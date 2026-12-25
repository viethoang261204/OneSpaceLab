import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type { CSSProperties, KeyboardEvent } from 'react';
import { Link } from 'react-router-dom';
import { Play, Star } from 'lucide-react';
import { GAMES } from '../../shared/catalog.ts';
import { GAME_IDS } from '../../shared/types.ts';
import type { GameId, LessonDetail, LessonSummary } from '../../shared/types.ts';
import { api } from '../lib/api.ts';
import { sfx } from '../lib/sound.ts';
import { ErrorBox, Loading, Stars } from '../ui/kit.tsx';
import { Planet } from '../ui/Planet.tsx';
import '../styles/arcade.css';

interface Spot { lesson: number; title: string; best: number; stars: number; plays: number }
interface Slot { id: GameId; off: boolean; spots: Spot[]; stars: number }

/** Gom trò chơi của mọi bài đang mở. Bài nào tải hỏng thì báo lại, vẫn chơi được các bài còn lại. */
function useSlots() {
  const [s, set] = useState<{ slots?: Slot[]; missed: number; error?: string }>({ missed: 0 }); const [n, bump] = useState(0);
  useEffect(() => {
    let live = true;
    (async () => {
      const open = (await api<LessonSummary[]>('/lessons')).filter((l) => l.open), got = await Promise.allSettled(open.map((l) => api<LessonDetail>(`/lessons/${l.id}`)));
      const ok = got.flatMap((g) => g.status === 'fulfilled' ? [g.value] : []); if (open.length && !ok.length) throw (got[0] as PromiseRejectedResult).reason;
      const slots = GAME_IDS.map((id): Slot => {
        const hits = ok.flatMap((l) => l.games.filter((g) => g.id === id).map((g) => ({ g, l })));
        const spots = hits.map(({ g, l }) => ({ lesson: l.id, title: l.title, best: g.best, stars: g.stars, plays: g.plays }));
        return { id, off: hits.some(({ g }) => !g.enabled), spots, stars: spots.reduce((a, b) => a + b.stars, 0) };
      });
      if (live) set({ slots, missed: open.length - ok.length });
    })().catch((e: Error) => live && set((o) => ({ ...o, error: e.message })));
    return () => { live = false; };
  }, [n]);
  return { ...s, reload: useCallback(() => { set({ missed: 0 }); bump((x) => x + 1); }, []) };
}
const playable = (s: Slot) => !s.off && s.spots.length > 0;
/** Bài nên chơi: bài chưa chơi trước, rồi tới bài ít sao nhất. */
const bestSpot = (s: Slot) => [...s.spots].sort((a, b) => Math.min(a.plays, 1) - Math.min(b.plays, 1) || a.stars - b.stars || a.lesson - b.lesson)[0];

export default function Arcade() {
  const { slots, missed, error, reload } = useSlots();
  return <div className="page ac"><header className="page-head"><h1>Khu trò chơi</h1><p>Chọn một trò, chọn bài muốn ôn rồi chơi.</p></header>
    {error ? <ErrorBox message={error} onRetry={reload} /> : !slots ? <Loading label="Đang mở khu trò chơi" /> : <Hall slots={slots} missed={missed} reload={reload} />}</div>;
}

function Hall({ slots, missed, reload }: { slots: Slot[]; missed: number; reload: () => void }) {
  const first = useMemo(() => slots.find((s) => playable(s) && s.spots.some((x) => !x.plays)) ?? slots.find(playable) ?? slots[0], [slots]);
  const [id, setId] = useState<GameId>(first.id), [picked, setPicked] = useState<Partial<Record<GameId, number>>>({});
  const stage = useRef<HTMLElement>(null), tabs = useRef<(HTMLButtonElement | null)[]>([]);
  const s = slots.find((x) => x.id === id)!, g = GAMES[id], look = LOOK[id];
  const spot = s.spots.find((x) => x.lesson === picked[id]) ?? bestSpot(s);
  const choose = (v: GameId, scroll = true) => {
    if (v !== id) { sfx('flip'); setId(v); }
    if (scroll && stage.current && stage.current.getBoundingClientRect().top < 0) stage.current.scrollIntoView({ block: 'start', behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
  };
  const keys = (e: KeyboardEvent) => {
    const i = GAME_IDS.indexOf(id), to = e.key === 'ArrowRight' || e.key === 'ArrowDown' ? i + 1 : e.key === 'ArrowLeft' || e.key === 'ArrowUp' ? i - 1 : e.key === 'Home' ? 0 : e.key === 'End' ? 7 : -9;
    if (to === -9) return; e.preventDefault(); const k = (to + 8) % 8; choose(GAME_IDS[k], false); tabs.current[k]?.focus();
  };
  return <>
    {missed > 0 && <ErrorBox message={`Chưa tải được trò chơi của ${missed} bài. Các bài khác vẫn chơi bình thường.`} onRetry={reload} />}
    <section ref={stage} id="ac-stage" role="tabpanel" aria-labelledby={'ac-t-' + id} className={'ac-stage' + (look.dark && playable(s) ? ' on-deep dark' : '')} style={{ '--bg': playable(s) ? look.bg : '#c5d3de' } as CSSProperties}>
      <div className={'ac-art' + (playable(s) ? '' : ' off')} key={id}><Poster id={id} /></div>
      <div className="ac-info">
        <h2>{g.name}</h2><p className="ac-blurb">{g.blurb}</p>
        {s.off ? <p className="ac-shut"><b>Tạm đóng</b>Thầy cô đang tạm đóng trò này. Em chọn trò khác nhé.</p>
          : !spot ? <p className="ac-shut"><b>Chưa có bài để chơi</b>Trò này sẽ mở cùng bài học có nó.</p>
          : <><fieldset className="ac-pick"><legend>Chơi với bài</legend><div>{s.spots.map((x) => <label key={x.lesson} title={x.title}>
              <input type="radio" name="ac-lesson" checked={x.lesson === spot.lesson} onChange={() => { sfx('tap'); setPicked({ ...picked, [id]: x.lesson }); }} aria-label={`Bài ${x.lesson}: ${x.title}, ${x.stars} trên 3 sao`} />
              <span className="ac-orb"><Planet id={x.lesson} size={50} /></span><span className="ac-n" aria-hidden>{x.lesson}</span></label>)}</div></fieldset>
            <div className="ac-now" aria-live="polite"><strong>Bài {spot.lesson}: {spot.title}</strong><span>{spot.plays ? <><Stars n={spot.stars} size={24} />Điểm cao nhất <b>{spot.best}</b></> : 'Em chưa chơi trò này ở bài này.'}</span></div>
            <Link className={'btn ' + look.btn} to={`/bai/${spot.lesson}/choi/${id}`}><Play size={20} fill="currentColor" aria-hidden />Chơi bài {spot.lesson}</Link></>}
      </div>
    </section>
    <div className="ac-reel" role="tablist" aria-label="Tám trò chơi" onKeyDown={keys}>{slots.map((x, i) => <button key={x.id} ref={(b) => { tabs.current[i] = b; }} id={'ac-t-' + x.id} role="tab" aria-selected={x.id === id} aria-controls="ac-stage" tabIndex={x.id === id ? 0 : -1} onClick={() => choose(x.id)} className={playable(x) ? '' : 'off'}>
      <span className="ac-thumb"><Poster id={x.id} />{!playable(x) && <em>{x.off ? 'Tạm đóng' : 'Chưa mở'}</em>}</span>
      <b>{GAMES[x.id].name}</b>{playable(x) && <span className="ac-sum"><Star size={16} fill="#FFD36E" color="#B97A08" aria-hidden />{x.stars}/{x.spots.length * 3}<span className="sr"> sao</span></span>}
    </button>)}</div>
  </>;
}

/* ---------- Áp phích: hình trong public/art/tro-<mã trò>.webp ---------- */
const LOOK: Record<GameId, { bg: string; dark?: boolean; btn: string }> = {
  meteor: { bg: '#0a1a3c', dark: true, btn: '' }, memory: { bg: '#8fe0c4', btn: 'dark' }, assemble: { bg: '#ffd36e', btn: 'dark' }, navigator: { bg: '#1d3a7c', dark: true, btn: 'sun' },
  bughunt: { bg: '#f2a7c8', btn: 'dark' }, gates: { bg: '#45d0e8', btn: 'dark' }, typing: { bg: '#f5a08d', btn: 'dark' }, boss: { bg: '#43123a', dark: true, btn: 'sun' },
};
function Poster({ id }: { id: GameId }) { return <img src={`${import.meta.env.BASE_URL}art/tro-${id}.webp`} alt="" width={800} height={800} />; }
