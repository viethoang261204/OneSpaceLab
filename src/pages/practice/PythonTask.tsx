import { useEffect, useRef, useState } from 'react';
import { Check, Minus, Play, Rocket, Square, X } from 'lucide-react';
import { sfx } from '../../lib/sound.ts';
import type { PyTask } from './Brief.tsx';
import { Editor } from './Editor.tsx';
import type { Mark } from './Editor.tsx';
import type { TaskProps } from './frame.tsx';
import { Frame } from './frame.tsx';
import { ShipLights } from './ShipLights.tsx';
import type { Lamp } from './ShipLights.tsx';
import { Terminal } from './Terminal.tsx';
import { useRunner } from './useRunner.ts';

export function PythonTask(p: TaskProps & { task: PyTask }) {
  const { task, code, setCode, skin, submit, sending, sendError } = p; const { py, warm, run, start, answer, stop, check, runChecks } = useRunner();
  const [view, setView] = useState<'run' | 'check'>('run'); const [jump, setJump] = useState(0); const pane = useRef<HTMLDivElement>(null);
  const busy = ['loading', 'running', 'input'].includes(run.phase), empty = !code.trim();
  const show = (v: 'run' | 'check') => { setView(v); p.setTab('result'); };
  const go = () => { if (check?.on) return; show('run'); start(code); };
  const test = () => { if (check?.on || empty) return; show('check'); void runChecks(code, task.tests); };
  const key = useRef(go); key.current = go;
  useEffect(() => { // bắt trước CodeMirror (nơi Ctrl+Enter vốn là chèn dòng trống)
    const f = (e: KeyboardEvent) => { if (e.key !== 'Enter' || !(e.ctrlKey || e.metaKey) || document.querySelector('dialog[open]')) return; e.preventDefault(); e.stopPropagation(); if (!e.repeat) key.current(); };
    addEventListener('keydown', f, true); return () => removeEventListener('keydown', f, true);
  }, []);
  const results = check?.results ?? [], passed = results.filter((r) => r.ok).length, total = task.tests.length;
  const complete = !!check && results.length === total, stale = !!check && check.code !== code;
  useEffect(() => { if (results.length) sfx(results.at(-1)!.ok ? 'good' : 'bad'); }, [results.length]);
  useEffect(() => { if (complete && passed === total) sfx('launch'); if (complete && pane.current) pane.current.scrollTop = 0; }, [complete]);
  const lamps: Lamp[] = task.tests.map((_, i) => results[i] ? results[i].ok ? 'ok' : 'bad' : check?.on && i === results.length ? 'run' : 'off');
  const mark: Mark = { line: run.phase === 'done' && run.code === code ? run.error?.line ?? null : null, jump };
  return <Frame {...p} workLabel="Code" file="bai_lam.py" status={<span className={'pr-py ' + (py === 'loading' ? 'wait' : py)} role="status">{py === 'loading' ? 'Đang tải Python, em cứ viết code trước' : py === 'ready' ? 'Python sẵn sàng' : <>Chưa tải được Python <button onClick={() => void warm()}>Thử lại</button></>}</span>}
    actions={<>
      <p id="pr-keys" className="pr-keys"><kbd>Tab</kbd> thụt vào 4 dấu cách. <kbd>Ctrl</kbd>+<kbd>Enter</kbd> chạy. Bấm <kbd>Esc</kbd> rồi <kbd>Tab</kbd> để ra khỏi ô code.</p>
      {busy ? <button className="btn pr-stop" onClick={stop}><Square size={16} fill="currentColor" />Dừng</button> : <button className="btn ring" onClick={go} disabled={check?.on} title="Ctrl + Enter" aria-keyshortcuts="Control+Enter"><Play size={18} fill="currentColor" />Chạy</button>}
      {check?.on ? <button className="btn pr-stop" onClick={stop}><Square size={16} fill="currentColor" />Dừng kiểm tra</button> : <button className="btn" onClick={test} disabled={empty}><Rocket size={18} />Kiểm tra và nộp</button>}</>}
    work={<div className="pr-edit"><Editor value={code} onChange={setCode} mark={mark} label="Ô viết code Python" describedBy="pr-keys" /></div>}
    big={view === 'check'}
    result={<>
      <div className="pr-views" role="group" aria-label="Chọn phần kết quả"><button aria-pressed={view === 'run'} onClick={() => setView('run')}>Màn hình chạy</button><button aria-pressed={view === 'check'} onClick={() => setView('check')}>Kiểm tra{complete ? ` ${passed}/${total}` : ''}</button></div>
      <div className="pr-view" hidden={view !== 'run'}><Terminal run={run} stale={run.code !== code} onAnswer={answer} onRetry={go} onJump={() => { p.setTab('work'); setTimeout(() => setJump((n) => n + 1), 30); }} /></div>
      <div className="pr-view pr-checks" hidden={view !== 'check'} ref={pane}>
        <ShipLights lamps={lamps} skin={skin} />
        <div className="pr-verdict" aria-live="polite">
          {!check ? <p>Mỗi ô cửa sổ là một kiểm tra. Bấm “Kiểm tra và nộp” để thắp đèn cho tàu. Em được xem kết quả trước khi nộp.</p>
            : check.error ? <p className="pr-warn">{check.error}</p>
            : check.on ? <p>{py === 'loading' ? 'Đang bật Python, chờ vài giây nhé.' : `Đang chạy kiểm tra ${results.length + 1}/${total}…`}</p>
            : !complete ? <p>Em đã dừng kiểm tra giữa chừng. Bấm “Kiểm tra và nộp” để chạy lại từ đầu.</p>
            : stale ? <p className="pr-warn">Em vừa sửa code sau lần kiểm tra này. Kiểm tra lại rồi nộp nhé.</p>
            : passed === total ? <><p><b>Đạt cả {total} kiểm tra.</b> Tàu đã sẵn sàng cất cánh.</p><button className="btn sun" disabled={sending} onClick={() => void submit(check.code, passed, total)}>{sending ? 'Đang nộp…' : 'Nộp bài'}</button></>
            : <><p><b>Đạt {passed}/{total} kiểm tra.</b> Nộp bây giờ em được {Math.round(passed / total * 100)} điểm. Em có thể sửa tiếp, hoặc nộp trước rồi nộp lại sau.</p><button className="btn quiet" disabled={sending} onClick={() => void submit(check.code, passed, total)}>{sending ? 'Đang nộp…' : `Vẫn nộp với ${passed}/${total}`}</button></>}
          {sendError && !stale && <p className="pr-warn" role="alert">Chưa nộp được. {sendError}</p>}
        </div>
        <ul className="pr-tests">{task.tests.map((t, i) => { const r = results[i]; return <li key={i} className={lamps[i]}><i>{r ? r.ok ? <Check size={18} /> : <X size={18} /> : <Minus size={18} />}</i><div><p><b>{t.name}</b><span>{r ? r.ok ? 'Đạt' : 'Chưa đạt' : lamps[i] === 'run' ? 'Đang chạy' : 'Chưa chạy'}</span></p>
          {r && !r.ok && <><p className="pr-reason">{r.reason}</p><details><summary>Xem máy đã chạy thế nào</summary>{t.inputs.length > 0 && <p>Máy gõ lần lượt: {t.inputs.map((x, k) => <code key={k}>{x || '(để trống)'}</code>)}</p>}<p>Chương trình in ra:</p><pre>{r.out.slice(0, 3000) || '(chưa in gì)'}</pre></details></>}</div></li>; })}</ul>
      </div></>} />;
}
