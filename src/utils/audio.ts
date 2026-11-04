/**
 * Web Audio API Sound Synthesizer for Apple-style Chimes
 * Zero external asset dependency, works 100% offline in PWA
 */

class SoundEffects {
  private ctx: AudioContext | null = null;
  public enabled: boolean = true;

  constructor() {
    // Check saved audio preference
    try {
      const saved = localStorage.getItem('smkn6_audio_enabled');
      if (saved !== null) {
        this.enabled = saved === 'true';
      }
    } catch {
      this.enabled = true;
    }
  }

  private getAudioContext(): AudioContext | null {
    if (typeof window === 'undefined') return null;
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (AudioCtx) {
        this.ctx = new AudioCtx();
      }
    }
    if (this.ctx && this.ctx.state === 'suspended') {
      this.ctx.resume();
    }
    return this.ctx;
  }

  public toggleAudio(): boolean {
    this.enabled = !this.enabled;
    try {
      localStorage.setItem('smkn6_audio_enabled', String(this.enabled));
    } catch {}
    if (this.enabled) {
      this.playNotificationChime();
    }
    return this.enabled;
  }

  /**
   * Sound 1: Apple Liquid Success Chime
   * Ascending 3-tone harmonic glass chime (C5 -> E5 -> G5 -> C6) with natural acoustic decay
   */
  public playSuccessChime() {
    if (!this.enabled) return;
    const ctx = this.getAudioContext();
    if (!ctx) return;

    const now = ctx.currentTime;
    const notes = [
      { freq: 523.25, time: 0.0, dur: 0.4 },  // C5
      { freq: 659.25, time: 0.08, dur: 0.4 }, // E5
      { freq: 783.99, time: 0.16, dur: 0.5 }, // G5
      { freq: 1046.50, time: 0.24, dur: 0.8 } // C6 (Sparkle finish)
    ];

    notes.forEach(({ freq, time, dur }) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();

      // Sine wave with soft harmonic overtone
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, now + time);

      // Glassy envelope: instant attack, bell-like exponential decay
      gain.gain.setValueAtTime(0.001, now + time);
      gain.gain.exponentialRampToValueAtTime(0.22, now + time + 0.015);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + time + dur);

      osc.connect(gain);
      gain.connect(ctx.destination);

      osc.start(now + time);
      osc.stop(now + time + dur);
    });
  }

  /**
   * Sound 2: Apple Liquid Notification Chime
   * Crisp dual-tone marimba chime (A5 -> D6) when new notification or report arrives
   */
  public playNotificationChime() {
    if (!this.enabled) return;
    const ctx = this.getAudioContext();
    if (!ctx) return;

    const now = ctx.currentTime;
    const tones = [
      { freq: 880.00, time: 0.0, dur: 0.35, gainVal: 0.2 }, // A5
      { freq: 1174.66, time: 0.1, dur: 0.5, gainVal: 0.25 }  // D6
    ];

    tones.forEach(({ freq, time, dur, gainVal }) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();

      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, now + time);

      gain.gain.setValueAtTime(0.001, now + time);
      gain.gain.exponentialRampToValueAtTime(gainVal, now + time + 0.012);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + time + dur);

      osc.connect(gain);
      gain.connect(ctx.destination);

      osc.start(now + time);
      osc.stop(now + time + dur);
    });
  }

  /**
   * Sound 3: Camera Shutter Click
   * Fast crisp mechanical shutter click for live photo capture
   */
  public playCameraShutter() {
    if (!this.enabled) return;
    const ctx = this.getAudioContext();
    if (!ctx) return;

    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();

    osc.type = 'triangle';
    osc.frequency.setValueAtTime(650, now);
    osc.frequency.exponentialRampToValueAtTime(140, now + 0.07);

    gain.gain.setValueAtTime(0.28, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.08);

    osc.connect(gain);
    gain.connect(ctx.destination);

    osc.start(now);
    osc.stop(now + 0.08);
  }
}

export const soundEffects = new SoundEffects();
