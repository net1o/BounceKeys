import { Midi } from '@tonejs/midi';

export type AudioDetectionMode = 'polyphonic' | 'monophonic';
export type ConverterQuantize = 'off' | '1/8' | '1/16';

export interface AudioToMidiOptions {
  title: string;
  mode: AudioDetectionMode;
  sensitivity: number; // 0.2 .. 0.95 (higher = detects softer notes)
  minNoteDurationSec: number; // 0.05 .. 0.2
  quantize: ConverterQuantize;
  splitNote: number; // e.g. 60 (Middle C)
}

export interface AudioToMidiResult {
  midi: Midi;
  bytes: Uint8Array;
  estimatedBpm: number;
  noteCount: number;
  melodyCount: number;
  bassCount: number;
  minMidi: number;
  maxMidi: number;
  durationSec: number;
}

interface DetectedNote {
  midi: number;
  time: number;
  duration: number;
  velocity: number;
}

const MIN_MIDI = 28; // E1
const MAX_MIDI = 96; // C7
const MIDI_COUNT = MAX_MIDI - MIN_MIDI + 1;

function buildBitReverseTable(n: number): Uint32Array {
  const bits = Math.round(Math.log2(n));
  const rev = new Uint32Array(n);
  for (let i = 0; i < n; i++) {
    let x = i;
    let y = 0;
    for (let b = 0; b < bits; b++) {
      y = (y << 1) | (x & 1);
      x >>= 1;
    }
    rev[i] = y;
  }
  return rev;
}

function fftInPlace(
  re: Float32Array,
  im: Float32Array,
  bitRev: Uint32Array,
  cosTable: Float32Array,
  sinTable: Float32Array
) {
  const n = re.length;
  for (let i = 0; i < n; i++) {
    const j = bitRev[i];
    if (i < j) {
      const tr = re[i];
      re[i] = re[j];
      re[j] = tr;
      const ti = im[i];
      im[i] = im[j];
      im[j] = ti;
    }
  }

  for (let size = 2; size <= n; size <<= 1) {
    const half = size >> 1;
    const step = n / size;
    for (let i = 0; i < n; i += size) {
      for (let j = 0; j < half; j++) {
        const k = j * step;
        const wr = cosTable[k];
        const wi = sinTable[k];
        const idx1 = i + j;
        const idx2 = idx1 + half;
        const tr = wr * re[idx2] - wi * im[idx2];
        const ti = wr * im[idx2] + wi * re[idx2];
        re[idx2] = re[idx1] - tr;
        im[idx2] = im[idx1] - ti;
        re[idx1] += tr;
        im[idx1] += ti;
      }
    }
  }
}

function estimateBpmFromOnsets(onsets: number[]): number {
  if (onsets.length < 4) return 120;
  const sorted = [...onsets].sort((a, b) => a - b);
  const bins = new Float32Array(181); // index = bpm (60..180)

  for (let i = 0; i < sorted.length; i++) {
    for (let j = i + 1; j < Math.min(sorted.length, i + 6); j++) {
      const dt = sorted[j] - sorted[i];
      if (dt < 0.16 || dt > 1.5) continue;
      let bpm = 60 / dt;
      while (bpm < 70) bpm *= 2;
      while (bpm > 170) bpm *= 0.5;
      const rounded = Math.round(bpm);
      if (rounded >= 60 && rounded <= 180) {
        bins[rounded] += 1;
        if (rounded - 1 >= 60) bins[rounded - 1] += 0.45;
        if (rounded + 1 <= 180) bins[rounded + 1] += 0.45;
      }
    }
  }

  let bestBpm = 120;
  let bestScore = -1;
  for (let b = 65; b <= 170; b++) {
    if (bins[b] > bestScore) {
      bestScore = bins[b];
      bestBpm = b;
    }
  }
  return bestScore > 1 ? bestBpm : 120;
}

export async function convertAudioBufferToMidi(
  audioBuffer: AudioBuffer,
  options: AudioToMidiOptions,
  onProgress?: (percent: number, stage: string) => void
): Promise<AudioToMidiResult> {
  const sampleRate = audioBuffer.sampleRate;
  const length = audioBuffer.length;
  const channels = audioBuffer.numberOfChannels;

  onProgress?.(4, 'Downmixing audio buffer...');

  const mono = new Float32Array(length);
  for (let c = 0; c < channels; c++) {
    const ch = audioBuffer.getChannelData(c);
    for (let i = 0; i < length; i++) {
      mono[i] += ch[i] / channels;
    }
  }

  // Peak normalize safely
  let peak = 0;
  for (let i = 0; i < length; i++) {
    const a = Math.abs(mono[i]);
    if (a > peak) peak = a;
  }
  if (peak > 1e-5) {
    const gain = 0.92 / peak;
    for (let i = 0; i < length; i++) {
      mono[i] *= gain;
    }
  }

  const fftSize = 4096;
  const hopSize = 1024;
  const halfBins = fftSize / 2;
  const totalFrames = Math.max(1, Math.floor((length - fftSize) / hopSize) + 1);
  const frameTime = hopSize / sampleRate;

  // Precompute Hann window & FFT tables
  const hann = new Float32Array(fftSize);
  for (let i = 0; i < fftSize; i++) {
    hann[i] = 0.5 * (1 - Math.cos((2 * Math.PI * i) / (fftSize - 1)));
  }

  const bitRev = buildBitReverseTable(fftSize);
  const cosTable = new Float32Array(halfBins);
  const sinTable = new Float32Array(halfBins);
  for (let i = 0; i < halfBins; i++) {
    const angle = (-2 * Math.PI * i) / fftSize;
    cosTable[i] = Math.cos(angle);
    sinTable[i] = Math.sin(angle);
  }

  // Precompute harmonic bin indices for MIDI 28..96
  const harmonicWeights = [1.0, 0.56, 0.32, 0.16];
  const noteHarmonicBins: number[][] = Array.from({ length: MIDI_COUNT }, (_, idx) => {
    const midi = MIN_MIDI + idx;
    const f0 = 440 * Math.pow(2, (midi - 69) / 12);
    return harmonicWeights.map((_, hIdx) => {
      const bin = Math.round((f0 * (hIdx + 1) * fftSize) / sampleRate);
      return bin >= 2 && bin < halfBins - 2 ? bin : -1;
    });
  });

  const re = new Float32Array(fftSize);
  const im = new Float32Array(fftSize);
  const mag = new Float32Array(halfBins);
  const prevMag = new Float32Array(halfBins);
  const cleanMag = new Float32Array(halfBins);

  // Store per-frame pitch salience matrix & frame flux/RMS
  const frameSalience = new Float32Array(totalFrames * MIDI_COUNT);
  const frameRms = new Float32Array(totalFrames);
  const frameFlux = new Float32Array(totalFrames);

  let maxSalienceSeen = 1e-4;

  for (let f = 0; f < totalFrames; f++) {
    const start = f * hopSize;
    let sumSq = 0;
    for (let i = 0; i < fftSize; i++) {
      const s = start + i < length ? mono[start + i] : 0;
      sumSq += s * s;
      re[i] = s * hann[i];
      im[i] = 0;
    }
    frameRms[f] = Math.sqrt(sumSq / fftSize);

    fftInPlace(re, im, bitRev, cosTable, sinTable);

    let flux = 0;
    for (let k = 0; k < halfBins; k++) {
      const m = Math.log1p(Math.hypot(re[k], im[k]) * 0.75);
      mag[k] = m;
      const diff = m - prevMag[k];
      if (diff > 0) flux += diff;
      prevMag[k] = m;
    }
    frameFlux[f] = flux;

    // Local spectral floor subtraction to suppress broadband percussion
    const floorRadius = 10;
    for (let k = 2; k < halfBins - 2; k++) {
      const lo = Math.max(1, k - floorRadius);
      const hi = Math.min(halfBins - 1, k + floorRadius);
      let avg = 0;
      for (let j = lo; j <= hi; j++) avg += mag[j];
      avg /= hi - lo + 1;
      cleanMag[k] = Math.max(0, mag[k] - avg * 1.12);
    }

    const rowOffset = f * MIDI_COUNT;
    for (let n = 0; n < MIDI_COUNT; n++) {
      const bins = noteHarmonicBins[n];
      const f0Bin = bins[0];
      if (f0Bin < 0) continue;

      const f0Peak = Math.max(
        cleanMag[f0Bin - 1] * 0.7,
        cleanMag[f0Bin],
        cleanMag[f0Bin + 1] * 0.7
      );
      if (f0Peak <= 0.01) continue;

      let sal = f0Peak * harmonicWeights[0];
      for (let h = 1; h < bins.length; h++) {
        const hb = bins[h];
        if (hb < 0) continue;
        const hPeak = Math.max(
          cleanMag[hb - 1] * 0.65,
          cleanMag[hb],
          cleanMag[hb + 1] * 0.65
        );
        sal += hPeak * harmonicWeights[h];
      }

      // Slight boost for mid piano register to balance natural spectral tilt
      const midi = MIN_MIDI + n;
      if (midi >= 48 && midi <= 78) sal *= 1.08;

      frameSalience[rowOffset + n] = sal;
      if (sal > maxSalienceSeen) maxSalienceSeen = sal;
    }

    if (f % 80 === 0) {
      const pct = 8 + Math.round((f / totalFrames) * 68);
      onProgress?.(pct, 'Analyzing harmonic pitch spectrum...');
      await new Promise((r) => setTimeout(r, 0));
    }
  }

  onProgress?.(80, 'Segmenting note onsets & durations...');

  // Threshold from user sensitivity (0.20..0.95)
  const clampedSens = Math.max(0.2, Math.min(0.95, options.sensitivity));
  const onsetThresh = maxSalienceSeen * (0.46 - clampedSens * 0.34);
  const sustainThresh = onsetThresh * 0.48;
  const rmsGate = 0.012;

  // Rolling flux average for re-attack detection
  let avgFlux = 0;
  for (let f = 0; f < totalFrames; f++) avgFlux += frameFlux[f];
  avgFlux = Math.max(1e-4, avgFlux / totalFrames);

  interface ActiveNote {
    startFrame: number;
    peakSalience: number;
    dropFrames: number;
  }

  const active = new Map<number, ActiveNote>();
  const rawNotes: DetectedNote[] = [];
  let prevMonoMidi = -1;

  const closeNote = (midi: number, endFrame: number, info: ActiveNote) => {
    const startSec = info.startFrame * frameTime;
    const durSec = Math.max(frameTime, (endFrame - info.startFrame) * frameTime);
    if (durSec >= options.minNoteDurationSec) {
      const vel = Math.max(
        0.28,
        Math.min(0.96, 0.35 + (info.peakSalience / maxSalienceSeen) * 0.62)
      );
      rawNotes.push({
        midi,
        time: startSec,
        duration: durSec,
        velocity: vel,
      });
    }
  };

  for (let f = 0; f < totalFrames; f++) {
    const rowOffset = f * MIDI_COUNT;
    const isSilent = frameRms[f] < rmsGate;
    const isFluxSpike = f > 0 && frameFlux[f] > Math.max(avgFlux * 1.65, frameFlux[f - 1] * 1.45);

    const framePicked = new Set<number>();

    if (!isSilent) {
      if (options.mode === 'monophonic') {
        let bestMidi = -1;
        let bestScore = 0;
        for (let n = 0; n < MIDI_COUNT; n++) {
          const midi = MIN_MIDI + n;
          let score = frameSalience[rowOffset + n];
          if (midi === prevMonoMidi) score *= 1.18;
          if (score > bestScore) {
            bestScore = score;
            bestMidi = midi;
          }
        }
        const activeThresh = bestMidi === prevMonoMidi ? sustainThresh : onsetThresh;
        if (bestMidi >= 0 && bestScore >= activeThresh) {
          // Check if fundamental an octave below is also strong (anti-octave jump)
          const subIdx = bestMidi - 12 - MIN_MIDI;
          if (
            subIdx >= 0 &&
            frameSalience[rowOffset + subIdx] >= frameSalience[rowOffset + (bestMidi - MIN_MIDI)] * 0.68
          ) {
            bestMidi -= 12;
          }
          framePicked.add(bestMidi);
          prevMonoMidi = bestMidi;
        } else {
          prevMonoMidi = -1;
        }
      } else {
        // Polyphonic local maxima selection (up to 4 voices)
        const candidates: { midi: number; sal: number }[] = [];
        for (let n = 0; n < MIDI_COUNT; n++) {
          const sal = frameSalience[rowOffset + n];
          const midi = MIN_MIDI + n;
          const prevSal = n > 0 ? frameSalience[rowOffset + n - 1] : 0;
          const nextSal = n < MIDI_COUNT - 1 ? frameSalience[rowOffset + n + 1] : 0;
          const req = active.has(midi) ? sustainThresh : onsetThresh;
          if (sal >= req && sal >= prevSal && sal >= nextSal) {
            candidates.push({ midi, sal });
          }
        }
        candidates.sort((a, b) => b.sal - a.sal);

        for (const cand of candidates) {
          if (framePicked.size >= 4) break;
          // Suppress phantom octave overtone unless strong relative to lower octave
          const lowerOctaveActive = framePicked.has(cand.midi - 12);
          if (lowerOctaveActive) {
            const lowerSal = frameSalience[rowOffset + (cand.midi - 12 - MIN_MIDI)];
            if (cand.sal < lowerSal * 0.85) continue;
          }
          framePicked.add(cand.midi);
        }
      }
    } else {
      prevMonoMidi = -1;
    }

    // Update active note states
    for (const [midi, info] of Array.from(active.entries())) {
      const sal = frameSalience[rowOffset + (midi - MIN_MIDI)];
      if (framePicked.has(midi)) {
        // Re-articulate repeated note on sharp attack spike if held >= 90ms
        if (
          isFluxSpike &&
          (f - info.startFrame) * frameTime >= 0.09 &&
          sal > info.peakSalience * 0.72
        ) {
          closeNote(midi, f, info);
          active.set(midi, { startFrame: f, peakSalience: sal, dropFrames: 0 });
        } else {
          info.dropFrames = 0;
          if (sal > info.peakSalience) info.peakSalience = sal;
        }
      } else {
        info.dropFrames += 1;
        if (info.dropFrames > 1) {
          closeNote(midi, f - 1, info);
          active.delete(midi);
        }
      }
    }

    for (const midi of framePicked) {
      if (!active.has(midi)) {
        const sal = frameSalience[rowOffset + (midi - MIN_MIDI)];
        active.set(midi, { startFrame: f, peakSalience: sal, dropFrames: 0 });
      }
    }
  }

  for (const [midi, info] of active.entries()) {
    closeNote(midi, totalFrames, info);
  }

  onProgress?.(92, 'Building standard MIDI tracks...');

  rawNotes.sort((a, b) => a.time - b.time || a.midi - b.midi);
  const estimatedBpm = estimateBpmFromOnsets(rawNotes.map((n) => n.time));

  // Apply optional quantization
  const secPerBeat = 60 / estimatedBpm;
  const gridStep =
    options.quantize === '1/8'
      ? secPerBeat * 0.5
      : options.quantize === '1/16'
        ? secPerBeat * 0.25
        : 0;

  const finalNotes: DetectedNote[] = rawNotes.map((n) => {
    if (gridStep <= 0) return n;
    return {
      ...n,
      time: Math.max(0, Math.round(n.time / gridStep) * gridStep),
      duration: Math.max(gridStep, Math.round(n.duration / gridStep) * gridStep),
    };
  });

  const midi = new Midi();
  midi.name = options.title || 'Converted Audio';
  midi.header.setTempo(estimatedBpm);

  const melodyNotes = finalNotes.filter((n) => n.midi >= options.splitNote);
  const bassNotes = finalNotes.filter((n) => n.midi < options.splitNote);

  let minMidi = 127;
  let maxMidi = 0;
  for (const n of finalNotes) {
    if (n.midi < minMidi) minMidi = n.midi;
    if (n.midi > maxMidi) maxMidi = n.midi;
  }
  if (minMidi > maxMidi) {
    minMidi = 60;
    maxMidi = 72;
  }

  if (melodyNotes.length > 0 && bassNotes.length > 0) {
    const t1 = midi.addTrack();
    t1.name = 'Melody (Converted)';
    t1.instrument.number = 0;
    for (const n of melodyNotes) t1.addNote(n);

    const t2 = midi.addTrack();
    t2.name = 'Bass (Converted)';
    t2.instrument.number = 0;
    for (const n of bassNotes) t2.addNote(n);
  } else {
    const t1 = midi.addTrack();
    t1.name = 'Piano (Converted)';
    t1.instrument.number = 0;
    for (const n of finalNotes) t1.addNote(n);
  }

  const bytes = midi.toArray();
  onProgress?.(100, 'Conversion complete');

  return {
    midi,
    bytes,
    estimatedBpm,
    noteCount: finalNotes.length,
    melodyCount: melodyNotes.length,
    bassCount: bassNotes.length,
    minMidi,
    maxMidi,
    durationSec: audioBuffer.duration,
  };
}
