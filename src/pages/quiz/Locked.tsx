import { noOf } from '../../../shared/catalog.ts';
import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import type { LessonSummary } from '../../../shared/types.ts';
import { ApiError, api, fmtDate } from '../../lib/api.ts';
import { ErrorBox } from '../../ui/kit.tsx';
import { Planet } from '../../ui/Planet.tsx';
import { Ro } from '../../ui/Ro.tsx';

/** Không mở được bài: khoá thì báo thân thiện (kèm giờ mở nếu có), còn lại cho thử lại. */
export function LoadFail({ error, id, onRetry }: { error: Error; id: number; onRetry: () => void }) {
  const status = error instanceof ApiError ? error.status : 0; const [info, setInfo] = useState<LessonSummary>();
  useEffect(() => { if (status === 403) void api<LessonSummary[]>('/lessons').then((l) => setInfo(l.find((x) => x.id === id)), () => {}); }, [status, id]);
  if (status !== 403 && status !== 404) return <ErrorBox message={error.message} onRetry={onRetry} />;
  return <section className="ls-locked on-deep"><div className="ls-locked-art"><Planet id={status === 403 ? id : 1} size={210} locked /><Ro mood="sleep" size={104} /></div>
    <h1>{status === 404 ? 'Chưa có bài này' : info ? `Bài ${noOf(Number(id))}: ${info.title}` : `Bài ${noOf(Number(id))} chưa mở`}</h1>
    <p>{status === 404 ? 'Em quay về bản đồ bay để chọn bài khác nhé.' : info?.opensAt ? `Hành tinh này mở lúc ${fmtDate(info.opensAt)}. Rô chợp mắt một lát, tới giờ sẽ đưa em đi.` : 'Hành tinh này chưa mở. Em đợi thầy cô mở nhé, trong lúc đó mình ôn lại các bài trước.'}</p>
    <Link className="btn" to={info ? `/khoa/${info.course}` : '/'}>{info ? 'Về bản đồ bay' : 'Về trang khóa học'}</Link></section>;
}
