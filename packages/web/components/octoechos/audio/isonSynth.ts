import { GENUS_MORIA, TET_MORIA, moriaToFrequency, type Genus } from '@sao-jorge/shared';

interface IsonNodes {
  osc1: OscillatorNode;
  osc2: OscillatorNode;
  masterGain: GainNode;
}

export class IsonSynthEngine {
  private ctx: AudioContext | null = null;
  private isonNodes: IsonNodes | null = null;

  private ensureContext(): AudioContext {
    if (!this.ctx) {
      const Ctx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      this.ctx = new Ctx();
    }
    if (this.ctx.state === 'suspended') {
      void this.ctx.resume();
    }
    return this.ctx;
  }

  public getScaleMoria(genus: Genus, use12Tet = false, zoFlatAttraction = false): number[] {
    if (use12Tet) return [...TET_MORIA];
    const scale = [...GENUS_MORIA[genus]];
    if (zoFlatAttraction && genus === 'diatonic') {
      scale[6] = 60;
    }
    return scale;
  }

  public playVocalNote(freqHz: number, durationSec = 0.65, volume = 0.22): void {
    const ctx = this.ensureContext();
    const now = ctx.currentTime;

    const osc1 = ctx.createOscillator();
    const osc2 = ctx.createOscillator();
    const filter = ctx.createBiquadFilter();
    const gain = ctx.createGain();
    const harmonicGain = ctx.createGain();

    osc1.type = 'sawtooth';
    osc2.type = 'triangle';
    osc1.frequency.setValueAtTime(freqHz, now);
    osc2.frequency.setValueAtTime(freqHz * 2, now);

    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(Math.min(1600, freqHz * 3.8), now);
    filter.Q.setValueAtTime(2.2, now);

    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(volume, now + 0.04);
    gain.gain.exponentialRampToValueAtTime(volume * 0.72, now + durationSec * 0.7);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + durationSec);

    harmonicGain.gain.value = 0.22;

    osc1.connect(filter);
    osc2.connect(harmonicGain);
    harmonicGain.connect(filter);
    filter.connect(gain);
    gain.connect(ctx.destination);

    osc1.start(now);
    osc2.start(now);
    osc1.stop(now + durationSec + 0.04);
    osc2.stop(now + durationSec + 0.04);
  }

  public startOrUpdateIson(baseNiHz: number, moriaOffset: number): void {
    const ctx = this.ensureContext();
    const freq = moriaToFrequency(baseNiHz, moriaOffset) * 0.5;

    if (this.isonNodes) {
      this.isonNodes.osc1.frequency.setTargetAtTime(freq, ctx.currentTime, 0.06);
      this.isonNodes.osc2.frequency.setTargetAtTime(freq * 2, ctx.currentTime, 0.06);
      return;
    }

    const now = ctx.currentTime;
    const osc1 = ctx.createOscillator();
    const osc2 = ctx.createOscillator();
    const filter = ctx.createBiquadFilter();
    const masterGain = ctx.createGain();
    const subGain = ctx.createGain();

    osc1.type = 'sawtooth';
    osc2.type = 'sine';
    osc1.frequency.setValueAtTime(freq, now);
    osc2.frequency.setValueAtTime(freq * 2, now);

    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(520, now);
    filter.Q.setValueAtTime(1.5, now);

    subGain.gain.value = 0.35;
    masterGain.gain.setValueAtTime(0.0001, now);
    masterGain.gain.linearRampToValueAtTime(0.14, now + 0.25);

    osc1.connect(filter);
    osc2.connect(subGain);
    subGain.connect(filter);
    filter.connect(masterGain);
    masterGain.connect(ctx.destination);

    osc1.start(now);
    osc2.start(now);
    this.isonNodes = { osc1, osc2, masterGain };
  }

  public stopIson(): void {
    if (!this.isonNodes || !this.ctx) return;
    const now = this.ctx.currentTime;
    const nodes = this.isonNodes;
    this.isonNodes = null;
    nodes.masterGain.gain.cancelScheduledValues(now);
    nodes.masterGain.gain.setTargetAtTime(0.0001, now, 0.06);
    setTimeout(() => {
      try {
        nodes.osc1.stop();
        nodes.osc2.stop();
      } catch {
        // Ignore already stopped oscillators
      }
    }, 250);
  }
}
