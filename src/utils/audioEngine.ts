import type { Track } from '../types/music';

declare global {
  interface Window {
    YT?: any;
    onYouTubeIframeAPIReady?: () => void;
  }
}

class HybridAudioEngine {
  private ytPlayer: any = null;
  private ytReady = false;
  private ytContainerId = 'musickaph-yt-player';
  private pendingVideoId: string | null = null;
  private pendingStartTime = 0;
  private currentVideoId: string | null = null;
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

  private ensureYouTubeAPI() {
    if (typeof window === 'undefined') return;

    if (!document.getElementById(this.ytContainerId)) {
      const div = document.createElement('div');
      div.id = this.ytContainerId;
      div.style.position = 'fixed';
      div.style.width = '1px';
      div.style.height = '1px';
      div.style.opacity = '0';
      div.style.pointerEvents = 'none';
      div.style.bottom = '0';
      div.style.right = '0';
      document.body.appendChild(div);
    }

    if (this.ytPlayer) return;

    const initPlayer = () => {
      if (this.ytPlayer || !window.YT?.Player) return;
      this.ytPlayer = new window.YT.Player(this.ytContainerId, {
        height: '1',
        width: '1',
        playerVars: {
          autoplay: 1,
          controls: 0,
          disablekb: 1,
          fs: 0,
          modestbranding: 1,
          playsinline: 1,
          origin: window.location.origin,
        },
        events: {
          onReady: () => {
            this.ytReady = true;
            this.applyGain();
            if (this.pendingVideoId && this.playing && this.isLiveMode) {
              this.loadAndPlayYT(this.pendingVideoId, this.pendingStartTime);
            }
          },
        },
      });
    };

    if (window.YT?.Player) {
      initPlayer();
      return;
    }

    const prevReady = window.onYouTubeIframeAPIReady;
    window.onYouTubeIframeAPIReady = () => {
      if (prevReady) prevReady();
      initPlayer();
    };

    if (!document.getElementById('yt-iframe-api-script')) {
      const tag = document.createElement('script');
      tag.id = 'yt-iframe-api-script';
      tag.src = 'https://www.youtube.com/iframe_api';
      document.head.appendChild(tag);
    }
  }

  private loadAndPlayYT(videoId: string, startTime = 0) {
    if (!this.ytPlayer || !this.ytReady) {
      this.pendingVideoId = videoId;
      this.pendingStartTime = startTime;
      return;
    }

    this.applyGain();

    if (this.currentVideoId === videoId) {
      const cur = Number(this.ytPlayer.getCurrentTime?.() || 0);
      if (Math.abs(cur - startTime) > 1.5) {
        this.ytPlayer.seekTo(startTime, true);
      }
      this.ytPlayer.playVideo();
      return;
    }

    this.currentVideoId = videoId;
    this.ytPlayer.loadVideoById({
      videoId,
      startSeconds: Math.max(0, startTime),
    });
    this.ytPlayer.playVideo();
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
    if (this.ytPlayer && this.ytReady) {
      if (this.muted || !this.enabled) {
        this.ytPlayer.mute?.();
      } else {
        this.ytPlayer.unMute?.();
        this.ytPlayer.setVolume?.(Math.round(this.volume * 100));
      }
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

  public start(track: Track, currentTime = 0) {
    const isLive = !track.id.startsWith('trk-');
    const changed = this.currentTrack?.id !== track.id;

    this.currentTrack = track;
    this.isLiveMode = isLive;
    this.playing = true;

    if (isLive) {
      this.stopTimer();
      this.stopActiveOscs();
      this.applyGain(true);
      this.ensureYouTubeAPI();
      this.loadAndPlayYT(track.id, currentTime);
      return;
    }

    if (this.ytPlayer && this.ytReady) {
      this.ytPlayer.pauseVideo?.();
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
    if (this.ytPlayer && this.ytReady) {
      this.ytPlayer.pauseVideo?.();
    }
    this.stopTimer();
    this.applyGain();
  }

  public seek(time: number) {
    if (!this.currentTrack) return;
    if (this.isLiveMode) {
      if (this.ytPlayer && this.ytReady) {
        this.ytPlayer.seekTo?.(Math.max(0, time), true);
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
      this.stopTimer();
      this.stopActiveOscs();
      this.applyGain();
    } else if (this.playing && this.currentTrack) {
      this.applyGain();
      if (this.isLiveMode) {
        this.loadAndPlayYT(
          this.currentTrack.id,
          Number(this.ytPlayer?.getCurrentTime?.() || 0)
        );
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
