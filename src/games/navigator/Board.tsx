import { memo } from 'react';
import type { CSSProperties } from 'react';
import { Planet } from '../../ui/Planet.tsx';
import { Ro } from '../../ui/Ro.tsx';
import type { Sky } from './engine.ts';

const STAR = 'M50 20c3 18 12 27 30 30-18 3-27 12-30 30-3-18-12-27-30-30 18-3 27-12 30-30Z';
const ROCK = ['M24 34 46 16l28 8 12 26-10 26-30 8-26-16-4-20Z', 'M30 22l30-4 24 20-2 28-22 18-30-4-16-24 4-20Z', 'M20 42l18-22 30-2 18 20-2 28-18 16-32 2-16-20Z'];
const Field = memo(function Field({ sky }: { sky: Sky }) {
  return <svg className="nv-field" viewBox={`0 0 ${sky.w * 100} ${sky.h * 100}`} aria-hidden>
    {sky.rocks.map((rock, i) => { const k = i * 7 % 3; return <g key={i} transform={`translate(${i % sky.w * 100} ${Math.floor(i / sky.w) * 100})`}>
      <rect x="4" y="4" width="92" height="92" rx="16" className="nv-cell" />
      {rock && <><path d={ROCK[k]} fill="#7587B5" /><path d={ROCK[k]} fill="#4D5F92" transform="translate(12 14) scale(.86)" /><circle cx={40 + k * 6} cy="40" r="8" fill="#5D6FA3" /><circle cx={60 - k * 3} cy="62" r="6" fill="#33447A" /></>}</g>; })}
  </svg>;
});
export type Fx = '' | 'crash' | 'win';
/** at/turn: vị trí và hướng tàu (turn cộng dồn để không xoay ngược vòng). push: tàu chúi về phía vật cản khi va. */
export function Board({ sky, lesson, skin, at, turn, got, trail, flying, fx, ms }: { sky: Sky; lesson: number; skin: string; at: number; turn: number; got: number; trail: number[]; flying: boolean; fx: Fx; ms: number }) {
  const x = at % sky.w, y = Math.floor(at / sky.w), cell = 100 / sky.w, g = sky.goal, dir = (turn % 4 + 4) % 4;
  const label = `Bản đồ ${sky.w} cột, ${sky.h} hàng. Tàu ở cột ${x + 1}, hàng ${y + 1}, mũi hướng ${['lên', 'sang phải', 'xuống', 'sang trái'][dir]}. Hành tinh ở cột ${g % sky.w + 1}, hàng ${Math.floor(g / sky.w) + 1}. Còn ${sky.stars.length - sky.stars.filter((_, i) => got & 1 << i).length} ngôi sao.`;
  return <div className={`nv-board ${fx ? 'nv-' + fx : ''}`} role="img" aria-label={label} style={{ '--w': sky.w, '--h': sky.h, '--ms': ms + 'ms' } as CSSProperties}>
    <Field sky={sky} />
    <svg className="nv-field" viewBox={`0 0 ${sky.w * 100} ${sky.h * 100}`} aria-hidden>
      <polyline className="nv-trail" points={trail.map((i) => `${i % sky.w * 100 + 50},${Math.floor(i / sky.w) * 100 + 50}`).join(' ')} />
      <circle className="nv-pad" cx={g % sky.w * 100 + 50} cy={Math.floor(g / sky.w) * 100 + 50} r="44" />
      {sky.stars.map((s, i) => <g key={s} transform={`translate(${s % sky.w * 100} ${Math.floor(s / sky.w) * 100})`}><path d={STAR} className={'nv-star' + (got & 1 << i ? ' got' : '')} /></g>)}
    </svg>
    <div className="nv-thing nv-goal" style={{ width: cell + '%', transform: `translate(${g % sky.w * 100}%, ${Math.floor(g / sky.w) * 100}%)` }}><Planet id={lesson} size={120} /></div>
    <div className="nv-thing nv-ship" style={{ width: cell + '%', transform: `translate(${x * 100}%, ${y * 100}%)` }}>
      <div className="nv-push" style={fx === 'crash' ? { transform: `translate(${[0, 34, 0, -34][dir]}%, ${[-34, 0, 34, 0][dir]}%)` } : undefined}>
        <div className={'nv-turn' + (flying ? ' on' : '')} style={{ transform: `rotate(${turn * 90}deg)` }}><i className="nv-nose" /><span className={fx === 'crash' ? 'sad' : 'fly'}><Ro mood={fx === 'crash' ? 'sad' : 'fly'} skin={skin} size={100} /></span></div>
        {fx === 'crash' && <svg className="nv-bang" viewBox="0 0 100 100" aria-hidden><path d="M50 4l10 24 24-12-10 25 22 9-22 9 10 25-24-12-10 24-10-24-24 12 10-25-22-9 22-9-10-25 24 12Z" /></svg>}
      </div>
    </div>
  </div>;
}
