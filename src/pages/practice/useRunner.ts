import { useCallback, useEffect, useRef, useState } from 'react';
import type { PyTest } from '../../../shared/types.ts';
import { runPython, runTests, warmPython } from '../../lib/python.ts';
import type { RunResult, TestResult } from '../../lib/python.ts';

export type Phase = 'idle' | 'loading' | 'running' | 'input' | 'done' | 'stopped' | 'broken';
export interface RunState { phase: Phase; out: string; error: RunResult['error']; code: string }
export interface CheckState { on: boolean; code: string; results: TestResult[]; error: string; stopped: boolean }
export type PyStatus = 'loading' | 'ready' | 'failed';
const NO_CHECK: CheckState = { on: false, code: '', results: [], error: '', stopped: false };

/** Cắt ngang worker đang bận: lần gọi hết giờ ngay làm python.ts tắt worker, rồi bật sẵn worker mới. */
const abortPython = () => { runPython('', [], 1, 0).then(() => warmPython()).catch(() => {}); };

export function useRunner() {
  const [py, setPy] = useState<PyStatus>('loading');
  const [run, setRun] = useState<RunState>({ phase: 'idle', out: '', error: null, code: '' });
  const [check, setCheck] = useState<CheckState | null>(null);
  const turn = useRef(0), busy = useRef(false); // turn: lượt mới làm kết quả của lượt cũ bị bỏ qua
  const job = useRef({ code: '', inputs: [] as string[], seed: 1 });

  const warm = useCallback(async () => { setPy('loading'); try { await warmPython(); setPy('ready'); return true; } catch { setPy('failed'); return false; } }, []);
  const cancel = useCallback(() => { turn.current++; if (busy.current) { busy.current = false; abortPython(); } }, []);
  useEffect(() => { void warm(); return cancel; }, [warm, cancel]);

  const step = async (id: number) => {
    const { code, inputs, seed } = job.current;
    setRun((r) => ({ ...r, phase: 'loading' }));
    if (!await warm()) { if (id === turn.current) setRun((r) => ({ ...r, phase: 'broken' })); return; }
    if (id !== turn.current) return;
    busy.current = true; setRun((r) => ({ ...r, phase: 'running' }));
    const r = await runPython(code, inputs, seed).catch(() => null);
    if (id !== turn.current) return;
    busy.current = false;
    if (!r) { setPy('failed'); setRun((o) => ({ ...o, phase: 'broken' })); return; }
    // Chạy quá lâu thì worker bị tắt và mất phần đã in: giữ lại những gì đang hiện trên màn hình.
    const lost = r.error?.type === 'Quá lâu'; if (lost) void warm();
    setRun((o) => ({ code, phase: r.needInput ? 'input' : 'done', out: lost ? o.out : r.out, error: r.error }));
  };
  const start = (code: string) => {
    cancel(); setCheck((c) => c?.on ? { ...c, on: false, stopped: true } : c);
    job.current = { code, inputs: [], seed: 1 + Math.floor(Math.random() * 1e9) };
    setRun({ phase: 'loading', out: '', error: null, code }); void step(turn.current);
  };
  const answer = (text: string) => { job.current.inputs = [...job.current.inputs, text]; setRun((r) => ({ ...r, out: `${r.out}\x02${text}\x03\n` })); void step(turn.current); };
  const stop = () => { cancel(); setRun((r) => ['loading', 'running', 'input'].includes(r.phase) ? { ...r, phase: 'stopped' } : r); setCheck((c) => c?.on ? { ...c, on: false, stopped: true } : c); };

  /** Chạy từng kiểm tra một để đèn sáng dần. */
  const runChecks = async (code: string, tests: PyTest[]) => {
    stop(); const id = turn.current; const results: TestResult[] = [];
    setCheck({ ...NO_CHECK, on: true, code });
    const fail = () => { if (id === turn.current) setCheck({ ...NO_CHECK, code, error: 'Chưa tải được Python. Kiểm tra mạng rồi bấm kiểm tra lại.' }); };
    for (const t of tests) {
      if (!await warm()) return fail();
      if (id !== turn.current) return;
      busy.current = true; const began = performance.now();
      try { results.push(...await runTests(code, [t])); } catch { busy.current = false; return fail(); }
      if (id !== turn.current) return;
      busy.current = false;
      await new Promise((ok) => setTimeout(ok, Math.max(0, 420 - (performance.now() - began)))); // đủ chậm để thấy từng đèn
      if (id !== turn.current) return;
      setCheck({ ...NO_CHECK, on: results.length < tests.length, code, results: [...results] });
    }
  };
  return { py, warm, run, start, answer, stop, check, runChecks };
}
