import React from 'react';

interface AvatarProps {
  name: string;
  size?: 'sm' | 'md' | 'lg';
  className?: string;
}

const DUOTONE_PALETTES = [
  'bg-indigo-500/12 text-indigo-700 border-indigo-500/25 dark:bg-indigo-400/15 dark:text-indigo-300 dark:border-indigo-400/25',
  'bg-emerald-500/12 text-emerald-700 border-emerald-500/25 dark:bg-emerald-400/15 dark:text-emerald-300 dark:border-emerald-400/25',
  'bg-violet-500/12 text-violet-700 border-violet-500/25 dark:bg-violet-400/15 dark:text-violet-300 dark:border-violet-400/25',
  'bg-sky-500/12 text-sky-700 border-sky-500/25 dark:bg-sky-400/15 dark:text-sky-300 dark:border-sky-400/25',
  'bg-amber-500/12 text-amber-700 border-amber-500/25 dark:bg-amber-400/15 dark:text-amber-300 dark:border-amber-400/25',
  'bg-rose-500/12 text-rose-700 border-rose-500/25 dark:bg-rose-400/15 dark:text-rose-300 dark:border-rose-400/25',
  'bg-teal-500/12 text-teal-700 border-teal-500/25 dark:bg-teal-400/15 dark:text-teal-300 dark:border-teal-400/25',
  'bg-fuchsia-500/12 text-fuchsia-700 border-fuchsia-500/25 dark:bg-fuchsia-400/15 dark:text-fuchsia-300 dark:border-fuchsia-400/25',
] as const;

function hashNameToPalette(name: string): string {
  let hash = 0;
  for (let i = 0; i < name.length; i++) {
    hash = (hash * 31 + name.charCodeAt(i)) >>> 0;
  }
  return DUOTONE_PALETTES[hash % DUOTONE_PALETTES.length]!;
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
    const paletteClass = hashNameToPalette(name);
    const dimensionClass =
      size === 'sm'
        ? 'h-[22px] w-[22px] text-[10px]'
        : size === 'md'
          ? 'h-7 w-7 text-[11px]'
          : 'h-9 w-9 text-[13px]';

    return (
      <span
        title={name}
        aria-label={`Assigned to ${name}`}
        className={`inline-flex shrink-0 select-none items-center justify-center rounded-full border font-semibold tracking-tight ${paletteClass} ${dimensionClass} ${className}`}
      >
        {initials}
      </span>
    );
  },
);

Avatar.displayName = 'Avatar';
