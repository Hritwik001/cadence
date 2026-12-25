import React from 'react';
import * as DropdownMenu from '@radix-ui/react-dropdown-menu';
import { Check, ChevronDown, Search, X } from 'lucide-react';
import { ASSIGNEES, CATEGORIES, PRIORITIES, PRIORITY_LABELS } from '../../domain/types';
import { useIssueStore } from '../../store/useIssueStore';
import { PriorityIcon } from '../ui/PriorityIcon';

interface FilterBarProps {
  searchInputRef: React.RefObject<HTMLInputElement | null>;
}

export const FilterBar: React.FC<FilterBarProps> = ({ searchInputRef }) => {
  const filters = useIssueStore((s) => s.filters);
  const setSearchQuery = useIssueStore((s) => s.setSearchQuery);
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
    <div className="order-3 flex w-full basis-full items-center gap-1.5 overflow-x-auto md:order-2 md:w-auto md:basis-auto md:flex-1 md:justify-center md:gap-2 md:overflow-visible md:px-3">
      {/* Search & JQL Input */}
      <div className="relative min-w-[175px] flex-1 md:w-full md:max-w-[420px]">
        <Search
          className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-muted"
          strokeWidth={1.75}
        />
        <input
          ref={searchInputRef}
          type="text"
          value={filters.query}
          onChange={(e) => {
            void setSearchQuery(e.target.value);
          }}
          placeholder="Search 50k issues or priority:P0..."
          aria-label="Search issues or filter with JQL tokens"
          data-testid="global-search-input"
          className="calm-transition h-8 w-full rounded-md border border-hairline bg-surface pl-8 pr-8 text-[12.5px] text-primary placeholder:text-muted hover:border-hairline-strong focus:border-accent focus:outline-none md:pr-12"
        />
        {filters.query.length > 0 ? (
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

      {/* Priority Facet Trigger (visible on mobile & desktop) */}
      <DropdownMenu.Root>
        <DropdownMenu.Trigger asChild>
          <button
            type="button"
            className={`calm-transition inline-flex h-8 shrink-0 items-center gap-1 rounded-md border px-2 text-[11.5px] font-medium md:gap-1.5 md:px-2.5 md:text-[12px] ${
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
            align="start"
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
            className={`calm-transition inline-flex h-8 shrink-0 items-center gap-1 rounded-md border px-2 text-[11.5px] font-medium sm:inline-flex md:hidden lg:inline-flex md:gap-1.5 md:px-2.5 md:text-[12px] ${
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
            align="start"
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
            className={`calm-transition hidden h-8 shrink-0 items-center gap-1.5 rounded-md border px-2.5 text-[12px] font-medium xl:inline-flex ${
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
            align="start"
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
          className="calm-transition h-8 shrink-0 rounded-md px-2 text-[12px] font-medium text-secondary hover:bg-track hover:text-primary"
        >
          Reset
        </button>
      )}
    </div>
  );
};
