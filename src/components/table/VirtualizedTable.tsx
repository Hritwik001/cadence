import React, { useCallback, useRef, useState } from 'react';
import { useVirtualizer } from '@tanstack/react-virtual';
import { ArrowDown, ArrowUp, ArrowUpDown } from 'lucide-react';
import { STATUS_LABELS } from '../../domain/types';
import type { SortField, Status } from '../../domain/types';
import { useIssueStore } from '../../store/useIssueStore';
import { Avatar } from '../ui/Avatar';
import { CategoryBadge } from '../ui/CategoryBadge';
import { PriorityIcon } from '../ui/PriorityIcon';

const STATUS_DOT_CLASSES: Record<Status, string> = {
  backlog: 'bg-slate-400 dark:bg-slate-500',
  in_progress: 'bg-indigo-500',
  in_review: 'bg-amber-500',
  done: 'bg-emerald-500',
};

const DATE_FORMATTER = new Intl.DateTimeFormat('en-US', {
  month: 'short',
  day: 'numeric',
});

interface TableRowProps {
  issueId: string;
  topOffset: number;
  isFocused: boolean;
  onSelect: (issueId: string) => void;
  onFocusRow: () => void;
}

const VirtualizedTableRow: React.FC<TableRowProps> = React.memo(
  ({ issueId, topOffset, isFocused, onSelect, onFocusRow }) => {
    const issue = useIssueStore((s) => s.byId[issueId]);
    const isSelected = useIssueStore((s) => s.selectedIssueId === issueId);
    const isPending = useIssueStore((s) => Boolean(s.pendingIssueIds[issueId]));

    if (!issue) return null;

    return (
      <div
        role="row"
        tabIndex={isFocused ? 0 : -1}
        data-issue-row={issue.id}
        data-testid={`table-row-${issue.key}`}
        onClick={() => onSelect(issue.id)}
        onFocus={onFocusRow}
        style={{
          position: 'absolute',
          top: 0,
          left: 0,
          width: '100%',
          height: '44px',
          transform: `translateY(${topOffset}px)`,
        }}
        className={`calm-transition grid cursor-pointer select-none grid-cols-[104px_minmax(260px,1fr)_136px_96px_112px_168px_96px] items-center border-b border-hairline px-5 text-[13px] ${
          isSelected ? 'bg-accent-subtle text-primary' : 'bg-surface hover:bg-track/70'
        } ${isPending ? 'opacity-75' : ''}`}
      >
        <div role="gridcell" className="font-mono text-[11.5px] text-muted">
          {issue.key}
        </div>
        <div role="gridcell" className="truncate pr-4 text-[13px] font-medium text-primary">
          {issue.title}
        </div>
        <div role="gridcell" className="flex items-center gap-2 text-[12px] text-secondary">
          <span
            aria-hidden="true"
            className={`h-2 w-2 shrink-0 rounded-full ${STATUS_DOT_CLASSES[issue.status]}`}
          />
          <span className="truncate">{STATUS_LABELS[issue.status]}</span>
        </div>
        <div role="gridcell" className="flex items-center">
          <PriorityIcon priority={issue.priority} showLabel />
        </div>
        <div role="gridcell">
          <CategoryBadge category={issue.category} />
        </div>
        <div role="gridcell" className="flex items-center gap-2 pr-2">
          <Avatar name={issue.assignee} size="sm" />
          <span className="truncate text-[12px] text-secondary">{issue.assignee}</span>
        </div>
        <div role="gridcell" className="text-right font-mono text-[11px] text-muted">
          {DATE_FORMATTER.format(issue.updatedAt)}
        </div>
      </div>
    );
  },
);

VirtualizedTableRow.displayName = 'VirtualizedTableRow';

interface SortHeaderButtonProps {
  label: string;
  field: SortField;
  alignRight?: boolean;
}

const SortHeaderButton: React.FC<SortHeaderButtonProps> = ({
  label,
  field,
  alignRight = false,
}) => {
  const sort = useIssueStore((s) => s.sort);
  const setSort = useIssueStore((s) => s.setSort);
  const isActive = sort.field === field;

  return (
    <button
      type="button"
      onClick={() => {
        void setSort(field);
      }}
      data-testid={`sort-header-${field}`}
      className={`calm-transition inline-flex items-center gap-1 text-[11px] font-semibold uppercase tracking-wider ${
        alignRight ? 'ml-auto justify-end' : ''
      } ${isActive ? 'text-primary' : 'text-muted hover:text-secondary'}`}
    >
      <span>{label}</span>
      {isActive ? (
        sort.direction === 'asc' ? (
          <ArrowUp className="h-3 w-3 text-accent" strokeWidth={1.75} />
        ) : (
          <ArrowDown className="h-3 w-3 text-accent" strokeWidth={1.75} />
        )
      ) : (
        <ArrowUpDown className="h-3 w-3 opacity-50" strokeWidth={1.5} />
      )}
    </button>
  );
};

export const VirtualizedTable: React.FC = () => {
  const allFilteredIds = useIssueStore((s) => s.allFilteredIds);
  const selectIssue = useIssueStore((s) => s.selectIssue);
  const sort = useIssueStore((s) => s.sort);

  const scrollContainerRef = useRef<HTMLDivElement | null>(null);
  const [focusedIndex, setFocusedIndex] = useState<number>(0);

  const virtualizer = useVirtualizer({
    count: allFilteredIds.length,
    getScrollElement: () => scrollContainerRef.current,
    estimateSize: () => 44,
    overscan: 10,
  });

  const handleKeyDown = useCallback(
    (event: React.KeyboardEvent<HTMLDivElement>) => {
      if (allFilteredIds.length === 0) return;

      if (event.key === 'ArrowDown') {
        event.preventDefault();
        const nextIdx = Math.min(focusedIndex + 1, allFilteredIds.length - 1);
        setFocusedIndex(nextIdx);
        virtualizer.scrollToIndex(nextIdx, { align: 'auto' });
      } else if (event.key === 'ArrowUp') {
        event.preventDefault();
        const prevIdx = Math.max(focusedIndex - 1, 0);
        setFocusedIndex(prevIdx);
        virtualizer.scrollToIndex(prevIdx, { align: 'auto' });
      } else if (event.key === 'Enter' || event.key === ' ') {
        const activeId = allFilteredIds[focusedIndex];
        if (activeId) {
          event.preventDefault();
          selectIssue(activeId);
        }
      }
    },
    [allFilteredIds, focusedIndex, selectIssue, virtualizer],
  );

  const getAriaSort = (field: SortField): 'ascending' | 'descending' | 'none' => {
    if (sort.field !== field) return 'none';
    return sort.direction === 'asc' ? 'ascending' : 'descending';
  };

  const virtualRows = virtualizer.getVirtualItems();

  return (
    <section
      aria-label="Issues table view"
      data-testid="virtualized-table-view"
      className="flex h-full w-full flex-1 flex-col overflow-hidden bg-surface"
    >
      {/* Sticky Table Column Header */}
      <div
        role="row"
        className="grid h-9 shrink-0 grid-cols-[104px_minmax(260px,1fr)_136px_96px_112px_168px_96px] items-center border-b border-hairline bg-track/80 px-5"
      >
        <div role="columnheader" aria-sort={getAriaSort('key')}>
          <SortHeaderButton label="Key" field="key" />
        </div>
        <div
          role="columnheader"
          aria-sort={getAriaSort('rank')}
          className="flex items-center gap-3"
        >
          <SortHeaderButton label="Title / Rank" field="rank" />
        </div>
        <div
          role="columnheader"
          className="text-[11px] font-semibold uppercase tracking-wider text-muted"
        >
          Status
        </div>
        <div role="columnheader" aria-sort={getAriaSort('priority')}>
          <SortHeaderButton label="Priority" field="priority" />
        </div>
        <div
          role="columnheader"
          className="text-[11px] font-semibold uppercase tracking-wider text-muted"
        >
          Category
        </div>
        <div
          role="columnheader"
          className="text-[11px] font-semibold uppercase tracking-wider text-muted"
        >
          Assignee
        </div>
        <div
          role="columnheader"
          aria-sort={getAriaSort('updatedAt')}
          className="text-right"
        >
          <SortHeaderButton label="Updated" field="updatedAt" alignRight />
        </div>
      </div>

      {/* Virtualized Rows Container */}
      <div
        ref={scrollContainerRef}
        role="grid"
        aria-rowcount={allFilteredIds.length}
        tabIndex={0}
        onKeyDown={handleKeyDown}
        className="cadence-scroll flex-1 overflow-y-auto overflow-x-auto outline-none"
      >
        {allFilteredIds.length === 0 ? (
          <div className="flex h-48 flex-col items-center justify-center gap-1 text-center">
            <p className="text-[13.5px] font-medium text-primary">No matching issues</p>
            <p className="text-[12px] text-muted">
              Adjust your search terms or clear active filter tokens.
            </p>
          </div>
        ) : (
          <div
            style={{
              height: `${virtualizer.getTotalSize()}px`,
              minWidth: '980px',
              width: '100%',
              position: 'relative',
            }}
          >
            {virtualRows.map((virtualRow) => {
              const issueId = allFilteredIds[virtualRow.index];
              if (!issueId) return null;
              return (
                <VirtualizedTableRow
                  key={issueId}
                  issueId={issueId}
                  topOffset={virtualRow.start}
                  isFocused={focusedIndex === virtualRow.index}
                  onSelect={selectIssue}
                  onFocusRow={() => setFocusedIndex(virtualRow.index)}
                />
              );
            })}
          </div>
        )}
      </div>
    </section>
  );
};
