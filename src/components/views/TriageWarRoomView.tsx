import React, { useEffect, useMemo, useRef, useState } from 'react';
import { useVirtualizer } from '@tanstack/react-virtual';
import {
  AlertOctagon,
  CheckCircle2,
  ExternalLink,
  Flame,
  Play,
  Plus,
  ShieldCheck,
} from 'lucide-react';
import { CATEGORIES, STATUS_LABELS } from '../../domain/types';
import type { Category, Issue } from '../../domain/types';
import { useIssueStore } from '../../store/useIssueStore';
import { Avatar } from '../ui/Avatar';
import { CategoryBadge } from '../ui/CategoryBadge';
import { PriorityIcon } from '../ui/PriorityIcon';

export const TriageWarRoomView: React.FC = () => {
  const byId = useIssueStore((s) => s.byId);
  const openP0Ids = useIssueStore((s) => s.workspaceStats.openP0Ids);
  const selectIssue = useIssueStore((s) => s.selectIssue);
  const setCreateModalOpen = useIssueStore((s) => s.setCreateModalOpen);
  const updateIssueOptimistic = useIssueStore((s) => s.updateIssueOptimistic);

  const [domainFilter, setDomainFilter] = useState<Category | 'ALL'>('ALL');
  const [focusedIncidentId, setFocusedIncidentId] = useState<string | null>(null);
  const listScrollRef = useRef<HTMLDivElement | null>(null);

  const incidents = useMemo(() => {
    const items: Issue[] = [];
    for (let i = 0; i < openP0Ids.length; i++) {
      const id = openP0Ids[i];
      if (!id) continue;
      const issue = byId[id];
      if (!issue || issue.status === 'done' || issue.priority !== 'P0') continue;
      if (domainFilter !== 'ALL' && issue.category !== domainFilter) continue;
      items.push(issue);
    }
    return items;
  }, [byId, domainFilter, openP0Ids]);

  useEffect(() => {
    if (
      incidents.length > 0 &&
      (!focusedIncidentId || !incidents.some((i) => i.id === focusedIncidentId))
    ) {
      setFocusedIncidentId(incidents[0]!.id);
    } else if (incidents.length === 0) {
      setFocusedIncidentId(null);
    }
  }, [focusedIncidentId, incidents]);

  const activeIncident = focusedIncidentId ? byId[focusedIncidentId] : incidents[0];

  const counts = useMemo(() => {
    let untriaged = 0;
    let mitigating = 0;
    let verifying = 0;
    for (const item of incidents) {
      if (item.status === 'backlog') untriaged += 1;
      else if (item.status === 'in_progress') mitigating += 1;
      else if (item.status === 'in_review') verifying += 1;
    }
    return { untriaged, mitigating, verifying };
  }, [incidents]);

  const virtualizer = useVirtualizer({
    count: incidents.length,
    getScrollElement: () => listScrollRef.current,
    estimateSize: () => 74,
    overscan: 8,
  });

  return (
    <section
      aria-label="P0 Critical Incident War Room"
      data-testid="triage-war-room-view"
      className="page-enter flex h-full w-full flex-1 flex-col overflow-hidden bg-canvas"
    >
      {/* Top Incident Response Command Banner */}
      <div className="shrink-0 border-b border-hairline bg-surface px-6 py-4">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <span className="flex h-9 w-9 items-center justify-center rounded-xl border border-priority-p0/30 bg-priority-p0/10 text-priority-p0">
              <Flame className="h-4 w-4" strokeWidth={2} />
            </span>
            <div>
              <div className="flex items-center gap-2">
                <h1 className="text-[16px] font-semibold tracking-tight text-primary">
                  P0 Critical War Room
                </h1>
                <span className="rounded-md border border-priority-p0/30 bg-priority-p0/10 px-2 py-0.5 font-mono text-[11px] font-semibold text-priority-p0">
                  {incidents.length.toLocaleString()} ACTIVE P0
                </span>
              </div>
              <p className="mt-0.5 text-[12px] text-secondary">
                Fast-track triage & zero-latency resolution cockpit for critical production
                blockers
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2.5">
            <div className="hidden items-center gap-2 rounded-lg border border-hairline bg-canvas px-3 py-1.5 text-[11.5px] lg:flex">
              <span className="text-muted">Untriaged:</span>
              <span className="font-mono font-semibold text-primary">
                {counts.untriaged.toLocaleString()}
              </span>
              <span className="text-hairline-strong">|</span>
              <span className="text-muted">Mitigating:</span>
              <span className="font-mono font-semibold text-indigo-600 dark:text-indigo-400">
                {counts.mitigating.toLocaleString()}
              </span>
              <span className="text-hairline-strong">|</span>
              <span className="text-muted">Verifying:</span>
              <span className="font-mono font-semibold text-amber-600 dark:text-amber-400">
                {counts.verifying.toLocaleString()}
              </span>
            </div>

            <button
              type="button"
              onClick={() =>
                setCreateModalOpen(true, { priority: 'P0', status: 'in_progress' })
              }
              className="calm-transition inline-flex h-8 items-center gap-1.5 rounded-md bg-priority-p0 px-3 text-[12px] font-medium text-white hover:opacity-90"
            >
              <Plus className="h-3.5 w-3.5" strokeWidth={2} />
              <span>Declare P0 Incident</span>
            </button>
          </div>
        </div>

        {/* Domain Filter Pills */}
        <div className="mt-3.5 flex flex-wrap items-center gap-1.5">
          <button
            type="button"
            onClick={() => setDomainFilter('ALL')}
            className={`calm-transition h-7 rounded-md px-2.5 text-[11.5px] font-medium ${
              domainFilter === 'ALL'
                ? 'bg-accent text-white'
                : 'border border-hairline bg-canvas text-secondary hover:text-primary'
            }`}
          >
            All Domains
          </button>
          {CATEGORIES.map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => setDomainFilter(cat)}
              className={`calm-transition h-7 rounded-md px-2.5 text-[11.5px] font-medium ${
                domainFilter === cat
                  ? 'bg-accent text-white'
                  : 'border border-hairline bg-canvas text-secondary hover:text-primary'
              }`}
            >
              {cat}
            </button>
          ))}
        </div>
      </div>

      {/* Split-Pane Master / Detail Incident Triage */}
      <div className="flex min-h-0 flex-1 overflow-hidden">
        {/* Left Master Virtualized Incident Queue */}
        <div
          ref={listScrollRef}
          className="cadence-scroll w-full border-r border-hairline bg-surface md:w-[440px] lg:w-[480px] overflow-y-auto"
        >
          {incidents.length === 0 ? (
            <div className="flex h-full flex-col items-center justify-center p-8 text-center">
              <CheckCircle2 className="h-8 w-8 text-emerald-500" strokeWidth={1.75} />
              <p className="mt-2 text-[14px] font-semibold text-primary">
                Zero Open P0 Incidents
              </p>
              <p className="mt-1 text-[12px] text-muted">
                All critical production blockers in this domain are resolved.
              </p>
            </div>
          ) : (
            <div
              style={{
                height: `${virtualizer.getTotalSize()}px`,
                position: 'relative',
              }}
            >
              {virtualizer.getVirtualItems().map((vItem) => {
                const item = incidents[vItem.index];
                if (!item) return null;
                const isSelected = item.id === activeIncident?.id;

                return (
                  <button
                    key={item.id}
                    type="button"
                    data-issue-row={item.id}
                    onClick={() => setFocusedIncidentId(item.id)}
                    style={{
                      position: 'absolute',
                      top: 0,
                      left: 0,
                      width: '100%',
                      height: '74px',
                      transform: `translateY(${vItem.start}px)`,
                    }}
                    className={`calm-transition flex flex-col justify-center gap-1.5 border-b border-hairline px-4 text-left ${
                      isSelected ? 'bg-accent-subtle/60' : 'bg-surface hover:bg-track/60'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2">
                        <PriorityIcon priority="P0" />
                        <span className="font-mono text-[11px] font-medium text-muted">
                          {item.key}
                        </span>
                        <CategoryBadge category={item.category} />
                      </div>
                      <span className="font-mono text-[10.5px] text-secondary">
                        {STATUS_LABELS[item.status]}
                      </span>
                    </div>
                    <div className="flex items-center justify-between gap-2">
                      <span className="truncate text-[13px] font-medium text-primary">
                        {item.title}
                      </span>
                      <Avatar name={item.assignee} size="sm" />
                    </div>
                  </button>
                );
              })}
            </div>
          )}
        </div>

        {/* Right Live Incident Response Inspector */}
        <div className="cadence-scroll hidden flex-1 flex-col justify-between overflow-y-auto bg-canvas p-6 md:flex">
          {activeIncident ? (
            <div className="mx-auto flex w-full max-w-[660px] flex-col gap-5">
              <div className="elevated-card rounded-2xl border border-hairline bg-surface p-6">
                <div className="flex items-center justify-between gap-3 border-b border-hairline pb-4">
                  <div className="flex items-center gap-2.5">
                    <span className="inline-flex items-center gap-1.5 rounded-md border border-priority-p0/30 bg-priority-p0/10 px-2 py-0.5 font-mono text-[11.5px] font-semibold text-priority-p0">
                      <AlertOctagon className="h-3.5 w-3.5" strokeWidth={1.75} />
                      <span>{activeIncident.key} · P0 URGENT</span>
                    </span>
                    <CategoryBadge category={activeIncident.category} />
                  </div>

                  <button
                    type="button"
                    onClick={() => selectIssue(activeIncident.id)}
                    className="calm-transition inline-flex h-7 items-center gap-1.5 rounded-md border border-hairline bg-canvas px-2.5 text-[11.5px] font-medium text-secondary hover:border-hairline-strong hover:text-primary"
                  >
                    <span>Open Detail Drawer</span>
                    <ExternalLink className="h-3 w-3" strokeWidth={1.75} />
                  </button>
                </div>

                <h2 className="mt-4 text-[18px] font-semibold leading-snug text-primary">
                  {activeIncident.title}
                </h2>

                <div className="mt-4 grid grid-cols-3 gap-3 rounded-xl border border-hairline bg-track/50 p-3.5">
                  <div>
                    <div className="text-[10.5px] font-semibold uppercase tracking-wider text-muted">
                      Current Stage
                    </div>
                    <div className="mt-1 text-[13px] font-semibold text-primary">
                      {STATUS_LABELS[activeIncident.status]}
                    </div>
                  </div>
                  <div>
                    <div className="text-[10.5px] font-semibold uppercase tracking-wider text-muted">
                      Incident Commander
                    </div>
                    <div className="mt-1 flex items-center gap-2">
                      <Avatar name={activeIncident.assignee} size="sm" />
                      <span className="truncate text-[12.5px] font-medium text-primary">
                        {activeIncident.assignee}
                      </span>
                    </div>
                  </div>
                  <div>
                    <div className="text-[10.5px] font-semibold uppercase tracking-wider text-muted">
                      Lexicographical Rank
                    </div>
                    <div className="mt-1 font-mono text-[12.5px] text-secondary">
                      {activeIncident.rank}
                    </div>
                  </div>
                </div>

                <div className="mt-5">
                  <div className="text-[11px] font-semibold uppercase tracking-wider text-muted">
                    Incident Engineering Specification
                  </div>
                  <pre className="mt-2 whitespace-pre-wrap rounded-xl border border-hairline bg-canvas p-4 font-sans text-[13px] leading-relaxed text-secondary">
                    {activeIncident.description}
                  </pre>
                </div>

                {/* 1-Click Fast-Track Incident Resolution Controls */}
                <div className="mt-6 flex flex-wrap items-center justify-between gap-3 border-t border-hairline pt-4">
                  <div className="flex flex-wrap items-center gap-2">
                    {activeIncident.status !== 'in_progress' && (
                      <button
                        type="button"
                        onClick={() => {
                          void updateIssueOptimistic(activeIncident.id, {
                            status: 'in_progress',
                          });
                        }}
                        className="calm-transition inline-flex h-8 items-center gap-1.5 rounded-md border border-indigo-500/30 bg-indigo-500/10 px-3 text-[12px] font-medium text-indigo-700 hover:bg-indigo-500/20 dark:text-indigo-300"
                      >
                        <Play className="h-3.5 w-3.5" strokeWidth={1.75} />
                        <span>Begin Mitigation</span>
                      </button>
                    )}

                    {activeIncident.status !== 'in_review' && (
                      <button
                        type="button"
                        onClick={() => {
                          void updateIssueOptimistic(activeIncident.id, {
                            status: 'in_review',
                          });
                        }}
                        className="calm-transition inline-flex h-8 items-center gap-1.5 rounded-md border border-amber-500/30 bg-amber-500/10 px-3 text-[12px] font-medium text-amber-700 hover:bg-amber-500/20 dark:text-amber-300"
                      >
                        <ShieldCheck className="h-3.5 w-3.5" strokeWidth={1.75} />
                        <span>Send to Verification</span>
                      </button>
                    )}
                  </div>

                  <button
                    type="button"
                    onClick={() => {
                      void updateIssueOptimistic(activeIncident.id, {
                        status: 'done',
                      });
                    }}
                    className="calm-transition inline-flex h-8 items-center gap-1.5 rounded-md bg-emerald-600 px-3.5 text-[12px] font-medium text-white hover:bg-emerald-700"
                  >
                    <CheckCircle2 className="h-3.5 w-3.5" strokeWidth={2} />
                    <span>Resolve P0 Incident</span>
                  </button>
                </div>
              </div>
            </div>
          ) : null}
        </div>
      </div>
    </section>
  );
};
