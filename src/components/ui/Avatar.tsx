import React from 'react';

interface AvatarProps {
  name: string;
  size?: 'sm' | 'md';
  className?: string;
}

function extractInitials(fullName: string): string {
  const parts = fullName.trim().split(/\s+/);
  if (parts.length === 0 || !parts[0]) return '?';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  const first = parts[0][0] ?? '';
  const last = parts[parts.length - 1]?.[0] ?? '';
  return `${first}${last}`.toUpperCase();
}

export const Avatar: React.FC<AvatarProps> = React.memo(
  ({ name, size = 'sm', className = '' }) => {
    const initials = extractInitials(name);
    const dimensionClass =
      size === 'sm' ? 'h-[22px] w-[22px] text-[10px]' : 'h-6 w-6 text-[11px]';

    return (
      <span
        title={name}
        aria-label={`Assigned to ${name}`}
        className={`inline-flex shrink-0 select-none items-center justify-center rounded-full border border-hairline bg-track font-medium tracking-tight text-secondary ${dimensionClass} ${className}`}
      >
        {initials}
      </span>
    );
  },
);

Avatar.displayName = 'Avatar';
