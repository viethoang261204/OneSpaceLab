import { randomBytes, scrypt as _s, timingSafeEqual, createHash } from 'node:crypto';
import { promisify } from 'node:util';
import type { Request, Response, NextFunction } from 'express';
import type { Db, Row } from './db.ts';
import type { Role } from '../shared/types.ts';
const scrypt = promisify(_s) as (p: string, s: Buffer, n: number) => Promise<Buffer>;

export class HttpError extends Error { status: number; constructor(status: number, msg: string) { super(msg); this.status = status; } }
export async function hashPassword(p: string) { const s = randomBytes(16); return s.toString('hex') + ':' + (await scrypt(p, s, 32)).toString('hex'); }
export async function checkPassword(p: string, stored: string) {
  const [s, h] = stored.split(':'); const k = await scrypt(p, Buffer.from(s, 'hex'), 32); return timingSafeEqual(k, Buffer.from(h, 'hex'));
}
export const hashToken = (t: string) => createHash('sha256').update(t).digest('hex');
export const COOKIE = 'os_session';
const DAYS = 14;
export async function createSession(db: Db, res: Response, userId: number) {
  const token = randomBytes(32).toString('base64url');
  await db.query(`insert into sessions(token,user_id,expires_at) values($1,$2, now() + interval '${DAYS} days')`, [hashToken(token), userId]);
  res.cookie(COOKIE, token, { httpOnly: true, sameSite: 'lax', secure: process.env.NODE_ENV === 'production', maxAge: DAYS * 864e5, path: '/' });
}
export const readToken = (req: Request) => /(?:^|;\s*)os_session=([^;]+)/.exec(req.headers.cookie ?? '')?.[1];
declare global { namespace Express { interface Request { user: Row } } }
export function attachUser(db: Db) {
  return async (req: Request, _res: Response, next: NextFunction) => {
    const t = readToken(req);
    if (t) {
      const [u] = await db.query('select u.*, c.name as class_name from sessions s join users u on u.id=s.user_id left join classes c on c.id=u.class_id where s.token=$1 and s.expires_at>now() and u.active', [hashToken(t)]);
      if (u) req.user = u;
    }
    next();
  };
}
export const need = (...roles: Role[]) => (req: Request, _res: Response, next: NextFunction) => {
  if (!req.user) throw new HttpError(401, 'Em cần đăng nhập trước.');
  if (roles.length && !roles.includes(req.user.role)) throw new HttpError(403, 'Tài khoản này không có quyền vào khu vực đó.');
  next();
};
// Chặn dò mật khẩu: tối đa 10 lần sai / 10 phút cho mỗi tài khoản + IP.
const fails = new Map<string, { n: number; until: number }>();
export function loginGate(key: string) { const f = fails.get(key); if (f && f.until > Date.now() && f.n >= 10) throw new HttpError(429, 'Sai mật khẩu quá nhiều lần. Đợi 10 phút rồi thử lại.'); }
export function loginFailed(key: string) {
  const f = fails.get(key); const now = Date.now();
  if (fails.size > 5000) for (const [k, v] of fails) if (v.until < now) fails.delete(k);
  fails.set(key, f && f.until > now ? { n: f.n + 1, until: f.until } : { n: 1, until: now + 6e5 });
}
export const loginOk = (key: string) => fails.delete(key);
