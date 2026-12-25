import React, { useEffect, useMemo, useState } from 'react';
import * as Dialog from '@radix-ui/react-dialog';
import {
  AlertTriangle,
  BarChart3,
  Columns3,
  Compass,
  FilterX,
  Flame,
  FolderKanban,
  List,
  Moon,
  PanelLeft,
  Plus,
  RotateCcw,
  Search,
  Sun,
  UserCheck,
} from 'lucide-react';
import type { ThemeMode } from '../../hooks/useTheme';
import { useIssueStore } from '../../store/useIssueStore';

interface CommandPaletteProps {
  theme: ThemeMode;
  onToggleTheme: () => void;
}

interface CommandItem {
  id: string;
  label: string;
  shortcut?: string;
  icon: React.ReactNode;
  action: () => void;
}

export const CommandPalette: React.FC<CommandPaletteProps> = ({ theme, onToggleTheme }) => {
  const isOpen = useIssueStore((s) => s.isCommandPaletteOpen);
  const setOpen = useIssueStore((s) => s.setCommandPaletteOpen);
  const setActivePage = useIssueStore((s) => s.setActivePage);
  const openWelcomePortal = useIssueStore((s) => s.openWelcomePortal);
  const setViewMode = useIssueStore((s) => s.setViewMode);
  const toggleSidebar = useIssueStore((s) => s.toggleSidebar);
  const setCreateModalOpen = useIssueStore((s) => s.setCreateModalOpen);
  const simulateFailure = useIssueStore((s) => s.simulateFailure);
  const setSimulateFailure = useIssueStore((s) => s.setSimulateFailure);
  const clearFilters = useIssueStore((s) => s.clearFilters);
  const resetDataset = useIssueStore((s) => s.resetDataset);

  const [query, setQuery] = useState<string>('');
  const [activeIndex, setActiveIndex] = useState<number>(0);

  const commands: CommandItem[] = useMemo(
    () => [
      {
        id: 'nav-workboard',
        label: 'Go to Sprint Workboard',
        shortcut: '1',
        icon: <FolderKanban className="h-3.5 w-3.5" strokeWidth={1.75} />,
        action: () => setActivePage('workboard'),
      },
      {
        id: 'nav-my-issues',
        label: 'Go to My Assigned Issues',
        shortcut: '2',
        icon: <UserCheck className="h-3.5 w-3.5" strokeWidth={1.75} />,
        action: () => setActivePage('my_issues'),
      },
      {
        id: 'nav-triage',
        label: 'Go to P0 Incident War Room',
        shortcut: '3',
        icon: <Flame className="h-3.5 w-3.5" strokeWidth={1.75} />,
        action: () => setActivePage('triage'),
      },
      {
        id: 'nav-insights',
        label: 'Go to Workspace Insights & Analytics',
        shortcut: '4',
        icon: <BarChart3 className="h-3.5 w-3.5" strokeWidth={1.75} />,
        action: () => setActivePage('insights'),
      },
      {
        id: 'switch-board',
        label: 'Switch to Kanban Board View',
        shortcut: 'B',
        icon: <Columns3 className="h-3.5 w-3.5" strokeWidth={1.75} />,
        action: () => setViewMode('board'),
      },
      {
        id: 'switch-table',
        label: 'Switch to Dense Table View',
        shortcut: 'T',
        icon: <List className="h-3.5 w-3.5" strokeWidth={1.75} />,
        action: () => setViewMode('table'),
      },
      {
        id: 'create-issue',
        label: 'Create New Issue',
        shortcut: 'C',
        icon: <Plus className="h-3.5 w-3.5" strokeWidth={1.75} />,
        action: () => setCreateModalOpen(true),
      },
      {
        id: 'toggle-sidebar',
        label: 'Toggle Navigation Sidebar',
        shortcut: '[',
        icon: <PanelLeft className="h-3.5 w-3.5" strokeWidth={1.75} />,
        action: () => toggleSidebar(),
      },
      {
        id: 'toggle-failure',
        label: simulateFailure
          ? 'Disable Simulate API Failure'
          : 'Enable Simulate API Failure',
        icon: <AlertTriangle className="h-3.5 w-3.5" strokeWidth={1.75} />,
        action: () => setSimulateFailure(!simulateFailure),
      },
      {
        id: 'toggle-theme',
        label: theme === 'dark' ? 'Switch to Light Theme' : 'Switch to Dark Theme',
        icon:
          theme === 'dark' ? (
            <Sun className="h-3.5 w-3.5" strokeWidth={1.75} />
          ) : (
            <Moon className="h-3.5 w-3.5" strokeWidth={1.75} />
          ),
        action: () => onToggleTheme(),
      },
      {
        id: 'clear-filters',
        label: 'Clear All Active Filters',
        icon: <FilterX className="h-3.5 w-3.5" strokeWidth={1.75} />,
        action: () => {
          void clearFilters();
        },
      },
      {
        id: 'open-welcome-portal',
        label: 'Return to Welcome Portal',
        icon: <Compass className="h-3.5 w-3.5" strokeWidth={1.75} />,
        action: () => openWelcomePortal(),
      },
      {
        id: 'reset-dataset',
        label: 'Reset 50,000-Issue Dataset',
        icon: <RotateCcw className="h-3.5 w-3.5" strokeWidth={1.75} />,
        action: () => {
          void resetDataset();
        },
      },
    ],
    [
      clearFilters,
      onToggleTheme,
      openWelcomePortal,
      resetDataset,
      setActivePage,
      setCreateModalOpen,
      setSimulateFailure,
      setViewMode,
      simulateFailure,
      theme,
      toggleSidebar,
    ],
  );

  const filteredCommands = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return commands;
    return commands.filter((cmd) => cmd.label.toLowerCase().includes(q));
  }, [commands, query]);

  useEffect(() => {
    setActiveIndex(0);
  }, [query, isOpen]);

  const executeCommand = (cmd: CommandItem) => {
    setOpen(false);
    setQuery('');
    cmd.action();
  };

  const handleKeyDown = (event: React.KeyboardEvent<HTMLDivElement>) => {
    if (filteredCommands.length === 0) return;

    if (event.key === 'ArrowDown') {
      event.preventDefault();
      setActiveIndex((idx) => (idx + 1) % filteredCommands.length);
    } else if (event.key === 'ArrowUp') {
      event.preventDefault();
      setActiveIndex(
        (idx) => (idx - 1 + filteredCommands.length) % filteredCommands.length,
      );
    } else if (event.key === 'Enter') {
      const target = filteredCommands[activeIndex];
      if (target) {
        event.preventDefault();
        executeCommand(target);
      }
    }
  };

  return (
    <Dialog.Root
      open={isOpen}
      onOpenChange={(open) => {
        if (!open) setQuery('');
        setOpen(open);
      }}
    >
      <Dialog.Portal>
        <Dialog.Overlay className="overlay-enter fixed inset-0 z-50 bg-black/30 dark:bg-black/55" />
        <Dialog.Content
          onKeyDown={handleKeyDown}
          data-testid="command-palette-dialog"
          aria-describedby={undefined}
          className="modal-enter fixed left-1/2 top-[22%] z-[60] w-[calc(100vw-2rem)] max-w-[490px] -translate-x-1/2 -translate-y-1/4 overflow-hidden rounded-xl border border-hairline bg-surface text-primary shadow-popover outline-none"
        >
          <Dialog.Title className="sr-only">Workspace Command Palette</Dialog.Title>

          <div className="flex h-11 items-center gap-2.5 border-b border-hairline px-3.5">
            <Search className="h-4 w-4 shrink-0 text-muted" strokeWidth={1.75} />
            <input
              type="text"
              autoFocus
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Jump to page or run a workspace command…"
              aria-label="Filter workspace commands"
              data-testid="command-palette-input"
              className="h-full w-full bg-transparent text-[13px] text-primary placeholder:text-muted focus:outline-none"
            />
            <kbd className="rounded border border-hairline bg-track px-1.5 py-0.5 font-mono text-[10px] text-muted">
              ESC
            </kbd>
          </div>

          <div
            role="listbox"
            className="cadence-scroll max-h-[340px] overflow-y-auto p-1.5"
          >
            {filteredCommands.length === 0 ? (
              <div className="py-6 text-center text-[12.5px] text-muted">
                No matching workspace commands
              </div>
            ) : (
              filteredCommands.map((cmd, index) => {
                const isHighlighted = index === activeIndex;
                return (
                  <button
                    key={cmd.id}
                    type="button"
                    role="option"
                    aria-selected={isHighlighted}
                    data-testid={`command-item-${cmd.id}`}
                    onMouseEnter={() => setActiveIndex(index)}
                    onClick={() => executeCommand(cmd)}
                    className={`calm-transition flex w-full items-center justify-between rounded-lg px-3 py-2 text-left text-[12.5px] ${
                      isHighlighted
                        ? 'bg-track text-primary'
                        : 'text-secondary hover:bg-track/60 hover:text-primary'
                    }`}
                  >
                    <span className="flex items-center gap-2.5">
                      <span className="text-muted">{cmd.icon}</span>
                      <span className="font-medium">{cmd.label}</span>
                    </span>
                    {cmd.shortcut && (
                      <kbd className="rounded border border-hairline bg-canvas px-1.5 py-0.5 font-mono text-[10px] text-muted">
                        {cmd.shortcut}
                      </kbd>
                    )}
                  </button>
                );
              })
            )}
          </div>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
};
