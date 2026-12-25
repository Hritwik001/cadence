import React from 'react';
import * as Switch from '@radix-ui/react-switch';
import * as Tooltip from '@radix-ui/react-tooltip';
import { Columns3, List, Moon, Plus, Sun } from 'lucide-react';
import type { ThemeMode } from '../../hooks/useTheme';
import { useIssueStore } from '../../store/useIssueStore';
import { FilterBar } from './FilterBar';

interface TopHeaderProps {
  theme: ThemeMode;
  onToggleTheme: () => void;
  searchInputRef: React.RefObject<HTMLInputElement | null>;
  onOpenCreateModal?: () => void;
  telemetrySlot?: React.ReactNode;
}

export const TopHeader: React.FC<TopHeaderProps> = ({
  theme,
  onToggleTheme,
  searchInputRef,
  onOpenCreateModal,
  telemetrySlot,
}) => {
  const viewMode = useIssueStore((s) => s.viewMode);
  const setViewMode = useIssueStore((s) => s.setViewMode);
  const simulateFailure = useIssueStore((s) => s.simulateFailure);
  const setSimulateFailure = useIssueStore((s) => s.setSimulateFailure);
  const lastWorkerDurationMs = useIssueStore((s) => s.lastWorkerDurationMs);
  const totalMatches = useIssueStore((s) => s.totalMatches);

  return (
    <Tooltip.Provider delayDuration={220}>
      <header className="sticky top-0 z-30 flex h-14 shrink-0 items-center justify-between border-b border-hairline bg-canvas/95 px-4 backdrop-blur-sm">
        {/* Left: Brand + Segmented View Switcher */}
        <div className="flex items-center gap-3.5">
          <div className="flex items-center gap-2">
            <span
              aria-hidden="true"
              className="flex h-6 w-6 items-center justify-center rounded-md border border-hairline-strong bg-surface shadow-2xs"
            >
              <span className="h-2.5 w-2.5 rounded-[2px] bg-accent" />
            </span>
            <span className="text-[14px] font-semibold tracking-tight text-primary">
              Cadence
            </span>
          </div>

          <div className="h-4 w-px bg-hairline" aria-hidden="true" />

          <div
            role="group"
            aria-label="Workspace view switcher"
            className="inline-flex h-8 items-center rounded-md border border-hairline bg-track p-0.5"
          >
            <button
              type="button"
              onClick={() => setViewMode('board')}
              aria-pressed={viewMode === 'board'}
              data-testid="view-switch-board"
              className={`calm-transition inline-flex h-7 items-center gap-1.5 rounded-[5px] px-2.5 text-[12px] font-medium ${
                viewMode === 'board'
                  ? 'bg-surface text-primary shadow-2xs'
                  : 'text-secondary hover:text-primary'
              }`}
            >
              <Columns3 className="h-3.5 w-3.5" strokeWidth={1.75} />
              <span>Board</span>
            </button>
            <button
              type="button"
              onClick={() => setViewMode('table')}
              aria-pressed={viewMode === 'table'}
              data-testid="view-switch-table"
              className={`calm-transition inline-flex h-7 items-center gap-1.5 rounded-[5px] px-2.5 text-[12px] font-medium ${
                viewMode === 'table'
                  ? 'bg-surface text-primary shadow-2xs'
                  : 'text-secondary hover:text-primary'
              }`}
            >
              <List className="h-3.5 w-3.5" strokeWidth={1.75} />
              <span>Table</span>
            </button>
          </div>
        </div>

        {/* Center: Search + JQL + Filter Facets */}
        <FilterBar searchInputRef={searchInputRef} />

        {/* Right: Failure Switch + Telemetry + Theme + New Issue */}
        <div className="flex items-center gap-2.5">
          <Tooltip.Root>
            <Tooltip.Trigger asChild>
              <div
                className={`calm-transition hidden h-8 items-center gap-2 rounded-md border px-2.5 sm:inline-flex ${
                  simulateFailure
                    ? 'border-priority-p0/40 bg-priority-p0/5 text-priority-p0'
                    : 'border-hairline bg-surface text-secondary'
                }`}
              >
                <label
                  htmlFor="simulate-api-failure-switch"
                  className="cursor-pointer select-none text-[11.5px] font-medium"
                >
                  Simulate API Failure
                </label>
                <Switch.Root
                  id="simulate-api-failure-switch"
                  data-testid="simulate-failure-switch"
                  checked={simulateFailure}
                  onCheckedChange={setSimulateFailure}
                  className={`calm-transition relative h-4 w-7 cursor-pointer rounded-full border outline-none ${
                    simulateFailure
                      ? 'border-priority-p0 bg-priority-p0'
                      : 'border-hairline-strong bg-track'
                  }`}
                >
                  <Switch.Thumb
                    className={`block h-3 w-3 rounded-full bg-white transition-transform duration-150 ${
                      simulateFailure ? 'translate-x-3.5' : 'translate-x-0.5'
                    }`}
                  />
                </Switch.Root>
              </div>
            </Tooltip.Trigger>
            <Tooltip.Portal>
              <Tooltip.Content
                side="bottom"
                sideOffset={6}
                className="z-50 max-w-[240px] rounded-md border border-hairline bg-surface px-2.5 py-1.5 text-[11.5px] leading-relaxed text-secondary shadow-popover"
              >
                Forces simulated cloud mutations to reject after ~320ms to verify atomic
                optimistic UI rollback.
              </Tooltip.Content>
            </Tooltip.Portal>
          </Tooltip.Root>

          {telemetrySlot ?? (
            <div
              data-testid="telemetry-pill"
              className="hidden h-8 items-center gap-1.5 rounded-md border border-hairline bg-surface px-2.5 font-mono text-[11px] text-secondary xl:inline-flex"
              title="Off-main-thread Web Worker filter & sort metrics"
            >
              <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
              <span>{totalMatches.toLocaleString()} issues</span>
              <span className="text-muted">·</span>
              <span>{lastWorkerDurationMs}ms worker</span>
            </div>
          )}

          <button
            type="button"
            onClick={onToggleTheme}
            aria-label={theme === 'dark' ? 'Switch to light theme' : 'Switch to dark theme'}
            data-testid="theme-toggle-button"
            className="calm-transition inline-flex h-8 w-8 items-center justify-center rounded-md border border-hairline bg-surface text-secondary hover:border-hairline-strong hover:text-primary"
          >
            {theme === 'dark' ? (
              <Sun className="h-3.5 w-3.5" strokeWidth={1.75} />
            ) : (
              <Moon className="h-3.5 w-3.5" strokeWidth={1.75} />
            )}
          </button>

          <button
            type="button"
            onClick={onOpenCreateModal}
            data-testid="new-issue-button"
            className="calm-transition inline-flex h-8 items-center gap-1.5 rounded-md bg-accent px-3 text-[12.5px] font-medium text-white hover:bg-accent-hover"
          >
            <Plus className="h-3.5 w-3.5" strokeWidth={2} />
            <span>New Issue</span>
          </button>
        </div>
      </header>
    </Tooltip.Provider>
  );
};
