// Synthesised sound effects, no audio files: a tiny WebAudio helper that
// plays short oscillator blips. Created lazily on the first user gesture so
// browsers never autoplay, and silent in screenshot mode.
export function makeSounds() {
  let audio = null;
  let muted = false;

  function ensure() {
    if (audio === null) {
      try {
        audio = new (window.AudioContext || window.webkitAudioContext)();
      } catch {
        audio = false;
      }
    }
    return audio || null;
  }

  function blip(freqA, freqB, seconds, kind, loud) {
    if (muted) return;
    const ac = ensure();
    if (!ac) return;
    try {
      const osc = ac.createOscillator();
      const gain = ac.createGain();
      osc.type = kind;
      osc.frequency.setValueAtTime(freqA, ac.currentTime);
      osc.frequency.exponentialRampToValueAtTime(Math.max(30, freqB), ac.currentTime + seconds);
      gain.gain.setValueAtTime(loud, ac.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, ac.currentTime + seconds);
      osc.connect(gain); gain.connect(ac.destination);
      osc.start(); osc.stop(ac.currentTime + seconds);
    } catch {
      // Sound is garnish: a failure here must never break the game.
    }
  }

  return {
    unlock() { ensure(); },
    get muted() { return muted; },
    toggleMute() { muted = !muted; return muted; },
    jump() { blip(280, 620, 0.16, 'sine', 0.16); },
    dash() { blip(900, 240, 0.18, 'sawtooth', 0.08); },
    pickup() { blip(660, 990, 0.12, 'triangle', 0.14); },
    feather() { blip(520, 1040, 0.3, 'triangle', 0.14); blip(780, 1560, 0.3, 'sine', 0.08); },
    smash() { blip(220, 90, 0.14, 'square', 0.14); },
    hurt() { blip(320, 70, 0.3, 'sawtooth', 0.18); },
    gobble() {
      blip(420, 300, 0.09, 'square', 0.1);
      setTimeout(() => blip(380, 260, 0.09, 'square', 0.1), 110);
      setTimeout(() => blip(500, 330, 0.12, 'square', 0.1), 220);
    },
    caught() { blip(400, 60, 0.7, 'sawtooth', 0.16); },
    escaped() {
      [523, 659, 784, 1047].forEach((f, i) => setTimeout(() => blip(f, f, 0.22, 'triangle', 0.14), i * 130));
    },
  };
}
