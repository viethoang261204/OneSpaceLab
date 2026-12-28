// Bản thu nhỏ của express, đủ để server/app.ts chạy ngay trong trình duyệt ở bản GitHub Pages.
type Any = any; type Next = (e?: unknown) => Promise<void>;
interface Layer { method?: string; keys: string[]; re?: RegExp; fn: Any }
const compile = (path: string, end: boolean) => { const keys: string[] = []; const src = path.replace(/:(\w+)/g, (_, k) => { keys.push(k); return '([^/]+)'; }); return { keys, re: new RegExp('^' + src + (end ? '/?$' : '(?=/|$)')) }; };

function router() {
  const stack: Layer[] = [];
  const add = (method: string | undefined, path: string | undefined, fns: Any[]) => { for (const fn of fns) stack.push({ method, fn, ...(path === undefined ? { keys: [] } : compile(path, !!method)) }); };
  const self: Any = async (req: Any, res: Any, out: Next, firstError?: unknown) => {
    let i = 0; const base: string = req.path;
    const next: Next = async (err) => {
      const l = stack[i++]; if (!l) { req.path = base; return out(err); }
      const m = l.re?.exec(base);
      if ((l.re && !m) || (l.method && l.method !== req.method) || (err !== undefined) !== (l.fn.length === 4 && !l.fn.isRouter)) return next(err);
      if (m) for (let k = 0; k < l.keys.length; k++) req.params[l.keys[k]] = decodeURIComponent(m[k + 1]);
      req.path = l.re && !l.method ? base.slice(m![0].length) || '/' : base;
      try { await (err !== undefined ? l.fn(err, req, res, next) : l.fn(req, res, next)); } catch (e) { if (err !== undefined) throw e; await next(e); }
    };
    await next(firstError);
  };
  self.isRouter = true;
  self.use = (a: Any, ...rest: Any[]) => { if (typeof a === 'string') add(undefined, a, rest); else add(undefined, undefined, [a, ...rest]); return self; };
  for (const m of ['get', 'post', 'put', 'patch']) self[m] = (path: string, ...fns: Any[]) => { add(m.toUpperCase(), path, fns); return self; };
  self.set = self.disable = () => self;
  return self;
}
const express: Any = () => router();
express.Router = router;
express.json = () => (_q: Any, _r: Any, n: Next) => n();
export default express;

/** Gửi một yêu cầu vào app, trả về Response như fetch. `jar` thay cho cookie của trình duyệt. */
export async function dispatch(app: Any, url: string, init: RequestInit | undefined, jar: { get(): string; set(v: string): void }): Promise<Response> {
  const u = new URL(url, location.origin); 
  // Middleware gọi next() mà không chờ, nên phản hồi chỉ xong khi có người gọi json() hoặc lỗi lọt ra ngoài.
  return new Promise((done, fail) => {
    const req: Any = { method: init?.method ?? 'GET', path: u.pathname, query: Object.fromEntries(u.searchParams), params: {}, headers: { ...Object.fromEntries([...new Headers(init?.headers)]), cookie: jar.get() }, ip: 'pages', is: () => true, body: undefined };
    const res: Any = { statusCode: 200, set: () => res, status: (s: number) => { res.statusCode = s; return res; }, json: (v: unknown) => { done(new Response(JSON.stringify(v), { status: res.statusCode, headers: { 'Content-Type': 'application/json' } })); return res; }, cookie: (n: string, v: string) => { jar.set(`${n}=${v}`); return res; }, clearCookie: () => { jar.set(''); return res; } };
    if (typeof init?.body === 'string') req.body = JSON.parse(init.body);
    app(req, res, async (e: unknown) => fail(e ?? new Error('Không có đường dẫn này.'))).catch(fail);
  });
}
