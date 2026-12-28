import { Lock } from 'lucide-react';
import { BADGES, RANKS } from '../../shared/catalog.ts';
import type { BadgeId } from '../../shared/catalog.ts';
import { useApi } from '../lib/api.ts';
import { ErrorBox } from '../ui/kit.tsx';
import '../styles/rewards.css';

const IDS = Object.keys(BADGES) as BadgeId[];
/** Mỗi huy hiệu leo sáu hạng, tính gộp mọi khóa. Viền đổi màu theo hạng, chấm dưới hình là số hạng đã đạt. */
export default function Rewards() {
  const { data, error, loading, reload } = useApi<{ stats: Record<BadgeId, number>; got: { id: string; at: string }[] }>('/rewards');
  const at = new Map(data?.got.map((b) => [b.id, b.at])), total = IDS.length * RANKS.length;
  const list = data && IDS.map((id) => { const { name, unit, levels } = BADGES[id], rank = levels.filter((_, i) => at.has(`${id}:${i + 1}`)).length, prev = levels[rank - 1] ?? 0, next = levels[rank], n = data.stats[id];
    return { id, name, unit, rank, next, n, part: next ? Math.max(0, Math.min(1, (n - prev) / (next - prev))) : 1 }; });
  const near = list?.filter((b) => b.next && b.n).sort((a, b) => b.part - a.part)[0];
  return <div className="page rw rw-badges"><div className="rw-head"><div><h1>Huy hiệu của em</h1>{near && <p>Gần nhất: thêm {near.next - near.n} {near.unit} là {near.name} lên hạng {RANKS[near.rank]}.</p>}</div>{data && <p className="rw-total"><b>{data.got.length}</b>/{total} hạng</p>}</div>
    {error && <ErrorBox message={error} onRetry={reload} />}{loading && <p role="status" className="rw-wait">Đang mở tủ huy hiệu…</p>}
    {list && <ul>{list.map((b) => <li key={b.id} className={'k' + b.rank}><span className="rw-medal"><img src={`${import.meta.env.BASE_URL}art/huy-hieu-${b.id}.webp`} alt="" width={320} height={320} />{!b.rank && <i><Lock size={18} aria-hidden /></i>}</span>
      <span className="rw-pips" aria-hidden>{RANKS.map((r, i) => <i key={r} className={i < b.rank ? 'on' : ''} />)}</span>
      <h3>{b.name}</h3><strong>{b.rank ? 'Hạng ' + RANKS[b.rank - 1] : 'Chưa có hạng'}</strong>
      {b.next ? <><span className="rw-bar" aria-hidden><i style={{ transform: `scaleX(${b.part})` }} /></span><p><b>{b.n}/{b.next}</b> {b.unit}</p></> : <p><b>{b.n}</b> {b.unit}</p>}</li>)}</ul>}
  </div>;
}
