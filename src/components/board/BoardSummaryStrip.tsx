import React from 'react';
import { AlertCircle, CheckCircle2, Clock, Eye, Inbox } from 'lucide-react';
import { useIssueStore } from '../../store/useIssueStore';

export const BoardSummaryStrip: React.FC = () => {
  const showSummaryStrip = useIssueStore((s) => s.showSummaryStrip);
  const workspaceStats = useIssueStore((s) => s.workspaceStats);
  const filters = useIssueStore((s) => s.filters);
  const setSearchQuery = useIssueStore((s) => s.setSearchQuery);
  const setActivePage = useIssueStore((s) => s.setActivePage);

  if (!showSummaryStrip || workspaceStats.totalIssues === 0) {
    return null;
  }

  const total = workspaceStats.totalIssues;
  const {
    backlog,
    in_progress: inProgress,
    in_review: inReview,
    done,
  } = workspaceStats.byStatus;
  const openP0 = workspaceStats.openP0Count;

  const pct = (value: number): string =>
    total > 0 ? `${((value / total) * 100).toFixed(1)}%` : '0%';

  const toggleQuickStatusJql = (token: string) => {
    const nextQuery = filters.query.trim() === token ? '' : token;
    void setSearchQuery(nextQuery);
  };

  return (
    <section
      aria-label="Workspace pipeline summary"
      data-testid="board-summary-strip"
      className="cadence-scroll flex shrink-0 snap-x gap-2.5 overflow-x-auto border-b border-hairline bg-canvas/70 px-3 py-2.5 md:grid md:grid-cols-5 md:gap-3 md:overflow-visible md:px-5 md:py-3"
    >
      {/* 1. Backlog Scope */}
      <button
        type="button"
        onClick={() => toggleQuickStatusJql('status:backlog')}
        className={`calm-transition elevated-card flex min-w-[154px] shrink-0 snap-start flex-col gap-1 rounded-xl border p-2.5 text-left md:min-w-0 md:p-3 ${
          filters.query.trim() === 'status:backlog'
            ? 'border-accent bg-accent-subtle/40'
            : 'border-hairline bg-surface hover:border-hairline-strong'
        }`}
      >
        <div className="flex items-center justify-between text-[11px] font-medium text-muted">
          <span className="flex items-center gap-1.5">
            <Inbox className="h-3.5 w-3.5 text-slate-400" strokeWidth={1.75} />
            <span>Backlog Scope</span>
          </span>
          <span className="font-mono text-[10.5px]">{pct(backlog)}</span>
        </div>
        <div className="font-mono text-[17px] font-semibold tracking-tight text-primary">
          {backlog.toLocaleString()}
        </div>
      </button>

      {/* 2. Active WIP */}
      <button
        type="button"
        onClick={() => toggleQuickStatusJql('status:in_progress')}
        className={`calm-transition elevated-card flex min-w-[158px] shrink-0 snap-start flex-col gap-1 rounded-xl border p-2.5 text-left md:min-w-0 md:p-3 ${
          filters.query.trim() === 'status:in_progress'
            ? 'border-accent bg-accent-subtle/40'
            : 'border-hairline bg-surface hover:border-hairline-strong'
        }`}
      >
        <div className="flex items-center justify-between text-[11px] font-medium text-muted">
          <span className="flex items-center gap-1.5">
            <Clock className="h-3.5 w-3.5 text-indigo-500" strokeWidth={1.75} />
            <span>In Progress (WIP)</span>
          </span>
          <span className="font-mono text-[10.5px] text-indigo-600 dark:text-indigo-400">
            {pct(inProgress)}
          </span>
        </div>
        <div className="font-mono text-[17px] font-semibold tracking-tight text-primary">
          {inProgress.toLocaleString()}
        </div>
      </button>

      {/* 3. Code Review */}
      <button
        type="button"
        onClick={() => toggleQuickStatusJql('status:in_review')}
        className={`calm-transition elevated-card flex min-w-[154px] shrink-0 snap-start flex-col gap-1 rounded-xl border p-2.5 text-left md:min-w-0 md:p-3 ${
          filters.query.trim() === 'status:in_review'
            ? 'border-accent bg-accent-subtle/40'
            : 'border-hairline bg-surface hover:border-hairline-strong'
        }`}
      >
        <div className="flex items-center justify-between text-[11px] font-medium text-muted">
          <span className="flex items-center gap-1.5">
            <Eye className="h-3.5 w-3.5 text-amber-500" strokeWidth={1.75} />
            <span>Awaiting Review</span>
          </span>
          <span className="font-mono text-[10.5px] text-amber-600 dark:text-amber-400">
            {pct(inReview)}
          </span>
        </div>
        <div className="font-mono text-[17px] font-semibold tracking-tight text-primary">
          {inReview.toLocaleString()}
        </div>
      </button>

      {/* 4. Completed / Velocity */}
      <button
        type="button"
        onClick={() => toggleQuickStatusJql('status:done')}
        className={`calm-transition elevated-card flex min-w-[164px] shrink-0 snap-start flex-col gap-1 rounded-xl border p-2.5 text-left md:min-w-0 md:p-3 ${
          filters.query.trim() === 'status:done'
            ? 'border-accent bg-accent-subtle/40'
            : 'border-hairline bg-surface hover:border-hairline-strong'
        }`}
      >
        <div className="flex items-center justify-between text-[11px] font-medium text-muted">
          <span className="flex items-center gap-1.5">
            <CheckCircle2 className="h-3.5 w-3.5 text-emerald-500" strokeWidth={1.75} />
            <span>Shipped / Done</span>
          </span>
          <span className="font-mono text-[10.5px] text-emerald-600 dark:text-emerald-400">
            {pct(done)}
          </span>
        </div>
        <div className="flex items-baseline justify-between gap-2">
          <span className="font-mono text-[17px] font-semibold tracking-tight text-primary">
            {done.toLocaleString()}
          </span>
          <span className="h-1.5 w-16 overflow-hidden rounded-full bg-track">
            <span
              className="block h-full bg-emerald-500 transition-all duration-300"
              style={{ width: pct(done) }}
            />
          </span>
        </div>
      </button>

      {/* 5. Open P0 Critical Blockers */}
      <button
        type="button"
        onClick={() => setActivePage('triage')}
        className="calm-transition elevated-card flex min-w-[162px] shrink-0 snap-start flex-col gap-1 rounded-xl border border-priority-p0/25 bg-surface p-2.5 text-left hover:border-priority-p0/50 md:min-w-0 md:p-3"
      >
        <div className="flex items-center justify-between text-[11px] font-medium text-muted">
          <span className="flex items-center gap-1.5 text-priority-p0">
            <AlertCircle className="h-3.5 w-3.5" strokeWidth={1.75} />
            <span>Open P0 Blockers</span>
          </span>
          <span className="font-mono text-[10px] text-priority-p0">War Room →</span>
        </div>
        <div className="font-mono text-[17px] font-semibold tracking-tight text-priority-p0">
          {openP0.toLocaleString()}
        </div>
      </button>
    </section>
  );
};
