export interface PitchEstimate {
  freq: number;
  clarity: number;
  rms: number;
}

/**
 * YIN pitch estimator (CMND + parabolic interpolation) tuned for singing voices (65 Hz - 950 Hz).
 */
export function detectPitchYin(buf: Float32Array, sampleRate: number, rmsGate = 0.008): PitchEstimate {
  const len = buf.length;
  let mean = 0;
  for (let i = 0; i < len; i++) mean += buf[i];
  mean /= len;

  let rms = 0;
  for (let i = 0; i < len; i++) {
    const v = buf[i] - mean;
    rms += v * v;
  }
  rms = Math.sqrt(rms / len);
  if (rms < rmsGate) return { freq: -1, clarity: 0, rms };

  const halfLen = Math.floor(len / 2);
  const minLag = Math.max(2, Math.floor(sampleRate / 950));
  const maxLag = Math.min(halfLen - 2, Math.floor(sampleRate / 65));
  if (maxLag <= minLag) return { freq: -1, clarity: 0, rms };

  const diff = new Float32Array(maxLag + 1);
  for (let tau = minLag; tau <= maxLag; tau++) {
    let sum = 0;
    for (let i = 0; i < halfLen; i++) {
      const delta = buf[i] - buf[i + tau];
      sum += delta * delta;
    }
    diff[tau] = sum;
  }

  const cmnd = new Float32Array(maxLag + 1);
  cmnd[0] = 1;
  let runningSum = 0;
  for (let tau = 1; tau <= maxLag; tau++) {
    runningSum += diff[tau];
    cmnd[tau] = runningSum > 0 ? (diff[tau] * tau) / runningSum : 1;
  }

  const threshold = 0.16;
  let tauEstimate = -1;
  for (let tau = minLag; tau < maxLag; tau++) {
    if (cmnd[tau] < threshold) {
      while (tau + 1 < maxLag && cmnd[tau + 1] < cmnd[tau]) tau++;
      tauEstimate = tau;
      break;
    }
  }

  if (tauEstimate === -1) {
    let minVal = 1;
    for (let tau = minLag; tau < maxLag; tau++) {
      if (cmnd[tau] < minVal) {
        minVal = cmnd[tau];
        tauEstimate = tau;
      }
    }
    if (minVal > 0.28) return { freq: -1, clarity: 1 - minVal, rms };
  }

  let betterTau = tauEstimate;
  if (tauEstimate > minLag && tauEstimate < maxLag) {
    const s0 = cmnd[tauEstimate - 1];
    const s1 = cmnd[tauEstimate];
    const s2 = cmnd[tauEstimate + 1];
    const denom = 2 * (2 * s1 - s2 - s0);
    if (Math.abs(denom) > 1e-9) {
      betterTau = tauEstimate + (s2 - s0) / denom;
    }
  }

  const freq = sampleRate / betterTau;
  const clarity = Math.max(0, Math.min(1, 1 - cmnd[tauEstimate]));
  return { freq, clarity, rms };
}

/**
 * Creates a clean vocal capture chain (raw mic without call-DSP + 70-1100 Hz band-pass + 4096-sample analyser).
 */
export async function createVocalMicAnalyser(ctx: AudioContext): Promise<{
  stream: MediaStream;
  source: MediaStreamAudioSourceNode;
  analyser: AnalyserNode;
}> {
  const stream = await navigator.mediaDevices.getUserMedia({
    audio: {
      echoCancellation: false,
      noiseSuppression: false,
      autoGainControl: false,
    },
  });

  const source = ctx.createMediaStreamSource(stream);

  const hp = ctx.createBiquadFilter();
  hp.type = 'highpass';
  hp.frequency.value = 70;
  hp.Q.value = 0.7;

  const lp = ctx.createBiquadFilter();
  lp.type = 'lowpass';
  lp.frequency.value = 1100;
  lp.Q.value = 0.7;

  const analyser = ctx.createAnalyser();
  analyser.fftSize = 4096;
  analyser.smoothingTimeConstant = 0;

  source.connect(hp);
  hp.connect(lp);
  lp.connect(analyser);

  return { stream, source, analyser };
}
