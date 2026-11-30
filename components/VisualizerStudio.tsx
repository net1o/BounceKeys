'use client';

import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Midi } from '@tonejs/midi';
import * as Tone from 'tone';
import {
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
  CANVAS_HEIGHT,
  CANVAS_WIDTH,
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
  BG_THEMES,
  BgThemeId,
  NoteColorMode,
  ReelCanvasEngine,
  VISUAL_THEME_PRESETS,
  VisualThemePresetId,
} from '@/lib/canvas-renderer';
import { generateStandaloneHtml } from '@/lib/standalone-html';

type StudioTab = 'source' | 'physics' | 'visuals';
type StudioUiLayout = 'default' | 'minimalist';
type CanvasAspectMode = 'vertical' | 'landscape';

const BALL1_PRESETS = ['#FF2E54', '#FB7185', '#F8FAFC', '#34D399'];
const BALL2_PRESETS = ['#22D3EE', '#FBBF24', '#94A3B8', '#67E8F9'];

function formatClock(seconds: number): string {
  const safe = Math.max(0, Math.floor(seconds));
  const m = Math.floor(safe / 60);
  const s = safe % 60;
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

export default function VisualizerStudio() {
  // Active Sidebar Tab & Studio Layout / Aspect Mode
  const [activeTab, setActiveTab] = useState<StudioTab>('source');
  const [uiLayout, setUiLayout] = useState<StudioUiLayout>('default');
  const [isPanelInteracting, setIsPanelInteracting] = useState<boolean>(false);
  const [aspectMode, setAspectMode] = useState<CanvasAspectMode>('vertical');

  const canvasW = aspectMode === 'vertical' ? CANVAS_WIDTH : 1920;
  const canvasH = aspectMode === 'vertical' ? CANVAS_HEIGHT : 1080;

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

  // DOM & Engine refs
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const rendererRef = useRef<ReelCanvasEngine | null>(null);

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
    setAspectMode('vertical');
  }, [isExporting, stopPlayback]);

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

    const canvasStream = canvas.captureStream(60);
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
      videoBitsPerSecond: 12_000_000,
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
        a.download = `reel-video.${ext}`;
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
    setExportMessage('Starting 60 FPS capture...');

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
    <div
      className="min-h-screen lg:h-screen flex flex-col text-slate-100 lg:overflow-hidden transition-colors duration-200"
      style={{ backgroundColor: activeThemePreset.uiSurfaceBg }}
    >
      {/* Top Bar Contract: Brand wordmark — unboxed metadata — layout & export actions */}
      <header
        className="h-14 shrink-0 px-6 border-b border-white/[0.08] flex items-center justify-between gap-6 transition-colors duration-200"
        style={{ backgroundColor: activeThemePreset.uiPanelBg }}
      >
        <span
          className="text-lg font-bold tracking-tight text-white whitespace-nowrap shrink-0"
          style={{ fontFamily: 'var(--font-display), sans-serif' }}
        >
          BounceKeys
        </span>

        <div className="hidden md:flex items-center gap-3 text-xs text-slate-400 truncate font-mono tabular-nums">
          <span className="text-slate-200 truncate max-w-[200px]">
            {song ? song.title : 'No MIDI Loaded'}
          </span>
          <span aria-hidden="true">·</span>
          <span>
            {song ? `${Math.round(song.bpm * tempoScale)} BPM` : '-- BPM'}
          </span>
          <span aria-hidden="true">·</span>
          <span>{formatClock(effectiveDuration)}</span>
          <span aria-hidden="true">·</span>
          <span>
            {canvasW}×{canvasH}
          </span>
          <span aria-hidden="true">·</span>
          <span>{audioEngineLabel}</span>
        </div>

        <div className="flex items-center gap-2.5 shrink-0">
          <button
            type="button"
            onClick={() =>
              setUiLayout((prev) => (prev === 'default' ? 'minimalist' : 'default'))
            }
            className="px-3 py-1.5 text-xs font-medium text-slate-200 bg-white/[0.05] hover:bg-white/[0.1] border border-white/[0.1] rounded-lg transition-colors flex items-center gap-2 whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rose-500"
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
            className="px-3.5 py-1.5 text-xs font-medium text-slate-200 bg-white/[0.05] hover:bg-white/[0.1] border border-white/[0.1] rounded-lg transition-colors flex items-center gap-2 whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rose-500"
          >
            <Download className="w-3.5 h-3.5" />
            <span>Download index.html</span>
          </button>
        </div>
      </header>

      {/* Main Studio Workspace */}
      <main
        className={`flex-1 grid grid-cols-1 min-h-0 transition-all duration-200 ${
          hideNonEssentialControls
            ? 'lg:grid-cols-[300px_1fr]'
            : 'lg:grid-cols-[440px_1fr]'
        }`}
      >
        {/* Left Control Panel */}
        <aside
          onMouseEnter={() => setIsPanelInteracting(true)}
          onMouseLeave={() => setIsPanelInteracting(false)}
          onFocus={() => setIsPanelInteracting(true)}
          onBlur={(e) => {
            if (!e.currentTarget.contains(e.relatedTarget as Node | null)) {
              setIsPanelInteracting(false);
            }
          }}
          className="border-b lg:border-b-0 lg:border-r border-white/[0.08] flex flex-col min-h-0 transition-colors duration-200"
          style={{ backgroundColor: activeThemePreset.uiPanelBg }}
        >
          {/* Segmented Tab Switcher (hidden cleanly in Minimalist mode until hovered/focused) */}
          <div
            className={`px-5 pt-4 pb-3 border-b border-white/[0.07] shrink-0 ${
              hideNonEssentialControls ? 'hidden' : 'block'
            }`}
          >
            <div className="grid grid-cols-3 gap-1 p-1 bg-[#0B0F17] rounded-lg border border-white/[0.06]">
              <button
                type="button"
                onClick={() => setActiveTab('source')}
                className={`py-2 px-2.5 rounded-md text-xs font-medium transition-colors flex items-center justify-center gap-1.5 whitespace-nowrap shrink-0 ${
                  activeTab === 'source'
                    ? 'bg-white/[0.1] text-white'
                    : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                <Music className="w-3.5 h-3.5" />
                <span>Source & Mix</span>
              </button>
              <button
                type="button"
                onClick={() => setActiveTab('physics')}
                className={`py-2 px-2.5 rounded-md text-xs font-medium transition-colors flex items-center justify-center gap-1.5 whitespace-nowrap shrink-0 ${
                  activeTab === 'physics'
                    ? 'bg-white/[0.1] text-white'
                    : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                <Sliders className="w-3.5 h-3.5" />
                <span>Physics</span>
              </button>
              <button
                type="button"
                onClick={() => setActiveTab('visuals')}
                className={`py-2 px-2.5 rounded-md text-xs font-medium transition-colors flex items-center justify-center gap-1.5 whitespace-nowrap shrink-0 ${
                  activeTab === 'visuals'
                    ? 'bg-white/[0.1] text-white'
                    : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                <Sparkles className="w-3.5 h-3.5" />
                <span>Look & Text</span>
              </button>
            </div>
          </div>

          {/* Scrollable Tab Body (aside > div:nth-of-type(2) — Focus Selector 4) */}
          <div
            className={`flex-1 overflow-y-auto studio-scroll p-5 flex-col gap-5 ${
              hideNonEssentialControls ? 'hidden' : 'flex'
            }`}
          >
            {/* Always-Accessible Visual Themes Dropdown inside side panel container */}
            <div className="flex flex-col gap-1.5 pb-4 border-b border-white/[0.07]">
              <div className="flex items-center justify-between">
                <label
                  htmlFor="visualThemesSelect"
                  className="text-xs font-semibold text-slate-200 flex items-center gap-1.5"
                >
                  <Palette className="w-3.5 h-3.5 text-slate-300" />
                  <span>Visual Themes</span>
                </label>
                <span className="text-[11px] text-slate-400 truncate max-w-[185px]">
                  {activeThemePreset.subtitle}
                </span>
              </div>
              <select
                id="visualThemesSelect"
                value={visualThemeId}
                onChange={(e) =>
                  applyVisualThemePreset(e.target.value as VisualThemePresetId)
                }
                className="w-full bg-[#0B0F17] border border-white/[0.12] rounded-lg px-3 py-2 text-xs text-slate-100 focus:outline-none focus:ring-2 focus:ring-rose-500"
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
                {/* MIDI Upload & Built-in Demo Presets */}
                <section className="flex flex-col gap-3">
                  <div className="flex items-center justify-between">
                    <h2
                      className="text-sm font-semibold text-slate-100"
                      style={{ fontFamily: 'var(--font-display), sans-serif' }}
                    >
                      01. MIDI Source
                    </h2>
                    <span className="text-xs text-slate-400 font-mono tabular-nums">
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
                    className={`rounded-xl border border-dashed p-4 text-center cursor-pointer transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rose-500 ${
                      isDragging
                        ? 'border-rose-500 bg-rose-500/10'
                        : 'border-white/15 bg-white/[0.02] hover:border-white/30 hover:bg-white/[0.04]'
                    }`}
                  >
                    <Upload className="w-5 h-5 mx-auto mb-1.5 text-slate-300" />
                    <div className="text-xs font-medium text-slate-200">
                      Drop a .mid / .midi file or click to browse
                    </div>
                    <div className="text-xs text-slate-400 mt-1 truncate px-2">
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
                    <p className="text-xs text-rose-400" role="alert">
                      {uploadError}
                    </p>
                  )}

                  <div className="flex flex-col gap-1.5">
                    <span className="text-xs text-slate-400">Built-in Demo Melodies</span>
                    <div className="grid grid-cols-1 gap-1.5">
                      {DEMO_PRESETS.map((preset) => (
                        <button
                          key={preset.id}
                          type="button"
                          disabled={isExporting}
                          onClick={() => loadDemoPreset(preset.id)}
                          className={`w-full text-left px-3 py-2 rounded-lg border text-xs transition-colors flex items-center justify-between disabled:opacity-45 ${
                            activeDemoId === preset.id && sourceLabel.includes('(Demo)')
                              ? 'bg-white/[0.1] border-white/30 text-white'
                              : 'bg-[#0B0F17] border-white/[0.08] text-slate-300 hover:border-white/20'
                          }`}
                        >
                          <span className="font-medium truncate">{preset.label}</span>
                          <span className="text-[11px] text-slate-400 font-mono tabular-nums shrink-0 ml-2">
                            {preset.subtitle}
                          </span>
                        </button>
                      ))}
                    </div>
                  </div>
                </section>

                <div className="h-px bg-white/[0.07]" />

                {/* Track & Hand Assignment */}
                <section className="flex flex-col gap-3">
                  <div className="flex items-center justify-between">
                    <h2
                      className="text-sm font-semibold text-slate-100"
                      style={{ fontFamily: 'var(--font-display), sans-serif' }}
                    >
                      02. Track & Hand Routing
                    </h2>
                    {scene && (
                      <span className="text-xs text-slate-400 font-mono tabular-nums">
                        {midiNumberToFullName(scene.minMidi)}–{midiNumberToFullName(scene.maxMidi)}
                      </span>
                    )}
                  </div>

                  <label className="flex flex-col gap-1.5">
                    <span className="text-xs text-slate-400">Ball 1 (Top / Melody)</span>
                    <select
                      value={ball1TrackIndex}
                      disabled={isExporting || !song}
                      onChange={(e) => setBall1TrackIndex(Number(e.target.value))}
                      className="w-full bg-[#0B0F17] border border-white/[0.1] rounded-lg px-3 py-2 text-xs text-slate-100 disabled:opacity-45 focus:outline-none focus:ring-2 focus:ring-rose-500"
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
                    <span className="text-xs text-slate-400">Ball 2 (Bottom / Bass)</span>
                    <select
                      value={ball2TrackIndex}
                      disabled={isExporting || !enableBall2 || !song}
                      onChange={(e) => setBall2TrackIndex(Number(e.target.value))}
                      className="w-full bg-[#0B0F17] border border-white/[0.1] rounded-lg px-3 py-2 text-xs text-slate-100 disabled:opacity-45 focus:outline-none focus:ring-2 focus:ring-rose-500"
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
                        className="w-4 h-4 rounded accent-rose-500 cursor-pointer"
                      />
                      <span className="text-xs text-slate-300">
                        Enable Ball 2 (Dual-Hand Mode)
                      </span>
                    </label>

                    <label className="flex items-center gap-2.5 cursor-pointer select-none">
                      <input
                        type="checkbox"
                        checked={autoSplitMiddleC}
                        disabled={isExporting}
                        onChange={(e) => setAutoSplitMiddleC(e.target.checked)}
                        className="w-4 h-4 rounded accent-rose-500 cursor-pointer"
                      />
                      <span className="text-xs text-slate-300">
                        Auto-Split Single Track at {midiNumberToFullName(splitNote)} (Note {splitNote})
                      </span>
                    </label>
                  </div>

                  {autoSplitMiddleC && (
                    <div className="flex flex-col gap-1.5 pt-1">
                      <div className="flex items-center justify-between text-xs">
                        <span className="text-slate-400">Split Pitch Threshold</span>
                        <span className="font-mono tabular-nums text-slate-200">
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
                    <span className="text-xs text-slate-400">MIDI Quantize Grid</span>
                    <div className="grid grid-cols-4 gap-1.5">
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
                          className={`py-1.5 px-2 rounded-lg border text-xs font-medium transition-colors whitespace-nowrap disabled:opacity-45 ${
                            quantizeGrid === q.id
                              ? 'border-white/35 bg-white/[0.1] text-white'
                              : 'border-white/[0.08] bg-[#0B0F17] text-slate-300 hover:border-white/20'
                          }`}
                        >
                          {q.label}
                        </button>
                      ))}
                    </div>
                  </div>
                </section>

                <div className="h-px bg-white/[0.07]" />

                {/* Audio & Tempo Mix */}
                <section className="flex flex-col gap-3.5">
                  <h2
                    className="text-sm font-semibold text-slate-100"
                    style={{ fontFamily: 'var(--font-display), sans-serif' }}
                  >
                    03. Tempo & Piano Audio Mix
                  </h2>

                  <div className="flex flex-col gap-1.5">
                    <div className="flex items-center justify-between text-xs">
                      <span className="text-slate-400">Playback Tempo</span>
                      <span className="font-mono tabular-nums text-slate-200">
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

                  <div className="flex flex-col gap-1.5">
                    <div className="flex items-center justify-between text-xs">
                      <span className="text-slate-400">Master Volume</span>
                      <span className="font-mono tabular-nums text-slate-200">
                        {masterVolume}%
                      </span>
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

                  <div className="flex flex-col gap-1.5">
                    <div className="flex items-center justify-between text-xs">
                      <span className="text-slate-400">Concert Hall Reverb</span>
                      <span className="font-mono tabular-nums text-slate-200">
                        {reverbMix}%
                      </span>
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

            {activeTab === 'physics' && (
              <section className="flex flex-col gap-4">
                <div className="flex items-center justify-between">
                  <h2
                    className="text-sm font-semibold text-slate-100"
                    style={{ fontFamily: 'var(--font-display), sans-serif' }}
                  >
                    Physics, Glow & Camera Framing
                  </h2>
                  <button
                    type="button"
                    onClick={resetPhysicsDefaults}
                    className="text-xs text-slate-400 hover:text-white transition-colors"
                  >
                    Reset defaults
                  </button>
                </div>

                <div className="flex flex-col gap-1.5">
                  <div className="flex items-center justify-between text-xs">
                    <span className="text-slate-400">Scroll Speed</span>
                    <span className="font-mono tabular-nums text-slate-200">
                      {scrollSpeed} px/s
                    </span>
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

                <div className="flex flex-col gap-1.5">
                  <div className="flex items-center justify-between text-xs">
                    <span className="text-slate-400">Bounce Arc Height</span>
                    <span className="font-mono tabular-nums text-slate-200">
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

                <div className="flex flex-col gap-1.5">
                  <div className="flex items-center justify-between text-xs">
                    <span className="text-slate-400">Ball Size (Radius)</span>
                    <span className="font-mono tabular-nums text-slate-200">
                      {ballRadius} px
                    </span>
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

                <div className="flex flex-col gap-1.5">
                  <div className="flex items-center justify-between text-xs">
                    <span className="text-slate-400">Comet Trail Length</span>
                    <span className="font-mono tabular-nums text-slate-200">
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

                <div className="flex flex-col gap-1.5">
                  <div className="flex items-center justify-between text-xs">
                    <span className="text-slate-400">Playhead Horizontal Position</span>
                    <span className="font-mono tabular-nums text-slate-200">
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

                <div className="flex flex-col gap-1.5">
                  <div className="flex items-center justify-between text-xs">
                    <span className="text-slate-400">Bloom Intensity</span>
                    <span className="font-mono tabular-nums text-slate-200">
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
                    className="w-4 h-4 rounded accent-rose-500 cursor-pointer"
                  />
                  <span className="text-xs text-slate-300">
                    Impact Particle Burst
                  </span>
                </label>
              </section>
            )}

            {activeTab === 'visuals' && (
              <>
                <section className="flex flex-col gap-3.5">
                  <h2
                    className="text-sm font-semibold text-slate-100"
                    style={{ fontFamily: 'var(--font-display), sans-serif' }}
                  >
                    Theme, Glow & Note Palette
                  </h2>

                  <div className="flex flex-col gap-1.5">
                    <span className="text-xs text-slate-400">Background Gradient</span>
                    <div className="grid grid-cols-2 gap-1.5">
                      {(Object.keys(BG_THEMES) as BgThemeId[]).map((id) => (
                        <button
                          key={id}
                          type="button"
                          onClick={() => setBgTheme(id)}
                          className={`px-3 py-2 rounded-lg border text-xs font-medium text-left transition-colors flex items-center gap-2 ${
                            bgTheme === id
                              ? 'border-white/35 bg-white/[0.1] text-white'
                              : 'border-white/[0.08] bg-[#0B0F17] text-slate-300 hover:border-white/20'
                          }`}
                        >
                          <span
                            className="w-3 h-3 rounded-full shrink-0 border border-white/20"
                            style={{ backgroundColor: BG_THEMES[id].bottom }}
                          />
                          <span className="truncate">{BG_THEMES[id].label}</span>
                        </button>
                      ))}
                    </div>
                  </div>

                  <div className="flex flex-col gap-1.5">
                    <span className="text-xs text-slate-400">Note Bar Color Mode</span>
                    <div className="grid grid-cols-3 gap-1.5">
                      {(
                        [
                          { id: 'pitch', label: 'Pitch Class' },
                          { id: 'sunset', label: 'Sunset' },
                          { id: 'mono', label: 'Mono' },
                          { id: 'ice', label: 'Aurora' },
                          { id: 'ball', label: 'Match Balls' },
                        ] as { id: NoteColorMode; label: string }[]
                      ).map((mode) => (
                        <button
                          key={mode.id}
                          type="button"
                          onClick={() => setNoteColorMode(mode.id)}
                          className={`py-2 px-2 rounded-lg border text-xs font-medium transition-colors whitespace-nowrap ${
                            noteColorMode === mode.id
                              ? 'border-white/35 bg-white/[0.1] text-white'
                              : 'border-white/[0.08] bg-[#0B0F17] text-slate-300 hover:border-white/20'
                          }`}
                        >
                          {mode.label}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-3 pt-1">
                    <div className="flex flex-col gap-1.5">
                      <span className="text-xs text-slate-400">Ball 1 Color</span>
                      <div className="flex items-center gap-1.5">
                        <input
                          type="color"
                          aria-label="Ball 1 Color"
                          value={ball1Color}
                          onChange={(e) => setBall1Color(e.target.value)}
                          className="w-8 h-7 rounded bg-transparent border border-white/15 cursor-pointer p-0.5"
                        />
                        {BALL1_PRESETS.map((hex) => (
                          <button
                            key={hex}
                            type="button"
                            aria-label={`Set Ball 1 color ${hex}`}
                            onClick={() => setBall1Color(hex)}
                            className={`w-5 h-5 rounded-full border transition-transform ${
                              ball1Color.toUpperCase() === hex
                                ? 'border-white scale-110'
                                : 'border-white/20 hover:scale-105'
                            }`}
                            style={{ backgroundColor: hex }}
                          />
                        ))}
                      </div>
                    </div>

                    <div className="flex flex-col gap-1.5">
                      <span className="text-xs text-slate-400">Ball 2 Color</span>
                      <div className="flex items-center gap-1.5">
                        <input
                          type="color"
                          aria-label="Ball 2 Color"
                          value={ball2Color}
                          onChange={(e) => setBall2Color(e.target.value)}
                          className="w-8 h-7 rounded bg-transparent border border-white/15 cursor-pointer p-0.5"
                        />
                        {BALL2_PRESETS.map((hex) => (
                          <button
                            key={hex}
                            type="button"
                            aria-label={`Set Ball 2 color ${hex}`}
                            onClick={() => setBall2Color(hex)}
                            className={`w-5 h-5 rounded-full border transition-transform ${
                              ball2Color.toUpperCase() === hex
                                ? 'border-white scale-110'
                                : 'border-white/20 hover:scale-105'
                            }`}
                            style={{ backgroundColor: hex }}
                          />
                        ))}
                      </div>
                    </div>
                  </div>

                  <div className="flex flex-col gap-1.5 pt-1">
                    <div className="flex items-center justify-between text-xs">
                      <span className="text-slate-400">Bloom Intensity</span>
                      <span className="font-mono tabular-nums text-slate-200">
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
                        className="w-4 h-4 rounded accent-rose-500 cursor-pointer"
                      />
                      <span className="text-xs text-slate-300">
                        Impact Particle Burst
                      </span>
                    </label>

                    <label className="flex items-center gap-2.5 cursor-pointer select-none">
                      <input
                        type="checkbox"
                        checked={showNoteLabels}
                        onChange={(e) => setShowNoteLabels(e.target.checked)}
                        className="w-4 h-4 rounded accent-rose-500 cursor-pointer"
                      />
                      <span className="text-xs text-slate-300">
                        Show Note Name Labels (C, D, F#)
                      </span>
                    </label>

                    <label className="flex items-center gap-2.5 cursor-pointer select-none">
                      <input
                        type="checkbox"
                        checked={showGridLines}
                        onChange={(e) => setShowGridLines(e.target.checked)}
                        className="w-4 h-4 rounded accent-rose-500 cursor-pointer"
                      />
                      <span className="text-xs text-slate-300">
                        Show Piano-Roll & Beat Grid Lines
                      </span>
                    </label>

                    <label className="flex items-center gap-2.5 cursor-pointer select-none">
                      <input
                        type="checkbox"
                        checked={showRipples}
                        onChange={(e) => setShowRipples(e.target.checked)}
                        className="w-4 h-4 rounded accent-rose-500 cursor-pointer"
                      />
                      <span className="text-xs text-slate-300">
                        Show Note Impact Ripples
                      </span>
                    </label>
                  </div>
                </section>

                <div className="h-px bg-white/[0.07]" />

                <section className="flex flex-col gap-3">
                  <h2
                    className="text-sm font-semibold text-slate-100"
                    style={{ fontFamily: 'var(--font-display), sans-serif' }}
                  >
                    Viral Hooks & Creator Watermark
                  </h2>
                  <label className="flex flex-col gap-1.5">
                    <span className="text-xs text-slate-400">Hook Text (First 4 seconds)</span>
                    <input
                      type="text"
                      value={hookText}
                      onChange={(e) => setHookText(e.target.value)}
                      placeholder="GUESS THE SONG"
                      className="w-full bg-[#0B0F17] border border-white/[0.1] rounded-lg px-3 py-2 text-xs text-slate-100 placeholder:text-slate-600 focus:outline-none focus:ring-2 focus:ring-rose-500"
                    />
                  </label>
                  <label className="flex flex-col gap-1.5">
                    <span className="text-xs text-slate-400">Song Title Reveal (End of song)</span>
                    <input
                      type="text"
                      value={revealTitle}
                      onChange={(e) => setRevealTitle(e.target.value)}
                      placeholder="Song Title"
                      className="w-full bg-[#0B0F17] border border-white/[0.1] rounded-lg px-3 py-2 text-xs text-slate-100 placeholder:text-slate-600 focus:outline-none focus:ring-2 focus:ring-rose-500"
                    />
                  </label>
                  <label className="flex flex-col gap-1.5">
                    <span className="text-xs text-slate-400">Creator Handle Watermark (Optional)</span>
                    <input
                      type="text"
                      value={watermarkText}
                      onChange={(e) => setWatermarkText(e.target.value)}
                      placeholder="@yourchannel"
                      className="w-full bg-[#0B0F17] border border-white/[0.1] rounded-lg px-3 py-2 text-xs text-slate-100 placeholder:text-slate-600 focus:outline-none focus:ring-2 focus:ring-rose-500"
                    />
                  </label>
                </section>
              </>
            )}
          </div>

          {/* Minimalist Mode Hover Hint */}
          {hideNonEssentialControls && (
            <div className="flex-1 flex flex-col items-center justify-center p-6 text-center gap-3">
              <p className="text-xs text-slate-400">
                Minimalist mode active — hover or focus here to reveal studio controls.
              </p>
              <button
                type="button"
                onClick={() => setIsPanelInteracting(true)}
                className="px-3 py-1.5 rounded-lg text-xs font-medium text-slate-200 bg-white/[0.06] hover:bg-white/[0.1] border border-white/[0.08]"
              >
                Show Controls
              </button>
            </div>
          )}

          {/* Pinned Playback & Export Dock */}
          <div className="shrink-0 p-5 border-t border-white/[0.08] bg-[#0E141F] flex flex-col gap-3">
            <div className="flex flex-col gap-1.5">
              <div className="flex items-center justify-between text-xs">
                <span className="text-slate-400">Timeline · Space to Play/Pause</span>
                <span className="font-mono tabular-nums text-slate-200">
                  {formatClock(currentTime)} / {formatClock(effectiveDuration)}
                </span>
              </div>
              <input
                type="range"
                min={0}
                max={Math.max(1, effectiveDuration)}
                step={0.01}
                value={Math.min(effectiveDuration, currentTime)}
                disabled={isExporting || !song}
                onChange={(e) => handleSeek(Number(e.target.value))}
                className="studio-slider w-full"
              />
            </div>

            <div className="flex items-center gap-2.5">
              <button
                type="button"
                onClick={togglePlayPause}
                disabled={isExporting || !song}
                className="flex-1 py-2.5 px-4 rounded-lg text-xs font-semibold text-white transition-colors flex items-center justify-center gap-2 disabled:opacity-45 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rose-400"
                style={{
                  backgroundColor: activeThemePreset.uiAccentHex,
                  color:
                    activeThemePreset.id === 'monochrome-studio' ? '#090D16' : '#FFFFFF',
                }}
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
                className="py-2.5 px-4 rounded-lg text-xs font-medium text-slate-200 bg-white/[0.06] hover:bg-white/[0.11] border border-white/[0.08] transition-colors flex items-center justify-center gap-2 disabled:opacity-45 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rose-500"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>Restart</span>
              </button>
            </div>

            {!isExporting ? (
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={startReelExport}
                  disabled={!song}
                  className="flex-1 py-2.5 px-3 rounded-lg text-xs font-semibold text-slate-950 bg-slate-100 hover:bg-white transition-colors flex items-center justify-center gap-2 disabled:opacity-45 whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white"
                >
                  <Film className="w-4 h-4 shrink-0" />
                  <span>Export & Record Reel Video</span>
                </button>
                <button
                  type="button"
                  onClick={resetAllStudio}
                  disabled={isExporting}
                  title="Clear MIDI and reset studio to defaults"
                  className="py-2.5 px-3 rounded-lg text-xs font-medium text-slate-200 bg-white/[0.06] hover:bg-rose-500/20 hover:text-rose-200 border border-white/[0.08] hover:border-rose-500/40 transition-colors flex items-center justify-center gap-1.5 whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rose-500"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  <span>Reset All</span>
                </button>
              </div>
            ) : (
              <div className="rounded-xl border border-rose-500/40 bg-rose-500/10 p-3 flex flex-col gap-2">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-medium text-rose-200">{exportMessage}</span>
                  <span className="font-mono tabular-nums text-rose-100">
                    {exportProgress}%
                  </span>
                </div>
                <div className="h-1.5 w-full bg-white/10 rounded-full overflow-hidden">
                  <div
                    className="h-full bg-rose-500 transition-[width] duration-150"
                    style={{ width: `${exportProgress}%` }}
                  />
                </div>
                <button
                  type="button"
                  onClick={cancelExport}
                  className="mt-1 py-1.5 px-3 rounded-md text-xs font-medium text-rose-100 bg-rose-500/20 hover:bg-rose-500/30 transition-colors flex items-center justify-center gap-1.5"
                >
                  <Square className="w-3 h-3" />
                  <span>Cancel Export</span>
                </button>
              </div>
            )}
          </div>
        </aside>

        {/* Right Preview Stage (main > section:nth-of-type(1) — Focus Selector 1) */}
        <section
          className="relative flex flex-col items-center justify-between p-4 lg:p-6 min-h-0 transition-colors duration-200"
          style={{ backgroundColor: activeThemePreset.uiSurfaceBg }}
        >
          {/* Section Header with Classic Vertical Reel (9:16) vs Landscape Cinematic (16:9) View Toggle */}
          <header className="w-full max-w-[980px] flex items-center justify-between gap-4 pb-3 shrink-0">
            <div className="flex items-center gap-2.5 text-xs text-slate-400 font-mono tabular-nums">
              <span className="text-slate-200 font-sans font-medium">
                {aspectMode === 'vertical'
                  ? 'Classic Vertical Reel'
                  : 'Landscape Cinematic'}
              </span>
              <span aria-hidden="true">·</span>
              <span>
                {aspectMode === 'vertical' ? '9:16 (1080×1920)' : '16:9 (1920×1080)'}
              </span>
            </div>

            <button
              type="button"
              disabled={isExporting}
              onClick={() =>
                setAspectMode((prev) =>
                  prev === 'vertical' ? 'landscape' : 'vertical'
                )
              }
              className="px-3 py-1.5 rounded-lg text-xs font-medium text-slate-200 bg-white/[0.05] hover:bg-white/[0.1] border border-white/[0.1] transition-colors flex items-center gap-2 whitespace-nowrap shrink-0 disabled:opacity-45 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rose-500"
            >
              {aspectMode === 'vertical' ? (
                <>
                  <Maximize2 className="w-3.5 h-3.5" />
                  <span>Switch to Landscape Cinematic (16:9)</span>
                </>
              ) : (
                <>
                  <Smartphone className="w-3.5 h-3.5" />
                  <span>Switch to Classic Vertical Reel (9:16)</span>
                </>
              )}
            </button>
          </header>

          {isExporting && (
            <div className="mb-2 px-4 py-1.5 rounded-lg border border-rose-500/40 bg-rose-500/10 text-xs text-rose-200 flex items-center gap-2 shrink-0">
              <Film className="w-3.5 h-3.5 text-rose-400" />
              <span>
                Recording {canvasW}×{canvasH} at 60 FPS — keep this tab open until download starts
              </span>
            </div>
          )}

          {/* Frame Container (section:nth-of-type(1) > div:nth-of-type(1) — Focus Selector 3) */}
          <div
            className={`my-auto bg-[#050811] border border-white/[0.12] shadow-2xl flex items-center justify-center transition-all duration-200 ${
              aspectMode === 'vertical'
                ? 'h-[68vh] lg:h-[calc(100vh-148px)] max-h-[820px] aspect-[9/16] rounded-[30px] p-2.5'
                : 'w-full max-w-[960px] max-h-[calc(100vh-156px)] aspect-video rounded-[22px] p-2.5'
            }`}
          >
            {/* Canvas (section:nth-of-type(1) > div:nth-of-type(1) > canvas:nth-of-type(1) — Focus Selector 2) */}
            <canvas
              ref={canvasRef}
              width={canvasW}
              height={canvasH}
              className={`w-full h-full block bg-[#08101E] ${
                aspectMode === 'vertical' ? 'rounded-[22px]' : 'rounded-[14px]'
              }`}
            />
          </div>
        </section>
      </main>
    </div>
  );
}
