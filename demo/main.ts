// Lối vào của bản dùng thử: dựng máy chủ và database ngay trong trình duyệt rồi mới mở app.
import type { LessonContent } from '../shared/types.ts';
import { dispatch } from './express.ts';

const NAME = 'onespace-lab-1', COOKIE = NAME + ':phien';
const jar = { get: () => localStorage.getItem(COOKIE) ?? '', set: (v: string) => localStorage.setItem(COOKIE, v) };

async function boot() {
  // Hai tab cùng ghi một database sẽ làm hỏng dữ liệu, nên mỗi lúc chỉ một tab được giữ khoá.
  await new Promise<void>((ok, no) => { navigator.locks.request(NAME, { signal: AbortSignal.timeout(6000) }, () => { ok(); return new Promise(() => {}); }).catch(no); });
  const [{ openDb, SCHEMA }, { lessons }, { hashPassword }, { createApp }, { seedDemo }] = await Promise.all([import('../server/db.ts'), import('../server/content.ts'), import('../server/auth.ts'), import('../server/app.ts'), import('../server/seed.ts')]);
  const files = import.meta.glob<{ default: LessonContent }>('../content/lesson*.ts', { eager: true });
  for (const k of Object.keys(files).sort()) lessons.set(files[k].default.id, files[k].default);
  const db = await openDb({ dir: 'idb://' + NAME }); await db.exec(SCHEMA);
  const [{ n }] = await db.query("select count(*) n from users where role='admin'");
  if (!n) await db.query("insert into users(username,name,role,pass,must_change) values('admin','Quản trị OneSpace','admin',$1,false)", [await hashPassword('admin123')]);
  await seedDemo(db);
  return createApp(db, { demo: true });
}
const real = window.fetch.bind(window), app = boot(); app.catch(() => {});
window.fetch = async (input, init) => {
  if (typeof input !== 'string' || !input.startsWith('/api/')) return real(input, init);
  try { return await dispatch(await app, input, init, jar); }
  catch (e) {
    console.error(e); const busy = (e as Error)?.name === 'TimeoutError' || (e as Error)?.name === 'AbortError';
    return Response.json({ error: busy ? 'Bản dùng thử đang mở ở một tab khác. Em đóng tab kia rồi tải lại trang này.' : 'Bản dùng thử không khởi động được trên trình duyệt này. Em thử Chrome hoặc Edge bản mới.' }, { status: 503 });
  }
};
void import('../src/main.tsx');
