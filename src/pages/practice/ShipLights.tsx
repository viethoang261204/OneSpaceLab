import { SKINS } from '../../../shared/catalog.ts';
export type Lamp = 'off' | 'run' | 'ok' | 'bad';
/** Tàu Rô nằm ngang: mỗi kiểm tra là một ô cửa sổ trên thân, đạt thì sáng đèn; sáng hết thì nổ máy. */
export function ShipLights({ lamps, skin }: { lamps: Lamp[]; skin: string }) {
  const c = SKINS[skin] ?? SKINS.coral, n = lamps.length, ok = lamps.filter((l) => l === 'ok').length, go = n > 0 && ok === n;
  const x0 = 78, end = x0 + n * 58 + 6, w = end + 128;
  return <svg className={'pr-ship' + (go ? ' go' : '')} viewBox={`0 0 ${w} 120`} style={{ maxWidth: w * 1.05 }} role="img" aria-label={`Tàu Rô sáng ${ok} trên ${n} đèn`}>
    <g className="pr-ship-body">
      {go && <path className="pr-flame" d="M50 40Q-6 60 4 60-6 60 50 80Z" fill="#BFEBF5" stroke="#45D0E8" strokeWidth="4" strokeLinejoin="round" />}
      <path d="M92 32C78 8 56 2 34 6c12 12 16 22 14 34ZM92 88c-14 24-36 30-58 26 12-12 16-22 14-34Z" fill={c.fin} />
      <path d={`M46 42q0-14 16-14H${end}c44 0 84 14 116 32-32 18-72 32-116 32H62q-16 0-16-14Z`} fill={c.body} />
      <path d={`M46 66q40 6 ${end - 46} 4 60 0 116-10c-32 18-72 32-116 32H62q-16 0-16-14Z`} fill={c.fin} opacity=".35" />
      {lamps.map((l, i) => <g key={i} className={'pr-lamp ' + l} transform={`translate(${x0 + 26 + i * 58} 60)`}>
        <circle r="23" fill="#fff" /><circle className="glass" r="18" fill={l === 'ok' ? '#FFD36E' : c.eye} />
        {l === 'run' && <circle className="spin" r="12" fill="none" stroke="#45D0E8" strokeWidth="4" strokeDasharray="22 54" strokeLinecap="round" />}
        {l === 'ok' && <path d="M-8 0l6 7L9-7" fill="none" stroke="#0A1A3C" strokeWidth="4.5" strokeLinecap="round" strokeLinejoin="round" />}
        {l === 'bad' && <path d="M-6-6 6 6M6-6-6 6" stroke="#F5A08D" strokeWidth="4" strokeLinecap="round" />}
      </g>)}
      <g transform={`translate(${end + 36} 58)`}><circle r="22" fill="#fff" /><circle r="17" fill={c.eye} />{go ? <path d="M-9 4q9-13 18 0" fill="none" stroke="#fff" strokeWidth="5" strokeLinecap="round" /> : <><circle cx="6" cy="-5" r="6" fill="#fff" /><circle cx="-4" cy="6" r="2.6" fill="#fff" opacity=".8" /></>}</g>
    </g></svg>;
}
