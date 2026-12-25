import React from 'react';
import {
  Activity,
  ArrowUpRight,
  BarChart3,
  CheckCircle2,
  Flame,
  Layers,
  Users,
} from 'lucide-react';
import {
  ASSIGNEES,
  ASSIGNEE_ROLES,
  CATEGORIES,
  PRIORITIES,
  PRIORITY_LABELS,
  STATUSES,
  STATUS_LABELS,
} from '../../domain/types';
import type { Category, Priority, Status } from '../../domain/types';
import { useIssueStore } from '../../store/useIssueStore';
import { Avatar } from '../ui/Avatar';
import { CategoryBadge } from '../ui/CategoryBadge';
import { PriorityIcon } from '../ui/PriorityIcon';

const STATUS_BAR_COLORS: Record<Status, string> = {
  backlog: 'bg-slate-400 dark:bg-slate-500',
  in_progress: 'bg-indigo-500',
  in_review: 'bg-amber-500',
  done: 'bg-emerald-500',
};

const PRIORITY_STROKE_HEX: Record<Priority, string> = {
  P0: '#DC2626',
  P1: '#D97706',
  P2: '#4F46E5',
  P3: '#64748B',
};

const CATEGORY_BAR_COLORS: Record<Category, string> = {
  Frontend: 'bg-indigo-500',
  Infra: 'bg-sky-500',
  API: 'bg-emerald-500',
  Design: 'bg-violet-500',
  Security: 'bg-rose-500',
};

export const WorkspaceInsightsView: React.FC = () => {
  const workspaceStats = useIssueStore((s) => s.workspaceStats);
  const lastWorkerDurationMs = useIssueStore((s) => s.lastWorkerDurationMs);
  const navigateToFilteredWorkboard = useIssueStore((s) => s.navigateToFilteredWorkboard);
  const setCurrentUser = useIssueStore((s) => s.setCurrentUser);
  const setActivePage = useIssueStore((s) => s.setActivePage);

  const total = workspaceStats.totalIssues;
  const doneCount = workspaceStats.byStatus.done;
  const wipCount = workspaceStats.byStatus.in_progress + workspaceStats.byStatus.in_review;
  const completionPct = total > 0 ? (doneCount / total) * 100 : 0;
  const wipPct = total > 0 ? (wipCount / total) * 100 : 0;
  const p0ExposurePct = total > 0 ? (workspaceStats.openP0Count / total) * 100 : 0;

  // Compute SVG Donut segments for Priority distribution
  const radius = 52;
  const circumference = 2 * Math.PI * radius;
  let cumulativeOffset = 0;
  const donutArcs = PRIORITIES.map((priority) => {
    const count = workspaceStats.byPriority[priority];
    const fraction = total > 0 ? count / total : 0;
    const length = fraction * circumference;
    const arc = {
      priority,
      count,
      pct: (fraction * 100).toFixed(1),
      strokeDasharray: `${length} ${Math.max(0, circumference - length)}`,
      strokeDashoffset: -cumulativeOffset,
      color: PRIORITY_STROKE_HEX[priority],
    };
    cumulativeOffset += length;
    return arc;
  });

  const maxCategoryCount = Math.max(
    1,
    ...CATEGORIES.map((c) => workspaceStats.byCategory[c]),
  );

  return (
    <section
      aria-label="Workspace Executive Insights"
      data-testid="workspace-insights-view"
      className="page-enter cadence-scroll flex-1 overflow-y-auto bg-canvas p-3.5 sm:p-6"
    >
      <div className="mx-auto flex w-full max-w-[1280px] flex-col gap-6">
        {/* Page Header */}
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <div className="flex items-center gap-2">
              <BarChart3 className="h-4 w-4 text-accent" strokeWidth={2} />
              <h1 className="text-[18px] font-semibold tracking-tight text-primary">
                Executive Workspace Insights
              </h1>
            </div>
            <p className="mt-0.5 text-[12.5px] text-secondary">
              Real-time off-main-thread telemetry aggregated across{' '}
              <span className="font-mono font-medium text-primary">
                {total.toLocaleString()}
              </span>{' '}
              issues in{' '}
              <span className="font-mono font-medium text-primary">
                {lastWorkerDurationMs}ms
              </span>
            </p>
          </div>
          <span className="rounded-lg border border-hairline bg-surface px-3 py-1.5 font-mono text-[11px] text-secondary shadow-card">
            Click any metric bar or engineer to drill down
          </span>
        </div>

        {/* Top 4 Executive KPI Cards */}
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <div className="elevated-card rounded-xl border border-hairline bg-surface p-4">
            <div className="flex items-center justify-between text-[11.5px] font-medium text-muted">
              <span>Total Tracked Issues</span>
              <Layers className="h-4 w-4 text-accent" strokeWidth={1.75} />
            </div>
            <div className="mt-2 font-mono text-[22px] font-semibold tracking-tight text-primary">
              {total.toLocaleString()}
            </div>
            <div className="mt-1 text-[11.5px] text-secondary">
              Persisted in local IndexedDB
            </div>
          </div>

          <div className="elevated-card rounded-xl border border-hairline bg-surface p-4">
            <div className="flex items-center justify-between text-[11.5px] font-medium text-muted">
              <span>Release Completion Rate</span>
              <CheckCircle2 className="h-4 w-4 text-emerald-500" strokeWidth={1.75} />
            </div>
            <div className="mt-2 font-mono text-[22px] font-semibold tracking-tight text-emerald-600 dark:text-emerald-400">
              {completionPct.toFixed(1)}%
            </div>
            <div className="mt-1 text-[11.5px] text-secondary">
              {doneCount.toLocaleString()} issues shipped to production
            </div>
          </div>

          <div className="elevated-card rounded-xl border border-hairline bg-surface p-4">
            <div className="flex items-center justify-between text-[11.5px] font-medium text-muted">
              <span>Active Engineering WIP</span>
              <Activity className="h-4 w-4 text-indigo-500" strokeWidth={1.75} />
            </div>
            <div className="mt-2 font-mono text-[22px] font-semibold tracking-tight text-primary">
              {wipCount.toLocaleString()}
            </div>
            <div className="mt-1 text-[11.5px] text-secondary">
              {wipPct.toFixed(1)}% currently in build or review
            </div>
          </div>

          <div className="elevated-card rounded-xl border border-hairline bg-surface p-4">
            <div className="flex items-center justify-between text-[11.5px] font-medium text-muted">
              <span>Unresolved P0 Exposure</span>
              <Flame className="h-4 w-4 text-priority-p0" strokeWidth={1.75} />
            </div>
            <div className="mt-2 font-mono text-[22px] font-semibold tracking-tight text-priority-p0">
              {workspaceStats.openP0Count.toLocaleString()}
            </div>
            <div className="mt-1 text-[11.5px] text-secondary">
              {p0ExposurePct.toFixed(2)}% of total workspace scope
            </div>
          </div>
        </div>

        {/* Middle Row: Pipeline Distribution + SVG Priority Donut */}
        <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
          {/* Workflow Pipeline Breakdown (7 cols) */}
          <div className="elevated-card flex flex-col justify-between rounded-2xl border border-hairline bg-surface p-5 lg:col-span-7">
            <div>
              <h2 className="text-[14px] font-semibold text-primary">
                Workflow Pipeline Distribution
              </h2>
              <p className="mt-0.5 text-[12px] text-secondary">
                Proportional flow across all 4 lifecycle stages — click any stage to inspect
                on Workboard
              </p>

              {/* Multi-Segment Stacked Pipeline Bar */}
              <div className="mt-5 flex h-3.5 w-full overflow-hidden rounded-full bg-track p-0.5 gap-0.5">
                {STATUSES.map((status) => {
                  const count = workspaceStats.byStatus[status];
                  const widthPct = total > 0 ? (count / total) * 100 : 0;
                  return (
                    <div
                      key={status}
                      title={`${STATUS_LABELS[status]}: ${count.toLocaleString()}`}
                      className={`h-full first:rounded-l-full last:rounded-r-full transition-all duration-300 ${STATUS_BAR_COLORS[status]}`}
                      style={{ width: `${widthPct}%` }}
                    />
                  );
                })}
              </div>
            </div>

            <div className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-4">
              {STATUSES.map((status) => {
                const count = workspaceStats.byStatus[status];
                const share = total > 0 ? ((count / total) * 100).toFixed(1) : '0.0';
                return (
                  <button
                    key={status}
                    type="button"
                    onClick={() => {
                      void navigateToFilteredWorkboard({
                        query: `status:${status}`,
                      });
                    }}
                    className="calm-transition group rounded-xl border border-hairline bg-canvas p-3 text-left hover:border-accent"
                  >
                    <div className="flex items-center justify-between">
                      <span className="flex items-center gap-1.5 text-[11.5px] font-medium text-secondary">
                        <span
                          className={`h-2 w-2 rounded-full ${STATUS_BAR_COLORS[status]}`}
                        />
                        <span>{STATUS_LABELS[status]}</span>
                      </span>
                      <ArrowUpRight
                        className="h-3 w-3 text-muted opacity-0 transition-opacity group-hover:opacity-100"
                        strokeWidth={1.75}
                      />
                    </div>
                    <div className="mt-1.5 font-mono text-[16px] font-semibold text-primary">
                      {count.toLocaleString()}
                    </div>
                    <div className="font-mono text-[10.5px] text-muted">{share}%</div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Priority Severity Donut Chart (5 cols) */}
          <div className="elevated-card flex flex-col justify-between rounded-2xl border border-hairline bg-surface p-5 lg:col-span-5">
            <div>
              <h2 className="text-[14px] font-semibold text-primary">
                Priority Severity Matrix
              </h2>
              <p className="mt-0.5 text-[12px] text-secondary">
                Distribution from P0 Urgent blockers to P3 Low backlog items
              </p>
            </div>

            <div className="mt-4 flex flex-col items-center gap-6 sm:flex-row">
              {/* Crisp Hand-Crafted SVG Donut */}
              <div className="relative flex h-[136px] w-[136px] shrink-0 items-center justify-center">
                <svg
                  viewBox="0 0 128 128"
                  className="h-full w-full -rotate-90"
                  aria-label="Priority severity distribution chart"
                >
                  <circle
                    cx="64"
                    cy="64"
                    r={radius}
                    fill="none"
                    stroke="var(--bg-track)"
                    strokeWidth="14"
                  />
                  {donutArcs.map((arc) => (
                    <circle
                      key={arc.priority}
                      cx="64"
                      cy="64"
                      r={radius}
                      fill="none"
                      stroke={arc.color}
                      strokeWidth="14"
                      strokeDasharray={arc.strokeDasharray}
                      strokeDashoffset={arc.strokeDashoffset}
                    />
                  ))}
                </svg>
                <div className="absolute flex flex-col items-center text-center">
                  <span className="font-mono text-[14px] font-semibold text-primary">
                    {(total / 1000).toFixed(0)}k
                  </span>
                  <span className="text-[10px] text-muted">Issues</span>
                </div>
              </div>

              <div className="flex w-full flex-1 flex-col gap-2">
                {donutArcs.map((arc) => (
                  <button
                    key={arc.priority}
                    type="button"
                    onClick={() => {
                      void navigateToFilteredWorkboard({
                        priorities: [arc.priority],
                      });
                    }}
                    className="calm-transition flex items-center justify-between rounded-lg border border-hairline bg-canvas px-3 py-1.5 text-left hover:border-accent"
                  >
                    <span className="flex items-center gap-2 text-[12px] font-medium text-primary">
                      <PriorityIcon priority={arc.priority} />
                      <span>{PRIORITY_LABELS[arc.priority]}</span>
                    </span>
                    <span className="font-mono text-[11px] text-secondary">
                      {arc.count.toLocaleString()}{' '}
                      <span className="text-muted">({arc.pct}%)</span>
                    </span>
                  </button>
                ))}
              </div>
            </div>
          </div>
        </div>

        {/* Domain Load + 10-Engineer Workload Balance Table */}
        <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
          {/* Domain Architecture Load (4 cols) */}
          <div className="elevated-card flex flex-col gap-4 rounded-2xl border border-hairline bg-surface p-5 lg:col-span-4">
            <div>
              <h2 className="text-[14px] font-semibold text-primary">
                Engineering Domain Load
              </h2>
              <p className="mt-0.5 text-[12px] text-secondary">
                Ticket volume by systems architecture area
              </p>
            </div>

            <div className="flex flex-col gap-3">
              {CATEGORIES.map((category) => {
                const count = workspaceStats.byCategory[category];
                const relWidth = (count / maxCategoryCount) * 100;
                const totalShare = total > 0 ? ((count / total) * 100).toFixed(1) : '0.0';
                return (
                  <button
                    key={category}
                    type="button"
                    onClick={() => {
                      void navigateToFilteredWorkboard({
                        categories: [category],
                      });
                    }}
                    className="calm-transition group flex flex-col gap-1.5 rounded-xl border border-hairline bg-canvas p-3 text-left hover:border-accent"
                  >
                    <div className="flex items-center justify-between">
                      <CategoryBadge category={category} />
                      <span className="font-mono text-[11.5px] font-medium text-primary">
                        {count.toLocaleString()}{' '}
                        <span className="text-muted">({totalShare}%)</span>
                      </span>
                    </div>
                    <div className="h-1.5 w-full overflow-hidden rounded-full bg-track">
                      <div
                        className={`h-full rounded-full transition-all duration-300 ${CATEGORY_BAR_COLORS[category]}`}
                        style={{ width: `${relWidth}%` }}
                      />
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* 10-Engineer Team Capacity & Delivery Matrix (8 cols) */}
          <div className="elevated-card flex flex-col rounded-2xl border border-hairline bg-surface p-5 lg:col-span-8">
            <div className="flex items-center justify-between pb-4">
              <div>
                <div className="flex items-center gap-2">
                  <Users className="h-4 w-4 text-accent" strokeWidth={1.75} />
                  <h2 className="text-[14px] font-semibold text-primary">
                    Team Capacity & Delivery Leaderboard
                  </h2>
                </div>
                <p className="mt-0.5 text-[12px] text-secondary">
                  Select any engineer to switch active persona and inspect their assigned
                  queue
                </p>
              </div>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full border-collapse text-left text-[12.5px]">
                <thead>
                  <tr className="border-b border-hairline text-[10.5px] font-semibold uppercase tracking-wider text-muted">
                    <th className="pb-2.5 pr-3">Engineer</th>
                    <th className="pb-2.5 px-3 text-right">Assigned</th>
                    <th className="pb-2.5 px-3 text-right">Open P0/P1</th>
                    <th className="pb-2.5 px-3">Pipeline Mix</th>
                    <th className="pb-2.5 pl-3 text-right">Inspect</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-hairline">
                  {ASSIGNEES.map((engineer) => {
                    const row = workspaceStats.byAssignee[engineer];
                    if (!row) return null;
                    const t = Math.max(1, row.total);
                    return (
                      <tr key={engineer} className="calm-transition hover:bg-track/50">
                        <td className="py-2.5 pr-3">
                          <div className="flex items-center gap-2.5">
                            <Avatar name={engineer} size="sm" />
                            <div>
                              <div className="font-medium text-primary">{engineer}</div>
                              <div className="text-[10.5px] text-muted">
                                {ASSIGNEE_ROLES[engineer]}
                              </div>
                            </div>
                          </div>
                        </td>
                        <td className="px-3 py-2.5 text-right font-mono text-[12px] font-medium text-primary">
                          {row.total.toLocaleString()}
                        </td>
                        <td className="px-3 py-2.5 text-right font-mono text-[12px] text-priority-p0">
                          {(row.p0Count + row.p1Count).toLocaleString()}
                        </td>
                        <td className="px-3 py-2.5">
                          <div className="flex h-2 w-32 overflow-hidden rounded-full bg-track">
                            <div
                              className="bg-slate-400"
                              style={{ width: `${(row.backlog / t) * 100}%` }}
                            />
                            <div
                              className="bg-indigo-500"
                              style={{ width: `${(row.inProgress / t) * 100}%` }}
                            />
                            <div
                              className="bg-amber-500"
                              style={{ width: `${(row.inReview / t) * 100}%` }}
                            />
                            <div
                              className="bg-emerald-500"
                              style={{ width: `${(row.done / t) * 100}%` }}
                            />
                          </div>
                        </td>
                        <td className="py-2.5 pl-3 text-right">
                          <button
                            type="button"
                            onClick={() => {
                              setCurrentUser(engineer);
                              setActivePage('my_issues');
                            }}
                            className="calm-transition inline-flex items-center gap-1 rounded-md border border-hairline bg-canvas px-2 py-1 text-[11px] font-medium text-secondary hover:border-accent hover:text-accent"
                          >
                            <span>Queue</span>
                            <ArrowUpRight className="h-3 w-3" strokeWidth={1.75} />
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};
