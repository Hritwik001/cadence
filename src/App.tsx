import React, { Suspense, lazy, useEffect, useRef } from 'react';
import { TelemetryPill } from './components/layout/TelemetryPill';
import { TopHeader } from './components/layout/TopHeader';
import { ToastViewport } from './components/ui/ToastViewport';
import { useKeyboardShortcuts } from './hooks/useKeyboardShortcuts';
import { useTheme } from './hooks/useTheme';
import { tabSync } from './services/tabSync';
import { useIssueStore } from './store/useIssueStore';

const KanbanBoard = lazy(async () => {
  const mod = await import('./components/board/KanbanBoard');
  return { default: mod.KanbanBoard };
});

const VirtualizedTable = lazy(async () => {
  const mod = await import('./components/table/VirtualizedTable');
  return { default: mod.VirtualizedTable };
});

const IssueDetailDrawer = lazy(async () => {
  const mod = await import('./components/drawer/IssueDetailDrawer');
  return { default: mod.IssueDetailDrawer };
});

const CreateIssueModal = lazy(async () => {
  const mod = await import('./components/drawer/CreateIssueModal');
  return { default: mod.CreateIssueModal };
});

const CommandPalette = lazy(async () => {
  const mod = await import('./components/layout/CommandPalette');
  return { default: mod.CommandPalette };
});

export const App: React.FC = () => {
  const { theme, toggleTheme } = useTheme();
  const searchInputRef = useRef<HTMLInputElement | null>(null);

  useKeyboardShortcuts(searchInputRef);

  const hydrateWorkspace = useIssueStore((s) => s.hydrateWorkspace);
  const applyExternalTabMessage = useIssueStore((s) => s.applyExternalTabMessage);
  const setCreateModalOpen = useIssueStore((s) => s.setCreateModalOpen);
  const isHydrating = useIssueStore((s) => s.isHydrating);
  const hydrationProgress = useIssueStore((s) => s.hydrationProgress);
  const viewMode = useIssueStore((s) => s.viewMode);
  const selectedIssueId = useIssueStore((s) => s.selectedIssueId);
  const isCreateModalOpen = useIssueStore((s) => s.isCreateModalOpen);
  const isCommandPaletteOpen = useIssueStore((s) => s.isCommandPaletteOpen);
  const liveAnnouncement = useIssueStore((s) => s.liveAnnouncement);

  useEffect(() => {
    void hydrateWorkspace();
  }, [hydrateWorkspace]);

  useEffect(() => {
    const unsubscribe = tabSync.start((message) => {
      void applyExternalTabMessage(message);
    });
    return unsubscribe;
  }, [applyExternalTabMessage]);

  const progressPct =
    hydrationProgress.total > 0
      ? Math.round((hydrationProgress.loaded / hydrationProgress.total) * 100)
      : 0;

  return (
    <div className="flex h-screen w-screen flex-col overflow-hidden bg-canvas text-primary">
      <TopHeader
        theme={theme}
        onToggleTheme={toggleTheme}
        searchInputRef={searchInputRef}
        onOpenCreateModal={() => setCreateModalOpen(true)}
        telemetrySlot={<TelemetryPill />}
      />

      <main className="relative flex min-h-0 flex-1 flex-col overflow-hidden">
        {isHydrating ? (
          <div
            data-testid="hydration-loader"
            className="flex flex-1 flex-col items-center justify-center gap-3 px-6"
          >
            <div className="flex w-full max-w-[340px] flex-col gap-2 rounded-xl border border-hairline bg-surface p-5">
              <div className="flex items-center justify-between text-[12.5px]">
                <span className="font-medium text-primary">
                  {hydrationProgress.phase === 'seeding'
                    ? 'Initializing 50,000-issue database'
                    : 'Hydrating workspace index'}
                </span>
                <span className="font-mono text-[11.5px] text-muted">{progressPct}%</span>
              </div>
              <div className="h-1.5 w-full overflow-hidden rounded-full bg-track">
                <div
                  className="h-full bg-accent transition-all duration-150"
                  style={{ width: `${Math.max(progressPct, 6)}%` }}
                />
              </div>
              <p className="font-mono text-[11px] text-muted">
                {hydrationProgress.loaded.toLocaleString()} /{' '}
                {hydrationProgress.total.toLocaleString()} issues indexed
              </p>
            </div>
          </div>
        ) : (
          <Suspense
            fallback={
              <div className="flex flex-1 items-center justify-center text-[12.5px] text-muted">
                Loading workspace view…
              </div>
            }
          >
            {viewMode === 'board' ? <KanbanBoard /> : <VirtualizedTable />}
          </Suspense>
        )}
      </main>

      {/* Lazy-loaded Overlays (keeps initial entry JS well below <150 KB gzipped) */}
      {selectedIssueId !== null && (
        <Suspense fallback={null}>
          <IssueDetailDrawer />
        </Suspense>
      )}

      {isCreateModalOpen && (
        <Suspense fallback={null}>
          <CreateIssueModal />
        </Suspense>
      )}

      {isCommandPaletteOpen && (
        <Suspense fallback={null}>
          <CommandPalette theme={theme} onToggleTheme={toggleTheme} />
        </Suspense>
      )}

      <ToastViewport />

      {/* WCAG 2.1 AA Polite Screen Reader Live Region */}
      <div className="sr-only" role="status" aria-live="polite" aria-atomic="true">
        {liveAnnouncement}
      </div>
    </div>
  );
};

export default App;
