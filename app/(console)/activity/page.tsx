import type { Metadata } from "next";
import { PageHeader } from "@/components/layout/shell";
import { ActivityFeed } from "@/components/activity-feed";
import { Card } from "@/components/ui";

export const metadata: Metadata = { title: "Live activity" };

export default function ActivityPage() {
  return (
    <>
      <PageHeader title="Live activity" description="Sign-ups, listings and buyer contacts as they happen. Refreshes every 30 seconds." />
      <Card>
        <ActivityFeed />
      </Card>
    </>
  );
}
