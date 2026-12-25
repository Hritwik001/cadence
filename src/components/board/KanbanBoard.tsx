import React, { useCallback, useMemo, useState } from 'react';
import {
  DndContext,
  DragOverlay,
  KeyboardSensor,
  PointerSensor,
  TouchSensor,
  closestCorners,
  useSensor,
  useSensors,
} from '@dnd-kit/core';
import type { Announcements, DragEndEvent, DragStartEvent } from '@dnd-kit/core';
import { STATUSES, STATUS_LABELS } from '../../domain/types';
import type { Status } from '../../domain/types';
import { useIssueStore } from '../../store/useIssueStore';
import { IssueCard } from './IssueCard';
import { VirtualizedColumn } from './VirtualizedColumn';

interface DropTargetData {
  type: 'card' | 'column';
  status: Status;
  issueId?: string;
}

export const KanbanBoard: React.FC = () => {
  const [activeDragId, setActiveDragId] = useState<string | null>(null);
  const moveIssueOptimistic = useIssueStore((s) => s.moveIssueOptimistic);

  const sensors = useSensors(
    useSensor(PointerSensor, {
      activationConstraint: {
        distance: 6,
      },
    }),
    useSensor(TouchSensor, {
      activationConstraint: {
        delay: 180,
        tolerance: 6,
      },
    }),
    useSensor(KeyboardSensor, {
      keyboardCodes: {
        start: ['Space'],
        cancel: ['Escape'],
        end: ['Space', 'Enter'],
      },
    }),
  );

  const announcements: Announcements = useMemo(
    () => ({
      onDragStart({ active }) {
        return `Picked up issue ${String(active.id)}. Use arrow keys to move across columns and press Space to drop.`;
      },
      onDragOver({ active, over }) {
        if (!over) return undefined;
        const data = over.data.current as DropTargetData | undefined;
        if (!data) return undefined;
        if (data.type === 'card' && data.issueId) {
          return `Issue ${String(active.id)} is over ${data.issueId} in ${STATUS_LABELS[data.status]}.`;
        }
        return `Issue ${String(active.id)} is over ${STATUS_LABELS[data.status]} column.`;
      },
      onDragEnd({ active, over }) {
        if (!over) return `Dropped issue ${String(active.id)}.`;
        const data = over.data.current as DropTargetData | undefined;
        if (!data) return `Dropped issue ${String(active.id)}.`;
        return `Moved issue ${String(active.id)} to ${STATUS_LABELS[data.status]}.`;
      },
      onDragCancel({ active }) {
        return `Cancelled dragging issue ${String(active.id)}.`;
      },
    }),
    [],
  );

  const handleDragStart = useCallback((event: DragStartEvent) => {
    setActiveDragId(String(event.active.id));
  }, []);

  const handleDragCancel = useCallback(() => {
    setActiveDragId(null);
  }, []);

  const handleDragEnd = useCallback(
    (event: DragEndEvent) => {
      const draggedId = String(event.active.id);
      setActiveDragId(null);

      const over = event.over;
      if (!over) return;

      const overData = over.data.current as DropTargetData | undefined;
      if (!overData) return;

      const targetStatus = overData.status;
      const columnIds = useIssueStore
        .getState()
        .filteredIdsByStatus[targetStatus].filter((id) => id !== draggedId);

      if (overData.type === 'card' && overData.issueId) {
        if (overData.issueId === draggedId) {
          return;
        }
        const overIndex = columnIds.indexOf(overData.issueId);
        if (overIndex === -1) {
          void moveIssueOptimistic(draggedId, targetStatus, undefined, columnIds[0]);
          return;
        }

        const translatedRect = event.active.rect.current.translated;
        const insertAfter = translatedRect
          ? translatedRect.top + translatedRect.height / 2 >
            over.rect.top + over.rect.height / 2
          : false;

        if (insertAfter) {
          const prevId = columnIds[overIndex];
          const nextId = columnIds[overIndex + 1];
          void moveIssueOptimistic(draggedId, targetStatus, prevId, nextId);
        } else {
          const prevId = overIndex > 0 ? columnIds[overIndex - 1] : undefined;
          const nextId = columnIds[overIndex];
          void moveIssueOptimistic(draggedId, targetStatus, prevId, nextId);
        }
        return;
      }

      // Dropped onto column track surface
      if (columnIds.length === 0) {
        void moveIssueOptimistic(draggedId, targetStatus, undefined, undefined);
        return;
      }

      const translatedRect = event.active.rect.current.translated;
      const droppedNearTop = translatedRect
        ? translatedRect.top < over.rect.top + 88
        : false;

      if (droppedNearTop) {
        void moveIssueOptimistic(draggedId, targetStatus, undefined, columnIds[0]);
      } else {
        const lastId = columnIds[columnIds.length - 1];
        void moveIssueOptimistic(draggedId, targetStatus, lastId, undefined);
      }
    },
    [moveIssueOptimistic],
  );

  return (
    <DndContext
      sensors={sensors}
      collisionDetection={closestCorners}
      accessibility={{ announcements }}
      onDragStart={handleDragStart}
      onDragCancel={handleDragCancel}
      onDragEnd={handleDragEnd}
    >
      <div
        data-testid="kanban-board-view"
        className="cadence-scroll flex h-full w-full flex-1 snap-x snap-mandatory gap-3 overflow-x-auto overflow-y-hidden p-3 md:snap-none md:gap-5 md:p-5"
      >
        {STATUSES.map((status) => (
          <VirtualizedColumn key={status} status={status} activeDragId={activeDragId} />
        ))}
      </div>

      <DragOverlay dropAnimation={null}>
        {activeDragId ? (
          <div className="w-[285px]">
            <IssueCard issueId={activeDragId} isOverlay />
          </div>
        ) : null}
      </DragOverlay>
    </DndContext>
  );
};
