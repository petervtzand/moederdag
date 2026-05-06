// Thin wrapper around Tone.js.
// Plays named one-shot sounds and loops a background track.
// Call MD.audio.play('thud') etc. from any stage.
(function() {
  let muted = false;
  let currentLoop = null;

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

  window.MD.audio = {
    // Play a named one-shot sound
    play(name) {
      if (muted) return;
      Tone.start();  // required by browser autoplay policy
      if (sounds[name]) sounds[name]();
    },

    // Toggle mute on/off, returns new muted state
    toggleMute() {
      muted = !muted;
      Tone.getDestination().mute = muted;
      return muted;
    },

    isMuted() { return muted; },
  };
})();
