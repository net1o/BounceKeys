import {
  CANVAS_HEIGHT,
  CANVAS_WIDTH,
  LandingEvent,
  PreparedScene,
} from './midi-engine';

export type BgThemeId = 'navy' | 'obsidian' | 'emerald' | 'crimson' | 'sunset';
export type NoteColorMode = 'pitch' | 'ball' | 'ice' | 'sunset' | 'mono';
export type VisualThemePresetId =
  | 'midnight-neon'
  | 'cyber-sunset'
  | 'monochrome-studio'
  | 'emerald-aurora';

export interface VisualThemePreset {
  id: VisualThemePresetId;
  label: string;
  subtitle: string;
  bgTheme: BgThemeId;
  noteColorMode: NoteColorMode;
  ball1Color: string;
  ball2Color: string;
  uiAccentHex: string;
  uiSurfaceBg: string;
  uiPanelBg: string;
}

export const VISUAL_THEME_PRESETS: VisualThemePreset[] = [
  {
    id: 'midnight-neon',
    label: 'Midnight Neon',
    subtitle: 'Deep navy, neon red & electric cyan',
    bgTheme: 'navy',
    noteColorMode: 'pitch',
    ball1Color: '#FF2E54',
    ball2Color: '#22D3EE',
    uiAccentHex: '#F43F5E',
    uiSurfaceBg: '#0B0F17',
    uiPanelBg: '#111722',
  },
  {
    id: 'cyber-sunset',
    label: 'Cyber Sunset',
    subtitle: 'Dusk plum gradient, coral & golden amber',
    bgTheme: 'sunset',
    noteColorMode: 'sunset',
    ball1Color: '#FB7185',
    ball2Color: '#FBBF24',
    uiAccentHex: '#F59E0B',
    uiSurfaceBg: '#120A14',
    uiPanelBg: '#190E1C',
  },
  {
    id: 'monochrome-studio',
    label: 'Monochrome Studio',
    subtitle: 'Obsidian slate, crisp white & cool silver',
    bgTheme: 'obsidian',
    noteColorMode: 'mono',
    ball1Color: '#F8FAFC',
    ball2Color: '#94A3B8',
    uiAccentHex: '#E2E8F0',
    uiSurfaceBg: '#09090B',
    uiPanelBg: '#121316',
  },
  {
    id: 'emerald-aurora',
    label: 'Emerald Aurora',
    subtitle: 'Forest velvet, mint emerald & ice aqua',
    bgTheme: 'emerald',
    noteColorMode: 'ice',
    ball1Color: '#34D399',
    ball2Color: '#67E8F9',
    uiAccentHex: '#10B981',
    uiSurfaceBg: '#06110F',
    uiPanelBg: '#0B1A17',
  },
];

export const BG_THEMES: Record<
  BgThemeId,
  { label: string; top: string; mid: string; bottom: string; glowA: string; glowB: string }
> = {
  navy: {
    label: 'Midnight Navy',
    top: '#08101E',
    mid: '#0D192D',
    bottom: '#12223A',
    glowA: 'rgba(249, 168, 92, 0.085)',
    glowB: 'rgba(56, 189, 248, 0.045)',
  },
  sunset: {
    label: 'Cyber Sunset',
    top: '#15081E',
    mid: '#261026',
    bottom: '#381A1C',
    glowA: 'rgba(251, 146, 60, 0.11)',
    glowB: 'rgba(244, 114, 182, 0.065)',
  },
  obsidian: {
    label: 'Obsidian Mono',
    top: '#08090C',
    mid: '#111318',
    bottom: '#181B22',
    glowA: 'rgba(226, 232, 240, 0.06)',
    glowB: 'rgba(148, 163, 184, 0.035)',
  },
  emerald: {
    label: 'Emerald Velvet',
    top: '#041210',
    mid: '#071E1A',
    bottom: '#0B2B25',
    glowA: 'rgba(52, 211, 153, 0.085)',
    glowB: 'rgba(56, 189, 248, 0.04)',
  },
  crimson: {
    label: 'Royal Crimson',
    top: '#120710',
    mid: '#1D0B19',
    bottom: '#290E22',
    glowA: 'rgba(244, 63, 94, 0.095)',
    glowB: 'rgba(168, 85, 247, 0.045)',
  },
};

export interface TrailPoint {
  x: number;
  y: number;
}

export interface ImpactRipple {
  x: number;
  y: number;
  color: string;
  age: number;
  maxAge: number;
}

export interface ImpactParticle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  radius: number;
  color: string;
  age: number;
  maxAge: number;
}

export interface RenderOptions {
  currentTime: number;
  deltaTime: number;
  songDuration: number;
  canvasWidth: number;
  canvasHeight: number;
  scrollSpeed: number; // px/sec
  bounceHeight: number; // multiplier 0.4 .. 2.0
  ballRadius: number; // 10 .. 28
  trailLength: number; // 0 .. 1
  playheadRatio: number; // 0.20 .. 0.50
  bloomIntensity: number; // 0 .. 2.0
  bgTheme: BgThemeId;
  noteColorMode: NoteColorMode;
  showGridLines: boolean;
  showRipples: boolean;
  showParticleBurst: boolean;
  ball1Color: string;
  ball2Color: string;
  showNoteLabels: boolean;
  hookText: string;
  revealTitle: string;
  watermarkText: string;
  beatTimes: number[];
  isPlaying: boolean;
}

interface BallSpriteCache {
  color: string;
  radius: number;
  bloom: number;
  canvas: HTMLCanvasElement;
  size: number;
}

function hexToRgb(hex: string): { r: number; g: number; b: number } {
  const clean = hex.replace('#', '').trim();
  const full =
    clean.length === 3
      ? clean
          .split('')
          .map((c) => c + c)
          .join('')
      : clean.padEnd(6, '0').slice(0, 6);
  const num = parseInt(full, 16);
  if (Number.isNaN(num)) return { r: 255, g: 46, b: 84 };
  return {
    r: (num >> 16) & 255,
    g: (num >> 8) & 255,
    b: num & 255,
  };
}

function getContrastingText(hex: string): string {
  const { r, g, b } = hexToRgb(hex);
  const luminance = (0.299 * r + 0.587 * g + 0.114 * b) / 255;
  return luminance > 0.58 ? '#090D16' : '#F8FAFC';
}

function createBallGlowSprite(
  color: string,
  radius: number,
  bloomIntensity: number
): BallSpriteCache {
  const safeBloom = Math.max(0, Math.min(2, bloomIntensity));
  const size = Math.max(96, Math.round(radius * (6.2 + safeBloom * 3.0)));
  const off = document.createElement('canvas');
  off.width = size;
  off.height = size;
  const octx = off.getContext('2d');
  if (!octx) return { color, radius, bloom: safeBloom, canvas: off, size };

  const cx = size / 2;
  const cy = size / 2;
  const { r, g, b } = hexToRgb(color);

  if (safeBloom > 0.02) {
    const haloAlpha0 = Math.min(0.95, 0.55 + safeBloom * 0.35);
    const haloAlpha1 = Math.min(0.75, 0.25 + safeBloom * 0.22);
    const haloAlpha2 = Math.min(0.35, 0.06 + safeBloom * 0.1);
    const halo = octx.createRadialGradient(cx, cy, radius * 0.35, cx, cy, size * 0.48);
    halo.addColorStop(0, `rgba(${r}, ${g}, ${b}, ${haloAlpha0})`);
    halo.addColorStop(0.28, `rgba(${r}, ${g}, ${b}, ${haloAlpha1})`);
    halo.addColorStop(0.6, `rgba(${r}, ${g}, ${b}, ${haloAlpha2})`);
    halo.addColorStop(1, `rgba(${r}, ${g}, ${b}, 0)`);
    octx.fillStyle = halo;
    octx.beginPath();
    octx.arc(cx, cy, size * 0.48, 0, Math.PI * 2);
    octx.fill();
  }

  const core = octx.createRadialGradient(
    cx - radius * 0.3,
    cy - radius * 0.3,
    radius * 0.15,
    cx,
    cy,
    radius
  );
  core.addColorStop(0, '#FFFFFF');
  core.addColorStop(
    0.32,
    `rgba(${Math.min(255, r + 55)}, ${Math.min(255, g + 55)}, ${Math.min(255, b + 55)}, 1)`
  );
  core.addColorStop(1, `rgb(${r}, ${g}, ${b})`);

  octx.fillStyle = core;
  octx.beginPath();
  octx.arc(cx, cy, radius, 0, Math.PI * 2);
  octx.fill();

  octx.strokeStyle = 'rgba(255, 255, 255, 0.55)';
  octx.lineWidth = 1.5;
  octx.stroke();

  return { color, radius, bloom: safeBloom, canvas: off, size };
}

function computeBallPosition(
  events: LandingEvent[],
  currentTime: number,
  bounceHeight: number,
  ballRadius: number,
  canvasHeight: number,
  defaultY: number
): { y: number; activeLandingIndex: number } {
  if (events.length === 0) {
    return { y: defaultY, activeLandingIndex: -1 };
  }

  let idx = -1;
  let lo = 0;
  let hi = events.length - 1;
  while (lo <= hi) {
    const mid = (lo + hi) >> 1;
    if (events[mid].time <= currentTime) {
      idx = mid;
      lo = mid + 1;
    } else {
      hi = mid - 1;
    }
  }

  const isLandscape = canvasHeight < 1400;
  const topBound = ballRadius + (isLandscape ? 32 : 64);

  if (idx === -1) {
    const first = events[0];
    const targetY = first.barTopY - ballRadius;
    const leadWindow = Math.min(0.85, Math.max(0.25, first.time));
    const timeToFirst = first.time - currentTime;

    if (timeToFirst > leadWindow) {
      return {
        y: Math.max(topBound, targetY - (isLandscape ? 110 : 170)),
        activeLandingIndex: -1,
      };
    }
    const u = 1 - timeToFirst / leadWindow;
    const startY = Math.max(topBound, targetY - (isLandscape ? 110 : 170));
    const y = startY + (targetY - startY) * (u * u);
    return { y, activeLandingIndex: -1 };
  }

  const prev = events[idx];
  const y1 = prev.barTopY - ballRadius;

  if (idx >= events.length - 1) {
    const elapsed = currentTime - prev.time;
    if (elapsed < 0.55) {
      const u = elapsed / 0.55;
      const smallBounce = (isLandscape ? 48 : 70) * bounceHeight;
      const y = y1 - 4 * smallBounce * u * (1 - u);
      return { y: Math.max(topBound, y), activeLandingIndex: idx };
    }
    return { y: y1, activeLandingIndex: idx };
  }

  const next = events[idx + 1];
  const y2 = next.barTopY - ballRadius;
  const gap = Math.max(0.02, next.time - prev.time);
  const u = Math.min(1, Math.max(0, (currentTime - prev.time) / gap));

  const gravityScale = isLandscape ? 360 : 540;
  const rawArc = gravityScale * gap * gap * bounceHeight;
  const linearMidY = (y1 + y2) * 0.5;
  const maxAllowedArc = Math.max(28, linearMidY - topBound);
  const arcHeight = Math.min(rawArc, maxAllowedArc, (isLandscape ? 280 : 440) * bounceHeight);

  const y = y1 + (y2 - y1) * u - 4 * arcHeight * u * (1 - u);
  return {
    y: Math.max(ballRadius + 28, Math.min(canvasHeight - ballRadius - 28, y)),
    activeLandingIndex: idx,
  };
}

export class ReelCanvasEngine {
  private ball1Sprite: BallSpriteCache | null = null;
  private ball2Sprite: BallSpriteCache | null = null;
  private bgCanvas: HTMLCanvasElement | null = null;
  private cachedTheme: BgThemeId | null = null;
  private cachedBgW = 0;
  private cachedBgH = 0;

  private trail1: TrailPoint[] = [];
  private trail2: TrailPoint[] = [];
  private ripples: ImpactRipple[] = [];
  private particles: ImpactParticle[] = [];

  private lastTriggeredIdx1 = -1;
  private lastTriggeredIdx2 = -1;
  private lastTime = 0;

  public resetPhysicsState(currentTime = 0) {
    this.trail1 = [];
    this.trail2 = [];
    this.ripples = [];
    this.particles = [];
    this.lastTriggeredIdx1 = -1;
    this.lastTriggeredIdx2 = -1;
    this.lastTime = currentTime;
  }

  private ensureBackgroundLayer(themeId: BgThemeId, w: number, h: number) {
    if (
      this.bgCanvas &&
      this.cachedTheme === themeId &&
      this.cachedBgW === w &&
      this.cachedBgH === h
    ) {
      return this.bgCanvas;
    }
    const theme = BG_THEMES[themeId] ?? BG_THEMES.navy;
    const off = document.createElement('canvas');
    off.width = w;
    off.height = h;
    const ctx = off.getContext('2d');
    if (!ctx) return off;

    const grad = ctx.createLinearGradient(0, 0, 0, h);
    grad.addColorStop(0, theme.top);
    grad.addColorStop(0.55, theme.mid);
    grad.addColorStop(1, theme.bottom);
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, w, h);

    const centerGlow = ctx.createRadialGradient(
      w * 0.5,
      h * 0.5,
      40,
      w * 0.5,
      h * 0.5,
      Math.max(w, h) * 0.52
    );
    centerGlow.addColorStop(0, theme.glowA);
    centerGlow.addColorStop(0.45, theme.glowB);
    centerGlow.addColorStop(1, 'rgba(8, 16, 30, 0)');
    ctx.fillStyle = centerGlow;
    ctx.fillRect(0, 0, w, h);

    this.bgCanvas = off;
    this.cachedTheme = themeId;
    this.cachedBgW = w;
    this.cachedBgH = h;
    return off;
  }

  private getSprite(
    which: 1 | 2,
    color: string,
    radius: number,
    bloomIntensity: number
  ): BallSpriteCache {
    const roundedBloom = Math.round(bloomIntensity * 20) / 20;
    if (which === 1) {
      if (
        !this.ball1Sprite ||
        this.ball1Sprite.color !== color ||
        this.ball1Sprite.radius !== radius ||
        this.ball1Sprite.bloom !== roundedBloom
      ) {
        this.ball1Sprite = createBallGlowSprite(color, radius, roundedBloom);
      }
      return this.ball1Sprite;
    } else {
      if (
        !this.ball2Sprite ||
        this.ball2Sprite.color !== color ||
        this.ball2Sprite.radius !== radius ||
        this.ball2Sprite.bloom !== roundedBloom
      ) {
        this.ball2Sprite = createBallGlowSprite(color, radius, roundedBloom);
      }
      return this.ball2Sprite;
    }
  }

  private spawnBurst(x: number, y: number, color: string, count = 12) {
    for (let i = 0; i < count; i++) {
      const angle = -Math.PI * 0.12 - Math.random() * Math.PI * 0.76;
      const speed = 130 + Math.random() * 270;
      this.particles.push({
        x,
        y,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed,
        radius: 2.2 + Math.random() * 3.4,
        color,
        age: 0,
        maxAge: 0.34 + Math.random() * 0.24,
      });
    }
    if (this.particles.length > 140) {
      this.particles = this.particles.slice(this.particles.length - 140);
    }
  }

  public renderEmpty(
    ctx: CanvasRenderingContext2D,
    themeId: BgThemeId,
    w = CANVAS_WIDTH,
    h = CANVAS_HEIGHT
  ) {
    const bg = this.ensureBackgroundLayer(themeId, w, h);
    ctx.drawImage(bg, 0, 0);

    ctx.save();
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    const isLandscape = h < 1400;
    ctx.font = `700 ${isLandscape ? 42 : 48}px "Plus Jakarta Sans", system-ui, sans-serif`;
    ctx.fillStyle = 'rgba(241, 245, 249, 0.86)';
    ctx.fillText('Ready for MIDI', w / 2, h / 2 - 26);

    ctx.font = `400 ${isLandscape ? 24 : 28}px "DM Sans", system-ui, sans-serif`;
    ctx.fillStyle = 'rgba(148, 163, 184, 0.78)';
    ctx.fillText('Drop a .mid file or pick a demo melody', w / 2, h / 2 + 28);
    ctx.restore();
  }

  public render(
    ctx: CanvasRenderingContext2D,
    scene: PreparedScene,
    opts: RenderOptions
  ) {
    const {
      currentTime,
      songDuration,
      canvasWidth,
      canvasHeight,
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
      beatTimes,
    } = opts;

    const playheadX = Math.round(
      canvasWidth * Math.max(0.2, Math.min(0.55, playheadRatio))
    );

    const worldDt = currentTime - this.lastTime;
    if (worldDt < -0.04 || Math.abs(worldDt) > 1.5) {
      this.trail1 = [];
      this.trail2 = [];
      this.ripples = [];
      this.particles = [];
      this.lastTriggeredIdx1 = -1;
      this.lastTriggeredIdx2 = -1;
    }
    this.lastTime = currentTime;

    // 1. Static cached gradient + ambient glow
    const bg = this.ensureBackgroundLayer(bgTheme, canvasWidth, canvasHeight);
    ctx.drawImage(bg, 0, 0);

    // 2. Subtle horizontal piano-roll grid & scrolling vertical beat lines
    if (showGridLines) {
      ctx.save();
      ctx.lineWidth = 1;
      for (let midi = scene.minMidi; midi <= scene.maxMidi; midi++) {
        const y = scene.midiToY(midi);
        const isOctaveC = midi % 12 === 0;
        ctx.strokeStyle = isOctaveC
          ? 'rgba(148, 163, 184, 0.13)'
          : 'rgba(148, 163, 184, 0.045)';
        ctx.beginPath();
        ctx.moveTo(0, y);
        ctx.lineTo(canvasWidth, y);
        ctx.stroke();
      }

      ctx.strokeStyle = 'rgba(148, 163, 184, 0.075)';
      ctx.lineWidth = 1.5;
      for (let i = 0; i < beatTimes.length; i++) {
        const bt = beatTimes[i];
        const bx = playheadX + (bt - currentTime) * scrollSpeed;
        if (bx < -10) continue;
        if (bx > canvasWidth + 10) break;
        ctx.beginPath();
        ctx.moveTo(bx, 0);
        ctx.lineTo(bx, canvasHeight);
        ctx.stroke();
      }
      ctx.restore();
    }

    // 3. Scrolling colored note bars with dynamic Bloom Intensity
    const barH = scene.barHeight;
    const radius = Math.min(10, barH * 0.4);
    const safeBloom = Math.max(0, Math.min(2, bloomIntensity));

    ctx.save();
    if (showNoteLabels) {
      ctx.font = `700 ${Math.max(11, Math.min(17, Math.round(barH * 0.56)))}px "Plus Jakarta Sans", system-ui, sans-serif`;
      ctx.textBaseline = 'middle';
      ctx.textAlign = 'left';
    }

    const sunsetPalette = ['#FB7185', '#FBBF24', '#F472B6', '#C084FC', '#FB923C'];
    const monoPalette = ['#F8FAFC', '#E2E8F0', '#CBD5E1', '#94A3B8'];

    for (let i = 0; i < scene.notes.length; i++) {
      const note = scene.notes[i];
      const x = playheadX + (note.time - currentTime) * scrollSpeed;
      const w = Math.max(22, note.duration * scrollSpeed);

      if (x + w < -40) continue;
      if (x > canvasWidth + 40) break;

      const cy = scene.midiToY(note.midi);
      const topY = cy - barH / 2;

      const isActive =
        currentTime >= note.time && currentTime <= note.time + note.duration;
      const sinceStart = currentTime - note.time;
      const attackFlash =
        sinceStart >= 0 && sinceStart < 0.22 ? 1 - sinceStart / 0.22 : 0;

      let barFill = note.color.fill;
      let barText = note.color.text;
      if (noteColorMode === 'ball') {
        barFill = note.hand === 1 ? ball1Color : ball2Color;
        barText = getContrastingText(barFill);
      } else if (noteColorMode === 'ice') {
        barFill = note.hand === 1 ? '#34D399' : '#38BDF8';
        barText = '#042F2E';
      } else if (noteColorMode === 'sunset') {
        barFill = sunsetPalette[note.midi % sunsetPalette.length];
        barText = getContrastingText(barFill);
      } else if (noteColorMode === 'mono') {
        barFill = monoPalette[note.midi % monoPalette.length];
        barText = '#090D16';
      }

      if (isActive || attackFlash > 0) {
        ctx.save();
        if (safeBloom > 0.02) {
          ctx.shadowColor = barFill;
          ctx.shadowBlur = (16 + attackFlash * 18) * safeBloom;
        }
        ctx.fillStyle = barFill;
        ctx.beginPath();
        ctx.roundRect(x, topY, w, barH, radius);
        ctx.fill();
        ctx.restore();

        ctx.fillStyle = `rgba(255, 255, 255, ${0.18 + attackFlash * 0.45})`;
        ctx.beginPath();
        ctx.roundRect(x, topY, w, barH, radius);
        ctx.fill();
      } else {
        ctx.save();
        if (safeBloom > 0.85) {
          ctx.shadowColor = barFill;
          ctx.shadowBlur = (safeBloom - 0.85) * 12;
        }
        ctx.fillStyle = barFill;
        ctx.globalAlpha = x + w < playheadX ? 0.58 : 0.92;
        ctx.beginPath();
        ctx.roundRect(x, topY, w, barH, radius);
        ctx.fill();

        ctx.shadowBlur = 0;
        ctx.fillStyle = 'rgba(255, 255, 255, 0.28)';
        ctx.beginPath();
        ctx.roundRect(x + 2, topY + 1, Math.max(4, w - 4), 3, 2);
        ctx.fill();
        ctx.restore();
      }

      if (showNoteLabels && w >= 26) {
        ctx.save();
        ctx.beginPath();
        ctx.roundRect(x, topY, w, barH, radius);
        ctx.clip();
        ctx.fillStyle = isActive ? '#090D16' : barText;
        ctx.fillText(note.pitchClassName, x + 8, cy + 0.5);
        ctx.restore();
      }
    }
    ctx.restore();

    // 4. Bright glowing vertical Playhead Line
    ctx.save();
    const glowWidth = 24 + safeBloom * 14;
    const playheadGlow = ctx.createLinearGradient(
      playheadX - glowWidth,
      0,
      playheadX + glowWidth,
      0
    );
    playheadGlow.addColorStop(0, 'rgba(255, 255, 255, 0)');
    playheadGlow.addColorStop(
      0.5,
      `rgba(224, 242, 254, ${Math.min(0.55, 0.14 + safeBloom * 0.18)})`
    );
    playheadGlow.addColorStop(1, 'rgba(255, 255, 255, 0)');
    ctx.fillStyle = playheadGlow;
    ctx.fillRect(playheadX - glowWidth, 0, glowWidth * 2, canvasHeight);

    ctx.strokeStyle = 'rgba(255, 255, 255, 0.88)';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(playheadX, 0);
    ctx.lineTo(playheadX, canvasHeight);
    ctx.stroke();
    ctx.restore();

    // 5. Dual Bouncing Ball Positions, Ripples & Particle Bursts
    const b1 = computeBallPosition(
      scene.ball1Events,
      currentTime,
      bounceHeight,
      ballRadius,
      canvasHeight,
      canvasHeight * 0.36
    );
    const b2 = computeBallPosition(
      scene.ball2Events,
      currentTime,
      bounceHeight,
      ballRadius,
      canvasHeight,
      canvasHeight * 0.66
    );

    if (
      b1.activeLandingIndex > this.lastTriggeredIdx1 &&
      b1.activeLandingIndex >= 0
    ) {
      const ev = scene.ball1Events[b1.activeLandingIndex];
      if (Math.abs(currentTime - ev.time) < 0.14) {
        if (showRipples) {
          this.ripples.push({
            x: playheadX,
            y: ev.barTopY,
            color: ball1Color,
            age: 0,
            maxAge: 0.44,
          });
        }
        if (showParticleBurst) {
          this.spawnBurst(playheadX, ev.barTopY, ball1Color, 12);
        }
      }
      this.lastTriggeredIdx1 = b1.activeLandingIndex;
    } else if (b1.activeLandingIndex < this.lastTriggeredIdx1) {
      this.lastTriggeredIdx1 = b1.activeLandingIndex;
    }

    if (
      b2.activeLandingIndex > this.lastTriggeredIdx2 &&
      b2.activeLandingIndex >= 0
    ) {
      const ev = scene.ball2Events[b2.activeLandingIndex];
      if (Math.abs(currentTime - ev.time) < 0.14) {
        if (showRipples) {
          this.ripples.push({
            x: playheadX,
            y: ev.barTopY,
            color: ball2Color,
            age: 0,
            maxAge: 0.44,
          });
        }
        if (showParticleBurst) {
          this.spawnBurst(playheadX, ev.barTopY, ball2Color, 10);
        }
      }
      this.lastTriggeredIdx2 = b2.activeLandingIndex;
    } else if (b2.activeLandingIndex < this.lastTriggeredIdx2) {
      this.lastTriggeredIdx2 = b2.activeLandingIndex;
    }

    const fxAdvance = worldDt > 0 ? worldDt : opts.isPlaying ? opts.deltaTime : 0;

    // 6. Update & Draw Impact Ripples
    const nextRipples: ImpactRipple[] = [];
    if (showRipples) {
      ctx.save();
      for (const rp of this.ripples) {
        const nextAge = rp.age + fxAdvance;
        if (nextAge >= rp.maxAge) continue;
        rp.age = nextAge;
        const p = nextAge / rp.maxAge;
        const eased = 1 - Math.pow(1 - p, 3);
        const rx = 18 + eased * 66;
        const ry = 4 + eased * 14;
        const alpha = (1 - p) * 0.85;
        const { r, g, b } = hexToRgb(rp.color);

        ctx.strokeStyle = `rgba(${r}, ${g}, ${b}, ${alpha})`;
        ctx.lineWidth = 3.5 * (1 - p * 0.6);
        ctx.beginPath();
        ctx.ellipse(playheadX, rp.y, rx, ry, 0, 0, Math.PI * 2);
        ctx.stroke();

        nextRipples.push(rp);
      }
      ctx.restore();
    }
    this.ripples = nextRipples;

    // 7. Update & Draw Impact Particle Bursts
    const nextParticles: ImpactParticle[] = [];
    if (showParticleBurst) {
      ctx.save();
      for (const pt of this.particles) {
        const nextAge = pt.age + fxAdvance;
        if (nextAge >= pt.maxAge) continue;
        pt.age = nextAge;
        pt.x += pt.vx * fxAdvance - (worldDt > 0 ? scrollSpeed * worldDt * 0.45 : 0);
        pt.y += pt.vy * fxAdvance;
        pt.vy += 680 * fxAdvance; // gentle spark gravity

        const p = nextAge / pt.maxAge;
        const alpha = (1 - p) * 0.95;
        const { r, g, b } = hexToRgb(pt.color);

        ctx.fillStyle = `rgba(${r}, ${g}, ${b}, ${alpha})`;
        if (safeBloom > 0.2) {
          ctx.shadowColor = pt.color;
          ctx.shadowBlur = 8 * safeBloom;
        }
        ctx.beginPath();
        ctx.arc(pt.x, pt.y, pt.radius * (1 - p * 0.4), 0, Math.PI * 2);
        ctx.fill();
        nextParticles.push(pt);
      }
      ctx.restore();
    }
    this.particles = nextParticles;

    // 8. World-Anchored Comet Trails
    const shiftX = worldDt > 0 ? scrollSpeed * worldDt : 0;
    const maxTrailDist = Math.max(40, canvasWidth * 0.44 * trailLength);
    const maxTrailPts = Math.max(2, Math.round(72 * trailLength));

    const updateAndDrawTrail = (
      trail: TrailPoint[],
      ballY: number,
      color: string
    ): TrailPoint[] => {
      if (trailLength <= 0.02) return [];
      const { r, g, b } = hexToRgb(color);
      let updated = trail;
      if (shiftX > 0) {
        updated = trail
          .map((pt) => ({ x: pt.x - shiftX, y: pt.y }))
          .filter((pt) => pt.x >= playheadX - maxTrailDist);
      }

      if (worldDt > 0 || updated.length === 0) {
        updated.push({ x: playheadX, y: ballY });
      }
      if (updated.length > maxTrailPts) {
        updated = updated.slice(updated.length - maxTrailPts);
      }

      if (updated.length >= 2) {
        ctx.save();
        ctx.lineCap = 'round';
        ctx.lineJoin = 'round';
        if (safeBloom > 0.3) {
          ctx.shadowColor = color;
          ctx.shadowBlur = 10 * safeBloom;
        }
        for (let i = 1; i < updated.length; i++) {
          const p0 = updated[i - 1];
          const p1 = updated[i];
          const t = i / (updated.length - 1);
          const alpha = Math.pow(t, 1.8) * Math.min(0.92, 0.52 + safeBloom * 0.2);
          const width = 2.5 + t * (ballRadius * 1.32);

          ctx.strokeStyle = `rgba(${r}, ${g}, ${b}, ${alpha})`;
          ctx.lineWidth = width;
          ctx.beginPath();
          ctx.moveTo(p0.x, p0.y);
          ctx.lineTo(p1.x, p1.y);
          ctx.stroke();
        }
        ctx.restore();
      }
      return updated;
    };

    if (scene.ball2Events.length > 0) {
      this.trail2 = updateAndDrawTrail(this.trail2, b2.y, ball2Color);
    } else {
      this.trail2 = [];
    }
    if (scene.ball1Events.length > 0) {
      this.trail1 = updateAndDrawTrail(this.trail1, b1.y, ball1Color);
    } else {
      this.trail1 = [];
    }

    // 9. Draw Pre-rendered Glow Ball Sprites at 60 FPS
    if (scene.ball2Events.length > 0) {
      const s2 = this.getSprite(2, ball2Color, ballRadius, safeBloom);
      ctx.drawImage(s2.canvas, playheadX - s2.size / 2, b2.y - s2.size / 2);
    }
    if (scene.ball1Events.length > 0) {
      const s1 = this.getSprite(1, ball1Color, ballRadius, safeBloom);
      ctx.drawImage(s1.canvas, playheadX - s1.size / 2, b1.y - s1.size / 2);
    }

    // 10. Viral Hook Text (first 4 seconds with smooth fade-in and fade-out)
    const minDim = Math.min(canvasWidth, canvasHeight);
    const overlayY = Math.round(canvasHeight * 0.092);
    const hookFontSize = Math.round(minDim * 0.056);
    const revealFontSize = Math.round(minDim * 0.05);

    const trimmedHook = hookText.trim();
    if (trimmedHook && currentTime <= 4.0) {
      let alpha = 1;
      if (currentTime < 0.35) {
        alpha = Math.max(0, currentTime / 0.35);
      } else if (currentTime > 3.1) {
        alpha = Math.max(0, (4.0 - currentTime) / 0.9);
      }
      if (alpha > 0.01) {
        this.drawCenterOverlayText(
          ctx,
          trimmedHook,
          overlayY,
          alpha,
          hookFontSize,
          '#FFFFFF',
          canvasWidth
        );
      }
    }

    // 11. Song Title Reveal (near end of song)
    const trimmedReveal = revealTitle.trim();
    const revealStart = Math.max(4.5, songDuration - 4.2);
    if (trimmedReveal && currentTime >= revealStart) {
      const elapsed = currentTime - revealStart;
      const alpha = Math.min(1, elapsed / 0.65);
      const slideOffset = (1 - Math.min(1, elapsed / 0.65)) * 18;
      this.drawCenterOverlayText(
        ctx,
        trimmedReveal,
        overlayY + slideOffset,
        alpha,
        revealFontSize,
        '#FDE047',
        canvasWidth,
        'SONG REVEAL'
      );
    }

    // 12. Subtle Creator Watermark Handle (bottom center)
    const trimmedWatermark = watermarkText.trim();
    if (trimmedWatermark) {
      ctx.save();
      ctx.font = `600 ${Math.round(minDim * 0.024)}px "DM Sans", system-ui, sans-serif`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillStyle = 'rgba(241, 245, 249, 0.45)';
      ctx.fillText(
        trimmedWatermark,
        canvasWidth / 2,
        canvasHeight - Math.round(canvasHeight * 0.038)
      );
      ctx.restore();
    }
  }

  private drawCenterOverlayText(
    ctx: CanvasRenderingContext2D,
    text: string,
    centerY: number,
    alpha: number,
    fontSize: number,
    accentColor: string,
    canvasWidth: number,
    kicker?: string
  ) {
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';

    if (kicker) {
      ctx.font = '600 22px "DM Sans", system-ui, sans-serif';
      ctx.fillStyle = 'rgba(226, 232, 240, 0.78)';
      ctx.fillText(kicker, canvasWidth / 2, centerY - (fontSize * 0.85));
    }

    ctx.font = `700 ${fontSize}px "Plus Jakarta Sans", system-ui, sans-serif`;

    const words = text.split(/\s+/);
    const lines: string[] = [];
    let currentLine = '';
    const maxWidth = canvasWidth - 160;
    for (const word of words) {
      const candidate = currentLine ? `${currentLine} ${word}` : word;
      if (ctx.measureText(candidate).width > maxWidth && currentLine) {
        lines.push(currentLine);
        currentLine = word;
      } else {
        currentLine = candidate;
      }
    }
    if (currentLine) lines.push(currentLine);

    const lineHeight = fontSize * 1.18;
    const startY = centerY - ((lines.length - 1) * lineHeight) / 2;

    ctx.shadowColor = 'rgba(0, 0, 0, 0.75)';
    ctx.shadowBlur = 24;
    ctx.shadowOffsetY = 6;

    lines.forEach((line, idx) => {
      const ly = startY + idx * lineHeight;
      ctx.lineWidth = 8;
      ctx.strokeStyle = 'rgba(8, 16, 30, 0.82)';
      ctx.strokeText(line, canvasWidth / 2, ly);
      ctx.fillStyle = accentColor;
      ctx.fillText(line, canvasWidth / 2, ly);
    });

    ctx.restore();
  }
}
