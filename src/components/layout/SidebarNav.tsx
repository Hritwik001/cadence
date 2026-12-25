import React from 'react';
import * as DropdownMenu from '@radix-ui/react-dropdown-menu';
import {
  BarChart3,
  Check,
  ChevronsUpDown,
  Compass,
  Flame,
  FolderKanban,
  Layers,
  LogOut,
  PanelLeftClose,
  PanelLeftOpen,
  ShieldAlert,
  Sparkles,
  UserCheck,
} from 'lucide-react';
import { ASSIGNEES, ASSIGNEE_ROLES } from '../../domain/types';
import type { WorkspacePage } from '../../domain/types';
import { useIssueStore } from '../../store/useIssueStore';
import { Avatar } from '../ui/Avatar';

interface NavItemConfig {
  id: WorkspacePage;
  label: string;
  shortcut: string;
  badgeText: string;
  badgeTone: 'neutral' | 'indigo' | 'crimson' | 'emerald';
  icon: React.ReactNode;
}

const BADGE_TONE_CLASSES: Record<NavItemConfig['badgeTone'], string> = {
  neutral: 'border-hairline bg-surface text-secondary',
  indigo: 'border-indigo-500/25 bg-indigo-500/10 text-indigo-700 dark:text-indigo-300',
  crimson: 'border-priority-p0/30 bg-priority-p0/10 text-priority-p0',
  emerald: 'border-emerald-500/25 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300',
};

export const SidebarNav: React.FC = () => {
  const activePage = useIssueStore((s) => s.activePage);
  const setActivePage = useIssueStore((s) => s.setActivePage);
  const openWelcomePortal = useIssueStore((s) => s.openWelcomePortal);
  const currentUser = useIssueStore((s) => s.currentUser);
  const setCurrentUser = useIssueStore((s) => s.setCurrentUser);
  const isCollapsed = useIssueStore((s) => s.isSidebarCollapsed);
  const toggleSidebar = useIssueStore((s) => s.toggleSidebar);
  const workspaceStats = useIssueStore((s) => s.workspaceStats);
  const navigateToFilteredWorkboard = useIssueStore((s) => s.navigateToFilteredWorkboard);

  const myStats = workspaceStats.byAssignee[currentUser];
  const myActiveCount = myStats ? myStats.total - myStats.done : 0;
  const totalIssues = workspaceStats.totalIssues;
  const doneCount = workspaceStats.byStatus.done;
  const completionPct =
    totalIssues > 0 ? ((doneCount / totalIssues) * 100).toFixed(1) : '0.0';

  const navItems: NavItemConfig[] = [
    {
      id: 'workboard',
      label: 'Workboard',
      shortcut: '1',
      badgeText: totalIssues > 0 ? `${Math.round(totalIssues / 1000)}k` : '0',
      badgeTone: 'neutral',
      icon: <FolderKanban className="h-4 w-4 shrink-0" strokeWidth={1.75} />,
    },
    {
      id: 'my_issues',
      label: 'My Issues',
      shortcut: '2',
      badgeText: myActiveCount.toLocaleString(),
      badgeTone: 'indigo',
      icon: <UserCheck className="h-4 w-4 shrink-0" strokeWidth={1.75} />,
    },
    {
      id: 'triage',
      label: 'P0 War Room',
      shortcut: '3',
      badgeText: workspaceStats.openP0Count.toLocaleString(),
      badgeTone: 'crimson',
      icon: <Flame className="h-4 w-4 shrink-0" strokeWidth={1.75} />,
    },
    {
      id: 'insights',
      label: 'Workspace Insights',
      shortcut: '4',
      badgeText: `${completionPct}%`,
      badgeTone: 'emerald',
      icon: <BarChart3 className="h-4 w-4 shrink-0" strokeWidth={1.75} />,
    },
  ];

  return (
    <aside
      aria-label="Workspace navigation"
      data-testid="workspace-sidebar"
      className={`calm-transition hidden shrink-0 flex-col border-r border-hairline bg-sidebar select-none md:flex ${
        isCollapsed ? 'w-[62px]' : 'w-[244px]'
      }`}
    >
      {/* Top: Brand & Collapse / Expand Toggle */}
      <div
        className={`flex h-14 shrink-0 items-center border-b border-hairline ${
          isCollapsed ? 'justify-center px-2' : 'justify-between px-3.5'
        }`}
      >
        {isCollapsed ? (
          <button
            type="button"
            onClick={toggleSidebar}
            data-testid="sidebar-expand-top-button"
            aria-label="Expand sidebar"
            title="Expand sidebar ([)"
            className="calm-transition inline-flex h-8 w-8 items-center justify-center rounded-lg border border-hairline bg-surface text-secondary shadow-card hover:border-accent hover:text-accent"
          >
            <PanelLeftOpen className="h-4 w-4" strokeWidth={1.75} />
          </button>
        ) : (
          <>
            <button
              type="button"
              onClick={() => setActivePage('workboard')}
              className="flex items-center gap-2.5 text-left outline-none"
            >
              <span
                aria-hidden="true"
                className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-accent text-white shadow-2xs"
              >
                <Layers className="h-3.5 w-3.5" strokeWidth={2} />
              </span>
              <div className="flex flex-col">
                <span className="text-[13.5px] font-semibold leading-none tracking-tight text-primary">
                  Cadence
                </span>
                <span className="mt-1 font-mono text-[10px] leading-none text-muted">
                  ENTERPRISE CLOUD
                </span>
              </div>
            </button>

            <button
              type="button"
              onClick={toggleSidebar}
              data-testid="sidebar-collapse-top-button"
              aria-label="Collapse sidebar"
              title="Collapse sidebar ([)"
              className="calm-transition inline-flex h-7 w-7 items-center justify-center rounded-md text-muted hover:bg-track hover:text-primary"
            >
              <PanelLeftClose className="h-3.5 w-3.5" strokeWidth={1.75} />
            </button>
          </>
        )}
      </div>

      {/* Active Engineer Persona Switcher */}
      <div className="border-b border-hairline p-2.5">
        <DropdownMenu.Root>
          <DropdownMenu.Trigger asChild>
            <button
              type="button"
              data-testid="persona-switcher-trigger"
              aria-label={`Viewing as ${currentUser}. Switch active engineer`}
              className={`calm-transition elevated-card flex w-full items-center rounded-lg border border-hairline bg-surface text-left hover:border-hairline-strong ${
                isCollapsed ? 'justify-center p-1.5' : 'justify-between gap-2 px-2.5 py-2'
              }`}
            >
              <div className="flex min-w-0 items-center gap-2.5">
                <Avatar name={currentUser} size="md" />
                {!isCollapsed && (
                  <div className="min-w-0 flex-1">
                    <div className="truncate text-[12.5px] font-semibold leading-tight text-primary">
                      {currentUser}
                    </div>
                    <div className="truncate text-[10.5px] leading-tight text-muted">
                      {ASSIGNEE_ROLES[currentUser] ?? 'Senior Engineer'}
                    </div>
                  </div>
                )}
              </div>
              {!isCollapsed && (
                <ChevronsUpDown
                  className="h-3.5 w-3.5 shrink-0 text-muted"
                  strokeWidth={1.75}
                />
              )}
            </button>
          </DropdownMenu.Trigger>

          <DropdownMenu.Portal>
            <DropdownMenu.Content
              align="start"
              sideOffset={6}
              className="z-50 w-[252px] rounded-xl border border-hairline bg-surface p-1.5 shadow-popover"
            >
              <div className="px-2.5 py-1.5 text-[10.5px] font-semibold uppercase tracking-wider text-muted">
                Switch Active Engineer Persona
              </div>
              {ASSIGNEES.map((engineer) => {
                const isSelected = engineer === currentUser;
                const count = workspaceStats.byAssignee[engineer]?.total ?? 0;
                return (
                  <DropdownMenu.Item
                    key={engineer}
                    data-testid={`persona-option-${engineer}`}
                    onSelect={() => setCurrentUser(engineer)}
                    className="calm-transition flex cursor-pointer select-none items-center justify-between rounded-lg px-2.5 py-1.5 text-[12.5px] text-primary outline-none hover:bg-track focus:bg-track"
                  >
                    <span className="flex min-w-0 items-center gap-2.5">
                      <Avatar name={engineer} size="sm" />
                      <span className="truncate font-medium">{engineer}</span>
                    </span>
                    <span className="flex items-center gap-1.5">
                      <span className="font-mono text-[10.5px] text-muted">
                        {count.toLocaleString()}
                      </span>
                      {isSelected && (
                        <Check className="h-3.5 w-3.5 text-accent" strokeWidth={2} />
                      )}
                    </span>
                  </DropdownMenu.Item>
                );
              })}
            </DropdownMenu.Content>
          </DropdownMenu.Portal>
        </DropdownMenu.Root>
      </div>

      {/* Primary Workspace Pages */}
      <nav className="flex flex-1 flex-col gap-1 overflow-y-auto p-2.5">
        {!isCollapsed && (
          <div className="px-2 pb-1 pt-0.5 text-[10.5px] font-semibold uppercase tracking-wider text-muted">
            Workspace Views
          </div>
        )}

        {navItems.map((item) => {
          const isActive = activePage === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => setActivePage(item.id)}
              data-testid={`nav-page-${item.id}`}
              title={isCollapsed ? `${item.label} (${item.shortcut})` : undefined}
              aria-current={isActive ? 'page' : undefined}
              className={`calm-transition group relative flex items-center rounded-lg text-[12.5px] font-medium ${
                isCollapsed ? 'justify-center p-2.5' : 'justify-between px-2.5 py-2'
              } ${
                isActive
                  ? 'bg-surface text-primary shadow-card ring-1 ring-hairline'
                  : 'text-secondary hover:bg-track/70 hover:text-primary'
              }`}
            >
              {isActive && (
                <span
                  aria-hidden="true"
                  className="absolute left-0 top-1/2 h-4 w-[3px] -translate-y-1/2 rounded-r-full bg-accent"
                />
              )}
              <span className="flex items-center gap-2.5">
                <span
                  className={
                    isActive ? 'text-accent' : 'text-muted group-hover:text-secondary'
                  }
                >
                  {item.icon}
                </span>
                {!isCollapsed && <span>{item.label}</span>}
              </span>

              {!isCollapsed && (
                <span
                  className={`rounded-md border px-1.5 py-0.5 font-mono text-[10px] font-medium leading-none ${BADGE_TONE_CLASSES[item.badgeTone]}`}
                >
                  {item.badgeText}
                </span>
              )}
            </button>
          );
        })}

        {/* Saved Enterprise Smart Views */}
        {!isCollapsed && (
          <div className="mt-4 flex flex-col gap-1 border-t border-hairline pt-3">
            <div className="px-2 pb-1 text-[10.5px] font-semibold uppercase tracking-wider text-muted">
              Smart Views
            </div>

            <button
              type="button"
              onClick={() => {
                void navigateToFilteredWorkboard({
                  categories: ['Frontend'],
                  priorities: ['P0', 'P1'],
                });
              }}
              className="calm-transition flex items-center justify-between rounded-lg px-2.5 py-1.5 text-left text-[12px] text-secondary hover:bg-track/70 hover:text-primary"
            >
              <span className="flex items-center gap-2">
                <Sparkles className="h-3.5 w-3.5 text-indigo-500" strokeWidth={1.75} />
                <span>Frontend P0/P1</span>
              </span>
              <span className="font-mono text-[10px] text-muted">
                {workspaceStats.byCategory.Frontend.toLocaleString()}
              </span>
            </button>

            <button
              type="button"
              onClick={() => {
                void navigateToFilteredWorkboard({
                  categories: ['Security'],
                });
              }}
              className="calm-transition flex items-center justify-between rounded-lg px-2.5 py-1.5 text-left text-[12px] text-secondary hover:bg-track/70 hover:text-primary"
            >
              <span className="flex items-center gap-2">
                <ShieldAlert className="h-3.5 w-3.5 text-rose-500" strokeWidth={1.75} />
                <span>Security Audits</span>
              </span>
              <span className="font-mono text-[10px] text-muted">
                {workspaceStats.byCategory.Security.toLocaleString()}
              </span>
            </button>

            <button
              type="button"
              onClick={() => {
                void navigateToFilteredWorkboard({
                  query: 'status:in_review',
                });
              }}
              className="calm-transition flex items-center justify-between rounded-lg px-2.5 py-1.5 text-left text-[12px] text-secondary hover:bg-track/70 hover:text-primary"
            >
              <span className="flex items-center gap-2">
                <span className="h-2 w-2 rounded-full bg-amber-500" />
                <span>Code Review Queue</span>
              </span>
              <span className="font-mono text-[10px] text-muted">
                {workspaceStats.byStatus.in_review.toLocaleString()}
              </span>
            </button>

            <button
              type="button"
              onClick={openWelcomePortal}
              data-testid="sidebar-welcome-portal-button"
              className="calm-transition mt-1 flex items-center justify-between rounded-lg px-2.5 py-1.5 text-left text-[12px] text-secondary hover:bg-track/70 hover:text-primary"
            >
              <span className="flex items-center gap-2">
                <Compass className="h-3.5 w-3.5 text-accent" strokeWidth={1.75} />
                <span>Welcome Portal</span>
              </span>
              <span className="font-mono text-[10px] text-muted">Home</span>
            </button>
          </div>
        )}
      </nav>

      {/* Footer: Release Velocity Mini-Meter + Log Out & Expand Controls */}
      <div className="flex flex-col gap-2 border-t border-hairline p-3">
        {isCollapsed ? (
          <>
            <button
              type="button"
              onClick={toggleSidebar}
              aria-label="Expand sidebar"
              title="Expand sidebar ([)"
              className="calm-transition flex h-8 w-full items-center justify-center rounded-md border border-hairline bg-surface text-secondary hover:border-accent hover:text-accent"
            >
              <PanelLeftOpen className="h-4 w-4" strokeWidth={1.75} />
            </button>
            <button
              type="button"
              onClick={openWelcomePortal}
              aria-label="Log out to Welcome Portal"
              title="Log Out"
              className="calm-transition flex h-8 w-full items-center justify-center rounded-md text-muted hover:bg-priority-p0/10 hover:text-priority-p0"
            >
              <LogOut className="h-4 w-4" strokeWidth={1.75} />
            </button>
          </>
        ) : (
          <>
            <div className="rounded-lg border border-hairline bg-surface p-2.5">
              <div className="flex items-center justify-between text-[11px]">
                <span className="font-medium text-secondary">Release Completion</span>
                <span className="font-mono font-semibold text-primary">
                  {completionPct}%
                </span>
              </div>
              <div className="mt-1.5 flex h-1.5 w-full overflow-hidden rounded-full bg-track">
                <div
                  className="h-full bg-emerald-500 transition-all duration-300"
                  style={{ width: `${completionPct}%` }}
                />
              </div>
              <div className="mt-1.5 flex items-center justify-between font-mono text-[10px] text-muted">
                <span>{doneCount.toLocaleString()} shipped</span>
                <span>{totalIssues.toLocaleString()} total</span>
              </div>
            </div>

            <button
              type="button"
              onClick={openWelcomePortal}
              data-testid="sidebar-logout-button"
              className="calm-transition flex h-8 w-full items-center justify-center gap-2 rounded-lg border border-hairline bg-surface px-3 text-[12px] font-medium text-secondary hover:border-priority-p0/35 hover:bg-priority-p0/5 hover:text-priority-p0"
            >
              <LogOut className="h-3.5 w-3.5" strokeWidth={1.75} />
              <span>Log Out</span>
            </button>
          </>
        )}
      </div>
    </aside>
  );
};
