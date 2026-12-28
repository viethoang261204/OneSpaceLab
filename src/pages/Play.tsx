import { useEffect, useRef, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowLeft, Volume2, VolumeX } from 'lucide-react';
import { badgeText, GAMES } from '../../shared/catalog.ts';
import type { GameId, LessonDetail, Reward } from '../../shared/types.ts';
import { loadGame } from '../games/index.ts';
import type { GameModule } from '../games/types.ts';
import { api, useApi } from '../lib/api.ts';
import { useMe, useSession } from '../lib/session.tsx';
import { setSound, sfx, soundOn } from '../lib/sound.ts';
import { Confetti, ErrorBox, Loading, Stars } from '../ui/kit.tsx';
import { Ro } from '../ui/Ro.tsx';

type End = { score: number; won: boolean; lines: string[]; stars: number; saved?: { isBest: boolean; reward: Reward }; error?: string };
export default function Play() {
  const { id, game } = useParams(); const g = game as GameId; const me = useMe(); const { refresh } = useSession();
  const { data: l, error, reload } = useApi<LessonDetail>(`/lessons/${id}`);
  const [mod, setMod] = useState<GameModule>(); const [fail, setFail] = useState(''); const [round, setRound] = useState(0); const [end, setEnd] = useState<End | null>(null); const [snd, setSnd] = useState(soundOn());
  const done = useRef(false);
  useEffect(() => { setMod(undefined); setRound(0); setEnd(null); loadGame[g]?.().then(setMod, () => setFail('Chưa tải được trò chơi. Kiểm tra mạng rồi tải lại trang.')); }, [g, id]);
  const info = l?.games.find((x) => x.id === g);
  const save = async (r: Omit<End, 'stars'>) => {
    try { const s = await api<{ stars: number; isBest: boolean; reward: Reward }>(`/lessons/${id}/games/${g}`, { body: { score: r.score } }); setEnd({ ...r, stars: s.stars, saved: s, error: undefined }); void refresh(); }
    catch (e) { setEnd((o) => o && { ...o, error: (e as Error).message }); }
  };
  const finish = (r: { score: number; won: boolean; lines: string[] }) => {
    if (done.current) return; done.current = true; const score = Math.max(0, Math.min(100, Math.round(r.score)));
    setEnd({ ...r, score, stars: score >= 90 ? 3 : score >= 70 ? 2 : score >= 40 ? 1 : 0 }); sfx(r.won ? 'win' : 'lose'); void save({ ...r, score });
  };
  const start = () => { sfx('launch'); done.current = false; setEnd(null); setRound((n) => n + 1); };
  const bad = error || fail || (l && (!info ? 'Bài này không có trò chơi đó.' : !info.enabled ? 'Trò này đang tạm đóng.' : ''));
  return <div className="game-stage on-deep">
    <header className="game-bar"><Link to={`/bai/${id}`} className="icon-btn" aria-label="Về bài học"><ArrowLeft /></Link><h1>{GAMES[g]?.name ?? 'Trò chơi'}</h1>
      <button className="icon-btn" aria-label={snd ? 'Tắt tiếng' : 'Bật tiếng'} onClick={() => { setSound(!snd); setSnd(!snd); }}>{snd ? <Volume2 /> : <VolumeX />}</button></header>
    <div className="game-body">
      {bad ? <div className="game-screen"><ErrorBox message={bad} onRetry={error ? reload : undefined} /><Link className="btn" to={`/bai/${id}`}>Về bài học</Link></div> : !l || !mod ? <Loading /> : end ? <div className="game-screen">
        {end.won && <Confetti />}<Ro mood={end.won ? 'cheer' : 'sad'} skin={me.skin} size={150} /><h2 style={{ fontSize: '2.2rem' }}>{end.won ? 'Hoàn thành nhiệm vụ!' : 'Chưa tới đích, thử lại nhé'}</h2>
        <Stars n={end.stars} size={44} /><p style={{ fontSize: '1.15rem', color: 'var(--on-deep)' }}><b>{end.score}</b> điểm{end.saved?.isBest ? ', kỷ lục mới của em' : ''}</p>
        {end.lines.map((x) => <p key={x}>{x}</p>)}{end.saved && end.saved.reward.stars > 0 && <p className="tag warn">+{end.saved.reward.stars} sao, +{end.saved.reward.coins} gem</p>}
        {end.saved?.reward.newBadges.map((b) => <p key={b} className="tag ok">Huy hiệu mới: {badgeText(b)}</p>)}
        {end.error && <ErrorBox message={'Chưa lưu được điểm. ' + end.error} onRetry={() => void save(end)} />}
        <div className="actions"><button className="btn" onClick={start}>Chơi lại</button><Link className="btn quiet" to={`/bai/${id}`}>Về bài học</Link></div>
      </div> : round === 0 ? <div className="game-screen"><Ro mood="hi" skin={me.skin} size={150} /><h2 style={{ fontSize: '2.2rem' }}>{GAMES[g].name}</h2>{mod.how.map((x) => <p key={x}>{x}</p>)}{info!.plays > 0 && <p>Điểm cao nhất của em: {info!.best}</p>}<div className="actions"><button className="btn" onClick={start} autoFocus>Bắt đầu chơi</button></div></div>
        : <mod.Game key={round} data={l.gameData} lessonId={l.id} skin={me.skin} onFinish={finish} />}
    </div></div>;
}
