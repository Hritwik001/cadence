import React from 'react';
import {
  ArrowRight,
  BarChart3,
  Check,
  Cpu,
  Database,
  Flame,
  FolderKanban,
  Layers,
  Moon,
  ShieldCheck,
  Sun,
  UserCheck,
  Zap,
} from 'lucide-react';
import { ASSIGNEES, ASSIGNEE_ROLES } from '../../domain/types';
import type { WorkspacePage } from '../../domain/types';
import type { ThemeMode } from '../../hooks/useTheme';
import { useIssueStore } from '../../store/useIssueStore';
import { Avatar } from '../ui/Avatar';

interface WelcomePortalProps {
  theme: ThemeMode;
  onToggleTheme: () => void;
}

const FEATURED_PERSONAS = [
  'Ananya Rao',
  'Marcus Vance',
  'Elena Rostova',
  'Kenji Takahashi',
] as const;

export const WelcomePortal: React.FC<WelcomePortalProps> = ({ theme, onToggleTheme }) => {
  const currentUser = useIssueStore((s) => s.currentUser);
  const setCurrentUser = useIssueStore((s) => s.setCurrentUser);
  const enterWorkspace = useIssueStore((s) => s.enterWorkspace);
  const isHydrating = useIssueStore((s) => s.isHydrating);
  const hydrationProgress = useIssueStore((s) => s.hydrationProgress);
  const workspaceStats = useIssueStore((s) => s.workspaceStats);
  const lastWorkerDurationMs = useIssueStore((s) => s.lastWorkerDurationMs);

  const progressPct =
    hydrationProgress.total > 0
      ? Math.round((hydrationProgress.loaded / hydrationProgress.total) * 100)
      : 100;

  const handleEnter = (destination: WorkspacePage = 'workboard') => {
    React.startTransition(() => {
      enterWorkspace(destination);
    });
  };

  const firstName = currentUser.split(' ')[0] ?? currentUser;

  return (
    <div
      data-testid="welcome-portal"
      className="cadence-scroll relative flex h-[100dvh] w-screen flex-col justify-between overflow-y-auto bg-canvas text-primary"
    >
      {/* Subtle Top Architectural Hairline & Theme Control */}
      <header className="mx-auto flex w-full max-w-[1120px] items-center justify-between px-4 py-4 sm:px-6 sm:py-5">
        <div className="flex items-center gap-2.5">
          <span
            aria-hidden="true"
            className="flex h-8 w-8 items-center justify-center rounded-lg bg-accent text-white shadow-card"
          >
            <Layers className="h-4 w-4" strokeWidth={2} />
          </span>
          <div className="flex items-baseline gap-2">
            <span className="text-[15px] font-semibold tracking-tight text-primary">
              Cadence
            </span>
            <span className="rounded-md border border-hairline bg-surface px-1.5 py-0.5 font-mono text-[10px] font-medium text-muted">
              v2.0 ENTERPRISE
            </span>
          </div>
        </div>

        <div className="flex items-center gap-2.5">
          {/* Live Background 50k Engine Readiness Pill */}
          <div
            data-testid="welcome-engine-status"
            className="hidden items-center gap-2 rounded-full border border-hairline bg-surface px-3 py-1 font-mono text-[11px] text-secondary shadow-card sm:inline-flex"
          >
            <span
              className={`h-2 w-2 rounded-full ${
                isHydrating ? 'bg-amber-500' : 'bg-emerald-500'
              }`}
            />
            {isHydrating ? (
              <span>
                Indexing {hydrationProgress.loaded.toLocaleString()} /{' '}
                {hydrationProgress.total.toLocaleString()} ({progressPct}%)
              </span>
            ) : (
              <span>
                {workspaceStats.totalIssues.toLocaleString()} issues ready ·{' '}
                {lastWorkerDurationMs}ms worker
              </span>
            )}
          </div>

          <button
            type="button"
            onClick={onToggleTheme}
            aria-label={theme === 'dark' ? 'Switch to light theme' : 'Switch to dark theme'}
            className="calm-transition inline-flex h-8 w-8 items-center justify-center rounded-lg border border-hairline bg-surface text-secondary shadow-card hover:border-hairline-strong hover:text-primary"
          >
            {theme === 'dark' ? (
              <Sun className="h-3.5 w-3.5" strokeWidth={1.75} />
            ) : (
              <Moon className="h-3.5 w-3.5" strokeWidth={1.75} />
            )}
          </button>
        </div>
      </header>

      {/* Center Executive Welcome Card & Persona Entry */}
      <main className="page-enter mx-auto flex w-full max-w-[1040px] flex-1 flex-col justify-center px-4 py-3 sm:px-6 sm:py-6">
        <div className="grid grid-cols-1 items-center gap-6 lg:grid-cols-12 lg:gap-8">
          {/* Left Column: Value Proposition & Architecture Pillars (7 cols) */}
          <div className="flex flex-col gap-4 sm:gap-5 lg:col-span-7">
            <div className="inline-flex w-fit items-center gap-2 rounded-full border border-accent/25 bg-accent-subtle px-3 py-1 text-[11px] font-medium text-accent sm:text-[11.5px]">
              <Zap className="h-3.5 w-3.5" strokeWidth={2} />
              <span>50,000-Issue Local-First Cloud Workboard</span>
            </div>

            <h1 className="text-[24px] font-semibold leading-[1.18] tracking-tight text-primary sm:text-[34px] lg:text-[38px]">
              Calm, 60-FPS engineering execution at enterprise scale.
            </h1>

            <p className="max-w-[540px] text-[14.5px] leading-relaxed text-secondary">
              Experience an uncluttered reimagining of enterprise issue tracking—powered by
              dual virtualized views, off-main-thread Web Worker JQL search,{' '}
              <span className="font-mono text-[13px] text-primary">O(1)</span> fractional
              indexing, and zero-latency optimistic updates with automatic failure rollback.
            </p>

            {/* 4 Crisp Systems Architecture Proof Badges */}
            <div className="mt-1 grid grid-cols-2 gap-3 sm:grid-cols-4">
              <div className="elevated-card rounded-xl border border-hairline bg-surface p-3">
                <Database className="h-4 w-4 text-accent" strokeWidth={1.75} />
                <div className="mt-2 font-mono text-[15px] font-semibold text-primary">
                  50,000
                </div>
                <div className="text-[11px] text-muted">IndexedDB Issues</div>
              </div>

              <div className="elevated-card rounded-xl border border-hairline bg-surface p-3">
                <Zap className="h-4 w-4 text-emerald-500" strokeWidth={1.75} />
                <div className="mt-2 font-mono text-[15px] font-semibold text-primary">
                  60 FPS
                </div>
                <div className="text-[11px] text-muted">&lt;120 DOM Nodes</div>
              </div>

              <div className="elevated-card rounded-xl border border-hairline bg-surface p-3">
                <Cpu className="h-4 w-4 text-sky-500" strokeWidth={1.75} />
                <div className="mt-2 font-mono text-[15px] font-semibold text-primary">
                  Sub-50ms
                </div>
                <div className="text-[11px] text-muted">Web Worker JQL</div>
              </div>

              <div className="elevated-card rounded-xl border border-hairline bg-surface p-3">
                <ShieldCheck className="h-4 w-4 text-amber-500" strokeWidth={1.75} />
                <div className="mt-2 font-mono text-[15px] font-semibold text-primary">
                  0 ms
                </div>
                <div className="text-[11px] text-muted">Optimistic Rollback</div>
              </div>
            </div>

            {/* Direct Destination Quick-Jump Pills */}
            <div className="mt-1 flex flex-wrap items-center gap-2 pt-1">
              <span className="text-[11.5px] font-medium text-muted">
                Quick launch into:
              </span>
              <button
                type="button"
                onClick={() => handleEnter('workboard')}
                className="calm-transition inline-flex items-center gap-1.5 rounded-lg border border-hairline bg-surface px-2.5 py-1.5 text-[12px] font-medium text-secondary hover:border-accent hover:text-primary"
              >
                <FolderKanban className="h-3.5 w-3.5 text-accent" strokeWidth={1.75} />
                <span>Sprint Workboard</span>
              </button>
              <button
                type="button"
                onClick={() => handleEnter('my_issues')}
                className="calm-transition inline-flex items-center gap-1.5 rounded-lg border border-hairline bg-surface px-2.5 py-1.5 text-[12px] font-medium text-secondary hover:border-accent hover:text-primary"
              >
                <UserCheck className="h-3.5 w-3.5 text-indigo-500" strokeWidth={1.75} />
                <span>{firstName}&apos;s Queue</span>
              </button>
              <button
                type="button"
                onClick={() => handleEnter('triage')}
                className="calm-transition inline-flex items-center gap-1.5 rounded-lg border border-hairline bg-surface px-2.5 py-1.5 text-[12px] font-medium text-secondary hover:border-priority-p0/50 hover:text-primary"
              >
                <Flame className="h-3.5 w-3.5 text-priority-p0" strokeWidth={1.75} />
                <span>P0 War Room</span>
              </button>
              <button
                type="button"
                onClick={() => handleEnter('insights')}
                className="calm-transition inline-flex items-center gap-1.5 rounded-lg border border-hairline bg-surface px-2.5 py-1.5 text-[12px] font-medium text-secondary hover:border-emerald-500/50 hover:text-primary"
              >
                <BarChart3 className="h-3.5 w-3.5 text-emerald-500" strokeWidth={1.75} />
                <span>Executive Insights</span>
              </button>
            </div>
          </div>

          {/* Right Column: Interactive Engineer Workspace Entry Card (5 cols) */}
          <div className="lg:col-span-5">
            <div className="elevated-card flex flex-col gap-4 rounded-2xl border border-hairline bg-surface p-6">
              <div>
                <div className="text-[11px] font-semibold uppercase tracking-wider text-muted">
                  Instant Workspace Access · Zero Login Required
                </div>
                <h2 className="mt-1 text-[16px] font-semibold text-primary">
                  Select Your Engineering Persona
                </h2>
                <p className="mt-0.5 text-[12px] text-secondary">
                  Personalizes your assigned queue, quick-create defaults, and team
                  analytics.
                </p>
              </div>

              {/* 4 Featured Persona Cards */}
              <div className="flex flex-col gap-2">
                {FEATURED_PERSONAS.map((person) => {
                  const selected = currentUser === person;
                  const assignedCount = workspaceStats.byAssignee[person]?.total;
                  return (
                    <button
                      key={person}
                      type="button"
                      data-testid={`welcome-persona-${person}`}
                      onClick={() => setCurrentUser(person)}
                      className={`calm-transition flex items-center justify-between rounded-xl border px-3.5 py-2.5 text-left ${
                        selected
                          ? 'border-accent bg-accent-subtle/50 ring-1 ring-accent/25'
                          : 'border-hairline bg-canvas hover:border-hairline-strong'
                      }`}
                    >
                      <div className="flex min-w-0 items-center gap-3">
                        <Avatar name={person} size="md" />
                        <div className="min-w-0">
                          <div className="truncate text-[13px] font-semibold text-primary">
                            {person}
                          </div>
                          <div className="truncate text-[11px] text-muted">
                            {ASSIGNEE_ROLES[person]}
                          </div>
                        </div>
                      </div>

                      <div className="flex shrink-0 items-center gap-2">
                        {assignedCount !== undefined && assignedCount > 0 && (
                          <span className="rounded border border-hairline bg-surface px-1.5 py-0.5 font-mono text-[10.5px] text-secondary">
                            {assignedCount.toLocaleString()}
                          </span>
                        )}
                        <span
                          className={`flex h-4 w-4 items-center justify-center rounded-full border ${
                            selected
                              ? 'border-accent bg-accent text-white'
                              : 'border-hairline-strong bg-surface'
                          }`}
                        >
                          {selected && <Check className="h-2.5 w-2.5" strokeWidth={2.5} />}
                        </span>
                      </div>
                    </button>
                  );
                })}
              </div>

              {/* Compact Selector for All 10 Engineers */}
              <div className="flex items-center justify-between rounded-lg border border-hairline bg-track/60 px-3 py-2 text-[11.5px]">
                <span className="text-muted">Or choose any team member:</span>
                <select
                  aria-label="Choose any team engineer"
                  value={currentUser}
                  onChange={(e) => setCurrentUser(e.target.value)}
                  className="cursor-pointer bg-transparent font-medium text-primary outline-none"
                >
                  {ASSIGNEES.map((name) => (
                    <option key={name} value={name} className="bg-surface text-primary">
                      {name}
                    </option>
                  ))}
                </select>
              </div>

              {/* Background Hydration Progress Bar (if initial 50k seed is in flight) */}
              {isHydrating && (
                <div className="rounded-lg border border-hairline bg-canvas p-2.5">
                  <div className="flex items-center justify-between text-[11px]">
                    <span className="font-medium text-secondary">
                      Preparing 50,000-issue local database…
                    </span>
                    <span className="font-mono text-accent">{progressPct}%</span>
                  </div>
                  <div className="mt-1.5 h-1 w-full overflow-hidden rounded-full bg-track">
                    <div
                      className="h-full bg-accent transition-all duration-150"
                      style={{ width: `${Math.max(progressPct, 8)}%` }}
                    />
                  </div>
                </div>
              )}

              {/* Primary Enter Workspace CTA */}
              <button
                type="button"
                data-testid="enter-workspace-button"
                onClick={() => handleEnter('workboard')}
                className="calm-transition flex h-10 w-full items-center justify-center gap-2 rounded-xl bg-accent px-4 text-[13.5px] font-semibold text-white shadow-card hover:bg-accent-hover"
              >
                <span>Enter Workspace as {firstName}</span>
                <ArrowRight className="h-4 w-4" strokeWidth={2} />
              </button>
            </div>
          </div>
        </div>
      </main>

      {/* Subtle Executive Footer */}
      <footer className="mx-auto flex w-full max-w-[1120px] flex-wrap items-center justify-between gap-2 px-6 py-4 text-[11.5px] text-muted">
        <span>
          Cadence Cloud Workboard · React 19 · TypeScript Strict · Web Worker · Dexie
          IndexedDB
        </span>
        <span className="font-mono text-[11px]">
          Press Ctrl+K / ⌘K anytime inside the workspace
        </span>
      </footer>
    </div>
  );
};
