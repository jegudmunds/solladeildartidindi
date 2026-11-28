// An original eight-bar call-and-response, scored in eighth notes at 140 BPM.
// Each lead note specifies its beat within the bar, MIDI pitch and length.
const bars = [
  {bass: 50, lead: [[0,74,1.4],[2,69,.65],[3,74,.75],[4,78,1.4],[6,76,.7],[7,74,.65]]},
  {bass: 55, lead: [[0,71,1.7],[2,74,.7],[4,79,1.1],[6,78,.7]]},
  {bass: 47, lead: [[0,78,1.4],[2,74,.65],[3,78,.75],[4,81,1.4],[6,79,.7],[7,78,.65]]},
  {bass: 45, lead: [[0,76,1.4],[2,73,.7],[4,69,2.1],[7,73,.7]]},
  {bass: 50, lead: [[0,74,.8],[1,78,.8],[3,81,.7],[4,83,1.5],[6,81,.8]]},
  {bass: 55, lead: [[0,79,1.3],[2,78,.7],[3,74,.7],[5,71,1.2],[7,74,.7]]},
  {bass: 45, lead: [[0,76,.7],[1,73,.7],[3,69,.8],[4,73,.8],[5,76,.8],[6,81,1.5]]},
  {bass: 50, lead: [[0,78,1.4],[2,76,.8],[4,74,2.6]]}
];
const eighth = 30 / 140;
const frequency = midi => 440 * Math.pow(2, (midi - 69) / 12);

export class ArcadeAudio {
  constructor() {
    this.ctx = null;
    this.muted = false;
    this.playing = false;
    this.timer = null;
    this.voices = new Set();
    this.step = 0;
  }

  start() {
    this.playing = true;
    if (this.muted) return;
    try {
      if (!this.ctx) {
        const Audio = window.AudioContext || window.webkitAudioContext;
        if (!Audio) return;
        const ctx = new Audio();
        this.master = ctx.createGain();
        this.master.gain.value = .44;
        this.master.connect(ctx.destination);
        this.noise = ctx.createBuffer(1, Math.ceil(ctx.sampleRate * .22), ctx.sampleRate);
        const samples = this.noise.getChannelData(0);
        for (let i = 0; i < samples.length; i++) samples[i] = 2 * Math.random() - 1;
        this.ctx = ctx;
      }
      const run = () => {
        if (!this.playing || this.muted || this.timer !== null || this.ctx.state !== 'running') return;
        this.nextBeat = this.ctx.currentTime + .035;
        this.tick();
        this.timer = window.setInterval(() => this.tick(), 65);
      };
      if (this.ctx.state === 'running') run();
      else Promise.resolve(this.ctx.resume()).then(run).catch(() => {});
    } catch {
      // Browsers that disallow audio can still run the match.
    }
  }

  setMuted(muted) {
    this.muted = Boolean(muted);
    if (this.muted) this.silence();
    else if (this.playing) this.start();
  }

  pause() {
    this.playing = false;
    this.silence();
  }

  silence() {
    if (this.timer !== null) window.clearInterval(this.timer);
    this.timer = null;
    if (!this.ctx) return;
    const t = this.ctx.currentTime;
    for (const {source, envelope} of this.voices) {
      const gain = envelope.gain;
      if (gain.cancelAndHoldAtTime) gain.cancelAndHoldAtTime(t);
      else gain.cancelScheduledValues(t);
      gain.setTargetAtTime(.0001, t, .003);
      source.stop(t + .016);
    }
  }

  playVoice(source, t, duration, volume) {
    const envelope = this.ctx.createGain();
    envelope.gain.value = .0001;
    envelope.gain.setValueAtTime(.0001, t);
    envelope.gain.exponentialRampToValueAtTime(volume, t + .006);
    envelope.gain.exponentialRampToValueAtTime(.0001, t + duration);
    source.connect(envelope);
    envelope.connect(this.master);
    const voice = {source, envelope};
    this.voices.add(voice);
    source.onended = () => {
      source.disconnect();
      envelope.disconnect();
      this.voices.delete(voice);
    };
    source.start(t);
    source.stop(t + duration + .008);
  }

  tone(t, hz, duration, volume, wave = 'square', endHz = hz) {
    const source = this.ctx.createOscillator();
    source.type = wave;
    source.frequency.setValueAtTime(hz, t);
    if (hz !== endHz) source.frequency.exponentialRampToValueAtTime(endHz, t + duration);
    this.playVoice(source, t, duration, volume);
  }

  hiss(t, duration, volume) {
    const source = this.ctx.createBufferSource();
    source.buffer = this.noise;
    this.playVoice(source, t, duration, volume);
  }

  tick() {
    const now = this.ctx.currentTime;
    // Discard elapsed time if a browser throttled the tab.
    if (this.nextBeat < now) this.nextBeat = now + .015;
    while (this.nextBeat < now + .15) {
      const step = this.step;
      const beat = step % 8;
      const bar = bars[Math.floor(step / 8)];
      const t = this.nextBeat;
      const note = bar.lead.find(([onset]) => onset === beat);
      if (note) this.tone(t, frequency(note[1]), eighth * note[2], .065);
      if (beat % 2 === 0) {
        const bass = bar.bass + [0,7,0,12][beat / 2];
        this.tone(t, frequency(bass), eighth * 1.45, .17, 'triangle');
      }
      if (beat === 0 || beat === 4) this.tone(t, 124, .12, .19, 'sine', 43);
      if (beat === 2 || beat === 6) this.hiss(t, .085, .10);
      if (beat % 2 === 1) this.hiss(t, .024, .045);
      this.step = (step + 1) % (bars.length * 8);
      this.nextBeat += eighth;
    }
  }

  effect(type) {
    if ((!this.playing && type !== 'end') || this.muted || !this.ctx || this.ctx.state !== 'running') return;
    const t = this.ctx.currentTime + .005;
    switch (type) {
      case 'pass':
        this.tone(t, 390, .065, .19, 'triangle', 165);
        break;
      case 'shot':
        this.tone(t, 280, .14, .29, 'triangle', 72);
        this.hiss(t, .06, .12);
        break;
      case 'power':
        this.tone(t, 196, .11, .14, 'sawtooth', 784);
        this.tone(t + .09, 420, .18, .24, 'triangle', 72);
        break;
      case 'tackle':
        this.hiss(t, .17, .19);
        this.tone(t, 150, .095, .17, 'square', 58);
        break;
      case 'goal':
        [74,78,81,86].forEach((note, i) =>
          this.tone(t + i * .095, frequency(note), i === 3 ? .48 : .15, .16));
        break;
      case 'whistle':
      case 'end': {
        const pulses = type === 'end' ? [0,.17,.35] : [0,.17];
        pulses.forEach((offset, i) =>
          this.tone(t + offset, 1530, i === pulses.length - 1 ? .24 : .10, .14, 'sine', 1850));
        break;
      }
    }
  }
}
