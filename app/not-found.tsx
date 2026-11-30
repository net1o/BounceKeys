import Link from 'next/link';

export default function NotFound() {
  return (
    <div className="min-h-screen bg-[#0B0F17] text-slate-100 flex flex-col items-center justify-center p-6 text-center">
      <h1 className="text-2xl font-bold mb-2">Page Not Found</h1>
      <p className="text-sm text-slate-400 mb-6">The requested page does not exist.</p>
      <Link
        href="/"
        className="px-4 py-2 rounded-lg text-xs font-medium text-white bg-rose-600 hover:bg-rose-500 transition-colors"
      >
        Return to Studio
      </Link>
    </div>
  );
}
