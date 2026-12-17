"use client";

import { toast } from "sonner";
import { AlertTriangle, CheckCircle2, Cog, Database, Play, Server, Timer, XCircle } from "lucide-react";
import { errorMessage } from "@/lib/api/client";
import { runJob, useAdminAction, useSystem } from "@/lib/api/queries";
import { ago, dateTime, duration, titleCase } from "@/lib/format";
import { PageHeader } from "@/components/layout/shell";
import { Badge, Button, Card, CardHeader, ErrorBox, Skeleton, Table, Td, Th } from "@/components/ui";

const JOB_INFO: Record<string, string> = {
  "freshness-sweep": "Sends day-6 reminders and expires listings not confirmed within 7 days.",
  cleanup: "Clears old one-time codes and finished job history.",
};

export default function SystemPage() {
  const system = useSystem();
  const run = useAdminAction((job: string) => runJob(job), [["system"], ["listings"]]);

  async function trigger(job: string) {
    try {
      const result = await run.mutateAsync(job);
      toast.success(`${titleCase(job)} finished`, { description: JSON.stringify(result.result) });
    } catch (error) {
      toast.error(errorMessage(error));
    }
  }

  if (system.isError) return <ErrorBox message={errorMessage(system.error)} onRetry={() => system.refetch()} />;
  if (!system.data) return <Skeleton className="h-[600px]" />;
  const data = system.data;

  return (
    <>
      <PageHeader title="System health" description="The API, database and the background jobs that keep listings fresh. Refreshes every 30 seconds." />
      <div className="mb-6 grid gap-4 md:grid-cols-3">
        <Card className="flex items-center gap-4 p-5">
          <span className="grid size-10 place-items-center rounded-lg bg-mint text-forest">
            <Server className="size-5" />
          </span>
          <div>
            <p className="text-xs font-semibold text-ink-muted">API</p>
            <p className="font-bold text-ink">
              Up {duration(data.api.uptimeSeconds)} · {data.api.environment}
            </p>
            <p className="text-xs text-ink-muted">Node {data.api.node}</p>
          </div>
        </Card>
        <Card className="flex items-center gap-4 p-5">
          <span className={`grid size-10 place-items-center rounded-lg ${data.database.connected ? "bg-mint text-forest" : "bg-danger-soft text-danger"}`}>
            <Database className="size-5" />
          </span>
          <div>
            <p className="text-xs font-semibold text-ink-muted">Database</p>
            <p className="font-bold text-ink">{data.database.connected ? "Connected" : "Disconnected"}</p>
            <p className="text-xs text-ink-muted">{data.database.name}</p>
          </div>
        </Card>
        <Card className="flex items-center gap-4 p-5">
          <span className={`grid size-10 place-items-center rounded-lg ${data.freshnessEngine.awaitingExpiry ? "bg-warning-soft text-warning" : "bg-mint text-forest"}`}>
            <Timer className="size-5" />
          </span>
          <div>
            <p className="text-xs font-semibold text-ink-muted">Freshness engine</p>
            <p className="font-bold text-ink">{data.freshnessEngine.awaitingExpiry} awaiting expiry</p>
            <p className="text-xs text-ink-muted">Runs on “{data.freshnessEngine.schedule}” (Lagos time)</p>
          </div>
        </Card>
      </div>

      <div className="grid gap-6 xl:grid-cols-3">
        <div className="flex flex-col gap-6 xl:col-span-2">
          <Card>
            <CardHeader icon={Timer} title="Background jobs" description="Each run is recorded; you can also run a job now." />
            <div className="divide-y divide-border">
              {data.jobs.map((job) => (
                <div key={job.job} className="flex flex-col gap-3 px-5 py-4 md:flex-row md:items-center">
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2">
                      <p className="font-semibold text-ink">{titleCase(job.job)}</p>
                      {job.lastRun === null ? (
                        <Badge>Never run</Badge>
                      ) : job.lastRun.ok ? (
                        <Badge tone="success" icon={CheckCircle2}>OK</Badge>
                      ) : (
                        <Badge tone="danger" icon={XCircle}>Failed</Badge>
                      )}
                      {job.failuresLast24h ? <Badge tone="warning" icon={AlertTriangle}>{job.failuresLast24h} failures in 24h</Badge> : null}
                    </div>
                    <p className="text-xs text-ink-muted">{JOB_INFO[job.job]}</p>
                    <p className="mt-1 text-xs text-ink-subtle">
                      Last run {ago(job.lastRun?.at)}
                      {job.lastRun?.durationMs != null ? ` in ${job.lastRun.durationMs}ms` : ""} · last success {ago(job.lastSuccessAt)}
                    </p>
                    {job.lastRun?.error ? <p className="mt-1 text-xs text-danger">{job.lastRun.error}</p> : null}
                  </div>
                  <Button variant="outline" icon={Play} loading={run.isPending && run.variables === job.job} disabled={run.isPending} onClick={() => void trigger(job.job)}>
                    Run now
                  </Button>
                </div>
              ))}
            </div>
          </Card>
          <Card>
            <CardHeader title="Recent runs" />
            <Table>
              <thead>
                <tr>
                  <Th>Job</Th>
                  <Th>When</Th>
                  <Th>Trigger</Th>
                  <Th>Result</Th>
                  <Th className="text-right">Duration</Th>
                </tr>
              </thead>
              <tbody>
                {data.recentRuns.map((runEntry) => (
                  <tr key={runEntry.id}>
                    <Td className="font-medium">{titleCase(runEntry.job)}</Td>
                    <Td className="text-xs text-ink-muted">{dateTime(runEntry.at)}</Td>
                    <Td>
                      <Badge tone={runEntry.trigger === "manual" ? "info" : "neutral"}>{runEntry.trigger}</Badge>
                    </Td>
                    <Td className="max-w-sm truncate font-mono text-xs text-ink-muted">{runEntry.ok === false ? <span className="text-danger">{runEntry.error}</span> : runEntry.result ? JSON.stringify(runEntry.result) : "—"}</Td>
                    <Td className="text-right text-xs tabular">{runEntry.durationMs != null ? `${runEntry.durationMs}ms` : "—"}</Td>
                  </tr>
                ))}
              </tbody>
            </Table>
          </Card>
        </div>
        <Card>
          <CardHeader icon={Cog} title="Configuration" description="Read from the API's environment. Secrets are never shown." />
          <dl className="divide-y divide-border">
            {Object.entries(data.config).map(([key, value]) => (
              <div key={key} className="flex items-center justify-between gap-4 px-5 py-2.5 text-sm">
                <dt className="text-ink-muted">{titleCase(key.replace(/([A-Z])/g, " $1"))}</dt>
                <dd className="font-semibold text-ink">{typeof value === "boolean" ? value ? <Badge tone="success">On</Badge> : <Badge>Off</Badge> : String(value)}</dd>
              </div>
            ))}
          </dl>
        </Card>
      </div>
    </>
  );
}
