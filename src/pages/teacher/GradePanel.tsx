import { useEffect, useRef, useState } from 'react';
import type { RefObject } from 'react';
import type { SubmissionInfo } from '../../../shared/types.ts';
import { api, fmtDate } from '../../lib/api.ts';
import { useToast } from '../../ui/kit.tsx';

/** Chỗ thầy cô cần điền trong mẫu câu, vd ‹tên biến rõ nghĩa›. Chèn xong được bôi đen sẵn để gõ đè. */
const HOLE = /‹[^›]*›/;
export interface Outcome { ok: number; total: number; failed: string | null; errorLine: string | null; prompt: boolean }
function phrases(o: Outcome): [string, string][] {
  const thing = o.prompt ? 'tiêu chí' : 'kiểm tra';
  return [
    ...(o.ok === o.total ? [['Đúng hết', `Bài đạt cả ${o.total} ${thing}. Điểm hay nhất là ‹cách em đặt tên biến›, em giữ thói quen này nhé.`] as [string, string]]
      : o.errorLine ? [['Gặp lỗi', `Chương trình đang dừng ở dòng ${o.errorLine}. Em xem lại ‹dấu ngoặc›, chạy thử rồi nộp lại nhé.`] as [string, string]]
        : [['Gần đúng', `Em đã đạt ${o.ok}/${o.total} ${thing}. Còn phần “${o.failed}”: em thử ‹xem lại dòng in cuối›, sửa xong nộp lại nhé.`] as [string, string]]),
    ['Trình bày rõ', `Em chia từng bước rõ ràng nên rất dễ đọc, nhất là đoạn ‹tính kết quả›.`],
    ['Có ý riêng', `Phần ‹em tự thêm› là ý riêng của em và làm bài thú vị hơn hẳn.`],
    ['Có tiến bộ', `So với bài trước, em đã ‹tự đổi kiểu dữ liệu đúng chỗ›. Tiến bộ thấy rõ.`],
    ['Thử thêm', `Em làm chắc phần này rồi. Thử thêm ‹một câu hỏi nữa cho người dùng› xem sao nhé.`],
  ];
}
const key = (id: number) => 'gv-nhap-' + id;
function draftOf(s: SubmissionInfo) {
  try { const d = JSON.parse(sessionStorage.getItem(key(s.id)) ?? 'null'); if (d && typeof d.score === 'string' && typeof d.text === 'string') return d as { score: string; text: string }; } catch { /* nháp hỏng thì bỏ */ }
  return { score: String(s.teacherScore ?? s.autoScore), text: s.comment ?? '' };
}

export function GradePanel({ sub, outcome, scoreRef, saveRef, onSaved }: { sub: SubmissionInfo; outcome: Outcome; scoreRef: RefObject<HTMLInputElement | null>; saveRef: RefObject<(() => void) | null>; onSaved: (s: SubmissionInfo) => void }) {
  const toast = useToast(), [init] = useState(() => draftOf(sub)), [score, setScore] = useState(init.score), [text, setText] = useState(init.text), [busy, setBusy] = useState(false), [error, setError] = useState('');
  const box = useRef<HTMLTextAreaElement>(null), lock = useRef(false);
  const n = score === '' ? null : Number(score), valid = n != null && n <= 100;
  const dirty = score !== String(sub.teacherScore ?? '') || text.trim() !== (sub.comment ?? '');
  // Nháp giữ trong tab này, để chuyển sang bài khác rồi quay lại không mất lời nhắn đang viết.
  useEffect(() => { try { if (score !== String(sub.teacherScore ?? sub.autoScore) || text !== (sub.comment ?? '')) sessionStorage.setItem(key(sub.id), JSON.stringify({ score, text })); else sessionStorage.removeItem(key(sub.id)); } catch { /* bộ nhớ tab đầy hoặc bị chặn */ } }, [score, text, sub]);
  const pickHole = () => { const b = box.current, m = b && HOLE.exec(b.value); if (b && m) { b.focus(); b.setSelectionRange(m.index, m.index + m[0].length); } return !!m; };
  const insert = (s: string) => { const t = text.trimEnd(), next = t ? `${t} ${s}` : s; if (next.length > 1000) { setError('Lời nhắn dài quá 1.000 ký tự.'); return; } setError(''); setText(next); requestAnimationFrame(() => { const b = box.current!, m = [...b.value.matchAll(/‹[^›]*›/g)].at(-1); b.focus(); if (m) b.setSelectionRange(m.index, m.index + m[0].length); }); };
  const save = async () => {
    if (lock.current) return;
    if (!valid) { setError('Điểm là số từ 0 đến 100.'); scoreRef.current?.focus(); return; }
    if (HOLE.test(text)) { setError('Lời nhắn còn chỗ trong dấu ‹ › chưa sửa. Gõ đè lên rồi lưu.'); pickHole(); return; }
    lock.current = true; setBusy(true); setError('');
    try { const s = await api<SubmissionInfo>(`/teacher/submissions/${sub.id}/grade`, { body: { score: n, comment: text.trim() || null } }); try { sessionStorage.removeItem(key(sub.id)); } catch { /* không sao */ } toast(`Đã lưu ${n} điểm.`); onSaved(s); }
    catch (e) { setError((e as Error).message); } finally { lock.current = false; setBusy(false); }
  };
  useEffect(() => { saveRef.current = () => void save(); return () => { saveRef.current = null; }; });
  return <form className="gv-grade" onSubmit={(e) => { e.preventDefault(); void save(); }}>
    <p className="gv-auto">Điểm máy <b>{sub.autoScore}</b> <span>đạt {sub.passed}/{sub.total} {outcome.prompt ? 'tiêu chí' : 'kiểm tra'}</span></p>
    <label className="gv-score"><span>Điểm của thầy cô <kbd>G</kbd></span><input ref={scoreRef} className="input" inputMode="numeric" autoComplete="off" maxLength={3} value={score} aria-invalid={!valid} aria-describedby="gv-err" onChange={(e) => { setScore(e.target.value.replace(/\D/g, '').slice(0, 3)); setError(''); }} onFocus={(e) => e.target.select()} /></label>
    <div className="gv-quick" role="group" aria-label="Chọn nhanh điểm">{[100, 90, 80, 70, 60, 50].map((v) => <button type="button" key={v} aria-pressed={n === v} onClick={() => { setScore(String(v)); setError(''); }}>{v}</button>)}</div>
    <label className="field"><span>Lời nhắn cho em</span><textarea ref={box} className="input" rows={5} maxLength={1000} placeholder="Khen một điểm cụ thể, rồi chỉ một chỗ cần sửa" value={text} onChange={(e) => { setText(e.target.value); setError(''); }} />{text.length > 800 && <small>{text.length}/1000 ký tự</small>}</label>
    <div className="gv-phrases" role="group" aria-label="Chèn câu mẫu">{phrases(outcome).map(([t, s]) => <button type="button" key={t} title={s} onClick={() => insert(s)}>{t}</button>)}</div>
    <p id="gv-err" className={error ? 'error-box' : 'sr'} role="alert">{error}</p>
    <button className="btn" disabled={busy}>{busy ? 'Đang lưu' : sub.teacherScore == null ? 'Lưu điểm' : 'Lưu lại điểm'} <kbd>Ctrl Enter</kbd></button>
    {sub.teacherScore != null && !dirty && <p className="gv-soft">Đã chấm {sub.teacherScore} điểm{sub.commentBy && `, người chấm: ${sub.commentBy}`}.</p>}
    <p className="gv-soft">Nộp lúc {fmtDate(sub.at)}</p>
  </form>;
}
