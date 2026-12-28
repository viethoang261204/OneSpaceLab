import { useEffect, useRef, useState } from 'react';
import { Check, Minus, Rocket } from 'lucide-react';
import { sfx } from '../../lib/sound.ts';
import type { PromptTaskData } from './Brief.tsx';
import type { TaskProps } from './frame.tsx';
import { Frame } from './frame.tsx';
import { ShipLights } from './ShipLights.tsx';

export function PromptTask(p: TaskProps & { task: PromptTaskData }) {
  const { task, code, setCode, skin, submit, sending, sendError } = p; const [sent, setSent] = useState('');
  const empty = !code.trim(), ok = task.checks.map((c) => !empty && new RegExp(c.pattern, 'iu').test(code) === c.must);
  const passed = ok.filter(Boolean).length, total = ok.length, full = passed === total; const before = useRef(passed);
  useEffect(() => { if (passed > before.current) sfx(full ? 'launch' : 'good'); before.current = passed; }, [passed, full]);
  const send = () => { setSent(code); void submit(code, passed, total); };
  return <Frame {...p} workLabel="Viết prompt" file="Prompt của em" big status={<span className="pr-py ready">{code.length} ký tự</span>}
    actions={<button className="btn" disabled={empty || sending} onClick={send}><Rocket size={18} />{sending ? 'Đang chấm…' : 'Nộp bài'}</button>}
    work={<textarea className="pr-prompt" value={code} onChange={(e) => setCode(e.target.value)} aria-label="Ô viết prompt" placeholder="Viết prompt của em ở đây" maxLength={20000} />}
    result={<div className="pr-view pr-checks">
      <ShipLights lamps={ok.map((x) => x ? 'ok' : 'off')} skin={skin} />
      <div className="pr-verdict" aria-live="polite"><p><b>Sáng {passed}/{total} đèn an toàn.</b> {full ? 'Prompt của em đã đủ ý, bấm Nộp bài là xong.' : sent === code && !sending ? `Máy đã ghi ${Math.round(passed / total * 100)} điểm. Em viết thêm cho sáng hết đèn rồi nộp lại nhé.` : ''}</p>{sendError && <p className="pr-warn" role="alert">Chưa nộp được. {sendError}</p>}</div>
      <ul className="pr-tests">{task.checks.map((c, i) => <li key={i} className={ok[i] ? 'ok' : 'off'}><i>{ok[i] ? <Check size={18} /> : <Minus size={18} />}</i><div><p><b>{c.name}</b><span>{ok[i] ? 'Đạt' : 'Chưa đạt'}</span></p>{!ok[i] && <p className="pr-reason">{c.hint}</p>}</div></li>)}</ul>
    </div>} />;
}
