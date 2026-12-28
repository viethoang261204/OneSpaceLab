/// <reference lib="webworker" />
let py: any;
const SETUP = `
import sys, builtins, types, random
class _NeedInput(BaseException): pass
def _os_run(code, inputs, seed, en=False):
    out, todo, halt = [], list(inputs), []
    # Hết input thì dừng hẳn: "except:" trần của học sinh không được nuốt _NeedInput rồi chạy tiếp.
    def _trace(frame, event, arg):
        if event == "line" and frame.f_code.co_filename == "bai_lam.py": raise _NeedInput()
        return _trace
    class W:
        n = 0
        def write(self, s):
            if halt: raise _NeedInput()
            W.n += len(s)
            if W.n > 60000: raise RuntimeError("Too much output. Check your loop." if en else "In ra quá nhiều chữ. Kiểm tra lại vòng lặp.")
            out.append(s); return len(s)
        def flush(self): pass
    def _input(prompt=""):
        out.append(str(prompt))
        if not todo:
            halt.append(1); f = sys._getframe(1); sys.settrace(_trace)
            while f: f.f_trace = _trace; f = f.f_back
            raise _NeedInput()
        v = todo.pop(0); out.append("\\x02" + v + "\\x03\\n"); return v
    # Gemini mô phỏng: trong trình duyệt không có khoá API nên trả lời giả định.
    g, gg = types.ModuleType("google"), types.ModuleType("google.genai")
    class R:
        def __init__(self, t): self.output_text = t
    class I:
        def create(self, model=None, input=None, **k):
            if not model: raise TypeError("Missing model" if en else "Thiếu model")
            if not str(input or "").strip(): raise ValueError("The question is empty" if en else "Câu hỏi đang trống")
            return R(("[Simulated Gemini] You asked: " if en else "[Gemini mô phỏng] Em vừa hỏi: ") + str(input))
    class C:
        def __init__(self, **k): self.interactions = I()
    gg.Client = C; g.genai = gg; sys.modules["google"], sys.modules["google.genai"] = g, gg
    old = sys.stdout, builtins.input
    sys.stdout, builtins.input = W(), _input
    random.seed(seed)
    err, need = None, False
    try:
        exec(compile(code, "bai_lam.py", "exec"), {"__name__": "__main__"})
    except _NeedInput: need = True
    except SystemExit: pass
    except BaseException as e:
        line = getattr(e, "lineno", None) if isinstance(e, SyntaxError) else None
        tb = e.__traceback__
        while tb:
            if tb.tb_frame.f_code.co_filename == "bai_lam.py": line = tb.tb_lineno
            tb = tb.tb_next
        err = [type(e).__name__, e.msg if isinstance(e, SyntaxError) else str(e), line]
    finally: sys.settrace(None); sys.stdout, builtins.input = old
    if halt: need, err = True, None
    return "".join(out), need, err
`;
/** Code của học sinh cũng chạy trên máy thầy cô khi xem bài. Tắt mọi đường gọi mạng để code đó không mượn được phiên đăng nhập của thầy cô. */
function lock() {
  for (const k of ['fetch', 'XMLHttpRequest', 'WebSocket', 'EventSource', 'WebTransport', 'Worker', 'SharedWorker', 'BroadcastChannel', 'importScripts', 'indexedDB', 'caches'])
    for (let o: any = self; o; o = Object.getPrototypeOf(o)) if (Object.hasOwn(o, k) && !Reflect.deleteProperty(o, k)) Object.defineProperty(o, k, { value: undefined });
}
const ready = (async () => {
  const url = new URL(import.meta.env.BASE_URL + 'pyodide/pyodide.mjs', self.location.origin).href;
  const { loadPyodide } = await import(/* @vite-ignore */ url);
  py = await loadPyodide({ indexURL: new URL(import.meta.env.BASE_URL + 'pyodide/', self.location.origin).href }); py.runPython(SETUP); lock(); postMessage({ ready: true });
})().catch((e) => postMessage({ fatal: String(e?.message ?? e) }));
onmessage = async (ev: MessageEvent<{ id: number; code: string; inputs: string[]; seed: number; en: boolean }>) => {
  await ready; if (!py) return; const { id, code, inputs, seed, en } = ev.data;
  const f = py.globals.get('_os_run'), r = f(code, py.toPy(inputs), seed, en); const [out, need, err] = r.toJs(); r.destroy(); f.destroy();
  postMessage({ id, out, need, err: err ?? null });
};
