import React, { useCallback, useRef } from 'react';
import { useDraggable, useDroppable } from '@dnd-kit/core';
import { useVirtualizer } from '@tanstack/react-virtual';
import { STATUS_LABELS } from '../../domain/types';
import type { Status } from '../../domain/types';
import { useIssueStore } from '../../store/useIssueStore';
import { IssueCard } from './IssueCard';

interface VirtualizedColumnProps {
  status: Status;
  activeDragId: string | null;
}

const STATUS_DOT_CLASSES: Record<Status, string> = {
  backlog: 'bg-slate-400 dark:bg-slate-500',
  in_progress: 'bg-indigo-500',
  in_review: 'bg-amber-500',
  done: 'bg-emerald-500',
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
    const selectIssue = useIssueStore((s) => s.selectIssue);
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
      estimateSize: () => 112,
      overscan: 6,
      gap: 10,
    });

    const virtualItems = virtualizer.getVirtualItems();

    return (
      <section
        ref={setColumnDroppableRef}
        aria-label={`${STATUS_LABELS[status]} column`}
        data-testid={`board-column-${status}`}
        className={`calm-transition flex h-full min-w-[295px] flex-1 flex-col rounded-xl border bg-track p-3 ${
          isColumnOver ? 'border-accent/50 bg-accent-subtle/40' : 'border-hairline/70'
        }`}
      >
        {/* Crisp Column Header */}
        <div className="mb-2.5 flex shrink-0 items-center justify-between px-1">
          <div className="flex items-center gap-2">
            <span
              aria-hidden="true"
              className={`h-2 w-2 rounded-full ${STATUS_DOT_CLASSES[status]}`}
            />
            <h2 className="text-[12.5px] font-semibold tracking-tight text-primary">
              {STATUS_LABELS[status]}
            </h2>
          </div>
          <span
            data-testid={`column-count-${status}`}
            className="font-mono text-[11px] font-normal text-muted"
          >
            {issueIds.length.toLocaleString()}
          </span>
        </div>

        {/* Virtualized Scroll Track */}
        <div
          ref={scrollContainerRef}
          className="cadence-scroll flex-1 overflow-y-auto overflow-x-hidden pr-0.5"
        >
          {issueIds.length === 0 ? (
            <div className="flex h-28 items-center justify-center rounded-lg border border-dashed border-hairline text-[12px] text-muted">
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
