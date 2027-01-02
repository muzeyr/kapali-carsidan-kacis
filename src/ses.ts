// Tüm sesler kodla üretilir; dosya yok. İlk tıklamadan önce sessizdir.
let ctx: AudioContext | null = null, out: GainNode, noise: AudioBuffer;
let muted = false;
export function startAudio() {
  if (ctx) { void ctx.resume(); return; }
  ctx = new AudioContext(); out = ctx.createGain(); out.gain.value = muted ? 0 : .55;
  const lim = ctx.createDynamicsCompressor(); out.connect(lim).connect(ctx.destination);
  noise = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate);
  const d = noise.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  for (const [f, g] of [[55, .05], [55.6, .05], [82.4, .025]]) { const o = ctx.createOscillator(), v = ctx.createGain(); o.type = 'triangle'; o.frequency.value = f; v.gain.value = g; o.connect(v).connect(out); o.start(); }
}
export const pauseAudio = () => { void ctx?.suspend(); };
export function toggleMute() { muted = !muted; if (ctx) out.gain.value = muted ? 0 : .55; return muted; }

function burst(freq: number, q: number, len: number, gain: number, pan = 0) {
  if (!ctx || ctx.state !== 'running') return;
  const s = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain(), p = ctx.createStereoPanner(), t = ctx.currentTime;
  s.buffer = noise; s.loop = true; f.type = 'bandpass'; f.frequency.value = freq; f.Q.value = q; p.pan.value = pan;
  g.gain.setValueAtTime(gain, t); g.gain.exponentialRampToValueAtTime(.0001, t + len);
  s.connect(f).connect(g).connect(p).connect(out); s.start(t, Math.random() * .5); s.stop(t + len);
}
function note(type: OscillatorType, from: number, to: number, len: number, gain: number, pan = 0, delay = 0, cut = 4000) {
  if (!ctx || ctx.state !== 'running') return;
  const o = ctx.createOscillator(), g = ctx.createGain(), f = ctx.createBiquadFilter(), p = ctx.createStereoPanner(), t = ctx.currentTime + delay;
  o.type = type; o.frequency.setValueAtTime(from, t); o.frequency.exponentialRampToValueAtTime(to, t + len); f.frequency.value = cut; p.pan.value = pan;
  g.gain.setValueAtTime(.0001, t); g.gain.linearRampToValueAtTime(gain, t + Math.min(.08, len * .2)); g.gain.exponentialRampToValueAtTime(.0001, t + len);
  o.connect(f).connect(g).connect(p).connect(out); o.start(t); o.stop(t + len);
}
let motorO: OscillatorNode | null = null, motorG: GainNode;
/** Motor sesi. hiz null ise susar. */
export function motor(hiz: number | null) { if (!ctx || ctx.state !== 'running') return; if (!motorO) { motorO = ctx.createOscillator(); motorG = ctx.createGain(); const f = ctx.createBiquadFilter(); f.frequency.value = 420; motorO.type = 'sawtooth'; motorG.gain.value = 0; motorO.connect(f).connect(motorG).connect(out); motorO.start(); } motorG.gain.setTargetAtTime(hiz === null ? 0 : .16, ctx.currentTime, .08); if (hiz !== null) motorO.frequency.setTargetAtTime(42 + Math.abs(hiz) * 5.5, ctx.currentTime, .06); }
let yagS: GainNode | null = null, kabS: { g: GainNode; f: BiquadFilterNode } | null = null;
const surekli = (tur: BiquadFilterType, fr: number, q: number) => { const s = ctx!.createBufferSource(), f = ctx!.createBiquadFilter(), g = ctx!.createGain(); s.buffer = noise; s.loop = true; f.type = tur; f.frequency.value = fr; f.Q.value = q; g.gain.value = 0; s.connect(f).connect(g).connect(out); s.start(); return { g, f }; };
export const sfx = {
  /** Sürekli sesler: 0 susturur. */
  yagmur: (y: number) => { if (!ctx || ctx.state !== 'running' || (!yagS && y < .02)) return; yagS ??= surekli('highpass', 1700, .3).g; yagS.gain.setTargetAtTime(y * .1, ctx.currentTime, .4); },
  kablo: (v: number) => { if (!ctx || ctx.state !== 'running' || (!kabS && !v)) return; kabS ??= surekli('bandpass', 900, 6); kabS.g.gain.setTargetAtTime(v * .5, ctx.currentTime, .08); kabS.f.frequency.setTargetAtTime(500 + v * 1500, ctx.currentTime, .1); },
  gok: (gecikme: number) => { setTimeout(() => { burst(90, .5, 2.6, 1.5); burst(210, .4, 1.3, .7); note('sine', 62, 26, 2.2, .8); }, gecikme * 1000); },
  zil: () => { for (const d of [0, .16]) { note('sine', 2350, 2340, .5, .22, 0, d, 9000); note('sine', 3530, 3520, .35, .1, 0, d, 9000); } },
  kanat: () => { for (let i = 0; i < 7; i++) setTimeout(() => burst(1100 + i * 90, .9, .07, .3), i * 62); },
  crash: () => { burst(700, .6, .3, 1.3); burst(2600, 2, .18, .6); note('sine', 110, 38, .3, 1); },
  horn: () => { note('square', 392, 390, .5, .16, 0, 0, 1400); note('square', 494, 492, .5, .14, 0, 0, 1400); },
  radio: () => { burst(2300, 5, .1, .22); burst(1500, 4, .07, .18); note('square', 980, 980, .05, .06, 0, .1); },
  door: () => { burst(300, 1, .16, .7); note('sine', 130, 70, .16, .5); },
  mission: () => [262, 330, 392, 523].forEach((f, i) => note('triangle', f, f, .35, .3, 0, i * .09)),
  step: (run: boolean) => burst(run ? 420 : 300, 1.2, .09, run ? .5 : .28),
  jump: () => burst(700, .8, .16, .3),
  shove: () => { burst(900, .7, .22, .7); note('sine', 170, 60, .2, .6); },
  shutter: (down: boolean) => { for (let i = 0; i < 9; i++) burst(down ? 1500 - i * 90 : 700 + i * 90, 3, .05, .3, 0); note('sawtooth', down ? 220 : 90, down ? 70 : 200, .5, .3, 0, 0, 900); burst(180, .7, .4, 1.1); },
  bang: () => { burst(520 + Math.random() * 300, 2.5, .13, .32, Math.random() - .5); note('square', 150, 90, .1, .1, 0, 0, 600); },
  clear: () => [330, 415, 494].forEach((f, i) => note('triangle', f, f, .5, .3, 0, i * .11)),
  kombo: (n: number) => [0, 4, 7].forEach((k, i) => note('triangle', 330 * 2 ** ((k + Math.min(n, 9)) / 12), 330 * 2 ** ((k + Math.min(n, 9)) / 12), .22, .3, 0, i * .05)),
  su: () => { burst(900, .8, .12, .4); burst(2400, 1.6, .2, .22); },
  guc: () => [392, 523, 659, 784, 1047].forEach((f, i) => note('square', f, f, .2, .13, 0, i * .07, 2200)),
  pick: () => { note('triangle', 900, 1500, .12, .3); note('triangle', 1500, 2200, .16, .22, 0, .06); },
  swing: () => burst(1900, .9, .14, .35),
  stab: () => { burst(3200, 2, .06, .8); burst(420, .9, .16, 1); note('sine', 210, 55, .18, .9); note('sawtooth', 140, 60, .5, .3, 0, .05, 500); },
  smash: () => { burst(240, .8, .2, 1.2); burst(1400, 1.5, .08, .7); note('sine', 150, 42, .26, 1); },
  gun: () => { burst(1100, .4, .28, 1.6); burst(160, .6, .5, 1.3); note('sine', 190, 38, .22, 1); },
  click: () => burst(2600, 4, .04, .5),
  snap: () => { burst(2600, 3, .08, .7); note('square', 700, 180, .1, .2); },
  hit: () => { burst(260, .8, .3, 1); note('sine', 120, 40, .35, .9); },
  heart: () => { note('sine', 62, 42, .14, .8); note('sine', 56, 38, .16, .6, 0, .2); },
  moan: (near: number, pan: number) => { const f = 75 + Math.random() * 55; note('sawtooth', f, f * .7, .9 + Math.random() * .6, .26 * near, pan, 0, 480); note('sawtooth', f * 1.52, f, .9, .12 * near, pan, .05, 700); },
  alarm: () => { for (let i = 0; i < 4; i++) note('square', 196, 185, .32, .12, 0, i * .42, 900); },
  win: () => [220, 277, 330, 440, 554].forEach((f, i) => note('triangle', f, f, .9, .35, 0, i * .13)),
  lose: () => [196, 165, 131, 98].forEach((f, i) => note('sawtooth', f, f * .96, .9, .25, 0, i * .24, 600)),
};
