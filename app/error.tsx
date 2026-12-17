"use client";

export default function Error({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return (
    <div className="grid min-h-[60vh] place-items-center px-6 text-center">
      <div>
        <p className="font-display text-2xl text-forest">Something went wrong</p>
        <p className="mt-2 text-sm text-ink-muted">{error.digest ? `Reference: ${error.digest}` : "Please try again."}</p>
        <button onClick={reset} className="mt-6 cursor-pointer rounded-md bg-green px-4 py-2 text-sm font-semibold text-white">
          Try again
        </button>
      </div>
    </div>
  );
}
