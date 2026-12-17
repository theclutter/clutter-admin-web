"use client";

import { keepPreviousData, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { apiGet, apiList, apiSend, type Query } from "./client";
import type { ActivityItem, Area, AuditEntry, Category, Dashboard, Listing, ListingDetail, Me, Report, SystemStatus, UserDetail, UserRow } from "@/lib/types";

export const keys = {
  me: ["me"] as const,
  dashboard: (days: number) => ["dashboard", days] as const,
  activity: ["activity"] as const,
  listings: (query: Query) => ["listings", query] as const,
  listing: (id: string) => ["listing", id] as const,
  users: (query: Query) => ["users", query] as const,
  user: (id: string) => ["user", id] as const,
  reports: (query: Query) => ["reports", query] as const,
  reportSummary: ["reports", "summary"] as const,
  categories: ["categories"] as const,
  areas: ["areas"] as const,
  audit: (query: Query) => ["audit", query] as const,
  system: ["system"] as const,
};

export const useMe = () => useQuery({ queryKey: keys.me, queryFn: () => apiGet<Me>("/me"), staleTime: 5 * 60_000 });

export const useDashboard = (days: number) =>
  useQuery({ queryKey: keys.dashboard(days), queryFn: () => apiGet<Dashboard>("/admin/dashboard", { days }), placeholderData: keepPreviousData, refetchInterval: 60_000 });

export const useActivity = () => useQuery({ queryKey: keys.activity, queryFn: () => apiGet<ActivityItem[]>("/admin/dashboard/activity", { limit: 30 }), refetchInterval: 30_000 });

export const useListings = (query: Query) =>
  useQuery({ queryKey: keys.listings(query), queryFn: () => apiList<Listing>("/admin/listings", query), placeholderData: keepPreviousData });

export const useListing = (id: string) => useQuery({ queryKey: keys.listing(id), queryFn: () => apiGet<ListingDetail>(`/admin/listings/${id}`) });

export const useUsers = (query: Query) => useQuery({ queryKey: keys.users(query), queryFn: () => apiList<UserRow>("/admin/users", query), placeholderData: keepPreviousData });

export const useUser = (id: string) => useQuery({ queryKey: keys.user(id), queryFn: () => apiGet<UserDetail>(`/admin/users/${id}`) });

export const useReports = (query: Query) =>
  useQuery({ queryKey: keys.reports(query), queryFn: () => apiList<Report>("/admin/reports", query), placeholderData: keepPreviousData, refetchInterval: 60_000 });

export const useReportSummary = () =>
  useQuery({ queryKey: keys.reportSummary, queryFn: () => apiGet<{ open: number; byReason: Record<string, number> }>("/admin/reports/summary"), refetchInterval: 60_000 });

export const useCategories = () => useQuery({ queryKey: keys.categories, queryFn: () => apiGet<Category[]>("/admin/catalog/categories") });
export const useAreas = () => useQuery({ queryKey: keys.areas, queryFn: () => apiGet<Area[]>("/admin/catalog/areas") });

export const useAudit = (query: Query) => useQuery({ queryKey: keys.audit(query), queryFn: () => apiList<AuditEntry>("/admin/audit", query), placeholderData: keepPreviousData });

export const useSystem = () => useQuery({ queryKey: keys.system, queryFn: () => apiGet<SystemStatus>("/admin/system"), refetchInterval: 30_000 });

/** A mutation that refreshes everything that could have changed with it. */
export function useAdminAction<TInput, TResult = unknown>(fn: (input: TInput) => Promise<TResult>, invalidate: readonly (readonly unknown[])[] = []) {
  const client = useQueryClient();
  return useMutation({
    mutationFn: fn,
    onSuccess: () => {
      for (const key of invalidate) client.invalidateQueries({ queryKey: key });
      client.invalidateQueries({ queryKey: ["dashboard"] });
      client.invalidateQueries({ queryKey: ["audit"] });
    },
  });
}

export const moderateListing = (id: string, action: "hide" | "remove" | "restore", reason?: string) =>
  apiSend<{ id: string; status: string }>("POST", `/admin/listings/${id}/${action}`, action === "restore" ? {} : { reason });

export const setUserStatus = (id: string, input: { status: string; reason: string; until?: string }) => apiSend("PATCH", `/admin/users/${id}/status`, input);
export const setUserRole = (id: string, role: string) => apiSend("PATCH", `/admin/users/${id}/role`, { role });
export const signOutUser = (id: string) => apiSend("POST", `/admin/users/${id}/sign-out`);
export const resolveReport = (id: string, action: string, note?: string) =>
  apiSend<{ resolved: number; action: string; listingStatus: string | null }>("POST", `/admin/reports/${id}/resolve`, { action, ...(note ? { note } : {}) });
export const runJob = (job: string) => apiSend<{ job: string; result: Record<string, unknown> }>("POST", `/admin/jobs/${job}/run`);
export const broadcast = (input: { title: string; body: string; audience: "all" | "sellers" }) => apiSend<{ recipients: number }>("POST", "/admin/broadcast", input);
