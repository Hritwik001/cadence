import React, { useCallback, useRef } from 'react';
import { useDraggable, useDroppable } from '@dnd-kit/core';
import { useVirtualizer } from '@tanstack/react-virtual';
import { Plus } from 'lucide-react';
import { STATUS_LABELS } from '../../domain/types';
import type { Status } from '../../domain/types';
import { useIssueStore } from '../../store/useIssueStore';
import { IssueCard } from './IssueCard';

interface VirtualizedColumnProps {
  status: Status;
  activeDragId: string | null;
}

const STATUS_THEMES: Record<
  Status,
  {
    dotClass: string;
    topAccentClass: string;
    countChipClass: string;
  }
> = {
  backlog: {
    dotClass: 'bg-slate-400 dark:bg-slate-500',
    topAccentClass: 'bg-slate-400/50 dark:bg-slate-500/50',
    countChipClass: 'border-hairline bg-surface text-secondary',
  },
  in_progress: {
    dotClass: 'bg-indigo-500',
    topAccentClass: 'bg-indigo-500/80',
    countChipClass:
      'border-indigo-500/20 bg-indigo-500/[0.08] text-indigo-700 dark:text-indigo-300',
  },
  in_review: {
    dotClass: 'bg-amber-500',
    topAccentClass: 'bg-amber-500/80',
    countChipClass:
      'border-amber-500/20 bg-amber-500/[0.08] text-amber-700 dark:text-amber-300',
  },
  done: {
    dotClass: 'bg-emerald-500',
    topAccentClass: 'bg-emerald-500/80',
    countChipClass:
      'border-emerald-500/20 bg-emerald-500/[0.08] text-emerald-700 dark:text-emerald-300',
  },
};

interface VirtualDraggableCardSlotProps {
  issueId: string;
  status: Status;
  isActiveSource: boolean;
  onSelect: (issueId: string) => void;
}

const VirtualDraggableCardSlot: React.FC<VirtualDraggableCardSlotProps> = React.memo(
  ({ issueId, status, isActiveSource, onSelect }) => {
    const {
      attributes,
      listeners,
      setNodeRef: setDraggableRef,
    } = useDraggable({
      id: issueId,
      data: {
        type: 'card',
        issueId,
        status,
      },
    });

    const { isOver, setNodeRef: setDroppableRef } = useDroppable({
      id: `card:${issueId}`,
      data: {
        type: 'card',
        issueId,
        status,
      },
    });

    const setCombinedRef = useCallback(
      (node: HTMLElement | null) => {
        setDraggableRef(node);
        setDroppableRef(node);
      },
      [setDraggableRef, setDroppableRef],
    );

    return (
      <div className="relative">
        {isOver && !isActiveSource && (
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -top-[6px] left-1 right-1 z-10 h-[2px] rounded-full bg-accent"
          />
        )}
        <IssueCard
          issueId={issueId}
          isDraggingSource={isActiveSource}
          onSelect={onSelect}
          dragAttributes={attributes}
          dragListeners={listeners}
          setDragNodeRef={setCombinedRef}
        />
      </div>
    );
  },
);

VirtualDraggableCardSlot.displayName = 'VirtualDraggableCardSlot';

export const VirtualizedColumn: React.FC<VirtualizedColumnProps> = React.memo(
  ({ status, activeDragId }) => {
    const issueIds = useIssueStore((s) => s.filteredIdsByStatus[status]);
    const totalMatches = useIssueStore((s) => s.totalMatches);
    const selectIssue = useIssueStore((s) => s.selectIssue);
    const setCreateModalOpen = useIssueStore((s) => s.setCreateModalOpen);
    const scrollContainerRef = useRef<HTMLDivElement | null>(null);

    const { isOver: isColumnOver, setNodeRef: setColumnDroppableRef } = useDroppable({
      id: `column:${status}`,
      data: {
        type: 'column',
        status,
      },
    });

    const virtualizer = useVirtualizer({
      count: issueIds.length,
      getScrollElement: () => scrollContainerRef.current,
      estimateSize: () => 114,
      overscan: 6,
      gap: 10,
    });

    const virtualItems = virtualizer.getVirtualItems();
    const theme = STATUS_THEMES[status];
    const sharePct =
      totalMatches > 0 ? Math.round((issueIds.length / totalMatches) * 100) : 0;

    return (
      <section
        ref={setColumnDroppableRef}
        aria-label={`${STATUS_LABELS[status]} column`}
        data-testid={`board-column-${status}`}
        className={`calm-transition relative flex h-full min-w-[85vw] flex-1 snap-center flex-col overflow-hidden rounded-xl border bg-track/85 p-3 sm:min-w-[300px] md:min-w-[295px] ${
          isColumnOver
            ? 'border-accent/60 bg-accent-subtle/40 ring-1 ring-accent/20'
            : 'border-hairline'
        }`}
      >
        {/* Crisp Semantic Top Hairline Accent */}
        <div
          aria-hidden="true"
          className={`absolute inset-x-0 top-0 h-[2px] ${theme.topAccentClass}`}
        />

        {/* Crisp Column Header */}
        <div className="mb-2.5 flex shrink-0 items-center justify-between px-1 pt-0.5">
          <div className="flex items-center gap-2">
            <span aria-hidden="true" className={`h-2 w-2 rounded-full ${theme.dotClass}`} />
            <h2 className="text-[12.5px] font-semibold tracking-tight text-primary">
              {STATUS_LABELS[status]}
            </h2>
            <span
              data-testid={`column-count-${status}`}
              className={`rounded-md border px-1.5 py-0.5 font-mono text-[10.5px] font-medium leading-none ${theme.countChipClass}`}
            >
              {issueIds.length.toLocaleString()}
            </span>
          </div>

          <div className="flex items-center gap-1.5">
            <span className="font-mono text-[10.5px] text-muted">{sharePct}%</span>
            <button
              type="button"
              onClick={() => setCreateModalOpen(true, { status })}
              aria-label={`Create issue in ${STATUS_LABELS[status]}`}
              title={`Add issue to ${STATUS_LABELS[status]}`}
              className="calm-transition inline-flex h-6 w-6 items-center justify-center rounded-md text-muted hover:bg-surface hover:text-primary"
            >
              <Plus className="h-3.5 w-3.5" strokeWidth={1.75} />
            </button>
          </div>
        </div>

        {/* Virtualized Scroll Track */}
        <div
          ref={scrollContainerRef}
          className="cadence-scroll flex-1 overflow-y-auto overflow-x-hidden pr-0.5"
        >
          {issueIds.length === 0 ? (
            <div className="flex h-28 items-center justify-center rounded-lg border border-dashed border-hairline bg-surface/40 text-[12px] text-muted">
              Drop issue here or clear filters
            </div>
          ) : (
            <div
              style={{
                height: `${virtualizer.getTotalSize()}px`,
                width: '100%',
                position: 'relative',
              }}
            >
              {virtualItems.map((virtualRow) => {
                const issueId = issueIds[virtualRow.index];
                if (!issueId) return null;
                return (
                  <div
                    key={issueId}
                    data-index={virtualRow.index}
                    ref={virtualizer.measureElement}
                    style={{
                      position: 'absolute',
                      top: 0,
                      left: 0,
                      width: '100%',
                      transform: `translateY(${virtualRow.start}px)`,
                    }}
                  >
                    <VirtualDraggableCardSlot
                      issueId={issueId}
                      status={status}
                      isActiveSource={activeDragId === issueId}
                      onSelect={selectIssue}
                    />
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </section>
    );
  },
);

VirtualizedColumn.displayName = 'VirtualizedColumn';
