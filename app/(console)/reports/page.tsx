"use client";

import { Suspense, useState } from "react";
import Link from "next/link";
import { toast } from "sonner";
import { Ban, CheckCircle2, EyeOff, Flag, ImageOff, PauseCircle, Trash2, type LucideIcon } from "lucide-react";
import { errorMessage } from "@/lib/api/client";
import { resolveReport, useAdminAction, useReportSummary, useReports } from "@/lib/api/queries";
import { ago, titleCase } from "@/lib/format";
import { useUrlFilters } from "@/lib/use-url-filters";
import { PageHeader } from "@/components/layout/shell";
import { ListingStatusBadge, REPORT_ACTION_LABELS, ReportStatusBadge, UserStatusBadge } from "@/components/status";
import { Badge, Button, Card, Dialog, EmptyState, ErrorBox, Field, Pagination, Select, Skeleton, Tabs, Textarea } from "@/components/ui";
import type { Report } from "@/lib/types";

const REASONS: Record<string, string> = {
  unavailable: "Item no longer available",
  fake: "Fake or non-existent item",
  misleading: "Misleading description or photos",
  wrong_price: "Incorrect price",
  scam: "Suspicious or scam seller",
  inappropriate: "Inappropriate or prohibited",
  other: "Something else",
};

const ACTIONS: { value: string; label: string; icon: LucideIcon; listingOnly?: boolean; tone: "primary" | "outline" | "danger" | "danger-soft"; help: string }[] = [
  { value: "dismiss", label: "Dismiss", icon: CheckCircle2, tone: "outline", help: "Nothing wrong. Closes the report; if the listing was auto-hidden it stays hidden until you restore it from the listing page." },
  { value: "hide_listing", label: "Hide listing", icon: EyeOff, listingOnly: true, tone: "outline", help: "Buyers stop seeing it. Reversible from the listing page." },
  { value: "remove_listing", label: "Remove listing", icon: Trash2, listingOnly: true, tone: "danger-soft", help: "Takes it down for good. For “unavailable” reports this also adds a strike to the seller." },
  { value: "suspend_user", label: "Suspend seller 7 days", icon: PauseCircle, tone: "danger-soft", help: "They can browse but not sell, contact or report for 7 days." },
  { value: "ban_user", label: "Ban seller", icon: Ban, tone: "danger", help: "Signs them out everywhere and takes all their listings down." },
];

const DEFAULTS = { status: "open", reason: "", targetType: "" };

export default function ReportsPage() {
  return (
    <Suspense>
      <ReportsQueue />
    </Suspense>
  );
}

function ReportsQueue() {
  const [filters, setFilters] = useUrlFilters(DEFAULTS);
  const reports = useReports({ ...filters, limit: 20 });
  const summary = useReportSummary();
  const [active, setActive] = useState<Report | null>(null);
  const items = reports.data?.items ?? [];
  const meta = reports.data?.meta;

  return (
    <>
      <PageHeader title="Reports" description="Oldest open reports first. Resolving one closes every other open report about the same listing or person." />
      <div className="mb-4 flex flex-wrap gap-2">
        {Object.entries(summary.data?.byReason ?? {}).map(([reason, count]) => (
          <button key={reason} onClick={() => setFilters({ status: "open", reason: filters.reason === reason ? "" : reason })} className="cursor-pointer">
            <Badge tone={filters.reason === reason ? "dark" : "warning"}>
              {REASONS[reason] ?? reason} · {count}
            </Badge>
          </button>
        ))}
      </div>
      <Card>
        <div className="flex flex-col gap-3 border-b border-border p-4 md:flex-row md:items-center md:justify-between">
          <Tabs
            items={[
              { value: "open", label: "Open", count: summary.data?.open },
              { value: "resolved", label: "Resolved" },
              { value: "dismissed", label: "Dismissed" },
            ]}
            value={filters.status}
            onChange={(status) => setFilters({ status })}
          />
          <div className="flex gap-2">
            <Select value={filters.reason} onChange={(event) => setFilters({ reason: event.target.value })} aria-label="Reason" className="w-56">
              <option value="">All reasons</option>
              {Object.entries(REASONS).map(([value, label]) => (
                <option key={value} value={value}>
                  {label}
                </option>
              ))}
            </Select>
            <Select value={filters.targetType} onChange={(event) => setFilters({ targetType: event.target.value })} aria-label="About" className="w-40">
              <option value="">Listings & people</option>
              <option value="listing">Listings</option>
              <option value="user">People</option>
            </Select>
          </div>
        </div>
        {reports.isError ? (
          <div className="p-4">
            <ErrorBox message={errorMessage(reports.error)} onRetry={() => reports.refetch()} />
          </div>
        ) : reports.isLoading ? (
          <div className="flex flex-col gap-2 p-4">
            {Array.from({ length: 5 }, (_, index) => (
              <Skeleton key={index} className="h-20" />
            ))}
          </div>
        ) : !items.length ? (
          <EmptyState icon={Flag} title={filters.status === "open" ? "Queue is clear 🎉" : "Nothing here"} body={filters.status === "open" ? "No open reports right now." : undefined} />
        ) : (
          <ul className="divide-y divide-border">
            {items.map((report) => (
              <li key={report.id} className="flex flex-col gap-3 px-5 py-4 md:flex-row md:items-center">
                <span className="grid size-14 shrink-0 place-items-center overflow-hidden rounded-md bg-muted">
                  {report.listing?.image ? (
                    // eslint-disable-next-line @next/next/no-img-element -- photos from several hosts
                    <img src={report.listing.image} alt="" className="size-full object-cover" />
                  ) : (
                    <ImageOff className="size-4 text-ink-subtle" />
                  )}
                </span>
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-semibold text-ink">{report.reasonLabel}</span>
                    <ReportStatusBadge status={report.status} />
                    {report.listing ? <ListingStatusBadge listing={{ status: report.listing.status, freshness: null }} /> : null}
                    {report.listing && report.listing.openReportCount > 1 ? <Badge tone="danger">{report.listing.openReportCount} open reports</Badge> : null}
                  </div>
                  <p className="mt-0.5 truncate text-sm text-ink-muted">
                    {report.listing ? (
                      <Link href={`/listings/${report.listing.id}`} className="font-medium text-green hover:underline">
                        {report.listing.title}
                      </Link>
                    ) : (
                      "Report about a person"
                    )}
                    {report.reportedUser ? (
                      <>
                        {" · seller "}
                        <Link href={`/users/${report.reportedUser.id}`} className="hover:underline">
                          {report.reportedUser.name}
                        </Link>{" "}
                        {report.reportedUser.status !== "active" ? <UserStatusBadge status={report.reportedUser.status} /> : null}
                      </>
                    ) : null}
                  </p>
                  {report.details ? <p className="mt-1 text-sm text-ink">“{report.details}”</p> : null}
                  <p className="mt-1 text-xs text-ink-subtle">
                    Reported by {report.reporter?.name ?? "deleted user"} · {ago(report.createdAt)}
                    {report.resolution ? ` · ${REPORT_ACTION_LABELS[report.resolution] ?? titleCase(report.resolution)} by ${report.resolvedBy?.name ?? "admin"} ${ago(report.resolvedAt)}` : ""}
                    {report.resolutionNote ? ` · “${report.resolutionNote}”` : ""}
                  </p>
                </div>
                {report.status === "open" ? (
                  <Button variant="dark" onClick={() => setActive(report)}>
                    Review
                  </Button>
                ) : null}
              </li>
            ))}
          </ul>
        )}
        {meta ? <Pagination page={meta.page} totalPages={meta.totalPages} total={meta.total} onPage={(page) => setFilters({ page: String(page) })} /> : null}
      </Card>
      {active ? <ResolveDialog report={active} onClose={() => setActive(null)} /> : null}
    </>
  );
}

function ResolveDialog({ report, onClose }: { report: Report; onClose: () => void }) {
  const [action, setAction] = useState(report.reason === "unavailable" && report.listing ? "hide_listing" : "dismiss");
  const [note, setNote] = useState("");
  const mutation = useAdminAction((input: { action: string; note?: string }) => resolveReport(report.id, input.action, input.note), [["reports"], ["listings"], ["users"], ["listing"], ["user"]]);
  const options = ACTIONS.filter((entry) => !entry.listingOnly || report.listing).filter((entry) => !entry.value.endsWith("_user") || report.reportedUser);
  const chosen = options.find((entry) => entry.value === action) ?? options[0]!;

  async function submit() {
    try {
      const result = await mutation.mutateAsync({ action: chosen.value, note: note.trim() || undefined });
      toast.success(`${REPORT_ACTION_LABELS[result.action] ?? "Resolved"} · closed ${result.resolved} report${result.resolved === 1 ? "" : "s"}`);
      onClose();
    } catch (error) {
      toast.error(errorMessage(error));
    }
  }

  return (
    <Dialog
      open
      onOpenChange={(open) => !open && onClose()}
      title={`Resolve: ${report.reasonLabel}`}
      description={report.listing ? report.listing.title : report.reportedUser?.name}
      footer={
        <>
          <Button variant="outline" onClick={onClose}>
            Cancel
          </Button>
          <Button variant={chosen.tone === "outline" ? "primary" : chosen.tone} icon={chosen.icon} loading={mutation.isPending} onClick={() => void submit()}>
            {chosen.label}
          </Button>
        </>
      }
    >
      {report.details ? <p className="rounded-md bg-mist px-3 py-2 text-sm text-ink">“{report.details}”</p> : null}
      <div className="flex flex-col gap-2" role="radiogroup" aria-label="Action">
        {options.map((entry) => (
          <label key={entry.value} className={`flex cursor-pointer items-start gap-3 rounded-md border px-3 py-2.5 ${entry.value === chosen.value ? "border-green bg-mint/40" : "border-border hover:bg-mist"}`}>
            <input type="radio" name="action" value={entry.value} checked={entry.value === chosen.value} onChange={() => setAction(entry.value)} className="mt-1 accent-green" />
            <span>
              <span className="flex items-center gap-1.5 text-sm font-semibold text-ink">
                <entry.icon className="size-4" /> {entry.label}
              </span>
              <span className="text-xs text-ink-muted">{entry.help}</span>
            </span>
          </label>
        ))}
      </div>
      <Field label="Note (optional)" hint="Saved with the resolution; for hide/remove it is shown to the seller as the reason." htmlFor="note">
        <Textarea id="note" value={note} onChange={(event) => setNote(event.target.value)} maxLength={500} />
      </Field>
    </Dialog>
  );
}
