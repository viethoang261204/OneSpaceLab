import { useEffect, useMemo, useRef, useState } from 'react';
import { Link, useLocation, useParams, useSearchParams } from 'react-router-dom';
import { ArrowLeft, Columns2, Keyboard } from 'lucide-react';
import { labelOf } from '../../shared/catalog.ts';
import type { SubmissionInfo } from '../../shared/types.ts';
import { fmtDate, useApi } from '../lib/api.ts';
import { runTests } from '../lib/python.ts';
import type { TestResult } from '../lib/python.ts';
import { centerTab, ErrorBox, Loading, Port } from '../ui/kit.tsx';
import { Ro } from '../ui/Ro.tsx';
import { CodeView } from './teacher/CodeView.tsx';
import { QuizGames } from './teacher/QuizGames.tsx';
import { PromptChecks, Runner } from './teacher/Runner.tsx';
import type { ReviewData } from './teacher/data.ts';
import '../styles/teacher.css';

const KEYS: [string, string][] = [['R', 'Chạy lại các kiểm tra'], ['S', 'Mở hoặc đóng bài giải mẫu'], ['[ và ]', 'Đổi phần: Thực hành 1, Thực hành 2, Ôn tập'], ['?', 'Mở bảng phím tắt này']];
const PARTS = ['1', '2', 'on-tap'];
const tone = (n: number) => n >= 80 ? 'ok' : n >= 50 ? 'warn' : 'bad'; // cùng mức với ScoreTag

/** Thầy cô xem bài làm của một học sinh. Điểm do máy chấm, ở đây chỉ để xem. */
export default function Review() {
  const { student, lesson } = useParams(), [params, setParams] = useSearchParams(), loc = useLocation();
  const { data, error, loading, reload } = useApi<ReviewData>(`/teacher/students/${student}/lessons/${lesson}`);
  const [help, setHelp] = useState(false), [sample, setSample] = useState(false);
  const [run, setRun] = useState<{ id: number; results: TestResult[] | null; error: string } | null>(null), busy = useRef<number | null>(null);
  const back = (loc.state as { from?: string } | null)?.from ?? '/giang-vien';

  // Không ghi phần trên URL thì mở bài còn chưa đạt trước, để thấy ngay em đang vướng ở đâu.
  const asked = params.get('phan'), part = PARTS.includes(asked ?? '') ? asked! : String((data?.submissions.find((s) => s.passed < s.total) ?? data?.submissions[0])?.task ?? 1);
  const task = part === 'on-tap' ? undefined : data?.practice.find((t) => t.id === Number(part)), sub = task && data?.submissions.find((s) => s.task === task.id);
  const setPart = (p: string) => setParams((q) => { q.set('phan', p); return q; }, { replace: true, state: loc.state });

  const mine = run && run.id === sub?.id ? run : null, running = !!mine && !mine.results && !mine.error;
  const doRun = async () => {
    if (!sub || task?.kind !== 'python' || busy.current === sub.id) return;
    const id = sub.id, done = (results: TestResult[] | null, error = '') => { if (busy.current === id) { busy.current = null; setRun({ id, results, error }); } };
    busy.current = id; setRun({ id, results: null, error: '' });
    try { done(await runTests(sub.code, task.tests, sub.lang)); } catch (e) { done(null, (e as Error).message); }
  };
  useEffect(() => { setSample(false); void doRun(); }, [sub?.id]); // eslint-disable-line -- mở bài nào là máy chạy kiểm tra bài đó
  useEffect(() => { scrollTo(0, 0); }, [student, lesson]);
  const badLine = useMemo(() => mine?.results?.map((r) => /(?:ở dòng|on line) (\d+)/.exec(r.reason)?.[1]).find(Boolean) ?? null, [mine]);

  useEffect(() => {
    const f = (e: KeyboardEvent) => {
      if (help || e.isComposing || e.ctrlKey || e.metaKey || e.altKey || e.repeat || (e.target as HTMLElement).matches('input, textarea, select')) return;
      const step = (n: number) => () => setPart(PARTS[(PARTS.indexOf(part) + n) % 3]);
      const act: Record<string, () => void> = { r: () => void doRun(), s: () => sub && setSample((v) => !v), '[': step(2), ']': step(1), '?': () => setHelp(true) };
      const go = act[e.key.toLowerCase()]; if (go) { e.preventDefault(); go(); }
    };
    addEventListener('keydown', f); return () => removeEventListener('keydown', f);
  });

  if (loading) return <Loading label="Đang tải bài làm" />;
  if (!data) return <div className="page"><h1>Bài làm</h1><ErrorBox message={error ?? 'Chưa tải được bài làm.'} onRetry={reload} /><Link to={back}>Về lớp học</Link></div>;
  const tabs: [string, string, string, string][] = [...data.practice.map((t): [string, string, string, string] => { const s = data.submissions.find((x) => x.task === t.id); return [String(t.id), `Thực hành ${t.id}`, s ? `${s.score} điểm` : 'Chưa nộp', s ? tone(s.score) : '']; }),
    ['on-tap', 'Ôn tập và trò chơi', data.quiz ? data.quiz.finished ? `${data.quiz.score} điểm` : 'Đang làm' : 'Chưa làm', data.quiz?.finished ? tone(data.quiz.score ?? 0) : '']];

  return <div className="page gv gv-review">
    <header className="gv-rhead"><Link to={back} className="icon-btn" aria-label="Về lớp học" title="Về lớp học"><ArrowLeft /></Link>
      <div><h1>{data.student.name}</h1><p>{data.student.className && `${data.student.className}. `}{labelOf(data.lesson.id)}: {data.lesson.title}</p></div>
      <button className="btn quiet small gv-keys" onClick={() => setHelp(true)}><Keyboard size={20} aria-hidden /> Phím tắt</button></header>
    {error && <ErrorBox message={error} onRetry={reload} />}
    <nav className="gv-tabs" aria-label="Phần bài làm">{tabs.map(([id, name, note, color]) => <button key={id} ref={part === id ? centerTab : undefined} onClick={() => setPart(id)} aria-current={part === id ? 'page' : undefined}>{name} <span className={'tag ' + color}>{note}</span></button>)}</nav>
    {!task ? <QuizGames data={data} /> : <>
      <details className="gv-brief"><summary>Đề bài: {task.title}</summary><p>{task.story}</p><ol>{task.steps.map((s, i) => <li key={i}>{s}</li>)}</ol></details>
      {!sub ? <div className="panel empty"><Ro mood="sleep" /><h2>{data.student.name} chưa nộp Thực hành {task.id}</h2></div> : <div className="gv-work">
        <section className={'gv-codes' + (sample ? ' two' : '')} aria-label="Bài làm">
          <div className="gv-row"><h2>Bài của em</h2><button className="btn quiet small" aria-expanded={sample} onClick={() => setSample(!sample)}><Columns2 size={18} aria-hidden /> {sample ? 'Đóng bài mẫu' : 'So với bài mẫu'} <kbd>S</kbd></button></div>
          <div className="gv-pair"><div>{sample && <h3>Học sinh viết</h3>}<Work prompt={task.kind === 'prompt'} code={sub.code} label={`Bài làm của ${data.student.name}`} badLine={badLine ? Number(badLine) : null} /></div>
            {sample && <div><h3>Bài giải mẫu</h3><Work prompt={task.kind === 'prompt'} code={task.solution} label="Bài giải mẫu" /></div>}</div></section>
        <aside className="gv-right" aria-label="Kết quả máy chấm"><Mark s={sub} />
          {task.kind === 'python' ? <Runner key={sub.id} task={task} sub={sub} results={mine?.results ?? null} running={running} error={mine?.error ?? ''} onTests={() => void doRun()} /> : <PromptChecks task={task} code={sub.code} />}</aside>
      </div>}</>}
    {help && <Port title="Phím tắt khi xem bài" onClose={() => setHelp(false)} width={560}><dl className="gv-help">{KEYS.map(([k, t]) => <div key={k}><dt><kbd>{k}</kbd></dt><dd>{t}</dd></div>)}</dl></Port>}
  </div>;
}
function Mark({ s }: { s: SubmissionInfo }) {
  const full = s.passed === s.total;
  return <div className={'panel gv-mark' + (full ? ' full' : '')}><strong>{s.score}</strong><div><p><b>{full ? 'Đạt hết, đã xong' : `Chưa xong, đạt ${s.passed}/${s.total}`}</b></p><p className="gv-soft">{s.tries > 1 ? `Đã nộp ${s.tries} lần, đây là lần tốt nhất` : 'Nộp một lần'}, lúc {fmtDate(s.at)}.</p></div></div>;
}
function Work({ prompt, code, label, badLine }: { prompt: boolean; code: string; label: string; badLine?: number | null }) { return prompt ? <div className="gv-prompt" role="region" aria-label={label} tabIndex={0}>{code}</div> : <CodeView code={code} label={label} badLine={badLine} />; }
