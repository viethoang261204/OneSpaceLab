import type { CSSProperties } from 'react';
import type { Look } from '../../shared/types.ts';
import '../styles/hero.css';

/** Hình nhân vật do ChatGPT vẽ, đã tách nền. Trang phục có hai bản: nam và nữ. */
export const art = (name: string) => `${import.meta.env.BASE_URL}art/nv/${name}.webp`;
export const wear = (item: string, l: Look) => item.startsWith('do-') ? `${item}-${l.gender ?? 'nam'}` : item;

export function Gem({ size = 20 }: { size?: number }) { return <img className="gem" src={art('gem')} alt="" width={size} height={Math.round(size * 0.85)} />; }
export function Hero({ look, alt = '' }: { look: Look; alt?: string }) { return <img className="hero" src={art(wear(look.do, look))} alt={alt} width={444} height={614} draggable={false} />; }
export function Face({ look, size }: { look: Look; size: number }) { return <img className="face" src={art(wear(look.do, look) + '-mat')} alt="" width={size} height={size} draggable={false} />; }

/** Ô cửa sổ của từng tàu: tâm x, tâm y, đường kính, tính theo % của hình. */
const PANE: Record<string, [number, number, number]> = {
  'tau-san-ho': [50.2, 43.4, 31.1], 'tau-bac-ha': [50.2, 43.6, 31.1], 'tau-but-chi': [50.1, 42.2, 23.6], 'tau-ca-map': [50, 41.7, 23.8], 'tau-kem': [50.2, 49.6, 22.4],
  'tau-ong': [49.9, 47.6, 23.5], 'tau-rong': [50.1, 45.6, 23.9], 'tau-pha-le': [50.1, 43.3, 24.9], 'tau-dem-sao': [50, 42.6, 25], 'tau-phuong-hoang': [50.1, 42.6, 23.7],
};
/** Tên lửa của em: vòng bay ở sau, rồi đuôi lửa, thân tàu, và em ngồi trong cửa sổ. fly = phụt lửa dài. */
export function Ship({ look, size, fly }: { look: Look; size?: number; fly?: boolean }) {
  const [x, y, d] = PANE[look.tau] ?? PANE['tau-san-ho'];
  return <div className={'ship' + (fly ? ' fly' : '')} style={size ? { width: size } : undefined}>
    {look.vong && <img className="ship-ring" src={art(look.vong)} alt="" draggable={false} />}
    <img className="ship-fire" src={art(look.lua)} alt="" draggable={false} />
    <img className="ship-body" src={art(look.tau)} alt="" draggable={false} />
    {look.gender && <span className="ship-pane" style={{ left: x + '%', top: y + '%', width: d + '%' } as CSSProperties}><Face look={look} size={80} /></span>}
  </div>;
}
