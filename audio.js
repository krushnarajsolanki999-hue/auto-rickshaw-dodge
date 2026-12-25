(function () {
  "use strict";

  const FLOOR = 0.0001;
  const MOTOR_MIN = .29;
  const MOTOR_MAX = .745;
  const PENTATONIC = [0, 2, 4, 7, 9];

  class AudioEngine {
    constructor() {
      this.context = null;
      this.active = false;
      this.muted = false;
      this.crashed = false;
      this.voices = new Set();
      this.nextMotorUpdate = 0;
    }

    unlock() {
      if (this.context) return;
      const Context = window.AudioContext || window.webkitAudioContext;
      if (!Context) return;
      const context = new Context();
      this.context = context;
      this.compressor = context.createDynamicsCompressor();
      this.compressor.threshold.value = -17;
      this.compressor.knee.value = 16;
      this.compressor.ratio.value = 5;
      this.compressor.attack.value = .003;
      this.compressor.release.value = .13;
      this.master = context.createGain();
      this.master.gain.value = this.muted ? 0 : .78;
      this.compressor.connect(this.master).connect(context.destination);

      this.noise = context.createBuffer(1, Math.round(context.sampleRate * 2), context.sampleRate);
      const samples = this.noise.getChannelData(0);
      for (let i = 0; i < samples.length; i++) samples[i] = Math.random() * 2 - 1;

      this.saw = context.createOscillator();
      this.saw.type = "sawtooth";
      this.saw.frequency.value = 55;
      this.sub = context.createOscillator();
      this.sub.type = "square";
      this.sub.frequency.value = 27.5;
      const sawLevel = context.createGain();
      const subLevel = context.createGain();
      sawLevel.gain.value = .43;
      subLevel.gain.value = .215;
      const saturation = context.createWaveShaper();
      const curve = new Float32Array(1025);
      const k = 25;
      for (let i = 0; i < curve.length; i++) {
        const x = 2 * i / (curve.length - 1) - 1;
        curve[i] = (1 + k) * x / (1 + k * Math.abs(x));
      }
      saturation.curve = curve;
      saturation.oversample = "2x";
      this.motorFilter = context.createBiquadFilter();
      this.motorFilter.type = "lowpass";
      this.motorFilter.frequency.value = 280;
      this.motorFilter.Q.value = .55;
      const flutterGain = context.createGain();
      flutterGain.gain.value = .82;
      this.flutter = context.createOscillator();
      this.flutter.frequency.value = 11;
      const flutterDepth = context.createGain();
      flutterDepth.gain.value = .18;
      this.motorGain = context.createGain();
      this.motorGain.gain.value = FLOOR;

      this.saw.connect(sawLevel).connect(saturation);
      this.sub.connect(subLevel).connect(saturation);
      saturation.connect(this.motorFilter).connect(flutterGain).connect(this.motorGain).connect(this.compressor);
      this.flutter.connect(flutterDepth).connect(flutterGain.gain);
      this.saw.start();
      this.sub.start();
      this.flutter.start();
    }

    setActive(active) {
      const changed = active !== this.active;
      this.active = active;
      try {
        if (active && !this.muted) this.unlock();
        if (!this.context) return;
        // Send both edges in order even when the engine is still applying the previous transition.
        if (active && (changed || this.context.state !== "running")) {
          this.context.resume().catch(() => {});
        } else if (!active && (changed || this.context.state === "running")) {
          this.context.suspend().catch(() => {});
        }
      } catch {
        // A browser can disable audio independently of the game's controls.
      }
    }

    setMuted(muted) {
      this.muted = muted;
      if (!muted && this.active) this.setActive(true);
      if (!this.master) return;
      const now = this.context.currentTime;
      const level = this.master.gain;
      const current = muted ? Math.max(FLOOR, level.value) : FLOOR;
      level.cancelScheduledValues(now);
      level.setValueAtTime(current, now);
      level.exponentialRampToValueAtTime(muted ? FLOOR : .78, now + .012);
      if (muted) level.setValueAtTime(0, now + .013);
    }

    reset() {
      this.crashed = false;
      this.nextMotorUpdate = 0;
      for (const stop of this.voices) stop();
      if (this.motorGain) {
        this.motorGain.gain.setTargetAtTime(FLOOR, this.context.currentTime, .01);
      }
    }

    update(speed, boost) {
      if (!this.active || this.crashed || this.context?.state !== "running") return;
      const now = this.context.currentTime;
      if (now < this.nextMotorUpdate) return;
      this.nextMotorUpdate = now + .025;
      const throttle = Math.max(0, Math.min(1, (speed - MOTOR_MIN) / (MOTOR_MAX - MOTOR_MIN)));
      const frequency = 55 + throttle * 140;
      this.saw.frequency.setTargetAtTime(frequency, now, .035);
      this.sub.frequency.setTargetAtTime(frequency * .5, now, .035);
      this.motorFilter.frequency.setTargetAtTime(280 + throttle * 820, now, .045);
      this.flutter.frequency.setTargetAtTime(11 + throttle * 15, now, .045);
      this.motorGain.gain.setTargetAtTime(.04 + throttle * .04 + (boost ? .02 : 0), now, .045);
    }

    envelope(now, duration, volume, attack) {
      const envelope = this.context.createGain();
      envelope.gain.setValueAtTime(FLOOR, now);
      envelope.gain.exponentialRampToValueAtTime(volume, now + attack);
      envelope.gain.exponentialRampToValueAtTime(FLOOR, now + duration);
      return envelope;
    }

    track(source, nodes, companions = []) {
      const disconnect = () => {
        source.onended = null;
        [source, ...companions, ...nodes].forEach(node => node.disconnect());
        this.voices.delete(stop);
      };
      const stop = () => {
        source.stop();
        for (const oscillator of companions) oscillator.stop();
        disconnect();
      };
      source.onended = disconnect;
      this.voices.add(stop);
    }

    tone(type, from, to, duration, volume, { delay = 0, cutoff, fm = false } = {}) {
      const now = this.context.currentTime + delay;
      const note = this.context.createOscillator();
      note.type = type;
      note.frequency.setValueAtTime(from, now);
      note.frequency.exponentialRampToValueAtTime(to, now + duration);
      const envelope = this.envelope(now, duration, volume, .012);
      const nodes = [envelope];
      const companions = [];
      if (cutoff) {
        const filter = this.context.createBiquadFilter();
        filter.frequency.value = cutoff;
        note.connect(filter).connect(envelope);
        nodes.push(filter);
      } else {
        note.connect(envelope);
      }
      if (fm) {
        const modulator = this.context.createOscillator();
        const depth = this.context.createGain();
        modulator.frequency.value = from * 1.41;
        depth.gain.setValueAtTime(from * 1.9, now);
        depth.gain.exponentialRampToValueAtTime(FLOOR, now + duration * .75);
        modulator.connect(depth).connect(note.frequency);
        modulator.start(now);
        modulator.stop(now + duration);
        nodes.push(depth);
        companions.push(modulator);
      }
      envelope.connect(this.compressor);
      this.track(note, nodes, companions);
      note.start(now);
      note.stop(now + duration + .006);
    }

    noiseVoice({ type, from, to, duration, volume, delay = 0, attack = .006, rate = [1, 1], side = 0 }) {
      const now = this.context.currentTime + delay;
      const source = this.context.createBufferSource();
      source.buffer = this.noise;
      source.playbackRate.setValueAtTime(rate[0], now);
      source.playbackRate.exponentialRampToValueAtTime(rate[1], now + duration);
      const filter = this.context.createBiquadFilter();
      filter.type = type;
      filter.Q.value = type === "bandpass" ? 1.1 : .7;
      filter.frequency.setValueAtTime(from, now);
      filter.frequency.exponentialRampToValueAtTime(to, now + duration);
      const envelope = this.envelope(now, duration, volume, attack);
      const nodes = [filter, envelope];
      source.connect(filter).connect(envelope);
      if (side && this.context.createStereoPanner) {
        const panner = this.context.createStereoPanner();
        panner.pan.setValueAtTime(side * .28, now);
        panner.pan.linearRampToValueAtTime(side * .92, now + duration * .44);
        panner.pan.linearRampToValueAtTime(side * .48, now + duration);
        envelope.connect(panner).connect(this.compressor);
        nodes.push(panner);
      } else {
        envelope.connect(this.compressor);
      }
      this.track(source, nodes);
      source.start(now, Math.random() * .9);
      source.stop(now + duration + .006);
    }

    play(event, side = 0, streak = 1) {
      if (event === "crash") {
        this.crashed = true;
        if (this.motorGain) {
          this.motorGain.gain.setTargetAtTime(FLOOR, this.context.currentTime, .022);
        }
      }
      if (this.muted || !this.active || this.context?.state !== "running") return;
      switch (event) {
        case "coin": {
          const step = Math.min(PENTATONIC.length * 2 - 1, Math.max(0, Math.floor(streak) - 1));
          const octave = Math.floor(step / PENTATONIC.length);
          const pitch = 660 * 2 ** (PENTATONIC[step % PENTATONIC.length] / 12 + octave);
          this.tone("sine", pitch, pitch, .23, .21, { fm: true });
          break;
        }
        case "horn":
          this.tone("triangle", 390, 376, .19, .17);
          this.tone("square", 472, 455, .16, .06, { cutoff: 1700 });
          break;
        case "chai":
          this.tone("sawtooth", 115, 430, .32, .14, { cutoff: 1900 });
          this.tone("sine", 220, 860, .27, .1, { delay: .035 });
          break;
        case "near":
          this.noiseVoice({ type: "bandpass", from: 1800, to: 340, duration: .36, volume: .42,
            attack: .09, rate: [1.6, .58], side: Math.sign(side) || 1 });
          break;
        case "shield":
          this.noiseVoice({ type: "highpass", from: 3900, to: 2250, duration: .095, volume: .52 });
          this.noiseVoice({ type: "bandpass", from: 1200, to: 560, duration: .2, volume: .33, delay: .012 });
          this.noiseVoice({ type: "bandpass", from: 5800, to: 2100, duration: .31, volume: .3,
            delay: .035, rate: [1.18, .78], side: Math.sign(side) });
          break;
        case "crash":
          this.noiseVoice({ type: "lowpass", from: 1400, to: 160, duration: .37, volume: .74 });
          this.noiseVoice({ type: "bandpass", from: 2800, to: 1200, duration: .54, volume: .46,
            delay: .025, attack: .042, rate: [1.35, .59], side: Math.sign(side) });
          this.tone("triangle", 114, 34, .22, .29);
          break;
      }
    }
  }

  window.AudioEngine = AudioEngine;
})();
