import { useEffect, useRef, useState } from 'react';
import { noOf, partDone } from '../../shared/catalog.ts';
import type { CSSProperties } from 'react';
import { Link } from 'react-router-dom';
import type { CourseProgress, LessonProgress, LessonSummary, StudentProgress } from '../../shared/types.ts';
import { useApi } from '../lib/api.ts';
import { nextStep } from '../lib/next.ts';
import { useMe } from '../lib/session.tsx';
import { ErrorBox, Loading } from '../ui/kit.tsx';
import { Planet } from '../ui/Planet.tsx';
import { Ship } from '../ui/Hero.tsx';
import '../styles/my-progress.css';

/** Màn tiến độ của học sinh: học tới đâu, tàu Rô bay cao tới đó trong bức tranh public/art/hanh-trinh.webp. */
export default function MyProgress() {
  const { data: p, error, reload } = useApi<StudentProgress>('/progress'), all = useApi<LessonSummary[]>('/lessons'), [pick, setPick] = useState(0);
  if (!p || !all.data) return <div className="mt on-deep mt-wait">{error || all.error ? <ErrorBox message={(error ?? all.error)!} onRetry={() => { reload(); all.reload(); }} /> : <Loading label="Đang tải tiến độ" />}</div>;
  // Mở sẵn khóa em đang học: khóa mới nhất đã làm ít nhất một phần.
  const c = p.courses.find((x) => x.id === pick) ?? p.courses.findLast((x) => x.done) ?? p.courses[0], lessons = all.data.filter((l) => l.course === c.id), next = nextStep(lessons, false, Date.now());
  const goal = STOPS.find((s) => s.at > c.percent), need = goal ? Math.ceil(goal.at / 100 * c.total) - c.done : 0;
  return <div className="mt on-deep">
    <Sky key={c.id} c={c} />
    <div className="mt-log">
      <header>
        {p.courses.length > 1 && <label className="mt-pick"><span>Khóa</span><select className="input" value={c.id} onChange={(e) => setPick(Number(e.target.value))}>{p.courses.map((x) => <option key={x.id} value={x.id}>{x.name}</option>)}</select></label>}
        <h1>{!c.done ? 'Tàu của em đang chờ ở bệ phóng' : c.percent >= 100 ? 'Em đã tới hành tinh đích!' : `Em đã bay được ${c.percent}% chặng đường`}</h1>
        <p>{c.name}: xong {c.done} trên {c.total} phần{c.score != null && <>, trung bình <b>{c.score} điểm</b></>}. {goal && <>Thêm <b>{need} phần</b> nữa là tới {goal.name}.</>}</p>
        {next.to && next.to !== '/tien-do' && <Link className="btn" to={next.to}>{next.cta}</Link>}
      </header>
      <Weeks c={c} days={p.daysWeek} />
      <section aria-labelledby="mt-b"><h2 id="mt-b">Từng hành tinh trên đường bay</h2>
        {p.gain != null && p.gain > 0 && <p>Mỗi lần làm lại ôn tập, em tăng trung bình {p.gain} điểm.</p>}
        <ul className="mt-list">{p.lessons.filter((l) => l.course === c.id).map((l) => <Stop key={l.id} l={l} now={lessons.find((x) => x.id === l.id)} />)}</ul></section>
    </div>
  </div>;
}

/* ---------- Bức tranh độ cao ---------- */
/** Cột mốc: % tiến độ, và độ cao của nó trong tranh (% tính từ mép trên). side: phía còn trống để đặt nhãn. */
const STOPS = [{ at: 25, y: 71, name: 'tầng mây', side: 'r' }, { at: 50, y: 47, name: 'trạm không gian', side: 'l' }, { at: 75, y: 31, name: 'mặt trăng', side: 'r' }, { at: 100, y: 14, name: 'hành tinh đích', side: 'l' }] as const;
const PAD = 93;
const height = (v: number) => { const pts = [{ at: 0, y: PAD }, ...STOPS], i = Math.max(1, pts.findIndex((s) => s.at >= v)), a = pts[i - 1], b = pts[i]; return a.y + (b.y - a.y) * (v - a.at) / (b.at - a.at); };
function Sky({ c }: { c: CourseProgress }) {
  const me = useMe(), ship = useRef<HTMLDivElement>(null), trail = useRef<HTMLElement>(null), tag = useRef<HTMLElement>(null), [landed, setLanded] = useState(false);
  // Vào màn: tàu cất cánh từ bệ phóng, bay một mạch tới độ cao của em.
  useEffect(() => {
    const put = (v: number) => { const y = height(v); ship.current!.style.top = y + '%'; trail.current!.style.transform = `scaleY(${(PAD - y) / PAD})`; tag.current!.textContent = Math.round(v) + '%'; };
    if (!c.percent || matchMedia('(prefers-reduced-motion: reduce)').matches) { put(c.percent); setLanded(true); return; }
    put(0); let raf = 0, t0 = 0; const dur = 1100 + c.percent * 14;
    const step = (t: number) => { t0 ||= t + 350; const f = Math.min(1, Math.max(0, (t - t0) / dur)), e = f < .5 ? 4 * f ** 3 : 1 - (2 - 2 * f) ** 3 / 2; put(c.percent * e); if (f < 1) raf = requestAnimationFrame(step); else setLanded(true); };
    raf = requestAnimationFrame(step); return () => cancelAnimationFrame(raf);
  }, [c.percent]);
  return <div className="mt-sky" role="img" aria-label={`Tàu của em đang ở ${c.percent}% đường tới hành tinh đích`}><div className="mt-art">
    <img src={`${import.meta.env.BASE_URL}art/hanh-trinh.webp`} alt="" width={1000} height={1500} />
    <i className="mt-path" style={{ top: STOPS[3].y + 4 + '%', bottom: 100 - PAD + '%' }} /><i className="mt-trail" ref={trail} style={{ height: PAD + '%', bottom: 100 - PAD + '%' }} />
    {STOPS.map((s) => <span key={s.at} className={`mt-stop ${s.side}` + (landed && c.percent >= s.at ? ' on' : '')} style={{ top: s.y + '%' }}>{s.name[0].toUpperCase() + s.name.slice(1)}</span>)}
    <div className={'mt-ship' + (landed ? ' idle' : '')} ref={ship} style={{ top: PAD + '%' }}><div><Ship look={me.look} fly={!landed} size={104} /></div><b ref={tag} /></div>
  </div></div>;
}

/* ---------- Mỗi tuần làm được mấy phần: mỗi phần là một viên nhiên liệu ---------- */
function Weeks({ c, days }: { c: CourseProgress; days: number }) {
  const sum = c.weeks.map((v) => Math.round(v * c.total / 100)), got = sum.slice(1).map((v, i) => v - sum[i]), last = got.length - 1, best = Math.max(...got);
  const name = (i: number) => i === last ? 'Tuần này' : new Date(Date.now() - (last - i) * 7 * 864e5).toLocaleDateString('vi-VN', { day: 'numeric', month: 'numeric' });
  return <section aria-labelledby="mt-w"><h2 id="mt-w">Nhiên liệu mỗi tuần</h2>
    <p>{got[last] ? `Tuần này em nạp thêm ${got[last]} viên và học ${days} ngày.${got[last] === best && best > got[last - 1] ? ' Đây là tuần khoẻ nhất gần đây!' : ''}` : days ? `Tuần này em học ${days} ngày nhưng chưa xong thêm phần nào.` : 'Tuần này em chưa học.'}</p>
    <ol className="mt-weeks">{got.map((n, i) => <li key={i} className={i === last ? 'now' : ''}><span className="sr">{name(i)}: {n} phần</span><b aria-hidden>{n || ''}</b><span className="mt-fuel" aria-hidden>{Array.from({ length: Math.min(n, 12) }, (_, k) => <i key={k} style={{ '--k': k } as CSSProperties} />)}{!n && <i className="none" />}</span><small aria-hidden>{name(i)}</small></li>)}</ol></section>;
}

const PARTS = [['quiz', 'Ôn tập'], ['th1', 'Thực hành 1'], ['th2', 'Thực hành 2']] as const;
function Stop({ l, now }: { l: LessonProgress; now?: LessonSummary }) {
  const open = !!now?.open;
  const r = 46, len = 2 * Math.PI * r, seg = len / 3 - 9, n = PARTS.filter(([k]) => l[k] != null).length; // n: số phần đã động tới
  const body = <><span className="mt-orb"><svg viewBox="0 0 100 100" aria-hidden>{PARTS.map(([k], i) => <circle key={k} cx="50" cy="50" r={r} className={partDone(k, l[k]) ? 'on' : ''} strokeDasharray={`${seg} ${len}`} transform={`rotate(${-86 + i * 120} 50 50)`} />)}</svg><Planet id={l.id} size={62} locked={!open && !n} /></span>
    <span className="mt-info"><strong>Bài {noOf(l.id)}: {l.title}</strong>{n ? <span className="mt-marks">{PARTS.map(([k, name]) => <span key={k} className={l[k] == null ? 'no' : ''}>{name} <b>{l[k] ?? 'chưa làm'}</b>{k !== 'quiz' && l[k] != null && !partDone(k, l[k]) && ', chưa đạt hết'}{k === 'quiz' && l.quizFirst != null && l.quiz! > l.quizFirst && <em> tăng từ {l.quizFirst}</em>}</span>)}</span> : <span className="mt-marks"><span className="no">{!open ? 'Chưa mở' : now.quizGoing ? 'Đang ôn tập dở' : 'Chưa làm'}</span></span>}</span></>;
  return <li>{open ? <Link to={`/bai/${l.id}`}>{body}</Link> : <div className={n ? '' : 'off'}>{body}</div>}</li>;
}
