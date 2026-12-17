"use client";

import { Suspense, useEffect, useState } from "react";
import Link from "next/link";
import { Flag, ImageOff, Package, Search } from "lucide-react";
import { errorMessage } from "@/lib/api/client";
import { useCategories, useAreas, useListings } from "@/lib/api/queries";
import { ago, naira, number } from "@/lib/format";
import { useUrlFilters } from "@/lib/use-url-filters";
import { PageHeader } from "@/components/layout/shell";
import { ListingStatusBadge } from "@/components/status";
import { Badge, Card, EmptyState, ErrorBox, Input, Pagination, Select, Skeleton, Table, Tabs, Td, Th } from "@/components/ui";

const STATUSES = [
  { value: "", label: "All" },
  { value: "live", label: "Live" },
  { value: "expiring", label: "Expiring" },
  { value: "expired", label: "Expired" },
  { value: "hidden", label: "Hidden" },
  { value: "removed", label: "Removed" },
  { value: "sold", label: "Sold" },
  { value: "draft", label: "Drafts" },
];

const DEFAULTS = { status: "", q: "", category: "", area: "", sort: "updated", reported: "" };

export default function ListingsPage() {
  return (
    <Suspense>
      <Listings />
    </Suspense>
  );
}

function Listings() {
  const [filters, setFilters] = useUrlFilters(DEFAULTS);
  const [search, setSearch] = useState(filters.q);
  const categories = useCategories();
  const areas = useAreas();
  const listings = useListings({ ...filters, limit: 25 });

  useEffect(() => {
    const handle = setTimeout(() => {
      if (search !== filters.q) setFilters({ q: search });
    }, 350);
    return () => clearTimeout(handle);
  }, [search, filters.q, setFilters]);

  const items = listings.data?.items ?? [];
  const meta = listings.data?.meta;

  return (
    <>
      <PageHeader title="Listings" description="Every listing on theclutter. Open one to see its full timeline, reports and buyer contacts." />
      <Card>
        <div className="flex flex-col gap-3 border-b border-border p-4">
          <Tabs items={STATUSES} value={filters.status} onChange={(status) => setFilters({ status })} />
          <div className="grid gap-2 sm:grid-cols-2 xl:grid-cols-[1fr_200px_200px_180px_auto]">
            <div className="relative">
              <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-ink-subtle" />
              <Input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Search title or description" className="pl-9" />
            </div>
            <Select value={filters.category} onChange={(event) => setFilters({ category: event.target.value })} aria-label="Category">
              <option value="">All categories</option>
              {categories.data?.map((category) => (
                <option key={category.id} value={category.id}>
                  {category.name}
                </option>
              ))}
            </Select>
            <Select value={filters.area} onChange={(event) => setFilters({ area: event.target.value })} aria-label="Area">
              <option value="">All areas</option>
              {areas.data?.map((area) => (
                <option key={area.id} value={area.id}>
                  {area.name}
                </option>
              ))}
            </Select>
            <Select value={filters.sort} onChange={(event) => setFilters({ sort: event.target.value })} aria-label="Sort">
              <option value="updated">Recently updated</option>
              <option value="newest">Newest</option>
              <option value="expiring">Expiring soonest</option>
              <option value="reports">Most reported</option>
              <option value="views">Most viewed</option>
              <option value="contacts">Most contacted</option>
              <option value="price_desc">Highest price</option>
            </Select>
            <label className="flex h-10 cursor-pointer items-center gap-2 rounded-md border border-border bg-surface px-3 text-sm font-medium whitespace-nowrap">
              <input type="checkbox" checked={filters.reported === "true"} onChange={(event) => setFilters({ reported: event.target.checked ? "true" : "" })} className="accent-green" />
              Reported only
            </label>
          </div>
        </div>
        {listings.isError ? (
          <div className="p-4">
            <ErrorBox message={errorMessage(listings.error)} onRetry={() => listings.refetch()} />
          </div>
        ) : listings.isLoading ? (
          <div className="flex flex-col gap-2 p-4">
            {Array.from({ length: 8 }, (_, index) => (
              <Skeleton key={index} className="h-14" />
            ))}
          </div>
        ) : !items.length ? (
          <EmptyState icon={Package} title="No listings match" body="Try another status or clear the filters." />
        ) : (
          <Table>
            <thead>
              <tr>
                <Th>Listing</Th>
                <Th>Seller</Th>
                <Th>Status</Th>
                <Th>Freshness</Th>
                <Th className="text-right">Views</Th>
                <Th className="text-right">Contacts</Th>
                <Th>Updated</Th>
              </tr>
            </thead>
            <tbody>
              {items.map((listing) => (
                <tr key={listing.id} className="hover:bg-mist">
                  <Td>
                    <Link href={`/listings/${listing.id}`} className="flex items-center gap-3">
                      <span className="grid size-11 shrink-0 place-items-center overflow-hidden rounded-md bg-muted">
                        {listing.images[0] ? (
                          // eslint-disable-next-line @next/next/no-img-element -- photos from several hosts
                          <img src={listing.images[0].url} alt="" className="size-full object-cover" />
                        ) : (
                          <ImageOff className="size-4 text-ink-subtle" />
                        )}
                      </span>
                      <span className="min-w-0">
                        <span className="block max-w-xs truncate font-semibold text-ink">{listing.title}</span>
                        <span className="text-xs text-ink-muted">
                          {naira(listing.price)} · {listing.category?.name ?? "—"} · {listing.area?.name ?? "—"}
                        </span>
                      </span>
                    </Link>
                  </Td>
                  <Td>
                    {listing.seller ? (
                      <Link href={`/users/${listing.sellerId}`} className="text-ink hover:text-green hover:underline">
                        {listing.seller.name}
                      </Link>
                    ) : (
                      "—"
                    )}
                  </Td>
                  <Td>
                    <div className="flex flex-col items-start gap-1">
                      <ListingStatusBadge listing={listing} />
                      {listing.openReportCount ? (
                        <Badge tone="danger" icon={Flag}>
                          {listing.openReportCount} open
                        </Badge>
                      ) : null}
                    </div>
                  </Td>
                  <Td className="text-xs text-ink-muted">{listing.status === "active" ? (listing.freshness?.label ?? "—") : listing.lastConfirmedAt ? `Last confirmed ${ago(listing.lastConfirmedAt)}` : "—"}</Td>
                  <Td className="text-right tabular">{number(listing.viewCount)}</Td>
                  <Td className="text-right tabular">{number(listing.contactCount)}</Td>
                  <Td className="text-xs whitespace-nowrap text-ink-muted">{ago(listing.updatedAt)}</Td>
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
