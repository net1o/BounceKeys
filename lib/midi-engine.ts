import { Midi } from '@tonejs/midi';

export const CANVAS_WIDTH = 1080;
export const CANVAS_HEIGHT = 1920;
export const PLAYHEAD_X = Math.round(CANVAS_WIDTH * 0.34); // 367px

export type ExportProfileId =
  | 'reels-shorts'
  | 'ig-portrait'
  | 'square-feed'
  | 'youtube-hd'
  | 'web-720p';

export interface ExportProfile {
  id: ExportProfileId;
  label: string;
  platform: string;
  ratioLabel: string;
  width: number;
  height: number;
  fps: number;
  bitrateBps: number;
  aspectClass: string;
}

export const EXPORT_PROFILES: ExportProfile[] = [
  {
    id: 'reels-shorts',
    label: 'TikTok / Reels / Shorts',
    platform: 'Vertical 9:16',
    ratioLabel: '9:16',
    width: 1080,
    height: 1920,
    fps: 60,
    bitrateBps: 12_000_000,
    aspectClass: 'h-[58vh] lg:h-[calc(100vh-225px)] max-h-[760px] aspect-[9/16]',
  },
  {
    id: 'ig-portrait',
    label: 'Instagram Feed Portrait',
    platform: 'Portrait 4:5',
    ratioLabel: '4:5',
    width: 1080,
    height: 1350,
    fps: 60,
    bitrateBps: 10_000_000,
    aspectClass: 'h-[58vh] lg:h-[calc(100vh-225px)] max-h-[720px] aspect-[4/5]',
  },
  {
    id: 'square-feed',
    label: 'Square Post (IG / X)',
    platform: 'Square 1:1',
    ratioLabel: '1:1',
    width: 1080,
    height: 1080,
    fps: 60,
    bitrateBps: 10_000_000,
    aspectClass: 'h-[54vh] lg:h-[calc(100vh-235px)] max-h-[680px] aspect-square',
  },
  {
    id: 'youtube-hd',
    label: 'YouTube HD Landscape',
    platform: 'Cinema 16:9',
    ratioLabel: '16:9',
    width: 1920,
    height: 1080,
    fps: 60,
    bitrateBps: 15_000_000,
    aspectClass: 'w-full max-w-[880px] max-h-[calc(100vh-235px)] aspect-video',
  },
  {
    id: 'web-720p',
    label: 'X / Fast Web (720p)',
    platform: 'Fast 16:9',
    ratioLabel: '16:9',
    width: 1280,
    height: 720,
    fps: 30,
    bitrateBps: 6_000_000,
    aspectClass: 'w-full max-w-[840px] max-h-[calc(100vh-235px)] aspect-video',
  },
];

const NOTE_NAMES = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B'];

// Curated 5-hue pitch-class palette (Cyan, Yellow, Green, Purple, Pink)
const PITCH_CLASS_COLORS: { fill: string; glow: string; text: string }[] = [
  { fill: '#22D3EE', glow: 'rgba(34, 211, 238, 0.55)', text: '#042F2E' }, // 0: C  - Cyan
  { fill: '#38BDF8', glow: 'rgba(56, 189, 248, 0.55)', text: '#082F49' }, // 1: C# - Sky Cyan
  { fill: '#FACC15', glow: 'rgba(250, 204, 21, 0.55)', text: '#422006' }, // 2: D  - Yellow
  { fill: '#FDE047', glow: 'rgba(253, 224, 71, 0.55)', text: '#422006' }, // 3: D# - Warm Yellow
  { fill: '#34D399', glow: 'rgba(52, 211, 153, 0.55)', text: '#022C22' }, // 4: E  - Green
  { fill: '#4ADE80', glow: 'rgba(74, 222, 128, 0.55)', text: '#052E16' }, // 5: F  - Mint Green
  { fill: '#A78BFA', glow: 'rgba(167, 139, 250, 0.55)', text: '#1E1B4B' }, // 6: F# - Purple
  { fill: '#C084FC', glow: 'rgba(192, 132, 252, 0.55)', text: '#2E1065' }, // 7: G  - Violet Purple
  { fill: '#F472B6', glow: 'rgba(244, 114, 182, 0.55)', text: '#500724' }, // 8: G# - Pink
  { fill: '#FB7185', glow: 'rgba(251, 113, 133, 0.55)', text: '#4C0519' }, // 9: A  - Rose Pink
  { fill: '#2DD4BF', glow: 'rgba(45, 212, 191, 0.55)', text: '#042F2E' }, // 10: A# - Teal Cyan
  { fill: '#E879F9', glow: 'rgba(232, 121, 249, 0.55)', text: '#4A044E' }, // 11: B - Orchid Pink
];

export interface ParsedNote {
  id: string;
  midi: number;
  name: string; // e.g. "C#4"
  pitchClassName: string; // e.g. "C#"
  time: number;
  duration: number;
  velocity: number;
  hand: 1 | 2;
  color: { fill: string; glow: string; text: string };
}

export interface TrackSummary {
  index: number;
  name: string;
  noteCount: number;
  minMidi: number;
  maxMidi: number;
  notes: {
    midi: number;
    time: number;
    duration: number;
    velocity: number;
  }[];
}

export interface LandingEvent {
  time: number;
  midi: number;
  yCenter: number;
  barTopY: number;
  duration: number;
}

export interface ParsedSong {
  title: string;
  duration: number;
  bpm: number;
  tracks: TrackSummary[];
  beatTimes: number[];
}

export interface PreparedScene {
  notes: ParsedNote[];
  ball1Events: LandingEvent[];
  ball2Events: LandingEvent[];
  beatTimes: number[];
  effectiveDuration: number;
  minMidi: number;
  maxMidi: number;
  barHeight: number;
  yTopPad: number;
  yBottomPad: number;
  midiToY: (midi: number) => number;
}

export function midiNumberToPitchClass(midi: number): string {
  return NOTE_NAMES[((midi % 12) + 12) % 12];
}

export function midiNumberToFullName(midi: number): string {
  const octave = Math.floor(midi / 12) - 1;
  return `${midiNumberToPitchClass(midi)}${octave}`;
}

export function getPitchColor(midi: number) {
  return PITCH_CLASS_COLORS[((midi % 12) + 12) % 12];
}

export type DemoPresetId = 'midnight-rain' | 'neon-arpeggio' | 'golden-waltz';

export const DEMO_PRESETS: { id: DemoPresetId; label: string; subtitle: string }[] = [
  { id: 'midnight-rain', label: 'Midnight Rain Etude', subtitle: '108 BPM · Emotional A Minor' },
  { id: 'neon-arpeggio', label: 'Neon Pulse Arpeggio', subtitle: '128 BPM · Driving Synthwave' },
  { id: 'golden-waltz', label: 'Golden Hour Waltz', subtitle: '132 BPM · 3/4 Classical' },
];

/**
 * Creates one of 3 built-in 2-hand demo piano pieces
 * so the studio works immediately with rich variety.
 */
export function createDemoMidi(preset: DemoPresetId = 'midnight-rain'): Midi {
  if (preset === 'neon-arpeggio') {
    const midi = new Midi();
    midi.name = 'Neon Pulse Arpeggio';
    midi.header.setTempo(128);

    const lead = midi.addTrack();
    lead.name = 'Lead Melody';
    const bass = midi.addTrack();
    bass.name = 'Driving Bass Arpeggio';

    const beat = 60 / 128;
    const t = (b: number) => b * beat + 0.45;

    const leadNotes: [number, number, number, number][] = [
      [0, 76, 0.7, 0.9], [1, 79, 0.7, 0.88], [2, 83, 0.7, 0.92], [3, 81, 0.7, 0.86],
      [4, 79, 1.4, 0.92], [6, 76, 0.7, 0.84], [7, 74, 0.7, 0.82],
      [8, 72, 0.7, 0.88], [9, 76, 0.7, 0.9], [10, 79, 0.7, 0.92], [11, 84, 0.7, 0.96],
      [12, 83, 1.4, 0.92], [14, 79, 0.7, 0.86], [15, 76, 0.7, 0.84],
      [16, 74, 0.7, 0.88], [17, 77, 0.7, 0.9], [18, 81, 0.7, 0.94], [19, 86, 0.7, 0.96],
      [20, 84, 0.7, 0.92], [21, 83, 0.7, 0.9], [22, 81, 0.7, 0.88], [23, 79, 0.7, 0.86],
      [24, 76, 1.6, 0.92], [26, 79, 0.8, 0.86], [27, 83, 0.8, 0.9],
      [28, 88, 2.5, 0.96],
    ];
    leadNotes.forEach(([b, n, d, v]) =>
      lead.addNote({ midi: n, time: t(b), duration: d * beat, velocity: v })
    );

    const bassBars: [number, number[]][] = [
      [0, [40, 47, 52, 55, 40, 47, 52, 55]], // Em
      [4, [40, 47, 52, 55, 40, 47, 52, 55]],
      [8, [36, 43, 48, 52, 36, 43, 48, 52]], // C
      [12, [36, 43, 48, 52, 36, 43, 48, 52]],
      [16, [38, 45, 50, 53, 38, 45, 50, 53]], // Dm
      [20, [43, 50, 55, 59, 43, 50, 55, 59]], // G
      [24, [40, 47, 52, 55, 40, 47, 52, 55]], // Em
      [28, [40, 47, 52, 59]], // Em cadence
    ];
    bassBars.forEach(([sb, pat]) =>
      pat.forEach((n, idx) =>
        bass.addNote({
          midi: n,
          time: t(sb + idx * 0.5),
          duration: (sb === 28 && idx === 3 ? 2.0 : 0.4) * beat,
          velocity: idx % 4 === 0 ? 0.82 : 0.64,
        })
      )
    );
    return midi;
  }

  if (preset === 'golden-waltz') {
    const midi = new Midi();
    midi.name = 'Golden Hour Waltz';
    midi.header.setTempo(132);

    const rh = midi.addTrack();
    rh.name = 'Soprano Waltz';
    const lh = midi.addTrack();
    lh.name = 'Waltz Accompaniment';

    const beat = 60 / 132;
    const t = (b: number) => b * beat + 0.45;

    const mel: [number, number, number, number][] = [
      [0, 72, 1.8, 0.86], [2, 76, 0.9, 0.82],
      [3, 79, 1.8, 0.9], [5, 76, 0.9, 0.82],
      [6, 77, 1.8, 0.88], [8, 74, 0.9, 0.8],
      [9, 72, 2.4, 0.84],
      [12, 76, 1.8, 0.88], [14, 79, 0.9, 0.86],
      [15, 84, 1.8, 0.94], [17, 83, 0.9, 0.88],
      [18, 81, 0.9, 0.9], [19, 79, 0.9, 0.86], [20, 77, 0.9, 0.84],
      [21, 74, 2.5, 0.88],
      [24, 72, 0.9, 0.84], [25, 74, 0.9, 0.86], [26, 76, 0.9, 0.88],
      [27, 79, 1.8, 0.92], [29, 81, 0.9, 0.88],
      [30, 83, 1.8, 0.92], [32, 79, 0.9, 0.86],
      [33, 84, 2.8, 0.95],
    ];
    mel.forEach(([b, n, d, v]) =>
      rh.addNote({ midi: n, time: t(b), duration: d * beat, velocity: v })
    );

    const waltzBars: [number, number, number, number][] = [
      [0, 48, 55, 60], [3, 48, 55, 60],
      [6, 41, 53, 57], [9, 48, 55, 60],
      [12, 48, 55, 60], [15, 45, 52, 57],
      [18, 41, 53, 57], [21, 43, 55, 59],
      [24, 48, 55, 60], [27, 45, 52, 57],
      [30, 43, 55, 59], [33, 48, 55, 60],
    ];
    waltzBars.forEach(([sb, root, mid, top], barIdx) => {
      lh.addNote({ midi: root, time: t(sb), duration: 0.85 * beat, velocity: 0.78 });
      if (barIdx === waltzBars.length - 1) {
        lh.addNote({ midi: top, time: t(sb + 1), duration: 1.8 * beat, velocity: 0.68 });
      } else {
        lh.addNote({ midi: mid, time: t(sb + 1), duration: 0.75 * beat, velocity: 0.6 });
        lh.addNote({ midi: top, time: t(sb + 2), duration: 0.75 * beat, velocity: 0.58 });
      }
    });
    return midi;
  }

  const midi = new Midi();
  midi.name = 'Midnight Rain Etude';
  midi.header.setTempo(108);

  const rightHand = midi.addTrack();
  rightHand.name = 'Right Hand (Melody)';

  const leftHand = midi.addTrack();
  leftHand.name = 'Left Hand (Bass)';

  const beat = 60 / 108;
  const t = (beats: number) => beats * beat + 0.5;

  const melodyEvents: [number, number, number, number][] = [
    [0, 72, 0.9, 0.82],
    [1, 76, 0.9, 0.86],
    [2, 79, 0.9, 0.9],
    [3, 76, 0.45, 0.8],
    [3.5, 74, 0.45, 0.78],
    [4, 72, 1.4, 0.88],
    [5.5, 69, 0.45, 0.76],
    [6, 72, 0.9, 0.84],
    [7, 74, 0.9, 0.85],
    [8, 76, 1.4, 0.92],
    [9.5, 79, 0.45, 0.85],
    [10, 81, 0.9, 0.94],
    [11, 79, 0.9, 0.86],
    [12, 74, 1.4, 0.88],
    [13.5, 76, 0.45, 0.82],
    [14, 74, 0.9, 0.84],
    [15, 71, 0.9, 0.78],
    [16, 72, 0.45, 0.85],
    [16.5, 76, 0.45, 0.88],
    [17, 81, 0.9, 0.95],
    [18, 84, 0.9, 0.98],
    [19, 83, 0.45, 0.9],
    [19.5, 81, 0.45, 0.86],
    [20, 79, 0.9, 0.92],
    [21, 77, 0.9, 0.86],
    [22, 76, 0.9, 0.85],
    [23, 72, 0.9, 0.82],
    [24, 74, 0.9, 0.88],
    [25, 77, 0.9, 0.9],
    [26, 76, 0.9, 0.88],
    [27, 74, 0.9, 0.84],
    [28, 72, 1.8, 0.9],
    [30, 76, 0.9, 0.84],
    [31, 81, 2.2, 0.92],
  ];

  for (const [b, note, dur, vel] of melodyEvents) {
    rightHand.addNote({
      midi: note,
      time: t(b),
      duration: dur * beat,
      velocity: vel,
    });
  }

  const chordRoots: [number, number[]][] = [
    [0, [45, 52, 57, 60, 57, 52, 57, 52]],
    [4, [41, 48, 53, 57, 53, 48, 53, 48]],
    [8, [36, 43, 48, 52, 48, 43, 48, 43]],
    [12, [43, 50, 55, 59, 55, 50, 55, 50]],
    [16, [45, 52, 57, 60, 57, 52, 57, 52]],
    [20, [41, 48, 53, 57, 53, 48, 53, 48]],
    [24, [38, 45, 50, 55, 43, 50, 55, 59]],
    [28, [45, 52, 57, 60, 57, 52, 45, 45]],
  ];

  for (const [startBeat, pattern] of chordRoots) {
    pattern.forEach((midiNote, idx) => {
      if (startBeat === 28 && idx === 7) return;
      const isFinalHold = startBeat === 28 && idx === 6;
      leftHand.addNote({
        midi: midiNote,
        time: t(startBeat + idx * 0.5),
        duration: (isFinalHold ? 2.5 : 0.44) * beat,
        velocity: idx === 0 ? 0.78 : 0.62,
      });
    });
  }

  return midi;
}

export function extractSongFromMidi(midi: Midi, fallbackTitle = 'Untitled Piece'): ParsedSong {
  const tracks: TrackSummary[] = [];
  let maxEnd = 0;

  midi.tracks.forEach((tr, idx) => {
    if (!tr.notes || tr.notes.length === 0) return;
    let minMidi = 127;
    let maxMidi = 0;
    const notes = tr.notes
      .map((n) => {
        if (n.midi < minMidi) minMidi = n.midi;
        if (n.midi > maxMidi) maxMidi = n.midi;
        const end = n.time + Math.max(0.05, n.duration);
        if (end > maxEnd) maxEnd = end;
        return {
          midi: n.midi,
          time: n.time,
          duration: Math.max(0.06, n.duration),
          velocity: Math.min(1, Math.max(0.1, n.velocity ?? 0.8)),
        };
      })
      .sort((a, b) => a.time - b.time || a.midi - b.midi);

    tracks.push({
      index: idx,
      name: tr.name?.trim() || `Track ${idx + 1}`,
      noteCount: notes.length,
      minMidi,
      maxMidi,
      notes,
    });
  });

  const bpm = midi.header.tempos?.[0]?.bpm || 120;
  const duration = Math.max(2, maxEnd);

  // Build vertical beat grid timestamps synced to MIDI tempo events
  const beatTimes: number[] = [];
  const tempos = [...(midi.header.tempos || [])].sort((a, b) => a.ticks - b.ticks);
  if (tempos.length <= 1) {
    const secPerBeat = 60 / bpm;
    for (let bt = 0; bt <= duration + 4; bt += secPerBeat) {
      beatTimes.push(bt);
    }
  } else {
    const ppq = midi.header.ppq || 480;
    let currentTime = 0;
    let currentTick = 0;
    let currentBpm = tempos[0].bpm || 120;
    let tempoIdx = 0;

    while (currentTime <= duration + 4) {
      beatTimes.push(currentTime);
      const nextTick = currentTick + ppq;
      while (tempoIdx + 1 < tempos.length && tempos[tempoIdx + 1].ticks <= nextTick) {
        tempoIdx++;
        currentBpm = tempos[tempoIdx].bpm || currentBpm;
      }
      currentTime += 60 / currentBpm;
      currentTick = nextTick;
    }
  }

  return {
    title: midi.name?.trim() || fallbackTitle,
    duration,
    bpm: Math.round(bpm),
    tracks,
    beatTimes,
  };
}

/**
 * Assigns notes to Ball 1 (Top/Melody) and Ball 2 (Bottom/Bass),
 * automatically splits at Middle C (Note 60) when enabled,
 * auto-fits the pitch range vertically inside the 1080x1920 frame,
 * and groups simultaneous chord hits into clean landing events.
 */
export type QuantizeGrid = 'off' | '1/4' | '1/8' | '1/16';

export function buildPreparedScene(
  song: ParsedSong,
  ball1TrackIndex: number,
  ball2TrackIndex: number,
  autoSplitMiddleC: boolean,
  splitNote = 60,
  tempoScale = 1.0,
  enableBall2 = true,
  quantizeGrid: QuantizeGrid = 'off',
  canvasHeight = CANVAS_HEIGHT
): PreparedScene {
  const safeScale = Math.max(0.4, Math.min(2.0, tempoScale));
  const secPerBeat = 60 / song.bpm;
  let gridStep = 0;
  if (quantizeGrid === '1/4') gridStep = secPerBeat;
  else if (quantizeGrid === '1/8') gridStep = secPerBeat * 0.5;
  else if (quantizeGrid === '1/16') gridStep = secPerBeat * 0.25;

  const track1 = song.tracks.find((t) => t.index === ball1TrackIndex) ?? song.tracks[0];
  const track2 = song.tracks.find((t) => t.index === ball2TrackIndex) ?? song.tracks[1] ?? song.tracks[0];

  const rawHand1: { midi: number; time: number; duration: number; velocity: number }[] = [];
  const rawHand2: { midi: number; time: number; duration: number; velocity: number }[] = [];

  const scaleNote = (n: { midi: number; time: number; duration: number; velocity: number }) => {
    let t = n.time;
    let d = n.duration;
    if (quantizeGrid !== 'off' && gridStep > 0) {
      t = Math.max(0, Math.round(t / gridStep) * gridStep);
      d = Math.max(gridStep, Math.round(d / gridStep) * gridStep);
    }
    return {
      midi: n.midi,
      time: t / safeScale,
      duration: d / safeScale,
      velocity: n.velocity,
    };
  };

  if (autoSplitMiddleC && (!track2 || track1?.index === track2?.index)) {
    if (track1) {
      for (const n of track1.notes) {
        if (n.midi >= splitNote) rawHand1.push(scaleNote(n));
        else if (enableBall2) rawHand2.push(scaleNote(n));
      }
    }
  } else if (autoSplitMiddleC && song.tracks.length === 1 && track1) {
    for (const n of track1.notes) {
      if (n.midi >= splitNote) rawHand1.push(scaleNote(n));
      else if (enableBall2) rawHand2.push(scaleNote(n));
    }
  } else {
    if (track1) {
      for (const n of track1.notes) rawHand1.push(scaleNote(n));
    }
    if (enableBall2) {
      if (track2 && track2.index !== track1?.index) {
        for (const n of track2.notes) rawHand2.push(scaleNote(n));
      } else if (autoSplitMiddleC && track1) {
        rawHand1.length = 0;
        for (const n of track1.notes) {
          if (n.midi >= splitNote) rawHand1.push(scaleNote(n));
          else rawHand2.push(scaleNote(n));
        }
      }
    }
  }

  let minMidi = 127;
  let maxMidi = 0;
  for (const n of rawHand1) {
    if (n.midi < minMidi) minMidi = n.midi;
    if (n.midi > maxMidi) maxMidi = n.midi;
  }
  for (const n of rawHand2) {
    if (n.midi < minMidi) minMidi = n.midi;
    if (n.midi > maxMidi) maxMidi = n.midi;
  }

  if (minMidi > maxMidi) {
    minMidi = 48;
    maxMidi = 72;
  }

  // Ensure a comfortable minimum pitch span so narrow songs don't produce giant bars
  const rawSpan = maxMidi - minMidi;
  if (rawSpan < 14) {
    const pad = Math.ceil((14 - rawSpan) / 2);
    minMidi = Math.max(0, minMidi - pad);
    maxMidi = Math.min(127, maxMidi + pad);
  } else {
    minMidi = Math.max(0, minMidi - 1);
    maxMidi = Math.min(127, maxMidi + 1);
  }

  const yTopPad = Math.round(canvasHeight * 0.145);
  const yBottomPad = canvasHeight - Math.round(canvasHeight * 0.1);
  const usableHeight = yBottomPad - yTopPad;
  const pitchSpan = Math.max(1, maxMidi - minMidi);

  const semitoneStep = usableHeight / pitchSpan;
  const maxBarH = canvasHeight >= 1600 ? 34 : canvasHeight >= 1200 ? 28 : 24;
  const minBarH = canvasHeight >= 1600 ? 18 : 12;
  const barHeight = Math.round(Math.max(minBarH, Math.min(maxBarH, semitoneStep * 0.78)));

  const midiToY = (midi: number) => {
    const normalized = (midi - minMidi) / pitchSpan;
    return yBottomPad - normalized * usableHeight;
  };

  const toParsedNote = (
    n: { midi: number; time: number; duration: number; velocity: number },
    hand: 1 | 2,
    idx: number
  ): ParsedNote => ({
    id: `${hand}-${idx}-${n.midi}-${n.time.toFixed(4)}`,
    midi: n.midi,
    name: midiNumberToFullName(n.midi),
    pitchClassName: midiNumberToPitchClass(n.midi),
    time: n.time,
    duration: n.duration,
    velocity: n.velocity,
    hand,
    color: getPitchColor(n.midi),
  });

  const notes: ParsedNote[] = [
    ...rawHand1.map((n, i) => toParsedNote(n, 1, i)),
    ...rawHand2.map((n, i) => toParsedNote(n, 2, i)),
  ].sort((a, b) => a.time - b.time || a.midi - b.midi);

  // Group simultaneous hits (within 18ms) into clean landing events
  // Ball 1 lands on the highest voice in a chord; Ball 2 lands on the highest or root voice cleanly
  const buildLandingEvents = (
    handNotes: { midi: number; time: number; duration: number }[],
    preferHighest: boolean
  ): LandingEvent[] => {
    if (handNotes.length === 0) return [];
    const sorted = [...handNotes].sort((a, b) => a.time - b.time);
    const events: LandingEvent[] = [];
    const CHORD_EPS = 0.018;

    let group: typeof sorted = [sorted[0]];
    for (let i = 1; i < sorted.length; i++) {
      if (sorted[i].time - group[0].time <= CHORD_EPS) {
        group.push(sorted[i]);
      } else {
        const chosen = group.reduce((best, cur) =>
          preferHighest
            ? cur.midi > best.midi
              ? cur
              : best
            : cur.midi < best.midi
            ? cur
            : best
        );
        const yCenter = midiToY(chosen.midi);
        events.push({
          time: group[0].time,
          midi: chosen.midi,
          yCenter,
          barTopY: yCenter - barHeight / 2,
          duration: chosen.duration,
        });
        group = [sorted[i]];
      }
    }
    const chosen = group.reduce((best, cur) =>
      preferHighest ? (cur.midi > best.midi ? cur : best) : cur.midi < best.midi ? cur : best
    );
    const yCenter = midiToY(chosen.midi);
    events.push({
      time: group[0].time,
      midi: chosen.midi,
      yCenter,
      barTopY: yCenter - barHeight / 2,
      duration: chosen.duration,
    });

    return events;
  };

  return {
    notes,
    ball1Events: buildLandingEvents(rawHand1, true),
    ball2Events: buildLandingEvents(rawHand2, false),
    beatTimes: song.beatTimes.map((bt) => bt / safeScale),
    effectiveDuration: song.duration / safeScale,
    minMidi,
    maxMidi,
    barHeight,
    yTopPad,
    yBottomPad,
    midiToY,
  };
}
