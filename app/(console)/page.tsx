"use client";

import { useState } from "react";
import Link from "next/link";
import { AlertTriangle, ArrowRight, CheckCircle2, Flag, Hourglass, MessageCircle, Package, ShieldCheck, Target, TrendingUp, UserPlus, Users, type LucideIcon } from "lucide-react";
import { errorMessage } from "@/lib/api/client";
import { useDashboard } from "@/lib/api/queries";
import { number, percent } from "@/lib/format";
import { PageHeader } from "@/components/layout/shell";
import { RankedBars, SERIES, StackedBars, TrendChart } from "@/components/charts";
import { ActivityFeed } from "@/components/activity-feed";
import { Card, CardHeader, ErrorBox, Skeleton, Tabs } from "@/components/ui";
import { cn } from "@/lib/utils";
import type { Dashboard } from "@/lib/types";

const PERIODS = [
  { value: "7", label: "7 days" },
  { value: "30", label: "30 days" },
  { value: "90", label: "90 days" },
];

export default function DashboardPage() {
  const [days, setDays] = useState("30");
  const dashboard = useDashboard(Number(days));
  const data = dashboard.data;

  return (
    <>
      <PageHeader title="Dashboard" description="How the Abakaliki pilot is doing, updated every minute." actions={<Tabs items={PERIODS} value={days} onChange={setDays} />} />
      {dashboard.isError ? <ErrorBox message={errorMessage(dashboard.error)} onRetry={() => dashboard.refetch()} /> : null}
      {!data ? (
        <DashboardSkeleton />
      ) : (
        <div className={cn("flex flex-col gap-6 transition-opacity", dashboard.isPlaceholderData && "opacity-60")}>
          <Attention data={data} />
          <div className="grid grid-cols-2 gap-4 xl:grid-cols-4">
            <Kpi icon={ShieldCheck} label="Live listings" value={number(data.listings.live)} sub={`${number(data.listings.publishedInPeriod)} published in ${days} days`} />
            <Kpi icon={Users} label="Registered users" value={number(data.users.total)} sub={`+${number(data.users.new)} new · ${number(data.users.active)} active`} />
            <Kpi icon={MessageCircle} label="Buyer contacts" value={number(data.engagement.contacts)} sub={`${number(data.engagement.contactsByChannel.whatsapp ?? 0)} WhatsApp · ${number(data.engagement.contactsByChannel.call ?? 0)} calls · ${number(data.engagement.contactsByChannel.in_app ?? 0)} in-app`} />
            <Kpi icon={CheckCircle2} label="Sold" value={number(data.listings.soldInPeriod)} sub={`${number(data.listings.sold)} sold all time`} />
          </div>

          <PilotTargets data={data} />

          <div className="grid gap-6 xl:grid-cols-3">
            <Card className="xl:col-span-2">
              <CardHeader icon={TrendingUp} title="Marketplace activity" description="Per day, Lagos time" />
              <div className="p-4">
                <TrendChart
                  data={data.series}
                  series={[
                    { key: "published", name: "Listings published", color: SERIES.green },
                    { key: "contacts", name: "Buyer contacts", color: SERIES.blue },
                    { key: "signups", name: "Sign-ups", color: SERIES.orange },
                  ]}
                />
              </div>
            </Card>
            <Card className="flex flex-col">
              <CardHeader icon={Hourglass} title="Freshness engine" description="Listings reaching the end of their 7-day window" />
              <div className="grid grid-cols-2 gap-px bg-border">
                <MiniStat label="Freshness rate" value={percent(data.freshness.rate)} good={(data.freshness.rate ?? 0) >= data.targets.freshnessRate} />
                <MiniStat label="Expiring in 48h" value={number(data.listings.expiringSoon)} />
                <MiniStat label="Confirmed in time" value={number(data.freshness.confirmedInTime)} />
                <MiniStat label="Expired" value={number(data.freshness.expired)} />
                <MiniStat label="Renewed after expiry" value={number(data.freshness.renewed)} />
                <MiniStat label="Reminders sent" value={number(data.freshness.remindersSent)} />
              </div>
            </Card>
          </div>

          <Card>
            <CardHeader icon={ShieldCheck} title="Confirmed vs expired" description="Every day each listing is either confirmed by its seller or expires automatically" />
            <div className="p-4">
              <StackedBars
                data={data.series}
                series={[
                  { key: "confirmed", name: "Confirmed", color: SERIES.green },
                  { key: "expired", name: "Expired", color: SERIES.orange },
                ]}
              />
            </div>
          </Card>

          <div className="grid gap-6 xl:grid-cols-3">
            <Card>
              <CardHeader icon={Package} title="Live listings by category" />
              <div className="p-4">{data.byCategory.length ? <RankedBars data={data.byCategory} name="Live listings" /> : <p className="py-8 text-center text-sm text-ink-muted">No live listings yet.</p>}</div>
            </Card>
            <Card>
              <CardHeader icon={Target} title="Live listings by area" />
              <div className="p-4">{data.byArea.length ? <RankedBars data={data.byArea} name="Live listings" color={SERIES.blue} /> : <p className="py-8 text-center text-sm text-ink-muted">No live listings yet.</p>}</div>
            </Card>
            <Card className="flex flex-col">
              <CardHeader
                icon={UserPlus}
                title="Live activity"
                action={
                  <Link href="/activity" className="text-xs font-semibold text-green hover:underline">
                    See all
                  </Link>
                }
              />
              <ActivityFeed limit={10} compact />
            </Card>
          </div>
        </div>
      )}
    </>
  );
}

function Attention({ data }: { data: Dashboard }) {
  const items = [
    data.moderation.openReports ? { href: "/reports", icon: Flag, text: `${data.moderation.openReports} open ${data.moderation.openReports === 1 ? "report" : "reports"} waiting for review` } : null,
    data.moderation.hidden ? { href: "/listings?status=hidden", icon: AlertTriangle, text: `${data.moderation.hidden} listings hidden by reports` } : null,
    data.listings.expiringSoon ? { href: "/listings?status=expiring", icon: Hourglass, text: `${data.listings.expiringSoon} listings expire in the next 48 hours` } : null,
  ].filter((item): item is { href: string; icon: LucideIcon; text: string } => Boolean(item));
  if (!items.length) return null;
  return (
    <div className="flex flex-col gap-2 sm:flex-row">
      {items.map((item) => (
        <Link key={item.href} href={item.href} className="group flex flex-1 items-center gap-3 rounded-lg border border-warning/20 bg-warning-soft px-4 py-3 text-sm text-ink hover:border-warning/40">
          <item.icon className="size-4 shrink-0 text-warning" />
          <span className="flex-1 font-medium">{item.text}</span>
          <ArrowRight className="size-4 text-warning transition-transform group-hover:translate-x-0.5" />
        </Link>
      ))}
    </div>
  );
}

function Kpi({ icon: Icon, label, value, sub }: { icon: LucideIcon; label: string; value: string; sub: string }) {
  return (
    <Card className="p-5">
      <div className="flex items-center justify-between">
        <p className="text-xs font-semibold text-ink-muted">{label}</p>
        <span className="grid size-8 place-items-center rounded-md bg-mint text-forest">
          <Icon className="size-4" />
        </span>
      </div>
      <p className="mt-3 font-display text-3xl text-ink tabular">{value}</p>
      <p className="mt-1 truncate text-xs text-ink-muted">{sub}</p>
    </Card>
  );
}

function MiniStat({ label, value, good }: { label: string; value: string; good?: boolean }) {
  return (
    <div className="bg-surface px-4 py-4">
      <p className="text-[11px] font-semibold text-ink-muted">{label}</p>
      <p className={cn("mt-1 text-xl font-bold tabular", good === undefined ? "text-ink" : good ? "text-success" : "text-warning")}>{value}</p>
    </div>
  );
}

/** PRD validation targets for the pilot, as progress bars. */
function PilotTargets({ data }: { data: Dashboard }) {
  const t = data.targets;
  const rows = [
    { label: "Registered users", current: data.users.total, target: t.registeredUsers, display: `${number(data.users.total)} / ${number(t.registeredUsers)}` },
    { label: "Active sellers", current: data.sellers.active, target: t.activeSellers, display: `${number(data.sellers.active)} / ${number(t.activeSellers)}` },
    { label: "Listings published", current: data.listings.everPublished, target: t.publishedListings, display: `${number(data.listings.everPublished)} / ${number(t.publishedListings)}` },
    { label: "Freshness rate", current: data.freshness.rate ?? 0, target: t.freshnessRate, display: `${percent(data.freshness.rate)} (target ≥ ${percent(t.freshnessRate)})` },
  ];
  const complaint = data.engagement.unavailableRate;
  const complaintOk = complaint === null || complaint < t.unavailableComplaintRate;
  return (
    <Card>
      <CardHeader icon={Target} title="Pilot targets" description="Validation goals for the Abakaliki pilot" />
      <div className="grid gap-x-8 gap-y-5 p-5 md:grid-cols-2 xl:grid-cols-5">
        {rows.map((row) => {
          const progress = Math.min(1, row.target ? row.current / row.target : 0);
          return (
            <div key={row.label}>
              <div className="flex items-baseline justify-between gap-2">
                <p className="text-xs font-semibold text-ink-muted">{row.label}</p>
                <p className="text-xs font-bold text-ink tabular">{Math.round(progress * 100)}%</p>
              </div>
              <div className="mt-2 h-2 overflow-hidden rounded-full bg-muted" role="progressbar" aria-valuenow={Math.round(progress * 100)} aria-valuemin={0} aria-valuemax={100} aria-label={row.label}>
                <div className={cn("h-full rounded-full", progress >= 1 ? "bg-green" : "bg-forest")} style={{ width: `${Math.max(2, progress * 100)}%` }} />
              </div>
              <p className="mt-1.5 text-xs text-ink-muted tabular">{row.display}</p>
            </div>
          );
        })}
        <div>
          <p className="text-xs font-semibold text-ink-muted">&ldquo;Unavailable&rdquo; complaints</p>
          <p className={cn("mt-1 flex items-center gap-1.5 text-xl font-bold tabular", complaintOk ? "text-success" : "text-danger")}>
            {complaintOk ? <CheckCircle2 className="size-4" /> : <AlertTriangle className="size-4" />}
            {percent(complaint, 1)}
          </p>
          <p className="mt-0.5 text-xs text-ink-muted">
            of contacts · target under {percent(t.unavailableComplaintRate)} · {number(data.engagement.unavailableReports)} reports
          </p>
        </div>
      </div>
    </Card>
  );
}

function DashboardSkeleton() {
  return (
    <div className="flex flex-col gap-6">
      <div className="grid grid-cols-2 gap-4 xl:grid-cols-4">
        {[0, 1, 2, 3].map((index) => (
          <Skeleton key={index} className="h-32" />
        ))}
      </div>
      <Skeleton className="h-36" />
      <div className="grid gap-6 xl:grid-cols-3">
        <Skeleton className="h-80 xl:col-span-2" />
        <Skeleton className="h-80" />
      </div>
    </div>
  );
}
