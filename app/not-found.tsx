import Link from 'next/link';

export default function NotFound() {
  return (
    <div className="min-h-screen bg-[#0c0c0e] text-[#eeeee2] flex flex-col items-center justify-center p-6 text-center">
      <h1
        className="text-2xl font-extrabold uppercase tracking-tight mb-2"
        style={{ fontFamily: 'var(--font-display), sans-serif' }}
      >
        Page Not Found
      </h1>
      <p className="text-xs font-mono uppercase tracking-wider text-[#eeeee2]/60 mb-6">
        The requested route does not exist.
      </p>
      <Link
        href="/"
        className="px-4 py-2.5 text-xs font-extrabold uppercase tracking-wider text-black bg-[#00ff66] hover:bg-[#3bff88] transition-colors"
      >
        Return to Studio
      </Link>
    </div>
  );
}
