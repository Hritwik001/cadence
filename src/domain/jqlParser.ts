import { CATEGORIES, PRIORITIES } from './types';
import type { Category, ParsedJqlQuery, Priority, Status } from './types';

const PRIORITY_MAP = new Map<string, Priority>(PRIORITIES.map((p) => [p.toLowerCase(), p]));

const STATUS_ALIASES: Record<string, Status> = {
  backlog: 'backlog',
  todo: 'backlog',
  in_progress: 'in_progress',
  'in-progress': 'in_progress',
  inprogress: 'in_progress',
  active: 'in_progress',
  in_review: 'in_review',
  'in-review': 'in_review',
  inreview: 'in_review',
  review: 'in_review',
  done: 'done',
  closed: 'done',
  completed: 'done',
};

const CATEGORY_MAP = new Map<string, Category>(CATEGORIES.map((c) => [c.toLowerCase(), c]));

/**
 * Parses inline JQL-style search tokens alongside free-text terms.
 * Supported tokens (case-insensitive, comma-separated multi-values supported):
 * - `priority:P0` or `priority:P0,P1` or `p:P0`
 * - `status:in_progress` or `status:done`
 * - `category:frontend` or `cat:infra`
 * - `assignee:ananya` or `assignee:"Ananya Rao"`
 *
 * Unknown or malformed `field:value` tokens gracefully fall back to free-text search terms.
 */
export function parseJqlQuery(rawQuery: string): ParsedJqlQuery {
  const priorities = new Set<Priority>();
  const statuses = new Set<Status>();
  const categories = new Set<Category>();
  const assigneeTerms: string[] = [];
  const freeTextTerms: string[] = [];

  const trimmed = rawQuery.trim();
  if (!trimmed) {
    return {
      freeTextTerms: [],
      priorities: [],
      statuses: [],
      categories: [],
      assigneeTerms: [],
    };
  }

  // Tokenize respecting quoted values like assignee:"Ananya Rao" or "memory leak"
  const tokenRegex = /(\w+:"[^"]*"|"[^"]*"|\S+)/g;
  const matches = trimmed.match(tokenRegex) ?? [];

  for (const rawToken of matches) {
    const colonIdx = rawToken.indexOf(':');
    if (colonIdx > 0 && !rawToken.startsWith('"')) {
      const field = rawToken.slice(0, colonIdx).toLowerCase();
      const rawValue = rawToken
        .slice(colonIdx + 1)
        .replace(/^"|"$/g, '')
        .trim();

      if (rawValue.length === 0) {
        freeTextTerms.push(rawToken.toLowerCase());
        continue;
      }

      if (field === 'priority' || field === 'p') {
        const parts = rawValue.split(',').map((s) => s.trim().toLowerCase());
        const matched: Priority[] = [];
        for (const part of parts) {
          const found = PRIORITY_MAP.get(part);
          if (found) matched.push(found);
        }
        if (matched.length > 0) {
          for (const m of matched) priorities.add(m);
          continue;
        }
      } else if (field === 'status' || field === 's') {
        const parts = rawValue.split(',').map((s) => s.trim().toLowerCase());
        const matched: Status[] = [];
        for (const part of parts) {
          const found = STATUS_ALIASES[part];
          if (found) matched.push(found);
        }
        if (matched.length > 0) {
          for (const m of matched) statuses.add(m);
          continue;
        }
      } else if (field === 'category' || field === 'cat' || field === 'type') {
        const parts = rawValue.split(',').map((s) => s.trim().toLowerCase());
        const matched: Category[] = [];
        for (const part of parts) {
          const found = CATEGORY_MAP.get(part);
          if (found) matched.push(found);
        }
        if (matched.length > 0) {
          for (const m of matched) categories.add(m);
          continue;
        }
      } else if (field === 'assignee' || field === 'owner' || field === 'user') {
        const cleaned = rawValue.toLowerCase();
        if (cleaned === 'me') {
          assigneeTerms.push('ananya');
        } else {
          const parts = cleaned
            .split(',')
            .map((s) => s.trim())
            .filter((s) => s.length > 0);
          assigneeTerms.push(...parts);
        }
        continue;
      }
    }

    const unquoted = rawToken.replace(/^"|"$/g, '').trim().toLowerCase();
    if (unquoted.length > 0) {
      freeTextTerms.push(unquoted);
    }
  }

  return {
    freeTextTerms,
    priorities: Array.from(priorities),
    statuses: Array.from(statuses),
    categories: Array.from(categories),
    assigneeTerms,
  };
}
