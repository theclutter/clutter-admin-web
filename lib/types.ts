/** Shapes returned by the theclutter admin API. Money is in kobo. */

export type ListingStatus = "draft" | "active" | "expired" | "sold" | "hidden" | "removed" | "deleted";
export type UserStatus = "active" | "suspended" | "banned";
export type UserRole = "user" | "admin";

export type Freshness = { state: "fresh" | "expiring" | "expired"; daysSinceConfirmed: number; hoursLeft: number; canConfirm: boolean; label: string };
export type Ref = { id: string; name: string };

export type Listing = {
  id: string;
  title: string;
  description: string;
  price: number;
  negotiable: boolean;
  condition: string;
  conditionLabel: string;
  images: { url: string; publicId: string }[];
  category: { id: string; name: string; slug: string; icon: string } | null;
  area: { id: string; name: string; city: string } | null;
  seller: { id: string; name: string; avatarUrl: string | null; phoneVerified: boolean; memberSince: string | null } | null;
  sellerId: string;
  status: ListingStatus;
  publishedAt: string | null;
  lastConfirmedAt: string | null;
  expiresAt: string | null;
  freshness: Freshness | null;
  saveCount: number;
  viewCount: number;
  contactCount: number;
  confirmCount: number;
  openReportCount: number;
  moderationReason: string | null;
  soldAt: string | null;
  createdAt: string;
  updatedAt: string;
};

export type ListingDetail = Listing & {
  sellerEmail: string | null;
  timeline: { id: string; type: string; at: string; note: string | null; actor: (Ref & { role: UserRole }) | null }[];
  reports: { id: string; reason: string; details: string | null; status: string; resolution: string | null; createdAt: string; reporter: (Ref & { email: string }) | null }[];
  contacts: { id: string; channel: "whatsapp" | "call" | "in_app"; message: string | null; at: string; buyer: (Ref & { email: string }) | null }[];
};

export type UserRow = {
  id: string;
  name: string;
  email: string;
  phone: string | null;
  phoneVerified: boolean;
  role: UserRole;
  status: UserStatus;
  avatarUrl: string | null;
  suspendedUntil: string | null;
  strikes: number;
  providers: string[];
  createdAt: string;
  lastActiveAt: string | null;
  liveListings: number;
  totalListings: number;
  openReports: number;
};

export type UserDetail = {
  id: string;
  name: string;
  email: string;
  role: UserRole;
  status: UserStatus;
  statusReason: string | null;
  suspendedUntil: string | null;
  phone: string | null;
  phoneVerified: boolean;
  avatarUrl: string | null;
  bio: string | null;
  area: { id: string; name: string; city: string } | null;
  providers: string[];
  createdAt: string;
  deletedAt: string | null;
  lastActiveAt: string | null;
  emailVerified: boolean;
  strikes: number;
  sessions: { client: string; createdAt: string; lastUsedAt: string | null; expiresAt: string }[];
  pushDevices: number;
  stats: { liveListings: number; byStatus: Record<string, number>; reportsAgainst: number; reportsMade: number; contactsMade: number; contactsReceived: number };
  listings: Listing[];
  reports: { id: string; reason: string; status: string; details: string | null; createdAt: string; reporter: Ref | null; listing: { id: string; title: string } | null }[];
};

export type Report = {
  id: string;
  targetType: "listing" | "user";
  reason: string;
  reasonLabel: string;
  details: string | null;
  status: "open" | "resolved" | "dismissed";
  resolution: string | null;
  resolutionNote: string | null;
  createdAt: string;
  resolvedAt: string | null;
  reporter: (Ref & { email: string }) | null;
  reportedUser: (Ref & { email: string; status: UserStatus }) | null;
  listing: { id: string; title: string; status: ListingStatus; image: string | null; openReportCount: number } | null;
  resolvedBy: Ref | null;
};

export type Dashboard = {
  period: { days: number; since: string; until: string };
  users: { total: number; new: number; phoneVerified: number; active: number; restricted: number };
  sellers: { active: number };
  listings: { live: number; expiringSoon: number; draft: number; expired: number; sold: number; hidden: number; removed: number; publishedInPeriod: number; everPublished: number; soldInPeriod: number };
  freshness: { confirmedInTime: number; renewed: number; expired: number; remindersSent: number; rate: number | null };
  engagement: { contacts: number; contactsByChannel: Record<string, number>; unavailableReports: number; unavailableRate: number | null };
  moderation: { openReports: number; hidden: number };
  targets: {
    registeredUsers: number;
    activeSellers: number;
    publishedListings: number;
    freshnessRate: number;
    unavailableComplaintRate: number;
    progress: { registeredUsers: number | null; activeSellers: number | null; publishedListings: number | null };
  };
  series: { date: string; signups: number; published: number; contacts: number; expired: number; confirmed: number }[];
  byCategory: { id: string; name: string; count: number }[];
  byArea: { id: string; name: string; count: number }[];
};

export type ActivityItem = { kind: string; at: string; listingId?: string | null; userId?: string; title?: string; actor: string | null; automatic?: boolean };

export type Category = { id: string; name: string; slug: string; icon: string; sortOrder: number; isActive: boolean; liveListings: number; totalListings: number };
export type Area = { id: string; name: string; slug: string; city: string; state: string; sortOrder: number; isActive: boolean; liveListings: number; totalListings: number };

export type AuditEntry = { id: string; action: string; targetType: string; targetId: string | null; summary: string; details: unknown; at: string; actor: (Ref & { email: string }) | null };

export type JobRunSummary = { at: string; ok: boolean | null; durationMs: number | null; result: Record<string, unknown> | null; error: string | null; trigger: string };
export type SystemStatus = {
  api: { uptimeSeconds: number; node: string; environment: string; startedAt: string };
  database: { connected: boolean; name: string };
  jobs: { job: string; lastRun: JobRunSummary | null; lastSuccessAt: string | null; failuresLast24h: number }[];
  recentRuns: (JobRunSummary & { id: string; job: string })[];
  freshnessEngine: { schedule: string; awaitingExpiry: number };
  config: Record<string, string | number | boolean>;
};

export type Me = { id: string; name: string; email: string; role: UserRole; avatarUrl: string | null };
