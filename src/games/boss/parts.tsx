import type { ReactNode } from 'react';
export type Mood = 'idle' | 'windup' | 'attack' | 'hit' | 'laugh' | 'dead';
export const INK = '#0A1A3C';
export function T({ x, y, s, c, r = 0, children, mid = true }: { x: number; y: number; s: number; c: string; r?: number; children: ReactNode; mid?: boolean }) {
  return <text x={x} y={y} fontSize={s} fill={c} fontFamily="JetBrains Mono, monospace" fontWeight="700" textAnchor={mid ? 'middle' : 'start'} transform={r ? `rotate(${r} ${x} ${y})` : undefined}>{children}</text>;
}
export const STAR = 'M0-1C.12-.3.3-.12 1 0 .3.12.12.3 0 1-.12.3-.3.12-1 0-.3-.12-.12-.3 0-1Z';
