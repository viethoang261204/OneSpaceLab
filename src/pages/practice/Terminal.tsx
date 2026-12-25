import { Fragment, useEffect, useRef, useState } from 'react';
import { CornerDownLeft } from 'lucide-react';
import type { RunState } from './useRunner.ts';

const MARK = /\x02([^\x03]*)\x03?/g; // chữ học sinh gõ nằm giữa \x02 và \x03
function pieces(s: string) {
  const res: { t: string; typed: boolean }[] = []; let at = 0;
  for (const m of s.matchAll(MARK)) { res.push({ t: s.slice(at, m.index), typed: false }, { t: m[1], typed: true }); at = m.index + m[0].length; }
  res.push({ t: s.slice(at), typed: false }); return res;
}
/** In dần phần mới; phần đã in giữ nguyên khi chương trình chạy lại sau mỗi input(). */
function useReveal(out: string) {
  const [n, setN] = useState(0); const prev = useRef('');
  useEffect(() => {
    let i = 0; const old = prev.current; while (i < old.length && i < out.length && old[i] === out[i]) i++;
    prev.current = out;
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) { setN(out.length); return; }
    let shown = Math.min(i, out.length), raf = 0; const speed = Math.max(3, Math.ceil((out.length - shown) / 45)); // xong trong khoảng 0,75 giây
    const tick = () => { shown = Math.min(out.length, shown + speed); setN(shown); prev.current = out.slice(0, shown); if (shown < out.length) raf = requestAnimationFrame(tick); };
    setN(shown); raf = requestAnimationFrame(tick); return () => cancelAnimationFrame(raf);
  }, [out]);
  return { text: out.slice(0, n), done: n >= out.length };
}
export function Terminal({ run, stale, onAnswer, onJump, onRetry }: { run: RunState; stale: boolean; onAnswer: (s: string) => void; onJump: () => void; onRetry: () => void }) {
  const { text, done } = useReveal(run.out); const box = useRef<HTMLDivElement>(null), field = useRef<HTMLInputElement>(null); const [v, setV] = useState('');
  const asking = run.phase === 'input' && done, wasAsking = useRef(false);
  useEffect(() => { const b = box.current; if (b) b.scrollTop = b.scrollHeight; }, [text, run.phase, done]);
  useEffect(() => {
    if (asking) { setV(''); field.current?.focus({ preventScroll: true }); }
    else if (wasAsking.current && document.activeElement === document.body) box.current?.focus({ preventScroll: true }); // ô gõ vừa biến mất, giữ con trỏ trong terminal
    wasAsking.current = asking;
  }, [asking]);
  const e = done && run.phase === 'done' ? run.error : null;
  return <div className="pr-term" ref={box} tabIndex={0} role="log" aria-label="Màn hình chạy chương trình">
    {run.phase === 'idle' ? <p className="pr-note">Bấm “Chạy” để xem chương trình của em in ra gì. Khi chương trình hỏi, em gõ câu trả lời ngay tại đây.</p> : <>
      <div className="pr-out">{pieces(text).map((p, i) => <Fragment key={i}>{p.typed ? <b>{p.t}</b> : p.t}</Fragment>)}
        {asking && <form className="pr-ask" onSubmit={(ev) => { ev.preventDefault(); onAnswer(v); }}><input ref={field} value={v} onChange={(ev) => setV(ev.target.value.normalize('NFC'))} aria-label="Gõ câu trả lời cho chương trình rồi nhấn Enter" autoComplete="off" autoCapitalize="off" autoCorrect="off" spellCheck={false} enterKeyHint="send" /><button aria-label="Gửi câu trả lời"><CornerDownLeft size={20} /></button></form>}</div>
      {run.phase === 'loading' && <p className="pr-note">Đang bật Python, chờ vài giây nhé. Chương trình sẽ tự chạy ngay khi xong.</p>}
      {run.phase === 'running' && <p className="pr-note">Đang chạy…</p>}
      {run.phase === 'stopped' && <p className="pr-note">Em đã dừng chương trình.</p>}
      {run.phase === 'broken' && <div className="pr-err"><p><b>Chưa tải được Python.</b> Kiểm tra mạng rồi thử lại. Code của em vẫn còn nguyên.</p><button className="btn ring small" onClick={onRetry}>Thử lại</button></div>}
      {done && run.phase === 'done' && !e && <p className="pr-note">{run.out ? 'Chương trình chạy xong.' : 'Chương trình chạy xong nhưng chưa in ra gì. Em dùng print() để in kết quả nhé.'}</p>}
      {e && <div className="pr-err" role="alert"><p><b>{e.line ? `Có lỗi ở dòng ${e.line}. ` : e.type === 'Quá lâu' ? 'Máy đã dừng chương trình giúp em. ' : 'Chương trình gặp lỗi. '}</b>{e.tip}</p>
        <p className="pr-raw">{e.type === 'Quá lâu' ? e.message : <><span>Python báo:</span> <code>{e.type}: {e.message}</code></>}</p>
        {e.line != null && !stale && <button className="btn ring small" onClick={onJump}>Tới dòng {e.line}</button>}</div>}
    </>}
  </div>;
}
