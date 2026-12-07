(function (global) {
  'use strict';

  var ctx = null;
  var unlocked = false;

  function getCtx() {
    try {
      if (!ctx) {
        var AudioCtx = global.AudioContext || global.webkitAudioContext;
        if (!AudioCtx) return null;
        ctx = new AudioCtx();
      }
      if (ctx.state === 'suspended' && typeof ctx.resume === 'function') {
        ctx.resume().catch(function () {});
      }
      return ctx;
    } catch (e) {
      return null;
    }
  }

  function tone(ac, type, freqStart, freqEnd, startOffset, duration, peakGain) {
    try {
      var now = ac.currentTime + (startOffset || 0);
      var osc = ac.createOscillator();
      var gain = ac.createGain();
      osc.type = type || 'square';
      osc.frequency.setValueAtTime(Math.max(20, freqStart), now);
      if (freqEnd && freqEnd !== freqStart) {
        osc.frequency.exponentialRampToValueAtTime(Math.max(20, freqEnd), now + duration);
      }
      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.linearRampToValueAtTime(peakGain || 0.08, now + 0.008);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);
      osc.connect(gain);
      gain.connect(ac.destination);
      osc.start(now);
      osc.stop(now + duration + 0.01);
    } catch (e) {}
  }

  function noiseBurst(ac, startOffset, duration, peakGain, filterFreq) {
    try {
      var now = ac.currentTime + (startOffset || 0);
      var len = Math.max(1, Math.floor(ac.sampleRate * duration));
      var buf = ac.createBuffer(1, len, ac.sampleRate);
      var data = buf.getChannelData(0);
      for (var i = 0; i < len; i++) {
        data[i] = Math.random() * 2 - 1;
      }
      var src = ac.createBufferSource();
      src.buffer = buf;
      var filter = ac.createBiquadFilter();
      filter.type = 'bandpass';
      filter.frequency.setValueAtTime(filterFreq || 1800, now);
      var gain = ac.createGain();
      gain.gain.setValueAtTime(peakGain || 0.04, now);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);
      src.connect(filter);
      filter.connect(gain);
      gain.connect(ac.destination);
      src.start(now);
      src.stop(now + duration + 0.01);
    } catch (e) {}
  }

  var PixelAudio = {
    muted: false,

    toggleMute: function () {
      this.muted = !this.muted;
      if (!this.muted) {
        this.unlock();
        this.play('click');
      }
      return this.muted;
    },

    unlock: function () {
      try {
        var ac = getCtx();
        if (!ac) return false;
        if (!unlocked) {
          unlocked = true;
          if (ac.state === 'suspended' && typeof ac.resume === 'function') {
            ac.resume().catch(function () {});
          }
        }
        return true;
      } catch (e) {
        return false;
      }
    },

    play: function (name) {
      if (this.muted) return;
      try {
        var ac = getCtx();
        if (!ac) return;

        switch (name) {
          case 'click':
            tone(ac, 'square', 660, 880, 0, 0.045, 0.05);
            break;

          case 'place':
            tone(ac, 'triangle', 190, 340, 0, 0.08, 0.11);
            tone(ac, 'square', 520, 620, 0.03, 0.05, 0.04);
            break;

          case 'remove':
            tone(ac, 'triangle', 420, 150, 0, 0.11, 0.08);
            noiseBurst(ac, 0, 0.07, 0.03, 900);
            break;

          case 'coin':
            tone(ac, 'square', 987.77, 987.77, 0, 0.07, 0.06);
            tone(ac, 'square', 1318.51, 1318.51, 0.07, 0.18, 0.065);
            break;

          case 'chat':
            tone(ac, 'square', 460, 540, 0, 0.045, 0.04);
            tone(ac, 'square', 610, 520, 0.06, 0.045, 0.04);
            tone(ac, 'square', 540, 680, 0.12, 0.055, 0.04);
            break;

          case 'cook':
            noiseBurst(ac, 0, 0.16, 0.045, 2400);
            tone(ac, 'triangle', 523.25, 659.25, 0.11, 0.12, 0.07);
            break;

          case 'bath':
            tone(ac, 'sine', 380, 560, 0, 0.07, 0.07);
            tone(ac, 'sine', 520, 760, 0.07, 0.07, 0.07);
            tone(ac, 'sine', 700, 980, 0.14, 0.09, 0.06);
            break;

          case 'music':
            tone(ac, 'triangle', 523.25, 523.25, 0, 0.14, 0.07);
            tone(ac, 'triangle', 659.25, 659.25, 0.09, 0.14, 0.065);
            tone(ac, 'triangle', 783.99, 783.99, 0.18, 0.16, 0.065);
            tone(ac, 'triangle', 987.77, 987.77, 0.27, 0.22, 0.06);
            break;

          case 'wish':
            tone(ac, 'square', 523.25, 523.25, 0, 0.08, 0.055);
            tone(ac, 'square', 659.25, 659.25, 0.08, 0.08, 0.055);
            tone(ac, 'square', 783.99, 783.99, 0.16, 0.08, 0.055);
            tone(ac, 'square', 1046.5, 1046.5, 0.24, 0.24, 0.065);
            break;

          case 'error':
            tone(ac, 'sawtooth', 190, 125, 0, 0.14, 0.055);
            break;

          case 'sleep':
            tone(ac, 'sine', 659.25, 622.25, 0, 0.16, 0.055);
            tone(ac, 'sine', 523.25, 493.88, 0.16, 0.24, 0.05);
            break;

          case 'piano':
            try {
              tone(ac, 'triangle', 523.25, 523.25, 0, 0.22, 0.07);
              tone(ac, 'sine', 659.25, 659.25, 0.06, 0.22, 0.055);
              tone(ac, 'triangle', 783.99, 783.99, 0.12, 0.24, 0.06);
              tone(ac, 'sine', 1046.5, 1046.5, 0.18, 0.30, 0.055);
            } catch (e) {}
            break;

          case 'meow':
            try {
              tone(ac, 'triangle', 520, 820, 0, 0.08, 0.065);
              tone(ac, 'triangle', 820, 440, 0.075, 0.17, 0.06);
              tone(ac, 'sine', 1040, 680, 0.05, 0.12, 0.025);
            } catch (e) {}
            break;

          case 'travel':
            try {
              noiseBurst(ac, 0, 0.12, 0.03, 1600);
              tone(ac, 'sine', 440, 660, 0, 0.11, 0.055);
              tone(ac, 'triangle', 659.25, 987.77, 0.08, 0.16, 0.06);
            } catch (e) {}
            break;

          case 'chop':
            try {
              tone(ac, 'triangle', 220, 95, 0, 0.08, 0.10);
              noiseBurst(ac, 0, 0.06, 0.05, 1100);
              tone(ac, 'square', 150, 80, 0.04, 0.06, 0.04);
            } catch (e) {}
            break;

          case 'mine':
            try {
              tone(ac, 'square', 1120, 860, 0, 0.05, 0.055);
              tone(ac, 'sine', 1680, 1320, 0.015, 0.09, 0.05);
              noiseBurst(ac, 0, 0.055, 0.04, 2800);
            } catch (e) {}
            break;

          case 'sword':
            try {
              noiseBurst(ac, 0, 0.09, 0.05, 2600);
              tone(ac, 'triangle', 680, 260, 0, 0.08, 0.075);
              tone(ac, 'square', 960, 520, 0.02, 0.06, 0.04);
            } catch (e) {}
            break;

          case 'hit':
            try {
              tone(ac, 'sawtooth', 180, 68, 0, 0.11, 0.085);
              noiseBurst(ac, 0, 0.075, 0.06, 850);
            } catch (e) {}
            break;

          case 'alarm':
            try {
              tone(ac, 'square', 740, 740, 0, 0.11, 0.06);
              tone(ac, 'square', 554.37, 554.37, 0.12, 0.11, 0.06);
              tone(ac, 'square', 740, 740, 0.24, 0.11, 0.06);
              tone(ac, 'square', 554.37, 554.37, 0.36, 0.14, 0.06);
            } catch (e) {}
            break;

          case 'craft':
            try {
              tone(ac, 'square', 880, 1174.66, 0, 0.06, 0.055);
              tone(ac, 'triangle', 1046.5, 1318.51, 0.07, 0.07, 0.065);
              tone(ac, 'square', 1318.51, 1567.98, 0.14, 0.14, 0.06);
              noiseBurst(ac, 0, 0.04, 0.035, 3200);
            } catch (e) {}
            break;

          case 'victory':
            try {
              tone(ac, 'square', 523.25, 523.25, 0, 0.09, 0.055);
              tone(ac, 'square', 659.25, 659.25, 0.09, 0.09, 0.055);
              tone(ac, 'square', 783.99, 783.99, 0.18, 0.09, 0.06);
              tone(ac, 'square', 1046.5, 1046.5, 0.27, 0.28, 0.07);
              tone(ac, 'triangle', 523.25, 523.25, 0.27, 0.28, 0.06);
            } catch (e) {}
            break;

          case 'gun':
            try {
              noiseBurst(ac, 0, 0.085, 0.09, 2200);
              tone(ac, 'sawtooth', 320, 75, 0, 0.08, 0.09);
              tone(ac, 'square', 540, 110, 0, 0.045, 0.055);
            } catch (e) {}
            break;

          case 'laser':
            try {
              tone(ac, 'sawtooth', 1480, 240, 0, 0.13, 0.065);
              tone(ac, 'sine', 1960, 420, 0.01, 0.12, 0.05);
              noiseBurst(ac, 0, 0.05, 0.03, 3600);
            } catch (e) {}
            break;

          case 'drink':
            try {
              tone(ac, 'sine', 340, 520, 0, 0.06, 0.07);
              tone(ac, 'sine', 460, 680, 0.065, 0.06, 0.065);
              tone(ac, 'sine', 580, 820, 0.13, 0.08, 0.055);
            } catch (e) {}
            break;

          case 'death':
            try {
              tone(ac, 'triangle', 392, 349.23, 0, 0.18, 0.075);
              tone(ac, 'triangle', 311.13, 261.63, 0.18, 0.22, 0.07);
              tone(ac, 'sawtooth', 196, 130.81, 0.38, 0.35, 0.055);
            } catch (e) {}
            break;

          case 'forage':
            try {
              noiseBurst(ac, 0, 0.07, 0.04, 1500);
              tone(ac, 'triangle', 520, 780, 0.02, 0.07, 0.055);
              tone(ac, 'sine', 880, 1046.5, 0.08, 0.09, 0.05);
            } catch (e) {}
            break;

          case 'siren':
            try {
              tone(ac, 'square', 680, 920, 0, 0.14, 0.055);
              tone(ac, 'square', 920, 660, 0.14, 0.14, 0.055);
              tone(ac, 'square', 680, 920, 0.28, 0.14, 0.055);
              tone(ac, 'square', 920, 660, 0.42, 0.16, 0.055);
            } catch (e) {}
            break;

          default:
            tone(ac, 'square', 580, 720, 0, 0.05, 0.045);
            break;
        }
      } catch (e) {}
    }
  };

  if (typeof global !== 'undefined') {
    global.PixelAudio = PixelAudio;
  }
  if (typeof module !== 'undefined' && module.exports) {
    module.exports = PixelAudio;
  }
})(typeof window !== 'undefined' ? window : globalThis);
