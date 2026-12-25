import { useLayoutEffect, useRef, useState } from 'react';
import type { CSSProperties, KeyboardEvent, PointerEvent } from 'react';
import { ArrowDown, ArrowUp, Check, GripVertical, X } from 'lucide-react';
import type { AnswerResult, PublicQuestion } from '../../../shared/types.ts';
import { tokens } from '../../lib/highlight.ts';
import { sfx } from '../../lib/sound.ts';
import { Code } from '../../ui/kit.tsx';
import { looksCode } from './draft.ts';
import type { Draft } from './draft.ts';

interface P { q: PublicQuestion; draft: Draft | undefined; onChange: (d: Draft) => void; result?: AnswerResult }
const calm = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
const Tokens = ({ code }: { code: string }) => <>{tokens(code).map((t, i) => t.c ? <span key={i} className={t.c}>{t.t}</span> : t.t)}</>;

/** Phần trả lời của một câu. Có `result` thì chuyển sang chế độ xem lại: khoá và hiện đáp án. */
export function Answer(p: P) {
  switch (p.q.kind) {
    case 'choice': return <Options {...p} labels={p.q.options!} values={p.q.options!.map((_, i) => i)} />;
    case 'bool': return <Options {...p} labels={['Đúng', 'Sai']} values={[true, false]} two />;
    case 'output': return <Output {...p} />;
    case 'blank': return <Blank {...p} />;
    case 'order': return <Order {...p} />;
    case 'match': return <Match {...p} />;
  }
}

/* ---------- Chọn đáp án, đúng/sai ---------- */
function Options({ draft, onChange, result, labels, values, two }: P & { labels: string[]; values: (number | boolean)[]; two?: boolean }) {
  const box = useRef<HTMLDivElement>(null); const at = values.indexOf(draft as number);
  const pick = (i: number) => { if (result) return; onChange(values[i]); sfx('tap'); };
  const key = (e: KeyboardEvent) => {
    const step = { ArrowDown: 1, ArrowRight: 1, ArrowUp: -1, ArrowLeft: -1 }[e.key]; if (!step || result) return;
    e.preventDefault(); const i = at < 0 ? 0 : (at + step + values.length) % values.length; pick(i); (box.current!.children[i] as HTMLElement).focus();
  };
  return <div className={'qz-opts' + (two ? ' two' : '')} role="radiogroup" aria-label="Đáp án" ref={box} onKeyDown={key}>{labels.map((l, i) => {
    const right = result && result.solution === values[i], wrong = result && !right && at === i;
    return <button key={i} type="button" role="radio" aria-checked={at === i} aria-disabled={!!result} tabIndex={at === i || (at < 0 && i === 0) ? 0 : -1} className={'qz-opt' + (right ? ' ok' : wrong ? ' bad' : '')} onClick={() => pick(i)}>
      <i aria-hidden>{right ? <Check size={20} strokeWidth={3} /> : wrong ? <X size={20} strokeWidth={3} /> : i + 1}</i><span className={looksCode(l) ? 'mono' : ''}>{l}</span>
      {right && <span className="sr">, đáp án đúng</span>}{wrong && <span className="sr">, em đã chọn, chưa đúng</span>}</button>;
  })}</div>;
}

/* ---------- Gõ kết quả in ra ---------- */
function Output({ draft, onChange, result }: P) {
  const v = (draft as string) ?? '';
  if (result) {
    const want = String(result.solution).split('\n'), got = v.replace(/\s+$/, '').split('\n');
    return <div className={'qz-terms' + (result.correct ? '' : ' two')}>
      <figure className="qz-term"><figcaption>Em gõ</figcaption><pre>{got.map((l, i) => <span key={i} className={result.correct || l.trimEnd() === want[i]?.trimEnd() ? 'same' : 'diff'}>{l || ' '}</span>)}</pre></figure>
      {!result.correct && <figure className="qz-term"><figcaption>Máy in ra</figcaption><pre>{want.map((l, i) => <span key={i} className="same">{l || ' '}</span>)}</pre></figure>}
    </div>;
  }
  return <label className="qz-term"><span className="qz-cap">Em là máy tính: gõ những gì hiện trên màn hình</span>
    <textarea data-first value={v} rows={Math.min(8, Math.max(3, v.split('\n').length + 1))} maxLength={2000} spellCheck={false} autoCapitalize="off" autoCorrect="off" autoComplete="off" onChange={(e) => onChange(e.target.value)} /></label>;
}

/* ---------- Điền vào chỗ trống ngay trong code ---------- */
function Blank({ q, draft, onChange, result }: P) {
  const n = q.blanks ?? 1, v = (draft as string[]) ?? Array<string>(n).fill(''), sol = result?.solution as string[] | undefined;
  const draw = (hole: (i: number) => React.ReactNode) => { let k = 0; return tokens(q.code ?? '').map((t, i) => t.t.includes('___') ? <span key={i} className={t.c}>{t.t.split('___').map((part, j) => <span key={j}>{j > 0 && hole(k++)}{part}</span>)}</span> : t.c ? <span key={i} className={t.c}>{t.t}</span> : t.t); };
  return <div className="qz-stack"><pre className="code qz-blank"><code>{draw((i) => result
    ? <b className={'qz-hole ' + (result.correct || v[i]?.trim() === sol![i] ? 'ok' : n === 1 ? 'bad' : 'other')}>{v[i]}</b>
    : <input data-first={i === 0 ? true : undefined} data-hole value={v[i]} aria-label={`Chỗ trống ${i + 1} trên ${n}`} style={{ width: `calc(${Math.max(4, [...v[i]].length + 1)}ch + 18px)` }} maxLength={80} spellCheck={false} autoCapitalize="off" autoCorrect="off" autoComplete="off" onChange={(e) => onChange(v.map((x, j) => j === i ? e.target.value : x))} />)}</code></pre>
    {result && !result.correct && <div><p className="qz-sub">Cách viết đúng</p><pre className="code qz-blank" tabIndex={0}><code>{draw((i) => <b className="qz-hole ok">{sol![i]}</b>)}</code></pre></div>}</div>;
}

/* ---------- Xếp dòng code ---------- */
function Order({ q, draft, onChange, result }: P) {
  const lines = q.lines!, order = (draft as number[]) ?? lines.map((_, i) => i);
  const list = useRef<HTMLOListElement>(null), tops = useRef(new Map<number, number>());
  const drag = useRef<{ id: number; grab: number; y: number } | null>(null);
  const [held, setHeld] = useState<number | null>(null), [say, setSay] = useState('');
  const row = (id: number) => list.current!.querySelector<HTMLElement>(`[data-row="${id}"]`)!;
  const follow = () => { const d = drag.current; if (!d) return; const el = row(d.id); el.style.transform = `translateY(${d.y - d.grab - el.offsetTop}px)`; };
  // Dòng bị đẩy trượt về chỗ mới thay vì nhảy.
  useLayoutEffect(() => {
    for (const id of order) {
      const el = row(id), was = tops.current.get(id); tops.current.set(id, el.offsetTop);
      if (drag.current?.id !== id && was !== undefined && was !== el.offsetTop && !calm()) el.animate([{ transform: `translateY(${was - el.offsetTop}px)` }, { transform: 'none' }], { duration: 200, easing: 'cubic-bezier(.2,.8,.2,1)' });
    }
    follow();
  }, [order.join()]);
  const move = (id: number, by: number) => {
    const i = order.indexOf(id), j = i + by; if (result || j < 0 || j >= order.length) return;
    const o = [...order]; o.splice(i, 1); o.splice(j, 0, id); onChange(o); setSay(`Dòng này giờ ở vị trí ${j + 1} trên ${o.length}`);
  };
  const down = (e: PointerEvent<HTMLElement>, id: number) => {
    const t = e.target as HTMLElement; if (result || e.button || t.closest('.qz-move') || (e.pointerType !== 'mouse' && !t.closest('.qz-grip'))) return;
    const r = e.currentTarget.getBoundingClientRect(), top = list.current!.getBoundingClientRect().top;
    e.currentTarget.setPointerCapture(e.pointerId); drag.current = { id, grab: e.clientY - r.top, y: e.clientY - top }; setHeld(id); sfx('tap');
  };
  const drift = (e: PointerEvent) => {
    const d = drag.current; if (!d) return; d.y = e.clientY - list.current!.getBoundingClientRect().top;
    const el = row(d.id), mid = d.y - d.grab + el.offsetHeight / 2, i = order.indexOf(d.id);
    const up = i > 0 ? row(order[i - 1]) : null, dn = i < order.length - 1 ? row(order[i + 1]) : null;
    if (up && mid < up.offsetTop + up.offsetHeight / 2) move(d.id, -1); else if (dn && mid > dn.offsetTop + dn.offsetHeight / 2) move(d.id, 1); else follow();
  };
  const drop = () => { const d = drag.current; if (!d) return; const el = row(d.id), from = el.style.transform; drag.current = null; setHeld(null); el.style.transform = ''; if (!calm() && from) el.animate([{ transform: from }, { transform: 'none' }], { duration: 180, easing: 'ease-out' }); };
  const sol = result?.solution as string[] | undefined;
  return <div className="qz-stack"><ol className="qz-order" ref={list}>{order.map((id, i) => {
    const l = lines[id], indent = l.length - l.trimStart().length, ok = result && (result.correct || sol![i] === l);
    return <li key={id} data-row={id} className={(held === id ? 'held' : '') + (result ? ok ? ' ok' : ' bad' : '')} onPointerDown={(e) => down(e, id)} onPointerMove={drift} onPointerUp={drop} onPointerCancel={drop}>
      {result ? <i className="qz-mark">{ok ? <Check size={18} strokeWidth={3} aria-label="Đúng chỗ" /> : <X size={18} strokeWidth={3} aria-label="Chưa đúng chỗ" />}</i>
        : <button type="button" data-first={i === 0 ? true : undefined} className="qz-grip" aria-label={`Dòng ${i + 1}: ${l.trim()}. Bấm mũi tên lên hoặc xuống để đổi chỗ`} onKeyDown={(e) => { const by = { ArrowUp: -1, ArrowDown: 1 }[e.key]; if (by) { e.preventDefault(); move(id, by); } }}><GripVertical size={20} /></button>}
      <code style={{ paddingLeft: `${indent}ch`, '--in': `${indent}ch` } as CSSProperties} className={indent ? 'in' : ''}><Tokens code={l.trimStart()} /></code>
      {!result && <span className="qz-moves"><button type="button" className="qz-move" aria-label="Đưa dòng này lên" disabled={i === 0} onClick={() => { move(id, -1); sfx('tap'); }}><ArrowUp size={20} /></button><button type="button" className="qz-move" aria-label="Đưa dòng này xuống" disabled={i === order.length - 1} onClick={() => { move(id, 1); sfx('tap'); }}><ArrowDown size={20} /></button></span>}
    </li>;
  })}</ol><span className="sr" aria-live="polite">{say}</span>
    {result && !result.correct && <div><p className="qz-sub">Thứ tự đúng</p><Code>{sol!.join('\n')}</Code></div>}</div>;
}

/* ---------- Nối hai cột ---------- */
const INK = ['#0b6e80', '#c4417f', '#6a4fbd', '#a65a10', '#2a7a4a', '#33508f', '#8a3a2a'];
function Match({ q, draft, onChange, result }: P) {
  const left = q.left!, right = q.right!, v = (draft as number[]) ?? left.map(() => -1), sol = result?.solution as string[] | undefined;
  const box = useRef<HTMLDivElement>(null); const [pick, setPick] = useState<['l' | 'r', number] | null>(null);
  const [wires, setWires] = useState<string[]>([]);
  useLayoutEffect(() => {
    const draw = () => { const b = box.current; if (!b) return; setWires(v.map((r, l) => {
      if (r < 0) return ''; const a = b.querySelector<HTMLElement>(`[data-l="${l}"]`)!, z = b.querySelector<HTMLElement>(`[data-r="${r}"]`)!;
      const x1 = a.offsetLeft + a.offsetWidth, y1 = a.offsetTop + a.offsetHeight / 2, x2 = z.offsetLeft, y2 = z.offsetTop + z.offsetHeight / 2, m = (x1 + x2) / 2; return `M${x1} ${y1}C${m} ${y1} ${m} ${y2} ${x2} ${y2}`; })); };
    draw(); const o = new ResizeObserver(draw); o.observe(box.current!); return () => o.disconnect();
  }, [v.join()]);
  const tap = (s: 'l' | 'r', i: number) => {
    if (result) return; sfx('tap'); if (!pick || pick[0] === s) { setPick(pick && pick[1] === i ? null : [s, i]); return; }
    const l = s === 'l' ? i : pick[1], r = s === 'r' ? i : pick[1]; onChange(v.map((x, k) => k === l ? r : x === r ? -1 : x)); setPick(null);
  };
  const good = (l: number) => result!.correct || sol![l] === right[v[l]];
  const cell = (s: 'l' | 'r', i: number, text: string) => {
    const l = s === 'l' ? (v[i] >= 0 ? i : -1) : v.indexOf(i), on = pick?.[0] === s && pick[1] === i;
    const partner = l < 0 ? '' : s === 'l' ? right[v[l]] : left[l];
    return <button key={i} type="button" {...{ ['data-' + s]: i }} data-first={s === 'l' && i === 0 ? true : undefined} aria-pressed={on} aria-disabled={!!result} aria-label={text + (partner ? `, đang nối với ${partner}` : ', chưa nối') + (result && l >= 0 ? good(l) ? ', đúng' : ', chưa đúng' : '')}
      className={'qz-cell' + (on ? ' on' : '') + (pick && pick[0] !== s ? ' aim' : '') + (looksCode(text) ? ' mono' : '')} style={l < 0 ? undefined : { '--w': result ? good(l) ? 'var(--ok)' : 'var(--bad)' : INK[l % INK.length] } as CSSProperties} data-wired={l >= 0 || undefined} onClick={() => tap(s, i)}>{text}</button>;
  };
  return <div className="qz-stack"><div className="qz-match" ref={box}>
    <div>{left.map((t, i) => cell('l', i, t))}</div><div>{right.map((t, i) => cell('r', i, t))}</div>
    <svg aria-hidden>{wires.map((d, l) => d && <path key={l} d={d} stroke={result ? good(l) ? 'var(--ok)' : 'var(--bad)' : INK[l % INK.length]} strokeDasharray={result && !good(l) ? '7 7' : undefined} />)}</svg></div>
    {result && !result.correct && <div><p className="qz-sub">Cặp đúng</p><ul className="qz-pairs">{left.map((t, l) => !good(l) && <li key={l}><span className={looksCode(t) ? 'mono' : ''}>{t}</span><span aria-label="nối với">→</span><b className={looksCode(sol![l]) ? 'mono' : ''}>{sol![l]}</b></li>)}</ul></div>}</div>;
}
