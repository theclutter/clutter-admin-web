import { Ban, CheckCheck, Clock, EyeOff, FilePen, Hourglass, PauseCircle, ShieldCheck, Trash2 } from "lucide-react";
import { Badge, type Tone } from "@/components/ui";
import type { Listing, UserStatus } from "@/lib/types";

/** A listing's status as buyers experience it: "active" past its expiry shows as expired. */
export function ListingStatusBadge({ listing }: { listing: Pick<Listing, "status" | "freshness"> }) {
  const { status, freshness } = listing;
  if (status === "active" && freshness?.state === "expiring") return <Badge tone="warning" icon={Hourglass}>Expiring</Badge>;
  if (status === "active" && freshness?.state !== "expired") return <Badge tone="success" icon={ShieldCheck}>Live</Badge>;
  const map: Record<string, [Tone, string, typeof Clock]> = {
    active: ["danger", "Expired", Clock],
    expired: ["danger", "Expired", Clock],
    draft: ["neutral", "Draft", FilePen],
    sold: ["info", "Sold", CheckCheck],
    hidden: ["warning", "Hidden", EyeOff],
    removed: ["danger", "Removed", Ban],
    deleted: ["neutral", "Deleted", Trash2],
  };
  const [tone, label, icon] = map[status] ?? ["neutral", status, Clock];
  return (
    <Badge tone={tone} icon={icon}>
      {label}
    </Badge>
  );
}

export function UserStatusBadge({ status }: { status: UserStatus }) {
  if (status === "suspended") return <Badge tone="warning" icon={PauseCircle}>Suspended</Badge>;
  if (status === "banned") return <Badge tone="danger" icon={Ban}>Banned</Badge>;
  return <Badge tone="success">Active</Badge>;
}

export function ReportStatusBadge({ status }: { status: string }) {
  if (status === "open") return <Badge tone="warning">Open</Badge>;
  if (status === "dismissed") return <Badge tone="neutral">Dismissed</Badge>;
  return <Badge tone="success">Resolved</Badge>;
}

export const REPORT_ACTION_LABELS: Record<string, string> = {
  dismiss: "Dismissed",
  hide_listing: "Listing hidden",
  remove_listing: "Listing removed",
  suspend_user: "Seller suspended 7 days",
  ban_user: "Seller banned",
};
