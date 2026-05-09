// Thin wrapper around Tone.js.
// Plays named one-shot sounds and a looping background track.
(function() {
  let muted = false;
  let bgLoop = null;
  let bgStarted = false;

  // One-shot synth sound definitions
  const sounds = {
    thud: () => {
      const synth = new Tone.MembraneSynth().toDestination();
      synth.triggerAttackRelease('C1', '8n');
    },
    ding: () => {
      const synth = new Tone.Synth({ oscillator: { type: 'triangle' } }).toDestination();
      synth.triggerAttackRelease('E5', '8n');
    },
    plop: () => {
      const synth = new Tone.Synth({ oscillator: { type: 'sine' } }).toDestination();
      synth.triggerAttackRelease('G3', '16n');
    },
    click: () => {
      const synth = new Tone.Synth({ oscillator: { type: 'square' }, envelope: { decay: 0.05, sustain: 0 } }).toDestination();
      synth.triggerAttackRelease('A4', '32n');
    },
    fanfare: () => {
      const synth = new Tone.PolySynth(Tone.Synth).toDestination();
      const now = Tone.now();
      synth.triggerAttackRelease(['C4', 'E4', 'G4'], '8n', now);
      synth.triggerAttackRelease(['C4', 'E4', 'G4', 'C5'], '4n', now + 0.3);
    },
    wrong: () => {
      const synth = new Tone.Synth({ oscillator: { type: 'sawtooth' } }).toDestination();
      synth.triggerAttackRelease('Bb2', '16n');
    },
  };

  function _startBgMusic() {
    if (bgStarted) return;
    bgStarted = true;

    // Warm, upbeat chiptune loop — major key, bouncy feel
    const melody = new Tone.Synth({
      oscillator: { type: 'square' },
      envelope: { attack: 0.01, decay: 0.1, sustain: 0.3, release: 0.1 },
      volume: -18,
    }).toDestination();

    const bass = new Tone.Synth({
      oscillator: { type: 'triangle' },
      envelope: { attack: 0.01, decay: 0.2, sustain: 0.1, release: 0.1 },
      volume: -22,
    }).toDestination();

    // Cheerful melody in C major
    const melodyNotes = [
      'E5','G5','A5','G5', 'E5','D5','C5','D5',
      'E5','E5','D5','D5', 'C5','G4','C5','E5',
      'G5','A5','G5','E5', 'D5','F5','E5','D5',
      'C5','E5','G5','C6', 'B4','G4','E4','C4',
    ];
    const bassNotes = [
      'C3','C3','G3','G3', 'A3','A3','F3','F3',
      'C3','C3','G3','G3', 'F3','F3','C3','C3',
      'G3','G3','C4','C4', 'F3','F3','G3','G3',
      'C3','E3','G3','C4', 'G3','G3','C3','C3',
    ];

    let step = 0;
    Tone.Transport.bpm.value = 128;

    bgLoop = new Tone.Sequence((time) => {
      if (muted) return;
      melody.triggerAttackRelease(melodyNotes[step % melodyNotes.length], '8n', time);
      if (step % 2 === 0) {
        bass.triggerAttackRelease(bassNotes[Math.floor(step / 2) % bassNotes.length], '4n', time);
      }
      step++;
    }, [...Array(melodyNotes.length).keys()], '8n');

    bgLoop.loop = true;
    bgLoop.start(0);
    Tone.Transport.start();

    // Watchdog — Web Audio context can be suspended by the browser after long inactivity.
    // Check every 5s and resume if it's stopped.
    setInterval(() => {
      if (muted) return;
      if (Tone.context.state === 'suspended') {
        Tone.context.resume();
      }
      if (Tone.Transport.state !== 'started') {
        Tone.Transport.start();
      }
    }, 5000);
  }

  window.MD.audio = {
    play(name) {
      if (muted) return;
      Tone.start().then(() => {
        _startBgMusic();
        if (sounds[name]) sounds[name]();
      });
    },

    // Call this on first user gesture to kick off background music
    startBgMusic() {
      if (muted) return;
      Tone.start().then(() => _startBgMusic());
    },

    toggleMute() {
      muted = !muted;
      Tone.getDestination().mute = muted;
      return muted;
    },

    isMuted() { return muted; },
  };
})();
