import type { Metadata } from "next";
import Image from "next/image";
import { Suspense } from "react";
import { LoginForm } from "./login-form";

export const metadata: Metadata = { title: "Sign in" };

export default function LoginPage() {
  return (
    <div className="grid min-h-dvh lg:grid-cols-2">
      <section className="relative hidden flex-col justify-between overflow-hidden bg-forest p-12 lg:flex">
        <Image src="/brand/wordmark-on-dark.png" alt="theclutter" width={170} height={35} priority />
        <div className="relative z-10 max-w-md">
          <p className="font-display text-4xl leading-tight text-white">
            Every listing is <span className="text-lime">recently verified.</span>
          </p>
          <p className="mt-4 text-mint/80">Monitor freshness, handle reports and keep the Abakaliki marketplace trustworthy.</p>
        </div>
        <p className="text-xs text-mint/50">Staff only · all actions are recorded in the audit log</p>
        <Image src="/brand/logo-mark-lime-512.png" alt="" width={420} height={420} className="pointer-events-none absolute -right-24 -bottom-24 opacity-10" />
      </section>
      <section className="flex items-center justify-center px-6 py-12">
        <div className="w-full max-w-sm">
          <Image src="/brand/wordmark-on-light.png" alt="theclutter" width={150} height={31} className="mb-10 lg:hidden" />
          <h1 className="font-display text-2xl text-ink">Admin sign in</h1>
          <p className="mt-1 mb-8 text-sm text-ink-muted">Use your theclutter admin account.</p>
          <Suspense>
            <LoginForm />
          </Suspense>
        </div>
      </section>
    </div>
  );
}
