"use client";

import { use, useState } from "react";
import Link from "next/link";
import { ArrowLeft, Ban, Clock, ExternalLink, EyeOff, Flag, History, ImageOff, MessageCircle, MessageSquareText, Phone, RotateCcw, User } from "lucide-react";
import { errorMessage } from "@/lib/api/client";
import { useListing } from "@/lib/api/queries";
import { ago, dateTime, naira, number, titleCase } from "@/lib/format";
import { ListingModerationDialog } from "@/components/moderation-dialogs";
import { ListingStatusBadge, REPORT_ACTION_LABELS, ReportStatusBadge } from "@/components/status";
import { Avatar, Badge, Button, Card, CardHeader, EmptyState, ErrorBox, KeyValue, Skeleton } from "@/components/ui";

const CHANNEL_LABELS = { whatsapp: "WhatsApp", call: "Call", in_app: "In-app enquiry" } as const;

const WEB_URL = process.env.NEXT_PUBLIC_WEB_URL ?? "http://localhost:3000";

export default function ListingDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const listing = useListing(id);
  const [action, setAction] = useState<"hide" | "remove" | "restore" | null>(null);
  const [photo, setPhoto] = useState(0);

  if (listing.isLoading) return <Skeleton className="h-[600px]" />;
  if (listing.isError || !listing.data) return <ErrorBox message={errorMessage(listing.error)} onRetry={() => listing.refetch()} />;
  const data = listing.data;
  const canHide = ["active", "expired"].includes(data.status);
  const canRemove = ["active", "expired", "hidden", "draft", "sold"].includes(data.status);
  const canRestore = ["hidden", "removed"].includes(data.status);

  return (
    <>
      <Link href="/listings" className="mb-4 inline-flex items-center gap-1 text-sm font-semibold text-ink-muted hover:text-ink">
        <ArrowLeft className="size-4" /> Listings
      </Link>
      <div className="mb-6 flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <ListingStatusBadge listing={data} />
            {data.openReportCount ? (
              <Badge tone="danger" icon={Flag}>
                {data.openReportCount} open reports
              </Badge>
            ) : null}
          </div>
          <h1 className="mt-2 font-display text-2xl text-ink">{data.title}</h1>
          <p className="mt-1 text-lg font-bold text-green">{naira(data.price)}</p>
        </div>
        <div className="flex flex-wrap gap-2">
          {data.status === "active" ? (
            <a href={`${WEB_URL}/listings/${data.id}`} target="_blank" rel="noreferrer">
              <Button variant="outline" icon={ExternalLink}>
                View on site
              </Button>
            </a>
          ) : null}
          {canRestore ? (
            <Button icon={RotateCcw} onClick={() => setAction("restore")}>
              Restore
            </Button>
          ) : null}
          {canHide ? (
            <Button variant="outline" icon={EyeOff} onClick={() => setAction("hide")}>
              Hide
            </Button>
          ) : null}
          {canRemove ? (
            <Button variant="danger-soft" icon={Ban} onClick={() => setAction("remove")}>
              Remove
            </Button>
          ) : null}
        </div>
      </div>

      {data.moderationReason && ["hidden", "removed"].includes(data.status) ? (
        <div className="mb-6 rounded-lg border border-danger/20 bg-danger-soft px-4 py-3 text-sm text-danger">
          <span className="font-semibold">Moderation note:</span> {data.moderationReason}
        </div>
      ) : null}

      <div className="grid gap-6 xl:grid-cols-3">
        <div className="flex flex-col gap-6 xl:col-span-2">
          <Card>
            <div className="grid gap-4 p-4 md:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
              <div>
                <div className="grid aspect-square place-items-center overflow-hidden rounded-lg bg-muted">
                  {data.images[photo] ? (
                    // eslint-disable-next-line @next/next/no-img-element -- photos from several hosts
                    <img src={data.images[photo].url} alt={data.title} className="size-full object-cover" />
                  ) : (
                    <ImageOff className="size-8 text-ink-subtle" />
                  )}
                </div>
                {data.images.length > 1 ? (
                  <div className="mt-2 flex gap-2">
                    {data.images.map((image, index) => (
                      <button key={image.publicId} onClick={() => setPhoto(index)} className={`size-14 cursor-pointer overflow-hidden rounded-md border-2 ${index === photo ? "border-green" : "border-transparent"}`}>
                        {/* eslint-disable-next-line @next/next/no-img-element -- thumbnails */}
                        <img src={image.url} alt="" className="size-full object-cover" />
                      </button>
                    ))}
                  </div>
                ) : null}
              </div>
              <div className="flex flex-col gap-5">
                <KeyValue
                  items={[
                    { label: "Category", value: data.category?.name ?? "—" },
                    { label: "Condition", value: data.conditionLabel },
                    { label: "Area", value: data.area ? `${data.area.name}, ${data.area.city}` : "—" },
                    { label: "Negotiable", value: data.negotiable ? "Yes" : "No" },
                    { label: "Published", value: dateTime(data.publishedAt) },
                    { label: "Last confirmed", value: dateTime(data.lastConfirmedAt) },
                    { label: "Expires", value: dateTime(data.expiresAt) },
                    { label: "Times confirmed", value: number(data.confirmCount) },
                    { label: "Views", value: number(data.viewCount) },
                    { label: "Buyer contacts", value: number(data.contactCount) },
                    { label: "Saves", value: number(data.saveCount) },
                    { label: "Created", value: dateTime(data.createdAt) },
                  ]}
                />
              </div>
            </div>
            <div className="border-t border-border px-5 py-4">
              <p className="mb-1 text-[11px] font-bold tracking-wide text-ink-subtle uppercase">Description</p>
              <p className="text-sm whitespace-pre-line text-ink">{data.description}</p>
            </div>
          </Card>

          <Card>
            <CardHeader icon={Flag} title="Reports" description={`${data.reports.length} total`} />
            {data.reports.length ? (
              <ul className="divide-y divide-border">
                {data.reports.map((report) => (
                  <li key={report.id} className="flex items-start gap-3 px-5 py-3 text-sm">
                    <div className="min-w-0 flex-1">
                      <p className="font-semibold text-ink">{titleCase(report.reason)}</p>
                      {report.details ? <p className="mt-0.5 text-ink-muted">“{report.details}”</p> : null}
                      <p className="mt-1 text-xs text-ink-subtle">
                        by {report.reporter ? <Link href={`/users/${report.reporter.id}`} className="hover:underline">{report.reporter.name}</Link> : "deleted user"} · {ago(report.createdAt)}
                        {report.resolution ? ` · ${REPORT_ACTION_LABELS[report.resolution] ?? report.resolution}` : ""}
                      </p>
                    </div>
                    <ReportStatusBadge status={report.status} />
                  </li>
                ))}
              </ul>
            ) : (
              <EmptyState icon={Flag} title="No reports" />
            )}
          </Card>
        </div>

        <div className="flex flex-col gap-6">
          <Card>
            <CardHeader icon={User} title="Seller" />
            {data.seller ? (
              <Link href={`/users/${data.sellerId}`} className="flex items-center gap-3 px-5 py-4 hover:bg-mist">
                <Avatar name={data.seller.name} src={data.seller.avatarUrl} size={42} />
                <div className="min-w-0">
                  <p className="truncate font-semibold text-ink">{data.seller.name}</p>
                  <p className="truncate text-xs text-ink-muted">{data.sellerEmail}</p>
                  {data.seller.phoneVerified ? <Badge tone="success" className="mt-1">Phone verified</Badge> : null}
                </div>
              </Link>
            ) : (
              <p className="px-5 py-4 text-sm text-ink-muted">Seller not found.</p>
            )}
          </Card>

          <Card>
            <CardHeader icon={History} title="Timeline" description="Everything that happened to this listing" />
            {data.timeline.length ? (
              <ol className="relative mx-5 my-4 border-l-2 border-border">
                {data.timeline.map((event) => (
                  <li key={event.id} className="mb-4 ml-4 last:mb-0">
                    <span className="absolute -left-[7px] mt-1 size-3 rounded-full border-2 border-surface bg-green" />
                    <p className="text-sm font-semibold text-ink">{titleCase(event.type)}</p>
                    <p className="text-xs text-ink-muted">
                      {dateTime(event.at)} · {event.actor ? `${event.actor.name}${event.actor.role === "admin" ? " (admin)" : ""}` : "automatic"}
                    </p>
                    {event.note ? <p className="mt-0.5 text-xs text-ink-muted italic">{event.note}</p> : null}
                  </li>
                ))}
              </ol>
            ) : (
              <EmptyState icon={Clock} title="No events yet" />
            )}
          </Card>

          <Card>
            <CardHeader icon={MessageCircle} title="Buyer contacts" description="Most recent 50" />
            {data.contacts.length ? (
              <ul className="divide-y divide-border">
                {data.contacts.map((contact) => (
                  <li key={contact.id} className="flex items-start gap-3 px-5 py-2.5 text-sm">
                    <span className="mt-0.5" title={CHANNEL_LABELS[contact.channel]}>
                      {contact.channel === "whatsapp" ? <MessageCircle className="size-4 text-success" /> : contact.channel === "in_app" ? <MessageSquareText className="size-4 text-forest" /> : <Phone className="size-4 text-info" />}
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block truncate">{contact.buyer ? <Link href={`/users/${contact.buyer.id}`} className="hover:underline">{contact.buyer.name}</Link> : "Deleted user"}</span>
                      {contact.message ? <span className="mt-0.5 block text-xs text-ink-muted">&ldquo;{contact.message}&rdquo;</span> : null}
                    </span>
                    <span className="text-xs text-ink-subtle">{ago(contact.at)}</span>
                  </li>
                ))}
              </ul>
            ) : (
              <EmptyState icon={MessageCircle} title="No contacts yet" />
            )}
          </Card>
        </div>
      </div>

      <ListingModerationDialog listing={data} action={action} onClose={() => setAction(null)} />
    </>
  );
}
