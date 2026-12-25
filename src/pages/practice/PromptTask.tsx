import { useEffect, useRef, useState } from 'react';
import { Check, Minus, Rocket } from 'lucide-react';
import { sfx } from '../../lib/sound.ts';
import { Port } from '../../ui/kit.tsx';
import type { PromptTaskData } from './Brief.tsx';
import type { TaskProps } from './frame.tsx';
import { Frame } from './frame.tsx';
import { ShipLights } from './ShipLights.tsx';

export function PromptTask(p: TaskProps & { task: PromptTaskData }) {
  const { task, code, setCode, skin, submit, sending, sendError } = p; const [ask, setAsk] = useState(false);
  const empty = !code.trim(), ok = task.checks.map((c) => !empty && new RegExp(c.pattern, 'iu').test(code) === c.must);
  const passed = ok.filter(Boolean).length, total = ok.length, full = passed === total; const before = useRef(passed);
  useEffect(() => { if (passed > before.current) sfx(full ? 'launch' : 'good'); before.current = passed; }, [passed, full]);
  const send = () => { setAsk(false); void submit(code, passed, total); };
  return <Frame {...p} workLabel="Viết prompt" file="Prompt của em" big status={<span className="pr-py ready">{code.length} ký tự</span>}
    actions={<button className="btn" disabled={empty || sending} onClick={() => full ? send() : setAsk(true)}><Rocket size={18} />{sending ? 'Đang nộp…' : 'Nộp bài'}</button>}
    work={<textarea className="pr-prompt" value={code} onChange={(e) => setCode(e.target.value)} aria-label="Ô viết prompt" placeholder="Viết prompt của em ở đây" maxLength={20000} />}
    result={<div className="pr-view pr-checks">
      <ShipLights lamps={ok.map((x) => x ? 'ok' : 'off')} skin={skin} />
      <div className="pr-verdict" aria-live="polite"><p><b>Sáng {passed}/{total} đèn an toàn.</b> {full ? 'Prompt của em đã sẵn sàng để nộp.' : 'Đèn tự sáng ngay khi em viết đủ ý.'}</p>{sendError && <p className="pr-warn" role="alert">Chưa nộp được. {sendError}</p>}</div>
      <ul className="pr-tests">{task.checks.map((c, i) => <li key={i} className={ok[i] ? 'ok' : 'off'}><i>{ok[i] ? <Check size={18} /> : <Minus size={18} />}</i><div><p><b>{c.name}</b><span>{ok[i] ? 'Đạt' : 'Chưa đạt'}</span></p>{!ok[i] && <p className="pr-reason">{c.hint}</p>}</div></li>)}</ul>
      {ask && <Port title={`Còn ${total - passed} đèn chưa sáng`} onClose={() => setAsk(false)} width={520}><p>Nộp bây giờ em được {Math.round(passed / total * 100)} điểm. Em vẫn nộp lại được sau khi sửa.</p><div className="pr-next"><button className="btn" onClick={() => setAsk(false)}>Viết tiếp</button><button className="btn quiet" onClick={send}>Vẫn nộp với {passed}/{total}</button></div></Port>}
    </div>} />;
}
