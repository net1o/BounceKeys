# BounceKeys Studio 🎹✨

[![Next.js](https://img.shields.io/badge/Next.js-15-black?style=flat-square&logo=next.js)](https://nextjs.org/)
[![Tone.js](https://img.shields.io/badge/Tone.js-Polyphonic%20Audio-blue?style=flat-square)](https://tonejs.github.io/)
[![TypeScript](https://img.shields.io/badge/TypeScript-5.9-blue?style=flat-square&logo=typescript)](https://www.typescriptlang.org/)
[![Tailwind CSS](https://img.shields.io/badge/Tailwind-v4-38bdf8?style=flat-square&logo=tailwindcss)](https://tailwindcss.com/)
[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg?style=flat-square)](https://opensource.org/licenses/MIT)

**BounceKeys Studio** is a professional, 100% client-side **MIDI-to-Reel Bouncing Ball Piano Visualizer Studio** built with Next.js 15, Tone.js, `@tonejs/midi`, and HTML5 Canvas. It automatically handles all math, pitch scaling, track routing, and parabolic physics to render stunning 9:16 vertical video reels suitable for TikTok, Instagram Reels, and YouTube Shorts.

---

## ✨ Key Features

1. **Flexible MIDI Input, MP3→MIDI Converter & Built-in Demo Melodies**
   - Drag and drop any `.mid` or `.midi` file.
   - **Built-in MP3 / Audio to MIDI Converter (`MP3→MID`)**: Upload `.mp3`, `.wav`, `.m4a`, `.ogg`, or `.flac` audio, detect polyphonic chords or solo melodies directly in the browser, save the `.mid` file, and link it straight into BounceKeys.
   - Instantly switch between 3 built-in demo melodies (*Midnight Rain Etude*, *Neon Pulse Arpeggio*, and *Golden Hour Waltz*).
2. **Advanced Track & Hand Routing + Quantization**
   - Automatically detects all MIDI tracks and note ranges, with optional `1/4`, `1/8`, or `1/16` MIDI quantization.
   - Dual-hand mode (Ball 1 for Melody / Ball 2 for Bass) plus an **Auto-Split at Middle C** toggle with adjustable pitch threshold (`C3`–`C5`).
3. **Professional Web Audio Engine**
   - Powered by **Tone.js** using free Salamander Grand Piano multi-samples with an automatic `Tone.PolySynth` fallback.
   - Adjustable **Playback Tempo (`0.50×`–`1.50×`)**, **Master Volume (`0%`–`100%`)**, and **Concert Hall Reverb (`0%`–`85%`)**.
4. **60 FPS HTML5 Canvas Physics Engine & Visual Themes**
   - **Auto-Fit Pitch Range**, **Parabolic Jump Arcs**, **Comet Trails**, **Impact Ripples**, **Impact Particle Bursts**, and **Bloom Intensity** slider.
   - **4 Studio Visual Themes**: *Midnight Neon*, *Cyber Sunset*, *Monochrome Studio*, and *Emerald Aurora*.
5. **Social Media Export Profiles (`MediaRecorder`)**
   - Export ready-to-upload `.mp4` or `.webm` videos with synced audio across 5 profiles: **TikTok / Reels / Shorts (`9:16`, 1080×1920)**, **Instagram Feed Portrait (`4:5`, 1080×1350)**, **Square Post (`1:1`, 1080×1080)**, **YouTube HD Landscape (`16:9`, 1920×1080)**, and **X / Fast Web (`16:9`, 1280×720)**.
6. **Standalone Single-File Export & Minimalist Mode**
   - Toggle **Minimalist UI** to hide non-essential controls until hovered, or export a self-contained `index.html`.

---

## 🛠️ Tech Stack

- **Framework**: Next.js 15 (App Router)
- **Audio & MIDI**: `Tone.js`, `@tonejs/midi`, Web Audio FFT Audio-to-MIDI DSP
- **Graphics**: HTML5 Canvas (multi-aspect social resolution scaled via CSS)
- **Styling**: Tailwind CSS v4, Lucide React icons
- **Language**: TypeScript 5.9

---

## 🚀 Getting Started Locally

### Prerequisites
- Node.js 18+ and npm installed.

### Installation & Development

1. **Clone the repository**:
   ```bash
   git clone https://github.com/your-username/bouncekeys-studio.git
   cd bouncekeys-studio
   ```

2. **Install dependencies**:
   ```bash
   npm install
   ```

3. **Run the development server**:
   ```bash
   npm run dev
   ```

4. Open [http://localhost:3000](http://localhost:3000) in your browser.

### Production Build

```bash
npm run build
npm start
```

---

## ▲ Deploying on Vercel

This project is 100% client-side with zero required environment variables and includes `vercel.json` for zero-config Vercel deployments:

1. Push your repository to GitHub, GitLab, or Bitbucket.
2. Import the repository in [Vercel](https://vercel.com/new) (Framework Preset: **Next.js**).
3. Click **Deploy** — no environment variables or backend databases are required.

Or deploy directly via the Vercel CLI:
```bash
npx vercel --prod
```

---

## 📄 License

Distributed under the MIT License. See `LICENSE` for more information.
