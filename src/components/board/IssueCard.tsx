import React from 'react';
import type { DraggableAttributes } from '@dnd-kit/core';
import type { SyntheticListenerMap } from '@dnd-kit/core/dist/hooks/utilities';
import type { Issue } from '../../domain/types';
import { useIssueStore } from '../../store/useIssueStore';
import { Avatar } from '../ui/Avatar';
import { CategoryBadge } from '../ui/CategoryBadge';
import { PriorityIcon } from '../ui/PriorityIcon';

export interface IssueCardProps {
  issueId: string;
  issueOverride?: Issue;
  isOverlay?: boolean;
  isDraggingSource?: boolean;
  onSelect?: (issueId: string) => void;
  dragAttributes?: DraggableAttributes;
  dragListeners?: SyntheticListenerMap;
  setDragNodeRef?: (element: HTMLElement | null) => void;
}

export const IssueCard: React.FC<IssueCardProps> = React.memo(
  ({
    issueId,
    issueOverride,
    isOverlay = false,
    isDraggingSource = false,
    onSelect,
    dragAttributes,
    dragListeners,
    setDragNodeRef,
  }) => {
    const storeIssue = useIssueStore((s) => s.byId[issueId]);
    const isSelected = useIssueStore((s) => s.selectedIssueId === issueId);
    const isPending = useIssueStore((s) => Boolean(s.pendingIssueIds[issueId]));
    const issue = issueOverride ?? storeIssue;

    if (!issue) {
      return null;
    }

    const handleClick = () => {
      if (isDraggingSource) return;
      onSelect?.(issue.id);
    };

    const handleKeyDown = (event: React.KeyboardEvent<HTMLDivElement>) => {
      dragListeners?.onKeyDown?.(event);
      if (event.defaultPrevented) return;

      if (event.key === 'Enter' || (!dragListeners && event.key === ' ')) {
        event.preventDefault();
        onSelect?.(issue.id);
      }
    };

    return (
      <div
        ref={setDragNodeRef}
        {...dragAttributes}
        {...dragListeners}
        role="button"
        tabIndex={0}
        onClick={handleClick}
        onKeyDown={handleKeyDown}
        data-issue-card={isOverlay ? undefined : issue.id}
        data-testid={isOverlay ? 'drag-overlay-card' : `issue-card-${issue.key}`}
        aria-label={`${issue.key}: ${issue.title}`}
        className={`calm-transition group flex cursor-grab select-none flex-col gap-2 rounded-xl border bg-surface p-3.5 text-left active:cursor-grabbing ${
          isOverlay
            ? 'cursor-grabbing border-accent/45 shadow-drag ring-1 ring-accent/20'
            : isDraggingSource
              ? 'border-dashed border-hairline-strong opacity-35'
              : isSelected
                ? 'border-accent bg-surface shadow-card-hover ring-1 ring-accent/25'
                : 'elevated-card border-hairline hover:border-hairline-strong hover:bg-surface-hover'
        } ${isPending && !isOverlay ? 'opacity-70' : ''}`}
      >
        {/* 1. Top Row: Monospace ticket key (left) + subtle priority icon (right) */}
        <div className="flex items-center justify-between gap-2">
          <span className="font-mono text-[11px] font-medium tracking-tight text-muted group-hover:text-secondary">
            {issue.key}
          </span>
          <PriorityIcon priority={issue.priority} />
        </div>

        {/* 2. Title: Crisp 2-line clamped title */}
        <h3 className="line-clamp-2 text-[13.5px] font-medium leading-snug text-primary">
          {issue.title}
        </h3>

        {/* 3. Footer Row: Single semantic category tag (left) + 22px duotone initials avatar (right) */}
        <div className="mt-0.5 flex items-center justify-between gap-2">
          <CategoryBadge category={issue.category} />
          <Avatar name={issue.assignee} size="sm" />
        </div>
      </div>
    );
  },
);

IssueCard.displayName = 'IssueCard';
