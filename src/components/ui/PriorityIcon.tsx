import React from 'react';
import { AlertCircle, ArrowDown, ArrowUp, Equal } from 'lucide-react';
import type { Priority } from '../../domain/types';

interface PriorityIconProps {
  priority: Priority;
  showLabel?: boolean;
  className?: string;
}

const PRIORITY_META: Record<
  Priority,
  {
    colorClass: string;
    shortLabel: string;
    ariaLabel: string;
  }
> = {
  P0: {
    colorClass: 'text-priority-p0',
    shortLabel: 'P0',
    ariaLabel: 'Priority P0 Urgent',
  },
  P1: {
    colorClass: 'text-priority-p1',
    shortLabel: 'P1',
    ariaLabel: 'Priority P1 High',
  },
  P2: {
    colorClass: 'text-priority-p2',
    shortLabel: 'P2',
    ariaLabel: 'Priority P2 Medium',
  },
  P3: {
    colorClass: 'text-priority-p3',
    shortLabel: 'P3',
    ariaLabel: 'Priority P3 Low',
  },
};

export const PriorityIcon: React.FC<PriorityIconProps> = React.memo(
  ({ priority, showLabel = false, className = '' }) => {
    const meta = PRIORITY_META[priority];

    const renderGlyph = () => {
      switch (priority) {
        case 'P0':
          return <AlertCircle className="h-3.5 w-3.5 shrink-0" strokeWidth={1.75} />;
        case 'P1':
          return <ArrowUp className="h-3.5 w-3.5 shrink-0" strokeWidth={1.75} />;
        case 'P2':
          return <Equal className="h-3.5 w-3.5 shrink-0" strokeWidth={1.75} />;
        case 'P3':
          return <ArrowDown className="h-3.5 w-3.5 shrink-0" strokeWidth={1.75} />;
      }
    };

    return (
      <span
        className={`inline-flex items-center gap-1.5 ${meta.colorClass} ${className}`}
        title={meta.ariaLabel}
        aria-label={meta.ariaLabel}
      >
        {renderGlyph()}
        {showLabel && (
          <span className="font-mono text-[11px] font-medium text-secondary">
            {meta.shortLabel}
          </span>
        )}
      </span>
    );
  },
);

PriorityIcon.displayName = 'PriorityIcon';
