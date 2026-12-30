/** Small synthesized sound layer. No external audio files or platform-specific APIs. */
let context: AudioContext | null = null;
let muted = false;
function getContext(): AudioContext | null {
  if (muted || typeof window === 'undefined' || !('AudioContext' in window)) return null;
  if (!context) context = new AudioContext();
  if (context.state === 'suspended') void context.resume();
  return context;
}
function envelope(ctx: AudioContext, gain: GainNode, peak: number, duration: number) {
  const now = ctx.currentTime;
  gain.gain.cancelScheduledValues(now);
  gain.gain.setValueAtTime(.0001, now);
  gain.gain.exponentialRampToValueAtTime(Math.max(.0002, peak), now + .008);
  gain.gain.exponentialRampToValueAtTime(.0001, now + duration);
}
export function setMuted(value: boolean) { muted = value; if (!muted) getContext(); }
export function isMuted() { return muted; }
export function playPunch(kind: 'jab'|'cross'|'hook'|'uppercut') {
  const ctx = getContext(); if (!ctx) return;
  const osc = ctx.createOscillator(), gain = ctx.createGain(), filter = ctx.createBiquadFilter();
  const now = ctx.currentTime;
  osc.type = 'triangle';
  const start = kind === 'jab' ? 190 : kind === 'cross' ? 145 : kind === 'hook' ? 115 : 95;
  osc.frequency.setValueAtTime(start, now); osc.frequency.exponentialRampToValueAtTime(55, now + .105);
  filter.type = 'lowpass'; filter.frequency.value = 850;
  envelope(ctx, gain, kind === 'jab' ? .035 : .05, .115);
  osc.connect(filter).connect(gain).connect(ctx.destination); osc.start(now); osc.stop(now + .13);
}
export function playImpact(kind: 'jab'|'cross'|'hook'|'uppercut', blocked = false) {
  const ctx = getContext(); if (!ctx) return;
  const now = ctx.currentTime;
  const osc = ctx.createOscillator(), gain = ctx.createGain();
  osc.type = blocked ? 'square' : 'sine';
  const low = blocked ? 185 : kind === 'jab' ? 105 : kind === 'cross' ? 72 : kind === 'hook' ? 82 : 64;
  osc.frequency.setValueAtTime(low, now); osc.frequency.exponentialRampToValueAtTime(blocked ? 85 : 36, now + (blocked ? .055 : .13));
  envelope(ctx, gain, blocked ? .045 : .105, blocked ? .075 : .17);
  osc.connect(gain).connect(ctx.destination); osc.start(now); osc.stop(now + .19);
  if (!blocked) {
    const noise = ctx.createBufferSource(), buffer = ctx.createBuffer(1, Math.floor(ctx.sampleRate * .075), ctx.sampleRate);
    const data = buffer.getChannelData(0); for (let i=0;i<data.length;i++) data[i]=(Math.random()*2-1)*(1-i/data.length);
    const noiseGain=ctx.createGain(), band=ctx.createBiquadFilter();band.type='bandpass';band.frequency.value=480;band.Q.value=.7;
    noise.buffer=buffer;envelope(ctx,noiseGain,.045,.075);noise.connect(band).connect(noiseGain).connect(ctx.destination);noise.start(now);
  }
}
