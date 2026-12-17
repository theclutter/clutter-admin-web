"use client";

import { useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Activity, Flag, FolderTree, LayoutDashboard, LogOut, Megaphone, Menu, Package, ScrollText, Server, Users, X, type LucideIcon } from "lucide-react";
import { useQueryClient } from "@tanstack/react-query";
import { sessionRequest } from "@/lib/api/client";
import { useMe, useReportSummary, useSystem } from "@/lib/api/queries";
import { Avatar } from "@/components/ui";
import { cn } from "@/lib/utils";

type NavItem = { href: string; label: string; icon: LucideIcon; badge?: "reports" | "system" };
const NAV: { section: string; items: NavItem[] }[] = [
  { section: "Monitor", items: [{ href: "/", label: "Dashboard", icon: LayoutDashboard }, { href: "/activity", label: "Live activity", icon: Activity }] },
  {
    section: "Marketplace",
    items: [
      { href: "/listings", label: "Listings", icon: Package },
      { href: "/users", label: "Users", icon: Users },
      { href: "/reports", label: "Reports", icon: Flag, badge: "reports" },
    ],
  },
  {
    section: "Manage",
    items: [
      { href: "/catalog", label: "Categories & areas", icon: FolderTree },
      { href: "/broadcast", label: "Announcements", icon: Megaphone },
      { href: "/audit", label: "Audit log", icon: ScrollText },
      { href: "/system", label: "System health", icon: Server, badge: "system" },
    ],
  },
];

export function Shell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const me = useMe();
  const reports = useReportSummary();
  const system = useSystem();
  const client = useQueryClient();
  const [signingOut, setSigningOut] = useState(false);

  const systemIssues = system.data ? system.data.jobs.filter((job) => job.lastRun?.ok === false).length + (system.data.database.connected ? 0 : 1) : 0;
  const badges = { reports: reports.data?.open ?? 0, system: systemIssues };

  async function signOut() {
    setSigningOut(true);
    await sessionRequest("/api/session/logout").catch(() => undefined);
    client.clear();
    // A full reload, so no cached admin data survives signing out.
    // eslint-disable-next-line @next/next/no-location-assign-relative-destination
    window.location.assign("/login");
  }

  const nav = (
    <nav className="flex flex-1 flex-col gap-6 overflow-y-auto px-3 py-4">
      {NAV.map((group) => (
        <div key={group.section} className="flex flex-col gap-0.5">
          <p className="px-3 pb-1 text-[10px] font-bold tracking-widest text-mint/50 uppercase">{group.section}</p>
          {group.items.map((item) => {
            const active = item.href === "/" ? pathname === "/" : pathname.startsWith(item.href);
            const count = item.badge ? badges[item.badge] : 0;
            return (
              <Link
                key={item.href}
                href={item.href}
                onClick={() => setOpen(false)}
                className={cn(
                  "flex items-center gap-3 rounded-md px-3 py-2 text-sm font-medium transition-colors",
                  active ? "bg-lime text-forest" : "text-mint/80 hover:bg-white/5 hover:text-white",
                )}
              >
                <item.icon className="size-4" />
                <span className="flex-1">{item.label}</span>
                {count ? <span className={cn("rounded-full px-1.5 text-[11px] font-bold tabular", active ? "bg-forest text-lime" : "bg-danger text-white")}>{count}</span> : null}
              </Link>
            );
          })}
        </div>
      ))}
    </nav>
  );

  const account = (
    <div className="flex items-center gap-3 border-t border-white/10 px-4 py-4">
      <Avatar name={me.data?.name ?? "Admin"} src={me.data?.avatarUrl} size={34} />
      <div className="min-w-0 flex-1">
        <p className="truncate text-sm font-semibold text-white">{me.data?.name ?? "…"}</p>
        <p className="truncate text-xs text-mint/60">{me.data?.email ?? ""}</p>
      </div>
      <button onClick={() => void signOut()} disabled={signingOut} className="cursor-pointer rounded-md p-2 text-mint/70 hover:bg-white/10 hover:text-white" aria-label="Sign out" title="Sign out">
        <LogOut className="size-4" />
      </button>
    </div>
  );

  const brand = (
    <Link href="/" className="flex items-center gap-2 px-5 py-5">
      <Image src="/brand/wordmark-on-dark.png" alt="theclutter" width={130} height={27} priority />
      <span className="rounded bg-lime/15 px-1.5 py-0.5 text-[10px] font-bold tracking-wider text-lime uppercase">Admin</span>
    </Link>
  );

  return (
    <div className="flex min-h-dvh">
      <aside className="sticky top-0 hidden h-dvh w-64 shrink-0 flex-col bg-forest lg:flex">
        {brand}
        {nav}
        {account}
      </aside>

      {open ? (
        <div className="fixed inset-0 z-40 lg:hidden">
          <button className="absolute inset-0 bg-forest/60" aria-label="Close menu" onClick={() => setOpen(false)} />
          <aside className="relative flex h-full w-72 flex-col bg-forest">
            <div className="flex items-center justify-between pr-3">
              {brand}
              <button onClick={() => setOpen(false)} className="rounded-md p-2 text-mint" aria-label="Close menu">
                <X className="size-5" />
              </button>
            </div>
            {nav}
            {account}
          </aside>
        </div>
      ) : null}

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-30 flex items-center gap-3 border-b border-border bg-surface/90 px-4 py-3 backdrop-blur lg:hidden">
          <button onClick={() => setOpen(true)} className="rounded-md p-2 text-ink hover:bg-muted" aria-label="Open menu">
            <Menu className="size-5" />
          </button>
          <Image src="/brand/wordmark-on-light.png" alt="theclutter" width={110} height={23} />
        </header>
        <main className="mx-auto w-full max-w-[1400px] flex-1 px-4 py-6 sm:px-6 lg:px-8 lg:py-8">{children}</main>
      </div>
    </div>
  );
}

export function PageHeader({ title, description, actions }: { title: string; description?: string; actions?: React.ReactNode }) {
  return (
    <div className="mb-6 flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
      <div>
        <h1 className="font-display text-2xl text-ink">{title}</h1>
        {description ? <p className="mt-1 text-sm text-ink-muted">{description}</p> : null}
      </div>
      {actions ? <div className="flex flex-wrap gap-2">{actions}</div> : null}
    </div>
  );
}
