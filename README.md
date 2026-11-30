# BounceKeys Studio 🎹✨

[![Next.js](https://img.shields.io/badge/Next.js-15-black?style=flat-square&logo=next.js)](https://nextjs.org/)
[![Tone.js](https://img.shields.io/badge/Tone.js-Polyphonic%20Audio-blue?style=flat-square)](https://tonejs.github.io/)
[![TypeScript](https://img.shields.io/badge/TypeScript-5.9-blue?style=flat-square&logo=typescript)](https://www.typescriptlang.org/)
[![Tailwind CSS](https://img.shields.io/badge/Tailwind-v4-38bdf8?style=flat-square&logo=tailwindcss)](https://tailwindcss.com/)
[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg?style=flat-square)](https://opensource.org/licenses/MIT)

**BounceKeys Studio** is a professional, 100% client-side **MIDI-to-Reel Bouncing Ball Piano Visualizer Studio** built with Next.js 15, Tone.js, `@tonejs/midi`, and HTML5 Canvas. It automatically handles all math, pitch scaling, track routing, and parabolic physics to render stunning 9:16 vertical video reels suitable for TikTok, Instagram Reels, and YouTube Shorts.

---

## ✨ Key Features

1. **Flexible MIDI Input & Built-in Demo Melodies**
   - Drag and drop any `.mid` or `.midi` file.
   - Instantly switch between 3 built-in demo melodies (*Midnight Rain Etude*, *Neon Pulse Arpeggio*, and *Golden Hour Waltz*) so the studio works immediately with zero setup.
2. **Advanced Track & Hand Routing**
   - Automatically detects all MIDI tracks and note ranges.
   - Dual-hand mode (Ball 1 for Melody / Ball 2 for Bass) plus an **Auto-Split at Middle C** toggle with adjustable pitch threshold (`C3`–`C5`).
3. **Professional Web Audio Engine**
   - Powered by **Tone.js** using free Salamander Grand Piano multi-samples with an automatic `Tone.PolySynth` fallback.
   - Adjustable **Playback Tempo (`0.50×`–`1.50×`)**, **Master Volume (`0%`–`100%`)**, and **Concert Hall Reverb (`0%`–`85%`)**.
4. **60 FPS HTML5 Canvas Physics Engine**
   - **Auto-Fit Pitch Range**: Automatically scans lowest and highest notes and maps them smoothly across the vertical height.
   - **Parabolic Jump Arcs**: Computes natural gravitational arc height scaled with note time gaps.
   - **World-Anchored Comet Trails & Impact Ripples**: Smooth glowing trails and expanding ripple rings on every note landing.
   - **4 Background Themes**: *Midnight Navy*, *Obsidian Gold*, *Emerald Velvet*, and *Royal Crimson*.
   - **Note Bar Color Modes**: *Pitch Class* (rainbow), *Match Balls*, or *Arctic Ice*.
5. **Viral Hooks & Creator Watermarks**
   - Configurable **Hook Text** (shown for the first 4 seconds with fade-in/out) and **Song Title Reveal** near the end.
   - Optional custom `@yourhandle` watermark and note name labels (`C`, `D`, `F#`, etc.).
6. **Video + Audio Reel Export (`MediaRecorder`)**
   - Captures the 1080×1920 canvas stream and Tone.js audio destination into a single high-quality `.mp4` or `.webm` video file ready for download.
7. **Standalone Single-File Export**
   - Export a complete self-contained `index.html` file containing all CSS, JS, and CDN dependencies for offline use anywhere.

---

## 🛠️ Tech Stack

- **Framework**: Next.js 15 (App Router, Client-Side Rendering with dynamic hydration protection)
- **Audio & MIDI**: `Tone.js`, `@tonejs/midi`
- **Graphics**: HTML5 Canvas (`1080×1920` internal resolution scaled via CSS)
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

To build the application for production:
```bash
npm run build
npm start
```

---

## 📄 License

Distributed under the MIT License. See `LICENSE` for more information.
