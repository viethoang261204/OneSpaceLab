import { useEffect, useMemo, useRef, useState } from 'react';
import { Link, useLocation, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { ArrowLeft, ArrowRight, Columns2, Keyboard } from 'lucide-react';
import type { PendingItem, SubmissionInfo } from '../../shared/types.ts';
import { useApi } from '../lib/api.ts';
import { runTests } from '../lib/python.ts';
import type { TestResult } from '../lib/python.ts';
import { ErrorBox, Loading, Port } from '../ui/kit.tsx';
import { Ro } from '../ui/Ro.tsx';
import { CodeView } from './teacher/CodeView.tsx';
import { GradePanel } from './teacher/GradePanel.tsx';
import type { Outcome } from './teacher/GradePanel.tsx';
import { QuizGames } from './teacher/QuizGames.tsx';
import { PromptChecks, promptResults, Runner } from './teacher/Runner.tsx';
import { pendingOrder, reviewUrl } from './teacher/data.ts';
import type { ReviewData } from './teacher/data.ts';
import '../styles/teacher.css';

const KEYS: [string, string][] = [['Ctrl Enter', 'Lưu điểm'], ['N', 'Sang bài chờ tiếp theo (không lưu)'], ['R', 'Chạy kiểm tra'], ['S', 'Mở hoặc đóng bài giải mẫu'], ['G', 'Tới ô điểm'], ['M', 'Lấy lại điểm máy'], ['[ và ]', 'Đổi phần: Thực hành 1, Thực hành 2, Ôn tập'], ['?', 'Mở bảng phím tắt này']];

const tone = (n: number) => n >= 80 ? 'ok' : n >= 50 ? 'warn' : 'bad'; // cùng mức với ScoreTag

export default function Review() {
  const { student, lesson } = useParams(), [params, setParams] = useSearchParams(), loc = useLocation(), nav = useNavigate();
  const { data, error, loading, reload, setData } = useApi<ReviewData>(`/teacher/students/${student}/lessons/${lesson}`);
  const pending = useApi<PendingItem[]>('/teacher/pending');
  const [help, setHelp] = useState(false), [sample, setSample] = useState(false), [savedId, setSavedId] = useState<number | null>(null);
  const [run, setRun] = useState<{ id: number; busy: boolean; results: TestResult[] | null; error: string } | null>(null);
  const scoreRef = useRef<HTMLInputElement>(null), saveRef = useRef<(() => void) | null>(null), nextRef = useRef<HTMLAnchorElement>(null);
  const allClasses = params.get('hang') === 'moi-lop', state = loc.state as { from?: string } | null, back = state?.from ?? '/giang-vien';

  // Không ghi phần trên URL thì mở bài đang chờ chấm trước, rồi tới bài đã nộp.
  const asked = params.get('phan'), part = asked === '1' || asked === '2' || asked === 'on-tap' ? asked : String((data?.submissions.find((s) => s.teacherScore == null) ?? data?.submissions[0])?.task ?? 1);
  const task = part === 'on-tap' ? undefined : data?.practice.find((t) => t.id === Number(part)), sub = task && data?.submissions.find((s) => s.task === task.id);
  const setPart = (p: string) => setParams((q) => { q.set('phan', p); return q; }, { replace: true, state: loc.state });

  const queue = useMemo(() => (pending.data ?? []).filter((p) => allClasses || p.className === data?.student.className).sort(pendingOrder), [pending.data, allClasses, data?.student.className]);
  const others = queue.filter((p) => p.submissionId !== sub?.id), next = (sub && others.find((p) => p.at > sub.at || (p.at === sub.at && p.submissionId > sub.id))) ?? others[0];
  const nextTo = next && reviewUrl(next.studentId, next.lessonId, { phan: next.task, hang: allClasses ? 'moi-lop' : undefined });

  const mine = run && run.id === sub?.id ? run : null;
  const doRun = async () => {
    if (!sub || task?.kind !== 'python' || run?.busy) return; const id = sub.id; setRun({ id, busy: true, results: null, error: '' });
    try { const results = await runTests(sub.code, task.tests); setRun({ id, busy: false, results, error: '' }); } catch (e) { setRun({ id, busy: false, results: null, error: (e as Error).message }); }
  };
  const outcome = useMemo<Outcome | null>(() => {
    if (!sub || !task) return null;
    const list = task.kind === 'prompt' ? promptResults(task, sub.code) : mine?.results, bad = list?.find((r) => !r.ok);
    const line = mine?.results?.map((r) => /ở dòng (\d+)/.exec(r.reason)?.[1]).find(Boolean) ?? null;
    return { ok: list ? list.filter((r) => r.ok).length : sub.passed, total: list?.length ?? sub.total, failed: bad?.name ?? 'chưa đạt', errorLine: line, prompt: task.kind === 'prompt' };
  }, [sub, task, mine]);

  // Vào bài mới thì con trỏ nằm sẵn ở ô điểm (chỉ với máy có chuột, để điện thoại không bật bàn phím).
  useEffect(() => { setSample(false); if (sub?.teacherScore == null && matchMedia('(pointer: fine)').matches) scoreRef.current?.focus({ preventScroll: true }); }, [sub?.id]); // eslint-disable-line
  useEffect(() => { scrollTo(0, 0); }, [student, lesson]);
  useEffect(() => { if (savedId != null && savedId === sub?.id) nextRef.current?.focus({ preventScroll: true }); }, [savedId]); // eslint-disable-line

  const onSaved = (s: SubmissionInfo) => {
    if (data) setData({ ...data, submissions: data.submissions.map((x) => x.id === s.id ? s : x) });
    if (pending.data) pending.setData(pending.data.filter((p) => p.submissionId !== s.id));
    setSavedId(null); requestAnimationFrame(() => setSavedId(s.id)); reload(); pending.reload(); // học sinh có thể vừa nộp bản mới
  };
  useEffect(() => {
    const f = (e: KeyboardEvent) => {
      if (help || e.isComposing) return;
      if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') { if (saveRef.current && !e.repeat) { e.preventDefault(); saveRef.current(); } return; }
      const el = e.target as HTMLElement, typing = el.matches('input, textarea, select') && el !== scoreRef.current; // ô điểm chỉ nhận số nên phím chữ vẫn là phím tắt
      if (e.ctrlKey || e.metaKey || e.altKey || e.repeat || typing) return;
      const parts = ['1', '2', 'on-tap'], act: Record<string, () => void> = {
        r: () => void doRun(), s: () => sub && setSample((v) => !v), n: () => { if (nextTo) nav(nextTo, { state: loc.state }); }, g: () => scoreRef.current?.focus(),
        m: () => { const i = scoreRef.current; if (i && sub) { Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value')!.set!.call(i, String(sub.autoScore)); i.dispatchEvent(new Event('input', { bubbles: true })); i.select(); } },
        '[': () => setPart(parts[(parts.indexOf(part) + 2) % 3]), ']': () => setPart(parts[(parts.indexOf(part) + 1) % 3]), '?': () => setHelp(true),
      };
      const go = act[e.key.toLowerCase()]; if (go) { e.preventDefault(); go(); }
    };
    addEventListener('keydown', f); return () => removeEventListener('keydown', f);
  });

  if (loading) return <Loading label="Đang tải bài làm" />;
  if (!data) return <div className="page"><h1>Chấm bài</h1><ErrorBox message={error ?? 'Chưa tải được bài làm.'} onRetry={reload} /><Link to={back}>Về lớp học</Link></div>;
  const tabs: [string, string, string, string][] = [...data.practice.map((t): [string, string, string, string] => { const s = data.submissions.find((x) => x.task === t.id); return [String(t.id), `Thực hành ${t.id}`, !s ? 'Chưa nộp' : s.teacherScore == null ? 'Chờ chấm' : `${s.teacherScore} điểm`, !s ? '' : s.teacherScore == null ? 'warn' : tone(s.teacherScore)]; }),
    ['on-tap', 'Ôn tập và trò chơi', data.quiz ? data.quiz.finished ? `${data.quiz.score} điểm` : 'Đang làm' : 'Chưa làm', data.quiz?.finished ? tone(data.quiz.score ?? 0) : '']];
  const nextBox = <div className="gv-next">{nextTo ? <Link ref={nextRef} className={'btn ' + (savedId === sub?.id && sub ? 'ring' : 'quiet')} to={nextTo} state={loc.state}>Bài chờ tiếp theo <ArrowRight size={20} aria-hidden /> <kbd>N</kbd></Link> : pending.data && <p className="gv-alldone"><Ro mood="cheer" size={64} /><span><b>Đã chấm hết bài chờ.</b> <Link to={back}>Về lớp học</Link></span></p>}
    {next && <p className="gv-soft">{next.student}, Bài {next.lessonId}. Còn {others.length} bài chờ{sub?.teacherScore == null && sub ? ' ngoài bài này' : ''}.</p>}
    {pending.error && <ErrorBox message={pending.error} onRetry={pending.reload} />}</div>;

  return <div className="page gv gv-review">
    <header className="gv-rhead"><Link to={back} className="icon-btn" aria-label="Về lớp học" title="Về lớp học"><ArrowLeft /></Link>
      <div><h1>{data.student.name}</h1><p>{data.student.className && `${data.student.className}. `}Bài {data.lesson.id}: {data.lesson.title}</p></div>
      <button className="btn quiet small gv-keys" onClick={() => setHelp(true)}><Keyboard size={20} aria-hidden /> Phím tắt</button></header>
    {error && <ErrorBox message={error} onRetry={reload} />}
    <nav className="gv-tabs" aria-label="Phần bài làm">{tabs.map(([id, name, note, color]) => <button key={id} onClick={() => setPart(id)} aria-current={part === id ? 'page' : undefined}>{name} <span className={'tag ' + color}>{note}</span></button>)}</nav>
    {!task ? <QuizGames data={data} /> : <div className="gv-work">
      <div className="gv-left">
        <details className="gv-brief"><summary>Đề bài: {task.title}</summary><p>{task.story}</p><ol>{task.steps.map((s, i) => <li key={i}>{s}</li>)}</ol></details>
        {sub && <section className={'gv-codes' + (sample ? ' two' : '')} aria-label="Bài làm">
          <div className="gv-row"><h2>Bài của em</h2><button className="btn quiet small" aria-expanded={sample} onClick={() => setSample(!sample)}><Columns2 size={18} aria-hidden /> {sample ? 'Đóng bài mẫu' : 'So với bài mẫu'} <kbd>S</kbd></button></div>
          <div className="gv-pair"><div>{sample && <h3>Học sinh viết</h3>}<Work prompt={task.kind === 'prompt'} code={sub.code} label={`Bài làm của ${data.student.name}`} badLine={outcome?.errorLine ? Number(outcome.errorLine) : null} /></div>
            {sample && <div><h3>Bài giải mẫu</h3><Work prompt={task.kind === 'prompt'} code={task.solution} label="Bài giải mẫu" /></div>}</div></section>}
        {!sub ? <div className="panel empty"><Ro mood="sleep" /><h2>{data.student.name} chưa nộp Thực hành {task.id}</h2><p>Khi em nộp, bài sẽ vào danh sách chờ chấm.</p></div>
          : task.kind === 'python' ? <Runner key={sub.id} task={task} sub={sub} results={mine?.results ?? null} running={!!mine?.busy} error={mine?.error ?? ''} onTests={() => void doRun()} /> : <PromptChecks task={task} code={sub.code} />}
      </div>
      <aside className="gv-right panel" aria-label="Chấm điểm">{sub && outcome ? <GradePanel key={sub.id} sub={sub} outcome={outcome} scoreRef={scoreRef} saveRef={saveRef} onSaved={onSaved} /> : <p>Chưa có bài để chấm điểm ở phần này.</p>}{nextBox}</aside>
    </div>}
    {help && <Port title="Phím tắt khi chấm bài" onClose={() => setHelp(false)} width={560}><dl className="gv-help">{KEYS.map(([k, t]) => <div key={k}><dt><kbd>{k}</kbd></dt><dd>{t}</dd></div>)}</dl><p className="gv-soft">Phím chữ không chạy khi đang gõ lời nhắn. Lưu xong, bấm Enter để sang bài tiếp theo.</p></Port>}
  </div>;
}
function Work({ prompt, code, label, badLine }: { prompt: boolean; code: string; label: string; badLine?: number | null }) { return prompt ? <div className="gv-prompt" role="region" aria-label={label} tabIndex={0}>{code}</div> : <CodeView code={code} label={label} badLine={badLine} />; }
