import {
  CANVAS_HEIGHT,
  CANVAS_WIDTH,
  LandingEvent,
  PreparedScene,
} from './midi-engine';

export type BgThemeId = 'navy' | 'obsidian' | 'emerald' | 'crimson';
export type NoteColorMode = 'pitch' | 'ball' | 'ice';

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
  obsidian: {
    label: 'Obsidian Gold',
    top: '#09090C',
    mid: '#141216',
    bottom: '#1E1916',
    glowA: 'rgba(251, 191, 36, 0.09)',
    glowB: 'rgba(244, 63, 94, 0.04)',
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

export interface RenderOptions {
  currentTime: number;
  deltaTime: number;
  songDuration: number;
  scrollSpeed: number; // px/sec
  bounceHeight: number; // multiplier 0.4 .. 2.0
  ballRadius: number; // 10 .. 28
  trailLength: number; // 0 .. 1
  playheadRatio: number; // 0.20 .. 0.50
  bgTheme: BgThemeId;
  noteColorMode: NoteColorMode;
  showGridLines: boolean;
  showRipples: boolean;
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

function createBallGlowSprite(color: string, radius: number): BallSpriteCache {
  const size = Math.max(96, Math.round(radius * 8.4));
  const off = document.createElement('canvas');
  off.width = size;
  off.height = size;
  const octx = off.getContext('2d');
  if (!octx) return { color, radius, canvas: off, size };

  const cx = size / 2;
  const cy = size / 2;
  const { r, g, b } = hexToRgb(color);

  const halo = octx.createRadialGradient(cx, cy, radius * 0.4, cx, cy, size * 0.48);
  halo.addColorStop(0, `rgba(${r}, ${g}, ${b}, 0.85)`);
  halo.addColorStop(0.28, `rgba(${r}, ${g}, ${b}, 0.42)`);
  halo.addColorStop(0.6, `rgba(${r}, ${g}, ${b}, 0.12)`);
  halo.addColorStop(1, `rgba(${r}, ${g}, ${b}, 0)`);
  octx.fillStyle = halo;
  octx.beginPath();
  octx.arc(cx, cy, size * 0.48, 0, Math.PI * 2);
  octx.fill();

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

  return { color, radius, canvas: off, size };
}

function computeBallPosition(
  events: LandingEvent[],
  currentTime: number,
  bounceHeight: number,
  ballRadius: number,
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

  if (idx === -1) {
    const first = events[0];
    const targetY = first.barTopY - ballRadius;
    const leadWindow = Math.min(0.85, Math.max(0.25, first.time));
    const timeToFirst = first.time - currentTime;

    if (timeToFirst > leadWindow) {
      return { y: Math.max(ballRadius + 60, targetY - 170), activeLandingIndex: -1 };
    }
    const u = 1 - timeToFirst / leadWindow;
    const startY = Math.max(ballRadius + 60, targetY - 170);
    const y = startY + (targetY - startY) * (u * u);
    return { y, activeLandingIndex: -1 };
  }

  const prev = events[idx];
  const y1 = prev.barTopY - ballRadius;

  if (idx >= events.length - 1) {
    const elapsed = currentTime - prev.time;
    if (elapsed < 0.55) {
      const u = elapsed / 0.55;
      const smallBounce = 70 * bounceHeight;
      const y = y1 - 4 * smallBounce * u * (1 - u);
      return { y: Math.max(ballRadius + 50, y), activeLandingIndex: idx };
    }
    return { y: y1, activeLandingIndex: idx };
  }

  const next = events[idx + 1];
  const y2 = next.barTopY - ballRadius;
  const gap = Math.max(0.02, next.time - prev.time);
  const u = Math.min(1, Math.max(0, (currentTime - prev.time) / gap));

  const rawArc = 540 * gap * gap * bounceHeight;
  const linearMidY = (y1 + y2) * 0.5;
  const maxAllowedArc = Math.max(36, linearMidY - (ballRadius + 64));
  const arcHeight = Math.min(rawArc, maxAllowedArc, 440 * bounceHeight);

  const y = y1 + (y2 - y1) * u - 4 * arcHeight * u * (1 - u);
  return {
    y: Math.max(ballRadius + 40, Math.min(CANVAS_HEIGHT - ballRadius - 40, y)),
    activeLandingIndex: idx,
  };
}

export class ReelCanvasEngine {
  private ball1Sprite: BallSpriteCache | null = null;
  private ball2Sprite: BallSpriteCache | null = null;
  private bgCanvas: HTMLCanvasElement | null = null;
  private cachedTheme: BgThemeId | null = null;

  private trail1: TrailPoint[] = [];
  private trail2: TrailPoint[] = [];
  private ripples: ImpactRipple[] = [];

  private lastTriggeredIdx1 = -1;
  private lastTriggeredIdx2 = -1;
  private lastTime = 0;

  public resetPhysicsState(currentTime = 0) {
    this.trail1 = [];
    this.trail2 = [];
    this.ripples = [];
    this.lastTriggeredIdx1 = -1;
    this.lastTriggeredIdx2 = -1;
    this.lastTime = currentTime;
  }

  private ensureBackgroundLayer(themeId: BgThemeId) {
    if (this.bgCanvas && this.cachedTheme === themeId) return this.bgCanvas;
    const theme = BG_THEMES[themeId] ?? BG_THEMES.navy;
    const off = document.createElement('canvas');
    off.width = CANVAS_WIDTH;
    off.height = CANVAS_HEIGHT;
    const ctx = off.getContext('2d');
    if (!ctx) return off;

    const grad = ctx.createLinearGradient(0, 0, 0, CANVAS_HEIGHT);
    grad.addColorStop(0, theme.top);
    grad.addColorStop(0.55, theme.mid);
    grad.addColorStop(1, theme.bottom);
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);

    const centerGlow = ctx.createRadialGradient(
      CANVAS_WIDTH * 0.5,
      CANVAS_HEIGHT * 0.5,
      40,
      CANVAS_WIDTH * 0.5,
      CANVAS_HEIGHT * 0.5,
      CANVAS_WIDTH * 0.72
    );
    centerGlow.addColorStop(0, theme.glowA);
    centerGlow.addColorStop(0.45, theme.glowB);
    centerGlow.addColorStop(1, 'rgba(8, 16, 30, 0)');
    ctx.fillStyle = centerGlow;
    ctx.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);

    this.bgCanvas = off;
    this.cachedTheme = themeId;
    return off;
  }

  private getSprite(which: 1 | 2, color: string, radius: number): BallSpriteCache {
    if (which === 1) {
      if (
        !this.ball1Sprite ||
        this.ball1Sprite.color !== color ||
        this.ball1Sprite.radius !== radius
      ) {
        this.ball1Sprite = createBallGlowSprite(color, radius);
      }
      return this.ball1Sprite;
    } else {
      if (
        !this.ball2Sprite ||
        this.ball2Sprite.color !== color ||
        this.ball2Sprite.radius !== radius
      ) {
        this.ball2Sprite = createBallGlowSprite(color, radius);
      }
      return this.ball2Sprite;
    }
  }

  public render(
    ctx: CanvasRenderingContext2D,
    scene: PreparedScene,
    opts: RenderOptions
  ) {
    const {
      currentTime,
      songDuration,
      scrollSpeed,
      bounceHeight,
      ballRadius,
      trailLength,
      playheadRatio,
      bgTheme,
      noteColorMode,
      showGridLines,
      showRipples,
      ball1Color,
      ball2Color,
      showNoteLabels,
      hookText,
      revealTitle,
      watermarkText,
      beatTimes,
    } = opts;

    const playheadX = Math.round(CANVAS_WIDTH * Math.max(0.2, Math.min(0.55, playheadRatio)));

    const worldDt = currentTime - this.lastTime;
    if (worldDt < -0.04 || Math.abs(worldDt) > 1.5) {
      this.trail1 = [];
      this.trail2 = [];
      this.ripples = [];
      this.lastTriggeredIdx1 = -1;
      this.lastTriggeredIdx2 = -1;
    }
    this.lastTime = currentTime;

    // 1. Static cached gradient + warm center ambient glow
    const bg = this.ensureBackgroundLayer(bgTheme);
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
        ctx.lineTo(CANVAS_WIDTH, y);
        ctx.stroke();
      }

      ctx.strokeStyle = 'rgba(148, 163, 184, 0.075)';
      ctx.lineWidth = 1.5;
      for (let i = 0; i < beatTimes.length; i++) {
        const bt = beatTimes[i];
        const bx = playheadX + (bt - currentTime) * scrollSpeed;
        if (bx < -10) continue;
        if (bx > CANVAS_WIDTH + 10) break;
        ctx.beginPath();
        ctx.moveTo(bx, 0);
        ctx.lineTo(bx, CANVAS_HEIGHT);
        ctx.stroke();
      }
      ctx.restore();
    }

    // 3. Scrolling colored note bars
    const barH = scene.barHeight;
    const radius = Math.min(10, barH * 0.4);

    ctx.save();
    if (showNoteLabels) {
      ctx.font = `700 ${Math.max(12, Math.min(17, Math.round(barH * 0.56)))}px "Plus Jakarta Sans", system-ui, sans-serif`;
      ctx.textBaseline = 'middle';
      ctx.textAlign = 'left';
    }

    for (let i = 0; i < scene.notes.length; i++) {
      const note = scene.notes[i];
      const x = playheadX + (note.time - currentTime) * scrollSpeed;
      const w = Math.max(22, note.duration * scrollSpeed);

      if (x + w < -40) continue;
      if (x > CANVAS_WIDTH + 40) break;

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
        barFill = note.hand === 1 ? '#7DD3FC' : '#38BDF8';
        barText = '#082F49';
      }

      if (isActive || attackFlash > 0) {
        ctx.save();
        ctx.shadowColor = barFill;
        ctx.shadowBlur = 18 + attackFlash * 16;
        ctx.fillStyle = barFill;
        ctx.beginPath();
        ctx.roundRect(x, topY, w, barH, radius);
        ctx.fill();
        ctx.restore();

        ctx.fillStyle = `rgba(255, 255, 255, ${0.22 + attackFlash * 0.52})`;
        ctx.beginPath();
        ctx.roundRect(x, topY, w, barH, radius);
        ctx.fill();
      } else {
        ctx.fillStyle = barFill;
        ctx.globalAlpha = x + w < playheadX ? 0.58 : 0.92;
        ctx.beginPath();
        ctx.roundRect(x, topY, w, barH, radius);
        ctx.fill();

        ctx.fillStyle = 'rgba(255, 255, 255, 0.28)';
        ctx.beginPath();
        ctx.roundRect(x + 2, topY + 1, Math.max(4, w - 4), 3, 2);
        ctx.fill();
        ctx.globalAlpha = 1;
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
    const playheadGlow = ctx.createLinearGradient(
      playheadX - 28,
      0,
      playheadX + 28,
      0
    );
    playheadGlow.addColorStop(0, 'rgba(255, 255, 255, 0)');
    playheadGlow.addColorStop(0.5, 'rgba(224, 242, 254, 0.28)');
    playheadGlow.addColorStop(1, 'rgba(255, 255, 255, 0)');
    ctx.fillStyle = playheadGlow;
    ctx.fillRect(playheadX - 28, 0, 56, CANVAS_HEIGHT);

    ctx.strokeStyle = 'rgba(255, 255, 255, 0.88)';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(playheadX, 0);
    ctx.lineTo(playheadX, CANVAS_HEIGHT);
    ctx.stroke();
    ctx.restore();

    // 5. Dual Bouncing Ball Positions & Impact Ripples
    const b1 = computeBallPosition(
      scene.ball1Events,
      currentTime,
      bounceHeight,
      ballRadius,
      CANVAS_HEIGHT * 0.36
    );
    const b2 = computeBallPosition(
      scene.ball2Events,
      currentTime,
      bounceHeight,
      ballRadius,
      CANVAS_HEIGHT * 0.66
    );

    if (
      b1.activeLandingIndex > this.lastTriggeredIdx1 &&
      b1.activeLandingIndex >= 0
    ) {
      const ev = scene.ball1Events[b1.activeLandingIndex];
      if (showRipples && Math.abs(currentTime - ev.time) < 0.14) {
        this.ripples.push({
          x: playheadX,
          y: ev.barTopY,
          color: ball1Color,
          age: 0,
          maxAge: 0.44,
        });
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
      if (showRipples && Math.abs(currentTime - ev.time) < 0.14) {
        this.ripples.push({
          x: playheadX,
          y: ev.barTopY,
          color: ball2Color,
          age: 0,
          maxAge: 0.44,
        });
      }
      this.lastTriggeredIdx2 = b2.activeLandingIndex;
    } else if (b2.activeLandingIndex < this.lastTriggeredIdx2) {
      this.lastTriggeredIdx2 = b2.activeLandingIndex;
    }

    // 6. Update & Draw Impact Ripples
    const rippleAdvance = worldDt > 0 ? worldDt : opts.isPlaying ? opts.deltaTime : 0;
    const nextRipples: ImpactRipple[] = [];
    if (showRipples) {
      ctx.save();
      for (const rp of this.ripples) {
        const nextAge = rp.age + rippleAdvance;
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

    // 7. World-Anchored Comet Trails
    const shiftX = worldDt > 0 ? scrollSpeed * worldDt : 0;
    const maxTrailDist = Math.max(40, 480 * trailLength);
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
        for (let i = 1; i < updated.length; i++) {
          const p0 = updated[i - 1];
          const p1 = updated[i];
          const t = i / (updated.length - 1);
          const alpha = Math.pow(t, 1.8) * 0.72;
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

    // 8. Draw Pre-rendered Glow Ball Sprites at 60 FPS
    if (scene.ball2Events.length > 0) {
      const s2 = this.getSprite(2, ball2Color, ballRadius);
      ctx.drawImage(s2.canvas, playheadX - s2.size / 2, b2.y - s2.size / 2);
    }
    if (scene.ball1Events.length > 0) {
      const s1 = this.getSprite(1, ball1Color, ballRadius);
      ctx.drawImage(s1.canvas, playheadX - s1.size / 2, b1.y - s1.size / 2);
    }

    // 9. Viral Hook Text (first 4 seconds with smooth fade-in and fade-out)
    const trimmedHook = hookText.trim();
    if (trimmedHook && currentTime <= 4.0) {
      let alpha = 1;
      if (currentTime < 0.35) {
        alpha = Math.max(0, currentTime / 0.35);
      } else if (currentTime > 3.1) {
        alpha = Math.max(0, (4.0 - currentTime) / 0.9);
      }
      if (alpha > 0.01) {
        this.drawCenterOverlayText(ctx, trimmedHook, 185, alpha, 64, '#FFFFFF');
      }
    }

    // 10. Song Title Reveal (near end of song)
    const trimmedReveal = revealTitle.trim();
    const revealStart = Math.max(4.5, songDuration - 4.2);
    if (trimmedReveal && currentTime >= revealStart) {
      const elapsed = currentTime - revealStart;
      const alpha = Math.min(1, elapsed / 0.65);
      const slideOffset = (1 - Math.min(1, elapsed / 0.65)) * 18;
      this.drawCenterOverlayText(
        ctx,
        trimmedReveal,
        185 + slideOffset,
        alpha,
        56,
        '#FDE047',
        'SONG REVEAL'
      );
    }

    // 11. Subtle Creator Watermark Handle (bottom center)
    const trimmedWatermark = watermarkText.trim();
    if (trimmedWatermark) {
      ctx.save();
      ctx.font = '600 26px "DM Sans", system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillStyle = 'rgba(241, 245, 249, 0.45)';
      ctx.fillText(trimmedWatermark, CANVAS_WIDTH / 2, CANVAS_HEIGHT - 72);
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
    kicker?: string
  ) {
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';

    if (kicker) {
      ctx.font = '600 24px "DM Sans", system-ui, sans-serif';
      ctx.fillStyle = 'rgba(226, 232, 240, 0.78)';
      ctx.fillText(kicker, CANVAS_WIDTH / 2, centerY - 56);
    }

    ctx.font = `700 ${fontSize}px "Plus Jakarta Sans", system-ui, sans-serif`;

    const words = text.split(/\s+/);
    const lines: string[] = [];
    let currentLine = '';
    const maxWidth = CANVAS_WIDTH - 160;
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
      ctx.strokeText(line, CANVAS_WIDTH / 2, ly);
      ctx.fillStyle = accentColor;
      ctx.fillText(line, CANVAS_WIDTH / 2, ly);
    });

    ctx.restore();
  }
}
