import type { Metadata } from 'next';
import './globals.css';

export const metadata: Metadata = {
  title: 'BounceKeys — MIDI-to-Reel Piano Visualizer Studio',
  description:
    '100% client-side MIDI-to-Reel bouncing ball piano visualizer studio with Web Audio grand piano playback, automatic pitch fitting, parabolic physics, and 60fps MP4/WebM export.',
  openGraph: {
    title: 'BounceKeys — MIDI-to-Reel Piano Visualizer Studio',
    description:
      '100% client-side MIDI-to-Reel bouncing ball piano visualizer studio with Web Audio grand piano playback, automatic pitch fitting, parabolic physics, and 60fps MP4/WebM export.',
    type: 'website',
  },
  twitter: {
    card: 'summary_large_image',
    title: 'BounceKeys — MIDI-to-Reel Piano Visualizer Studio',
    description:
      '100% client-side MIDI-to-Reel bouncing ball piano visualizer studio with Web Audio grand piano playback, automatic pitch fitting, parabolic physics, and 60fps MP4/WebM export.',
  },
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en" className="dark">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link
          href="https://fonts.googleapis.com/css2?family=DM+Sans:wght@400;500;600&family=JetBrains+Mono:wght@400;500;600&family=Plus+Jakarta+Sans:wght@500;600;700&display=swap"
          rel="stylesheet"
        />
      </head>
      <body
        className="bg-[#0B0F17] text-slate-100 antialiased selection:bg-rose-500/30 selection:text-rose-100"
        style={
          {
            '--font-display': '"Plus Jakarta Sans", system-ui, sans-serif',
            '--font-sans': '"DM Sans", system-ui, sans-serif',
            '--font-mono': '"JetBrains Mono", ui-monospace, monospace',
            fontFamily: 'var(--font-sans)',
          } as React.CSSProperties
        }
        suppressHydrationWarning
      >
        {children}
      </body>
    </html>
  );
}
