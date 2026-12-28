import { randomBytes } from 'node:crypto';
import { fileURLToPath } from 'node:url';
import { openDb, SCHEMA } from './db.ts';
import { loadContent, lessons } from './content.ts';
import { hashPassword } from './auth.ts';
import { createApp } from './app.ts';

const { DATABASE_URL, ADMIN_USERNAME = 'admin', ADMIN_PASSWORD } = process.env;
await loadContent();
const db = await openDb({ url: DATABASE_URL, dir: DATABASE_URL || process.env.DATA_DIR === 'memory' ? undefined : process.env.DATA_DIR ?? '.data/pg' });
await db.exec(SCHEMA);
const [{ n }] = await db.query("select count(*) n from users where role='admin'");
if (!n) {
  // Lần chạy đầu chỉ có đúng một tài khoản admin. Không đặt mật khẩu thì tạo ngẫu nhiên, in ra một lần và bắt đổi khi đăng nhập.
  const pass = ADMIN_PASSWORD || randomBytes(9).toString('base64url');
  await db.query("insert into users(username,name,role,pass,must_change) values($1,'Quản trị OneSpace','admin',$2,$3)", [ADMIN_USERNAME.toLowerCase(), await hashPassword(pass), !ADMIN_PASSWORD]);
  console.log(`Đã tạo tài khoản admin "${ADMIN_USERNAME}"` + (ADMIN_PASSWORD ? ' với mật khẩu trong ADMIN_PASSWORD.' : `, mật khẩu: ${pass}`));
}
await db.query('delete from sessions where expires_at<now()');
const port = Number(process.env.PORT ?? 4180);
const server = createApp(db, { dist: fileURLToPath(new URL('../dist', import.meta.url)) }).listen(port, () => console.log(`OneSpace chạy ở http://localhost:${port} (${lessons.size} bài, ${DATABASE_URL ? 'Postgres' : 'database nhúng'})`));
for (const s of ['SIGTERM', 'SIGINT'] as const) process.on(s, () => server.close(() => db.close().finally(() => process.exit(0))));
