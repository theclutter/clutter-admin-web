"use client";

import { useState } from "react";
import { useSearchParams } from "next/navigation";
import { LogIn } from "lucide-react";
import { errorMessage, sessionRequest } from "@/lib/api/client";
import { Button, Field, Input } from "@/components/ui";

const REASONS: Record<string, string> = {
  expired: "Your session ended. Please sign in again.",
  forbidden: "That account can't use the admin console.",
};

export function LoginForm() {
  const params = useSearchParams();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(REASONS[params.get("reason") ?? ""] ?? null);
  const [busy, setBusy] = useState(false);

  async function submit(event: React.FormEvent) {
    event.preventDefault();
    setBusy(true);
    setError(null);
    try {
      await sessionRequest("/api/session/login", { email, password });
      const next = params.get("next");
      window.location.assign(next && next.startsWith("/") && !next.startsWith("//") ? next : "/");
    } catch (loginError) {
      setError(errorMessage(loginError));
      setBusy(false);
    }
  }

  return (
    <form onSubmit={submit} className="flex flex-col gap-4">
      {error ? <p className="rounded-md bg-danger-soft px-3 py-2 text-sm text-danger">{error}</p> : null}
      <Field label="Email" htmlFor="email">
        <Input id="email" type="email" autoComplete="username" value={email} onChange={(event) => setEmail(event.target.value)} required autoFocus />
      </Field>
      <Field label="Password" htmlFor="password">
        <Input id="password" type="password" autoComplete="current-password" value={password} onChange={(event) => setPassword(event.target.value)} required />
      </Field>
      <Button type="submit" size="lg" loading={busy} icon={LogIn} className="mt-2">
        Sign in
      </Button>
    </form>
  );
}
