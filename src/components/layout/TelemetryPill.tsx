import React from 'react';
import * as DropdownMenu from '@radix-ui/react-dropdown-menu';
import { Activity } from 'lucide-react';
import { useIssueStore } from '../../store/useIssueStore';
import { usePerfTelemetry } from '../../telemetry/usePerfTelemetry';

const DB_STATUS_LABEL: Record<'initializing' | 'seeding' | 'ready' | 'error', string> = {
  initializing: 'Hydrating',
  seeding: 'Seeding 50k',
  ready: 'IndexedDB Ready',
  error: 'DB Error',
};

export const TelemetryPill: React.FC = () => {
  const { fps, inpMs, cls, lcpMs, mountedIssueNodes } = usePerfTelemetry();
  const lastWorkerDurationMs = useIssueStore((s) => s.lastWorkerDurationMs);
  const totalIssueCount = useIssueStore((s) => s.totalIssueCount);
  const totalMatches = useIssueStore((s) => s.totalMatches);
  const dbStatus = useIssueStore((s) => s.dbStatus);
  const pendingCount = useIssueStore((s) => Object.keys(s.pendingIssueIds).length);

  const inpDisplay = inpMs !== null ? `${inpMs}ms INP` : '<16ms INP';
  const isHealthy = fps >= 50 && (inpMs === null || inpMs < 50) && dbStatus === 'ready';

  return (
    <DropdownMenu.Root>
      <DropdownMenu.Trigger asChild>
        <button
          type="button"
          data-testid="telemetry-pill"
          aria-label="View live performance telemetry"
          className="calm-transition hidden h-8 shrink-0 items-center gap-1.5 whitespace-nowrap rounded-md border border-hairline bg-surface px-2.5 font-mono text-[11px] text-secondary hover:border-hairline-strong hover:text-primary xl:inline-flex"
        >
          <span
            aria-hidden="true"
            className={`h-1.5 w-1.5 rounded-full ${
              isHealthy ? 'bg-emerald-500' : 'bg-amber-500'
            }`}
          />
          <span>{fps} FPS</span>
          <span className="text-muted">·</span>
          <span>{inpDisplay}</span>
          <span className="text-muted">·</span>
          <span>{lastWorkerDurationMs}ms worker</span>
        </button>
      </DropdownMenu.Trigger>

      <DropdownMenu.Portal>
        <DropdownMenu.Content
          align="end"
          sideOffset={8}
          data-testid="telemetry-popover"
          className="z-50 w-[308px] rounded-xl border border-hairline bg-surface p-3.5 shadow-popover outline-none"
        >
          <div className="mb-2.5 flex items-center justify-between border-b border-hairline pb-2">
            <div className="flex items-center gap-1.5 text-[12px] font-semibold text-primary">
              <Activity className="h-3.5 w-3.5 text-accent" strokeWidth={1.75} />
              <span>Runtime Telemetry</span>
            </div>
            <span className="rounded border border-hairline bg-track px-1.5 py-0.5 font-mono text-[10px] text-secondary">
              {DB_STATUS_LABEL[dbStatus]}
            </span>
          </div>

          <dl className="grid grid-cols-2 gap-2.5">
            <div className="rounded-lg border border-hairline bg-canvas p-2.5">
              <dt className="text-[10.5px] font-medium text-muted">Frame Rate (rAF)</dt>
              <dd className="mt-0.5 font-mono text-[13px] font-medium text-primary">
                {fps} FPS
              </dd>
            </div>

            <div className="rounded-lg border border-hairline bg-canvas p-2.5">
              <dt className="text-[10.5px] font-medium text-muted">Interaction (INP)</dt>
              <dd className="mt-0.5 font-mono text-[13px] font-medium text-primary">
                {inpMs !== null ? `${inpMs} ms` : '≤ 16 ms'}
              </dd>
            </div>

            <div className="col-span-2 rounded-lg border border-hairline bg-canvas p-2.5">
              <div className="flex items-center justify-between">
                <dt className="text-[10.5px] font-medium text-muted">
                  Mounted Issue DOM Nodes
                </dt>
                <span className="font-mono text-[10px] text-emerald-600 dark:text-emerald-400">
                  Virtualization Active
                </span>
              </div>
              <dd
                data-testid="telemetry-mounted-dom-count"
                className="mt-0.5 font-mono text-[13px] font-medium text-primary"
              >
                {mountedIssueNodes.toLocaleString()}{' '}
                <span className="text-[11px] font-normal text-muted">
                  / {totalIssueCount.toLocaleString()} issues
                </span>
              </dd>
            </div>

            <div className="rounded-lg border border-hairline bg-canvas p-2.5">
              <dt className="text-[10.5px] font-medium text-muted">Worker Filter/Sort</dt>
              <dd className="mt-0.5 font-mono text-[13px] font-medium text-primary">
                {lastWorkerDurationMs} ms
              </dd>
            </div>

            <div className="rounded-lg border border-hairline bg-canvas p-2.5">
              <dt className="text-[10.5px] font-medium text-muted">Layout Shift (CLS)</dt>
              <dd className="mt-0.5 font-mono text-[13px] font-medium text-primary">
                {cls.toFixed(3)}
              </dd>
            </div>
          </dl>

          <div className="mt-2.5 flex items-center justify-between border-t border-hairline pt-2 font-mono text-[10.5px] text-muted">
            <span>Matched: {totalMatches.toLocaleString()}</span>
            <span>
              {pendingCount > 0
                ? `${pendingCount} syncing…`
                : lcpMs !== null
                  ? `LCP ${lcpMs}ms`
                  : '0 pending syncs'}
            </span>
          </div>
        </DropdownMenu.Content>
      </DropdownMenu.Portal>
    </DropdownMenu.Root>
  );
};
