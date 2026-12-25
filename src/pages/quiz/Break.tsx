import { useEffect, useRef, useState } from 'react';
import { Star } from 'lucide-react';
import { sfx } from '../../lib/sound.ts';
import { Ro } from '../../ui/Ro.tsx';

const LEN = 12, calm = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
/** Khoảnh khắc giải lao 12 giây giữa các chặng, không tính điểm, bỏ qua lúc nào cũng được. */
export function Break({ round, left, skin, onDone }: { round: number; left: number; skin: string; onDone: () => void }) {
  const [phase, setPhase] = useState<'ask' | 'play' | 'end'>('ask'), [hits, setHits] = useState(0);
  const dial = round % 2 === 0 && !calm();
  useEffect(() => { if (phase !== 'play') return; const t = setTimeout(() => { setPhase('end'); sfx('win'); }, LEN * 1000); return () => clearTimeout(t); }, [phase]);
  const hit = () => { setHits((x) => x + 1); sfx('good'); };
  if (phase === 'play') return <div className="qz-break play">
    <div className="qz-break-bar"><b aria-live="off">{hits} {dial ? 'lần nạp' : 'ngôi sao'}</b><span className="qz-clock" aria-hidden><i style={{ animationDuration: LEN + 's' }} /></span><button className="btn quiet small" onClick={onDone}>Bỏ qua</button></div>
    {dial ? <Dial onHit={hit} /> : <Falling onHit={hit} skin={skin} happy={hits > 0} />}</div>;
  return <div className="qz-break"><Ro mood={phase === 'ask' ? 'hi' : 'cheer'} skin={skin} size={150} />
    {phase === 'ask' ? <><h2>Nghỉ tay {LEN} giây nhé</h2><p>{dial ? 'Rô cần nạp nhiên liệu. Chạm vào đồng hồ khi kim đi qua vùng vàng, hoặc bấm phím cách.' : 'Sao đang rơi quanh tàu. Chạm vào để hứng, hoặc bấm phím cách.'} Trò này không tính điểm.</p>
      <div className="qz-row"><button className="btn sun" autoFocus onClick={() => { setPhase('play'); sfx('launch'); }}>{dial ? 'Nạp nhiên liệu' : 'Hứng sao'}</button><button className="btn quiet" onClick={onDone}>Bỏ qua, làm tiếp</button></div></>
      : <><h2>{dial ? `Em nạp trúng ${hits} lần` : `Em hứng được ${hits} ngôi sao`}</h2><p>Còn {left} câu nữa là tới hành tinh.</p><button className="btn" autoFocus onClick={onDone}>Bay tiếp</button></>}
  </div>;
}

interface Fall { id: number; x: number; y: number; size: number; dur: number; born: number; got?: boolean }
function Falling({ onHit, skin, happy }: { onHit: () => void; skin: string; happy: boolean }) {
  const [stars, set] = useState<Fall[]>([]), live = useRef(stars), still = calm(); live.current = stars;
  const grab = (id: number) => { const s = live.current.find((x) => x.id === id); if (!s || s.got) return; set((l) => l.map((x) => x.id === id ? { ...x, got: true } : x)); onHit(); setTimeout(() => set((l) => l.filter((x) => x.id !== id)), 320); };
  useEffect(() => {
    let id = 0; const add = () => { const now = Date.now(); set((l) => [...l.filter((x) => now - x.born < x.dur * 1000), { id: ++id, x: 8 + Math.random() * 84, y: 15 + Math.random() * 65, size: 46 + Math.random() * 26, dur: still ? 2.6 : 2.8 + Math.random() * 1.6, born: now }]); };
    add(); const t = setInterval(add, 480);
    const key = (e: KeyboardEvent) => { if (e.key !== ' ' || e.repeat || (e.target as HTMLElement).closest('button')) return; e.preventDefault(); const s = live.current.find((x) => !x.got); if (s) grab(s.id); };
    addEventListener('keydown', key); return () => { clearInterval(t); removeEventListener('keydown', key); };
  }, []);
  return <div className="qz-fall"><div className="qz-fall-ro"><Ro mood={happy ? 'cheer' : 'hi'} skin={skin} size={130} /></div>{stars.map((s) => <span key={s.id} className={(still ? 'still' : '') + (s.got ? ' got' : '')} style={{ left: s.x + '%', top: still ? s.y + '%' : undefined, animationDuration: s.dur + 's' }} onPointerDown={() => grab(s.id)}><Star size={s.size} fill="#FFD36E" color="#D99A1C" strokeWidth={1.5} /></span>)}</div>;
}

function Dial({ onHit }: { onHit: () => void }) {
  const [zone, setZone] = useState(70), [flash, setFlash] = useState<'ok' | 'miss' | ''>(''); const needle = useRef<SVGGElement>(null);
  const a = useRef(0), speed = useRef(150), z = useRef(zone); z.current = zone;
  const tap = () => {
    const off = Math.abs(((a.current - z.current + 540) % 360) - 180), ok = off < 26; setFlash(ok ? 'ok' : 'miss'); setTimeout(() => setFlash(''), 260);
    if (ok) { onHit(); speed.current = Math.min(290, speed.current + 16); setZone((z.current + 110 + Math.random() * 140) % 360); } else sfx('tap');
  };
  useEffect(() => {
    let raf = 0, last = performance.now(); const step = (t: number) => { a.current = (a.current + speed.current * Math.min(50, t - last) / 1000) % 360; last = t; needle.current?.setAttribute('transform', `rotate(${a.current} 150 150)`); raf = requestAnimationFrame(step); }; raf = requestAnimationFrame(step);
    const key = (e: KeyboardEvent) => { if (e.key !== ' ' || e.repeat || (e.target as HTMLElement).closest('button')) return; e.preventDefault(); tap(); };
    addEventListener('keydown', key); return () => { cancelAnimationFrame(raf); removeEventListener('keydown', key); };
  }, []);
  return <button type="button" className={'qz-dial ' + flash} aria-label="Đồng hồ nhiên liệu, chạm khi kim vào vùng vàng" autoFocus onPointerDown={tap} onKeyDown={(e) => { if ((e.key === ' ' || e.key === 'Enter') && !e.repeat) { e.preventDefault(); tap(); } }}>
    <svg viewBox="0 0 300 300" aria-hidden><circle cx="150" cy="150" r="138" fill="#0a1a3c" stroke="#45d0e8" strokeWidth="16" /><circle cx="150" cy="150" r="104" fill="none" stroke="#2a4684" strokeWidth="26" />
      <circle cx="150" cy="150" r="104" fill="none" stroke="#ffd36e" strokeWidth="26" pathLength="360" strokeDasharray="48 312" transform={`rotate(${zone - 90 - 24} 150 150)`} />
      <g ref={needle}><path d="M150 38l9 112h-18Z" fill="#f5a08d" /></g><circle cx="150" cy="150" r="20" fill="#eef8ff" /></svg></button>;
}
