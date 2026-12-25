import React from 'react';
import * as Dialog from '@radix-ui/react-dialog';
import * as Switch from '@radix-ui/react-switch';
import {
  BarChart3,
  Check,
  Flame,
  FolderKanban,
  Layers,
  LogOut,
  ShieldAlert,
  Sparkles,
  UserCheck,
  X,
} from 'lucide-react';
import { ASSIGNEES, ASSIGNEE_ROLES } from '../../domain/types';
import type { WorkspacePage } from '../../domain/types';
import { useIssueStore } from '../../store/useIssueStore';
import { Avatar } from '../ui/Avatar';

interface MobileNavDrawerProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export const MobileNavDrawer: React.FC<MobileNavDrawerProps> = ({ open, onOpenChange }) => {
  const activePage = useIssueStore((s) => s.activePage);
  const setActivePage = useIssueStore((s) => s.setActivePage);
  const currentUser = useIssueStore((s) => s.currentUser);
  const setCurrentUser = useIssueStore((s) => s.setCurrentUser);
  const simulateFailure = useIssueStore((s) => s.simulateFailure);
  const setSimulateFailure = useIssueStore((s) => s.setSimulateFailure);
  const workspaceStats = useIssueStore((s) => s.workspaceStats);
  const navigateToFilteredWorkboard = useIssueStore((s) => s.navigateToFilteredWorkboard);
  const openWelcomePortal = useIssueStore((s) => s.openWelcomePortal);

  const myStats = workspaceStats.byAssignee[currentUser];
  const myActiveCount = myStats ? myStats.total - myStats.done : 0;
  const totalIssues = workspaceStats.totalIssues;
  const doneCount = workspaceStats.byStatus.done;
  const completionPct =
    totalIssues > 0 ? ((doneCount / totalIssues) * 100).toFixed(1) : '0.0';

  const go = (page: WorkspacePage) => {
    onOpenChange(false);
    React.startTransition(() => {
      setActivePage(page);
    });
  };

  return (
    <Dialog.Root open={open} onOpenChange={onOpenChange}>
      <Dialog.Portal>
        <Dialog.Overlay className="overlay-enter fixed inset-0 z-50 bg-black/40 md:hidden" />
        <Dialog.Content
          aria-describedby={undefined}
          data-testid="mobile-nav-drawer"
          className=" overlay-enter fixed bottom-0 left-0 top-0 z-[55] flex w-[288px] max-w-[85vw] flex-col border-r border-hairline bg-sidebar text-primary shadow-popover outline-none md:hidden"
        >
          {/* Drawer Header */}
          <div className="flex h-13 shrink-0 items-center justify-between border-b border-hairline px-4 py-3">
            <div className="flex items-center gap-2.5">
              <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-accent text-white">
                <Layers className="h-3.5 w-3.5" strokeWidth={2} />
              </span>
              <div>
                <Dialog.Title className="text-[13.5px] font-semibold leading-none text-primary">
                  Cadence
                </Dialog.Title>
                <span className="mt-0.5 block font-mono text-[9.5px] text-muted">
                  50K CLOUD WORKSPACE
                </span>
              </div>
            </div>
            <Dialog.Close asChild>
              <button
                type="button"
                aria-label="Close navigation menu"
                className="calm-transition inline-flex h-7 w-7 items-center justify-center rounded-md text-muted hover:bg-track hover:text-primary"
              >
                <X className="h-4 w-4" strokeWidth={1.75} />
              </button>
            </Dialog.Close>
          </div>

          <div className="cadence-scroll flex flex-1 flex-col gap-4 overflow-y-auto p-3.5">
            {/* Engineer Persona Selector */}
            <div className="rounded-xl border border-hairline bg-surface p-3">
              <div className="text-[10px] font-semibold uppercase tracking-wider text-muted">
                Active Engineer Persona
              </div>
              <div className="mt-2 flex items-center gap-2.5">
                <Avatar name={currentUser} size="md" />
                <div className="min-w-0 flex-1">
                  <div className="truncate text-[12.5px] font-semibold text-primary">
                    {currentUser}
                  </div>
                  <div className="truncate text-[10.5px] text-muted">
                    {ASSIGNEE_ROLES[currentUser]}
                  </div>
                </div>
              </div>
              <select
                aria-label="Switch active engineer persona"
                value={currentUser}
                onChange={(e) => setCurrentUser(e.target.value)}
                className="mt-2.5 h-8 w-full rounded-md border border-hairline bg-canvas px-2 text-[12px] font-medium text-primary outline-none focus:border-accent"
              >
                {ASSIGNEES.map((person) => (
                  <option key={person} value={person}>
                    {person} (
                    {(workspaceStats.byAssignee[person]?.total ?? 0).toLocaleString()})
                  </option>
                ))}
              </select>
            </div>

            {/* Primary Navigation */}
            <div className="flex flex-col gap-1">
              <div className="px-2 pb-1 text-[10px] font-semibold uppercase tracking-wider text-muted">
                Workspace Views
              </div>

              <button
                type="button"
                onClick={() => go('workboard')}
                className={`calm-transition flex items-center justify-between rounded-lg px-3 py-2 text-[13px] font-medium ${
                  activePage === 'workboard'
                    ? 'bg-surface text-primary shadow-card ring-1 ring-hairline'
                    : 'text-secondary hover:bg-track'
                }`}
              >
                <span className="flex items-center gap-2.5">
                  <FolderKanban className="h-4 w-4 text-accent" strokeWidth={1.75} />
                  <span>Workboard</span>
                </span>
                <span className="font-mono text-[10.5px] text-muted">
                  {Math.round(totalIssues / 1000)}k
                </span>
              </button>

              <button
                type="button"
                onClick={() => go('my_issues')}
                className={`calm-transition flex items-center justify-between rounded-lg px-3 py-2 text-[13px] font-medium ${
                  activePage === 'my_issues'
                    ? 'bg-surface text-primary shadow-card ring-1 ring-hairline'
                    : 'text-secondary hover:bg-track'
                }`}
              >
                <span className="flex items-center gap-2.5">
                  <UserCheck className="h-4 w-4 text-indigo-500" strokeWidth={1.75} />
                  <span>My Issues</span>
                </span>
                <span className="font-mono text-[10.5px] text-indigo-600 dark:text-indigo-400">
                  {myActiveCount.toLocaleString()}
                </span>
              </button>

              <button
                type="button"
                onClick={() => go('triage')}
                className={`calm-transition flex items-center justify-between rounded-lg px-3 py-2 text-[13px] font-medium ${
                  activePage === 'triage'
                    ? 'bg-surface text-primary shadow-card ring-1 ring-hairline'
                    : 'text-secondary hover:bg-track'
                }`}
              >
                <span className="flex items-center gap-2.5">
                  <Flame className="h-4 w-4 text-priority-p0" strokeWidth={1.75} />
                  <span>P0 War Room</span>
                </span>
                <span className="font-mono text-[10.5px] text-priority-p0">
                  {workspaceStats.openP0Count.toLocaleString()}
                </span>
              </button>

              <button
                type="button"
                onClick={() => go('insights')}
                className={`calm-transition flex items-center justify-between rounded-lg px-3 py-2 text-[13px] font-medium ${
                  activePage === 'insights'
                    ? 'bg-surface text-primary shadow-card ring-1 ring-hairline'
                    : 'text-secondary hover:bg-track'
                }`}
              >
                <span className="flex items-center gap-2.5">
                  <BarChart3 className="h-4 w-4 text-emerald-500" strokeWidth={1.75} />
                  <span>Workspace Insights</span>
                </span>
                <span className="font-mono text-[10.5px] text-emerald-600 dark:text-emerald-400">
                  {completionPct}%
                </span>
              </button>
            </div>

            {/* Smart Presets */}
            <div className="flex flex-col gap-1 border-t border-hairline pt-3">
              <div className="px-2 pb-1 text-[10px] font-semibold uppercase tracking-wider text-muted">
                Smart Filters
              </div>
              <button
                type="button"
                onClick={() => {
                  onOpenChange(false);
                  void navigateToFilteredWorkboard({
                    categories: ['Frontend'],
                    priorities: ['P0', 'P1'],
                  });
                }}
                className="calm-transition flex items-center justify-between rounded-lg px-3 py-1.5 text-[12.5px] text-secondary hover:bg-track"
              >
                <span className="flex items-center gap-2">
                  <Sparkles className="h-3.5 w-3.5 text-indigo-500" strokeWidth={1.75} />
                  <span>Frontend P0/P1</span>
                </span>
                <Check className="h-3 w-3 opacity-0" />
              </button>

              <button
                type="button"
                onClick={() => {
                  onOpenChange(false);
                  void navigateToFilteredWorkboard({
                    categories: ['Security'],
                  });
                }}
                className="calm-transition flex items-center justify-between rounded-lg px-3 py-1.5 text-[12.5px] text-secondary hover:bg-track"
              >
                <span className="flex items-center gap-2">
                  <ShieldAlert className="h-3.5 w-3.5 text-rose-500" strokeWidth={1.75} />
                  <span>Security Audits</span>
                </span>
              </button>
            </div>

            {/* Mobile Simulate API Failure Switch */}
            <div className="flex items-center justify-between rounded-xl border border-hairline bg-surface px-3 py-2.5">
              <div>
                <div className="text-[12px] font-medium text-primary">
                  Simulate API Failure
                </div>
                <div className="text-[10.5px] text-muted">
                  Test optimistic rollback toast
                </div>
              </div>
              <Switch.Root
                checked={simulateFailure}
                onCheckedChange={setSimulateFailure}
                className={`calm-transition relative h-5 w-9 cursor-pointer rounded-full border outline-none ${
                  simulateFailure
                    ? 'border-priority-p0 bg-priority-p0'
                    : 'border-hairline-strong bg-track'
                }`}
              >
                <Switch.Thumb
                  className={`block h-3.5 w-3.5 rounded-full bg-white transition-transform duration-150 ${
                    simulateFailure ? 'translate-x-4' : 'translate-x-0.5'
                  }`}
                />
              </Switch.Root>
            </div>
          </div>

          {/* Drawer Footer */}
          <div className="border-t border-hairline p-3.5">
            <button
              type="button"
              onClick={() => {
                onOpenChange(false);
                openWelcomePortal();
              }}
              className="calm-transition flex h-9 w-full items-center justify-center gap-2 rounded-lg border border-hairline bg-surface text-[12.5px] font-medium text-secondary hover:border-priority-p0/40 hover:text-priority-p0"
            >
              <LogOut className="h-3.5 w-3.5" strokeWidth={1.75} />
              <span>Log Out to Welcome Portal</span>
            </button>
          </div>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
};

export const MobileBottomNav: React.FC = () => {
  const activePage = useIssueStore((s) => s.activePage);
  const setActivePage = useIssueStore((s) => s.setActivePage);
  const openP0Count = useIssueStore((s) => s.workspaceStats.openP0Count);

  const items: {
    id: WorkspacePage;
    label: string;
    icon: React.ReactNode;
    alertDot?: boolean;
  }[] = [
    {
      id: 'workboard',
      label: 'Board',
      icon: <FolderKanban className="h-4 w-4" strokeWidth={1.75} />,
    },
    {
      id: 'my_issues',
      label: 'My Queue',
      icon: <UserCheck className="h-4 w-4" strokeWidth={1.75} />,
    },
    {
      id: 'triage',
      label: 'War Room',
      icon: <Flame className="h-4 w-4" strokeWidth={1.75} />,
      alertDot: openP0Count > 0,
    },
    {
      id: 'insights',
      label: 'Insights',
      icon: <BarChart3 className="h-4 w-4" strokeWidth={1.75} />,
    },
  ];

  return (
    <nav
      aria-label="Mobile bottom navigation"
      data-testid="mobile-bottom-nav"
      className="grid h-14 shrink-0 grid-cols-4 border-t border-hairline bg-surface/95 px-1 pb-[env(safe-area-inset-bottom)] backdrop-blur-md md:hidden"
    >
      {items.map((item) => {
        const isActive = activePage === item.id;
        return (
          <button
            key={item.id}
            type="button"
            onClick={() => {
              React.startTransition(() => {
                setActivePage(item.id);
              });
            }}
            aria-current={isActive ? 'page' : undefined}
            className={`calm-transition relative flex flex-col items-center justify-center gap-0.5 text-[10.5px] font-medium ${
              isActive ? 'text-accent' : 'text-muted hover:text-primary'
            }`}
          >
            {isActive && (
              <span
                aria-hidden="true"
                className="absolute top-0 h-[2px] w-8 rounded-b-full bg-accent"
              />
            )}
            <span className="relative">
              {item.icon}
              {item.alertDot && (
                <span className="absolute -right-1 -top-0.5 h-1.5 w-1.5 rounded-full bg-priority-p0" />
              )}
            </span>
            <span>{item.label}</span>
          </button>
        );
      })}
    </nav>
  );
};
