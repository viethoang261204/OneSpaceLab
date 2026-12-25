import { SKINS } from '../../shared/catalog.ts';
export type RoMood = 'hi' | 'think' | 'cheer' | 'sad' | 'sleep' | 'fly';
/** Tàu Rô: tên lửa trong logo, ô cửa sổ chính là con mắt. */
export function Ro({ mood = 'hi', skin = 'coral', size = 140, title }: { mood?: RoMood; skin?: string; size?: number; title?: string }) {
  const c = SKINS[skin] ?? SKINS.coral; const tilt = { hi: -8, think: 10, cheer: 0, sad: 16, sleep: 24, fly: 38 }[mood];
  return (
    <svg width={size} height={size} viewBox="0 0 200 200" role={title ? 'img' : undefined} aria-label={title} aria-hidden={title ? undefined : true} style={{ overflow: 'visible', flex: 'none' }}>
      <g transform={`rotate(${tilt} 100 100)`}>
        {(mood === 'cheer' || mood === 'fly') && <path d="M84 154q16 52 16 44 0 8 16-44Z" fill="#BFEBF5" stroke="#45D0E8" strokeWidth="5" strokeLinejoin="round"><animate attributeName="d" dur=".35s" repeatCount="indefinite" values="M84 154q16 52 16 44 0 8 16-44Z;M84 154q16 34 16 26 0 8 16-26Z;M84 154q16 52 16 44 0 8 16-44Z" /></path>}
        <path d="M66 98C40 112 34 134 38 160c12-14 24-18 36-16Z" fill={c.fin} /><path d="M134 98c26 14 32 36 28 62-12-14-24-18-36-16Z" fill={c.fin} />
        <path d="M100 10c34 28 46 68 34 124-3 13-8 20-14 24H80c-6-4-11-11-14-24C54 78 66 38 100 10Z" fill={c.body} />
        <path d="M100 10c34 28 46 68 34 124-3 13-8 20-14 24h-14c22-46 20-104-6-148Z" fill={c.fin} opacity=".35" />
        <circle cx="100" cy="82" r="30" fill="#fff" /><circle cx="100" cy="82" r="24" fill={c.eye} />
        {mood === 'sleep' || mood === 'cheer' ? <path d={mood === 'cheer' ? 'M86 87q14-18 28 0' : 'M86 80q14 14 28 0'} fill="none" stroke="#fff" strokeWidth="6" strokeLinecap="round" /> : <><circle cx={mood === 'think' ? 108 : 92} cy={mood === 'sad' ? 90 : 74} r="8" fill="#fff" /><circle cx={mood === 'think' ? 97 : 107} cy={mood === 'sad' ? 79 : 90} r="3.5" fill="#fff" opacity=".8" /></>}
        <path d={mood === 'sad' ? 'M88 132q12-10 24 0' : mood === 'think' || mood === 'sleep' ? 'M92 128h16' : 'M84 122q16 18 32 0'} fill="none" stroke={c.eye} strokeWidth="6" strokeLinecap="round" />
      </g>
      {mood === 'hi' && <path d="M166 34l5 13 13 5-13 5-5 13-5-13-13-5 13-5Z" fill="#FFD36E" />}
      {mood === 'think' && <g fill="#45D0E8"><circle cx="158" cy="52" r="5" /><circle cx="170" cy="36" r="7" /><circle cx="184" cy="16" r="10" /></g>}
      {mood === 'cheer' && <g fill="#FFD36E"><path d="M26 40l5 13 13 5-13 5-5 13-5-13-13-5 13-5Z" /><path d="M172 20l6 15 15 6-15 6-6 15-6-15-15-6 15-6Z" /></g>}
    </svg>
  );
}
