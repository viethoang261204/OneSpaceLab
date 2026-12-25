import { useState } from 'react';
import type { ReactNode } from 'react';
import { RotateCcw } from 'lucide-react';
import type { SubmissionInfo } from '../../../shared/types.ts';
import { Port } from '../../ui/kit.tsx';
import { Brief } from './Brief.tsx';
import type { Task } from './Brief.tsx';

export type Tab = 'brief' | 'work' | 'result';
export interface TaskProps {
  task: Task; code: string; setCode: (s: string) => void; reset: () => void; saved: boolean; storeKey: string; skin: string; sub?: SubmissionInfo;
  tab: Tab; setTab: (t: Tab) => void; submit: (code: string, passed: number, total: number) => Promise<void>; sending: boolean; sendError: string;
}
/** Khung chung: đề bài | ô viết + kết quả. Màn hình hẹp chỉ hiện một phần theo tab. */
export function Frame({ task, reset, saved, storeKey, sub, tab, setTab, workLabel, file, status, actions, work, result, big }: TaskProps & { workLabel: string; file: string; status: ReactNode; actions: ReactNode; work: ReactNode; result: ReactNode; big: boolean }) {
  const [ask, setAsk] = useState(false);
  return <>
    <nav className="pr-tabs" aria-label="Các phần của bài">{([['brief', 'Đề bài'], ['work', workLabel], ['result', 'Kết quả']] as const).map(([k, l]) => <button key={k} aria-pressed={tab === k} onClick={() => setTab(k)}>{l}</button>)}</nav>
    <div className={'pr-grid' + (big ? ' big' : '')} data-tab={tab}>
      <aside className="pr-brief" aria-label="Đề bài"><Brief task={task} sub={sub} storeKey={storeKey} /></aside>
      <section className="pr-work" aria-label={workLabel}>
        <div className="pr-file"><b>{file}</b>{status}<span className={'pr-saved' + (saved ? '' : ' bad')}>{saved ? 'Tự lưu nháp trên máy này' : 'Máy này không lưu được nháp'}</span><button className="pr-reset" onClick={() => setAsk(true)}><RotateCcw size={17} />Làm lại từ đầu</button></div>
        {work}</section>
      <div className="pr-actions">{actions}</div>
      <section className="pr-result" aria-label="Kết quả">{result}</section>
    </div>
    {ask && <Port title="Làm lại từ đầu?" onClose={() => setAsk(false)} width={500}><p>Những gì em đang viết sẽ bị thay bằng bản ban đầu của đề. Bài đã nộp vẫn được giữ.</p><div className="pr-next"><button className="btn" onClick={() => setAsk(false)}>Giữ bài đang viết</button><button className="btn quiet" onClick={() => { reset(); setAsk(false); }}>Làm lại từ đầu</button></div></Port>}
  </>;
}
