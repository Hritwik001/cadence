import React, { Suspense, lazy, useEffect, useRef } from 'react';
import { BoardSummaryStrip } from './components/board/BoardSummaryStrip';
import { FilterBar } from './components/layout/FilterBar';
import { MobileBottomNav } from './components/layout/MobileNav';
import { SidebarNav } from './components/layout/SidebarNav';
import { TelemetryPill } from './components/layout/TelemetryPill';
import { TopHeader } from './components/layout/TopHeader';
import { ToastViewport } from './components/ui/ToastViewport';
import { useKeyboardShortcuts } from './hooks/useKeyboardShortcuts';
import { useTheme } from './hooks/useTheme';
import { tabSync } from './services/tabSync';
import { useIssueStore } from './store/useIssueStore';

const WelcomePortal = lazy(async () => {
  const mod = await import('./components/views/WelcomePortal');
  return { default: mod.WelcomePortal };
});

const KanbanBoard = lazy(async () => {
  const mod = await import('./components/board/KanbanBoard');
  return { default: mod.KanbanBoard };
});

const VirtualizedTable = lazy(async () => {
  const mod = await import('./components/table/VirtualizedTable');
  return { default: mod.VirtualizedTable };
});

const MyIssuesView = lazy(async () => {
  const mod = await import('./components/views/MyIssuesView');
  return { default: mod.MyIssuesView };
});

const TriageWarRoomView = lazy(async () => {
  const mod = await import('./components/views/TriageWarRoomView');
  return { default: mod.TriageWarRoomView };
});

const WorkspaceInsightsView = lazy(async () => {
  const mod = await import('./components/views/WorkspaceInsightsView');
  return { default: mod.WorkspaceInsightsView };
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
  const hasEnteredWorkspace = useIssueStore((s) => s.hasEnteredWorkspace);
  const isHydrating = useIssueStore((s) => s.isHydrating);
  const hydrationProgress = useIssueStore((s) => s.hydrationProgress);
  const activePage = useIssueStore((s) => s.activePage);
  const viewMode = useIssueStore((s) => s.viewMode);
  const selectedIssueId = useIssueStore((s) => s.selectedIssueId);
  const isCreateModalOpen = useIssueStore((s) => s.isCreateModalOpen);
  const isCommandPaletteOpen = useIssueStore((s) => s.isCommandPaletteOpen);
  const liveAnnouncement = useIssueStore((s) => s.liveAnnouncement);

  // Hydrate 50,000-issue IndexedDB & Web Worker in background immediately on arrival
  useEffect(() => {
    void hydrateWorkspace();
  }, [hydrateWorkspace]);

  useEffect(() => {
    const unsubscribe = tabSync.start((message) => {
      void applyExternalTabMessage(message);
    });
    return unsubscribe;
  }, [applyExternalTabMessage]);

  if (!hasEnteredWorkspace) {
    return (
      <>
        <Suspense
          fallback={
            <div className="flex h-screen w-screen items-center justify-center bg-canvas text-[12.5px] text-muted">
              Loading Cadence…
            </div>
          }
        >
          <WelcomePortal theme={theme} onToggleTheme={toggleTheme} />
        </Suspense>
        <div className="sr-only" role="status" aria-live="polite" aria-atomic="true">
          {liveAnnouncement}
        </div>
      </>
    );
  }

  const progressPct =
    hydrationProgress.total > 0
      ? Math.round((hydrationProgress.loaded / hydrationProgress.total) * 100)
      : 0;

  const renderActiveWorkspaceView = () => {
    if (activePage === 'my_issues') {
      return <MyIssuesView />;
    }
    if (activePage === 'triage') {
      return <TriageWarRoomView />;
    }
    if (activePage === 'insights') {
      return <WorkspaceInsightsView />;
    }
    return viewMode === 'board' ? <KanbanBoard /> : <VirtualizedTable />;
  };

  return (
    <div className="flex h-[100dvh] w-screen overflow-hidden bg-canvas text-primary">
      <SidebarNav />

      <div className="flex min-w-0 flex-1 flex-col overflow-hidden">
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
              <div className="elevated-card flex w-full max-w-[360px] flex-col gap-2.5 rounded-2xl border border-hairline bg-surface p-5">
                <div className="flex items-center justify-between text-[12.5px]">
                  <span className="font-semibold text-primary">
                    {hydrationProgress.phase === 'seeding'
                      ? 'Initializing 50,000-issue database'
                      : 'Hydrating workspace index'}
                  </span>
                  <span className="font-mono text-[11.5px] text-accent">
                    {progressPct}%
                  </span>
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
            <>
              {activePage === 'workboard' && (
                <>
                  <FilterBar />
                  <BoardSummaryStrip />
                </>
              )}
              <Suspense
                fallback={
                  <div className="flex flex-1 items-center justify-center text-[12.5px] text-muted">
                    Loading workspace view…
                  </div>
                }
              >
                {renderActiveWorkspaceView()}
              </Suspense>
            </>
          )}
        </main>

        <MobileBottomNav />
      </div>

      {/* Lazy-loaded Overlays */}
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
