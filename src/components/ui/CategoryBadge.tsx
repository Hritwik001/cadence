import React from 'react';
import type { Category } from '../../domain/types';

interface CategoryBadgeProps {
  category: Category;
  className?: string;
}

const CATEGORY_STYLES: Record<
  Category,
  {
    dotClass: string;
    chipClass: string;
  }
> = {
  Frontend: {
    dotClass: 'bg-indigo-500 dark:bg-indigo-400',
    chipClass:
      'border-indigo-500/20 bg-indigo-500/[0.06] text-indigo-700 dark:border-indigo-400/20 dark:bg-indigo-400/10 dark:text-indigo-300',
  },
  Infra: {
    dotClass: 'bg-sky-500 dark:bg-sky-400',
    chipClass:
      'border-sky-500/20 bg-sky-500/[0.06] text-sky-700 dark:border-sky-400/20 dark:bg-sky-400/10 dark:text-sky-300',
  },
  API: {
    dotClass: 'bg-emerald-500 dark:bg-emerald-400',
    chipClass:
      'border-emerald-500/20 bg-emerald-500/[0.06] text-emerald-700 dark:border-emerald-400/20 dark:bg-emerald-400/10 dark:text-emerald-300',
  },
  Design: {
    dotClass: 'bg-violet-500 dark:bg-violet-400',
    chipClass:
      'border-violet-500/20 bg-violet-500/[0.06] text-violet-700 dark:border-violet-400/20 dark:bg-violet-400/10 dark:text-violet-300',
  },
  Security: {
    dotClass: 'bg-rose-500 dark:bg-rose-400',
    chipClass:
      'border-rose-500/20 bg-rose-500/[0.06] text-rose-700 dark:border-rose-400/20 dark:bg-rose-400/10 dark:text-rose-300',
  },
};

export const CategoryBadge: React.FC<CategoryBadgeProps> = React.memo(
  ({ category, className = '' }) => {
    const style = CATEGORY_STYLES[category];
    return (
      <span
        className={`inline-flex items-center gap-1.5 rounded-md border px-1.5 py-0.5 text-[11px] font-medium leading-none ${style.chipClass} ${className}`}
      >
        <span
          aria-hidden="true"
          className={`h-1.5 w-1.5 shrink-0 rounded-full ${style.dotClass}`}
        />
        <span>{category}</span>
      </span>
    );
  },
);

CategoryBadge.displayName = 'CategoryBadge';
