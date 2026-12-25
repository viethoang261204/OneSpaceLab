import { useEffect, useState } from 'react';
import { Check, Play, TriangleAlert, X } from 'lucide-react';
import type { PracticeTask, SubmissionInfo } from '../../../shared/types.ts';
import { runPython, warmPython } from '../../lib/python.ts';
import type { RunResult, TestResult } from '../../lib/python.ts';
import { ErrorBox } from '../../ui/kit.tsx';
import { Output } from './CodeView.tsx';

type PyTask = Extract<PracticeTask, { kind: 'python' }>; type PromptTask = Extract<PracticeTask, { kind: 'prompt' }>;

export function Runner({ task, sub, results, running, error, onTests }: { task: PyTask; sub: SubmissionInfo; results: TestResult[] | null; running: boolean; error: string; onTests: () => void }) {
  const [text, setText] = useState(task.sample.inputs.join('\n')), [res, setRes] = useState<RunResult | null>(null), [busy, setBusy] = useState(false), [fail, setFail] = useState('');
  useEffect(() => { warmPython().catch(() => { /* báo lỗi khi bấm chạy */ }); }, []);
  const run = async () => {
    setBusy(true); setFail('');
    try { setRes(await runPython(sub.code, text === '' ? [] : text.replace(/\n$/, '').split('\n'))); } catch (e) { setFail((e as Error).message); } finally { setBusy(false); }
  };
  const ok = results?.filter((r) => r.ok).length ?? 0;
  return <section className="panel gv-run" aria-labelledby="gv-run-h">
    <div className="gv-row"><h2 id="gv-run-h">Chạy thử</h2><button className="btn ring small" onClick={onTests} disabled={running || busy}><Play size={18} aria-hidden /> {running ? 'Đang chạy' : `Chạy ${task.tests.length} kiểm tra`} <kbd>R</kbd></button></div>
    {error && <ErrorBox message={error} />}
    <div aria-live="polite">
      {!results && !error && <p className="gv-soft">{running ? 'Đang chạy bài của học sinh. Lần đầu máy cần vài giây để khởi động Python.' : `Lúc nộp, máy của học sinh ghi đạt ${sub.passed}/${sub.total} kiểm tra. Chạy lại để tự kiểm chứng.`}</p>}
      {results && <><p><b>Đạt {ok}/{results.length} kiểm tra.</b> {ok !== sub.passed && <span className="gv-diff"><TriangleAlert size={18} aria-hidden /> Khác với lúc nộp ({sub.passed}/{sub.total}).</span>}</p>
        <ul className="gv-tests">{results.map((r, i) => <li key={i} className={r.ok ? 'ok' : 'no'}><details open={!r.ok}><summary>{r.ok ? <Check size={20} aria-label="Đạt" /> : <X size={20} aria-label="Chưa đạt" />}<span>{r.name}</span></summary>
          {r.reason && <p>{r.reason}</p>}<p className="gv-soft">Gõ vào: {task.tests[i].inputs.length ? task.tests[i].inputs.map((x, k) => <code key={k}>{x || '(trống)'}</code>) : 'không cần'}</p><Output text={r.out} /></details></li>)}</ul></>}
    </div>
    <details className="gv-own"><summary>Chạy với input tự nhập</summary>
      <div className="gv-own-in"><label className="field"><span>Mỗi dòng là một lần trả lời input()</span><textarea className="input" rows={3} spellCheck={false} value={text} onChange={(e) => setText(e.target.value)} /></label>
        <button className="btn quiet small" onClick={() => void run()} disabled={busy || running}><Play size={18} aria-hidden /> {busy ? 'Đang chạy' : 'Chạy với input này'}</button></div>
      {fail && <ErrorBox message={fail} />}
      {res && <div aria-live="polite"><Output text={res.out} />{res.needInput && <p className="gv-diff"><TriangleAlert size={18} aria-hidden /> Chương trình còn hỏi thêm input(). Thêm một dòng ở trên rồi chạy lại.</p>}
        {res.error && <p className="error-box"><b>{res.error.type}{res.error.line ? ` ở dòng ${res.error.line}` : ''}</b>: {res.error.message}</p>}</div>}
    </details>
  </section>;
}

export const promptResults = (task: PromptTask, code: string) => task.checks.map((c) => ({ ...c, ok: new RegExp(c.pattern, 'iu').test(code) === c.must }));
export function PromptChecks({ task, code }: { task: PromptTask; code: string }) {
  const list = promptResults(task, code), ok = list.filter((c) => c.ok).length;
  return <section className="panel gv-run" aria-labelledby="gv-run-h"><h2 id="gv-run-h">Tiêu chí của prompt</h2><p><b>Đạt {ok}/{list.length} tiêu chí.</b> <span className="gv-soft">Máy chỉ dò từ khoá, thầy cô đọc lại ý của prompt.</span></p>
    <ul className="gv-tests">{list.map((c) => <li key={c.name} className={c.ok ? 'ok' : 'no'}><div className="gv-check">{c.ok ? <Check size={20} aria-label="Đạt" /> : <X size={20} aria-label="Chưa đạt" />}<span>{c.name}{!c.ok && <small>{c.hint}</small>}</span></div></li>)}</ul></section>;
}
