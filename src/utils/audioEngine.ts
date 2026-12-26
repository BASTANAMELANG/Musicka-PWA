import type { Track } from '../types/music';

/**
 * Hybrid Audio Engine for MusickaPH PWA:
 * - Uses HTML5 <audio> via /api/stream?id=... for live YouTube Music tracks.
 * - Falls back to the soft Web Audio API ambient pad synth for built-in mock tracks ("trk-xx").
 */
class HybridAudioEngine {
  private audio: HTMLAudioElement | null = null;
  private currentStreamId: string | null = null;
  private isLiveMode = false;

  // Ambient synth fallback state
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private filter: BiquadFilterNode | null = null;
  private chordTimer: number | null = null;
  private activeOscs: OscillatorNode[] = [];
  private chordIndex = 0;

  private currentTrack: Track | null = null;
  private volume = 0.65;
  private muted = false;
  private enabled = true;
  private playing = false;

  private ensureAudio(): HTMLAudioElement | null {
    if (typeof window === 'undefined') return null;
    if (!this.audio) {
      this.audio = new Audio();
      this.audio.preload = 'auto';
      this.audio.crossOrigin = 'anonymous';
    }
    this.audio.volume = this.muted || !this.enabled ? 0 : this.volume;
    return this.audio;
  }

  private ensureContext(): AudioContext | null {
    if (typeof window === 'undefined') return null;
    if (!this.ctx) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext?: typeof AudioContext })
          .webkitAudioContext;
      if (!AudioCtx) return null;
      this.ctx = new AudioCtx();
      this.filter = this.ctx.createBiquadFilter();
      this.filter.type = 'lowpass';
      this.filter.frequency.value = 620;
      this.filter.Q.value = 0.8;

      this.masterGain = this.ctx.createGain();
      this.masterGain.gain.value = 0;

      this.filter.connect(this.masterGain);
      this.masterGain.connect(this.ctx.destination);
    }
    return this.ctx;
  }

  private applyGain(immediate = false) {
    if (this.audio) {
      this.audio.volume = this.muted || !this.enabled ? 0 : this.volume;
    }
    if (!this.ctx || !this.masterGain) return;
    const target =
      !this.isLiveMode && this.playing && this.enabled && !this.muted
        ? this.volume * 0.14
        : 0;
    const now = this.ctx.currentTime;
    this.masterGain.gain.cancelScheduledValues(now);
    if (immediate) {
      this.masterGain.gain.setValueAtTime(target, now);
    } else {
      this.masterGain.gain.setTargetAtTime(target, now, 0.18);
    }
  }

  private stopActiveOscs() {
    const oscs = this.activeOscs;
    this.activeOscs = [];
    for (const osc of oscs) {
      try {
        osc.stop();
        osc.disconnect();
      } catch {
        // already stopped
      }
    }
  }

  private stopTimer() {
    if (this.chordTimer !== null) {
      window.clearTimeout(this.chordTimer);
      this.chordTimer = null;
    }
  }

  private triggerChord() {
    if (this.isLiveMode || !this.playing || !this.enabled || !this.currentTrack)
      return;
    const ctx = this.ensureContext();
    if (!ctx || !this.filter) return;

    const chords = this.currentTrack.keyChordFreqs;
    if (!chords || chords.length === 0) return;

    const freqs = chords[this.chordIndex % chords.length];
    this.chordIndex += 1;

    const barSeconds = (60 / Math.max(60, this.currentTrack.bpm || 90)) * 4;
    const now = ctx.currentTime;

    this.filter.frequency.cancelScheduledValues(now);
    this.filter.frequency.setValueAtTime(420, now);
    this.filter.frequency.linearRampToValueAtTime(780, now + barSeconds * 0.45);
    this.filter.frequency.exponentialRampToValueAtTime(440, now + barSeconds);

    freqs.forEach((freq, i) => {
      const osc = ctx.createOscillator();
      const noteGain = ctx.createGain();
      osc.type = i === 0 ? 'sine' : 'triangle';
      osc.frequency.setValueAtTime(freq, now);
      osc.detune.setValueAtTime((i % 2 === 0 ? 1 : -1) * 3.5, now);

      const peak = i === 0 ? 0.36 : 0.18;
      noteGain.gain.setValueAtTime(0.0001, now);
      noteGain.gain.linearRampToValueAtTime(peak, now + 0.55);
      noteGain.gain.setValueAtTime(peak * 0.85, now + barSeconds * 0.65);
      noteGain.gain.exponentialRampToValueAtTime(0.0001, now + barSeconds + 0.45);

      osc.connect(noteGain);
      noteGain.connect(this.filter!);

      osc.start(now);
      osc.stop(now + barSeconds + 0.5);
      this.activeOscs.push(osc);
      osc.onended = () => {
        this.activeOscs = this.activeOscs.filter((o) => o !== osc);
      };
    });

    this.chordTimer = window.setTimeout(
      () => this.triggerChord(),
      barSeconds * 1000
    );
  }

  private async playLiveStream(track: Track, startTime = 0) {
    const audio = this.ensureAudio();
    if (!audio) return;

    this.stopTimer();
    this.stopActiveOscs();
    this.applyGain(true);

    if (this.currentStreamId === track.id && audio.src) {
      if (Math.abs(audio.currentTime - startTime) > 1.5) {
        audio.currentTime = startTime;
      }
      audio.play().catch(() => {});
      return;
    }

    this.currentStreamId = track.id;
    audio.pause();

    try {
      const res = await fetch(`/api/stream?id=${encodeURIComponent(track.id)}`);
      if (!res.ok) throw new Error(`Stream API ${res.status}`);
      const data = await res.json();
      if (!data?.audioUrl) throw new Error('No audioUrl returned');

      // Guard against rapid track switching
      if (this.currentTrack?.id !== track.id || !this.playing) return;

      audio.src = data.audioUrl;
      audio.currentTime = startTime;
      await audio.play();
    } catch {
      // Fail silently in browser without breaking UI timer
    }
  }

  public start(track: Track, currentTime = 0) {
    const isLive = !track.id.startsWith('trk-');
    const changed = this.currentTrack?.id !== track.id;

    this.currentTrack = track;
    this.isLiveMode = isLive;
    this.playing = true;

    if (isLive) {
      this.playLiveStream(track, currentTime);
      return;
    }

    // Pause HTML5 audio when switching back to ambient mock track
    if (this.audio) {
      this.audio.pause();
    }

    const ctx = this.ensureContext();
    if (!ctx) return;
    if (ctx.state === 'suspended') {
      ctx.resume().catch(() => {});
    }

    if (changed) {
      this.stopTimer();
      this.stopActiveOscs();
      const barSeconds = (60 / Math.max(60, track.bpm || 90)) * 4;
      this.chordIndex = Math.floor(currentTime / barSeconds);
    }

    this.applyGain();
    if (!this.chordTimer && this.enabled) {
      this.triggerChord();
    }
  }

  public pause() {
    this.playing = false;
    if (this.audio) {
      this.audio.pause();
    }
    this.stopTimer();
    this.applyGain();
  }

  public seek(time: number) {
    if (!this.currentTrack) return;
    if (this.isLiveMode && this.audio) {
      try {
        this.audio.currentTime = Math.max(0, time);
      } catch {
        // ignore if metadata not loaded yet
      }
      return;
    }
    const barSeconds = (60 / Math.max(60, this.currentTrack.bpm || 90)) * 4;
    this.chordIndex = Math.floor(time / barSeconds);
    if (this.playing && this.enabled) {
      this.stopTimer();
      this.stopActiveOscs();
      this.triggerChord();
    }
  }

  public setVolume(vol: number) {
    this.volume = Math.max(0, Math.min(1, vol));
    this.applyGain();
  }

  public setMuted(muted: boolean) {
    this.muted = muted;
    this.applyGain();
  }

  public setEnabled(enabled: boolean) {
    this.enabled = enabled;
    if (!enabled) {
      if (this.audio) this.audio.muted = true;
      this.stopTimer();
      this.stopActiveOscs();
      this.applyGain();
    } else if (this.playing && this.currentTrack) {
      if (this.audio) this.audio.muted = false;
      this.applyGain();
      if (this.isLiveMode) {
        this.playLiveStream(this.currentTrack, this.audio?.currentTime || 0);
      } else {
        const ctx = this.ensureContext();
        if (ctx?.state === 'suspended') {
          ctx.resume().catch(() => {});
        }
        this.triggerChord();
      }
    }
  }
}

export const audioEngine = new HybridAudioEngine();