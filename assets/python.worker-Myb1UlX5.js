(function(){let e;function t(){for(let e of[`fetch`,`XMLHttpRequest`,`WebSocket`,`EventSource`,`WebTransport`,`Worker`,`SharedWorker`,`BroadcastChannel`,`importScripts`,`indexedDB`,`caches`])for(let t=self;t;t=Object.getPrototypeOf(t))Object.hasOwn(t,e)&&!Reflect.deleteProperty(t,e)&&Object.defineProperty(t,e,{value:void 0})}let n=(async()=>{let{loadPyodide:n}=await import(
/* @vite-ignore */
new URL(`/OneSpaceLab/pyodide/pyodide.mjs`,self.location.origin).href);e=await n({indexURL:new URL(`/OneSpaceLab/pyodide/`,self.location.origin).href}),e.runPython(`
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
`),t(),postMessage({ready:!0})})().catch(e=>postMessage({fatal:String(e?.message??e)}));onmessage=async t=>{if(await n,!e)return;let{id:r,code:i,inputs:a,seed:o,en:s}=t.data,c=e.globals.get(`_os_run`),l=c(i,e.toPy(a),o,s),[u,d,f]=l.toJs();l.destroy(),c.destroy(),postMessage({id:r,out:u,need:d,err:f??null})}})();