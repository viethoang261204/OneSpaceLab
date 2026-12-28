// Lối vào của bản GitHub Pages: dựng máy chủ và database ngay trong trình duyệt rồi mới mở app.
// Mỗi người xem có dữ liệu riêng trên máy mình, không ai thấy của ai, nên tài khoản dưới đây chỉ mở được bản này.
import type { LessonContent } from '../shared/types.ts';
import { dispatch } from './express.ts';

const NAME = 'onespace-lab-2', COOKIE = NAME + ':phien', EN = /(?:^|;\s*)os_lang=en(?:;|$)/.test(document.cookie);
const jar = { get: () => localStorage.getItem(COOKIE) ?? '', set: (v: string) => localStorage.setItem(COOKIE, v) };
const ADMIN = ['admin', 'admin@123'], STUDENT = ['nguyenvana', '1234567', 'Nguyễn Văn A'];

async function boot() {
  // Hai tab cùng ghi một database sẽ làm hỏng dữ liệu, nên mỗi lúc chỉ một tab được giữ khoá.
  await new Promise<void>((ok, no) => { navigator.locks.request(NAME, { signal: AbortSignal.timeout(6000) }, () => { ok(); return new Promise(() => {}); }).catch(no); });
  indexedDB.deleteDatabase('/pglite/onespace-lab-1'); // dữ liệu mẫu của bản cũ
  const [{ openDb, SCHEMA }, { lessons, english }, { hashPassword }, { createApp }] = await Promise.all([import('../server/db.ts'), import('../server/content.ts'), import('../server/auth.ts'), import('../server/app.ts')]);
  const vi = import.meta.glob<{ default: LessonContent }>('../content/lesson*.ts', { eager: true }), en = import.meta.glob<{ default: LessonContent }>('../content/en/lesson*.ts', { eager: true });
  for (const [to, files] of [[lessons, vi], [english, en]] as const) for (const k of Object.keys(files).sort()) to.set(files[k].default.id, files[k].default);
  const db = await openDb({ dir: 'idb://' + NAME }); await db.exec(SCHEMA);
  const [{ n }] = await db.query("select count(*) n from users where role='admin'");
  if (!n) {
    const a = await hashPassword(ADMIN[1]), s = await hashPassword(STUDENT[1]);
    await db.tx(async (t) => {
      const [admin] = await t.query("insert into users(username,name,role,pass) values($1,'Quản trị OneSpace','admin',$2) returning id", [ADMIN[0], a]);
      const [lop] = await t.query("insert into classes(name) values('Python') returning id");
      const [kid] = await t.query("insert into users(username,name,role,pass,class_id) values($1,$2,'student',$3,$4) returning id", [STUDENT[0], STUDENT[2], s, lop.id]);
      for (const id of lessons.keys()) await t.query("insert into access_rules(scope,scope_id,lesson_id,open) values('all',0,$1,true)", [id]);
      await t.query('insert into project_rules(class_id,course_id,open) values($1,1,true)', [lop.id]);
      await t.query('insert into certificates(user_id,course_id,given_by) values($1,1,$2)', [kid.id, admin.id]);
    });
  }
  return createApp(db);
}
const real = window.fetch.bind(window), app = boot(); app.catch(() => {});
window.fetch = async (input, init) => {
  if (typeof input !== 'string' || !input.startsWith('/api/')) return real(input, init);
  try { return await dispatch(await app, input, init, jar); }
  catch (e) {
    console.error(e); const busy = ['TimeoutError', 'AbortError'].includes((e as Error)?.name);
    return Response.json({ error: busy ? EN ? 'OneSpace Lab is open in another tab. Close that tab, then reload this page.' : 'OneSpace Lab đang mở ở một tab khác. Đóng tab kia rồi tải lại trang này.'
      : EN ? 'This browser cannot run the app. Try the latest Chrome or Edge.' : 'Trình duyệt này không chạy được app. Thử Chrome hoặc Edge bản mới.' }, { status: 503 });
  }
};
void import('../src/main.tsx');
