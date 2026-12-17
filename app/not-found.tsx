import Link from "next/link";

export default function NotFound() {
  return (
    <div className="grid min-h-dvh place-items-center px-6 text-center">
      <div>
        <p className="font-display text-5xl text-forest">404</p>
        <p className="mt-2 text-ink-muted">This page doesn&apos;t exist.</p>
        <Link href="/" className="mt-6 inline-block rounded-md bg-green px-4 py-2 text-sm font-semibold text-white">
          Back to dashboard
        </Link>
      </div>
    </div>
  );
}
