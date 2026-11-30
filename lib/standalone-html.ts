export function generateStandaloneHtml(): string {
  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>BounceKeys — MIDI-to-Reel Piano Visualizer Studio</title>
  <link rel="preconnect" href="https://fonts.googleapis.com" />
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin />
  <link href="https://fonts.googleapis.com/css2?family=DM+Sans:wght@400;500;600&family=JetBrains+Mono:wght@400;500;600&family=Plus+Jakarta+Sans:wght@600;700&display=swap" rel="stylesheet" />
  <style>
    :root {
      --bg: #0b0f17;
      --panel: #111722;
      --border: rgba(255, 255, 255, 0.08);
      --text: #f1f5f9;
      --muted: #94a3b8;
      --accent: #f43f5e;
      --accent-hover: #e11d48;
    }
    * { box-sizing: border-box; margin: 0; padding: 0; }
    body {
      background: var(--bg);
      color: var(--text);
      font-family: 'DM Sans', system-ui, sans-serif;
      height: 100vh;
      overflow: hidden;
      display: flex;
      flex-direction: column;
    }
    header {
      height: 56px;
      padding: 0 24px;
      border-bottom: 1px solid var(--border);
      display: flex;
      align-items: center;
      justify-content: space-between;
      flex-shrink: 0;
      background: #0d121c;
    }
    .brand {
      font-family: 'Plus Jakarta Sans', sans-serif;
      font-weight: 700;
      font-size: 18px;
      letter-spacing: -0.02em;
    }
    .meta-inline {
      font-size: 13px;
      color: var(--muted);
      font-variant-numeric: tabular-nums;
      display: flex;
      gap: 10px;
      align-items: center;
    }
    main {
      flex: 1;
      display: grid;
      grid-template-columns: 440px 1fr;
      min-height: 0;
    }
    aside {
      background: var(--panel);
      border-right: 1px solid var(--border);
      overflow-y: auto;
      display: flex;
      flex-direction: column;
      min-height: 0;
    }
    .tab-bar {
      padding: 12px 20px 10px;
      border-bottom: 1px solid var(--border);
      background: #111722;
      flex-shrink: 0;
    }
    .tabs {
      display: grid;
      grid-template-columns: repeat(3, 1fr);
      gap: 4px;
      background: #0b0f17;
      padding: 3px;
      border-radius: 8px;
      border: 1px solid var(--border);
    }
    .tab-btn {
      background: transparent;
      border: none;
      color: var(--muted);
      padding: 8px 10px;
      font-size: 12px;
      font-weight: 500;
      border-radius: 6px;
      cursor: pointer;
      text-align: center;
      transition: all 0.15s ease;
    }
    .tab-btn.active {
      background: rgba(255,255,255,0.1);
      color: #fff;
    }
    .tab-content {
      padding: 20px;
      overflow-y: auto;
      flex: 1;
      display: flex;
      flex-direction: column;
      gap: 20px;
    }
    .section-title {
      font-family: 'Plus Jakarta Sans', sans-serif;
      font-size: 13px;
      font-weight: 600;
      color: #cbd5e1;
      margin-bottom: 10px;
    }
    .drop-zone {
      border: 1px dashed rgba(255,255,255,0.2);
      border-radius: 10px;
      padding: 16px;
      text-align: center;
      cursor: pointer;
      background: rgba(255,255,255,0.02);
      transition: border-color 0.15s ease, background 0.15s ease;
    }
    .drop-zone:hover, .drop-zone.drag {
      border-color: var(--accent);
      background: rgba(244, 63, 94, 0.06);
    }
    .row { display: flex; gap: 10px; align-items: center; }
    .col { display: flex; flex-direction: column; gap: 6px; }
    label { font-size: 12px; color: var(--muted); display: flex; justify-content: space-between; align-items: center; }
    select, input[type="text"] {
      width: 100%;
      background: #0b0f17;
      border: 1px solid var(--border);
      color: var(--text);
      padding: 9px 12px;
      border-radius: 8px;
      font-size: 13px;
      font-family: inherit;
    }
    select:focus, input[type="text"]:focus { outline: none; border-color: var(--accent); }
    input[type="range"] { width: 100%; accent-color: #f8fafc; cursor: pointer; }
    input[type="color"] {
      width: 34px; height: 30px; border: 1px solid var(--border);
      border-radius: 6px; background: transparent; cursor: pointer; padding: 2px;
    }
    button {
      border: 1px solid var(--border);
      background: #1a2232;
      color: var(--text);
      padding: 9px 14px;
      border-radius: 8px;
      font-size: 13px;
      font-weight: 500;
      font-family: inherit;
      cursor: pointer;
      transition: background 0.15s ease, transform 0.1s ease;
      white-space: nowrap;
    }
    button:hover { background: #243046; }
    button:disabled { opacity: 0.45; cursor: not-allowed; }
    button.primary {
      background: var(--accent);
      border-color: transparent;
      color: #fff;
      font-weight: 600;
    }
    button.primary:hover { background: var(--accent-hover); }
    .divider { height: 1px; background: var(--border); }
    .dock {
      padding: 16px 20px;
      background: #0e141f;
      border-top: 1px solid var(--border);
      flex-shrink: 0;
      display: flex;
      flex-direction: column;
      gap: 12px;
    }
    .preview-stage {
      display: flex;
      flex-direction: column;
      align-items: center;
      justify-content: center;
      padding: 24px;
      min-height: 0;
      position: relative;
    }
    .phone-frame {
      height: calc(100vh - 120px);
      max-height: 860px;
      aspect-ratio: 9 / 16;
      background: #050811;
      border-radius: 28px;
      padding: 10px;
      border: 1px solid rgba(255,255,255,0.12);
      box-shadow: 0 24px 60px rgba(0,0,0,0.65);
      display: flex;
    }
    canvas {
      width: 100%;
      height: 100%;
      border-radius: 20px;
      display: block;
      background: #08101e;
    }
    .mono { font-family: 'JetBrains Mono', monospace; font-variant-numeric: tabular-nums; }
    .progress-box {
      background: rgba(244, 63, 94, 0.08);
      border: 1px solid rgba(244, 63, 94, 0.35);
      border-radius: 8px;
      padding: 10px 12px;
      display: none;
      flex-direction: column;
      gap: 6px;
    }
    .progress-bar { height: 6px; background: rgba(255,255,255,0.1); border-radius: 99px; overflow: hidden; }
    .progress-fill { height: 100%; width: 0%; background: var(--accent); transition: width 0.1s linear; }
    @media (max-width: 960px) {
      body { height: auto; overflow: auto; }
      main { grid-template-columns: 1fr; }
      .phone-frame { height: auto; width: 100%; max-width: 380px; }
    }
  </style>
</head>
<body>
  <header>
    <div class="brand">BounceKeys Studio</div>
    <div class="meta-inline mono">
      <span id="songMeta">Midnight Rain · 108 BPM</span>
      <span>·</span>
      <span id="audioStatus">Grand Piano Ready</span>
    </div>
  </header>

  <main>
    <aside>
      <div class="tab-bar">
        <div class="tabs">
          <button type="button" class="tab-btn active" data-tab="source" id="tabBtnSource">Source & Mix</button>
          <button type="button" class="tab-btn" data-tab="physics" id="tabBtnPhysics">Physics</button>
          <button type="button" class="tab-btn" data-tab="visuals" id="tabBtnVisuals">Look & Text</button>
        </div>
      </div>

      <div class="tab-content" id="tabContentSource">
        <div>
          <div class="section-title">01. MIDI Source</div>
          <div id="dropZone" class="drop-zone">
            <div style="font-size:13px;font-weight:500;">Drop .mid / .midi file here or click to browse</div>
            <div id="fileName" style="font-size:12px;color:var(--muted);margin-top:4px;">Loaded: Midnight Rain Etude (Demo)</div>
            <input id="fileInput" type="file" accept=".mid,.midi" hidden />
          </div>
          <div style="margin-top:10px;" class="col">
            <label style="font-size:12px;color:var(--muted);">Built-in Demo Melodies</label>
            <div class="row" style="gap:6px;">
              <button type="button" id="demo1Btn" style="flex:1;font-size:11px;">Midnight Rain</button>
              <button type="button" id="demo2Btn" style="flex:1;font-size:11px;">Neon Pulse</button>
              <button type="button" id="demo3Btn" style="flex:1;font-size:11px;">Golden Waltz</button>
            </div>
          </div>
        </div>

        <div class="divider"></div>

        <div class="col" style="gap:10px;">
          <div class="section-title" style="margin-bottom:0;">02. Track & Hand Routing</div>
          <div class="col">
            <label for="track1Select">Ball 1 (Top / Melody)</label>
            <select id="track1Select"></select>
          </div>
          <div class="col">
            <label for="track2Select">Ball 2 (Bottom / Bass)</label>
            <select id="track2Select"></select>
          </div>
          <div class="col" style="gap:6px;">
            <label style="align-items:center;justify-content:flex-start;gap:8px;cursor:pointer;color:var(--text);">
              <input id="enableBall2Toggle" type="checkbox" checked />
              <span>Enable Ball 2 (Dual-Hand Mode)</span>
            </label>
            <label style="align-items:center;justify-content:flex-start;gap:8px;cursor:pointer;color:var(--text);">
              <input id="autoSplitToggle" type="checkbox" checked />
              <span>Auto-Split Single Track at Middle C (Note 60)</span>
            </label>
          </div>
          <div class="col" id="splitNoteBox">
            <label><span>Split Pitch Threshold</span><span id="splitNoteVal" class="mono">C4 (60)</span></label>
            <input id="splitNoteSlider" type="range" min="48" max="72" step="1" value="60" />
          </div>
          <div class="col" style="gap:6px;padding-top:4px;">
            <label>MIDI Quantize Grid</label>
            <div class="row" style="gap:4px;" id="quantizeGridGroup">
              <button type="button" class="tab-btn active" data-q="off" style="flex:1;">Off</button>
              <button type="button" class="tab-btn" data-q="1/4" style="flex:1;">1/4</button>
              <button type="button" class="tab-btn" data-q="1/8" style="flex:1;">1/8</button>
              <button type="button" class="tab-btn" data-q="1/16" style="flex:1;">1/16</button>
            </div>
          </div>
        </div>

        <div class="divider"></div>

        <div class="col" style="gap:10px;">
          <div class="section-title" style="margin-bottom:0;">03. Tempo & Audio Mix</div>
          <div class="col">
            <label><span>Playback Tempo</span><span id="tempoScaleVal" class="mono">1.00×</span></label>
            <input id="tempoScaleSlider" type="range" min="0.5" max="1.5" step="0.05" value="1.0" />
          </div>
          <div class="col">
            <label><span>Master Volume</span><span id="volVal" class="mono">85%</span></label>
            <input id="volSlider" type="range" min="0" max="100" step="1" value="85" />
          </div>
          <div class="col">
            <label><span>Concert Hall Reverb</span><span id="reverbVal" class="mono">22%</span></label>
            <input id="reverbSlider" type="range" min="0" max="85" step="1" value="22" />
          </div>
        </div>
      </div>

      <div class="tab-content" id="tabContentPhysics" style="display:none;">
        <div class="col" style="gap:14px;">
          <div class="row" style="justify-content:space-between;">
            <div class="section-title" style="margin-bottom:0;">Physics & Framing</div>
            <button type="button" id="resetPhysicsBtn" style="font-size:11px;padding:4px 8px;">Reset Defaults</button>
          </div>
          <div class="col">
            <label><span>Scroll Speed</span><span id="speedVal" class="mono">380 px/s</span></label>
            <input id="speedSlider" type="range" min="220" max="680" step="10" value="380" />
          </div>
          <div class="col">
            <label><span>Bounce Arc Height</span><span id="bounceVal" class="mono">1.00×</span></label>
            <input id="bounceSlider" type="range" min="0.4" max="2.0" step="0.05" value="1.0" />
          </div>
          <div class="col">
            <label><span>Ball Radius</span><span id="radiusVal" class="mono">17 px</span></label>
            <input id="radiusSlider" type="range" min="10" max="28" step="1" value="17" />
          </div>
          <div class="col">
            <label><span>Comet Trail Length</span><span id="trailVal" class="mono">75%</span></label>
            <input id="trailSlider" type="range" min="0" max="1" step="0.05" value="0.75" />
          </div>
          <div class="col">
            <label><span>Playhead Position</span><span id="playheadVal" class="mono">34%</span></label>
            <input id="playheadSlider" type="range" min="0.2" max="0.5" step="0.01" value="0.34" />
          </div>
        </div>
      </div>

      <div class="tab-content" id="tabContentVisuals" style="display:none;">
        <div class="col" style="gap:14px;">
          <div class="section-title" style="margin-bottom:0;">Theme & Palettes</div>
          <div class="col">
            <label>Background Theme</label>
            <select id="bgThemeSelect">
              <option value="navy">Midnight Navy</option>
              <option value="obsidian">Obsidian Gold</option>
              <option value="emerald">Emerald Velvet</option>
              <option value="crimson">Royal Crimson</option>
            </select>
          </div>
          <div class="col">
            <label>Note Bar Color Mode</label>
            <select id="colorModeSelect">
              <option value="pitch">Pitch Class (Rainbow)</option>
              <option value="ball">Match Balls</option>
              <option value="ice">Arctic Ice</option>
            </select>
          </div>
          <div class="row" style="justify-content:space-between;">
            <div class="row"><input id="ball1Color" type="color" value="#FF2E54" /><span style="font-size:12px;">Ball 1</span></div>
            <div class="row"><input id="ball2Color" type="color" value="#A5F3FC" /><span style="font-size:12px;">Ball 2</span></div>
          </div>
          <div class="col" style="gap:6px;">
            <label style="align-items:center;justify-content:flex-start;gap:8px;cursor:pointer;color:var(--text);">
              <input id="labelsToggle" type="checkbox" checked />
              <span>Show Note Name Labels (C, D, F#)</span>
            </label>
            <label style="align-items:center;justify-content:flex-start;gap:8px;cursor:pointer;color:var(--text);">
              <input id="gridToggle" type="checkbox" checked />
              <span>Show Piano-Roll & Beat Grid Lines</span>
            </label>
            <label style="align-items:center;justify-content:flex-start;gap:8px;cursor:pointer;color:var(--text);">
              <input id="ripplesToggle" type="checkbox" checked />
              <span>Show Note Impact Ripples</span>
            </label>
          </div>
          <div class="divider"></div>
          <div class="section-title" style="margin-bottom:0;">Viral Hooks & Watermark</div>
          <div class="col">
            <label for="hookInput">Hook Text (First 4s)</label>
            <input id="hookInput" type="text" value="GUESS THE SONG" />
          </div>
          <div class="col">
            <label for="revealInput">Song Title Reveal (End)</label>
            <input id="revealInput" type="text" value="Midnight Rain Etude" />
          </div>
          <div class="col">
            <label for="watermarkInput">Creator Watermark (Optional)</label>
            <input id="watermarkInput" type="text" value="" placeholder="@yourchannel" />
          </div>
        </div>
      </div>

      <div class="dock">
        <div class="col" style="gap:4px;">
          <label><span style="color:var(--muted)">Timeline (Space to Play)</span><span id="timeLabel" class="mono">00:00 / 00:21</span></label>
          <input id="timelineSlider" type="range" min="0" max="21" step="0.01" value="0" />
        </div>
        <div class="row">
          <button id="playBtn" class="primary" style="flex:1;">Play</button>
          <button id="stopBtn">Restart</button>
        </div>
        <button id="exportBtn" class="primary" style="width:100%;padding:11px;">Export & Record Reel Video</button>
        <div id="exportProgressBox" class="progress-box">
          <div class="row" style="justify-content:space-between;font-size:12px;">
            <span id="exportStatusText">Recording Reel (60 FPS)...</span>
            <span id="exportPct" class="mono">0%</span>
          </div>
          <div class="progress-bar"><div id="exportFill" class="progress-fill"></div></div>
        </div>
      </div>
    </aside>

    <section class="preview-stage">
      <div class="phone-frame">
        <canvas id="reelCanvas" width="1080" height="1920"></canvas>
      </div>
    </section>
  </main>

  <script type="module">
    import { Midi } from 'https://esm.sh/@tonejs/midi';
    import * as Tone from 'https://esm.sh/tone';

    const W = 1080, H = 1920, BALL_R_DEF = 17;
    const NOTE_NAMES = ['C','C#','D','D#','E','F','F#','G','G#','A','A#','B'];
    const PITCH_COLORS = [
      { fill: '#22D3EE', text: '#042F2E' }, { fill: '#38BDF8', text: '#082F49' },
      { fill: '#FACC15', text: '#422006' }, { fill: '#FDE047', text: '#422006' },
      { fill: '#34D399', text: '#022C22' }, { fill: '#4ADE80', text: '#052E16' },
      { fill: '#A78BFA', text: '#1E1B4B' }, { fill: '#C084FC', text: '#2E1065' },
      { fill: '#F472B6', text: '#500724' }, { fill: '#FB7185', text: '#4C0519' },
      { fill: '#2DD4BF', text: '#042F2E' }, { fill: '#E879F9', text: '#4A044E' }
    ];
    const BG_PALETTES = {
      navy: { top: '#08101E', mid: '#0D192D', bottom: '#12223A', gA: 'rgba(249,168,92,0.085)', gB: 'rgba(56,189,248,0.045)' },
      obsidian: { top: '#09090C', mid: '#141216', bottom: '#1E1916', gA: 'rgba(251,191,36,0.09)', gB: 'rgba(244,63,94,0.04)' },
      emerald: { top: '#041210', mid: '#071E1A', bottom: '#0B2B25', gA: 'rgba(52,211,153,0.085)', gB: 'rgba(56,189,248,0.04)' },
      crimson: { top: '#120710', mid: '#1D0B19', bottom: '#290E22', gA: 'rgba(244,63,94,0.095)', gB: 'rgba(168,85,247,0.045)' }
    };

    const canvas = document.getElementById('reelCanvas');
    const ctx = canvas.getContext('2d');
    const dropZone = document.getElementById('dropZone');
    const fileInput = document.getElementById('fileInput');
    const fileNameEl = document.getElementById('fileName');
    const songMetaEl = document.getElementById('songMeta');
    const audioStatusEl = document.getElementById('audioStatus');
    const track1Select = document.getElementById('track1Select');
    const track2Select = document.getElementById('track2Select');
    const enableBall2Toggle = document.getElementById('enableBall2Toggle');
    const autoSplitToggle = document.getElementById('autoSplitToggle');
    const splitNoteBox = document.getElementById('splitNoteBox');
    const splitNoteSlider = document.getElementById('splitNoteSlider');
    const splitNoteVal = document.getElementById('splitNoteVal');
    const tempoScaleSlider = document.getElementById('tempoScaleSlider');
    const tempoScaleVal = document.getElementById('tempoScaleVal');
    const volSlider = document.getElementById('volSlider');
    const volVal = document.getElementById('volVal');
    const reverbSlider = document.getElementById('reverbSlider');
    const reverbVal = document.getElementById('reverbVal');
    const hookInput = document.getElementById('hookInput');
    const revealInput = document.getElementById('revealInput');
    const watermarkInput = document.getElementById('watermarkInput');
    const ball1ColorInput = document.getElementById('ball1Color');
    const ball2ColorInput = document.getElementById('ball2Color');
    const speedSlider = document.getElementById('speedSlider');
    const speedVal = document.getElementById('speedVal');
    const bounceSlider = document.getElementById('bounceSlider');
    const bounceVal = document.getElementById('bounceVal');
    const radiusSlider = document.getElementById('radiusSlider');
    const radiusVal = document.getElementById('radiusVal');
    const trailSlider = document.getElementById('trailSlider');
    const trailVal = document.getElementById('trailVal');
    const playheadSlider = document.getElementById('playheadSlider');
    const playheadVal = document.getElementById('playheadVal');
    const bgThemeSelect = document.getElementById('bgThemeSelect');
    const colorModeSelect = document.getElementById('colorModeSelect');
    const labelsToggle = document.getElementById('labelsToggle');
    const gridToggle = document.getElementById('gridToggle');
    const ripplesToggle = document.getElementById('ripplesToggle');
    const timelineSlider = document.getElementById('timelineSlider');
    const timeLabel = document.getElementById('timeLabel');
    const playBtn = document.getElementById('playBtn');
    const stopBtn = document.getElementById('stopBtn');
    const exportBtn = document.getElementById('exportBtn');
    const demo1Btn = document.getElementById('demo1Btn');
    const demo2Btn = document.getElementById('demo2Btn');
    const demo3Btn = document.getElementById('demo3Btn');
    const resetPhysicsBtn = document.getElementById('resetPhysicsBtn');
    const exportProgressBox = document.getElementById('exportProgressBox');
    const exportStatusText = document.getElementById('exportStatusText');
    const exportPct = document.getElementById('exportPct');
    const exportFill = document.getElementById('exportFill');

    // Tab buttons
    document.querySelectorAll('.tab-btn[data-tab]').forEach(btn => {
      btn.addEventListener('click', () => {
        document.querySelectorAll('.tab-btn[data-tab]').forEach(b => b.classList.remove('active'));
        document.querySelectorAll('.tab-content').forEach(c => c.style.display = 'none');
        btn.classList.add('active');
        document.getElementById('tabContent' + btn.dataset.tab.charAt(0).toUpperCase() + btn.dataset.tab.slice(1)).style.display = 'flex';
      });
    });

    // Quantize grid buttons
    let currentQuantize = 'off';
    document.querySelectorAll('#quantizeGridGroup button').forEach(btn => {
      btn.addEventListener('click', () => {
        document.querySelectorAll('#quantizeGridGroup button').forEach(b => b.classList.remove('active'));
        btn.classList.add('active');
        currentQuantize = btn.dataset.q;
        rebuildScene();
      });
    });

    let song = null, scene = null, part = null;
    let piano = null, fallbackSynth = null, reverbNode = null, samplerReady = false, samplerFailed = false;
    let isPlaying = false, isExporting = false, mediaRecorder = null, mediaDest = null;
    let trail1 = [], trail2 = [], ripples = [], lastIdx1 = -1, lastIdx2 = -1, lastRenderTime = 0;
    let sprite1 = null, sprite2 = null, bgLayer = null, cachedBgTheme = null;

    function fmtTime(sec) {
      const s = Math.max(0, Math.floor(sec));
      return String(Math.floor(s / 60)).padStart(2,'0') + ':' + String(s % 60).padStart(2,'0');
    }

    function midiToName(m) {
      const oct = Math.floor(m / 12) - 1;
      return NOTE_NAMES[m % 12] + oct;
    }

    function hexRgb(hex) {
      const h = hex.replace('#','');
      const n = parseInt(h.length===3 ? h.split('').map(c=>c+c).join('') : h, 16) || 0;
      return { r: (n>>16)&255, g: (n>>8)&255, b: n&255 };
    }

    function contrastText(hex) {
      const {r,g,b} = hexRgb(hex);
      return ((0.299*r + 0.587*g + 0.114*b)/255) > 0.58 ? '#090D16' : '#F8FAFC';
    }

    function makeBallSprite(color, radius) {
      const size = Math.max(96, Math.round(radius * 8.4)), off = document.createElement('canvas');
      off.width = size; off.height = size;
      const o = off.getContext('2d'), cx = size/2, cy = size/2;
      const {r,g,b} = hexRgb(color);
      const halo = o.createRadialGradient(cx,cy,radius*0.4,cx,cy,size*0.48);
      halo.addColorStop(0, \`rgba(\${r},\${g},\${b},0.85)\`);
      halo.addColorStop(0.3, \`rgba(\${r},\${g},\${b},0.4)\`);
      halo.addColorStop(1, \`rgba(\${r},\${g},\${b},0)\`);
      o.fillStyle = halo; o.beginPath(); o.arc(cx,cy,size*0.48,0,Math.PI*2); o.fill();
      const core = o.createRadialGradient(cx-4,cy-4,2,cx,cy,radius);
      core.addColorStop(0,'#FFFFFF');
      core.addColorStop(0.35,\`rgb(\${Math.min(255,r+55)},\${Math.min(255,g+55)},\${Math.min(255,b+55)})\`);
      core.addColorStop(1,\`rgb(\${r},\${g},\${b})\`);
      o.fillStyle = core; o.beginPath(); o.arc(cx,cy,radius,0,Math.PI*2); o.fill();
      return { color, radius, canvas: off, size };
    }

    function ensureBg(themeId) {
      if (bgLayer && cachedBgTheme === themeId) return bgLayer;
      const th = BG_PALETTES[themeId] || BG_PALETTES.navy;
      const off = document.createElement('canvas');
      off.width = W; off.height = H;
      const o = off.getContext('2d');
      const grad = o.createLinearGradient(0,0,0,H);
      grad.addColorStop(0, th.top); grad.addColorStop(0.55, th.mid); grad.addColorStop(1, th.bottom);
      o.fillStyle = grad; o.fillRect(0,0,W,H);
      const glow = o.createRadialGradient(W*0.5,H*0.5,40,W*0.5,H*0.5,W*0.72);
      glow.addColorStop(0, th.gA); glow.addColorStop(0.45, th.gB); glow.addColorStop(1,'rgba(8,16,30,0)');
      o.fillStyle = glow; o.fillRect(0,0,W,H);
      bgLayer = off; cachedBgTheme = themeId;
      return off;
    }

    async function initAudio() {
      if (piano || fallbackSynth) return;
      audioStatusEl.textContent = 'Loading Reverb & Piano...';

      const revMix = Number(reverbSlider.value) / 100;
      reverbNode = new Tone.Reverb({ decay: 2.3, preDelay: 0.015, wet: revMix }).toDestination();

      fallbackSynth = new Tone.PolySynth(Tone.Synth, {
        oscillator: { type: 'triangle' },
        envelope: { attack: 0.008, decay: 0.35, sustain: 0.25, release: 1.1 }
      }).connect(reverbNode);
      fallbackSynth.volume.value = -7;

      try {
        piano = new Tone.Sampler({
          urls: { A0:'A0.mp3', C1:'C1.mp3', 'D#1':'Ds1.mp3', 'F#1':'Fs1.mp3', A1:'A1.mp3', C2:'C2.mp3', 'D#2':'Ds2.mp3', 'F#2':'Fs2.mp3', A2:'A2.mp3', C3:'C3.mp3', 'D#3':'Ds3.mp3', 'F#3':'Fs3.mp3', A3:'A3.mp3', C4:'C4.mp3', 'D#4':'Ds4.mp3', 'F#4':'Fs4.mp3', A4:'A4.mp3', C5:'C5.mp3', 'D#5':'Ds5.mp3', 'F#5':'Fs5.mp3', A5:'A5.mp3', C6:'C6.mp3', 'D#6':'Ds6.mp3', 'F#6':'Fs6.mp3', A6:'A6.mp3', C7:'C7.mp3', 'D#7':'Ds7.mp3', 'F#7':'Fs7.mp3', A7:'A7.mp3', C8:'C8.mp3' },
          baseUrl: 'https://tonejs.github.io/audio/salamander/',
          release: 1.2,
          onload: () => { samplerReady = true; audioStatusEl.textContent = 'Grand Piano'; },
          onerror: () => { samplerFailed = true; audioStatusEl.textContent = 'PolySynth Fallback'; }
        }).connect(reverbNode);
        piano.volume.value = -2;
      } catch {
        samplerFailed = true;
        audioStatusEl.textContent = 'PolySynth Fallback';
      }
    }

    function createDemoMidi(preset) {
      const m = new Midi();
      if (preset === 'neon-arpeggio') {
        m.name = 'Neon Pulse Arpeggio';
        m.header.setTempo(128);
        const lead = m.addTrack(); lead.name = 'Lead Melody';
        const bass = m.addTrack(); bass.name = 'Driving Bass';
        const beat = 60/128, t = b => b*beat + 0.45;
        [[0,76,0.7,0.9],[1,79,0.7,0.88],[2,83,0.7,0.92],[3,81,0.7,0.86],[4,79,1.4,0.92],[6,76,0.7,0.84],[7,74,0.7,0.82],[8,72,0.7,0.88],[9,76,0.7,0.9],[10,79,0.7,0.92],[11,84,0.7,0.96],[12,83,1.4,0.92],[14,79,0.7,0.86],[15,76,0.7,0.84],[16,74,0.7,0.88],[17,77,0.7,0.9],[18,81,0.7,0.94],[19,86,0.7,0.96],[20,84,0.7,0.92],[21,83,0.7,0.9],[22,81,0.7,0.88],[23,79,0.7,0.86],[24,76,1.6,0.92],[26,79,0.8,0.86],[27,83,0.8,0.9],[28,88,2.5,0.96]].forEach(([b,n,d,v]) => lead.addNote({midi:n,time:t(b),duration:d*beat,velocity:v}));
        [[0,[40,47,52,55,40,47,52,55]],[4,[40,47,52,55,40,47,52,55]],[8,[36,43,48,52,36,43,48,52]],[12,[36,43,48,52,36,43,48,52]],[16,[38,45,50,53,38,45,50,53]],[20,[43,50,55,59,43,50,55,59]],[24,[40,47,52,55,40,47,52,55]],[28,[40,47,52,59]]].forEach(([sb,pat]) => pat.forEach((n,i)=>bass.addNote({midi:n,time:t(sb+i*0.5),duration:(sb===28&&i===3?2.0:0.4)*beat,velocity:i%4===0?0.82:0.64})));
        return m;
      }
      if (preset === 'golden-waltz') {
        m.name = 'Golden Hour Waltz';
        m.header.setTempo(132);
        const rh = m.addTrack(); rh.name = 'Soprano Waltz';
        const lh = m.addTrack(); lh.name = 'Waltz Accompaniment';
        const beat = 60/132, t = b => b*beat + 0.45;
        [[0,72,1.8,0.86],[2,76,0.9,0.82],[3,79,1.8,0.9],[5,76,0.9,0.82],[6,77,1.8,0.88],[8,74,0.9,0.8],[9,72,2.4,0.84],[12,76,1.8,0.88],[14,79,0.9,0.86],[15,84,1.8,0.94],[17,83,0.9,0.88],[18,81,0.9,0.9],[19,79,0.9,0.86],[20,77,0.9,0.84],[21,74,2.5,0.88],[24,72,0.9,0.84],[25,74,0.9,0.86],[26,76,0.9,0.88],[27,79,1.8,0.92],[29,81,0.9,0.88],[30,83,1.8,0.92],[32,79,0.9,0.86],[33,84,2.8,0.95]].forEach(([b,n,d,v]) => rh.addNote({midi:n,time:t(b),duration:d*beat,velocity:v}));
        [[0,48,55,60],[3,48,55,60],[6,41,53,57],[9,48,55,60],[12,48,55,60],[15,45,52,57],[18,41,53,57],[21,43,55,59],[24,48,55,60],[27,45,52,57],[30,43,55,59],[33,48,55,60]].forEach(([sb,root,mid,top],idx)=>{
          lh.addNote({midi:root,time:t(sb),duration:0.85*beat,velocity:0.78});
          if(idx===11) lh.addNote({midi:top,time:t(sb+1),duration:1.8*beat,velocity:0.68});
          else { lh.addNote({midi:mid,time:t(sb+1),duration:0.75*beat,velocity:0.6}); lh.addNote({midi:top,time:t(sb+2),duration:0.75*beat,velocity:0.58}); }
        });
        return m;
      }
      m.name = 'Midnight Rain Etude';
      m.header.setTempo(108);
      const rh = m.addTrack(); rh.name = 'Right Hand (Melody)';
      const lh = m.addTrack(); lh.name = 'Left Hand (Bass)';
      const beat = 60 / 108, t = b => b * beat + 0.5;
      [[0,72,0.9,0.82],[1,76,0.9,0.86],[2,79,0.9,0.9],[3,76,0.45,0.8],[3.5,74,0.45,0.78],[4,72,1.4,0.88],[5.5,69,0.45,0.76],[6,72,0.9,0.84],[7,74,0.9,0.85],[8,76,1.4,0.92],[9.5,79,0.45,0.85],[10,81,0.9,0.94],[11,79,0.9,0.86],[12,74,1.4,0.88],[13.5,76,0.45,0.82],[14,74,0.9,0.84],[15,71,0.9,0.78],[16,72,0.45,0.85],[16.5,76,0.45,0.88],[17,81,0.9,0.95],[18,84,0.9,0.98],[19,83,0.45,0.9],[19.5,81,0.45,0.86],[20,79,0.9,0.92],[21,77,0.9,0.86],[22,76,0.9,0.85],[23,72,0.9,0.82],[24,74,0.9,0.88],[25,77,0.9,0.9],[26,76,0.9,0.88],[27,74,0.9,0.84],[28,72,1.8,0.9],[30,76,0.9,0.84],[31,81,2.2,0.92]].forEach(([b,n,d,v]) => rh.addNote({midi:n,time:t(b),duration:d*beat,velocity:v}));
      [[0,[45,52,57,60,57,52,57,52]],[4,[41,48,53,57,53,48,53,48]],[8,[36,43,48,52,48,43,48,43]],[12,[43,50,55,59,55,50,55,50]],[16,[45,52,57,60,57,52,57,52]],[20,[41,48,53,57,53,48,53,48]],[24,[38,45,50,55,43,50,55,59]],[28,[45,52,57,60,57,52,45]]].forEach(([sb,pat]) => pat.forEach((n,i)=>lh.addNote({midi:n,time:t(sb+i*0.5),duration:(sb===28&&i===6?2.5:0.44)*beat,velocity:i===0?0.78:0.62})));
      return m;
    }

    function loadMidiObject(midiObj, label) {
      stopPlayback();
      const tracks = [];
      let maxEnd = 0;
      midiObj.tracks.forEach((tr, idx) => {
        if (!tr.notes.length) return;
        let minM = 127, maxM = 0;
        const notes = tr.notes.map(n => {
          if (n.midi < minM) minM = n.midi;
          if (n.midi > maxM) maxM = n.midi;
          const dur = Math.max(0.06, n.duration);
          if (n.time + dur > maxEnd) maxEnd = n.time + dur;
          return { midi: n.midi, time: n.time, duration: dur, velocity: n.velocity || 0.8 };
        }).sort((a,b) => a.time - b.time || a.midi - b.midi);
        tracks.push({ index: idx, name: tr.name || \`Track \${idx+1}\`, minM, maxM, notes });
      });
      const bpm = Math.round(midiObj.header.tempos?.[0]?.bpm || 120);
      const duration = Math.max(2, maxEnd);
      const beatTimes = [];
      const secPerBeat = 60 / bpm;
      for (let bt = 0; bt <= duration + 4; bt += secPerBeat) beatTimes.push(bt);
      song = { title: midiObj.name || label, duration, bpm, tracks, beatTimes };
      fileNameEl.textContent = 'Loaded: ' + label;
      revealInput.value = song.title;
      songMetaEl.textContent = \`\${song.title} · \${bpm} BPM\`;
      track1Select.innerHTML = ''; track2Select.innerHTML = '';
      tracks.forEach(tr => {
        track1Select.add(new Option(\`\${tr.name} (\${tr.noteCount})\`, String(tr.index)));
        track2Select.add(new Option(\`\${tr.name} (\${tr.noteCount})\`, String(tr.index)));
      });
      if (tracks.length >= 2) {
        track1Select.value = String(tracks[0].index);
        track2Select.value = String(tracks[1].index);
        autoSplitToggle.checked = false;
      } else {
        track1Select.value = String(tracks[0].index);
        track2Select.value = String(tracks[0].index);
        autoSplitToggle.checked = true;
      }
      rebuildScene();
    }

    function rebuildScene() {
      if (!song || !song.tracks.length) return;
      const tScale = Number(tempoScaleSlider.value);
      const idx1 = Number(track1Select.value), idx2 = Number(track2Select.value);
      const t1 = song.tracks.find(t => t.index === idx1) || song.tracks[0];
      const t2 = song.tracks.find(t => t.index === idx2) || song.tracks[1] || song.tracks[0];
      const split = autoSplitToggle.checked, splitM = Number(splitNoteSlider.value);
      const hasB2 = enableBall2Toggle.checked;

      const secPerBeat = 60 / song.bpm;
      let gridStep = 0;
      if (currentQuantize === '1/4') gridStep = secPerBeat;
      else if (currentQuantize === '1/8') gridStep = secPerBeat * 0.5;
      else if (currentQuantize === '1/16') gridStep = secPerBeat * 0.25;

      let h1 = [], h2 = [];
      const scaleN = n => {
        let t = n.time, d = n.duration;
        if (currentQuantize !== 'off' && gridStep > 0) {
          t = Math.max(0, Math.round(t / gridStep) * gridStep);
          d = Math.max(gridStep, Math.round(d / gridStep) * gridStep);
        }
        return { midi: n.midi, time: t / tScale, duration: d / tScale, velocity: n.velocity };
      };

      if (split && (!t2 || t1.index === t2.index)) {
        t1.notes.forEach(n => (n.midi >= splitM ? h1 : (hasB2 ? h2 : h1)).push(scaleN(n)));
        if (!hasB2) h1 = t1.notes.map(scaleN);
      } else {
        h1 = t1.notes.map(scaleN);
        if (hasB2) {
          if (t2 && t2.index !== t1.index) h2 = t2.notes.map(scaleN);
          else if (split) {
            h1 = [];
            t1.notes.forEach(n => (n.midi >= splitM ? h1 : h2).push(scaleN(n)));
          }
        }
      }

      let minM = 127, maxM = 0;
      [...h1, ...h2].forEach(n => { if (n.midi < minM) minM = n.midi; if (n.midi > maxM) maxM = n.midi; });
      if (minM > maxM) { minM = 48; maxM = 72; }
      if (maxM - minM < 14) { const p = Math.ceil((14-(maxM-minM))/2); minM=Math.max(0,minM-p); maxM=Math.min(127,maxM+p); }
      else { minM = Math.max(0, minM-1); maxM = Math.min(127, maxM+1); }

      const yTop = 280, yBot = H - 190, span = Math.max(1, maxM - minM);
      const barH = Math.round(Math.max(18, Math.min(34, ((yBot-yTop)/span)*0.78)));
      const midiToY = (m) => yBot - ((m - minM) / span) * (yBot - yTop);
      const allNotes = [
        ...h1.map(n => ({ ...n, hand: 1, pc: NOTE_NAMES[n.midi%12], col: PITCH_COLORS[n.midi%12] })),
        ...h2.map(n => ({ ...n, hand: 2, pc: NOTE_NAMES[n.midi%12], col: PITCH_COLORS[n.midi%12] }))
      ].sort((a,b) => a.time - b.time || a.midi - b.midi);

      const mkEvents = (arr, hi) => {
        if (!arr.length) return [];
        const s = [...arr].sort((a,b)=>a.time-b.time), evs = [];
        let grp = [s[0]];
        const pushGrp = () => {
          const best = grp.reduce((a,b) => hi ? (b.midi>a.midi?b:a) : (b.midi<a.midi?b:a));
          const yc = midiToY(best.midi);
          evs.push({ time: grp[0].time, barTopY: yc - barH/2 });
        };
        for (let i=1;i<s.length;i++) {
          if (s[i].time - grp[0].time <= 0.018) grp.push(s[i]);
          else { pushGrp(); grp = [s[i]]; }
        }
        pushGrp();
        return evs;
      };

      const effDur = song.duration / tScale;
      scene = { notes: allNotes, b1: mkEvents(h1, true), b2: hasB2 ? mkEvents(h2, false) : [], minM, maxM, barH, midiToY, beatTimes: song.beatTimes.map(bt => bt / tScale), effDur };
      timelineSlider.max = String(effDur);
      songMetaEl.textContent = \`\${song.title} · \${Math.round(song.bpm * tScale)} BPM · \${fmtTime(effDur)}\`;
      scheduleAudio();
      resetPhysics(Tone.Transport.seconds);
    }

    function scheduleAudio() {
      if (part) { part.dispose(); part = null; }
      Tone.Transport.cancel();
      if (!scene) return;
      const events = scene.notes.map(n => ({ time: n.time, note: Tone.Frequency(n.midi,'midi').toNote(), duration: n.duration, velocity: n.velocity }));
      part = new Tone.Part((time, val) => {
        const inst = samplerReady && !samplerFailed ? piano : fallbackSynth;
        inst?.triggerAttackRelease(val.note, val.duration, time, val.velocity);
      }, events).start(0);
    }

    function resetPhysics(t = 0) {
      trail1 = []; trail2 = []; ripples = []; lastIdx1 = -1; lastIdx2 = -1; lastRenderTime = t;
    }

    function ballPos(evs, t, bh, br, defY) {
      if (!evs.length) return { y: defY, idx: -1 };
      let idx = -1, lo = 0, hi = evs.length - 1;
      while (lo <= hi) { const m = (lo+hi)>>1; if (evs[m].time <= t) { idx = m; lo = m+1; } else hi = m-1; }
      if (idx === -1) {
        const first = evs[0], ty = first.barTopY - br, win = Math.min(0.85, Math.max(0.25, first.time)), rem = first.time - t;
        if (rem > win) return { y: Math.max(br+60, ty-170), idx: -1 };
        const u = 1 - rem/win, sy = Math.max(br+60, ty-170);
        return { y: sy + (ty-sy)*u*u, idx: -1 };
      }
      const prev = evs[idx], y1 = prev.barTopY - br;
      if (idx >= evs.length - 1) {
        const el = t - prev.time;
        if (el < 0.55) { const u = el/0.55; return { y: Math.max(br+50, y1 - 4*70*bh*u*(1-u)), idx }; }
        return { y: y1, idx };
      }
      const next = evs[idx+1], y2 = next.barTopY - br, gap = Math.max(0.02, next.time - prev.time);
      const u = Math.min(1, Math.max(0, (t - prev.time)/gap));
      const arc = Math.min(540*gap*gap*bh, Math.max(36, (y1+y2)*0.5-(br+64)), 440*bh);
      return { y: Math.max(br+40, Math.min(H-br-40, y1+(y2-y1)*u - 4*arc*u*(1-u))), idx };
    }

    function renderFrame(t) {
      if (!scene) return;
      const speed = Number(speedSlider.value), bh = Number(bounceSlider.value), br = Number(radiusSlider.value);
      const trailLen = Number(trailSlider.value), phRatio = Number(playheadSlider.value);
      const playheadX = Math.round(W * Math.max(0.2, Math.min(0.55, phRatio)));
      const themeId = bgThemeSelect.value, colorMode = colorModeSelect.value;
      const c1 = ball1ColorInput.value, c2 = ball2ColorInput.value;
      const dt = t - lastRenderTime;
      if (dt < -0.04 || Math.abs(dt) > 1.5) resetPhysics(t);
      lastRenderTime = t;

      ctx.drawImage(ensureBg(themeId), 0, 0);

      if (gridToggle.checked) {
        ctx.lineWidth = 1;
        for (let m=scene.minM; m<=scene.maxM; m++) {
          const y = scene.midiToY(m);
          ctx.strokeStyle = m%12===0 ? 'rgba(148,163,184,0.13)' : 'rgba(148,163,184,0.045)';
          ctx.beginPath(); ctx.moveTo(0,y); ctx.lineTo(W,y); ctx.stroke();
        }
        ctx.strokeStyle = 'rgba(148,163,184,0.075)'; ctx.lineWidth = 1.5;
        for (const bt of scene.beatTimes) {
          const bx = playheadX + (bt - t) * speed;
          if (bx < -10) continue; if (bx > W + 10) break;
          ctx.beginPath(); ctx.moveTo(bx,0); ctx.lineTo(bx,H); ctx.stroke();
        }
      }

      const barH = scene.barH, r = Math.min(10, barH*0.4);
      ctx.font = \`700 \${Math.max(12,Math.min(17,Math.round(barH*0.56)))}px "Plus Jakarta Sans",sans-serif\`;
      ctx.textBaseline = 'middle'; ctx.textAlign = 'left';

      for (const n of scene.notes) {
        const x = playheadX + (n.time - t) * speed, w = Math.max(22, n.duration * speed);
        if (x + w < -40) continue; if (x > W + 40) break;
        const cy = scene.midiToY(n.midi), ty = cy - barH/2;
        const active = t >= n.time && t <= n.time + n.duration;
        const flash = t >= n.time && t - n.time < 0.22 ? 1 - (t - n.time)/0.22 : 0;

        let fill = n.col.fill, txtCol = n.col.text;
        if (colorMode === 'ball') { fill = n.hand === 1 ? c1 : c2; txtCol = contrastText(fill); }
        else if (colorMode === 'ice') { fill = n.hand === 1 ? '#7DD3FC' : '#38BDF8'; txtCol = '#082F49'; }

        ctx.fillStyle = fill;
        ctx.globalAlpha = active || flash > 0 ? 1 : (x + w < playheadX ? 0.58 : 0.92);
        ctx.beginPath(); ctx.roundRect(x, ty, w, barH, r); ctx.fill();
        if (active || flash > 0) {
          ctx.fillStyle = \`rgba(255,255,255,\${0.22 + flash*0.5})\`;
          ctx.beginPath(); ctx.roundRect(x, ty, w, barH, r); ctx.fill();
        }
        ctx.globalAlpha = 1;
        if (labelsToggle.checked && w >= 26) {
          ctx.fillStyle = active ? '#090D16' : txtCol;
          ctx.fillText(n.pc, x + 8, cy + 0.5);
        }
      }

      const pg = ctx.createLinearGradient(playheadX-28,0,playheadX+28,0);
      pg.addColorStop(0,'rgba(255,255,255,0)'); pg.addColorStop(0.5,'rgba(224,242,254,0.28)'); pg.addColorStop(1,'rgba(255,255,255,0)');
      ctx.fillStyle = pg; ctx.fillRect(playheadX-28,0,56,H);
      ctx.strokeStyle = 'rgba(255,255,255,0.88)'; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.moveTo(playheadX,0); ctx.lineTo(playheadX,H); ctx.stroke();

      const p1 = ballPos(scene.b1, t, bh, br, H*0.36);
      const p2 = scene.b2.length ? ballPos(scene.b2, t, bh, br, H*0.66) : { y: H*0.66, idx: -1 };

      if (p1.idx > lastIdx1 && p1.idx >= 0) { if (ripplesToggle.checked && Math.abs(t-scene.b1[p1.idx].time)<0.14) ripples.push({x:playheadX,y:scene.b1[p1.idx].barTopY,c:c1,age:0}); lastIdx1=p1.idx; }
      if (scene.b2.length && p2.idx > lastIdx2 && p2.idx >= 0) { if (ripplesToggle.checked && Math.abs(t-scene.b2[p2.idx].time)<0.14) ripples.push({x:playheadX,y:scene.b2[p2.idx].barTopY,c:c2,age:0}); lastIdx2=p2.idx; }

      const adv = dt > 0 ? dt : 0;
      if (ripplesToggle.checked) {
        ripples = ripples.filter(rp => {
          rp.age += adv; if (rp.age >= 0.44) return false;
          const p = rp.age/0.44, e = 1 - Math.pow(1-p,3), {r,g,b} = hexRgb(rp.c);
          ctx.strokeStyle = \`rgba(\${r},\${g},\${b},\${(1-p)*0.85})\`; ctx.lineWidth = 3.5*(1-p*0.6);
          ctx.beginPath(); ctx.ellipse(playheadX, rp.y, 18+e*66, 4+e*14, 0, 0, Math.PI*2); ctx.stroke();
          return true;
        });
      } else { ripples = []; }

      const maxDist = Math.max(40, 480 * trailLen), maxPts = Math.max(2, Math.round(72 * trailLen));
      const drawTrail = (tr, by, col) => {
        if (trailLen <= 0.02) return [];
        const {r,g,b} = hexRgb(col);
        let next = dt > 0 ? tr.map(pt => ({x: pt.x - speed*dt, y: pt.y})).filter(pt => pt.x >= playheadX-maxDist) : tr;
        if (dt > 0 || !next.length) next.push({x: playheadX, y: by});
        if (next.length > maxPts) next = next.slice(-maxPts);
        ctx.lineCap = 'round';
        for (let i=1;i<next.length;i++) {
          const u = i/(next.length-1);
          ctx.strokeStyle = \`rgba(\${r},\${g},\${b},\${Math.pow(u,1.8)*0.72})\`;
          ctx.lineWidth = 2.5 + u * br * 1.32;
          ctx.beginPath(); ctx.moveTo(next[i-1].x,next[i-1].y); ctx.lineTo(next[i].x,next[i].y); ctx.stroke();
        }
        return next;
      };

      if (scene.b2.length) trail2 = drawTrail(trail2, p2.y, c2); else trail2 = [];
      if (scene.b1.length) trail1 = drawTrail(trail1, p1.y, c1); else trail1 = [];

      if (!sprite1 || sprite1.color !== c1 || sprite1.radius !== br) sprite1 = makeBallSprite(c1, br);
      if (!sprite2 || sprite2.color !== c2 || sprite2.radius !== br) sprite2 = makeBallSprite(c2, br);

      if (scene.b2.length) ctx.drawImage(sprite2.canvas, playheadX-sprite2.size/2, p2.y-sprite2.size/2);
      if (scene.b1.length) ctx.drawImage(sprite1.canvas, playheadX-sprite1.size/2, p1.y-sprite1.size/2);

      const hk = hookInput.value.trim();
      if (hk && t <= 4.0) {
        const a = t < 0.35 ? t/0.35 : (t > 3.1 ? (4.0-t)/0.9 : 1);
        ctx.save(); ctx.globalAlpha = Math.max(0,a); ctx.textAlign='center'; ctx.font='700 62px "Plus Jakarta Sans",sans-serif';
        ctx.lineWidth=8; ctx.strokeStyle='rgba(8,16,30,0.85)'; ctx.strokeText(hk, W/2, 185);
        ctx.fillStyle='#FFFFFF'; ctx.fillText(hk, W/2, 185); ctx.restore();
      }
      const rv = revealInput.value.trim(), rs = Math.max(4.5, scene.effDur - 4.2);
      if (rv && t >= rs) {
        const a = Math.min(1, (t-rs)/0.65);
        ctx.save(); ctx.globalAlpha = a; ctx.textAlign='center'; ctx.font='700 56px "Plus Jakarta Sans",sans-serif';
        ctx.lineWidth=8; ctx.strokeStyle='rgba(8,16,30,0.85)'; ctx.strokeText(rv, W/2, 185);
        ctx.fillStyle='#FDE047'; ctx.fillText(rv, W/2, 185); ctx.restore();
      }
      const wm = watermarkInput.value.trim();
      if (wm) {
        ctx.save(); ctx.font='600 26px "DM Sans",sans-serif'; ctx.textAlign='center'; ctx.textBaseline='middle';
        ctx.fillStyle='rgba(241,245,249,0.45)'; ctx.fillText(wm, W/2, H - 72); ctx.restore();
      }
    }

    function stopPlayback() {
      Tone.Transport.stop();
      Tone.Transport.seconds = 0;
      isPlaying = false;
      playBtn.textContent = 'Play';
      timelineSlider.value = '0';
      if (scene) timeLabel.textContent = \`00:00 / \${fmtTime(scene.effDur)}\`;
      resetPhysics(0);
    }

    async function togglePlay() {
      if (!song) return;
      await Tone.start();
      await initAudio();
      const transport = Tone.getTransport();
      if (isPlaying) {
        transport.pause();
        piano?.releaseAll?.(); fallbackSynth?.releaseAll?.();
        isPlaying = false; playBtn.textContent = 'Play';
      } else {
        if (transport.seconds >= scene.effDur) { transport.seconds = 0; resetPhysics(0); }
        transport.start();
        isPlaying = true; playBtn.textContent = 'Pause';
      }
    }

    async function startExport() {
      if (!song || isExporting) return;
      await Tone.start();
      await initAudio();
      stopPlayback();

      const rawCtx = Tone.getContext().rawContext;
      if (!mediaDest) {
        mediaDest = rawCtx.createMediaStreamDestination();
        Tone.getDestination().connect(mediaDest);
      }
      const stream = new MediaStream([
        ...canvas.captureStream(60).getVideoTracks(),
        ...mediaDest.stream.getAudioTracks()
      ]);

      const candidates = ['video/mp4;codecs=avc1,mp4a.40.2','video/mp4','video/webm;codecs=vp9,opus','video/webm'];
      const mimeType = candidates.find(m => MediaRecorder.isTypeSupported(m)) || 'video/webm';
      const ext = mimeType.includes('mp4') ? 'mp4' : 'webm';
      const chunks = [];

      mediaRecorder = new MediaRecorder(stream, { mimeType, videoBitsPerSecond: 12000000 });
      mediaRecorder.ondataavailable = (e) => { if (e.data.size > 0) chunks.push(e.data); };
      mediaRecorder.onstop = () => {
        const blob = new Blob(chunks, { type: mimeType });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url; a.download = \`reel-video.\${ext}\`; a.click();
        URL.revokeObjectURL(url);
        isExporting = false;
        exportBtn.disabled = false;
        exportProgressBox.style.display = 'none';
        stopPlayback();
      };

      isExporting = true;
      exportBtn.disabled = true;
      exportProgressBox.style.display = 'flex';
      Tone.Transport.seconds = 0;
      resetPhysics(0);
      mediaRecorder.start(250);
      Tone.Transport.start();
      isPlaying = true;
      playBtn.textContent = 'Pause';
    }

    function loop() {
      const t = Tone.Transport.seconds;
      if (scene) {
        const endOutro = scene.effDur + 1.5;
        if (!isExporting && isPlaying && t >= endOutro) {
          stopPlayback();
        } else if (isExporting) {
          const pct = Math.min(100, Math.round((t / endOutro) * 100));
          exportPct.textContent = pct + '%';
          exportFill.style.width = pct + '%';
          exportStatusText.textContent = \`Recording Reel (\${fmtTime(t)} / \${fmtTime(endOutro)})\`;
          if (t >= endOutro && mediaRecorder && mediaRecorder.state === 'recording') {
            Tone.Transport.stop();
            isPlaying = false;
            mediaRecorder.stop();
          }
        }
        if (isPlaying) {
          timelineSlider.value = String(Math.min(scene.effDur, t));
          timeLabel.textContent = \`\${fmtTime(Math.min(scene.effDur, t))} / \${fmtTime(scene.effDur)}\`;
        }
      }
      renderFrame(t);
      requestAnimationFrame(loop);
    }

    dropZone.addEventListener('click', () => fileInput.click());
    dropZone.addEventListener('dragover', (e) => { e.preventDefault(); dropZone.classList.add('drag'); });
    dropZone.addEventListener('dragleave', () => dropZone.classList.remove('drag'));
    dropZone.addEventListener('drop', async (e) => {
      e.preventDefault(); dropZone.classList.remove('drag');
      const f = e.dataTransfer?.files?.[0];
      if (f) { const m = new Midi(await f.arrayBuffer()); loadMidiObject(m, f.name); }
    });
    fileInput.addEventListener('change', async (e) => {
      const f = e.target.files?.[0];
      if (f) { const m = new Midi(await f.arrayBuffer()); loadMidiObject(m, f.name); }
    });

    demo1Btn.addEventListener('click', () => { loadMidiObject(createDemoMidi('midnight-rain'), 'Midnight Rain Etude'); });
    demo2Btn.addEventListener('click', () => { loadMidiObject(createDemoMidi('neon-arpeggio'), 'Neon Pulse Arpeggio'); });
    demo3Btn.addEventListener('click', () => { loadMidiObject(createDemoMidi('golden-waltz'), 'Golden Hour Waltz'); });

    track1Select.addEventListener('change', rebuildScene);
    track2Select.addEventListener('change', rebuildScene);
    enableBall2Toggle.addEventListener('change', (e) => { track2Select.disabled = !e.target.checked; rebuildScene(); });
    autoSplitToggle.addEventListener('change', (e) => {
      splitNoteBox.style.display = e.target.checked ? 'flex' : 'none';
      rebuildScene();
    });
    splitNoteSlider.addEventListener('input', () => {
      const m = Number(splitNoteSlider.value);
      splitNoteVal.textContent = \`\${midiToName(m)} (\${m})\`;
      rebuildScene();
    });
    tempoScaleSlider.addEventListener('input', () => {
      tempoScaleVal.textContent = Number(tempoScaleSlider.value).toFixed(2) + '×';
      rebuildScene();
    });
    volSlider.addEventListener('input', () => {
      const v = Number(volSlider.value);
      volVal.textContent = v + '%';
      try { Tone.getDestination().volume.value = v <= 0 ? -Infinity : Tone.gainToDb(v / 100); } catch {}
    });
    reverbSlider.addEventListener('input', () => {
      const r = Number(reverbSlider.value);
      reverbVal.textContent = r + '%';
      if (reverbNode) reverbNode.wet.value = r / 100;
    });

    speedSlider.addEventListener('input', () => { speedVal.textContent = speedSlider.value + ' px/s'; });
    bounceSlider.addEventListener('input', () => { bounceVal.textContent = Number(bounceSlider.value).toFixed(2) + 'x'; });
    radiusSlider.addEventListener('input', () => { radiusVal.textContent = radiusSlider.value + ' px'; });
    trailSlider.addEventListener('input', () => { trailVal.textContent = Math.round(trailSlider.value * 100) + '%'; });
    playheadSlider.addEventListener('input', () => { playheadVal.textContent = Math.round(playheadSlider.value * 100) + '%'; });

    resetPhysicsBtn.addEventListener('click', () => {
      speedSlider.value = '380'; speedVal.textContent = '380 px/s';
      bounceSlider.value = '1.0'; bounceVal.textContent = '1.00x';
      radiusSlider.value = '17'; radiusVal.textContent = '17 px';
      trailSlider.value = '0.75'; trailVal.textContent = '75%';
      playheadSlider.value = '0.34'; playheadVal.textContent = '34%';
    });

    timelineSlider.addEventListener('input', () => {
      const v = Number(timelineSlider.value);
      Tone.Transport.seconds = v;
      resetPhysics(v);
      if (scene) timeLabel.textContent = \`\${fmtTime(v)} / \${fmtTime(scene.effDur)}\`;
    });

    playBtn.addEventListener('click', togglePlay);
    stopBtn.addEventListener('click', stopPlayback);
    exportBtn.addEventListener('click', startExport);

    window.addEventListener('keydown', (e) => {
      const tag = e.target?.tagName?.toLowerCase();
      if (tag === 'input' || tag === 'textarea' || tag === 'select') return;
      if (e.code === 'Space') { e.preventDefault(); togglePlay(); }
      else if (e.key === 'r' || e.key === 'R') { if (!isExporting) { e.preventDefault(); stopPlayback(); } }
    });

    loadMidiObject(createDemoMidi('midnight-rain'), 'Midnight Rain Etude (Demo)');
    requestAnimationFrame(loop);
  </script>
</body>
</html>`;
}
