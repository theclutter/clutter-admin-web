"use client";

import { Suspense, useEffect, useState } from "react";
import Link from "next/link";
import { BadgeCheck, Flag, Search, Users } from "lucide-react";
import { errorMessage } from "@/lib/api/client";
import { useUsers } from "@/lib/api/queries";
import { ago, date, number } from "@/lib/format";
import { useUrlFilters } from "@/lib/use-url-filters";
import { PageHeader } from "@/components/layout/shell";
import { UserStatusBadge } from "@/components/status";
import { Avatar, Badge, Card, EmptyState, ErrorBox, Input, Pagination, Select, Skeleton, Table, Tabs, Td, Th } from "@/components/ui";

const STATUSES = [
  { value: "", label: "All" },
  { value: "active", label: "Active" },
  { value: "suspended", label: "Suspended" },
  { value: "banned", label: "Banned" },
];
const DEFAULTS = { status: "", q: "", role: "", verified: "", sort: "newest" };

export default function UsersPage() {
  return (
    <Suspense>
      <UsersList />
    </Suspense>
  );
}

function UsersList() {
  const [filters, setFilters] = useUrlFilters(DEFAULTS);
  const [search, setSearch] = useState(filters.q);
  const users = useUsers({ ...filters, limit: 25 });

  useEffect(() => {
    const handle = setTimeout(() => {
      if (search !== filters.q) setFilters({ q: search });
    }, 350);
    return () => clearTimeout(handle);
  }, [search, filters.q, setFilters]);

  const items = users.data?.items ?? [];
  const meta = users.data?.meta;

  return (
    <>
      <PageHeader title="Users" description="Buyers and sellers. Open someone to see their listings, reports, sessions and history." />
      <Card>
        <div className="flex flex-col gap-3 border-b border-border p-4">
          <Tabs items={STATUSES} value={filters.status} onChange={(status) => setFilters({ status })} />
          <div className="grid gap-2 sm:grid-cols-2 xl:grid-cols-[1fr_170px_190px_180px]">
            <div className="relative">
              <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-ink-subtle" />
              <Input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Search name, email or phone" className="pl-9" />
            </div>
            <Select value={filters.role} onChange={(event) => setFilters({ role: event.target.value })} aria-label="Role">
              <option value="">All roles</option>
              <option value="user">Users</option>
              <option value="admin">Admins</option>
            </Select>
            <Select value={filters.verified} onChange={(event) => setFilters({ verified: event.target.value })} aria-label="Phone">
              <option value="">Any phone status</option>
              <option value="true">Phone verified</option>
              <option value="false">Phone not verified</option>
            </Select>
            <Select value={filters.sort} onChange={(event) => setFilters({ sort: event.target.value })} aria-label="Sort">
              <option value="newest">Newest first</option>
              <option value="oldest">Oldest first</option>
              <option value="active">Recently active</option>
              <option value="name">Name A–Z</option>
            </Select>
          </div>
        </div>
        {users.isError ? (
          <div className="p-4">
            <ErrorBox message={errorMessage(users.error)} onRetry={() => users.refetch()} />
          </div>
        ) : users.isLoading ? (
          <div className="flex flex-col gap-2 p-4">
            {Array.from({ length: 8 }, (_, index) => (
              <Skeleton key={index} className="h-12" />
            ))}
          </div>
        ) : !items.length ? (
          <EmptyState icon={Users} title="No one matches" body="Try another filter or search." />
        ) : (
          <Table>
            <thead>
              <tr>
                <Th>Person</Th>
                <Th>Phone</Th>
                <Th>Status</Th>
                <Th className="text-right">Live / total listings</Th>
                <Th className="text-right">Reports</Th>
                <Th>Joined</Th>
                <Th>Last active</Th>
              </tr>
            </thead>
            <tbody>
              {items.map((user) => (
                <tr key={user.id} className="hover:bg-mist">
                  <Td>
                    <Link href={`/users/${user.id}`} className="flex items-center gap-3">
                      <Avatar name={user.name} src={user.avatarUrl} />
                      <span className="min-w-0">
                        <span className="flex items-center gap-1.5 font-semibold text-ink">
                          <span className="max-w-56 truncate">{user.name}</span>
                          {user.role === "admin" ? <Badge tone="dark">Admin</Badge> : null}
                        </span>
                        <span className="block max-w-64 truncate text-xs text-ink-muted">{user.email}</span>
                      </span>
                    </Link>
                  </Td>
                  <Td className="text-xs whitespace-nowrap">
                    {user.phone ? (
                      <span className="inline-flex items-center gap-1">
                        {user.phone}
                        {user.phoneVerified ? <BadgeCheck className="size-3.5 text-success" aria-label="Verified" /> : null}
                      </span>
                    ) : (
                      <span className="text-ink-subtle">—</span>
                    )}
                  </Td>
                  <Td>
                    <UserStatusBadge status={user.status} />
                  </Td>
                  <Td className="text-right tabular">
                    {number(user.liveListings)} / {number(user.totalListings)}
                  </Td>
                  <Td className="text-right">
                    {user.openReports ? (
                      <Badge tone="danger" icon={Flag}>
                        {user.openReports}
                      </Badge>
                    ) : (
                      <span className="text-ink-subtle">0</span>
                    )}
                  </Td>
                  <Td className="text-xs whitespace-nowrap text-ink-muted">{date(user.createdAt)}</Td>
                  <Td className="text-xs whitespace-nowrap text-ink-muted">{ago(user.lastActiveAt)}</Td>
                </tr>
              ))}
            </tbody>
          </Table>
        )}
        {meta ? <Pagination page={meta.page} totalPages={meta.totalPages} total={meta.total} onPage={(page) => setFilters({ page: String(page) })} /> : null}
      </Card>
    </>
  );
}
