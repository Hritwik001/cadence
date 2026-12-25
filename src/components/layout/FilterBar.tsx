import React from 'react';
import * as DropdownMenu from '@radix-ui/react-dropdown-menu';
import { Check, ChevronDown, Columns3, LayoutGrid, List } from 'lucide-react';
import { ASSIGNEES, CATEGORIES, PRIORITIES, PRIORITY_LABELS } from '../../domain/types';
import { useIssueStore } from '../../store/useIssueStore';
import { PriorityIcon } from '../ui/PriorityIcon';

export const FilterBar: React.FC = () => {
  const viewMode = useIssueStore((s) => s.viewMode);
  const setViewMode = useIssueStore((s) => s.setViewMode);
  const showSummaryStrip = useIssueStore((s) => s.showSummaryStrip);
  const toggleSummaryStrip = useIssueStore((s) => s.toggleSummaryStrip);
  const filters = useIssueStore((s) => s.filters);
  const totalMatches = useIssueStore((s) => s.totalMatches);
  const togglePriorityFilter = useIssueStore((s) => s.togglePriorityFilter);
  const toggleCategoryFilter = useIssueStore((s) => s.toggleCategoryFilter);
  const toggleAssigneeFilter = useIssueStore((s) => s.toggleAssigneeFilter);
  const clearFilters = useIssueStore((s) => s.clearFilters);

  const hasActiveFilters =
    filters.query.trim().length > 0 ||
    filters.priorities.length > 0 ||
    filters.categories.length > 0 ||
    filters.assignees.length > 0;

  return (
    <div
      data-testid="workboard-subtoolbar"
      className="cadence-scroll flex shrink-0 items-center justify-between gap-3 overflow-x-auto border-b border-hairline bg-surface/75 px-3 py-2 md:px-5"
    >
      {/* Left: Segmented View Switcher (Board | Table) + Summary Bar Toggle */}
      <div className="flex shrink-0 items-center gap-2">
        <div
          role="group"
          aria-label="Workspace view switcher"
          className="inline-flex h-8 shrink-0 items-center rounded-lg border border-hairline bg-track p-0.5"
        >
          <button
            type="button"
            onClick={() => {
              React.startTransition(() => {
                setViewMode('board');
              });
            }}
            aria-pressed={viewMode === 'board'}
            data-testid="view-switch-board"
            className={`calm-transition inline-flex h-7 shrink-0 items-center gap-1.5 whitespace-nowrap rounded-md px-2.5 text-[12px] font-medium ${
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
            onClick={() => {
              React.startTransition(() => {
                setViewMode('table');
              });
            }}
            aria-pressed={viewMode === 'table'}
            data-testid="view-switch-table"
            className={`calm-transition inline-flex h-7 shrink-0 items-center gap-1.5 whitespace-nowrap rounded-md px-2.5 text-[12px] font-medium ${
              viewMode === 'table'
                ? 'bg-surface text-primary shadow-2xs'
                : 'text-secondary hover:text-primary'
            }`}
          >
            <List className="h-3.5 w-3.5" strokeWidth={1.75} />
            <span>Table</span>
          </button>
        </div>

        <button
          type="button"
          onClick={toggleSummaryStrip}
          aria-pressed={showSummaryStrip}
          aria-label="Toggle pipeline KPI summary strip"
          title={showSummaryStrip ? 'Hide KPI summary bar' : 'Show KPI summary bar'}
          className={`calm-transition hidden h-8 shrink-0 items-center gap-1.5 whitespace-nowrap rounded-md border px-2.5 text-[11.5px] font-medium sm:inline-flex ${
            showSummaryStrip
              ? 'border-accent/35 bg-accent-subtle text-accent'
              : 'border-hairline bg-surface text-muted hover:text-primary'
          }`}
        >
          <LayoutGrid className="h-3.5 w-3.5" strokeWidth={1.75} />
          <span className="hidden lg:inline">KPIs</span>
        </button>
      </div>

      {/* Right: Facet Filter Controls (Priority / Category / Assignee / Reset) */}
      <div className="flex shrink-0 items-center gap-2">
        {/* Priority Facet Trigger */}
        <DropdownMenu.Root>
          <DropdownMenu.Trigger asChild>
            <button
              type="button"
              className={`calm-transition inline-flex h-8 shrink-0 items-center gap-1.5 whitespace-nowrap rounded-md border px-2.5 text-[12px] font-medium ${
                filters.priorities.length > 0
                  ? 'border-accent/40 bg-accent-subtle text-primary'
                  : 'border-hairline bg-surface text-secondary hover:border-hairline-strong hover:text-primary'
              }`}
            >
              <span>Priority</span>
              {filters.priorities.length > 0 && (
                <span className="rounded bg-accent/15 px-1 font-mono text-[10px] text-accent">
                  {filters.priorities.length}
                </span>
              )}
              <ChevronDown className="h-3 w-3 text-muted" strokeWidth={1.75} />
            </button>
          </DropdownMenu.Trigger>
          <DropdownMenu.Portal>
            <DropdownMenu.Content
              align="end"
              sideOffset={6}
              className="z-50 min-w-[180px] rounded-lg border border-hairline bg-surface p-1 shadow-popover"
            >
              {PRIORITIES.map((priority) => {
                const active = filters.priorities.includes(priority);
                return (
                  <DropdownMenu.CheckboxItem
                    key={priority}
                    checked={active}
                    onCheckedChange={() => {
                      void togglePriorityFilter(priority);
                    }}
                    className="calm-transition flex cursor-pointer select-none items-center justify-between rounded-md px-2.5 py-1.5 text-[12.5px] text-primary outline-none hover:bg-track focus:bg-track"
                  >
                    <span className="flex items-center gap-2">
                      <PriorityIcon priority={priority} />
                      <span>{PRIORITY_LABELS[priority]}</span>
                    </span>
                    {active && (
                      <Check className="h-3.5 w-3.5 text-accent" strokeWidth={1.75} />
                    )}
                  </DropdownMenu.CheckboxItem>
                );
              })}
            </DropdownMenu.Content>
          </DropdownMenu.Portal>
        </DropdownMenu.Root>

        {/* Category Facet Trigger */}
        <DropdownMenu.Root>
          <DropdownMenu.Trigger asChild>
            <button
              type="button"
              className={`calm-transition inline-flex h-8 shrink-0 items-center gap-1.5 whitespace-nowrap rounded-md border px-2.5 text-[12px] font-medium ${
                filters.categories.length > 0
                  ? 'border-accent/40 bg-accent-subtle text-primary'
                  : 'border-hairline bg-surface text-secondary hover:border-hairline-strong hover:text-primary'
              }`}
            >
              <span>Category</span>
              {filters.categories.length > 0 && (
                <span className="rounded bg-accent/15 px-1 font-mono text-[10px] text-accent">
                  {filters.categories.length}
                </span>
              )}
              <ChevronDown className="h-3 w-3 text-muted" strokeWidth={1.75} />
            </button>
          </DropdownMenu.Trigger>
          <DropdownMenu.Portal>
            <DropdownMenu.Content
              align="end"
              sideOffset={6}
              className="z-50 min-w-[170px] rounded-lg border border-hairline bg-surface p-1 shadow-popover"
            >
              {CATEGORIES.map((category) => {
                const active = filters.categories.includes(category);
                return (
                  <DropdownMenu.CheckboxItem
                    key={category}
                    checked={active}
                    onCheckedChange={() => {
                      void toggleCategoryFilter(category);
                    }}
                    className="calm-transition flex cursor-pointer select-none items-center justify-between rounded-md px-2.5 py-1.5 text-[12.5px] text-primary outline-none hover:bg-track focus:bg-track"
                  >
                    <span>{category}</span>
                    {active && (
                      <Check className="h-3.5 w-3.5 text-accent" strokeWidth={1.75} />
                    )}
                  </DropdownMenu.CheckboxItem>
                );
              })}
            </DropdownMenu.Content>
          </DropdownMenu.Portal>
        </DropdownMenu.Root>

        {/* Assignee Facet Trigger */}
        <DropdownMenu.Root>
          <DropdownMenu.Trigger asChild>
            <button
              type="button"
              className={`calm-transition inline-flex h-8 shrink-0 items-center gap-1.5 whitespace-nowrap rounded-md border px-2.5 text-[12px] font-medium ${
                filters.assignees.length > 0
                  ? 'border-accent/40 bg-accent-subtle text-primary'
                  : 'border-hairline bg-surface text-secondary hover:border-hairline-strong hover:text-primary'
              }`}
            >
              <span>Assignee</span>
              {filters.assignees.length > 0 && (
                <span className="rounded bg-accent/15 px-1 font-mono text-[10px] text-accent">
                  {filters.assignees.length}
                </span>
              )}
              <ChevronDown className="h-3 w-3 text-muted" strokeWidth={1.75} />
            </button>
          </DropdownMenu.Trigger>
          <DropdownMenu.Portal>
            <DropdownMenu.Content
              align="end"
              sideOffset={6}
              className="z-50 max-h-72 min-w-[195px] overflow-y-auto rounded-lg border border-hairline bg-surface p-1 shadow-popover"
            >
              {ASSIGNEES.map((assignee) => {
                const active = filters.assignees.includes(assignee);
                return (
                  <DropdownMenu.CheckboxItem
                    key={assignee}
                    checked={active}
                    onCheckedChange={() => {
                      void toggleAssigneeFilter(assignee);
                    }}
                    className="calm-transition flex cursor-pointer select-none items-center justify-between rounded-md px-2.5 py-1.5 text-[12.5px] text-primary outline-none hover:bg-track focus:bg-track"
                  >
                    <span>{assignee}</span>
                    {active && (
                      <Check className="h-3.5 w-3.5 text-accent" strokeWidth={1.75} />
                    )}
                  </DropdownMenu.CheckboxItem>
                );
              })}
            </DropdownMenu.Content>
          </DropdownMenu.Portal>
        </DropdownMenu.Root>

        {hasActiveFilters && (
          <button
            type="button"
            onClick={() => {
              void clearFilters();
            }}
            data-testid="reset-filters-button"
            className="calm-transition h-8 shrink-0 whitespace-nowrap rounded-md border border-hairline bg-surface px-2.5 text-[12px] font-medium text-secondary hover:bg-track hover:text-primary"
          >
            Reset
          </button>
        )}

        <span className="hidden whitespace-nowrap pl-1 font-mono text-[11px] text-muted lg:inline">
          {totalMatches.toLocaleString()} matched
        </span>
      </div>
    </div>
  );
};
