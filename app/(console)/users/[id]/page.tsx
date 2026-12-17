"use client";

import { use, useState } from "react";
import Link from "next/link";
import { toast } from "sonner";
import { ArrowLeft, Flag, KeyRound, LogOut, MonitorSmartphone, Package, ShieldAlert, UserCog } from "lucide-react";
import { errorMessage } from "@/lib/api/client";
import { setUserRole, signOutUser, useAdminAction, useMe, useUser } from "@/lib/api/queries";
import { ago, date, dateTime, naira, number, titleCase } from "@/lib/format";
import { UserStatusDialog } from "@/components/moderation-dialogs";
import { ListingStatusBadge, ReportStatusBadge, UserStatusBadge } from "@/components/status";
import { Avatar, Badge, Button, Card, CardHeader, Dialog, EmptyState, ErrorBox, KeyValue, Skeleton, Table, Td, Th } from "@/components/ui";

export default function UserDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const user = useUser(id);
  const me = useMe();
  const [statusOpen, setStatusOpen] = useState(false);
  const [confirm, setConfirm] = useState<null | "signout" | "role">(null);
  const signOut = useAdminAction(() => signOutUser(id), [["user", id]]);
  const role = useAdminAction((next: string) => setUserRole(id, next), [["user", id], ["users"]]);

  if (user.isLoading) return <Skeleton className="h-[600px]" />;
  if (user.isError || !user.data) return <ErrorBox message={errorMessage(user.error)} onRetry={() => user.refetch()} />;
  const data = user.data;
  const isSelf = me.data?.id === data.id;
  const nextRole = data.role === "admin" ? "user" : "admin";

  async function runConfirm() {
    try {
      if (confirm === "signout") {
        await signOut.mutateAsync(undefined);
        toast.success(`${data.name} was signed out everywhere`);
      } else if (confirm === "role") {
        await role.mutateAsync(nextRole);
        toast.success(nextRole === "admin" ? `${data.name} is now an admin` : `${data.name} is no longer an admin`);
      }
      setConfirm(null);
    } catch (error) {
      toast.error(errorMessage(error));
    }
  }

  return (
    <>
      <Link href="/users" className="mb-4 inline-flex items-center gap-1 text-sm font-semibold text-ink-muted hover:text-ink">
        <ArrowLeft className="size-4" /> Users
      </Link>

      <div className="mb-6 flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
        <div className="flex items-center gap-4">
          <Avatar name={data.name} src={data.avatarUrl} size={64} />
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="font-display text-2xl text-ink">{data.name}</h1>
              <UserStatusBadge status={data.status} />
              {data.role === "admin" ? <Badge tone="dark">Admin</Badge> : null}
              {data.deletedAt ? <Badge tone="neutral">Deleted {date(data.deletedAt)}</Badge> : null}
            </div>
            <p className="text-sm text-ink-muted">
              {data.email} · joined {date(data.createdAt)} · last active {ago(data.lastActiveAt)}
            </p>
          </div>
        </div>
        {!isSelf && !data.deletedAt ? (
          <div className="flex flex-wrap gap-2">
            <Button variant="outline" icon={LogOut} onClick={() => setConfirm("signout")}>
              Sign out everywhere
            </Button>
            <Button variant="outline" icon={KeyRound} onClick={() => setConfirm("role")}>
              {data.role === "admin" ? "Remove admin" : "Make admin"}
            </Button>
            {data.role !== "admin" ? (
              <Button variant={data.status === "active" ? "danger-soft" : "primary"} icon={ShieldAlert} onClick={() => setStatusOpen(true)}>
                {data.status === "active" ? "Suspend or ban" : "Change status"}
              </Button>
            ) : null}
          </div>
        ) : null}
      </div>

      {data.status !== "active" ? (
        <div className="mb-6 rounded-lg border border-warning/20 bg-warning-soft px-4 py-3 text-sm text-ink">
          <span className="font-semibold">{titleCase(data.status)}:</span> {data.statusReason ?? "No reason recorded."}
          {data.suspendedUntil ? ` Lifts automatically on ${dateTime(data.suspendedUntil)}.` : ""}
        </div>
      ) : null}

      <div className="mb-6 grid grid-cols-2 gap-4 md:grid-cols-3 xl:grid-cols-6">
        <Stat label="Live listings" value={data.stats.liveListings} />
        <Stat label="Sold" value={data.stats.byStatus.sold ?? 0} />
        <Stat label="Contacts received" value={data.stats.contactsReceived} />
        <Stat label="Contacts made" value={data.stats.contactsMade} />
        <Stat label="Reports against" value={data.stats.reportsAgainst} warn />
        <Stat label="False-availability strikes" value={data.strikes} warn />
      </div>

      <div className="grid gap-6 xl:grid-cols-3">
        <div className="flex flex-col gap-6 xl:col-span-2">
          <Card>
            <CardHeader icon={Package} title="Listings" description="Most recent 20" />
            {data.listings.length ? (
              <Table>
                <thead>
                  <tr>
                    <Th>Title</Th>
                    <Th>Status</Th>
                    <Th className="text-right">Price</Th>
                    <Th className="text-right">Views</Th>
                    <Th>Updated</Th>
                  </tr>
                </thead>
                <tbody>
                  {data.listings.map((listing) => (
                    <tr key={listing.id} className="hover:bg-mist">
                      <Td>
                        <Link href={`/listings/${listing.id}`} className="font-semibold text-ink hover:text-green">
                          {listing.title}
                        </Link>
                      </Td>
                      <Td>
                        <ListingStatusBadge listing={listing} />
                      </Td>
                      <Td className="text-right tabular">{naira(listing.price)}</Td>
                      <Td className="text-right tabular">{number(listing.viewCount)}</Td>
                      <Td className="text-xs text-ink-muted">{ago(listing.updatedAt)}</Td>
                    </tr>
                  ))}
                </tbody>
              </Table>
            ) : (
              <EmptyState icon={Package} title="No listings" />
            )}
          </Card>
          <Card>
            <CardHeader icon={Flag} title="Reports about this person" />
            {data.reports.length ? (
              <ul className="divide-y divide-border">
                {data.reports.map((report) => (
                  <li key={report.id} className="flex items-start gap-3 px-5 py-3 text-sm">
                    <div className="min-w-0 flex-1">
                      <p className="font-semibold text-ink">
                        {titleCase(report.reason)}
                        {report.listing ? (
                          <>
                            {" · "}
                            <Link href={`/listings/${report.listing.id}`} className="font-normal text-green hover:underline">
                              {report.listing.title}
                            </Link>
                          </>
                        ) : null}
                      </p>
                      {report.details ? <p className="text-ink-muted">“{report.details}”</p> : null}
                      <p className="mt-0.5 text-xs text-ink-subtle">
                        by {report.reporter?.name ?? "deleted user"} · {ago(report.createdAt)}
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
            <CardHeader icon={UserCog} title="Account" />
            <div className="p-5">
              <KeyValue
                items={[
                  { label: "Phone", value: data.phone ? `${data.phone}${data.phoneVerified ? " ✓" : ""}` : "—" },
                  { label: "Email verified", value: data.emailVerified ? "Yes" : "No" },
                  { label: "Area", value: data.area?.name ?? "—" },
                  { label: "Sign-in methods", value: data.providers.map(titleCase).join(", ") || "—" },
                  { label: "Push devices", value: number(data.pushDevices) },
                  { label: "Reports made", value: number(data.stats.reportsMade) },
                ]}
              />
              {data.bio ? <p className="mt-4 text-sm text-ink-muted">{data.bio}</p> : null}
            </div>
          </Card>
          <Card>
            <CardHeader icon={MonitorSmartphone} title="Active sessions" description={`${data.sessions.length} signed-in devices`} />
            {data.sessions.length ? (
              <ul className="divide-y divide-border">
                {data.sessions.map((session, index) => (
                  <li key={index} className="px-5 py-2.5 text-sm">
                    <p className="font-semibold text-ink">{titleCase(session.client)}</p>
                    <p className="text-xs text-ink-muted">
                      Signed in {ago(session.createdAt)} · used {ago(session.lastUsedAt)} · ends {date(session.expiresAt)}
                    </p>
                  </li>
                ))}
              </ul>
            ) : (
              <EmptyState icon={MonitorSmartphone} title="Not signed in anywhere" />
            )}
          </Card>
        </div>
      </div>

      {statusOpen ? <UserStatusDialog user={data} onClose={() => setStatusOpen(false)} /> : null}
      <Dialog
        open={confirm !== null}
        onOpenChange={(open) => !open && setConfirm(null)}
        title={confirm === "signout" ? `Sign ${data.name} out of every device?` : nextRole === "admin" ? `Make ${data.name} an admin?` : `Remove ${data.name}'s admin access?`}
        description={
          confirm === "signout"
            ? "They'll need to sign in again on every phone and browser."
            : nextRole === "admin"
              ? "Admins can see every account and moderate listings and people. They are signed out and get the new access on their next sign-in."
              : "They lose access to this console immediately."
        }
        footer={
          <>
            <Button variant="outline" onClick={() => setConfirm(null)}>
              Cancel
            </Button>
            <Button variant={confirm === "role" && nextRole === "admin" ? "primary" : "danger"} loading={signOut.isPending || role.isPending} onClick={() => void runConfirm()}>
              Confirm
            </Button>
          </>
        }
      />
    </>
  );
}

function Stat({ label, value, warn }: { label: string; value: number; warn?: boolean }) {
  return (
    <Card className="p-4">
      <p className="text-xs font-semibold text-ink-muted">{label}</p>
      <p className={`mt-1 text-2xl font-bold tabular ${warn && value ? "text-danger" : "text-ink"}`}>{number(value)}</p>
    </Card>
  );
}
