import { useCallback, useEffect, useRef, useState } from 'react';
import type { KeyboardEvent, ReactNode } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowLeft, ArrowRight, Bug, Check, ChevronLeft, Compass, Crown, Keyboard, Puzzle, RotateCw, Satellite, Split, Target } from 'lucide-react';
import type { LucideIcon } from 'lucide-react';
import { GAMES } from '../../shared/catalog.ts';
import type { Flashcard, GameId, LessonDetail, PracticeTask } from '../../shared/types.ts';
import { api, fmtDate } from '../lib/api.ts';
import { useMe } from '../lib/session.tsx';
import { sfx } from '../lib/sound.ts';
import { Code, Loading, Stars } from '../ui/kit.tsx';
import { Planet } from '../ui/Planet.tsx';
import { Ro } from '../ui/Ro.tsx';
import { LoadFail } from './quiz/Locked.tsx';
import '../styles/lesson.css';

export default function Lesson() { const { id } = useParams(); return <LessonView key={id} id={Number(id)} />; }

function LessonView({ id }: { id: number }) {
  const [l, setL] = useState<LessonDetail>(), [fail, setFail] = useState<Error | null>(null);
  const load = useCallback(() => { setFail(null); api<LessonDetail>(`/lessons/${id}`).then(setL, setFail); }, [id]);
  useEffect(load, [load]);
  if (fail) return <div className="page"><LoadFail error={fail} id={id} onRetry={load} /></div>;
  if (!l) return <Loading label="Đang mở bài học" />;
  return <div className="page ls">
    <header className="ls-hero on-deep"><div className="ls-hero-txt"><Link className="ls-back" to={`/khoa/${l.course}`}><ChevronLeft size={20} aria-hidden />Bản đồ bay</Link><p className="ls-no">Bài {l.id}</p><h1>{l.title}</h1><p className="ls-tag">{l.tagline}</p>
      <h2>Học xong bài này em sẽ</h2><ul>{l.objectives.map((o) => <li key={o}><Check size={20} strokeWidth={3} aria-hidden />{o.replaceAll('--', '-\u2060-\u2060')}</li>)}</ul></div>
      <div className="ls-world" aria-hidden><Planet id={l.id} size={460} /></div></header>
    <Steps l={l} />
    {l.comments.length > 0 && <section aria-labelledby="ls-c"><h2 id="ls-c">Lời nhắn của thầy cô</h2><ul className="ls-notes">{l.comments.map((c, i) => <li key={i}><p>{c.text}</p><small><b>{c.author}</b> nhắn về Thực hành {c.task}, {fmtDate(c.at)}</small></li>)}</ul></section>}
    {l.cards.length > 0 && <Cards cards={l.cards} lessonId={l.id} />}
    <Games l={l} />
  </div>;
}

/* ---------- Ba phần tính điểm, theo thứ tự nên làm ---------- */
function Steps({ l }: { l: LessonDetail }) {
  const asked = l.quizAnswered >= l.quizTotal, going = l.quizAnswered > 0 && !asked, next = l.quizScore == null || going ? 0 : l.th1 == null ? 1 : l.th2 == null ? 2 : -1;
  const quizTo = `/bai/${l.id}/on-tap`, kind = (i: number) => 'btn' + (next === i ? '' : ' quiet');
  const practice = (n: 1 | 2) => {
    const s = l.submissions.find((x) => x.task === n), t = (l.practice as unknown as PracticeTask[]).find((x) => x.id === n), score = n === 1 ? l.th1 : l.th2;
    return { name: `Thực hành ${n}`, score, about: t?.title ?? '', state: !s ? 'Chưa nộp bài' : s.teacherScore != null ? 'Thầy cô đã chấm' : `Máy chấm đạt ${s.passed} trên ${s.total}, đợi thầy cô xem`, act: <Link className={kind(n)} to={`/bai/${l.id}/thuc-hanh/${n}`}>{s ? 'Sửa và nộp lại' : 'Làm bài'}</Link> };
  };
  const quizAct: ReactNode = asked && l.quizScore != null ? <><Link className={kind(0)} to={quizTo} state={{ restart: true }}>Làm lại</Link><Link className="ls-link" to={quizTo}>Xem bài đã làm</Link></>
    : <Link className={kind(0)} to={quizTo}>{asked ? 'Xem điểm' : going ? `Làm tiếp câu ${l.quizAnswered + 1}` : 'Bắt đầu'}</Link>;
  const parts = [{ name: 'Ôn tập', score: l.quizScore, about: `${l.quizTotal} câu hỏi ngắn`, state: going ? `Đã làm ${l.quizAnswered} trên ${l.quizTotal} câu` : l.quizScore != null ? 'Lấy điểm lần tốt nhất' : asked ? 'Đã trả lời hết' : 'Chưa làm', act: quizAct }, practice(1), practice(2)];
  return <section aria-labelledby="ls-s"><div className="ls-head"><h2 id="ls-s">{next < 0 ? 'Em đã xong cả ba phần' : 'Chặng bay của em'}</h2>{l.score != null && <p>Điểm trung bình <b>{l.score}</b></p>}</div>
    <ol className="ls-steps">{parts.map((p, i) => <li key={p.name} className={(next === i ? 'next' : '') + (p.score != null ? ' done' : '')}>
      <Dial score={p.score} n={i + 1} /><div className="ls-step-txt"><h3>{p.name}</h3><p>{p.about}</p><p className="ls-state">{p.state}</p></div><div className="ls-step-act">{p.act}</div></li>)}</ol></section>;
}
function Dial({ score, n }: { score: number | null; n: number }) {
  return <span className="ls-dial" role="img" aria-label={score == null ? `Phần ${n}, chưa có điểm` : `${score} điểm`}><svg viewBox="0 0 100 100" aria-hidden><circle cx="50" cy="50" r="43" />{score != null && score > 0 && <circle className="fill" cx="50" cy="50" r="43" pathLength="100" strokeDasharray={`${score} 100`} transform="rotate(-90 50 50)" />}</svg><b>{score ?? n}</b></span>;
}

/* ---------- Thẻ nhớ ---------- */
type Memo = Record<number, 'yes' | 'no'>;
function Cards({ cards, lessonId }: { cards: Flashcard[]; lessonId: number }) {
  const me = useMe(), key = `os-the-${me.id}-${lessonId}`;
  const [memo, setMemo] = useState<Memo>(() => { try { return JSON.parse(localStorage.getItem(key) ?? '{}'); } catch { return {}; } });
  const [deck, setDeck] = useState(() => cards.map((_, i) => i)), [at, setAt] = useState(0), [back, setBack] = useState(false), [dir, setDir] = useState(1), card = useRef<HTMLButtonElement>(null), over = at >= deck.length;
  const known = cards.filter((_, i) => memo[i] === 'yes').length;
  const go = (to: number) => { if (to < 0 || to > deck.length) return; setDir(to > at ? 1 : -1); setBack(false); setAt(to); };
  const mark = (m: 'yes' | 'no') => { const n = { ...memo, [deck[at]]: m }; setMemo(n); try { localStorage.setItem(key, JSON.stringify(n)); } catch { /* chế độ riêng tư */ } sfx(m === 'yes' ? 'good' : 'tap'); go(at + 1); };
  const again = (d: number[]) => { setDeck(d); setAt(0); setBack(false); setDir(1); requestAnimationFrame(() => card.current?.focus({ preventScroll: true })); };
  const keys = (e: KeyboardEvent) => { const by = { ArrowRight: 1, ArrowLeft: -1 }[e.key]; if (by) { e.preventDefault(); go(at + by); } };
  const left = cards.map((_, i) => i).filter((i) => memo[i] !== 'yes'), c = cards[deck[at]];
  return <section aria-labelledby="ls-t" className="ls-cards" onKeyDown={keys}><div className="ls-head"><h2 id="ls-t">Thẻ nhớ</h2><p>Đã nhớ <b>{known}</b> trên {cards.length} thẻ</p></div>
    <div className="ls-deck">
      <button className="icon-btn ls-nav" aria-label="Thẻ trước" disabled={at === 0} onClick={() => go(at - 1)}><ArrowLeft /></button>
      {over ? <div className="ls-sum on-deep"><Ro mood={left.length ? 'hi' : 'cheer'} skin={me.skin} size={104} /><h3>{left.length ? `Còn ${left.length} thẻ em chưa nhớ` : 'Em nhớ hết các thẻ rồi!'}</h3><div>{left.length > 0 && <button className="btn sun" autoFocus onClick={() => again(left)}>Ôn {left.length} thẻ này</button>}<button className="btn quiet" onClick={() => again(cards.map((_, i) => i))}>Xem lại từ đầu</button></div></div>
        : <button ref={card} className={'ls-card' + (back ? ' back' : '')} aria-label={(back ? 'Mặt sau: ' + c.back + (c.code ? '. ' + c.code : '') : 'Mặt trước: ' + c.front) + '. Bấm để lật'} onClick={() => { setBack(!back); sfx('flip'); }}>
          <span className={'ls-flip ' + (dir > 0 ? 'fwd' : 'rev')} key={deck[at]}><span className="ls-face front" aria-hidden={back}><span className="ls-q">{c.front}</span><span className="ls-turn"><RotateCw size={18} aria-hidden />Chạm để lật</span></span>
            <span className="ls-face rear" aria-hidden={!back}><span className="ls-a">{c.back}</span>{c.code && <Snippet code={c.code} />}</span></span></button>}
      <button className="icon-btn ls-nav" aria-label="Thẻ sau" disabled={over} onClick={() => go(at + 1)}><ArrowRight /></button></div>
    {!over && <div className="ls-rate"><button className="btn quiet" onClick={() => mark('no')}>Xem lại</button><span aria-live="polite">Thẻ {at + 1} trên {deck.length}</span><button className="btn ring" onClick={() => mark('yes')}>Đã nhớ</button></div>}
    <p className="ls-keys">Trên bàn phím: mũi tên trái, phải để đổi thẻ, phím cách để lật.</p></section>;
}
const Snippet = ({ code }: { code: string }) => <span className="ls-snip" inert><Code>{code}</Code></span>;

/* ---------- Trò chơi của bài ---------- */
const LOOK: Record<GameId, [LucideIcon, string]> = { meteor: [Target, '#f5a08d'], memory: [Satellite, '#8fe0c4'], assemble: [Puzzle, '#ffd36e'], navigator: [Compass, '#bfebf5'], bughunt: [Bug, '#f2a7c8'], gates: [Split, '#c8b6f2'], typing: [Keyboard, '#a9c4f5'], boss: [Crown, '#e8694f'] };
function Games({ l }: { l: LessonDetail }) {
  return <section aria-labelledby="ls-g"><div className="ls-head"><h2 id="ls-g">Trò chơi của bài</h2><p>Đã có <b>{l.games.reduce((s, g) => s + g.stars, 0)}</b> trên {l.games.length * 3} sao</p></div><ul className="ls-games">{l.games.map((g) => {
    const [Icon, color] = LOOK[g.id], body = <><i style={{ background: g.enabled ? color : undefined }}><Icon size={38} strokeWidth={2} aria-hidden /></i><h3>{GAMES[g.id].name}</h3><p>{GAMES[g.id].blurb}</p>
      <span className="ls-game-foot">{g.enabled ? <><Stars n={g.stars} size={22} /><span>{g.plays ? `Cao nhất ${g.best}` : 'Chưa chơi'}</span></> : <span className="tag warn">Tạm đóng</span>}</span></>;
    return <li key={g.id}>{g.enabled ? <Link to={`/bai/${l.id}/choi/${g.id}`} className="ls-game">{body}</Link> : <div className="ls-game off">{body}</div>}</li>;
  })}</ul></section>;
}
