'use client';

import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Midi } from '@tonejs/midi';
import * as Tone from 'tone';
import {
  ArrowRight,
  AudioLines,
  Download,
  Eye,
  EyeOff,
  Film,
  Maximize2,
  Music,
  Palette,
  Pause,
  Play,
  RotateCcw,
  Sliders,
  Smartphone,
  Sparkles,
  Square,
  Trash2,
  Upload,
} from 'lucide-react';
import {
  EXPORT_PROFILES,
  ExportProfileId,
  DEMO_PRESETS,
  DemoPresetId,
  ParsedSong,
  QuantizeGrid,
  buildPreparedScene,
  createDemoMidi,
  extractSongFromMidi,
  midiNumberToFullName,
} from '@/lib/midi-engine';
import {
  AudioDetectionMode,
  AudioToMidiResult,
  ConverterQuantize,
  convertAudioBufferToMidi,
} from '@/lib/audio-to-midi';
import {
  BG_THEMES,
  BgThemeId,
  NoteColorMode,
  ReelCanvasEngine,
  VISUAL_THEME_PRESETS,
  VisualThemePresetId,
} from '@/lib/canvas-renderer';
import { generateStandaloneHtml } from '@/lib/standalone-html';

type StudioTab = 'source' | 'convert' | 'physics' | 'visuals';
type StudioUiLayout = 'default' | 'minimalist';

const BALL1_PRESETS = ['#FF2E54', '#FB7185', '#F8FAFC', '#34D399'];
const BALL2_PRESETS = ['#22D3EE', '#FBBF24', '#94A3B8', '#67E8F9'];

function formatClock(seconds: number): string {
  const safe = Math.max(0, Math.floor(seconds));
  const m = Math.floor(safe / 60);
  const s = safe % 60;
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

export default function VisualizerStudio() {
  // Active Sidebar Tab & Studio Layout / Social Export Profile
  const [activeTab, setActiveTab] = useState<StudioTab>('source');
  const [uiLayout, setUiLayout] = useState<StudioUiLayout>('default');
  const [isPanelInteracting, setIsPanelInteracting] = useState<boolean>(false);
  const [exportProfileId, setExportProfileId] =
    useState<ExportProfileId>('reels-shorts');

  const activeExportProfile = useMemo(
    () =>
      EXPORT_PROFILES.find((p) => p.id === exportProfileId) ??
      EXPORT_PROFILES[0],
    [exportProfileId]
  );

  const canvasW = activeExportProfile.width;
  const canvasH = activeExportProfile.height;

  // Song & Track state (lazily initialized with built-in 2-hand demo melody)
  const [initialDemo] = useState<ParsedSong>(() =>
    extractSongFromMidi(createDemoMidi('midnight-rain'), 'Midnight Rain Etude')
  );
  const [song, setSong] = useState<ParsedSong | null>(initialDemo);
  const [activeDemoId, setActiveDemoId] = useState<DemoPresetId | null>('midnight-rain');
  const [sourceLabel, setSourceLabel] = useState<string>('Midnight Rain Etude (Demo)');
  const [ball1TrackIndex, setBall1TrackIndex] = useState<number>(
    () => initialDemo.tracks[0]?.index ?? 0
  );
  const [ball2TrackIndex, setBall2TrackIndex] = useState<number>(
    () => initialDemo.tracks[1]?.index ?? initialDemo.tracks[0]?.index ?? 0
  );
  const [autoSplitMiddleC, setAutoSplitMiddleC] = useState<boolean>(
    () => initialDemo.tracks.length <= 1
  );
  const [splitNote, setSplitNote] = useState<number>(60);
  const [enableBall2, setEnableBall2] = useState<boolean>(true);
  const [quantizeGrid, setQuantizeGrid] = useState<QuantizeGrid>('off');
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [isDragging, setIsDragging] = useState<boolean>(false);

  // Audio & Tempo Controls
  const [tempoScale, setTempoScale] = useState<number>(1.0);
  const [masterVolume, setMasterVolume] = useState<number>(85);
  const [reverbMix, setReverbMix] = useState<number>(22);

  // Text & Viral Hooks
  const [hookText, setHookText] = useState<string>('GUESS THE SONG');
  const [revealTitle, setRevealTitle] = useState<string>(initialDemo.title);
  const [watermarkText, setWatermarkText] = useState<string>('');

  // Visual Theme Preset & Physics / Visual Customization
  const [visualThemeId, setVisualThemeId] = useState<VisualThemePresetId>('midnight-neon');
  const [ball1Color, setBall1Color] = useState<string>('#FF2E54');
  const [ball2Color, setBall2Color] = useState<string>('#22D3EE');
  const [scrollSpeed, setScrollSpeed] = useState<number>(380);
  const [bounceHeight, setBounceHeight] = useState<number>(1.0);
  const [ballRadius, setBallRadius] = useState<number>(17);
  const [trailLength, setTrailLength] = useState<number>(0.75);
  const [playheadRatio, setPlayheadRatio] = useState<number>(0.34);
  const [bloomIntensity, setBloomIntensity] = useState<number>(1.0);
  const [bgTheme, setBgTheme] = useState<BgThemeId>('navy');
  const [noteColorMode, setNoteColorMode] = useState<NoteColorMode>('pitch');
  const [showNoteLabels, setShowNoteLabels] = useState<boolean>(true);
  const [showGridLines, setShowGridLines] = useState<boolean>(true);
  const [showRipples, setShowRipples] = useState<boolean>(true);
  const [showParticleBurst, setShowParticleBurst] = useState<boolean>(true);

  // Playback & Export state
  const [isPlaying, setIsPlaying] = useState<boolean>(false);
  const [currentTime, setCurrentTime] = useState<number>(0);
  const [audioEngineLabel, setAudioEngineLabel] = useState<string>('Grand Piano Ready');
  const [isExporting, setIsExporting] = useState<boolean>(false);
  const [exportProgress, setExportProgress] = useState<number>(0);
  const [exportMessage, setExportMessage] = useState<string>('');

  // MP3 / Audio-to-MIDI Converter State
  const [audioFile, setAudioFile] = useState<File | null>(null);
  const [audioMeta, setAudioMeta] = useState<{
    duration: number;
    sampleRate: number;
    channels: number;
  } | null>(null);
  const [audioPreviewUrl, setAudioPreviewUrl] = useState<string | null>(null);
  const [isAudioDragging, setIsAudioDragging] = useState<boolean>(false);
  const [convertMode, setConvertMode] =
    useState<AudioDetectionMode>('polyphonic');
  const [convertSensitivity, setConvertSensitivity] = useState<number>(0.58);
  const [convertMinNoteMs, setConvertMinNoteMs] = useState<number>(75);
  const [convertQuantize, setConvertQuantize] =
    useState<ConverterQuantize>('1/16');
  const [autoLinkToStudio, setAutoLinkToStudio] = useState<boolean>(true);
  const [isConvertingAudio, setIsConvertingAudio] = useState<boolean>(false);
  const [convertProgress, setConvertProgress] = useState<number>(0);
  const [convertStage, setConvertStage] = useState<string>('');
  const [convertError, setConvertError] = useState<string | null>(null);
  const [convertResult, setConvertResult] = useState<AudioToMidiResult | null>(
    null
  );

  // DOM & Engine refs
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const audioFileInputRef = useRef<HTMLInputElement | null>(null);
  const rendererRef = useRef<ReelCanvasEngine | null>(null);
  const decodedAudioBufferRef = useRef<AudioBuffer | null>(null);

  // Tone.js refs
  const samplerRef = useRef<Tone.Sampler | null>(null);
  const fallbackSynthRef = useRef<Tone.PolySynth | null>(null);
  const reverbRef = useRef<Tone.Reverb | null>(null);
  const samplerReadyRef = useRef<boolean>(false);
  const samplerFailedRef = useRef<boolean>(false);
  const partRef = useRef<Tone.Part | null>(null);
  const mediaDestRef = useRef<MediaStreamAudioDestinationNode | null>(null);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const exportCancelledRef = useRef<boolean>(false);

  const activeThemePreset = useMemo(
    () =>
      VISUAL_THEME_PRESETS.find((t) => t.id === visualThemeId) ??
      VISUAL_THEME_PRESETS[0],
    [visualThemeId]
  );

  const applyVisualThemePreset = useCallback((id: VisualThemePresetId) => {
    const preset = VISUAL_THEME_PRESETS.find((t) => t.id === id);
    if (!preset) return;
    setVisualThemeId(id);
    setBgTheme(preset.bgTheme);
    setNoteColorMode(preset.noteColorMode);
    setBall1Color(preset.ball1Color);
    setBall2Color(preset.ball2Color);
  }, []);

  // Build prepared scene whenever song, track mapping, split note, tempoScale, quantizeGrid, or canvasH changes
  const scene = useMemo(() => {
    if (!song || song.tracks.length === 0) return null;
    return buildPreparedScene(
      song,
      ball1TrackIndex,
      ball2TrackIndex,
      autoSplitMiddleC,
      splitNote,
      tempoScale,
      enableBall2,
      quantizeGrid,
      canvasH
    );
  }, [
    song,
    ball1TrackIndex,
    ball2TrackIndex,
    autoSplitMiddleC,
    splitNote,
    tempoScale,
    enableBall2,
    quantizeGrid,
    canvasH,
  ]);

  const effectiveDuration = scene?.effectiveDuration ?? song?.duration ?? 0;

  // Mutable render state ref so 60 FPS rAF loop reads latest sliders with zero re-bind
  const liveSettingsRef = useRef({
    canvasW,
    canvasH,
    scrollSpeed,
    bounceHeight,
    ballRadius,
    trailLength,
    playheadRatio,
    bloomIntensity,
    bgTheme,
    noteColorMode,
    showGridLines,
    showRipples,
    showParticleBurst,
    ball1Color,
    ball2Color,
    showNoteLabels,
    hookText,
    revealTitle,
    watermarkText,
    isPlaying,
    isExporting,
    effectiveDuration,
  });

  useEffect(() => {
    liveSettingsRef.current = {
      canvasW,
      canvasH,
      scrollSpeed,
      bounceHeight,
      ballRadius,
      trailLength,
      playheadRatio,
      bloomIntensity,
      bgTheme,
      noteColorMode,
      showGridLines,
      showRipples,
      showParticleBurst,
      ball1Color,
      ball2Color,
      showNoteLabels,
      hookText,
      revealTitle,
      watermarkText,
      isPlaying,
      isExporting,
      effectiveDuration,
    };
  }, [
    canvasW,
    canvasH,
    scrollSpeed,
    bounceHeight,
    ballRadius,
    trailLength,
    playheadRatio,
    bloomIntensity,
    bgTheme,
    noteColorMode,
    showGridLines,
    showRipples,
    showParticleBurst,
    ball1Color,
    ball2Color,
    showNoteLabels,
    hookText,
    revealTitle,
    watermarkText,
    isPlaying,
    isExporting,
    effectiveDuration,
  ]);

  const sceneRef = useRef(scene);
  const songRef = useRef(song);
  useEffect(() => {
    sceneRef.current = scene;
    songRef.current = song;
  }, [scene, song]);

  // Apply master volume & reverb mix dynamically
  useEffect(() => {
    if (reverbRef.current) {
      reverbRef.current.wet.value = Math.max(0, Math.min(1, reverbMix / 100));
    }
  }, [reverbMix]);

  useEffect(() => {
    try {
      const dest = Tone.getDestination();
      dest.volume.value =
        masterVolume <= 0 ? -Infinity : Tone.gainToDb(masterVolume / 100);
    } catch {
      // Destination initializes after user gesture
    }
  }, [masterVolume]);

  // Initialize Audio Engine (Salamander Grand Piano + Reverb + automatic PolySynth fallback)
  const ensureAudioEngine = useCallback(async () => {
    await Tone.start();

    const dest = Tone.getDestination();
    dest.volume.value =
      masterVolume <= 0 ? -Infinity : Tone.gainToDb(masterVolume / 100);

    if (samplerRef.current || fallbackSynthRef.current) return;

    setAudioEngineLabel('Loading Piano Samples...');

    const reverb = new Tone.Reverb({
      decay: 2.3,
      preDelay: 0.015,
      wet: Math.max(0, Math.min(1, reverbMix / 100)),
    }).toDestination();
    reverbRef.current = reverb;

    const poly = new Tone.PolySynth(Tone.Synth, {
      oscillator: { type: 'triangle' },
      envelope: {
        attack: 0.008,
        decay: 0.38,
        sustain: 0.22,
        release: 1.15,
      },
    }).connect(reverb);
    poly.volume.value = -7;
    fallbackSynthRef.current = poly;

    const loadTimeout = window.setTimeout(() => {
      if (!samplerReadyRef.current) {
        samplerFailedRef.current = true;
        setAudioEngineLabel('PolySynth Fallback');
      }
    }, 8000);

    try {
      const sampler = new Tone.Sampler({
        urls: {
          A0: 'A0.mp3',
          C1: 'C1.mp3',
          'D#1': 'Ds1.mp3',
          'F#1': 'Fs1.mp3',
          A1: 'A1.mp3',
          C2: 'C2.mp3',
          'D#2': 'Ds2.mp3',
          'F#2': 'Fs2.mp3',
          A2: 'A2.mp3',
          C3: 'C3.mp3',
          'D#3': 'Ds3.mp3',
          'F#3': 'Fs3.mp3',
          A3: 'A3.mp3',
          C4: 'C4.mp3',
          'D#4': 'Ds4.mp3',
          'F#4': 'Fs4.mp3',
          A4: 'A4.mp3',
          C5: 'C5.mp3',
          'D#5': 'Ds5.mp3',
          'F#5': 'Fs5.mp3',
          A5: 'A5.mp3',
          C6: 'C6.mp3',
          'D#6': 'Ds6.mp3',
          'F#6': 'Fs6.mp3',
          A6: 'A6.mp3',
          C7: 'C7.mp3',
          'D#7': 'Ds7.mp3',
          'F#7': 'Fs7.mp3',
          A7: 'A7.mp3',
          C8: 'C8.mp3',
        },
        baseUrl: 'https://tonejs.github.io/audio/salamander/',
        release: 1.2,
        onload: () => {
          window.clearTimeout(loadTimeout);
          samplerReadyRef.current = true;
          samplerFailedRef.current = false;
          setAudioEngineLabel('Salamander Grand Piano');
        },
        onerror: () => {
          window.clearTimeout(loadTimeout);
          samplerFailedRef.current = true;
          setAudioEngineLabel('PolySynth Fallback');
        },
      }).connect(reverb);
      sampler.volume.value = -2;
      samplerRef.current = sampler;
    } catch {
      window.clearTimeout(loadTimeout);
      samplerFailedRef.current = true;
      setAudioEngineLabel('PolySynth Fallback');
    }
  }, [masterVolume, reverbMix]);

  // Schedule Tone.Part whenever scene changes
  useEffect(() => {
    const transport = Tone.getTransport();
    if (partRef.current) {
      partRef.current.dispose();
      partRef.current = null;
    }
    transport.cancel();

    if (!scene || scene.notes.length === 0) return;

    const events = scene.notes.map((n) => ({
      time: n.time,
      note: Tone.Frequency(n.midi, 'midi').toNote(),
      duration: n.duration,
      velocity: n.velocity,
    }));

    const part = new Tone.Part((time, val) => {
      const useSampler =
        samplerReadyRef.current && !samplerFailedRef.current && samplerRef.current;
      const instrument = useSampler ? samplerRef.current : fallbackSynthRef.current;
      if (instrument) {
        instrument.triggerAttackRelease(val.note, val.duration, time, val.velocity);
      }
    }, events);

    part.start(0);
    partRef.current = part;
    rendererRef.current?.resetPhysicsState(transport.seconds);

    return () => {
      part.dispose();
    };
  }, [scene]);

  const stopPlayback = useCallback(() => {
    const transport = Tone.getTransport();
    transport.stop();
    transport.seconds = 0;
    samplerRef.current?.releaseAll?.();
    fallbackSynthRef.current?.releaseAll?.();
    setIsPlaying(false);
    setCurrentTime(0);
    rendererRef.current?.resetPhysicsState(0);
  }, []);

  const applyParsedMidi = useCallback(
    (midi: Midi, label: string, isDemo = false) => {
      stopPlayback();
      const parsed = extractSongFromMidi(midi, label.replace(/\.(mid|midi)$/i, ''));
      if (parsed.tracks.length === 0) {
        setUploadError('No playable MIDI notes were found inside this file.');
        return;
      }
      if (!isDemo) {
        setActiveDemoId(null);
      }
      setUploadError(null);
      setSong(parsed);
      setSourceLabel(label);
      setRevealTitle(parsed.title);

      if (parsed.tracks.length >= 2) {
        setBall1TrackIndex(parsed.tracks[0].index);
        setBall2TrackIndex(parsed.tracks[1].index);
        setAutoSplitMiddleC(false);
      } else {
        setBall1TrackIndex(parsed.tracks[0].index);
        setBall2TrackIndex(parsed.tracks[0].index);
        setAutoSplitMiddleC(true);
      }
    },
    [stopPlayback]
  );

  const loadDemoPreset = useCallback(
    (presetId: DemoPresetId) => {
      setActiveDemoId(presetId);
      const demo = createDemoMidi(presetId);
      const meta = DEMO_PRESETS.find((p) => p.id === presetId);
      applyParsedMidi(demo, `${meta?.label ?? demo.name} (Demo)`, true);
    },
    [applyParsedMidi]
  );

  const resetAllStudio = useCallback(() => {
    if (isExporting) return;
    stopPlayback();
    Tone.getTransport().cancel();
    if (partRef.current) {
      partRef.current.dispose();
      partRef.current = null;
    }
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
    setSong(null);
    setActiveDemoId(null);
    setSourceLabel('No MIDI loaded — drop a .mid file or pick a demo');
    setUploadError(null);
    setBall1TrackIndex(0);
    setBall2TrackIndex(1);
    setAutoSplitMiddleC(true);
    setSplitNote(60);
    setEnableBall2(true);
    setQuantizeGrid('off');
    setTempoScale(1.0);
    setMasterVolume(85);
    setReverbMix(22);
    setHookText('GUESS THE SONG');
    setRevealTitle('');
    setWatermarkText('');
    setVisualThemeId('midnight-neon');
    setBgTheme('navy');
    setNoteColorMode('pitch');
    setBall1Color('#FF2E54');
    setBall2Color('#22D3EE');
    setScrollSpeed(380);
    setBounceHeight(1.0);
    setBallRadius(17);
    setTrailLength(0.75);
    setPlayheadRatio(0.34);
    setBloomIntensity(1.0);
    setShowNoteLabels(true);
    setShowGridLines(true);
    setShowRipples(true);
    setShowParticleBurst(true);
    setExportProfileId('reels-shorts');
    setAudioFile(null);
    setAudioMeta(null);
    setConvertResult(null);
    setConvertError(null);
    decodedAudioBufferRef.current = null;
    if (audioPreviewUrl) {
      URL.revokeObjectURL(audioPreviewUrl);
      setAudioPreviewUrl(null);
    }
  }, [audioPreviewUrl, isExporting, stopPlayback]);

  useEffect(() => {
    return () => {
      if (audioPreviewUrl) {
        URL.revokeObjectURL(audioPreviewUrl);
      }
    };
  }, [audioPreviewUrl]);

  useEffect(() => {
    rendererRef.current = new ReelCanvasEngine();
    return () => {
      const transport = Tone.getTransport();
      transport.stop();
      transport.cancel();
      partRef.current?.dispose();
      samplerRef.current?.dispose();
      fallbackSynthRef.current?.dispose();
      reverbRef.current?.dispose();
    };
  }, []);

  // 60 FPS Canvas Render Loop strictly synced to Tone.Transport.seconds
  useEffect(() => {
    let rafId = 0;
    let lastFrameTs = performance.now();

    const frame = (now: number) => {
      const deltaTime = Math.min(0.05, Math.max(0, (now - lastFrameTs) / 1000));
      lastFrameTs = now;

      const transport = Tone.getTransport();
      const t = transport.seconds;
      const settings = liveSettingsRef.current;
      const activeScene = sceneRef.current;
      const activeSong = songRef.current;
      const canvas = canvasRef.current;

      if (activeSong && activeScene) {
        const endWithOutro = settings.effectiveDuration + 1.5;

        if (settings.isExporting) {
          const pct = Math.min(100, Math.round((t / endWithOutro) * 100));
          setExportProgress(pct);
          setExportMessage(`Recording ${formatClock(t)} / ${formatClock(endWithOutro)}`);
          setCurrentTime(Math.min(settings.effectiveDuration, t));

          if (
            t >= endWithOutro &&
            mediaRecorderRef.current &&
            mediaRecorderRef.current.state === 'recording'
          ) {
            transport.stop();
            setIsPlaying(false);
            mediaRecorderRef.current.stop();
          }
        } else if (settings.isPlaying) {
          setCurrentTime(Math.min(settings.effectiveDuration, t));
          if (t >= endWithOutro) {
            transport.stop();
            transport.seconds = 0;
            setIsPlaying(false);
            setCurrentTime(0);
            rendererRef.current?.resetPhysicsState(0);
          }
        }
      }

      if (canvas && rendererRef.current) {
        const ctx = canvas.getContext('2d');
        if (ctx) {
          if (activeScene && activeSong) {
            rendererRef.current.render(ctx, activeScene, {
              currentTime: t,
              deltaTime,
              songDuration: settings.effectiveDuration,
              canvasWidth: settings.canvasW,
              canvasHeight: settings.canvasH,
              scrollSpeed: settings.scrollSpeed,
              bounceHeight: settings.bounceHeight,
              ballRadius: settings.ballRadius,
              trailLength: settings.trailLength,
              playheadRatio: settings.playheadRatio,
              bloomIntensity: settings.bloomIntensity,
              bgTheme: settings.bgTheme,
              noteColorMode: settings.noteColorMode,
              showGridLines: settings.showGridLines,
              showRipples: settings.showRipples,
              showParticleBurst: settings.showParticleBurst,
              ball1Color: settings.ball1Color,
              ball2Color: settings.ball2Color,
              showNoteLabels: settings.showNoteLabels,
              hookText: settings.hookText,
              revealTitle: settings.revealTitle,
              watermarkText: settings.watermarkText,
              beatTimes: activeScene.beatTimes,
              isPlaying: settings.isPlaying || settings.isExporting,
            });
          } else {
            rendererRef.current.renderEmpty(
              ctx,
              settings.bgTheme,
              settings.canvasW,
              settings.canvasH
            );
          }
        }
      }

      rafId = window.requestAnimationFrame(frame);
    };

    rafId = window.requestAnimationFrame(frame);
    return () => window.cancelAnimationFrame(rafId);
  }, []);

  const togglePlayPause = useCallback(async () => {
    if (!song || isExporting) return;
    await ensureAudioEngine();
    const transport = Tone.getTransport();
    if (isPlaying) {
      transport.pause();
      samplerRef.current?.releaseAll?.();
      fallbackSynthRef.current?.releaseAll?.();
      setIsPlaying(false);
    } else {
      if (transport.seconds >= effectiveDuration) {
        transport.seconds = 0;
        rendererRef.current?.resetPhysicsState(0);
      }
      transport.start();
      setIsPlaying(true);
    }
  }, [song, isExporting, ensureAudioEngine, isPlaying, effectiveDuration]);

  // Keyboard shortcuts: Space to Play/Pause, R to Restart
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      const tag = target?.tagName?.toLowerCase();
      if (tag === 'input' || tag === 'textarea' || tag === 'select') return;
      if (e.code === 'Space') {
        e.preventDefault();
        void togglePlayPause();
      } else if (e.key === 'r' || e.key === 'R') {
        if (!isExporting) {
          e.preventDefault();
          stopPlayback();
        }
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [togglePlayPause, stopPlayback, isExporting]);

  const handleFileUpload = async (file: File) => {
    if (!/\.(mid|midi)$/i.test(file.name)) {
      setUploadError('Please choose a valid .mid or .midi file.');
      return;
    }
    try {
      const buf = await file.arrayBuffer();
      const midi = new Midi(buf);
      applyParsedMidi(midi, file.name);
    } catch {
      setUploadError('Could not parse this MIDI file. Please try another .mid file.');
    }
  };

  const handleSeek = (nextSec: number) => {
    if (isExporting || !song) return;
    const transport = Tone.getTransport();
    transport.seconds = nextSec;
    samplerRef.current?.releaseAll?.();
    fallbackSynthRef.current?.releaseAll?.();
    rendererRef.current?.resetPhysicsState(nextSec);
    setCurrentTime(nextSec);
  };

  const resetPhysicsDefaults = () => {
    setScrollSpeed(380);
    setBounceHeight(1.0);
    setBallRadius(17);
    setTrailLength(0.75);
    setPlayheadRatio(0.34);
    setBloomIntensity(1.0);
  };

  const handleAudioFileUpload = async (file: File) => {
    if (!/\.(mp3|wav|ogg|m4a|aac|flac|webm)$/i.test(file.name)) {
      setConvertError(
        'Please choose an audio file (.mp3, .wav, .m4a, .ogg, .flac).'
      );
      return;
    }
    setConvertError(null);
    setConvertResult(null);
    setAudioFile(file);
    setConvertStage('Decoding audio file...');
    setConvertProgress(0);

    try {
      const buf = await file.arrayBuffer();
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext })
          .webkitAudioContext;
      const tempCtx = new AudioCtx();
      const decoded = await tempCtx.decodeAudioData(buf);
      await tempCtx.close();

      decodedAudioBufferRef.current = decoded;
      setAudioMeta({
        duration: decoded.duration,
        sampleRate: decoded.sampleRate,
        channels: decoded.numberOfChannels,
      });

      if (audioPreviewUrl) URL.revokeObjectURL(audioPreviewUrl);
      setAudioPreviewUrl(URL.createObjectURL(file));
      setConvertStage('Ready to convert');
    } catch {
      decodedAudioBufferRef.current = null;
      setAudioMeta(null);
      setConvertError(
        'Could not decode this audio file. Try a standard MP3 or WAV.'
      );
    }
  };

  const runMp3ToMidiConversion = async () => {
    const buffer = decodedAudioBufferRef.current;
    if (!buffer || !audioFile || isConvertingAudio) return;

    setIsConvertingAudio(true);
    setConvertError(null);
    setConvertProgress(2);
    setConvertStage('Starting pitch analysis...');

    try {
      const cleanTitle = audioFile.name.replace(/\.[^.]+$/, '');
      const result = await convertAudioBufferToMidi(
        buffer,
        {
          title: cleanTitle,
          mode: convertMode,
          sensitivity: convertSensitivity,
          minNoteDurationSec: convertMinNoteMs / 1000,
          quantize: convertQuantize,
          splitNote,
        },
        (pct, stage) => {
          setConvertProgress(pct);
          setConvertStage(stage);
        }
      );

      if (result.noteCount === 0) {
        setConvertError(
          'No clear pitched notes detected. Try raising Sensitivity or switching to Solo Melody.'
        );
        setConvertResult(null);
      } else {
        setConvertResult(result);
        if (autoLinkToStudio) {
          applyParsedMidi(result.midi, `${cleanTitle}.mid (Converted)`);
        }
      }
    } catch {
      setConvertError('Audio-to-MIDI conversion failed on this file.');
    } finally {
      setIsConvertingAudio(false);
    }
  };

  const linkConvertedMidiToApp = () => {
    if (!convertResult || !audioFile) return;
    const cleanTitle = audioFile.name.replace(/\.[^.]+$/, '');
    applyParsedMidi(convertResult.midi, `${cleanTitle}.mid (Converted)`);
  };

  const downloadConvertedMidi = () => {
    if (!convertResult || !audioFile) return;
    const cleanTitle = audioFile.name.replace(/\.[^.]+$/, '');
    const copy = new Uint8Array(convertResult.bytes.byteLength);
    copy.set(convertResult.bytes);
    const blob = new Blob([copy.buffer], { type: 'audio/midi' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${cleanTitle}.mid`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const startReelExport = async () => {
    if (!song || !canvasRef.current || isExporting) return;
    await ensureAudioEngine();
    stopPlayback();

    const canvas = canvasRef.current;
    const rawCtx = Tone.getContext().rawContext as AudioContext;
    if (!mediaDestRef.current) {
      mediaDestRef.current = rawCtx.createMediaStreamDestination();
      Tone.getDestination().connect(mediaDestRef.current);
    }

    const canvasStream = canvas.captureStream(activeExportProfile.fps);
    const combinedStream = new MediaStream([
      ...canvasStream.getVideoTracks(),
      ...mediaDestRef.current.stream.getAudioTracks(),
    ]);

    const mimeCandidates = [
      'video/mp4;codecs=avc1,mp4a.40.2',
      'video/mp4',
      'video/webm;codecs=vp9,opus',
      'video/webm',
    ];
    const mimeType =
      mimeCandidates.find((m) => MediaRecorder.isTypeSupported(m)) || 'video/webm';
    const ext = mimeType.includes('mp4') ? 'mp4' : 'webm';

    const chunks: BlobPart[] = [];
    exportCancelledRef.current = false;

    const recorder = new MediaRecorder(combinedStream, {
      mimeType,
      videoBitsPerSecond: activeExportProfile.bitrateBps,
    });
    mediaRecorderRef.current = recorder;

    recorder.ondataavailable = (ev) => {
      if (ev.data && ev.data.size > 0) chunks.push(ev.data);
    };

    recorder.onstop = () => {
      if (!exportCancelledRef.current && chunks.length > 0) {
        const blob = new Blob(chunks, { type: mimeType });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        const slug = (song.title || 'bouncekeys')
          .toLowerCase()
          .replace(/[^a-z0-9]+/g, '-')
          .replace(/^-|-$/g, '');
        a.download = `${slug || 'bouncekeys'}-${activeExportProfile.id}.${ext}`;
        a.click();
        URL.revokeObjectURL(url);
      }
      setIsExporting(false);
      setExportProgress(0);
      setExportMessage('');
      stopPlayback();
    };

    setIsExporting(true);
    setExportProgress(0);
    setExportMessage(`Starting ${activeExportProfile.fps} FPS capture...`);

    const transport = Tone.getTransport();
    transport.seconds = 0;
    rendererRef.current?.resetPhysicsState(0);
    recorder.start(250);
    transport.start();
    setIsPlaying(true);
  };

  const cancelExport = () => {
    if (!isExporting) return;
    exportCancelledRef.current = true;
    Tone.getTransport().stop();
    setIsPlaying(false);
    if (mediaRecorderRef.current && mediaRecorderRef.current.state === 'recording') {
      mediaRecorderRef.current.stop();
    }
  };

  const downloadStandaloneHtml = () => {
    const html = generateStandaloneHtml();
    const blob = new Blob([html], { type: 'text/html;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'index.html';
    a.click();
    URL.revokeObjectURL(url);
  };

  const hideNonEssentialControls =
    uiLayout === 'minimalist' && !isPanelInteracting && !isDragging;

  return (
    <div className="min-h-screen lg:h-screen flex flex-col bg-[#0c0c0e] text-[#eeeee2] lg:overflow-hidden">
      {/* Top Bar (.nav-bar) */}
      <header className="h-12 shrink-0 px-4 border-b-2 border-[#eeeee2] bg-[#0c0c0e] flex items-center justify-between gap-6">
        <span
          className="text-base sm:text-lg font-extrabold uppercase tracking-tight text-[#eeeee2] whitespace-nowrap shrink-0"
          style={{ fontFamily: 'var(--font-display), sans-serif' }}
        >
          BounceKeys
        </span>

        <div className="hidden lg:flex items-center gap-8 text-[11px] font-mono uppercase tracking-[0.14em] text-[#eeeee2]/55 tabular-nums truncate">
          <span className="whitespace-nowrap">
            {song ? `${Math.round(song.bpm * tempoScale)} BPM` : '-- BPM'} / {canvasW}×{canvasH} /{' '}
            {audioEngineLabel}
          </span>
          <span className="text-[#eeeee2]/85 truncate max-w-[240px]">
            {song ? song.title : 'No MIDI Loaded'}
          </span>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() =>
              setUiLayout((prev) => (prev === 'default' ? 'minimalist' : 'default'))
            }
            className="px-3 py-1.5 text-[11px] font-mono uppercase tracking-wider text-[#eeeee2] bg-transparent hover:border-[#00ff66] hover:text-[#00ff66] border border-[#eeeee2]/20 transition-colors flex items-center gap-1.5 whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#00ff66]"
          >
            {uiLayout === 'default' ? (
              <>
                <EyeOff className="w-3.5 h-3.5" />
                <span>Minimalist UI</span>
              </>
            ) : (
              <>
                <Eye className="w-3.5 h-3.5" />
                <span>Default UI</span>
              </>
            )}
          </button>

          <button
            type="button"
            onClick={downloadStandaloneHtml}
            className="px-3 py-1.5 text-[11px] font-mono uppercase tracking-wider text-[#eeeee2] bg-transparent hover:border-[#00ff66] hover:text-[#00ff66] border border-[#eeeee2]/20 transition-colors flex items-center gap-1.5 whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#00ff66]"
          >
            <Download className="w-3.5 h-3.5" />
            <span>Download index.html</span>
          </button>
        </div>
      </header>

      {/* Main 3-Column Studio Grid (.main-container) */}
      <main
        className={`flex-1 grid grid-cols-1 min-h-0 transition-all duration-200 ${
          hideNonEssentialControls
            ? 'lg:grid-cols-[48px_1fr_290px]'
            : 'lg:grid-cols-[48px_1fr_390px]'
        }`}
      >
        {/* Left Vertical Rail (.sidebar-rail) */}
        <div
          aria-hidden="true"
          className="hidden lg:flex border-r border-[#eeeee2]/12 bg-[#0c0c0e] items-center justify-between py-6 select-none studio-vertical-rail"
        >
          <span className="font-mono text-[10px] uppercase tracking-[0.18em] text-[#eeeee2]/50 tabular-nums whitespace-nowrap">
            {song
              ? `${song.tracks.length} Tracks / ${scene?.notes.length ?? 0} Notes / ${
                  quantizeGrid === 'off' ? 'Unquantized' : `Grid ${quantizeGrid}`
                }`
              : 'No Active MIDI'}
          </span>
          <span className="font-mono text-[10px] uppercase tracking-[0.18em] text-[#00ff66]/80 whitespace-nowrap">
            {activeThemePreset.label}
          </span>
        </div>

        {/* Center Visualizer Stage + Player Controls (.visualizer-pane) */}
        <section className="studio-dot-grid relative flex flex-col justify-between p-4 lg:p-6 gap-4 min-h-0 overflow-hidden">
          {/* Section Header: Social Media Export Profile & Quick View Toggle */}
          <header className="w-full flex flex-wrap items-center justify-between gap-3 shrink-0">
            <div className="flex items-center gap-3 text-[11px] font-mono uppercase tracking-[0.14em] text-[#eeeee2]/60 tabular-nums">
              <span className="text-[#eeeee2] font-semibold">
                {activeExportProfile.label}
              </span>
              <span aria-hidden="true">/</span>
              <span>
                {activeExportProfile.ratioLabel} ({canvasW}×{canvasH} ·{' '}
                {activeExportProfile.fps} FPS)
              </span>
            </div>

            <div className="flex items-center gap-2 shrink-0">
              <select
                aria-label="Social Media Export Profile"
                disabled={isExporting}
                value={exportProfileId}
                onChange={(e) =>
                  setExportProfileId(e.target.value as ExportProfileId)
                }
                className="bg-[#141416] border border-[#eeeee2]/20 px-2.5 py-1.5 text-[11px] font-mono uppercase tracking-wider text-[#eeeee2] focus:outline-none focus:border-[#00ff66] disabled:opacity-45"
              >
                {EXPORT_PROFILES.map((prof) => (
                  <option key={prof.id} value={prof.id}>
                    {prof.label} ({prof.width}×{prof.height})
                  </option>
                ))}
              </select>

              <button
                type="button"
                disabled={isExporting}
                onClick={() =>
                  setExportProfileId((prev) =>
                    prev === 'youtube-hd' ? 'reels-shorts' : 'youtube-hd'
                  )
                }
                className="px-3 py-1.5 text-[11px] font-mono uppercase tracking-wider text-[#eeeee2] bg-[#141416] hover:border-[#00ff66] hover:text-[#00ff66] border border-[#eeeee2]/20 transition-colors flex items-center gap-1.5 whitespace-nowrap shrink-0 disabled:opacity-45 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#00ff66]"
              >
                {activeExportProfile.width <= activeExportProfile.height ? (
                  <>
                    <Maximize2 className="w-3.5 h-3.5" />
                    <span className="hidden sm:inline">16:9</span>
                  </>
                ) : (
                  <>
                    <Smartphone className="w-3.5 h-3.5" />
                    <span className="hidden sm:inline">9:16</span>
                  </>
                )}
              </button>
            </div>
          </header>

          {isExporting && (
            <div className="mx-auto px-4 py-1.5 border border-[#00ff66] bg-[#141416] text-[11px] font-mono uppercase tracking-wider text-[#00ff66] flex items-center gap-2 shrink-0">
              <Film className="w-3.5 h-3.5" />
              <span>
                Recording {activeExportProfile.label} ({canvasW}×{canvasH} at{' '}
                {activeExportProfile.fps} FPS) — keep tab open
              </span>
            </div>
          )}

          {/* Stage Wrapper & Brutalist Hard-Shadow Frame (.stage) */}
          <div className="flex-1 min-h-0 flex items-center justify-center py-2">
            <div
              className={`relative bg-black border-2 border-[#eeeee2] shadow-[10px_10px_0px_#00ff66] lg:shadow-[18px_18px_0px_#00ff66] flex items-center justify-center transition-all duration-200 ${activeExportProfile.aspectClass}`}
            >
              <canvas
                ref={canvasRef}
                width={canvasW}
                height={canvasH}
                className="w-full h-full block bg-black"
              />
              {(isPlaying || isExporting) && (
                <div className="pointer-events-none absolute bottom-3 left-3 px-2 py-0.5 bg-black/75 border border-[#00ff66]/60 font-mono text-[10px] uppercase tracking-[0.15em] text-[#00ff66] tabular-nums">
                  {isExporting ? 'REC: LIVE' : `PLAY ${formatClock(currentTime)}`}
                </div>
              )}
            </div>
          </div>

          {/* Bottom Player Controls (.player-controls) */}
          <div className="bg-[#141416] border border-[#eeeee2]/15 px-4 lg:px-5 py-3 grid grid-cols-[auto_auto_1fr_auto] items-center gap-3 lg:gap-5 shrink-0">
            <button
              type="button"
              onClick={togglePlayPause}
              disabled={isExporting || !song}
              className={`px-4 py-2 text-[11px] font-mono uppercase tracking-wider border transition-colors flex items-center gap-1.5 whitespace-nowrap disabled:opacity-45 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#00ff66] ${
                isPlaying
                  ? 'bg-[#00ff66] text-black border-[#00ff66] font-semibold'
                  : 'bg-transparent text-[#eeeee2] border-[#eeeee2]/25 hover:border-[#00ff66] hover:text-[#00ff66]'
              }`}
            >
              {isPlaying ? (
                <>
                  <Pause className="w-3.5 h-3.5" />
                  <span>Pause</span>
                </>
              ) : (
                <>
                  <Play className="w-3.5 h-3.5" />
                  <span>Play</span>
                </>
              )}
            </button>

            <button
              type="button"
              onClick={stopPlayback}
              disabled={isExporting || !song}
              title="Restart from 00:00 (R)"
              className="px-3 py-2 text-[11px] font-mono uppercase tracking-wider text-[#eeeee2]/80 bg-transparent hover:border-[#eeeee2] hover:text-[#eeeee2] border border-[#eeeee2]/15 transition-colors flex items-center gap-1.5 whitespace-nowrap disabled:opacity-45 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#00ff66]"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Restart</span>
            </button>

            <input
              type="range"
              aria-label="Playback timeline"
              min={0}
              max={Math.max(1, effectiveDuration)}
              step={0.01}
              value={Math.min(effectiveDuration, currentTime)}
              disabled={isExporting || !song}
              onChange={(e) => handleSeek(Number(e.target.value))}
              className="studio-slider w-full"
            />

            <span className="font-mono tabular-nums text-[11px] uppercase tracking-[0.12em] text-[#eeeee2]/65 whitespace-nowrap">
              {formatClock(currentTime)} / {formatClock(effectiveDuration)}
            </span>
          </div>
        </section>

        {/* Right Tools Pane (.tools-pane) */}
        <aside
          onMouseEnter={() => setIsPanelInteracting(true)}
          onMouseLeave={() => setIsPanelInteracting(false)}
          onFocus={() => setIsPanelInteracting(true)}
          onBlur={(e) => {
            if (!e.currentTarget.contains(e.relatedTarget as Node | null)) {
              setIsPanelInteracting(false);
            }
          }}
          className="border-t-2 lg:border-t-0 lg:border-l-2 border-[#eeeee2] bg-[#141416] flex flex-col min-h-0"
        >
          {/* Segmented Tab Switcher (hidden cleanly in Minimalist mode until hovered/focused) */}
          <div
            className={`shrink-0 border-b border-[#eeeee2]/15 bg-[#0c0c0e] ${
              hideNonEssentialControls ? 'hidden' : 'block'
            }`}
          >
            <div className="grid grid-cols-4 gap-px bg-[#eeeee2]/12">
              <button
                type="button"
                onClick={() => setActiveTab('source')}
                className={`py-2.5 px-1.5 text-[10px] font-mono uppercase tracking-wider transition-colors flex items-center justify-center gap-1 whitespace-nowrap ${
                  activeTab === 'source'
                    ? 'bg-[#141416] text-[#00ff66] font-semibold'
                    : 'bg-[#0c0c0e] text-[#eeeee2]/60 hover:text-[#eeeee2]'
                }`}
              >
                <Music className="w-3.5 h-3.5 shrink-0" />
                <span>Source</span>
              </button>
              <button
                type="button"
                onClick={() => setActiveTab('convert')}
                className={`py-2.5 px-1.5 text-[10px] font-mono uppercase tracking-wider transition-colors flex items-center justify-center gap-1 whitespace-nowrap ${
                  activeTab === 'convert'
                    ? 'bg-[#141416] text-[#00ff66] font-semibold'
                    : 'bg-[#0c0c0e] text-[#eeeee2]/60 hover:text-[#eeeee2]'
                }`}
              >
                <AudioLines className="w-3.5 h-3.5 shrink-0" />
                <span>MP3→MID</span>
              </button>
              <button
                type="button"
                onClick={() => setActiveTab('physics')}
                className={`py-2.5 px-1.5 text-[10px] font-mono uppercase tracking-wider transition-colors flex items-center justify-center gap-1 whitespace-nowrap ${
                  activeTab === 'physics'
                    ? 'bg-[#141416] text-[#00ff66] font-semibold'
                    : 'bg-[#0c0c0e] text-[#eeeee2]/60 hover:text-[#eeeee2]'
                }`}
              >
                <Sliders className="w-3.5 h-3.5 shrink-0" />
                <span>Physics</span>
              </button>
              <button
                type="button"
                onClick={() => setActiveTab('visuals')}
                className={`py-2.5 px-1.5 text-[10px] font-mono uppercase tracking-wider transition-colors flex items-center justify-center gap-1 whitespace-nowrap ${
                  activeTab === 'visuals'
                    ? 'bg-[#141416] text-[#00ff66] font-semibold'
                    : 'bg-[#0c0c0e] text-[#eeeee2]/60 hover:text-[#eeeee2]'
                }`}
              >
                <Sparkles className="w-3.5 h-3.5 shrink-0" />
                <span>Look</span>
              </button>
            </div>
          </div>

          {/* Scrollable Tools Body */}
          <div
            className={`flex-1 overflow-y-auto studio-scroll p-5 flex-col gap-6 ${
              hideNonEssentialControls ? 'hidden' : 'flex'
            }`}
          >
            {/* Always-Accessible Visual Themes / Theme Engine Dropdown */}
            <div className="flex flex-col gap-2 pb-4 border-b border-[#eeeee2]/12">
              <div className="flex items-center justify-between gap-2">
                <label
                  htmlFor="visualThemesSelect"
                  className="text-[11px] font-mono uppercase tracking-[0.14em] text-[#eeeee2]/75 flex items-center gap-1.5"
                >
                  <Palette className="w-3.5 h-3.5 text-[#00ff66]" />
                  <span>Visual Themes</span>
                </label>
                <span className="text-[10px] font-mono text-[#eeeee2]/45 truncate max-w-[170px]">
                  {activeThemePreset.subtitle}
                </span>
              </div>
              <select
                id="visualThemesSelect"
                value={visualThemeId}
                onChange={(e) =>
                  applyVisualThemePreset(e.target.value as VisualThemePresetId)
                }
                className="w-full bg-[#0c0c0e] border border-[#eeeee2]/15 px-3 py-2 text-xs font-mono text-[#eeeee2] focus:outline-none focus:border-[#00ff66]"
              >
                {VISUAL_THEME_PRESETS.map((preset) => (
                  <option key={preset.id} value={preset.id}>
                    {preset.label}
                  </option>
                ))}
              </select>
            </div>

            {activeTab === 'source' && (
              <>
                {/* Source Selection */}
                <section className="flex flex-col gap-3">
                  <div className="flex items-center justify-between">
                    <h2
                      className="text-xs font-extrabold uppercase tracking-wider text-[#00ff66] flex items-center gap-2"
                      style={{ fontFamily: 'var(--font-display), sans-serif' }}
                    >
                      <span aria-hidden="true">→</span>
                      <span>Source Selection</span>
                    </h2>
                    <span className="text-[11px] font-mono tabular-nums text-[#eeeee2]/50">
                      {scene ? `${scene.notes.length} notes` : '0 notes'}
                    </span>
                  </div>

                  <div
                    role="button"
                    tabIndex={0}
                    onClick={() => fileInputRef.current?.click()}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' || e.key === ' ') {
                        e.preventDefault();
                        fileInputRef.current?.click();
                      }
                    }}
                    onDragOver={(e) => {
                      e.preventDefault();
                      setIsDragging(true);
                    }}
                    onDragLeave={() => setIsDragging(false)}
                    onDrop={(e) => {
                      e.preventDefault();
                      setIsDragging(false);
                      const f = e.dataTransfer.files?.[0];
                      if (f) void handleFileUpload(f);
                    }}
                    className={`border p-4 text-center cursor-pointer transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#00ff66] ${
                      isDragging
                        ? 'border-[#00ff66] bg-[#00ff66]/10'
                        : 'border-[#eeeee2]/15 bg-[#0c0c0e] hover:border-[#00ff66]/60'
                    }`}
                  >
                    <Upload className="w-4 h-4 mx-auto mb-1.5 text-[#eeeee2]/70" />
                    <div className="font-mono text-[11px] uppercase tracking-wider text-[#eeeee2]">
                      Drop MIDI or Click to Browse
                    </div>
                    <div className="font-mono text-[11px] text-[#00ff66] mt-1 truncate px-2">
                      {sourceLabel}
                    </div>
                    <input
                      ref={fileInputRef}
                      type="file"
                      accept=".mid,.midi"
                      className="hidden"
                      onChange={(e) => {
                        const f = e.target.files?.[0];
                        if (f) void handleFileUpload(f);
                        e.target.value = '';
                      }}
                    />
                  </div>

                  {uploadError && (
                    <p className="text-xs font-mono text-rose-400" role="alert">
                      {uploadError}
                    </p>
                  )}

                  <button
                    type="button"
                    onClick={() => setActiveTab('convert')}
                    className="w-full px-3 py-2 border border-[#eeeee2]/15 bg-[#0c0c0e] hover:border-[#00ff66] text-[11px] font-mono uppercase tracking-wider text-[#eeeee2] hover:text-[#00ff66] transition-colors flex items-center justify-between"
                  >
                    <span className="flex items-center gap-2">
                      <AudioLines className="w-3.5 h-3.5 text-[#00ff66]" />
                      <span>Only have an MP3? Convert MP3 → MIDI</span>
                    </span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>

                  <div className="flex flex-col gap-1.5">
                    <span className="text-[11px] font-mono uppercase tracking-[0.12em] text-[#eeeee2]/50">
                      Built-in Demo Melodies
                    </span>
                    <div className="flex flex-col gap-px bg-[#eeeee2]/12 border border-[#eeeee2]/12">
                      {DEMO_PRESETS.map((preset) => {
                        const isSelected =
                          activeDemoId === preset.id && sourceLabel.includes('(Demo)');
                        return (
                          <button
                            key={preset.id}
                            type="button"
                            disabled={isExporting}
                            onClick={() => loadDemoPreset(preset.id)}
                            className={`w-full text-left px-3 py-2.5 text-xs transition-colors flex items-center justify-between disabled:opacity-45 ${
                              isSelected
                                ? 'bg-[#19231c] text-[#00ff66]'
                                : 'bg-[#141416] text-[#eeeee2]/85 hover:bg-[#1b1b1e]'
                            }`}
                          >
                            <span className="font-medium truncate">{preset.label}</span>
                            <span className="text-[10px] font-mono tabular-nums uppercase tracking-wider shrink-0 ml-2 opacity-75">
                              {isSelected ? `Active · ${preset.subtitle}` : preset.subtitle}
                            </span>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                </section>

                {/* Track & Hand Routing */}
                <section className="flex flex-col gap-3 pt-2 border-t border-[#eeeee2]/12">
                  <div className="flex items-center justify-between">
                    <h2
                      className="text-xs font-extrabold uppercase tracking-wider text-[#00ff66] flex items-center gap-2"
                      style={{ fontFamily: 'var(--font-display), sans-serif' }}
                    >
                      <span aria-hidden="true">→</span>
                      <span>Track Routing</span>
                    </h2>
                    {scene && (
                      <span className="text-[11px] font-mono tabular-nums text-[#eeeee2]/50">
                        {midiNumberToFullName(scene.minMidi)}–{midiNumberToFullName(scene.maxMidi)}
                      </span>
                    )}
                  </div>

                  <label className="flex flex-col gap-1.5">
                    <span className="text-[11px] font-mono uppercase tracking-[0.12em] text-[#eeeee2]/55">
                      Ball 1 (Top / Melody)
                    </span>
                    <select
                      value={ball1TrackIndex}
                      disabled={isExporting || !song}
                      onChange={(e) => setBall1TrackIndex(Number(e.target.value))}
                      className="w-full bg-[#0c0c0e] border border-[#eeeee2]/15 px-3 py-2 text-xs font-mono text-[#eeeee2] disabled:opacity-45 focus:outline-none focus:border-[#00ff66]"
                    >
                      {song ? (
                        song.tracks.map((tr) => (
                          <option key={`b1-${tr.index}`} value={tr.index}>
                            {tr.name} ({tr.noteCount} notes · {midiNumberToFullName(tr.minMidi)}–
                            {midiNumberToFullName(tr.maxMidi)})
                          </option>
                        ))
                      ) : (
                        <option value={0}>No MIDI loaded</option>
                      )}
                    </select>
                  </label>

                  <label className="flex flex-col gap-1.5">
                    <span className="text-[11px] font-mono uppercase tracking-[0.12em] text-[#eeeee2]/55">
                      Ball 2 (Bottom / Bass)
                    </span>
                    <select
                      value={ball2TrackIndex}
                      disabled={isExporting || !enableBall2 || !song}
                      onChange={(e) => setBall2TrackIndex(Number(e.target.value))}
                      className="w-full bg-[#0c0c0e] border border-[#eeeee2]/15 px-3 py-2 text-xs font-mono text-[#eeeee2] disabled:opacity-45 focus:outline-none focus:border-[#00ff66]"
                    >
                      {song ? (
                        song.tracks.map((tr) => (
                          <option key={`b2-${tr.index}`} value={tr.index}>
                            {tr.name} ({tr.noteCount} notes · {midiNumberToFullName(tr.minMidi)}–
                            {midiNumberToFullName(tr.maxMidi)})
                          </option>
                        ))
                      ) : (
                        <option value={0}>No MIDI loaded</option>
                      )}
                    </select>
                  </label>

                  <div className="flex flex-col gap-2 pt-1">
                    <label className="flex items-center gap-2.5 cursor-pointer select-none">
                      <input
                        type="checkbox"
                        checked={enableBall2}
                        disabled={isExporting}
                        onChange={(e) => setEnableBall2(e.target.checked)}
                        className="w-4 h-4 accent-[#00ff66] cursor-pointer"
                      />
                      <span className="text-xs text-[#eeeee2]/85">
                        Enable Ball 2 (Dual-Hand Mode)
                      </span>
                    </label>

                    <label className="flex items-center gap-2.5 cursor-pointer select-none">
                      <input
                        type="checkbox"
                        checked={autoSplitMiddleC}
                        disabled={isExporting}
                        onChange={(e) => setAutoSplitMiddleC(e.target.checked)}
                        className="w-4 h-4 accent-[#00ff66] cursor-pointer"
                      />
                      <span className="text-xs text-[#eeeee2]/85">
                        Auto-Split Single Track at {midiNumberToFullName(splitNote)} ({splitNote})
                      </span>
                    </label>
                  </div>

                  {autoSplitMiddleC && (
                    <div className="flex flex-col gap-2 pt-1">
                      <div className="flex items-center justify-between text-[11px] font-mono uppercase tracking-[0.12em]">
                        <span className="text-[#eeeee2]/55">Split Pitch</span>
                        <span className="tabular-nums text-[#eeeee2]">
                          {midiNumberToFullName(splitNote)} ({splitNote})
                        </span>
                      </div>
                      <input
                        type="range"
                        min={48}
                        max={72}
                        step={1}
                        disabled={isExporting}
                        value={splitNote}
                        onChange={(e) => setSplitNote(Number(e.target.value))}
                        className="studio-slider w-full"
                      />
                    </div>
                  )}

                  <div className="flex flex-col gap-1.5 pt-1">
                    <span className="text-[11px] font-mono uppercase tracking-[0.12em] text-[#eeeee2]/55">
                      MIDI Quantize Grid
                    </span>
                    <div className="grid grid-cols-4 gap-px bg-[#eeeee2]/15 border border-[#eeeee2]/15">
                      {(
                        [
                          { id: 'off', label: 'Off' },
                          { id: '1/4', label: '1/4' },
                          { id: '1/8', label: '1/8' },
                          { id: '1/16', label: '1/16' },
                        ] as { id: QuantizeGrid; label: string }[]
                      ).map((q) => (
                        <button
                          key={q.id}
                          type="button"
                          disabled={isExporting}
                          onClick={() => setQuantizeGrid(q.id)}
                          className={`py-1.5 px-2 text-[11px] font-mono uppercase transition-colors whitespace-nowrap disabled:opacity-45 ${
                            quantizeGrid === q.id
                              ? 'bg-[#00ff66] text-black font-semibold'
                              : 'bg-[#0c0c0e] text-[#eeeee2]/75 hover:text-[#eeeee2]'
                          }`}
                        >
                          {q.label}
                        </button>
                      ))}
                    </div>
                  </div>
                </section>

                {/* Mixer */}
                <section className="flex flex-col gap-4 pt-2 border-t border-[#eeeee2]/12">
                  <h2
                    className="text-xs font-extrabold uppercase tracking-wider text-[#00ff66] flex items-center gap-2"
                    style={{ fontFamily: 'var(--font-display), sans-serif' }}
                  >
                    <span aria-hidden="true">→</span>
                    <span>Mixer & Tempo</span>
                  </h2>

                  <div className="flex flex-col gap-2">
                    <div className="flex items-center justify-between text-[11px] font-mono uppercase tracking-[0.12em]">
                      <span className="text-[#eeeee2]/55">Playback Speed</span>
                      <span className="tabular-nums text-[#eeeee2]">
                        {tempoScale.toFixed(2)}×
                      </span>
                    </div>
                    <input
                      type="range"
                      min={0.5}
                      max={1.5}
                      step={0.05}
                      disabled={isExporting}
                      value={tempoScale}
                      onChange={(e) => {
                        stopPlayback();
                        setTempoScale(Number(e.target.value));
                      }}
                      className="studio-slider w-full"
                    />
                  </div>

                  <div className="flex flex-col gap-2">
                    <div className="flex items-center justify-between text-[11px] font-mono uppercase tracking-[0.12em]">
                      <span className="text-[#eeeee2]/55">Gain</span>
                      <span className="tabular-nums text-[#eeeee2]">{masterVolume}%</span>
                    </div>
                    <input
                      type="range"
                      min={0}
                      max={100}
                      step={1}
                      value={masterVolume}
                      onChange={(e) => setMasterVolume(Number(e.target.value))}
                      className="studio-slider w-full"
                    />
                  </div>

                  <div className="flex flex-col gap-2">
                    <div className="flex items-center justify-between text-[11px] font-mono uppercase tracking-[0.12em]">
                      <span className="text-[#eeeee2]/55">Reverb</span>
                      <span className="tabular-nums text-[#eeeee2]">{reverbMix}%</span>
                    </div>
                    <input
                      type="range"
                      min={0}
                      max={85}
                      step={1}
                      value={reverbMix}
                      onChange={(e) => setReverbMix(Number(e.target.value))}
                      className="studio-slider w-full"
                    />
                  </div>
                </section>
              </>
            )}

            {activeTab === 'convert' && (
              <section className="flex flex-col gap-4">
                <div className="flex items-center justify-between">
                  <h2
                    className="text-xs font-extrabold uppercase tracking-wider text-[#00ff66] flex items-center gap-2"
                    style={{ fontFamily: 'var(--font-display), sans-serif' }}
                  >
                    <span aria-hidden="true">→</span>
                    <span>MP3 / Audio to MIDI</span>
                  </h2>
                  {audioMeta && (
                    <span className="text-[11px] font-mono tabular-nums text-[#eeeee2]/55">
                      {formatClock(audioMeta.duration)}
                    </span>
                  )}
                </div>

                <p className="text-xs text-[#eeeee2]/65 leading-relaxed">
                  Extract pitched notes from any MP3, WAV, or M4A recording in your browser and link the resulting .mid directly into BounceKeys.
                </p>

                <div
                  role="button"
                  tabIndex={0}
                  onClick={() => audioFileInputRef.current?.click()}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault();
                      audioFileInputRef.current?.click();
                    }
                  }}
                  onDragOver={(e) => {
                    e.preventDefault();
                    setIsAudioDragging(true);
                  }}
                  onDragLeave={() => setIsAudioDragging(false)}
                  onDrop={(e) => {
                    e.preventDefault();
                    setIsAudioDragging(false);
                    const f = e.dataTransfer.files?.[0];
                    if (f) void handleAudioFileUpload(f);
                  }}
                  className={`border p-4 text-center cursor-pointer transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#00ff66] ${
                    isAudioDragging
                      ? 'border-[#00ff66] bg-[#00ff66]/10'
                      : 'border-[#eeeee2]/15 bg-[#0c0c0e] hover:border-[#00ff66]/60'
                  }`}
                >
                  <AudioLines className="w-4 h-4 mx-auto mb-1.5 text-[#00ff66]" />
                  <div className="font-mono text-[11px] uppercase tracking-wider text-[#eeeee2]">
                    Drop MP3 / WAV or Click to Browse
                  </div>
                  <div className="font-mono text-[11px] text-[#00ff66] mt-1 truncate px-2">
                    {audioFile ? audioFile.name : 'No audio selected'}
                  </div>
                  <input
                    ref={audioFileInputRef}
                    type="file"
                    accept=".mp3,.wav,.ogg,.m4a,.aac,.flac,audio/*"
                    className="hidden"
                    onChange={(e) => {
                      const f = e.target.files?.[0];
                      if (f) void handleAudioFileUpload(f);
                      e.target.value = '';
                    }}
                  />
                </div>

                {audioPreviewUrl && audioMeta && (
                  <div className="border border-[#eeeee2]/12 bg-[#0c0c0e] p-3 flex flex-col gap-2">
                    <div className="flex items-center justify-between text-[10px] font-mono uppercase tracking-wider text-[#eeeee2]/55 tabular-nums">
                      <span>{Math.round(audioMeta.sampleRate / 1000)} kHz · {audioMeta.channels}ch</span>
                      <span>{formatClock(audioMeta.duration)}</span>
                    </div>
                    <audio controls src={audioPreviewUrl} className="w-full h-8" />
                  </div>
                )}

                {convertError && (
                  <p className="text-xs font-mono text-rose-400" role="alert">
                    {convertError}
                  </p>
                )}

                <div className="flex flex-col gap-1.5">
                  <span className="text-[11px] font-mono uppercase tracking-[0.12em] text-[#eeeee2]/55">
                    Pitch Detection Mode
                  </span>
                  <div className="grid grid-cols-2 gap-px bg-[#eeeee2]/15 border border-[#eeeee2]/15">
                    <button
                      type="button"
                      disabled={isConvertingAudio}
                      onClick={() => setConvertMode('polyphonic')}
                      className={`py-2 px-2 text-[11px] font-mono uppercase transition-colors ${
                        convertMode === 'polyphonic'
                          ? 'bg-[#00ff66] text-black font-semibold'
                          : 'bg-[#0c0c0e] text-[#eeeee2]/75 hover:text-[#eeeee2]'
                      }`}
                    >
                      Piano / Chords
                    </button>
                    <button
                      type="button"
                      disabled={isConvertingAudio}
                      onClick={() => setConvertMode('monophonic')}
                      className={`py-2 px-2 text-[11px] font-mono uppercase transition-colors ${
                        convertMode === 'monophonic'
                          ? 'bg-[#00ff66] text-black font-semibold'
                          : 'bg-[#0c0c0e] text-[#eeeee2]/75 hover:text-[#eeeee2]'
                      }`}
                    >
                      Solo Melody
                    </button>
                  </div>
                </div>

                <div className="flex flex-col gap-2">
                  <div className="flex items-center justify-between text-[11px] font-mono uppercase tracking-[0.12em]">
                    <span className="text-[#eeeee2]/55">Note Sensitivity</span>
                    <span className="tabular-nums text-[#eeeee2]">
                      {Math.round(convertSensitivity * 100)}%
                    </span>
                  </div>
                  <input
                    type="range"
                    min={0.2}
                    max={0.95}
                    step={0.05}
                    disabled={isConvertingAudio}
                    value={convertSensitivity}
                    onChange={(e) => setConvertSensitivity(Number(e.target.value))}
                    className="studio-slider w-full"
                  />
                </div>

                <div className="flex flex-col gap-2">
                  <div className="flex items-center justify-between text-[11px] font-mono uppercase tracking-[0.12em]">
                    <span className="text-[#eeeee2]/55">Min Note Duration</span>
                    <span className="tabular-nums text-[#eeeee2]">{convertMinNoteMs} ms</span>
                  </div>
                  <input
                    type="range"
                    min={50}
                    max={200}
                    step={5}
                    disabled={isConvertingAudio}
                    value={convertMinNoteMs}
                    onChange={(e) => setConvertMinNoteMs(Number(e.target.value))}
                    className="studio-slider w-full"
                  />
                </div>

                <div className="flex flex-col gap-1.5">
                  <span className="text-[11px] font-mono uppercase tracking-[0.12em] text-[#eeeee2]/55">
                    Output Quantize Snap
                  </span>
                  <div className="grid grid-cols-3 gap-px bg-[#eeeee2]/15 border border-[#eeeee2]/15">
                    {(['off', '1/8', '1/16'] as ConverterQuantize[]).map((q) => (
                      <button
                        key={q}
                        type="button"
                        disabled={isConvertingAudio}
                        onClick={() => setConvertQuantize(q)}
                        className={`py-1.5 px-2 text-[11px] font-mono uppercase transition-colors ${
                          convertQuantize === q
                            ? 'bg-[#00ff66] text-black font-semibold'
                            : 'bg-[#0c0c0e] text-[#eeeee2]/75 hover:text-[#eeeee2]'
                        }`}
                      >
                        {q === 'off' ? 'Off' : q}
                      </button>
                    ))}
                  </div>
                </div>

                <label className="flex items-center gap-2.5 cursor-pointer select-none">
                  <input
                    type="checkbox"
                    checked={autoLinkToStudio}
                    onChange={(e) => setAutoLinkToStudio(e.target.checked)}
                    className="w-4 h-4 accent-[#00ff66] cursor-pointer"
                  />
                  <span className="text-xs text-[#eeeee2]/85">
                    Auto-link converted MIDI into BounceKeys
                  </span>
                </label>

                <button
                  type="button"
                  disabled={!audioMeta || isConvertingAudio || isExporting}
                  onClick={() => void runMp3ToMidiConversion()}
                  className="w-full py-3 px-4 bg-[#00ff66] text-black hover:bg-[#3bff88] text-xs font-extrabold uppercase tracking-wider transition-colors disabled:opacity-45"
                  style={{ fontFamily: 'var(--font-display), sans-serif' }}
                >
                  {isConvertingAudio ? 'Converting Audio...' : 'Convert MP3 to .MID'}
                </button>

                {isConvertingAudio && (
                  <div className="border border-[#00ff66]/50 bg-[#0c0c0e] p-3 flex flex-col gap-1.5">
                    <div className="flex items-center justify-between text-[10px] font-mono uppercase tracking-wider">
                      <span className="text-[#00ff66]">{convertStage}</span>
                      <span className="tabular-nums text-[#eeeee2]">{convertProgress}%</span>
                    </div>
                    <div className="h-1.5 w-full bg-[#eeeee2]/15 overflow-hidden">
                      <div
                        className="h-full bg-[#00ff66] transition-[width] duration-150"
                        style={{ width: `${convertProgress}%` }}
                      />
                    </div>
                  </div>
                )}

                {convertResult && (
                  <div className="border border-[#00ff66]/60 bg-[#0c0c0e] p-3.5 flex flex-col gap-3">
                    <div className="flex items-center justify-between text-[11px] font-mono uppercase tracking-wider">
                      <span className="text-[#00ff66] font-semibold">MIDI Ready</span>
                      <span className="tabular-nums text-[#eeeee2]/70">
                        {convertResult.estimatedBpm} BPM · {convertResult.noteCount} notes
                      </span>
                    </div>
                    <div className="text-[11px] font-mono text-[#eeeee2]/65 tabular-nums flex items-center justify-between">
                      <span>
                        Range {midiNumberToFullName(convertResult.minMidi)}–
                        {midiNumberToFullName(convertResult.maxMidi)}
                      </span>
                      <span>
                        R:{convertResult.melodyCount} / L:{convertResult.bassCount}
                      </span>
                    </div>
                    <div className="grid grid-cols-2 gap-2">
                      <button
                        type="button"
                        onClick={linkConvertedMidiToApp}
                        className="py-2 px-2.5 bg-[#00ff66] text-black hover:bg-[#3bff88] text-[11px] font-mono font-semibold uppercase tracking-wider transition-colors"
                      >
                        Load in Studio
                      </button>
                      <button
                        type="button"
                        onClick={downloadConvertedMidi}
                        className="py-2 px-2.5 border border-[#eeeee2]/25 hover:border-[#00ff66] text-[#eeeee2] hover:text-[#00ff66] text-[11px] font-mono uppercase tracking-wider transition-colors flex items-center justify-center gap-1.5"
                      >
                        <Download className="w-3.5 h-3.5" />
                        <span>Save .MID</span>
                      </button>
                    </div>
                  </div>
                )}
              </section>
            )}

            {activeTab === 'physics' && (
              <section className="flex flex-col gap-5">
                <div className="flex items-center justify-between">
                  <h2
                    className="text-xs font-extrabold uppercase tracking-wider text-[#00ff66] flex items-center gap-2"
                    style={{ fontFamily: 'var(--font-display), sans-serif' }}
                  >
                    <span aria-hidden="true">→</span>
                    <span>Physics & Bloom</span>
                  </h2>
                  <button
                    type="button"
                    onClick={resetPhysicsDefaults}
                    className="text-[11px] font-mono uppercase tracking-wider text-[#eeeee2]/60 hover:text-[#00ff66] transition-colors"
                  >
                    Reset defaults
                  </button>
                </div>

                <div className="flex flex-col gap-2">
                  <div className="flex items-center justify-between text-[11px] font-mono uppercase tracking-[0.12em]">
                    <span className="text-[#eeeee2]/55">Scroll Speed</span>
                    <span className="tabular-nums text-[#eeeee2]">{scrollSpeed} px/s</span>
                  </div>
                  <input
                    type="range"
                    min={220}
                    max={680}
                    step={10}
                    value={scrollSpeed}
                    onChange={(e) => setScrollSpeed(Number(e.target.value))}
                    className="studio-slider w-full"
                  />
                </div>

                <div className="flex flex-col gap-2">
                  <div className="flex items-center justify-between text-[11px] font-mono uppercase tracking-[0.12em]">
                    <span className="text-[#eeeee2]/55">Bounce Arc Height</span>
                    <span className="tabular-nums text-[#eeeee2]">
                      {bounceHeight.toFixed(2)}×
                    </span>
                  </div>
                  <input
                    type="range"
                    min={0.4}
                    max={2.0}
                    step={0.05}
                    value={bounceHeight}
                    onChange={(e) => setBounceHeight(Number(e.target.value))}
                    className="studio-slider w-full"
                  />
                </div>

                <div className="flex flex-col gap-2">
                  <div className="flex items-center justify-between text-[11px] font-mono uppercase tracking-[0.12em]">
                    <span className="text-[#eeeee2]/55">Ball Size</span>
                    <span className="tabular-nums text-[#eeeee2]">{ballRadius} px</span>
                  </div>
                  <input
                    type="range"
                    min={10}
                    max={28}
                    step={1}
                    value={ballRadius}
                    onChange={(e) => setBallRadius(Number(e.target.value))}
                    className="studio-slider w-full"
                  />
                </div>

                <div className="flex flex-col gap-2">
                  <div className="flex items-center justify-between text-[11px] font-mono uppercase tracking-[0.12em]">
                    <span className="text-[#eeeee2]/55">Comet Trail Length</span>
                    <span className="tabular-nums text-[#eeeee2]">
                      {Math.round(trailLength * 100)}%
                    </span>
                  </div>
                  <input
                    type="range"
                    min={0}
                    max={1}
                    step={0.05}
                    value={trailLength}
                    onChange={(e) => setTrailLength(Number(e.target.value))}
                    className="studio-slider w-full"
                  />
                </div>

                <div className="flex flex-col gap-2">
                  <div className="flex items-center justify-between text-[11px] font-mono uppercase tracking-[0.12em]">
                    <span className="text-[#eeeee2]/55">Playhead Position</span>
                    <span className="tabular-nums text-[#eeeee2]">
                      {Math.round(playheadRatio * 100)}%
                    </span>
                  </div>
                  <input
                    type="range"
                    min={0.2}
                    max={0.5}
                    step={0.01}
                    value={playheadRatio}
                    onChange={(e) => setPlayheadRatio(Number(e.target.value))}
                    className="studio-slider w-full"
                  />
                </div>

                <div className="flex flex-col gap-2">
                  <div className="flex items-center justify-between text-[11px] font-mono uppercase tracking-[0.12em]">
                    <span className="text-[#eeeee2]/55">Bloom Intensity</span>
                    <span className="tabular-nums text-[#eeeee2]">
                      {Math.round(bloomIntensity * 100)}%
                    </span>
                  </div>
                  <input
                    type="range"
                    min={0}
                    max={2}
                    step={0.05}
                    value={bloomIntensity}
                    onChange={(e) => setBloomIntensity(Number(e.target.value))}
                    className="studio-slider w-full"
                  />
                </div>

                <label className="flex items-center gap-2.5 cursor-pointer select-none pt-1">
                  <input
                    type="checkbox"
                    checked={showParticleBurst}
                    onChange={(e) => setShowParticleBurst(e.target.checked)}
                    className="w-4 h-4 accent-[#00ff66] cursor-pointer"
                  />
                  <span className="text-xs text-[#eeeee2]/85">
                    Impact Particle Burst
                  </span>
                </label>
              </section>
            )}

            {activeTab === 'visuals' && (
              <>
                <section className="flex flex-col gap-4">
                  <h2
                    className="text-xs font-extrabold uppercase tracking-wider text-[#00ff66] flex items-center gap-2"
                    style={{ fontFamily: 'var(--font-display), sans-serif' }}
                  >
                    <span aria-hidden="true">→</span>
                    <span>Palette & Glow</span>
                  </h2>

                  <div className="flex flex-col gap-1.5">
                    <span className="text-[11px] font-mono uppercase tracking-[0.12em] text-[#eeeee2]/55">
                      Background Gradient
                    </span>
                    <div className="grid grid-cols-2 gap-px bg-[#eeeee2]/12 border border-[#eeeee2]/12">
                      {(Object.keys(BG_THEMES) as BgThemeId[]).map((id) => (
                        <button
                          key={id}
                          type="button"
                          onClick={() => setBgTheme(id)}
                          className={`px-3 py-2 text-xs font-mono text-left transition-colors flex items-center gap-2 ${
                            bgTheme === id
                              ? 'bg-[#19231c] text-[#00ff66]'
                              : 'bg-[#0c0c0e] text-[#eeeee2]/75 hover:text-[#eeeee2]'
                          }`}
                        >
                          <span
                            className="w-2.5 h-2.5 shrink-0 border border-[#eeeee2]/30"
                            style={{ backgroundColor: BG_THEMES[id].bottom }}
                          />
                          <span className="truncate">{BG_THEMES[id].label}</span>
                        </button>
                      ))}
                    </div>
                  </div>

                  <div className="flex flex-col gap-1.5">
                    <span className="text-[11px] font-mono uppercase tracking-[0.12em] text-[#eeeee2]/55">
                      Note Bar Color Mode
                    </span>
                    <div className="grid grid-cols-3 gap-px bg-[#eeeee2]/12 border border-[#eeeee2]/12">
                      {(
                        [
                          { id: 'pitch', label: 'Pitch' },
                          { id: 'sunset', label: 'Sunset' },
                          { id: 'mono', label: 'Mono' },
                          { id: 'ice', label: 'Aurora' },
                          { id: 'ball', label: 'Balls' },
                        ] as { id: NoteColorMode; label: string }[]
                      ).map((mode) => (
                        <button
                          key={mode.id}
                          type="button"
                          onClick={() => setNoteColorMode(mode.id)}
                          className={`py-2 px-2 text-[11px] font-mono uppercase transition-colors whitespace-nowrap ${
                            noteColorMode === mode.id
                              ? 'bg-[#00ff66] text-black font-semibold'
                              : 'bg-[#0c0c0e] text-[#eeeee2]/75 hover:text-[#eeeee2]'
                          }`}
                        >
                          {mode.label}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-3 pt-1">
                    <div className="flex flex-col gap-1.5">
                      <span className="text-[11px] font-mono uppercase tracking-[0.12em] text-[#eeeee2]/55">
                        Ball 1 Color
                      </span>
                      <div className="flex items-center gap-1.5">
                        <input
                          type="color"
                          aria-label="Ball 1 Color"
                          value={ball1Color}
                          onChange={(e) => setBall1Color(e.target.value)}
                          className="w-7 h-7 bg-transparent border border-[#eeeee2]/20 cursor-pointer p-0.5"
                        />
                        {BALL1_PRESETS.map((hex) => (
                          <button
                            key={hex}
                            type="button"
                            aria-label={`Set Ball 1 color ${hex}`}
                            onClick={() => setBall1Color(hex)}
                            className={`w-5 h-5 border transition-transform ${
                              ball1Color.toUpperCase() === hex
                                ? 'border-[#00ff66] scale-110'
                                : 'border-[#eeeee2]/25 hover:scale-105'
                            }`}
                            style={{ backgroundColor: hex }}
                          />
                        ))}
                      </div>
                    </div>

                    <div className="flex flex-col gap-1.5">
                      <span className="text-[11px] font-mono uppercase tracking-[0.12em] text-[#eeeee2]/55">
                        Ball 2 Color
                      </span>
                      <div className="flex items-center gap-1.5">
                        <input
                          type="color"
                          aria-label="Ball 2 Color"
                          value={ball2Color}
                          onChange={(e) => setBall2Color(e.target.value)}
                          className="w-7 h-7 bg-transparent border border-[#eeeee2]/20 cursor-pointer p-0.5"
                        />
                        {BALL2_PRESETS.map((hex) => (
                          <button
                            key={hex}
                            type="button"
                            aria-label={`Set Ball 2 color ${hex}`}
                            onClick={() => setBall2Color(hex)}
                            className={`w-5 h-5 border transition-transform ${
                              ball2Color.toUpperCase() === hex
                                ? 'border-[#00ff66] scale-110'
                                : 'border-[#eeeee2]/25 hover:scale-105'
                            }`}
                            style={{ backgroundColor: hex }}
                          />
                        ))}
                      </div>
                    </div>
                  </div>

                  <div className="flex flex-col gap-2 pt-1">
                    <div className="flex items-center justify-between text-[11px] font-mono uppercase tracking-[0.12em]">
                      <span className="text-[#eeeee2]/55">Bloom Intensity</span>
                      <span className="tabular-nums text-[#eeeee2]">
                        {Math.round(bloomIntensity * 100)}%
                      </span>
                    </div>
                    <input
                      type="range"
                      min={0}
                      max={2}
                      step={0.05}
                      value={bloomIntensity}
                      onChange={(e) => setBloomIntensity(Number(e.target.value))}
                      className="studio-slider w-full"
                    />
                  </div>

                  <div className="flex flex-col gap-2 pt-1">
                    <label className="flex items-center gap-2.5 cursor-pointer select-none">
                      <input
                        type="checkbox"
                        checked={showParticleBurst}
                        onChange={(e) => setShowParticleBurst(e.target.checked)}
                        className="w-4 h-4 accent-[#00ff66] cursor-pointer"
                      />
                      <span className="text-xs text-[#eeeee2]/85">
                        Impact Particle Burst
                      </span>
                    </label>

                    <label className="flex items-center gap-2.5 cursor-pointer select-none">
                      <input
                        type="checkbox"
                        checked={showNoteLabels}
                        onChange={(e) => setShowNoteLabels(e.target.checked)}
                        className="w-4 h-4 accent-[#00ff66] cursor-pointer"
                      />
                      <span className="text-xs text-[#eeeee2]/85">
                        Show Note Name Labels (C, D, F#)
                      </span>
                    </label>

                    <label className="flex items-center gap-2.5 cursor-pointer select-none">
                      <input
                        type="checkbox"
                        checked={showGridLines}
                        onChange={(e) => setShowGridLines(e.target.checked)}
                        className="w-4 h-4 accent-[#00ff66] cursor-pointer"
                      />
                      <span className="text-xs text-[#eeeee2]/85">
                        Show Piano-Roll & Beat Grid Lines
                      </span>
                    </label>

                    <label className="flex items-center gap-2.5 cursor-pointer select-none">
                      <input
                        type="checkbox"
                        checked={showRipples}
                        onChange={(e) => setShowRipples(e.target.checked)}
                        className="w-4 h-4 accent-[#00ff66] cursor-pointer"
                      />
                      <span className="text-xs text-[#eeeee2]/85">
                        Show Note Impact Ripples
                      </span>
                    </label>
                  </div>
                </section>

                <section className="flex flex-col gap-3 pt-2 border-t border-[#eeeee2]/12">
                  <h2
                    className="text-xs font-extrabold uppercase tracking-wider text-[#00ff66] flex items-center gap-2"
                    style={{ fontFamily: 'var(--font-display), sans-serif' }}
                  >
                    <span aria-hidden="true">→</span>
                    <span>Viral Hooks & Text</span>
                  </h2>
                  <label className="flex flex-col gap-1.5">
                    <span className="text-[11px] font-mono uppercase tracking-[0.12em] text-[#eeeee2]/55">
                      Hook Text (First 4s)
                    </span>
                    <input
                      type="text"
                      value={hookText}
                      onChange={(e) => setHookText(e.target.value)}
                      placeholder="GUESS THE SONG"
                      className="w-full bg-[#0c0c0e] border border-[#eeeee2]/15 px-3 py-2 text-xs font-mono text-[#eeeee2] placeholder:text-[#eeeee2]/30 focus:outline-none focus:border-[#00ff66]"
                    />
                  </label>
                  <label className="flex flex-col gap-1.5">
                    <span className="text-[11px] font-mono uppercase tracking-[0.12em] text-[#eeeee2]/55">
                      Song Title Reveal (Outro)
                    </span>
                    <input
                      type="text"
                      value={revealTitle}
                      onChange={(e) => setRevealTitle(e.target.value)}
                      placeholder="Song Title"
                      className="w-full bg-[#0c0c0e] border border-[#eeeee2]/15 px-3 py-2 text-xs font-mono text-[#eeeee2] placeholder:text-[#eeeee2]/30 focus:outline-none focus:border-[#00ff66]"
                    />
                  </label>
                  <label className="flex flex-col gap-1.5">
                    <span className="text-[11px] font-mono uppercase tracking-[0.12em] text-[#eeeee2]/55">
                      Creator Watermark (Optional)
                    </span>
                    <input
                      type="text"
                      value={watermarkText}
                      onChange={(e) => setWatermarkText(e.target.value)}
                      placeholder="@yourchannel"
                      className="w-full bg-[#0c0c0e] border border-[#eeeee2]/15 px-3 py-2 text-xs font-mono text-[#eeeee2] placeholder:text-[#eeeee2]/30 focus:outline-none focus:border-[#00ff66]"
                    />
                  </label>
                </section>
              </>
            )}
          </div>

          {/* Minimalist Mode Hover Hint */}
          {hideNonEssentialControls && (
            <div className="flex-1 flex flex-col items-center justify-center p-6 text-center gap-3">
              <p className="text-xs font-mono uppercase tracking-wider text-[#eeeee2]/55 leading-relaxed">
                Minimalist mode active — hover or focus panel to reveal controls.
              </p>
              <button
                type="button"
                onClick={() => setIsPanelInteracting(true)}
                className="px-3.5 py-2 text-[11px] font-mono uppercase tracking-wider text-[#eeeee2] bg-[#0c0c0e] hover:border-[#00ff66] hover:text-[#00ff66] border border-[#eeeee2]/20 transition-colors"
              >
                Show Controls
              </button>
            </div>
          )}

          {/* Pinned Bottom Action Grid (.action-grid) */}
          <div className="shrink-0 p-5 border-t border-[#eeeee2]/15 bg-[#141416] flex flex-col gap-2.5">
            {!isExporting ? (
              <div className="grid grid-cols-2 gap-2">
                <div className="col-span-2 flex flex-col gap-1">
                  <span className="text-[10px] font-mono uppercase tracking-[0.14em] text-[#eeeee2]/50">
                    Export Target ({activeExportProfile.width}×{activeExportProfile.height} ·{' '}
                    {activeExportProfile.fps} FPS)
                  </span>
                  <select
                    aria-label="Export Target Profile"
                    value={exportProfileId}
                    onChange={(e) =>
                      setExportProfileId(e.target.value as ExportProfileId)
                    }
                    className="w-full bg-[#0c0c0e] border border-[#eeeee2]/15 px-2.5 py-2 text-[11px] font-mono text-[#eeeee2] focus:outline-none focus:border-[#00ff66]"
                  >
                    {EXPORT_PROFILES.map((prof) => (
                      <option key={`dock-${prof.id}`} value={prof.id}>
                        {prof.label} · {prof.ratioLabel} ({prof.width}×{prof.height})
                      </option>
                    ))}
                  </select>
                </div>
                <button
                  type="button"
                  onClick={startReelExport}
                  disabled={!song}
                  className="col-span-2 bg-[#00ff66] text-black hover:bg-[#3bff88] py-3.5 px-4 text-xs font-extrabold uppercase tracking-wider transition-colors flex items-center justify-center gap-2 disabled:opacity-45 whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#eeeee2]"
                  style={{ fontFamily: 'var(--font-display), sans-serif' }}
                >
                  <Film className="w-4 h-4 shrink-0" />
                  <span>Begin Export ({activeExportProfile.ratioLabel})</span>
                </button>
                <button
                  type="button"
                  onClick={resetAllStudio}
                  disabled={isExporting}
                  title="Clear MIDI and reset studio to defaults"
                  className="py-2.5 px-3 text-[11px] font-mono uppercase tracking-wider text-[#eeeee2] bg-transparent hover:border-rose-400 hover:text-rose-300 border border-[#eeeee2]/20 transition-colors flex items-center justify-center gap-1.5 whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#00ff66]"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  <span>Reset All</span>
                </button>
                <button
                  type="button"
                  onClick={() =>
                    setExportProfileId((prev) => {
                      const idx = EXPORT_PROFILES.findIndex((p) => p.id === prev);
                      return EXPORT_PROFILES[(idx + 1) % EXPORT_PROFILES.length].id;
                    })
                  }
                  disabled={isExporting}
                  title="Cycle social media export dimensions"
                  className="py-2.5 px-3 text-[11px] font-mono uppercase tracking-wider text-[#eeeee2] bg-transparent hover:border-[#00ff66] hover:text-[#00ff66] border border-[#eeeee2]/20 transition-colors flex items-center justify-center gap-1.5 whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#00ff66]"
                >
                  <Maximize2 className="w-3.5 h-3.5" />
                  <span>Next Size</span>
                </button>
              </div>
            ) : (
              <div className="border border-[#00ff66] bg-[#0c0c0e] p-3 flex flex-col gap-2">
                <div className="flex items-center justify-between text-[11px] font-mono uppercase tracking-wider">
                  <span className="text-[#00ff66]">{exportMessage}</span>
                  <span className="tabular-nums text-[#eeeee2]">{exportProgress}%</span>
                </div>
                <div className="h-1.5 w-full bg-[#eeeee2]/15 overflow-hidden">
                  <div
                    className="h-full bg-[#00ff66] transition-[width] duration-150"
                    style={{ width: `${exportProgress}%` }}
                  />
                </div>
                <button
                  type="button"
                  onClick={cancelExport}
                  className="mt-1 py-2 px-3 border border-rose-400/50 text-[11px] font-mono uppercase tracking-wider text-rose-300 bg-rose-500/10 hover:bg-rose-500/20 transition-colors flex items-center justify-center gap-1.5"
                >
                  <Square className="w-3 h-3" />
                  <span>Cancel Export</span>
                </button>
              </div>
            )}

            <div className="pt-1 text-center font-mono text-[10px] uppercase tracking-[0.16em] text-[#eeeee2]/40">
              BounceKeys Studio · Built for Creators
            </div>
          </div>
        </aside>
      </main>
    </div>
  );
}
