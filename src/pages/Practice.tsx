import { useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowLeft } from 'lucide-react';
import type { LessonDetail } from '../../shared/types.ts';
import { api, useApi } from '../lib/api.ts';
import { useMe, useSession } from '../lib/session.tsx';
import { sfx } from '../lib/sound.ts';
import { badgeText } from '../../shared/catalog.ts';
import { ErrorBox, Loading, useToast } from '../ui/kit.tsx';
import { Planet } from '../ui/Planet.tsx';
import type { Task } from './practice/Brief.tsx';
import { Done } from './practice/Done.tsx';
import type { Outcome } from './practice/Done.tsx';
import type { Tab, TaskProps } from './practice/frame.tsx';
import { PromptTask } from './practice/PromptTask.tsx';
import { PythonTask } from './practice/PythonTask.tsx';
import { draftKey, load, save } from './practice/store.ts';
import '../styles/practice.css';

export default function Practice() {
  const { id, task: tid } = useParams(); const { data: l, error, reload, setData } = useApi<LessonDetail>(`/lessons/${id}`);
  const tasks = (l?.practice ?? []) as Task[], task = tasks.find((t) => String(t.id) === tid);
  return <main className="pr-page">
    <header className="pr-bar on-deep"><Link to={`/bai/${id}`} className="icon-btn" aria-label="Về bài học"><ArrowLeft /></Link>{l && <Planet id={l.id} size={36} />}<h1>{task ? task.title : 'Thực hành'}</h1>
      {l && <nav aria-label="Bài thực hành">{tasks.map((t) => <Link key={t.id} to={`/bai/${l.id}/thuc-hanh/${t.id}`} aria-current={t.id === task?.id ? 'page' : undefined} aria-label={`Thực hành ${t.id}`}>{t.id}</Link>)}</nav>}</header>
    {!l ? error ? <div className="pr-msg"><ErrorBox message={error} onRetry={reload} /></div> : <Loading label="Đang tải bài thực hành" /> : !task ? <div className="pr-msg"><ErrorBox message="Bài này không có phần thực hành đó." /><Link className="btn" to={`/bai/${l.id}`}>Về bài học</Link></div>
      : <Bench key={`${l.id}.${task.id}`} lesson={l} tasks={tasks} task={task} onSubmitted={({ submission: n }) => { const old = l.submissions.find((s) => s.task === n.task); setData({ ...l, submissions: [...l.submissions.filter((s) => s !== old), old && old.score > n.score ? { ...old, tries: n.tries } : n] }); }} />}
  </main>;
}
function Bench({ lesson, tasks, task, onSubmitted }: { lesson: LessonDetail; tasks: Task[]; task: Task; onSubmitted: (o: Outcome) => void }) {
  const me = useMe(), toast = useToast(); const { refresh } = useSession(); const storeKey = draftKey(me.id, lesson.id, task.id); const sub = lesson.submissions.find((s) => s.task === task.id);
  const [code, set] = useState(() => load(storeKey) ?? sub?.code ?? task.starter);
  const [saved, setSaved] = useState(true); const [tab, setTab] = useState<Tab>('brief');
  const [sending, setSending] = useState(false); const [sendError, setSendError] = useState(''); const [outcome, setOutcome] = useState<Outcome | null>(null);
  const setCode = (v: string) => { set(v); setSaved(save(storeKey, v)); };
  const submit = async (text: string, passed: number, total: number) => {
    if (sending) return; setSending(true); setSendError('');
    try {
      const o = await api<Outcome>(`/lessons/${lesson.id}/practice/${task.id}`, { body: { code: text, passed, total } });
      // Đạt hết là xong. Chưa đạt hết thì vẫn ghi điểm, em ở lại sửa tiếp và bản nháp được giữ.
      if (o.submission.passed === o.submission.total) { if (load(storeKey) === text) save(storeKey, null); sfx('win'); setOutcome(o); }
      else { const got = [...(o.reward.stars ? [`+${o.reward.stars} sao, +${o.reward.coins} gem cho phần vừa đạt thêm`] : []), ...o.reward.newBadges.map((b) => `Huy hiệu mới: ${badgeText(b)}`)]; if (got.length) toast(got.join('. ')); }
      onSubmitted(o); void refresh();
    } catch (e) { setSendError((e as Error).message); } finally { setSending(false); }
  };
  const props: Omit<TaskProps, 'task'> = { code, setCode, reset: () => setCode(task.starter), saved, storeKey, skin: me.skin, sub, tab, setTab, submit, sending, sendError };
  return <>{task.kind === 'python' ? <PythonTask {...props} task={task} /> : <PromptTask {...props} task={task} />}
    {outcome && <Done lesson={lesson} tasks={tasks} outcome={outcome} skin={me.skin} onClose={() => setOutcome(null)} />}</>;
}
