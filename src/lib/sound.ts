// Âm thanh tổng hợp bằng WebAudio, không cần tệp. Tôn trọng nút tắt tiếng trong Cài đặt.
let ctx: AudioContext | undefined;
export const soundOn = () => { try { return localStorage.getItem('os-sound') !== 'off'; } catch { return true; } };
export const setSound = (on: boolean) => { try { localStorage.setItem('os-sound', on ? 'on' : 'off'); } catch { /* chế độ riêng tư */ } };
function tone(freq: number, at: number, len: number, type: OscillatorType = 'triangle', vol = .12, to?: number) {
  const o = ctx!.createOscillator(), g = ctx!.createGain(), t = ctx!.currentTime + at; o.type = type; o.frequency.setValueAtTime(freq, t); if (to) o.frequency.exponentialRampToValueAtTime(to, t + len);
  g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(.001, t + len); o.connect(g).connect(ctx!.destination); o.start(t); o.stop(t + len);
}
export type Sfx = 'tap' | 'good' | 'bad' | 'shoot' | 'boom' | 'win' | 'lose' | 'flip' | 'launch';
export function sfx(s: Sfx) {
  if (!soundOn()) return;
  try {
    ctx ??= new AudioContext(); if (ctx.state === 'suspended') void ctx.resume();
    switch (s) {
      case 'tap': tone(520, 0, .06, 'sine', .07); break; case 'flip': tone(380, 0, .09, 'sine', .09, 620); break;
      case 'good': tone(660, 0, .12); tone(880, .09, .2); break; case 'bad': tone(220, 0, .25, 'sawtooth', .06, 130); break;
      case 'shoot': tone(900, 0, .14, 'square', .04, 220); break; case 'boom': tone(150, 0, .35, 'sawtooth', .1, 40); break;
      case 'win': [523, 659, 784, 1047].forEach((f, i) => tone(f, i * .12, .3)); break; case 'lose': [392, 330, 262].forEach((f, i) => tone(f, i * .16, .3)); break;
      case 'launch': tone(80, 0, 1.1, 'sawtooth', .09, 420); break;
    }
  } catch { /* máy không có âm thanh */ }
}
