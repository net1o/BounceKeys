'use client';

export default function GlobalError({
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <html lang="en" className="dark">
      <body className="min-h-screen bg-[#0c0c0e] text-[#eeeee2] flex flex-col items-center justify-center p-6 text-center">
        <h1 className="text-2xl font-extrabold uppercase tracking-tight mb-2">
          Studio Error
        </h1>
        <p className="text-xs font-mono uppercase tracking-wider text-[#eeeee2]/60 mb-6">
          An unexpected rendering error occurred.
        </p>
        <button
          type="button"
          onClick={() => reset()}
          className="px-4 py-2.5 text-xs font-extrabold uppercase tracking-wider text-black bg-[#00ff66] hover:bg-[#3bff88] transition-colors"
        >
          Reload Studio
        </button>
      </body>
    </html>
  );
}
