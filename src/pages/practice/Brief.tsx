import { useState } from 'react';
import { Lightbulb } from 'lucide-react';
import type { PracticeTask, SubmissionInfo } from '../../../shared/types.ts';
import { fmtDate } from '../../lib/api.ts';
import { ScoreTag } from '../../ui/kit.tsx';
import { load, save } from './store.ts';

export type PyTask = Omit<Extract<PracticeTask, { kind: 'python' }>, 'solution'>;
export type PromptTaskData = Omit<Extract<PracticeTask, { kind: 'prompt' }>, 'solution'>;
/** Bài thực hành như server gửi (không có solution). LessonDetail.practice trong shared/types.ts hiện rút gọn thành never nên phải khai lại ở đây. */
export type Task = PyTask | PromptTaskData;
/** Tách chữ người dùng gõ trong mẫu chạy: mỗi input nằm cuối một dòng, theo thứ tự. */
function sampleLines(output: string, inputs: string[]) {
  let k = 0;
  return output.split('\n').map((line) => { const v = inputs[k]; if (v && line.endsWith(v) && /[:?>]\s*$/.test(line.slice(0, -v.length))) { k++; return [line.slice(0, -v.length), v]; } return [line, '']; });
}
export function Brief({ task, sub, storeKey }: { task: Task; sub?: SubmissionInfo; storeKey: string }) {
  const [ticks, setTicks] = useState<number[]>(() => { try { const v = JSON.parse(load(storeKey + ':buoc') ?? '[]'); return Array.isArray(v) ? v : []; } catch { return []; } });
  const [hints, setHints] = useState(0);
  const tick = (i: number) => setTicks((o) => { const n = o.includes(i) ? o.filter((x) => x !== i) : [...o, i]; save(storeKey + ':buoc', JSON.stringify(n)); return n; });
  return <>
    <p className="pr-story">{task.story}</p>
    <section><h2>Việc cần làm</h2><ul className="pr-steps">{task.steps.map((s, i) => <li key={i}><label><input type="checkbox" checked={ticks.includes(i)} onChange={() => tick(i)} /><span>{s}</span></label></li>)}</ul></section>
    {task.kind === 'python' && <section><h2>Mẫu khi chạy</h2><pre className="pr-sample" tabIndex={0}>{sampleLines(task.sample.output, task.sample.inputs).map(([a, b], i) => <span key={i}>{a}{b && <b>{b}</b>}{'\n'}</span>)}</pre>{task.sample.inputs.length > 0 && <p className="pr-small">Chữ màu vàng là phần người dùng gõ.</p>}</section>}
    <section><h2>Gợi ý</h2><ol className="pr-hints" aria-live="polite">{task.hints.slice(0, hints).map((h, i) => <li key={i}>{h}</li>)}</ol>
      {hints < task.hints.length ? <button className="btn quiet small pr-hint-btn" onClick={() => setHints(hints + 1)}><Lightbulb size={18} />{hints ? 'Mở gợi ý tiếp theo' : 'Mở gợi ý đầu tiên'} ({hints}/{task.hints.length})</button> : <p className="pr-small">Em đã mở hết gợi ý.</p>}</section>
    {sub && <section className="pr-last"><h2>Bài nộp gần nhất</h2>
      <p className="pr-last-score"><ScoreTag value={sub.teacherScore ?? sub.autoScore} /> {sub.teacherScore != null ? 'điểm thầy cô chấm' : `điểm tự động, đạt ${sub.passed}/${sub.total} kiểm tra`}</p>
      <p className="pr-small">Nộp lúc {fmtDate(sub.at)}</p>
      {sub.comment && <blockquote><p>{sub.comment}</p><footer>{sub.commentBy ?? 'Thầy cô'}</footer></blockquote>}</section>}
  </>;
}
