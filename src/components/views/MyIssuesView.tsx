import React, { useMemo, useRef, useState } from 'react';
import * as DropdownMenu from '@radix-ui/react-dropdown-menu';
import { useVirtualizer } from '@tanstack/react-virtual';
import {
  ArrowRight,
  Check,
  CheckCircle2,
  ChevronDown,
  Flame,
  Layers,
  Plus,
  Search,
  Timer,
} from 'lucide-react';
import {
  ASSIGNEES,
  ASSIGNEE_ROLES,
  PRIORITY_WEIGHT,
  STATUS_LABELS,
} from '../../domain/types';
import type { Issue, Status } from '../../domain/types';
import { useIssueStore } from '../../store/useIssueStore';
import { Avatar } from '../ui/Avatar';
import { CategoryBadge } from '../ui/CategoryBadge';
import { PriorityIcon } from '../ui/PriorityIcon';

type PersonalTab = 'active' | 'urgent' | 'in_progress' | 'in_review' | 'done' | 'all';

const NEXT_STATUS_ACTION: Record<
  Status,
  { next: Status; label: string; toneClass: string }
> = {
  backlog: {
    next: 'in_progress',
    label: 'Start Work',
    toneClass:
      'border-indigo-500/25 bg-indigo-500/[0.07] text-indigo-700 hover:bg-indigo-500/15 dark:text-indigo-300',
  },
  in_progress: {
    next: 'in_review',
    label: 'Request Review',
    toneClass:
      'border-amber-500/25 bg-amber-500/[0.07] text-amber-700 hover:bg-amber-500/15 dark:text-amber-300',
  },
  in_review: {
    next: 'done',
    label: 'Mark Shipped',
    toneClass:
      'border-emerald-500/25 bg-emerald-500/[0.07] text-emerald-700 hover:bg-emerald-500/15 dark:text-emerald-300',
  },
  done: {
    next: 'in_progress',
    label: 'Reopen',
    toneClass:
      'border-hairline bg-track text-secondary hover:border-hairline-strong hover:text-primary',
  },
};

const DATE_FMT = new Intl.DateTimeFormat('en-US', {
  month: 'short',
  day: 'numeric',
});

export const MyIssuesView: React.FC = () => {
  const currentUser = useIssueStore((s) => s.currentUser);
  const setCurrentUser = useIssueStore((s) => s.setCurrentUser);
  const byId = useIssueStore((s) => s.byId);
  const workspaceStats = useIssueStore((s) => s.workspaceStats);
  const selectIssue = useIssueStore((s) => s.selectIssue);
  const setCreateModalOpen = useIssueStore((s) => s.setCreateModalOpen);
  const updateIssueOptimistic = useIssueStore((s) => s.updateIssueOptimistic);

  const [activeTab, setActiveTab] = useState<PersonalTab>('active');
  const [localSearch, setLocalSearch] = useState<string>('');
  const scrollRef = useRef<HTMLDivElement | null>(null);

  const userStats = workspaceStats.byAssignee[currentUser] ?? {
    assignee: currentUser,
    total: 0,
    backlog: 0,
    inProgress: 0,
    inReview: 0,
    done: 0,
    p0Count: 0,
    p1Count: 0,
  };

  const personalIssues = useMemo(() => {
    const queryLower = localSearch.trim().toLowerCase();
    const results: Issue[] = [];

    for (const key in byId) {
      const issue = byId[key];
      if (!issue || issue.assignee !== currentUser) continue;

      if (activeTab === 'active' && issue.status === 'done') continue;
      if (
        activeTab === 'urgent' &&
        (issue.status === 'done' || (issue.priority !== 'P0' && issue.priority !== 'P1'))
      ) {
        continue;
      }
      if (activeTab === 'in_progress' && issue.status !== 'in_progress') continue;
      if (activeTab === 'in_review' && issue.status !== 'in_review') continue;
      if (activeTab === 'done' && issue.status !== 'done') continue;

      if (
        queryLower.length > 0 &&
        !issue.key.toLowerCase().includes(queryLower) &&
        !issue.title.toLowerCase().includes(queryLower) &&
        !issue.category.toLowerCase().includes(queryLower)
      ) {
        continue;
      }

      results.push(issue);
    }

    results.sort((a, b) => {
      const pDiff = PRIORITY_WEIGHT[a.priority] - PRIORITY_WEIGHT[b.priority];
      if (pDiff !== 0) return pDiff;
      return b.updatedAt - a.updatedAt;
    });

    return results;
  }, [activeTab, byId, currentUser, localSearch]);

  const virtualizer = useVirtualizer({
    count: personalIssues.length,
    getScrollElement: () => scrollRef.current,
    estimateSize: () => 56,
    overscan: 10,
  });

  const completionPct =
    userStats.total > 0 ? ((userStats.done / userStats.total) * 100).toFixed(1) : '0.0';
  const urgentOpen = userStats.p0Count + userStats.p1Count;
  const activeExecution = userStats.inProgress + userStats.inReview;
  const firstName = currentUser.split(' ')[0] ?? currentUser;

  const tabs: { id: PersonalTab; label: string; count: number }[] = [
    { id: 'active', label: 'Active Queue', count: userStats.total - userStats.done },
    { id: 'urgent', label: 'Urgent P0 / P1', count: urgentOpen },
    { id: 'in_progress', label: 'In Progress', count: userStats.inProgress },
    { id: 'in_review', label: 'In Review', count: userStats.inReview },
    { id: 'done', label: 'Completed', count: userStats.done },
    { id: 'all', label: 'All Assigned', count: userStats.total },
  ];

  return (
    <section
      aria-label="My Assigned Issues Workspace"
      data-testid="my-issues-view"
      className="page-enter flex h-full w-full flex-1 flex-col overflow-hidden bg-canvas"
    >
      {/* Top Personal Cockpit Hero Header */}
      <div className="shrink-0 border-b border-hairline bg-surface px-4 py-3.5 sm:px-6 sm:py-4">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3.5">
            <Avatar name={currentUser} size="lg" />
            <div>
              <div className="flex items-center gap-2.5">
                <h1 className="text-[17px] font-semibold tracking-tight text-primary">
                  {currentUser}
                </h1>

                {/* Inline Engineer Switcher right on the page header */}
                <DropdownMenu.Root>
                  <DropdownMenu.Trigger asChild>
                    <button
                      type="button"
                      data-testid="my-issues-user-dropdown"
                      className="calm-transition inline-flex h-7 items-center gap-1.5 rounded-md border border-hairline bg-track/80 px-2.5 text-[11.5px] font-medium text-secondary hover:border-hairline-strong hover:text-primary"
                    >
                      <span>Switch Engineer</span>
                      <ChevronDown className="h-3 w-3 text-muted" strokeWidth={1.75} />
                    </button>
                  </DropdownMenu.Trigger>
                  <DropdownMenu.Portal>
                    <DropdownMenu.Content
                      align="start"
                      sideOffset={6}
                      className="z-50 w-[248px] rounded-xl border border-hairline bg-surface p-1.5 shadow-popover"
                    >
                      {ASSIGNEES.map((engineer) => {
                        const active = engineer === currentUser;
                        const count = workspaceStats.byAssignee[engineer]?.total ?? 0;
                        return (
                          <DropdownMenu.Item
                            key={engineer}
                            onSelect={() => setCurrentUser(engineer)}
                            className="calm-transition flex cursor-pointer select-none items-center justify-between rounded-lg px-2.5 py-1.5 text-[12.5px] text-primary outline-none hover:bg-track focus:bg-track"
                          >
                            <span className="flex items-center gap-2">
                              <Avatar name={engineer} size="sm" />
                              <span className="font-medium">{engineer}</span>
                            </span>
                            <span className="flex items-center gap-1.5">
                              <span className="font-mono text-[10.5px] text-muted">
                                {count.toLocaleString()}
                              </span>
                              {active && (
                                <Check
                                  className="h-3.5 w-3.5 text-accent"
                                  strokeWidth={2}
                                />
                              )}
                            </span>
                          </DropdownMenu.Item>
                        );
                      })}
                    </DropdownMenu.Content>
                  </DropdownMenu.Portal>
                </DropdownMenu.Root>
              </div>
              <p className="mt-0.5 text-[12.5px] text-secondary">
                {ASSIGNEE_ROLES[currentUser] ?? 'Senior Software Engineer'} · Personal
                Engineering Queue & Sprint Execution
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={() =>
              setCreateModalOpen(true, {
                assignee: currentUser,
                status: 'in_progress',
              })
            }
            className="calm-transition inline-flex h-8 items-center gap-1.5 rounded-md bg-accent px-3 text-[12.5px] font-medium text-white hover:bg-accent-hover"
          >
            <Plus className="h-3.5 w-3.5" strokeWidth={2} />
            <span>Assign Issue to {firstName}</span>
          </button>
        </div>

        {/* 4 Personal KPI Summary Cards */}
        <div className="mt-4 grid grid-cols-2 gap-3 lg:grid-cols-4">
          <div className="elevated-card rounded-xl border border-hairline bg-canvas p-3">
            <div className="flex items-center justify-between text-[11px] font-medium text-muted">
              <span>Assigned Scope</span>
              <Layers className="h-3.5 w-3.5 text-accent" strokeWidth={1.75} />
            </div>
            <div className="mt-1 font-mono text-[18px] font-semibold text-primary">
              {userStats.total.toLocaleString()}
            </div>
          </div>

          <div className="elevated-card rounded-xl border border-hairline bg-canvas p-3">
            <div className="flex items-center justify-between text-[11px] font-medium text-muted">
              <span>Open Urgent (P0 / P1)</span>
              <Flame className="h-3.5 w-3.5 text-priority-p0" strokeWidth={1.75} />
            </div>
            <div className="mt-1 flex items-baseline gap-2">
              <span className="font-mono text-[18px] font-semibold text-priority-p0">
                {urgentOpen.toLocaleString()}
              </span>
              <span className="font-mono text-[11px] text-muted">
                ({userStats.p0Count} P0 · {userStats.p1Count} P1)
              </span>
            </div>
          </div>

          <div className="elevated-card rounded-xl border border-hairline bg-canvas p-3">
            <div className="flex items-center justify-between text-[11px] font-medium text-muted">
              <span>Active Execution</span>
              <Timer className="h-3.5 w-3.5 text-indigo-500" strokeWidth={1.75} />
            </div>
            <div className="mt-1 flex items-baseline gap-2">
              <span className="font-mono text-[18px] font-semibold text-primary">
                {activeExecution.toLocaleString()}
              </span>
              <span className="font-mono text-[11px] text-muted">
                {userStats.inProgress} WIP · {userStats.inReview} review
              </span>
            </div>
          </div>

          <div className="elevated-card rounded-xl border border-hairline bg-canvas p-3">
            <div className="flex items-center justify-between text-[11px] font-medium text-muted">
              <span>Delivery Velocity</span>
              <CheckCircle2 className="h-3.5 w-3.5 text-emerald-500" strokeWidth={1.75} />
            </div>
            <div className="mt-1 flex items-center justify-between gap-3">
              <span className="font-mono text-[18px] font-semibold text-primary">
                {completionPct}%
              </span>
              <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-track">
                <div
                  className="h-full bg-emerald-500 transition-all duration-300"
                  style={{ width: `${completionPct}%` }}
                />
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Sub-Navigation Filter Tabs + Quick Local Search */}
      <div className="flex shrink-0 flex-col gap-2.5 border-b border-hairline bg-canvas px-4 py-2.5 sm:flex-row sm:flex-wrap sm:items-center sm:justify-between sm:px-6">
        <div className="cadence-scroll flex flex-nowrap items-center gap-1 overflow-x-auto pb-0.5 sm:flex-wrap sm:overflow-visible sm:pb-0">
          {tabs.map((tab) => {
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                className={`calm-transition inline-flex h-7 shrink-0 items-center gap-1.5 rounded-md px-2.5 text-[12px] font-medium ${
                  active
                    ? 'bg-surface text-primary shadow-card ring-1 ring-hairline'
                    : 'text-secondary hover:bg-track hover:text-primary'
                }`}
              >
                <span>{tab.label}</span>
                <span className="font-mono text-[10.5px] text-muted">
                  {tab.count.toLocaleString()}
                </span>
              </button>
            );
          })}
        </div>

        <div className="relative w-full sm:max-w-[260px]">
          <Search
            className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-muted"
            strokeWidth={1.75}
          />
          <input
            type="text"
            value={localSearch}
            onChange={(e) => setLocalSearch(e.target.value)}
            placeholder={`Filter ${firstName}'s tickets...`}
            className="calm-transition h-7 w-full rounded-md border border-hairline bg-surface pl-8 pr-3 text-[12px] text-primary placeholder:text-muted focus:border-accent focus:outline-none"
          />
        </div>
      </div>

      {/* 60-FPS Virtualized Personal Queue */}
      <div ref={scrollRef} className="cadence-scroll flex-1 overflow-y-auto px-6 py-4">
        {personalIssues.length === 0 ? (
          <div className="flex h-48 flex-col items-center justify-center rounded-xl border border-dashed border-hairline bg-surface text-center">
            <p className="text-[13.5px] font-medium text-primary">
              No tickets in this personal view
            </p>
            <p className="mt-1 text-[12px] text-muted">
              Switch tabs or assign a new issue to {currentUser}.
            </p>
          </div>
        ) : (
          <div
            className="overflow-hidden rounded-xl border border-hairline bg-surface shadow-card"
            style={{
              height: `${virtualizer.getTotalSize()}px`,
              position: 'relative',
            }}
          >
            {virtualizer.getVirtualItems().map((vRow) => {
              const issue = personalIssues[vRow.index];
              if (!issue) return null;
              const quickAction = NEXT_STATUS_ACTION[issue.status];

              return (
                <div
                  key={issue.id}
                  data-issue-row={issue.id}
                  onClick={() => selectIssue(issue.id)}
                  style={{
                    position: 'absolute',
                    top: 0,
                    left: 0,
                    width: '100%',
                    height: '56px',
                    transform: `translateY(${vRow.start}px)`,
                  }}
                  className="calm-transition flex cursor-pointer items-center justify-between gap-4 border-b border-hairline px-4 hover:bg-track/60"
                >
                  <div className="flex min-w-0 flex-1 items-center gap-2 sm:gap-3">
                    <PriorityIcon priority={issue.priority} />
                    <span className="w-[68px] shrink-0 font-mono text-[11px] text-muted sm:w-[82px] sm:text-[11.5px]">
                      {issue.key}
                    </span>
                    <span className="truncate text-[12.5px] font-medium text-primary sm:text-[13px]">
                      {issue.title}
                    </span>
                  </div>

                  <div className="flex shrink-0 items-center gap-2 sm:gap-3">
                    <CategoryBadge
                      category={issue.category}
                      className="hidden xs:inline-flex sm:inline-flex"
                    />
                    <span className="hidden w-[92px] text-[11.5px] text-secondary sm:inline-block">
                      {STATUS_LABELS[issue.status]}
                    </span>
                    <span className="hidden w-[56px] text-right font-mono text-[11px] text-muted md:inline-block">
                      {DATE_FMT.format(issue.updatedAt)}
                    </span>
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        void updateIssueOptimistic(issue.id, {
                          status: quickAction.next,
                        });
                      }}
                      className={`calm-transition inline-flex h-7 items-center gap-1 rounded-md border px-2.5 text-[11px] font-medium ${quickAction.toneClass}`}
                    >
                      <span>{quickAction.label}</span>
                      <ArrowRight className="h-3 w-3" strokeWidth={1.75} />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </section>
  );
};
