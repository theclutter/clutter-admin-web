"use client";

import { useState } from "react";
import { toast } from "sonner";
import { errorMessage } from "@/lib/api/client";
import { moderateListing, setUserStatus, useAdminAction } from "@/lib/api/queries";
import { Button, Dialog, Field, Input, Select, Textarea } from "@/components/ui";

/** Hide (reversible, pending review) or remove (final) a listing, with a reason the seller sees. */
export function ListingModerationDialog({
  listing,
  action,
  onClose,
}: {
  listing: { id: string; title: string };
  action: "hide" | "remove" | "restore" | null;
  onClose: () => void;
}) {
  const [reason, setReason] = useState("");
  const mutation = useAdminAction((input: { action: "hide" | "remove" | "restore"; reason?: string }) => moderateListing(listing.id, input.action, input.reason), [["listings"], ["listing", listing.id], ["reports"]]);
  if (!action) return null;
  const copy = {
    hide: { title: "Hide this listing?", description: "Buyers stop seeing it while you look into it. You can restore it later.", button: "Hide listing" },
    remove: { title: "Remove this listing?", description: "It's taken down for breaking the rules. The seller is told why. You can still restore it if this was a mistake.", button: "Remove listing" },
    restore: { title: "Restore this listing?", description: "It goes back to how it was before moderation. If its 7 days have passed it stays expired until the seller renews it.", button: "Restore listing" },
  }[action];

  async function submit() {
    try {
      await mutation.mutateAsync({ action: action!, reason: reason.trim() || undefined });
      toast.success(action === "restore" ? "Listing restored" : action === "hide" ? "Listing hidden" : "Listing removed");
      setReason("");
      onClose();
    } catch (error) {
      toast.error(errorMessage(error));
    }
  }

  return (
    <Dialog
      open
      onOpenChange={(open) => !open && onClose()}
      title={copy.title}
      description={copy.description}
      footer={
        <>
          <Button variant="outline" onClick={onClose}>
            Cancel
          </Button>
          <Button variant={action === "restore" ? "primary" : "danger"} loading={mutation.isPending} disabled={action !== "restore" && reason.trim().length < 3} onClick={() => void submit()}>
            {copy.button}
          </Button>
        </>
      }
    >
      <p className="rounded-md bg-mist px-3 py-2 text-sm font-semibold text-ink">{listing.title}</p>
      {action !== "restore" ? (
        <Field label="Reason" hint="Shown to the seller in their notification." htmlFor="reason">
          <Textarea id="reason" value={reason} onChange={(event) => setReason(event.target.value)} maxLength={500} placeholder="e.g. Photos don't match the item described." />
        </Field>
      ) : null}
    </Dialog>
  );
}

/** Suspend (optionally until a date), ban or reinstate an account. */
export function UserStatusDialog({ user, onClose }: { user: { id: string; name: string; status: string } | null; onClose: () => void }) {
  const [status, setStatus] = useState(user?.status === "active" ? "suspended" : "active");
  const [reason, setReason] = useState("");
  const [days, setDays] = useState("7");
  const mutation = useAdminAction((input: { status: string; reason: string; until?: string }) => setUserStatus(user!.id, input), [["users"], ["user", user?.id ?? ""], ["listings"]]);
  if (!user) return null;

  async function submit() {
    const until = status === "suspended" && days !== "0" ? new Date(Date.now() + Number(days) * 24 * 60 * 60 * 1000).toISOString() : undefined;
    try {
      await mutation.mutateAsync({ status, reason: reason.trim(), until });
      toast.success(status === "active" ? `${user!.name} reinstated` : status === "banned" ? `${user!.name} banned` : `${user!.name} suspended`);
      onClose();
    } catch (error) {
      toast.error(errorMessage(error));
    }
  }

  return (
    <Dialog
      open
      onOpenChange={(open) => !open && onClose()}
      title={`Change ${user.name}'s account status`}
      description="Suspended people can browse but not sell, contact sellers or report. Banning signs them out everywhere and takes their listings down."
      footer={
        <>
          <Button variant="outline" onClick={onClose}>
            Cancel
          </Button>
          <Button variant={status === "active" ? "primary" : "danger"} loading={mutation.isPending} disabled={reason.trim().length < 3 || status === user.status} onClick={() => void submit()}>
            {status === "active" ? "Reinstate" : status === "banned" ? "Ban account" : "Suspend account"}
          </Button>
        </>
      }
    >
      <Field label="New status" htmlFor="status">
        <Select id="status" value={status} onChange={(event) => setStatus(event.target.value)}>
          <option value="active">Active (reinstate)</option>
          <option value="suspended">Suspended</option>
          <option value="banned">Banned</option>
        </Select>
      </Field>
      {status === "suspended" ? (
        <Field label="Suspend for" htmlFor="days">
          <Select id="days" value={days} onChange={(event) => setDays(event.target.value)}>
            <option value="1">1 day</option>
            <option value="3">3 days</option>
            <option value="7">7 days</option>
            <option value="14">14 days</option>
            <option value="30">30 days</option>
            <option value="0">Until I lift it</option>
          </Select>
        </Field>
      ) : null}
      <Field label="Reason" hint="Recorded in the audit log and shown to the person." htmlFor="status-reason">
        <Input id="status-reason" value={reason} onChange={(event) => setReason(event.target.value)} maxLength={500} placeholder="e.g. Repeated listings of items already sold" />
      </Field>
    </Dialog>
  );
}
