/* منقول كما هو من مشروع ونيس: src/renderer/widget/audio-v3.js — محرك الأصوات المحلي (Web Audio، بلا ملفات). */
/* Shared, lazy Web Audio engine for adhan recovery and offline ambience. */
(function () {
  'use strict';

  const Ctor = window.AudioContext || window.webkitAudioContext;
  let context = null;
  let master = null;
  let adhan = null;
  let quiet = false;
  let ambience = { enabled: false, masterVolume: 0.35, sounds: {} };
  const voices = new Map();
  const names = ['rain', 'cafe', 'ocean', 'nature', 'whiteNoise'];

  function ensureContext() {
    if (!Ctor) throw new Error('Web Audio is unavailable');
    if (!context) {
      context = new Ctor();
      master = context.createGain();
      master.gain.value = quiet ? 0 : 1;
      master.connect(context.destination);
    }
    if (context.state === 'suspended') context.resume().catch(() => {});
    return context;
  }

  function setQuiet(value) {
    quiet = Boolean(value);
    if (quiet) stopAdhan();
    if (context && master) {
      const now = context.currentTime;
      master.gain.cancelScheduledValues(now);
      master.gain.setTargetAtTime(quiet ? 0 : 1, now, 0.04);
    }
    if (quiet) {
      for (const voice of voices.values()) {
        destroyVoice(voice, false);
      }
      voices.clear();
    } else {
      applyAmbient(ambience);
    }
  }

  let adhanRetryTimer = null;
  function stopAdhan() {
    if (adhanRetryTimer) {
      clearTimeout(adhanRetryTimer);
      adhanRetryTimer = null;
    }
    if (!adhan) return;
    const current = adhan;
    adhan = null;
    current.onended = current.onerror = null;
    try {
      current.pause();
      current.currentTime = 0;
    } catch (_) {
      /* detached */
    }
  }

  function recoveryTone() {
    try {
      const ctx = ensureContext();
      [392, 523.25, 659.25].forEach((frequency, i) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        const start = ctx.currentTime + i * 0.13;
        osc.type = 'sine';
        osc.frequency.value = frequency;
        gain.gain.setValueAtTime(0.0001, start);
        gain.gain.linearRampToValueAtTime(0.055, start + 0.035);
        gain.gain.exponentialRampToValueAtTime(0.0001, start + 0.72);
        osc.connect(gain).connect(master);
        osc.start(start);
        osc.stop(start + 0.76);
      });
    } catch (_) {
      /* audio policy or device failure: stay silent */
    }
  }

  function playAdhan(src, volume) {
    if (quiet || !src) return Promise.resolve(false);
    stopAdhan();
    const gain = Math.max(0, Math.min(1, Number(volume ?? 0.8)));
    let attempt = 0;
    return new Promise((resolve) => {
      const tryPlay = () => {
        if (quiet) return resolve(false);
        const player = new Audio(src);
        adhan = player;
        player.preload = 'auto';
        player.volume = gain;
        let settled = false;
        const fail = () => {
          if (settled || adhan !== player) return;
          settled = true;
          player.onerror = player.onended = null;
          if (attempt++ === 0) {
            adhan = null;
            try {
              player.pause();
              player.src = '';
            } catch (_) {}
            adhanRetryTimer = setTimeout(() => {
              adhanRetryTimer = null;
              tryPlay();
            }, 220);
          } else {
            adhan = null;
            recoveryTone();
            resolve(false);
          }
        };
        player.onerror = () => {
          if (settled && adhan === player) {
            adhan = null;
            recoveryTone();
            return;
          }
          fail();
        };
        player.onended = () => {
          if (adhan === player) adhan = null;
        };
        player
          .play()
          .then(() => {
            settled = true;
            resolve(true);
          })
          .catch(fail);
      };
      tryPlay();
    });
  }

  function makeNoise(ctx, color) {
    // A two-second loop avoids long buffers and has no external asset dependency.
    const length = Math.max(1, Math.floor(ctx.sampleRate * 2));
    const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    let brown = 0;
    let energy = 0;
    for (let i = 0; i < length; i++) {
      const white = Math.random() * 2 - 1;
      brown = (brown + 0.02 * white) / 1.02;
      data[i] = color === 'brown' ? brown * 3.5 : color === 'pink' ? brown * 2 + white * 0.35 : white * 0.55;
      energy += data[i] * data[i];
    }
    const rms = Math.sqrt(energy / length) || 1;
    const scale = 0.22 / rms;
    for (let i = 0; i < length; i++) data[i] *= scale;
    const source = ctx.createBufferSource();
    source.buffer = buffer;
    source.loop = true;
    return source;
  }

  function shortNoise(ctx, duration, filterType, frequency, q, voice, amplitude) {
    const length = Math.ceil(ctx.sampleRate * duration);
    const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
    const samples = buffer.getChannelData(0);
    for (let i = 0; i < length; i++) samples[i] = (Math.random() * 2 - 1) * (1 - i / length);
    const source = ctx.createBufferSource();
    const filter = ctx.createBiquadFilter();
    const env = ctx.createGain();
    source.buffer = buffer;
    filter.type = filterType;
    filter.frequency.value = frequency;
    filter.Q.value = q;
    const now = ctx.currentTime;
    env.gain.setValueAtTime(0.0001, now);
    env.gain.linearRampToValueAtTime(amplitude, now + 0.012);
    env.gain.exponentialRampToValueAtTime(0.0001, now + duration);
    source.connect(filter).connect(env).connect(voice.input);
    source.start(now);
    source.stop(now + duration + 0.015);
    voice.nodes.push(source, filter, env);
    source.onended = () => {
      for (const node of [source, filter, env]) {
        try {
          node.disconnect();
        } catch (_) {}
        const index = voice.nodes.indexOf(node);
        if (index >= 0) voice.nodes.splice(index, 1);
      }
    };
  }

  function accentTone(ctx, voice, frequency, duration, amplitude, type = 'sine') {
    const osc = ctx.createOscillator();
    const env = ctx.createGain();
    const now = ctx.currentTime;
    osc.type = type;
    osc.frequency.setValueAtTime(frequency, now);
    if (type === 'sine' && duration < 0.6)
      osc.frequency.exponentialRampToValueAtTime(frequency * 1.45, now + duration);
    env.gain.setValueAtTime(0.0001, now);
    env.gain.linearRampToValueAtTime(amplitude, now + Math.min(0.025, duration / 5));
    env.gain.exponentialRampToValueAtTime(0.0001, now + duration);
    osc.connect(env).connect(voice.input);
    osc.start(now);
    osc.stop(now + duration + 0.02);
    voice.nodes.push(osc, env);
    osc.onended = () => {
      try {
        osc.disconnect();
        env.disconnect();
      } catch (_) {}
      for (const node of [osc, env]) {
        const index = voice.nodes.indexOf(node);
        if (index >= 0) voice.nodes.splice(index, 1);
      }
    };
  }

  function once(voice, delay, callback) {
    const timer = setTimeout(() => {
      const index = voice.timers.indexOf(timer);
      if (index >= 0) voice.timers.splice(index, 1);
      if (!voice.stopped) callback();
    }, delay);
    voice.timers.push(timer);
  }

  function scheduleAccent(voice, minMs, maxMs, run) {
    let timer;
    timer = setTimeout(
      () => {
        const index = voice.timers.indexOf(timer);
        if (index >= 0) voice.timers.splice(index, 1);
        if (voice.stopped) return;
        run();
        scheduleAccent(voice, minMs, maxMs, run);
      },
      minMs + Math.random() * (maxMs - minMs),
    );
    voice.timers.push(timer);
  }

  function addCafeLayers(ctx, voice) {
    // Three soft spectral bands and slow breath-like level drift suggest distant speech.
    const source = makeNoise(ctx, 'brown');
    source.loop = true;
    const mix = ctx.createGain();
    mix.gain.value = 0.18;
    [430, 920, 1750].forEach((freq, i) => {
      const band = ctx.createBiquadFilter();
      band.type = 'bandpass';
      band.frequency.value = freq;
      band.Q.value = i === 2 ? 1.2 : 0.75;
      const gain = ctx.createGain();
      gain.gain.value = [0.55, 0.34, 0.13][i];
      source.connect(band).connect(gain).connect(mix);
      voice.nodes.push(band, gain);
    });
    const drift = ctx.createOscillator();
    const driftGain = ctx.createGain();
    drift.type = 'sine';
    drift.frequency.value = 0.21;
    driftGain.gain.value = 0.08;
    drift.connect(driftGain).connect(mix.gain);
    mix.connect(voice.input);
    source.start();
    drift.start();
    voice.nodes.push(source, mix, drift, driftGain);
    scheduleAccent(voice, 3500, 8500, () => {
      const base = 1500 + Math.random() * 550;
      accentTone(ctx, voice, base, 0.055, 0.09, 'triangle');
      once(voice, 55, () =>
        accentTone(ctx, voice, base * (1.32 + Math.random() * 0.14), 0.075, 0.055, 'sine'),
      );
    });
  }

  function addNatureLayers(ctx, voice) {
    // Leaves are short filtered air swishes; occasional paired notes provide distant birds.
    scheduleAccent(voice, 900, 2600, () =>
      shortNoise(ctx, 0.3 + Math.random() * 0.45, 'bandpass', 1100 + Math.random() * 1300, 0.35, voice, 0.12),
    );
    scheduleAccent(voice, 2400, 6200, () => {
      const start = 1700 + Math.random() * 1200;
      accentTone(ctx, voice, start, 0.22, 0.11);
      once(voice, 190, () => accentTone(ctx, voice, start * (1.2 + Math.random() * 0.18), 0.27, 0.09));
      if (Math.random() > 0.55) once(voice, 490, () => accentTone(ctx, voice, start * 1.42, 0.18, 0.065));
    });
  }

  function addRainLayers(ctx, voice) {
    // Sparse high-frequency droplets sit over the soft rain bed.
    scheduleAccent(voice, 180, 650, () =>
      shortNoise(ctx, 0.055 + Math.random() * 0.09, 'highpass', 2400 + Math.random() * 3000, 0.8, voice, 0.1),
    );
    scheduleAccent(voice, 600, 1900, () => accentTone(ctx, voice, 900 + Math.random() * 1300, 0.08, 0.035));
  }

  function createVoice(name) {
    const ctx = ensureContext();
    const input = ctx.createGain();
    const filter = ctx.createBiquadFilter();
    const voice = { source: null, input, filter, nodes: [], timers: [], stopped: false, settings: null };
    const color =
      name === 'ocean' || name === 'cafe' ? 'brown' : name === 'rain' || name === 'nature' ? 'pink' : 'white';
    const source = makeNoise(ctx, color);
    const settings = {
      rain: { type: 'lowpass', frequency: 5300, q: 0.45, gain: 0.2 },
      cafe: { type: 'lowpass', frequency: 620, q: 0.55, gain: 0.075 },
      ocean: { type: 'lowpass', frequency: 1150, q: 0.7, gain: 0.18 },
      nature: { type: 'highpass', frequency: 1000, q: 0.35, gain: 0.075 },
      whiteNoise: { type: 'lowpass', frequency: 9000, q: 0.2, gain: 0.12 },
    }[name];
    voice.source = source;
    voice.settings = settings;
    filter.type = settings.type;
    filter.frequency.value = settings.frequency;
    filter.Q.value = settings.q;
    input.gain.value = 0.0001;
    source.connect(filter);
    let bed = filter;
    if (name === 'ocean') {
      const swell = ctx.createGain();
      swell.gain.value = 0.76;
      const lfo = ctx.createOscillator();
      const depth = ctx.createGain();
      lfo.type = 'sine';
      lfo.frequency.value = 0.085;
      depth.gain.value = 0.24;
      lfo.connect(depth).connect(swell.gain);
      lfo.start();
      filter.connect(swell);
      bed = swell;
      voice.nodes.push(swell, lfo, depth);
      // A second, slower undertow layer makes the swell audible without hard pulsing.
      const undertow = makeNoise(ctx, 'brown');
      const low = ctx.createBiquadFilter();
      low.type = 'lowpass';
      low.frequency.value = 260;
      const tide = ctx.createGain();
      tide.gain.value = 0.19;
      undertow.connect(low).connect(tide).connect(input);
      undertow.start();
      voice.nodes.push(undertow, low, tide);
    }
    bed.connect(input).connect(master);
    source.start();
    voice.nodes.push(source, filter, input);
    if (name === 'cafe') addCafeLayers(ctx, voice);
    if (name === 'nature') addNatureLayers(ctx, voice);
    if (name === 'rain') addRainLayers(ctx, voice);
    return voice;
  }

  function destroyVoice(voice, fade = true) {
    if (!voice || voice.stopped) return;
    voice.stopped = true;
    voice.timers.forEach(clearTimeout);
    const ctx = context;
    if (fade && ctx) voice.input.gain.setTargetAtTime(0.0001, ctx.currentTime, 0.07);
    setTimeout(
      () => {
        for (const node of voice.nodes) {
          try {
            if (typeof node.stop === 'function') node.stop();
          } catch (_) {}
          try {
            node.disconnect();
          } catch (_) {}
        }
      },
      fade ? 300 : 0,
    );
  }

  function applyAmbient(next) {
    ambience = next && typeof next === 'object' ? next : { enabled: false, sounds: {} };
    const levels = ambience.sounds && typeof ambience.sounds === 'object' ? ambience.sounds : {};
    const enabled = ambience.enabled !== false;
    for (const name of names) {
      const masterLevel = Math.max(0, Math.min(1, Number(ambience.masterVolume ?? 0.35)));
      const level =
        enabled && !quiet && masterLevel > 0 ? Math.max(0, Math.min(1, Number(levels[name]) || 0)) : 0;
      let voice = voices.get(name);
      if (!level) {
        if (voice) {
          destroyVoice(voice);
          voices.delete(name);
        }
        continue;
      }
      if (!voice) {
        voice = createVoice(name);
        voices.set(name, voice);
      }
      // Conservative per-layer ceiling keeps five simultaneous sounds from clipping.
      voice.input.gain.setTargetAtTime(
        level * masterLevel * voice.settings.gain * 0.65,
        context.currentTime,
        0.12,
      );
    }
  }

  function getState() {
    return { quiet, adhanPlaying: Boolean(adhan && !adhan.paused), ambient: ambience };
  }

  window.AudioV3 = { playAdhan, stopAdhan, setQuiet, setAmbient: applyAmbient, getState };

  const api = window.companionAPI;
  if (api?.onConfigUpdated)
    api.onConfigUpdated((config) => {
      setQuiet(config?.quiet);
      applyAmbient(config?.ambientAudio);
    });
  if (api?.getConfig)
    api
      .getConfig()
      .then((config) => {
        setQuiet(config?.quiet);
        applyAmbient(config?.ambientAudio);
      })
      .catch(() => {});
})();
