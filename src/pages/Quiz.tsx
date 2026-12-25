import { useCallback, useEffect, useRef, useState } from 'react';
import { Link, useLocation, useNavigate, useParams } from 'react-router-dom';
import { ArrowLeft, Volume2, VolumeX } from 'lucide-react';
import type { AnswerResult, LessonDetail, QuizState, Reward } from '../../shared/types.ts';
import { api } from '../lib/api.ts';
import { useMe, useSession } from '../lib/session.tsx';
import { setSound, sfx, soundOn } from '../lib/sound.ts';
import { Code, Loading } from '../ui/kit.tsx';
import { Ro } from '../ui/Ro.tsx';
import type { RoMood } from '../ui/Ro.tsx';
import { Answer } from './quiz/Answers.tsx';
import { Break } from './quiz/Break.tsx';
import { FlightPath } from './quiz/FlightPath.tsx';
import { LoadFail } from './quiz/Locked.tsx';
import { Result } from './quiz/Result.tsx';
import { fromValue, toValue } from './quiz/draft.ts';
import type { Draft } from './quiz/draft.ts';
import '../styles/quiz.css';

const BREAK_EVERY = 5;
const PRAISE = ['Đúng rồi!', 'Chuẩn luôn!', 'Chính xác!', 'Em làm đúng rồi!'], CHEER_UP = ['Chưa đúng, xem lại nhé', 'Suýt nữa thôi', 'Chưa trúng, đọc lời giải nhé'];
const HINT: Record<string, string> = { choice: 'Phím 1 đến 4 để chọn, Enter để kiểm tra', bool: 'Phím 1 hoặc 2 để chọn, Enter để kiểm tra', output: 'Enter để xuống dòng, Ctrl + Enter để kiểm tra', blank: 'Enter để sang ô kế tiếp rồi kiểm tra', order: 'Kéo dòng, hoặc chọn tay nắm rồi bấm mũi tên lên, xuống', match: 'Chạm một ô bên trái rồi một ô bên phải. Chạm lại để đổi' };
const load = (k: string): Record<string, Draft> => { try { return JSON.parse(sessionStorage.getItem(k) ?? '{}'); } catch { return {}; } };
const store = (k: string, v: Record<string, Draft> | null) => { try { if (v) sessionStorage.setItem(k, JSON.stringify(v)); else sessionStorage.removeItem(k); } catch { /* chế độ riêng tư */ } };

export default function Quiz() {
  const { id } = useParams(); return <QuizRun key={id} id={Number(id)} />;
}
function QuizRun({ id }: { id: number }) {
  const me = useMe(), { refresh } = useSession(), nav = useNavigate(), loc = useLocation();
  const [lesson, setLesson] = useState<LessonDetail>(), [quiz, setQuiz] = useState<QuizState>(), [fail, setFail] = useState<Error | null>(null);
  const [view, setView] = useState(0), [drafts, setDrafts] = useState<Record<string, Draft>>({}), [fresh, setFresh] = useState('');
  const [busy, setBusy] = useState(false), [err, setErr] = useState(''), [rest, setRest] = useState(0), [flying, setFlying] = useState(false);
  const [end, setEnd] = useState<{ score: number; reward: Reward | null } | null>(null), [review, setReview] = useState(false), [snd, setSnd] = useState(soundOn());
  const lock = useRef(false), started = useRef(false), main = useRef<HTMLButtonElement>(null), body = useRef<HTMLDivElement>(null), note = useRef<HTMLDivElement>(null);
  const saveKey = quiz ? `os-quiz-${me.id}-${id}-${quiz.attemptId}` : '';

  const begin = useCallback(async (restart: boolean) => {
    if (lock.current) return; lock.current = true; setBusy(true); setFail(null); setErr('');
    try {
      const s = await api<QuizState>(`/lessons/${id}/quiz/start`, { body: { restart } }), l = await api<LessonDetail>(`/lessons/${id}`);
      const at = s.questions.findIndex((q) => !s.answered[q.id]);
      setLesson(l); setQuiz(s); setDrafts(load(`os-quiz-${me.id}-${id}-${s.attemptId}`)); setView(at < 0 ? s.questions.length - 1 : at); setFresh(''); setRest(0); setReview(false); setEnd(s.finished ? { score: s.score ?? 0, reward: null } : null); scrollTo(0, 0);
    } catch (e) { if (started.current && quiz) setErr((e as Error).message); else setFail(e as Error); } finally { lock.current = false; setBusy(false); }
  }, [id, me.id, quiz]);
  useEffect(() => {
    if (started.current) return; started.current = true; const again = (loc.state as { restart?: boolean } | null)?.restart === true;
    if (again) void nav(loc.pathname, { replace: true, state: null }); // tải lại trang không tự làm lại từ đầu lần nữa
    void begin(again);
  }, []);

  const qs = quiz?.questions ?? [], q = qs[view], saved = q && quiz!.answered[q.id], total = qs.length;
  const firstOpen = qs.findIndex((x) => !quiz!.answered[x.id]), open = firstOpen < 0 ? total : firstOpen;
  const draft = q && (saved ? fromValue(q, saved.value) : drafts[q.id]), value = q && !saved ? toValue(q, draft) : null;
  const justNow = !!saved && fresh === q.id, looking = !!saved && !justNow; // looking: đang xem lại câu cũ
  let combo = 0; for (let i = open - 1; i >= 0 && quiz!.answered[qs[i].id].result.correct; i--) combo++;

  const change = (d: Draft) => { if (saved || busy || !q) return; const n = { ...drafts, [q.id]: d }; setDrafts(n); setErr(''); store(saveKey, n); };
  const check = async () => {
    if (lock.current || !q || saved || value === null) return; lock.current = true; setBusy(true); setErr('');
    try {
      const r = await api<AnswerResult>(`/lessons/${id}/quiz/answer`, { body: { questionId: q.id, value } });
      // Lần gửi trước đã tới server dù mạng báo lỗi: lấy lại đúng câu trả lời server đang giữ.
      if (r.alreadyAnswered) setQuiz(await api<QuizState>(`/lessons/${id}/quiz/start`, { body: {} })); else setQuiz((s) => s && { ...s, answered: { ...s.answered, [q.id]: { value, result: r } } });
      setFresh(q.id); sfx(r.correct ? 'good' : 'bad');
    } catch (e) { setErr((e as Error).message + ' Câu trả lời của em vẫn còn đây.'); } finally { lock.current = false; setBusy(false); }
  };
  const finish = async () => {
    if (quiz!.finished) { setReview(false); scrollTo(0, 0); return; } if (lock.current) return; lock.current = true; setBusy(true); setErr('');
    try {
      const r = await api<{ score: number; reward: Reward }>(`/lessons/${id}/quiz/finish`, { body: {} });
      setQuiz((s) => s && { ...s, finished: true, score: r.score }); setEnd(r); setReview(false); store(saveKey, null); sfx('win'); scrollTo(0, 0); void refresh();
    } catch (e) { setErr((e as Error).message + ' Bài làm của em đã được lưu.'); } finally { lock.current = false; setBusy(false); }
  };
  const go = (i: number) => { setErr(''); setView(i); scrollTo(0, 0); };
  const next = () => {
    if (view === total - 1) return void finish();
    if (justNow && (view + 1) % BREAK_EVERY === 0 && total - view > 2) setRest((view + 1) / BREAK_EVERY); else if (justNow) { setFlying(true); sfx('flip'); }
    setFresh(''); go(view + 1);
  };
  useEffect(() => { if (!flying) return; const t = setTimeout(() => setFlying(false), 750); return () => clearTimeout(t); }, [flying]);

  const inQuiz = !!q && !rest && (!end || review);
  useEffect(() => { // sang câu mới: đặt con trỏ vào ô gõ (chỉ khi có bàn phím thật), còn lại đưa về đề bài
    if (!inQuiz) return; const el = body.current; if (!el) return;
    const first = !saved && matchMedia('(pointer: fine)').matches && ['output', 'blank'].includes(q.kind) ? el.querySelector<HTMLElement>('[data-first]') : null;
    (first ?? el.querySelector<HTMLElement>('.qz-ask'))?.focus({ preventScroll: true });
  }, [q?.id, inQuiz]);
  useEffect(() => { if (!justNow) return; main.current?.focus({ preventScroll: true }); note.current?.scrollIntoView({ block: 'nearest', behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' }); }, [justNow]);
  useEffect(() => { if (end && !review) document.querySelector<HTMLElement>('[data-focus]')?.focus({ preventScroll: true }); }, [end, review]);
  useEffect(() => {
    if (!inQuiz) return;
    const key = (e: KeyboardEvent) => {
      if (e.repeat || e.isComposing || e.altKey) return; const t = e.target as HTMLElement, typing = t.matches('input, textarea');
      if (!typing && !saved && !e.ctrlKey && !e.metaKey && /^[1-4]$/.test(e.key)) {
        const i = Number(e.key) - 1; if (q.kind === 'choice' && i < q.options!.length) { change(i); sfx('tap'); } if (q.kind === 'bool' && i < 2) { change(i === 0); sfx('tap'); } return;
      }
      if (e.key !== 'Enter') return; const act = () => { e.preventDefault(); if (saved) next(); else void check(); };
      if (t.closest('a, summary, .qz-move')) return;
      if (t.closest('.qz-body')) {
        if (saved) return act(); if (t.matches('textarea') && !e.ctrlKey && !e.metaKey) return;
        if (t.matches('[data-hole]') && value === null) { e.preventDefault(); [...body.current!.querySelectorAll<HTMLInputElement>('[data-hole]')].find((x) => !x.value.trim())?.focus(); return; }
        if (value !== null || !t.closest('button')) act(); return;
      }
      if (!t.closest('button')) act();
    };
    addEventListener('keydown', key); return () => removeEventListener('keydown', key);
  });

  const mood: RoMood = flying || busy ? 'fly' : justNow ? saved.result.correct ? 'cheer' : 'sad' : open === 0 ? 'hi' : 'think';
  const bar = <header className="qz-bar"><Link to={`/bai/${id}`} className="icon-btn" aria-label="Thoát, bài làm vẫn được lưu"><ArrowLeft /></Link><p className="qz-title">Ôn tập{lesson && <span>: {lesson.title}</span>}</p>
    {inQuiz && <p className="qz-count">Câu <b>{view + 1}</b> trên {total}</p>}<button className="icon-btn" aria-label={snd ? 'Tắt tiếng' : 'Bật tiếng'} onClick={() => { setSound(!snd); setSnd(!snd); }}>{snd ? <Volume2 /> : <VolumeX />}</button></header>;
  if (fail) return <div className="qz on-deep">{bar}<div className="qz-mid"><LoadFail error={fail} id={id} onRetry={() => void begin(false)} /></div></div>;
  if (!quiz || !lesson || !q) return <div className="qz on-deep">{bar}<Loading label="Đang chuẩn bị chuyến bay" /></div>;
  if (end && !review) return <div className="qz on-deep">{bar}{err && <p className="error-box qz-err-top" role="alert">{err}</p>}<Result lesson={lesson} quiz={quiz} score={end.score} reward={end.reward} skin={me.skin} busy={busy} onReview={() => { setReview(true); setFresh(''); go(0); }} onRestart={() => void begin(true)} /></div>;
  if (rest) return <div className="qz on-deep">{bar}<Break key={rest} round={rest} left={total - open} skin={me.skin} onDone={() => { setRest(0); setFlying(true); }} /></div>;

  const ok = saved?.result.correct, num = view + 1;
  return <div className="qz on-deep">{bar}<div className="qz-grid">
    <aside className="qz-sky"><FlightPath marks={qs.map((x) => quiz.answered[x.id]?.result.correct ?? null)} open={open} view={view} ship={justNow ? view : open} partTwo={qs.findIndex((x) => x.part === 2)} mood={mood} combo={combo} skin={me.skin} lessonId={id} onPick={(i) => { setFresh(''); go(i); }} /></aside>
    <main className="qz-main"><article className="qz-panel" key={q.id}>
      <div className="qz-body" ref={body}><h1 className="qz-ask" tabIndex={-1}><span className="sr">Câu {num}. </span>{q.prompt}</h1>
        {q.code && q.kind !== 'blank' && <Code>{q.code}</Code>}
        <Answer q={q} draft={draft} onChange={change} result={saved?.result} />
        {saved ? <div className={'qz-note ' + (ok ? 'ok' : 'bad')} ref={note} role="status"><span className="qz-note-ro"><Ro mood={ok ? 'cheer' : 'sad'} skin={me.skin} size={64} /></span>
          <div><h2>{ok ? combo > 2 && justNow ? `${PRAISE[num % PRAISE.length]} ${combo} câu liền rồi` : PRAISE[num % PRAISE.length] : CHEER_UP[num % CHEER_UP.length]}</h2><p>{saved.result.explain}</p></div></div> : <p className="qz-hint">{HINT[q.kind]}</p>}</div>
      <div className="qz-act">{err && <p className="qz-err" role="alert">{err}</p>}
        {looking && open < total && <button className="btn quiet" onClick={() => go(open)}>Về câu đang làm</button>}
        {looking && view > 0 && open === total && <button className="btn quiet" onClick={() => go(view - 1)}>Câu trước</button>}
        {saved ? <button ref={main} className="btn" aria-disabled={busy} onClick={next}>{view < total - 1 ? 'Câu tiếp' : quiz.finished ? 'Về kết quả' : err ? 'Thử lại' : 'Hạ cánh, xem điểm'}</button>
          : <button ref={main} className="btn" disabled={value === null} aria-disabled={busy} onClick={() => void check()}>{busy ? 'Đang kiểm tra' : err ? 'Gửi lại' : 'Kiểm tra'}</button>}</div>
    </article></main></div></div>;
}
