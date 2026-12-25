import React, { useState } from 'react';
import * as Switch from '@radix-ui/react-switch';
import * as Tooltip from '@radix-ui/react-tooltip';
import {
  Command,
  LogOut,
  Menu,
  Moon,
  PanelLeftOpen,
  Plus,
  Search,
  Sun,
  X,
} from 'lucide-react';
import type { WorkspacePage } from '../../domain/types';
import type { ThemeMode } from '../../hooks/useTheme';
import { useIssueStore } from '../../store/useIssueStore';
import { MobileNavDrawer } from './MobileNav';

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
  const [mobileMenuOpen, setMobileMenuOpen] = useState<boolean>(false);

  const activePage = useIssueStore((s) => s.activePage);
  const query = useIssueStore((s) => s.filters.query);
  const setSearchQuery = useIssueStore((s) => s.setSearchQuery);
  const isSidebarCollapsed = useIssueStore((s) => s.isSidebarCollapsed);
  const toggleSidebar = useIssueStore((s) => s.toggleSidebar);
  const openWelcomePortal = useIssueStore((s) => s.openWelcomePortal);
  const setCommandPaletteOpen = useIssueStore((s) => s.setCommandPaletteOpen);
  const simulateFailure = useIssueStore((s) => s.simulateFailure);
  const setSimulateFailure = useIssueStore((s) => s.setSimulateFailure);

  return (
    <Tooltip.Provider delayDuration={220}>
      <header className="sticky top-0 z-30 flex shrink-0 flex-wrap items-center justify-between gap-x-4 gap-y-2 border-b border-hairline bg-surface/90 px-3 py-2 backdrop-blur-md md:h-14 md:flex-nowrap md:px-5 md:py-0">
        {/* Left: Mobile Menu Trigger + Expand Sidebar + Crisp Non-Wrapping Page Title */}
        <div className="order-1 flex shrink-0 items-center gap-2.5">
          <button
            type="button"
            onClick={() => setMobileMenuOpen(true)}
            aria-label="Open workspace navigation menu"
            data-testid="mobile-menu-button"
            className="calm-transition inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-md border border-hairline bg-canvas text-secondary hover:text-primary md:hidden"
          >
            <Menu className="h-4 w-4" strokeWidth={1.75} />
          </button>

          {isSidebarCollapsed && (
            <button
              type="button"
              onClick={toggleSidebar}
              data-testid="header-expand-sidebar-button"
              aria-label="Expand navigation sidebar"
              title="Expand sidebar ([)"
              className="calm-transition hidden h-8 shrink-0 items-center gap-1.5 whitespace-nowrap rounded-md border border-hairline bg-canvas px-2.5 text-[12px] font-medium text-secondary hover:border-accent hover:text-accent md:inline-flex"
            >
              <PanelLeftOpen className="h-3.5 w-3.5" strokeWidth={1.75} />
              <span>Expand</span>
            </button>
          )}

          <span className="shrink-0 whitespace-nowrap text-[13.5px] font-semibold tracking-tight text-primary">
            {PAGE_TITLES[activePage]}
          </span>
        </div>

        {/* Center: Clean Search Input (Shown on Workboard with generous breathing room) */}
        {activePage === 'workboard' ? (
          <div className="order-3 flex w-full basis-full items-center justify-center md:order-2 md:w-auto md:min-w-[180px] md:max-w-[360px] md:basis-auto md:flex-1">
            <div className="relative w-full">
              <Search
                className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-muted"
                strokeWidth={1.75}
              />
              <input
                ref={searchInputRef}
                type="text"
                value={query}
                onChange={(e) => {
                  void setSearchQuery(e.target.value);
                }}
                placeholder="Search 50,000 issues or priority:P0..."
                aria-label="Search issues or filter with JQL tokens"
                data-testid="global-search-input"
                className="calm-transition h-8 w-full rounded-md border border-hairline bg-canvas pl-8 pr-8 text-[12.5px] text-primary placeholder:text-muted hover:border-hairline-strong focus:border-accent focus:bg-surface focus:outline-none md:pr-10"
              />
              {query.length > 0 ? (
                <button
                  type="button"
                  onClick={() => {
                    void setSearchQuery('');
                    searchInputRef.current?.focus();
                  }}
                  aria-label="Clear search query"
                  className="calm-transition absolute right-2 top-1/2 -translate-y-1/2 rounded p-0.5 text-muted hover:text-primary"
                >
                  <X className="h-3.5 w-3.5" strokeWidth={1.75} />
                </button>
              ) : (
                <kbd className="pointer-events-none absolute right-2 top-1/2 hidden -translate-y-1/2 rounded border border-hairline bg-track px-1.5 py-0.5 font-mono text-[10px] text-muted md:inline-block">
                  /
                </kbd>
              )}
            </div>
          </div>
        ) : (
          <div className="hidden flex-1 md:order-2 md:block" />
        )}

        {/* Right: Non-Wrapping Controls (Failure Switch + Telemetry + Theme + New Issue + Log Out) */}
        <div className="order-2 flex shrink-0 items-center gap-2 md:order-3">
          <button
            type="button"
            onClick={() => setCommandPaletteOpen(true)}
            aria-label="Open Command Palette"
            title="Command Palette (Ctrl+K / Cmd+K)"
            className="calm-transition hidden h-8 shrink-0 items-center gap-1 whitespace-nowrap rounded-md border border-hairline bg-canvas px-2 font-mono text-[11px] text-muted hover:border-hairline-strong hover:text-primary 2xl:inline-flex"
          >
            <Command className="h-3 w-3" strokeWidth={1.75} />
            <span>K</span>
          </button>

          <Tooltip.Root>
            <Tooltip.Trigger asChild>
              <div
                className={`calm-transition hidden h-8 shrink-0 items-center gap-2 whitespace-nowrap rounded-md border px-2.5 lg:inline-flex ${
                  simulateFailure
                    ? 'border-priority-p0/40 bg-priority-p0/5 text-priority-p0'
                    : 'border-hairline bg-canvas text-secondary'
                }`}
              >
                <label
                  htmlFor="simulate-api-failure-switch"
                  className="shrink-0 cursor-pointer select-none whitespace-nowrap text-[11.5px] font-medium"
                >
                  Simulate API Failure
                </label>
                <Switch.Root
                  id="simulate-api-failure-switch"
                  data-testid="simulate-failure-switch"
                  checked={simulateFailure}
                  onCheckedChange={setSimulateFailure}
                  className={`calm-transition relative h-4 w-7 shrink-0 cursor-pointer rounded-full border outline-none ${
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
            className="calm-transition inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-md border border-hairline bg-canvas text-secondary hover:border-hairline-strong hover:text-primary"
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
            className="calm-transition inline-flex h-8 shrink-0 items-center gap-1.5 whitespace-nowrap rounded-md bg-accent px-2.5 text-[12px] font-medium text-white shadow-2xs hover:bg-accent-hover sm:px-3 sm:text-[12.5px]"
          >
            <Plus className="h-3.5 w-3.5 shrink-0" strokeWidth={2} />
            <span className="hidden sm:inline">New Issue</span>
            <span className="sm:hidden">New</span>
          </button>

          <button
            type="button"
            onClick={openWelcomePortal}
            data-testid="header-logout-button"
            aria-label="Log out to Welcome Portal"
            title="Log out to Welcome Portal"
            className="calm-transition inline-flex h-8 shrink-0 items-center gap-1.5 whitespace-nowrap rounded-md border border-hairline bg-canvas px-2.5 text-[12px] font-medium text-secondary hover:border-priority-p0/40 hover:bg-priority-p0/5 hover:text-priority-p0"
          >
            <LogOut className="h-3.5 w-3.5 shrink-0" strokeWidth={1.75} />
            <span>Log Out</span>
          </button>
        </div>
      </header>

      <MobileNavDrawer open={mobileMenuOpen} onOpenChange={setMobileMenuOpen} />
    </Tooltip.Provider>
  );
};
