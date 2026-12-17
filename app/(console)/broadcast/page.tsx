"use client";

import { useState } from "react";
import { toast } from "sonner";
import { Bell, Megaphone, Send } from "lucide-react";
import { errorMessage } from "@/lib/api/client";
import { broadcast, useAdminAction } from "@/lib/api/queries";
import { PageHeader } from "@/components/layout/shell";
import { Button, Card, CardHeader, Dialog, Field, Input, Select, Textarea } from "@/components/ui";

export default function BroadcastPage() {
  const [title, setTitle] = useState("");
  const [body, setBody] = useState("");
  const [audience, setAudience] = useState<"all" | "sellers">("all");
  const [confirming, setConfirming] = useState(false);
  const send = useAdminAction(broadcast);
  const valid = title.trim().length >= 3 && body.trim().length >= 3;

  async function submit() {
    try {
      const result = await send.mutateAsync({ title: title.trim(), body: body.trim(), audience });
      toast.success(`Sent to ${result.recipients.toLocaleString()} ${audience === "sellers" ? "sellers" : "people"}`);
      setTitle("");
      setBody("");
      setConfirming(false);
    } catch (error) {
      toast.error(errorMessage(error));
      setConfirming(false);
    }
  }

  return (
    <>
      <PageHeader title="Announcements" description="Send a notification to everyone, or only to people with live listings. It appears in their inbox and as a push notification." />
      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_360px]">
        <Card>
          <CardHeader icon={Megaphone} title="New announcement" />
          <div className="flex flex-col gap-4 p-5">
            <Field label="Audience" htmlFor="audience">
              <Select id="audience" value={audience} onChange={(event) => setAudience(event.target.value as "all" | "sellers")}>
                <option value="all">Everyone (except banned accounts)</option>
                <option value="sellers">Sellers with live listings</option>
              </Select>
            </Field>
            <Field label="Title" hint={`${title.length}/80`} htmlFor="title">
              <Input id="title" value={title} onChange={(event) => setTitle(event.target.value)} maxLength={80} placeholder="e.g. Market day this Saturday 🎉" />
            </Field>
            <Field label="Message" hint={`${body.length}/240`} htmlFor="body">
              <Textarea id="body" value={body} onChange={(event) => setBody(event.target.value)} maxLength={240} placeholder="Keep it short and useful." />
            </Field>
            <div className="flex justify-end">
              <Button icon={Send} disabled={!valid} onClick={() => setConfirming(true)}>
                Review and send
              </Button>
            </div>
          </div>
        </Card>
        <div>
          <p className="mb-2 text-xs font-bold tracking-wide text-ink-subtle uppercase">Preview</p>
          <div className="rounded-xl bg-forest p-4 shadow-lg">
            <div className="flex items-start gap-3 rounded-lg bg-white/95 p-3">
              <span className="grid size-9 shrink-0 place-items-center rounded-lg bg-forest text-lime">
                <Bell className="size-4" />
              </span>
              <div className="min-w-0">
                <p className="text-xs text-ink-muted">theclutter · now</p>
                <p className="truncate text-sm font-semibold text-ink">{title || "Your title"}</p>
                <p className="line-clamp-3 text-sm text-ink-muted">{body || "Your message appears here."}</p>
              </div>
            </div>
          </div>
          <p className="mt-3 text-xs text-ink-muted">Limited to 5 announcements an hour. Every announcement is recorded in the audit log.</p>
        </div>
      </div>
      <Dialog
        open={confirming}
        onOpenChange={setConfirming}
        title="Send this announcement?"
        description={`It goes to ${audience === "sellers" ? "every seller with a live listing" : "everyone"} right away and can't be recalled.`}
        footer={
          <>
            <Button variant="outline" onClick={() => setConfirming(false)}>
              Cancel
            </Button>
            <Button icon={Send} loading={send.isPending} onClick={() => void submit()}>
              Send now
            </Button>
          </>
        }
      >
        <div className="rounded-md bg-mist px-3 py-2">
          <p className="text-sm font-semibold text-ink">{title}</p>
          <p className="text-sm text-ink-muted">{body}</p>
        </div>
      </Dialog>
    </>
  );
}
