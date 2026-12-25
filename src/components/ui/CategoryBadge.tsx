import React from 'react';
import type { Category } from '../../domain/types';

interface CategoryBadgeProps {
  category: Category;
  className?: string;
}

export const CategoryBadge: React.FC<CategoryBadgeProps> = React.memo(
  ({ category, className = '' }) => {
    return (
      <span
        className={`inline-flex items-center rounded border border-hairline bg-track/70 px-1.5 py-0.5 text-[11px] font-medium leading-none text-secondary ${className}`}
      >
        {category}
      </span>
    );
  },
);

CategoryBadge.displayName = 'CategoryBadge';
