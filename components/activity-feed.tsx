"use client";

import Link from "next/link";
import { Ban, CheckCheck, Clock, EyeOff, MessageCircle, MessageSquareText, Phone, Rocket, RotateCcw, Trash2, UserPlus, type LucideIcon } from "lucide-react";
import { useActivity } from "@/lib/api/queries";
import { ago } from "@/lib/format";
import { EmptyState, Skeleton } from "@/components/ui";
import { cn } from "@/lib/utils";
import type { ActivityItem } from "@/lib/types";

const KINDS: Record<string, { icon: LucideIcon; tint: string; verb: (item: ActivityItem) => string }> = {
  "listing.published": { icon: Rocket, tint: "bg-mint text-forest", verb: (item) => `${item.actor ?? "A seller"} listed` },
  "listing.renewed": { icon: RotateCcw, tint: "bg-mint text-forest", verb: (item) => `${item.actor ?? "A seller"} renewed` },
  "listing.sold": { icon: CheckCheck, tint: "bg-info-soft text-info", verb: (item) => `${item.actor ?? "A seller"} sold` },
  "listing.expired": { icon: Clock, tint: "bg-warning-soft text-warning", verb: () => "Expired automatically:" },
  "listing.hidden": { icon: EyeOff, tint: "bg-danger-soft text-danger", verb: (item) => (item.automatic ? "Auto-hidden after reports:" : "Hidden by an admin:") },
  "listing.removed": { icon: Trash2, tint: "bg-danger-soft text-danger", verb: () => "Removed:" },
  "listing.restored": { icon: RotateCcw, tint: "bg-mint text-forest", verb: () => "Restored:" },
  "user.signup": { icon: UserPlus, tint: "bg-lime/40 text-forest", verb: (item) => `${item.actor ?? "Someone"} joined theclutter` },
  "contact.whatsapp": { icon: MessageCircle, tint: "bg-success-soft text-success", verb: (item) => `${item.actor ?? "A buyer"} messaged about` },
  "contact.in_app": { icon: MessageSquareText, tint: "bg-mint text-forest", verb: (item) => `${item.actor ?? "A buyer"} sent an enquiry about` },
  "contact.call": { icon: Phone, tint: "bg-success-soft text-success", verb: (item) => `${item.actor ?? "A buyer"} called about` },
};

export function ActivityFeed({ limit, compact }: { limit?: number; compact?: boolean }) {
  const activity = useActivity();
  if (activity.isLoading) {
    return (
      <div className="flex flex-col gap-3 p-4">
        {[0, 1, 2, 3, 4].map((index) => (
          <Skeleton key={index} className="h-10" />
        ))}
      </div>
    );
  }
  const items = (activity.data ?? []).slice(0, limit);
  if (!items.length) return <EmptyState icon={Ban} title="Nothing yet" body="Sign-ups, new listings and buyer contacts appear here as they happen." />;
  return (
    <ul className={cn("divide-y divide-border", compact ? "text-xs" : "text-sm")}>
      {items.map((item, index) => {
        const kind = KINDS[item.kind] ?? { icon: Clock, tint: "bg-muted text-ink-muted", verb: () => item.kind };
        const target = item.listingId ? `/listings/${item.listingId}` : item.userId ? `/users/${item.userId}` : null;
        const body = (
          <>
            <span className={cn("grid shrink-0 place-items-center rounded-full", kind.tint, compact ? "size-7" : "size-9")}>
              <kind.icon className={compact ? "size-3.5" : "size-4"} />
            </span>
            <span className="min-w-0 flex-1">
              <span className="text-ink-muted">{kind.verb(item)} </span>
              {item.title && item.kind !== "user.signup" ? <span className="font-semibold text-ink">{item.title}</span> : null}
            </span>
            <span className="shrink-0 text-ink-subtle tabular">{ago(item.at)}</span>
          </>
        );
        return (
          <li key={`${item.kind}-${item.at}-${index}`}>
            {target ? (
              <Link href={target} className={cn("flex items-center gap-3 hover:bg-mist", compact ? "px-4 py-2.5" : "px-5 py-3")}>
                {body}
              </Link>
            ) : (
              <div className={cn("flex items-center gap-3", compact ? "px-4 py-2.5" : "px-5 py-3")}>{body}</div>
            )}
          </li>
        );
      })}
    </ul>
  );
}
