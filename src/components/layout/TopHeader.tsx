import React from 'react';
import * as DropdownMenu from '@radix-ui/react-dropdown-menu';
import * as Switch from '@radix-ui/react-switch';
import * as Tooltip from '@radix-ui/react-tooltip';
import {
  ChevronDown,
  Columns3,
  Command,
  LayoutGrid,
  List,
  LogOut,
  Moon,
  PanelLeftOpen,
  Plus,
  Sun,
} from 'lucide-react';
import type { WorkspacePage } from '../../domain/types';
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

const PAGE_TITLES: Record<WorkspacePage, string> = {
  workboard: 'Sprint Workboard',
  my_issues: 'My Assigned Issues',
  triage: 'P0 Incident War Room',
  insights: 'Workspace Insights',
};

export const TopHeader: React.FC<TopHeaderProps> = ({
  theme,
  onToggleTheme,
  searchInputRef,
  onOpenCreateModal,
  telemetrySlot,
}) => {
  const activePage = useIssueStore((s) => s.activePage);
  const setActivePage = useIssueStore((s) => s.setActivePage);
  const viewMode = useIssueStore((s) => s.viewMode);
  const setViewMode = useIssueStore((s) => s.setViewMode);
  const showSummaryStrip = useIssueStore((s) => s.showSummaryStrip);
  const toggleSummaryStrip = useIssueStore((s) => s.toggleSummaryStrip);
  const isSidebarCollapsed = useIssueStore((s) => s.isSidebarCollapsed);
  const toggleSidebar = useIssueStore((s) => s.toggleSidebar);
  const openWelcomePortal = useIssueStore((s) => s.openWelcomePortal);
  const setCommandPaletteOpen = useIssueStore((s) => s.setCommandPaletteOpen);
  const simulateFailure = useIssueStore((s) => s.simulateFailure);
  const setSimulateFailure = useIssueStore((s) => s.setSimulateFailure);

  return (
    <Tooltip.Provider delayDuration={220}>
      <header className="sticky top-0 z-30 flex h-14 shrink-0 items-center justify-between border-b border-hairline bg-surface/90 px-4 backdrop-blur-md">
        {/* Left: Expand Sidebar (when minimized) + Context Breadcrumb + Segmented View Switcher */}
        <div className="flex items-center gap-3">
          {isSidebarCollapsed && (
            <button
              type="button"
              onClick={toggleSidebar}
              data-testid="header-expand-sidebar-button"
              aria-label="Expand navigation sidebar"
              title="Expand sidebar ([)"
              className="calm-transition hidden h-8 items-center gap-1.5 rounded-md border border-hairline bg-canvas px-2.5 text-[12px] font-medium text-secondary hover:border-accent hover:text-accent md:inline-flex"
            >
              <PanelLeftOpen className="h-3.5 w-3.5" strokeWidth={1.75} />
              <span>Expand</span>
            </button>
          )}
          {/* Mobile Page Switcher (visible below md where SidebarNav collapses) */}
          <DropdownMenu.Root>
            <DropdownMenu.Trigger asChild>
              <button
                type="button"
                className="calm-transition inline-flex h-8 items-center gap-1.5 rounded-md border border-hairline bg-canvas px-2.5 text-[12.5px] font-semibold text-primary md:hidden"
              >
                <span>{PAGE_TITLES[activePage]}</span>
                <ChevronDown className="h-3.5 w-3.5 text-muted" strokeWidth={1.75} />
              </button>
            </DropdownMenu.Trigger>
            <DropdownMenu.Portal>
              <DropdownMenu.Content
                align="start"
                sideOffset={6}
                className="z-50 min-w-[190px] rounded-xl border border-hairline bg-surface p-1 shadow-popover md:hidden"
              >
                {(['workboard', 'my_issues', 'triage', 'insights'] as const).map((page) => (
                  <DropdownMenu.Item
                    key={page}
                    onSelect={() => setActivePage(page)}
                    className="calm-transition cursor-pointer rounded-lg px-2.5 py-1.5 text-[12.5px] font-medium text-primary outline-none hover:bg-track"
                  >
                    {PAGE_TITLES[page]}
                  </DropdownMenu.Item>
                ))}
              </DropdownMenu.Content>
            </DropdownMenu.Portal>
          </DropdownMenu.Root>

          {/* Desktop Active Page Breadcrumb */}
          <div className="hidden items-center gap-2 md:flex">
            <span className="text-[12.5px] font-semibold tracking-tight text-primary">
              {PAGE_TITLES[activePage]}
            </span>
          </div>

          <div className="hidden h-4 w-px bg-hairline md:block" aria-hidden="true" />

          {/* Segmented View Switcher (Board | Table) */}
          <div
            role="group"
            aria-label="Workspace view switcher"
            className="inline-flex h-8 items-center rounded-lg border border-hairline bg-track p-0.5"
          >
            <button
              type="button"
              onClick={() => setViewMode('board')}
              aria-pressed={activePage === 'workboard' && viewMode === 'board'}
              data-testid="view-switch-board"
              className={`calm-transition inline-flex h-7 items-center gap-1.5 rounded-md px-2.5 text-[12px] font-medium ${
                activePage === 'workboard' && viewMode === 'board'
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
              aria-pressed={activePage === 'workboard' && viewMode === 'table'}
              data-testid="view-switch-table"
              className={`calm-transition inline-flex h-7 items-center gap-1.5 rounded-md px-2.5 text-[12px] font-medium ${
                activePage === 'workboard' && viewMode === 'table'
                  ? 'bg-surface text-primary shadow-2xs'
                  : 'text-secondary hover:text-primary'
              }`}
            >
              <List className="h-3.5 w-3.5" strokeWidth={1.75} />
              <span>Table</span>
            </button>
          </div>

          {activePage === 'workboard' && (
            <Tooltip.Root>
              <Tooltip.Trigger asChild>
                <button
                  type="button"
                  onClick={toggleSummaryStrip}
                  aria-pressed={showSummaryStrip}
                  aria-label="Toggle pipeline KPI summary strip"
                  className={`calm-transition hidden h-8 w-8 items-center justify-center rounded-md border lg:inline-flex ${
                    showSummaryStrip
                      ? 'border-accent/35 bg-accent-subtle text-accent'
                      : 'border-hairline bg-canvas text-muted hover:text-primary'
                  }`}
                >
                  <LayoutGrid className="h-3.5 w-3.5" strokeWidth={1.75} />
                </button>
              </Tooltip.Trigger>
              <Tooltip.Portal>
                <Tooltip.Content
                  side="bottom"
                  sideOffset={6}
                  className="z-50 rounded-md border border-hairline bg-surface px-2.5 py-1 text-[11px] text-secondary shadow-popover"
                >
                  {showSummaryStrip ? 'Hide KPI summary bar' : 'Show KPI summary bar'}
                </Tooltip.Content>
              </Tooltip.Portal>
            </Tooltip.Root>
          )}
        </div>

        {/* Center: Search + JQL + Filter Facets */}
        <FilterBar searchInputRef={searchInputRef} />

        {/* Right: Command Palette + Failure Switch + Telemetry + Theme + New Issue */}
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setCommandPaletteOpen(true)}
            aria-label="Open Command Palette"
            title="Command Palette (Ctrl+K / Cmd+K)"
            className="calm-transition hidden h-8 items-center gap-1 rounded-md border border-hairline bg-canvas px-2 font-mono text-[11px] text-muted hover:border-hairline-strong hover:text-primary 2xl:inline-flex"
          >
            <Command className="h-3 w-3" strokeWidth={1.75} />
            <span>K</span>
          </button>

          <Tooltip.Root>
            <Tooltip.Trigger asChild>
              <div
                className={`calm-transition hidden h-8 items-center gap-2 rounded-md border px-2.5 sm:inline-flex ${
                  simulateFailure
                    ? 'border-priority-p0/40 bg-priority-p0/5 text-priority-p0'
                    : 'border-hairline bg-canvas text-secondary'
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

          {telemetrySlot}

          <button
            type="button"
            onClick={onToggleTheme}
            aria-label={theme === 'dark' ? 'Switch to light theme' : 'Switch to dark theme'}
            data-testid="theme-toggle-button"
            className="calm-transition inline-flex h-8 w-8 items-center justify-center rounded-md border border-hairline bg-canvas text-secondary hover:border-hairline-strong hover:text-primary"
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
            className="calm-transition inline-flex h-8 items-center gap-1.5 rounded-md bg-accent px-3 text-[12.5px] font-medium text-white shadow-2xs hover:bg-accent-hover"
          >
            <Plus className="h-3.5 w-3.5" strokeWidth={2} />
            <span>New Issue</span>
          </button>

          <button
            type="button"
            onClick={openWelcomePortal}
            data-testid="header-logout-button"
            aria-label="Log out to Welcome Portal"
            title="Log out to Welcome Portal"
            className="calm-transition inline-flex h-8 items-center gap-1.5 rounded-md border border-hairline bg-canvas px-2.5 text-[12px] font-medium text-secondary hover:border-priority-p0/40 hover:bg-priority-p0/5 hover:text-priority-p0"
          >
            <LogOut className="h-3.5 w-3.5" strokeWidth={1.75} />
            <span className="hidden lg:inline">Log Out</span>
          </button>
        </div>
      </header>
    </Tooltip.Provider>
  );
};
