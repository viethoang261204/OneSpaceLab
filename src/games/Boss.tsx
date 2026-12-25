import '../styles/game-boss.css';
import { useCallback, useEffect, useRef, useState } from 'react';
import type { CSSProperties } from 'react';
import { ArrowRight, Check, Heart, Pause, Swords, X } from 'lucide-react';
import { tokens } from '../lib/highlight.ts';
import { sfx } from '../lib/sound.ts';
import { Ro } from '../ui/Ro.tsx';
import type { RoMood } from '../ui/Ro.tsx';
import type { GameProps } from './types.ts';
import { BOSSES } from './boss/bosses.tsx';
import { Deck } from './boss/deck.ts';
import type { Ask } from './boss/deck.ts';
import { STAR } from './boss/parts.tsx';
import type { Mood } from './boss/parts.tsx';

export const how = [
  'Trả lời đúng để Rô bắn trùm. Đúng 3 câu liền nhau, Rô tung tuyệt chiêu.',
  'Vòng tròn quanh trùm đầy dần là trùm sắp ra đòn. Trả lời kịp thì chặn được, sai hoặc hết giờ thì mất 1 trong 4 tim.',
  'Chạm vào đáp án, hoặc bấm phím 1 đến 4.',
];
const HP = 16, HEARTS = 4, RAGE_AT = 8, FINAL_AT = 2;
type Stage = 'intro' | 'ask' | 'right' | 'wrong' | 'phase' | 'ko' | 'lost';
interface S { stage: Stage; hp: number; hearts: number; combo: number; best: number; right: number; asked: number; phase: 1 | 2 | 3; q: Ask | null; picked: number | null; late: boolean; act: 'none' | 'fire' | 'super' | 'final' | 'block' | 'strike'; impact: boolean; ko: 0 | 1 | 2 | 3; line: string }
const pick = <T,>(a: T[]) => a[Math.floor(Math.random() * a.length)];

export function Game({ data, lessonId, skin, onFinish }: GameProps) {
  const art = BOSSES[lessonId] ? lessonId : 1, boss = BOSSES[art], root = useRef<HTMLDivElement>(null), [deck] = useState(() => new Deck(data));
  const [s, set] = useState<S>({ stage: 'intro', hp: HP, hearts: HEARTS, combo: 0, best: 0, right: 0, asked: 0, phase: 1, q: null, picked: null, late: false, act: 'none', impact: false, ko: 0, line: boss.hello });
  const [paused, setPaused] = useState(false); const now = useRef(s); now.current = s;
  const patch = useCallback((p: Partial<S>) => { now.current = { ...now.current, ...p }; set(now.current); }, []);
  const timers = useRef(new Set<number>()), ended = useRef(false), stamp = useRef(0);
  const later = useCallback((ms: number, fn: () => void) => { const id = window.setTimeout(() => { timers.current.delete(id); fn(); }, ms); timers.current.add(id); }, []);
  useEffect(() => { const t = timers.current; return () => { t.forEach(clearTimeout); t.clear(); }; }, []);

  const finish = () => {
    if (ended.current) return; ended.current = true; const c = now.current, won = c.stage === 'ko', pct = c.asked ? c.right / c.asked * 100 : 0;
    // Thua thì chưa đủ một sao: sao đầu tiên của trò này là "Hạ trùm".
    onFinish({ score: won ? pct : Math.min(39, pct), won, lines: [`Em trả lời đúng ${c.right} trên ${c.asked} câu.`, `Chuỗi đúng dài nhất: ${c.best} câu.`, won ? (c.hearts === HEARTS ? `Hạ ${boss.name} mà không mất tim nào!` : `Hạ ${boss.name}, còn ${c.hearts} tim.`) : `${boss.name} còn ${Math.ceil(c.hp / HP * 100)}% máu. Ôn lại rồi đấu tiếp nhé.`] });
  };
  const next = () => { const c = now.current; root.current?.style.setProperty('--t', '0'); patch({ stage: 'ask', q: deck.next(c.phase === 3), picked: null, late: false, act: 'none', impact: false, line: '' }); };
  const start = () => { if (now.current.stage !== 'intro') return; sfx('launch'); next(); };
  const after = () => {
    const c = now.current, phase = c.hp <= FINAL_AT ? 3 : c.hp <= RAGE_AT ? 2 : 1;
    if (phase === c.phase) return next();
    sfx('boom'); patch({ stage: 'phase', phase, act: 'none', impact: false, line: phase === 3 ? boss.last : boss.rage }); later(2600, next);
  };
  const answer = (i: number | null) => {
    const c = now.current; if (c.stage !== 'ask' || !c.q) return; stamp.current = performance.now();
    if (i === c.q.answer) {
      const combo = c.combo + 1, final = c.phase === 3, sup = combo % 3 === 0, act = final ? 'final' : sup ? 'super' : c.late ? 'block' : 'fire', hit = final ? 900 : sup ? 720 : 400;
      patch({ stage: final ? 'ko' : 'right', picked: i, combo, best: Math.max(c.best, combo), right: c.right + 1, asked: c.asked + 1, act, line: '' }); sfx(final || sup ? 'launch' : 'shoot');
      later(hit, () => { sfx('boom'); if (!final) later(120, () => sfx('good')); patch({ impact: true, hp: final ? 0 : Math.max(FINAL_AT, c.hp - (sup ? 2 : 1)), line: final ? '' : pick(boss.hurt), ko: final ? 1 : 0 }); });
      if (!final) return later(hit + (sup ? 1500 : 1150), after);
      [1350, 1750, 2150].forEach((t) => later(t, () => sfx('boom'))); later(2700, () => patch({ ko: 2, line: boss.bye })); later(5600, () => { sfx('launch'); patch({ ko: 3, line: '' }); }); later(9600, finish);
    } else {
      deck.miss(c.q); patch({ stage: 'wrong', picked: i, combo: 0, asked: c.asked + 1, act: 'strike', line: '' }); sfx('shoot');
      later(480, () => { sfx('bad'); patch({ impact: true, hearts: c.hearts - 1 }); }); later(1500, () => now.current.stage === 'wrong' && patch({ act: 'none', line: boss.laugh }));
    }
  };
  const goOn = () => {
    const c = now.current; if (c.stage !== 'wrong' || !c.impact || performance.now() - stamp.current < 600) return;
    if (c.hearts > 0) return next();
    patch({ stage: 'lost', act: 'none', line: boss.laugh }); later(3600, finish);
  };
  const fns = useRef({ answer, goOn, start, finish }); fns.current = { answer, goOn, start, finish };

  // Đồng hồ đòn đánh: chỉ ghi biến CSS --t (0 -> 1), không setState mỗi khung hình.
  useEffect(() => {
    if (s.stage !== 'ask' || !s.q || paused) return;
    let raf = 0, last = performance.now(); const el = root.current!, total = s.q.secs * (s.phase === 2 ? .85 : 1) * 1000; let t = Number(el.style.getPropertyValue('--t')) || 0;
    const tick = (n: number) => {
      t = Math.min(1, t + Math.min(100, Math.max(0, n - last)) / total); last = n; el.style.setProperty('--t', t.toFixed(4));
      if (t >= .6 && !now.current.late) patch({ late: true, line: pick(boss.taunts) });
      if (t >= 1) return fns.current.answer(null); raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick); return () => cancelAnimationFrame(raf);
  }, [s.stage, s.q, s.phase, paused, boss, patch]);
  useEffect(() => { const f = () => document.hidden && ['ask', 'right', 'phase'].includes(now.current.stage) && setPaused(true); document.addEventListener('visibilitychange', f); return () => document.removeEventListener('visibilitychange', f); }, []);
  useEffect(() => {
    const f = (e: KeyboardEvent) => {
      if (e.ctrlKey || e.metaKey || e.altKey || e.repeat) return; const go = (e.key === 'Enter' || e.key === ' ') && !(e.target instanceof Element && e.target.closest('button, a')), c = now.current;
      if (paused) { if (go) { e.preventDefault(); setPaused(false); } return; }
      if (go && ['intro', 'wrong', 'ko'].includes(c.stage)) { e.preventDefault(); if (c.stage === 'intro') fns.current.start(); else if (c.stage === 'wrong') fns.current.goOn(); else if (c.ko >= 2) fns.current.finish(); return; }
      const n = Number(e.key) - 1; if (c.stage === 'ask' && c.q && n >= 0 && n < c.q.options.length) { e.preventDefault(); fns.current.answer(n); }
    };
    addEventListener('keydown', f); return () => removeEventListener('keydown', f);
  }, [paused]);

  const { q } = s, rage = s.phase > 1, struck = s.impact && ['fire', 'block', 'super', 'final'].includes(s.act);
  const mood: Mood = s.stage === 'ko' ? (s.ko >= 2 ? 'dead' : s.ko === 1 ? 'hit' : 'windup') : struck ? 'hit' : s.act === 'strike' ? 'attack' : s.stage === 'wrong' || s.stage === 'lost' ? 'laugh' : s.stage === 'phase' ? 'attack' : s.late ? 'windup' : 'idle';
  const ro: RoMood = s.stage === 'ko' ? (s.ko >= 2 ? 'cheer' : 'fly') : s.act === 'super' ? 'fly' : s.stage === 'right' ? 'cheer' : s.stage === 'lost' || (s.stage === 'wrong' && s.impact) ? 'sad' : s.stage === 'intro' ? 'hi' : 'think';
  const shout = !struck && s.act !== 'strike' ? '' : s.act === 'final' ? 'Hạ gục!' : s.act === 'super' ? 'Tuyệt chiêu!' : s.act === 'block' ? 'Chặn đòn!' : s.act === 'fire' ? (s.combo > 1 ? `Trúng! x${s.combo}` : 'Trúng!') : s.impact ? 'Mất 1 tim' : '';
  return <div ref={root} className={`bo s-${s.stage}${rage ? ' rage' : ''}${s.late ? ' late' : ''}${s.phase === 3 ? ' last' : ''}`} style={{ '--c': boss.color, '--d': boss.dark } as CSSProperties}>
    <div className="bo-arena" key="arena"><Sky />
      <div className="bo-ground" />
      <svg className="bo-ring" viewBox="0 0 400 400" aria-hidden><circle cx="200" cy="200" r="182" className="in" /><circle cx="200" cy="200" r="182" className="rim" /><circle cx="200" cy="200" r="182" pathLength="1" className="fill" transform="rotate(-90 200 200)" /></svg>
      <div className={`bo-boss m-${mood} ko${s.ko}`} role="img" aria-label={boss.name}><div className="bo-flip"><svg viewBox="-10 -20 340 340" aria-hidden>{['', '-ko'].map((k) => <image key={k} href={`${import.meta.env.BASE_URL}art/trum-${art}${k}.webp`} x="0" y="-10" width="320" height="320" visibility={(k === '-ko') === (mood === 'hit' || mood === 'dead') ? undefined : 'hidden'} />)}{rage && mood !== 'dead' && <g className="bo-steam" fill="none" stroke="#EEF8FF" strokeWidth="9" strokeLinecap="round"><path d="M26 58q-16-12-4-26t-4-24" /><path d="M294 58q16-12 4-26t4-24" /></g>}</svg></div></div>
      <div className={`bo-ro a-${s.act}${s.act === 'strike' && s.impact ? ' ouch' : ''}`}><Ro mood={ro} skin={skin} size={140} title="Tàu Rô" /></div>
      {(s.act === 'fire' || s.act === 'block' || s.act === 'super') && !s.impact && <Shot kind="ro" n={s.asked} />}
      {s.act === 'final' && !s.impact && <div className="bo-beam" />}
      {(s.act === 'strike' && !s.impact || s.act === 'block' && !s.impact) && <svg className={'bo-shot from-boss' + (s.act === 'block' ? ' half' : '')} viewBox="-40 -40 80 80" aria-hidden>{boss.shot}</svg>}
      {s.impact && s.act !== 'none' && <Burst key={'b' + s.asked} at={s.act === 'strike' ? 'ro' : 'boss'} big={s.act === 'super' || s.act === 'final'} />}{s.impact && s.act === 'block' && <Burst key={'m' + s.asked} at="mid" />}
      {s.ko === 1 && [0, 1, 2, 3].map((i) => <Burst key={'k' + i} at="boss" big n={i} />)}
      {shout && <p key={'t' + s.asked + s.act} className={'bo-shout ' + (s.act === 'strike' ? 'bad' : '')} aria-hidden>{shout}</p>}
      {s.line && s.stage !== 'phase' && s.stage !== 'intro' && <p className="bo-say" key={s.line + s.asked}>{s.line}</p>}
      {!['intro', 'ko', 'phase'].includes(s.stage) && <div className="bo-hud"><div className="bo-me"><span className="bo-hearts" role="img" aria-label={`Còn ${s.hearts} tim`}>{Array.from({ length: HEARTS }, (_, i) => <Heart key={i} className={i < s.hearts ? 'on' : 'off'} />)}</span>
        <span className="bo-combo" role="img" aria-label={`Chuỗi đúng ${s.combo} câu`}>{[0, 1, 2].map((i) => <svg key={i} viewBox="-12 -12 24 24" className={i < (s.combo && s.combo % 3 === 0 && s.act === 'super' ? 3 : s.combo % 3) ? 'on' : ''}><path d={STAR} transform="scale(11)" /></svg>)}</span></div>
        <div className="bo-foe"><b>{boss.name}</b><div className="bo-hp" role="meter" aria-label="Máu của trùm" aria-valuemin={0} aria-valuemax={HP} aria-valuenow={s.hp}><i className="ghost" style={{ width: s.hp / HP * 100 + '%' }} /><i style={{ width: s.hp / HP * 100 + '%' }} /><em style={{ left: '50%' }} /><em style={{ left: FINAL_AT / HP * 100 + '%' }} /></div></div></div>}
      {s.stage === 'phase' && <div className="bo-banner"><h2>{s.phase === 3 ? 'Đòn cuối!' : `${boss.name} nổi giận!`}</h2><p>{s.line}</p></div>}
      {s.ko === 3 && <svg className="bo-twinkle" viewBox="-12 -12 24 24" aria-hidden><path d={STAR} transform="scale(11)" /></svg>}
    </div>
    <section className={`bo-panel ${s.stage === 'intro' || s.stage === 'ko' || s.stage === 'lost' || s.stage === 'phase' ? 'talk' : 'k-' + q?.kind}`} aria-label="Bảng điều khiển">
      {s.stage === 'intro' ? <div className="bo-talk"><h2>{boss.name}</h2><b>{boss.title}</b><p>“{boss.hello}”</p><button className="btn" onClick={start}><Swords size={20} />Vào trận</button></div>
        : s.stage === 'ko' ? <div className="bo-talk" aria-live="polite">{s.ko < 2 ? <p className="hint">Rô dồn hết năng lượng vào phát bắn cuối!</p> : <><h2>Đã hạ {boss.name}!</h2><p>Em đúng {s.right} trên {s.asked} câu.</p><button className="btn" onClick={finish}>Xem kết quả<ArrowRight size={20} /></button></>}</div>
        : s.stage === 'lost' ? <div className="bo-talk"><h2>Rô hết tim rồi</h2><p>Trùm còn {Math.ceil(s.hp / HP * 100)}% máu. Em xem lại thẻ ghi nhớ rồi đấu lại nhé.</p><button className="btn" onClick={finish}>Xem kết quả<ArrowRight size={20} /></button></div>
        : s.stage === 'phase' ? <div className="bo-talk"><p className="hint">{s.phase === 3 ? 'Trả lời đúng câu này để hạ gục trùm.' : 'Trùm ra đòn nhanh hơn một chút. Em cứ đọc kỹ rồi chọn.'}</p></div>
        : q && <Question q={q} s={s} answer={answer} goOn={goOn} />}
    </section>
    {paused && <div className="bo-pause" role="dialog" aria-label="Tạm dừng"><Pause size={44} /><h2>Đang tạm dừng</h2><p>Trùm đứng chờ em, không ra đòn đâu.</p><button className="btn" onClick={() => setPaused(false)}>Đấu tiếp</button></div>}
  </div>;
}

function Question({ q, s, answer, goOn }: { q: Ask; s: S; answer: (i: number) => void; goOn: () => void }) {
  const open = s.stage === 'ask', cls = (i: number) => open ? '' : i === q.answer ? ' ok' : i === s.picked ? ' bad' : ' dim';
  const why = useRef<HTMLDivElement>(null); useEffect(() => { if (s.stage === 'wrong') why.current?.scrollIntoView({ block: 'nearest' }); }, [s.stage]);
  const mark = (i: number) => !open && (i === q.answer ? <Check className="ic" aria-label="Đáp án đúng" /> : i === s.picked ? <X className="ic" aria-label="Em đã chọn" /> : null);
  return <><div className="bo-clock" aria-hidden><i /></div><div className="bo-q" key={q.key + s.asked * Number(open)}>
    <header><h2>{q.q}</h2>{q.again && <span className="bo-again">Câu này em gặp lại</span>}{q.note && <p className="bo-err">{q.note}</p>}</header>
    {q.code && <div className="bo-code">{q.code.map((l, n) => { const i = q.picks?.indexOf(n) ?? -1; return i >= 0 ? <button key={n} className={'ln pick' + cls(i)} disabled={!open} onClick={() => answer(i)}><kbd>{i + 1}</kbd><Src t={l} />{mark(i)}</button> : <div key={n} className={'ln' + (q.mark === n ? ' mark' : '')}><Src t={l} /></div>; })}</div>}
    {q.kind !== 'line' && <div className={`bo-opts n${q.options.length}`}>{q.options.map((o, i) => <button key={i} className={'opt' + cls(i)} disabled={!open} onClick={() => answer(i)}><kbd>{i + 1}</kbd>{o.code ? <Src t={o.text} dots={q.kind === 'fix'} /> : <span>{o.text}</span>}{mark(i)}</button>)}</div>}
    <div className="bo-why" ref={why} aria-live="polite">{s.stage === 'wrong' && <><p><b>{s.picked == null ? 'Hết giờ rồi. ' : 'Chưa đúng. '}Đáp án: {q.kind === 'line' ? 'dòng ' + (q.answer + 1) : q.options[q.answer].code ? <code>{q.options[q.answer].text.trim()}</code> : q.options[q.answer].text}.</b> {q.why ?? 'Em đọc lại câu hỏi cùng đáp án này nhé.'}</p><button className="btn sun" onClick={goOn}>{s.hearts > 0 ? 'Đấu tiếp' : 'Tiếp tục'}<ArrowRight size={20} /></button></>}</div>
  </div></>;
}
/** Dòng code tô màu; dots: hiện dấu chấm mờ ở chỗ thụt lề để em thấy khác biệt. */
function Src({ t, dots }: { t: string; dots?: boolean }) {
  const pad = t.length - t.trimStart().length; return <code>{dots && pad > 0 && <i className="pad" aria-label={`thụt ${pad} dấu cách`}>{'·'.repeat(pad)}</i>}{tokens(dots ? t.trimStart() : t).map((x, i) => x.c ? <span key={i} className={x.c}>{x.t}</span> : x.t)}</code>;
}
function Shot({ n }: { kind: 'ro'; n: number }) { return <svg key={n} className="bo-shot from-ro" viewBox="-40 -40 80 80" aria-hidden><circle r="24" fill="none" stroke="#45D0E8" strokeWidth="9" /><path d={STAR} transform="scale(26)" fill="#FFD36E" /></svg>; }
function Burst({ at, big, n = 0 }: { at: 'ro' | 'boss' | 'mid'; big?: boolean; n?: number }) {
  const c = ['#FFD36E', '#45D0E8', '#F5A08D', '#fff'], k = big ? 14 : 9;
  return <div className={`bo-burst at-${at}${big ? ' big' : ''} n${n}`} aria-hidden><i className="wave" />{Array.from({ length: k }, (_, i) => <svg key={i} viewBox="-12 -12 24 24" style={{ '--a': `${i * 360 / k + (i % 3) * 9}deg`, '--l': .6 + (i * 7 % 5) / 8 } as CSSProperties}><path d={STAR} transform="scale(12)" fill={c[i % 4]} /></svg>)}</div>;
}
const DOTS = Array.from({ length: 46 }, (_, i) => ({ x: i * 61.8 % 100, y: i * 37.3 % 88, r: i % 7 === 0 ? 5 : i % 3 === 0 ? 3 : 2 }));
function Sky() { return <div className="bo-sky" aria-hidden>{DOTS.map((d, i) => <i key={i} style={{ left: d.x + '%', top: d.y + '%', width: d.r, height: d.r }} />)}</div>; }
