/**
 * Lightweight Web Audio API piezo buzzer synthesizer for Lab LACOR Modder3D.
 * Safe no-op in headless/SSR/muted environments; automatically silences on stop().
 */
class AudioEngine {
  private ctx: AudioContext | null = null;
  private osc: OscillatorNode | null = null;
  private gain: GainNode | null = null;
  private active = false;
  private muted = false;

  private ensureContext(): AudioContext | null {
    if (typeof window === 'undefined') return null;
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return null;
    if (!this.ctx) {
      try {
        this.ctx = new AudioCtx();
      } catch {
        return null;
      }
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  setMuted(muted: boolean): void {
    this.muted = muted;
    if (muted) {
      this.setBuzzerActive(false);
    }
  }

  isMuted(): boolean {
    return this.muted;
  }

  setBuzzerActive(active: boolean, freqHz = 2400): void {
    const shouldPlay = active && !this.muted;
    if (shouldPlay === this.active) {
      if (shouldPlay && this.osc) {
        this.osc.frequency.setTargetAtTime(freqHz, this.ctx?.currentTime ?? 0, 0.01);
      }
      return;
    }

    this.active = shouldPlay;
    if (shouldPlay) {
      const ctx = this.ensureContext();
      if (!ctx) {
        this.active = false;
        return;
      }
      try {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'square';
        osc.frequency.value = freqHz;
        gain.gain.value = 0.035; // gentle lab volume
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start();
        this.osc = osc;
        this.gain = gain;
      } catch {
        this.active = false;
      }
    } else {
      try {
        this.osc?.stop();
        this.osc?.disconnect();
        this.gain?.disconnect();
      } catch {
        // ignore already stopped
      }
      this.osc = null;
      this.gain = null;
    }
  }
}

export const audioEngine = new AudioEngine();
