// Original Söllabikarinn score. Each row is one bar of sixteenth notes.
// The four groups are the four beats; "." rests and "-" holds the previous note.
const pitchClasses = {C:0, D:2, E:4, F:5, G:7, A:9, B:11};
function pitch(name) {
  const [, letter, sharp, octave] = /^([A-G])(#?)(\d)$/.exec(name);
  return 12 * (Number(octave) + 1) + pitchClasses[letter] + Number(Boolean(sharp));
}
const frequency = midi => 440 * 2 ** ((midi - 69) / 12);

function melody(pattern) {
  const cells = pattern.trim().split(/\s+/);
  if (cells.length !== 16) throw new Error('Each score bar needs sixteen steps.');
  return cells.map((cell, i) => {
    if (cell === '.' || cell === '-') return null;
    let length = 1;
    while (cells[i + length] === '-') length++;
    return {note:pitch(cell), length};
  });
}
function bar(bass, chord, pattern) {
  return {bass:pitch(bass), chord:chord.split(' ').map(pitch), lead:melody(pattern)};
}

// The selection tune answers a clipped two-note pickup with a longer, falling line.
const menu = [
  bar('D2','F4 A4 C5', '. . A4 D5   F5 - - .   E5 - C5 .   D5 - - .'),
  bar('G2','B3 D4 G4', 'B4 - . G4   . A4 B4 -   D5 - - -   . . B4 A4'),
  bar('C2','E4 G4 B4', 'G4 - . C5   E5 - - .   D5 . B4 G4   A4 - - .'),
  bar('A2','G4 C#5 E5','. E5 D5 .   C#5 - A4 .   E4 - - -   . . G4 A4'),
  bar('D2','F4 A4 D5', 'F5 - . D5   . A4 C5 D5   A5 - - G5   F5 - . D5'),
  bar('B1','D4 F4 A4', 'E5 - D5 .   A4 - . F4   G4 A4 . D5   F5 - - .'),
  bar('G2','D4 G4 B4', 'G5 - F5 D5   B4 - . A4   G4 . B4 D5   E5 - . G5'),
  bar('A2','E4 G4 C#5','E5 - . C#5   A4 - - .   G4 . E4 .   . . . .')
];

// The match hook starts off the beat and leaves space for the second pulse to answer.
const matchHead = [
  bar('F#2','A3 C#4 E4', '. C#5 F#5 -   . A5 - G#5   F#5 - . C#5   E5 . C#5 .'),
  bar('D2','A3 D4 F#4', 'D5 - - A4   . D5 F#5 -   A5 - F#5 .   . E5 D5 .'),
  bar('A2','C#4 E4 A4', '. E5 A5 -   G#5 . E5 C#5   B4 - . E5   C#5 - - .'),
  bar('E2','B3 E4 G#4', 'B4 . E5 G#5   . F#5 E5 .   B4 - - -   . . B4 C#5'),
  bar('F#2','A3 C#4 F#4','F#5 - . C#5   . A4 C#5 -   E5 F#5 . A5   C#6 - - .'),
  bar('D2','A3 D4 F#4', 'A5 - . F#5   E5 D5 . A4   F#4 - . D5   F#5 A5 . .'),
  bar('B1','B3 D4 F#4', 'B5 - A5 F#5   . D5 B4 .   F#5 - E5 .   D5 - . B4'),
  bar('C#2','G#3 C#4 F4','G#4 . C#5 F5   G#5 - . F5   C#5 - - .   . . G#4 C#5')
];
const matchBridge = [
  bar('D2','F#4 A4 C#5', 'D5 - - -   . A4 . D5   F#5 - . E5   D5 - - .'),
  bar('E2','G#4 B4 D5', 'B4 - - -   . G#4 . B4   E5 - F#5 .   G#5 - - .'),
  bar('F#2','A4 C#5 E5', 'A5 - - -   C#6 . B5 A5   . E5 F#5 -   C#5 - - .'),
  bar('A2','C#4 E4 G#4','E5 - . C#5   B4 - A4 .   E5 . A5 -   . G#5 E5 .')
];
const matchTurn = [
  bar('B1','D4 F#4 A4', '. B4 D5 F#5   A5 - . B5   F#5 - D5 .   B4 - . A4'),
  bar('D2','F#4 A4 D5', 'D5 - F#5 A5   . D6 - C#6   A5 . F#5 .   E5 - D5 .'),
  bar('C#2','F4 G#4 C#5','C#5 - . G#4   . C#5 F5 G#5   B5 - G#5 F5   C#5 . B4 .'),
  bar('F#2','A3 C#4 F#4','A4 . C#5 F#5   A5 - - .   F#5 - - -   . . . .')
];

// A separate cup opening gives tournament matches a brass-band answer to the hook.
const cupHead = [
  bar('F#2','A3 C#4 F#4','F#5 - . A5   C#6 - A5 .   . E5 . F#5   A5 - . C#5'),
  bar('A2','A3 C#4 E4', 'E5 - A5 .   B5 C#6 - .   A5 - E5 .   C#5 - . E5'),
  bar('D2','A3 D4 F#4', 'D5 F#5 A5 .   D6 - - .   C#6 A5 . F#5   E5 - D5 .'),
  bar('C#2','G#3 C#4 F4','F5 . G#5 C#6   B5 - . G#5   C#5 - . .   . G#4 B4 C#5')
];
const extraTime = [
  bar('B1','D4 F#4 B4', 'B4 . F#5 B5   . A5 F#5 .   B4 D5 . F#5   D5 - . F#5'),
  bar('G2','B3 D4 G4', 'G5 - . D5   B4 D5 G5 .   . B5 A5 G5   D5 - . .'),
  bar('E2','G4 B4 E5', '. B4 E5 G5   . B5 G5 E5   G5 - . B4   E5 G5 F#5 .'),
  bar('F#2','A#3 C#4 E4','F#5 . C#5 .   A#4 C#5 F#5 .   A#5 - G#5 F#5   E5 C#5 . .')
];
const scores = {
  menu: {bars:menu, tempo:111, swing:.13, sound:'wide', transpose:0},
  match:{bars:[...matchHead,...matchBridge,...matchTurn],tempo:146,swing:0,sound:'narrow',transpose:0},
  cup:  {bars:[...cupHead,...matchHead.slice(4),...matchBridge,...matchTurn],tempo:151,swing:0,sound:'wide',transpose:2},
  urgent:{bars:extraTime,tempo:164,swing:0,sound:'narrow',transpose:0}
};
const jingles = {
  goal:[[0,73,1],[1,78,1],[2,81,2],[4,80,1],[5,85,3]],
  win: [[0,66,1],[1,73,1],[2,78,2],[4,76,1],[5,81,1],[6,85,1],[7,90,5]],
  loss:[[0,66,2],[2,64,1],[3,61,2],[5,59,2],[7,54,4]],
  draw:[[0,66,2],[2,71,1],[3,69,2],[5,64,2],[7,66,4]]
};

// A band-limited pulse wave and a 32-sample, four-bit bass waveform.
function pulse(ctx, width) {
  const real = new Float32Array(64);
  const imag = new Float32Array(64);
  for (let h=1; h<real.length; h++) real[h] = 2 * Math.sin(Math.PI*h*width) / (Math.PI*h);
  return ctx.createPeriodicWave(real,imag);
}
function bassWave(ctx) {
  const shape = [6,10,13,15,15,14,13,11,10,9,9,8,7,7,6,5,
                 4,3,2,1,0,0,1,2,3,4,5,5,5,5,5,5];
  const real = new Float32Array(16);
  const imag = new Float32Array(16);
  for (let h=1; h<real.length; h++) {
    for (let i=0; i<shape.length; i++) {
      const phase = 2*Math.PI*h*i/shape.length;
      real[h] += (shape[i]-7.5)*Math.cos(phase);
      imag[h] += (shape[i]-7.5)*Math.sin(phase);
    }
  }
  return ctx.createPeriodicWave(real,imag);
}

export class ArcadeAudio {
  constructor() {
    this.ctx = null;
    this.cue = 'match';
    this.muted = false;
    this.playing = false;
    this.timer = null;
    this.voices = new Set();
    this.step = 0;
    this.resuming = false;
  }

  start(cue=this.cue, restart=false) {
    if (cue !== this.cue || restart) {
      this.silence();
      this.step = 0;
    }
    this.cue = cue;
    this.playing = true;
    if (this.muted) return;
    try {
      if (!this.ctx) {
        const Audio = window.AudioContext || window.webkitAudioContext;
        if (!Audio || window.navigator?.userActivation?.hasBeenActive === false) return;
        const ctx = new Audio();
        this.master = ctx.createGain();
        this.master.gain.value = .65;
        this.master.connect(ctx.destination);
        this.music = ctx.createGain();
        this.music.gain.value = .78;
        this.music.connect(this.master);
        this.waves = {narrow:pulse(ctx,.125), wide:pulse(ctx,.25), bass:bassWave(ctx)};
        this.noise = ctx.createBuffer(1,32767,ctx.sampleRate);
        const samples = this.noise.getChannelData(0);
        let reg = 1;
        for (let i=0; i<samples.length; i++) {
          samples[i] = (reg & 1) ? .9 : -.9;
          reg = (reg >>> 1) | (((reg ^ (reg >>> 1)) & 1) << 14);
        }
        this.ctx = ctx;
        ctx.onstatechange = () => {
          if (ctx.state === 'running') this.run();
          else this.silence();
        };
      }
      if (this.ctx.state === 'running') this.run();
      else if (!this.resuming) {
        this.resuming = true;
        Promise.resolve(this.ctx.resume()).then(() => this.run()).catch(() => {}).finally(() => {this.resuming=false;});
      }
    } catch {
      // Sound is optional when a browser does not expose a usable audio device.
    }
  }

  run() {
    if (!this.playing || this.muted || this.timer !== null || this.ctx.state !== 'running') return;
    this.next = this.ctx.currentTime+.035;
    this.tick();
    this.timer = window.setInterval(() => this.tick(),40);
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
    const now = this.ctx.currentTime;
    this.music.gain.cancelScheduledValues(now);
    this.music.gain.value = .78;
    for (const {source,envelope} of this.voices) {
      const gain = envelope.gain;
      if (gain.cancelAndHoldAtTime) gain.cancelAndHoldAtTime(now);
      else gain.cancelScheduledValues(now);
      gain.setTargetAtTime(.00001,now,.002);
      source.stop(now+.012);
    }
  }

  voice(source, at, duration, level, bus, percussive=false) {
    const envelope = this.ctx.createGain();
    const gain = envelope.gain;
    gain.setValueAtTime(.00001,at);
    gain.linearRampToValueAtTime(level,at+.003);
    if (!percussive) gain.exponentialRampToValueAtTime(level*.68, at+duration*.78);
    gain.exponentialRampToValueAtTime(.00001,at+duration);
    source.connect(envelope);
    envelope.connect(bus);
    const voice = {source,envelope};
    this.voices.add(voice);
    source.onended = () => {
      source.disconnect();
      envelope.disconnect();
      this.voices.delete(voice);
    };
    source.start(at);
    source.stop(at+duration+.002);
  }

  tone(at, note, duration, level, wave, bus=this.music) {
    const osc = this.ctx.createOscillator();
    if (this.waves[wave]) osc.setPeriodicWave(this.waves[wave]);
    else osc.type = wave;
    osc.frequency.setValueAtTime(frequency(note),at);
    this.voice(osc,at,duration,level,bus);
  }

  sweep(at, from, to, duration, level, type, bus) {
    const osc = this.ctx.createOscillator();
    osc.type = type;
    osc.frequency.setValueAtTime(from,at);
    osc.frequency.exponentialRampToValueAtTime(to,at+duration);
    this.voice(osc,at,duration,level,bus,true);
  }

  hiss(at, duration, level, speed, bus) {
    const source = this.ctx.createBufferSource();
    source.buffer = this.noise;
    source.loop = true;
    source.playbackRate.value = speed;
    this.voice(source,at,duration,level,bus,true);
  }

  tick() {
    const now = this.ctx.currentTime;
    if (this.next < now) this.next = now+.012;
    const score = scores[this.cue];
    const beat = 15/score.tempo;
    while (this.next < now+.13) {
      const barIndex = Math.floor(this.step/16);
      const row = score.bars[barIndex], step = this.step%16, t = this.next;
      const note = row.lead[step];
      if (note) this.tone(t,note.note+score.transpose,note.length*beat*.91,.16,score.sound);
      this.accompany(row, score, barIndex, step, t, beat);
      this.step = (this.step+1)%(score.bars.length*16);
      this.next += beat*(1+(step%2 ? -score.swing : score.swing));
    }
  }

  accompany(row, score, bar, step, t, beat) {
    const menu = this.cue === 'menu', urgent = this.cue === 'urgent';
    const root = row.bass+score.transpose;
    // Bass figures shift at the backbeat; the lighter menu part has more rests.
    if (step===0 || step===8) this.tone(t,root,beat*(menu?2.6:1.65),.24,'bass');
    if (step===6 || step===14) this.tone(t,root+(step===6?7:12),beat*.84,.19,'bass');
    if (!menu && (step===3 || step===10)) this.tone(t,root+(step===3?12:7),beat*.8,.17,'bass');
    if (urgent && step===12) this.tone(t,root,beat*.84,.19,'bass');

    // A second pulse plays clipped offbeat chords one note at a time. Every
    // fourth bar ends with a three-note answer rather than another offbeat.
    const answer = bar%4===3 && step>=13;
    if (answer || step%4===2 || (!menu && step%4===3 && bar%4!==3)) {
      const degree = answer ? 15-step : (Math.floor(step/4)+(step%4===3?1:0))%3;
      this.tone(t,row.chord[degree]+score.transpose,beat*(menu?.76:.67),answer?.089:.069,'wide');
    }
    if (step===0 || (!menu && step===8) || (urgent && step===11))
      this.sweep(t,147,43,.089,.26,'triangle',this.music);
    if (step===4 || step===12) {
      this.hiss(t,menu?.068:.089,.134,.57,this.music);
      this.sweep(t,170,91,.044,.114,'triangle',this.music);
    } else if (bar%4===3 && step>=13) {
      this.hiss(t,.039,.077+(step-13)*.019,.43+(step-13)*.19,this.music);
    } else if (step%4===2 || (!menu && step%2===0)) {
      this.hiss(t,.029,.067,1.55,this.music);
    }
  }

  effect(type) {
    const result = type==='end' || type==='win' || type==='loss' || type==='draw';
    if ((!this.playing && !result) || this.muted || !this.ctx || this.ctx.state!=='running') return;
    const t = this.ctx.currentTime+.004, bus = this.master;
    switch (type) {
      case 'pass': this.sweep(t,363,172,.065,.22,'triangle',bus); break;
      case 'shot':
        this.sweep(t,360,74,.13,.28,'triangle',bus);
        this.hiss(t,.043,.11,.84,bus); break;
      case 'power':
        this.sweep(t,216,872,.095,.16,'square',bus);
        this.sweep(t+.078,520,90,.18,.28,'triangle',bus); break;
      case 'slide':
        this.hiss(t,.16,.19,.74,bus);
        this.hiss(t+.09,.10,.12,.44,bus); break;
      case 'slideHit':
        this.sweep(t,145,52,.10,.27,'triangle',bus);
        this.hiss(t+.04,.095,.21,.48,bus);
        this.sweep(t+.12,270,610,.11,.13,'square',bus);
        this.sweep(t+.22,610,170,.18,.14,'triangle',bus); break;
      case 'shoulder':
        this.hiss(t,.048,.11,1.7,bus);
        this.sweep(t+.015,145,255,.072,.18,'triangle',bus); break;
      case 'shoulderHit':
        this.sweep(t,98,44,.10,.29,'sine',bus);
        this.sweep(t+.045,175,570,.09,.22,'triangle',bus);
        this.sweep(t+.13,570,230,.11,.17,'triangle',bus);
        this.sweep(t+.24,230,380,.085,.12,'triangle',bus); break;
      case 'goal': {
        const level = this.music.gain;
        level.cancelScheduledValues(t);
        level.setTargetAtTime(.18,t,.018);
        level.setTargetAtTime(.78,t+.82,.075);
        break;
      }
      case 'whistle': case 'end': case 'win': case 'loss': case 'draw':
        for (const start of (result ? [0,.13,.26] : [0,.13]))
          this.sweep(t+start,1690,1960,start===.26?.17:.084,.12,'sine',bus);
        break;
    }
    if (jingles[type]) {
      const beat = type==='loss'?.128:.095, start = result ? t+.50 : t;
      for (const [step,note,length] of jingles[type])
        this.tone(start+step*beat,note,length*beat*.97,.18,'wide',bus);
      this.tone(start,type==='goal'?54:42,beat*3,.22,'bass',bus);
      this.tone(start+beat*(type==='goal'?5:7),type==='draw'?47:54,beat*3.5,.22,'bass',bus);
    }
  }
}
