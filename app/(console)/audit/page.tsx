"use client";

import { Suspense, useState } from "react";
import Link from "next/link";
import { ChevronDown, ScrollText } from "lucide-react";
import { errorMessage } from "@/lib/api/client";
import { useAudit } from "@/lib/api/queries";
import { dateTime } from "@/lib/format";
import { useUrlFilters } from "@/lib/use-url-filters";
import { PageHeader } from "@/components/layout/shell";
import { Badge, Card, EmptyState, ErrorBox, Pagination, Select, Skeleton } from "@/components/ui";

const DEFAULTS = { targetType: "" };
const TYPES = ["user", "listing", "report", "category", "area", "broadcast", "system"];

function targetHref(type: string, id: string | null) {
  if (!id) return null;
  if (type === "listing") return `/listings/${id}`;
  if (type === "user") return `/users/${id}`;
  return null;
}

export default function AuditPage() {
  return (
    <Suspense>
      <Audit />
    </Suspense>
  );
}

function Audit() {
  const [filters, setFilters] = useUrlFilters(DEFAULTS);
  const audit = useAudit({ ...filters, limit: 30 });
  const [open, setOpen] = useState<string | null>(null);
  const items = audit.data?.items ?? [];
  const meta = audit.data?.meta;

  return (
    <>
      <PageHeader
        title="Audit log"
        description="Every action taken by an admin, newest first. Entries can't be edited or deleted."
        actions={
          <Select value={filters.targetType} onChange={(event) => setFilters({ targetType: event.target.value })} aria-label="Type" className="w-48">
            <option value="">Everything</option>
            {TYPES.map((type) => (
              <option key={type} value={type}>
                {type[0]!.toUpperCase() + type.slice(1)}
              </option>
            ))}
          </Select>
        }
      />
      <Card>
        {audit.isError ? (
          <div className="p-4">
            <ErrorBox message={errorMessage(audit.error)} onRetry={() => audit.refetch()} />
          </div>
        ) : audit.isLoading ? (
          <div className="flex flex-col gap-2 p-4">
            {Array.from({ length: 8 }, (_, index) => (
              <Skeleton key={index} className="h-12" />
            ))}
          </div>
        ) : !items.length ? (
          <EmptyState icon={ScrollText} title="No admin actions yet" />
        ) : (
          <ul className="divide-y divide-border">
            {items.map((entry) => {
              const href = targetHref(entry.targetType, entry.targetId);
              const expanded = open === entry.id;
              return (
                <li key={entry.id} className="px-5 py-3">
                  <div className="flex flex-col gap-1 sm:flex-row sm:items-center sm:gap-4">
                    <Badge tone="brand" className="w-fit">
                      {entry.action}
                    </Badge>
                    <p className="min-w-0 flex-1 text-sm text-ink">
                      {href ? (
                        <Link href={href} className="hover:text-green hover:underline">
                          {entry.summary}
                        </Link>
                      ) : (
                        entry.summary
                      )}
                    </p>
                    <p className="text-xs whitespace-nowrap text-ink-muted">
                      {entry.actor?.name ?? "System"} · {dateTime(entry.at)}
                    </p>
                    {entry.details ? (
                      <button onClick={() => setOpen(expanded ? null : entry.id)} className="cursor-pointer rounded p-1 text-ink-muted hover:bg-muted" aria-label="Details" aria-expanded={expanded}>
                        <ChevronDown className={`size-4 transition-transform ${expanded ? "rotate-180" : ""}`} />
                      </button>
                    ) : null}
                  </div>
                  {expanded ? <pre className="mt-2 overflow-x-auto rounded-md bg-mist p-3 text-xs text-ink-muted">{JSON.stringify(entry.details, null, 2)}</pre> : null}
                </li>
              );
            })}
          </ul>
        )}
        {meta ? <Pagination page={meta.page} totalPages={meta.totalPages} total={meta.total} onPage={(page) => setFilters({ page: String(page) })} /> : null}
      </Card>
    </>
  );
}
