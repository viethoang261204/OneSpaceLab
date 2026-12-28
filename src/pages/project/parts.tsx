import { useEffect, useRef } from 'react';
import { Check, Play, Square } from 'lucide-react';
import type { ProjectStatus } from '../../../shared/types.ts';
import { Terminal } from '../practice/Terminal.tsx';
import type { useRunner } from '../practice/useRunner.ts';
import '../../styles/practice.css';
import '../../styles/projects.css';

const STATUS: Record<ProjectStatus, [string, string]> = { nhap: ['Đang làm', ''], 'cho-duyet': ['Chờ duyệt', 'warn'], 'can-sua': ['Cần sửa', 'bad'], dat: ['Đã duyệt', 'ok'] };
export function StatusTag({ status }: { status: ProjectStatus }) { return <span className={'tag ' + STATUS[status][1]}>{STATUS[status][0]}</span>; }

/** Điều kiện hoàn thành khóa học, phần nào xong thì sáng. */
export function Steps({ lessons, lessonsDone, status }: { lessons: number; lessonsDone: number; status?: ProjectStatus }) {
  const list: [string, boolean][] = [...(lessons ? [[`Học xong ${lessons} bài (${lessonsDone}/${lessons})`, lessonsDone === lessons] as [string, boolean]] : []), ['Dự án được duyệt', status === 'dat']];
  return <ol className="da-steps">{list.map(([t, ok]) => <li key={t} className={ok ? 'ok' : ''}><i>{ok && <Check size={16} strokeWidth={3} aria-hidden />}</i>{t}{ok && <span className="sr">, đã xong</span>}</li>)}</ol>;
}
/** Chỉ hiện thành đường dẫn khi là http(s). */
export function ProductLink({ link }: { link: string }) { return /^https?:\/\//i.test(link) ? <a className="da-link" href={link} target="_blank" rel="noopener noreferrer">{link}</a> : <span className="da-link">{link}</span>; }

/** Chạy thử chương trình của dự án. onJump: đưa con trỏ tới dòng lỗi, chỉ có khi đang viết code. */
export function ProjectRun({ r, code, onJump }: { r: ReturnType<typeof useRunner>; code: string; onJump?: () => void }) {
  const { py, warm, run, start, answer, stop } = r, busy = ['loading', 'running', 'input'].includes(run.phase), go = () => start(code), key = useRef(go); key.current = go;
  useEffect(() => { // bắt trước CodeMirror (nơi Ctrl+Enter vốn là chèn dòng trống)
    const f = (e: KeyboardEvent) => { if (e.key !== 'Enter' || !(e.ctrlKey || e.metaKey) || document.querySelector('dialog[open]')) return; e.preventDefault(); e.stopPropagation(); if (!e.repeat) key.current(); };
    addEventListener('keydown', f, true); return () => removeEventListener('keydown', f, true);
  }, []);
  return <section className="da-run on-deep" aria-label="Chạy thử">
    <div className="da-bar"><b>Màn hình chạy</b><span className={'pr-py ' + (py === 'loading' ? 'wait' : py)} role="status">{py === 'loading' ? 'Đang tải Python' : py === 'ready' ? 'Python sẵn sàng' : <>Chưa tải được Python <button onClick={() => void warm()}>Thử lại</button></>}</span>
      {busy ? <button className="btn small pr-stop" onClick={stop}><Square size={16} fill="currentColor" />Dừng</button> : <button className="btn small ring" onClick={go} disabled={!code.trim()} title="Ctrl + Enter"><Play size={18} fill="currentColor" />Chạy</button>}</div>
    <div className="da-term"><Terminal run={run} stale={!onJump || run.code !== code} onAnswer={answer} onRetry={go} onJump={() => onJump?.()} /></div>
  </section>;
}
