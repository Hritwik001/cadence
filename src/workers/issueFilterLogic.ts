import { compareRanks } from '../domain/fractionalIndex';
import { parseJqlQuery } from '../domain/jqlParser';
import { PRIORITY_WEIGHT } from '../domain/types';
import type {
  Category,
  FilteredIdsByStatus,
  FilterQueryResult,
  FilterState,
  Issue,
  Priority,
  SortState,
  Status,
} from '../domain/types';

export interface IndexedIssueEntry {
  issue: Issue;
  keyLower: string;
  titleLower: string;
  assigneeLower: string;
}

export class IssueSearchIndex {
  private entries = new Map<string, IndexedIssueEntry>();

  public hydrate(issues: readonly Issue[]): void {
    this.entries.clear();
    for (let i = 0; i < issues.length; i++) {
      const issue = issues[i]!;
      this.entries.set(issue.id, this.toEntry(issue));
    }
  }

  public upsert(issue: Issue): void {
    this.entries.set(issue.id, this.toEntry(issue));
  }

  public remove(issueId: string): void {
    this.entries.delete(issueId);
  }

  public size(): number {
    return this.entries.size;
  }

  public values(): IterableIterator<IndexedIssueEntry> {
    return this.entries.values();
  }

  private toEntry(issue: Issue): IndexedIssueEntry {
    return {
      issue,
      keyLower: issue.key.toLowerCase(),
      titleLower: issue.title.toLowerCase(),
      assigneeLower: issue.assignee.toLowerCase(),
    };
  }
}

function nowMs(): number {
  return typeof performance !== 'undefined' ? performance.now() : Date.now();
}

function compareIssues(a: Issue, b: Issue, sort: SortState): number {
  const dir = sort.direction === 'asc' ? 1 : -1;

  switch (sort.field) {
    case 'rank': {
      const cmp = compareRanks(a.rank, b.rank);
      if (cmp !== 0) return cmp * dir;
      return (a.number - b.number) * dir;
    }
    case 'priority': {
      const diff = PRIORITY_WEIGHT[a.priority] - PRIORITY_WEIGHT[b.priority];
      if (diff !== 0) return diff * dir;
      return compareRanks(a.rank, b.rank);
    }
    case 'updatedAt': {
      const diff = a.updatedAt - b.updatedAt;
      if (diff !== 0) return diff * dir;
      return compareRanks(a.rank, b.rank);
    }
    case 'key': {
      const diff = a.number - b.number;
      if (diff !== 0) return diff * dir;
      return compareRanks(a.rank, b.rank);
    }
  }
}

/**
 * Pure off-main-thread search, JQL filter, sort, and column-grouping execution.
 * Combines structured UI pills with inline JQL tokens (`priority:P0`, `status:done`, etc.).
 */
export function runFilterAndSort(
  index: IssueSearchIndex,
  filters: FilterState,
  sort: SortState,
): FilterQueryResult {
  const start = nowMs();
  const parsed = parseJqlQuery(filters.query);

  // Merge UI filter pills with inline JQL tokens:
  // If both UI pill and JQL specify values for the same facet, intersect when non-empty;
  // otherwise apply whichever constraint set is active.
  const activePriorities = resolveFacetSet<Priority>(filters.priorities, parsed.priorities);
  const activeCategories = resolveFacetSet<Category>(filters.categories, parsed.categories);
  const activeStatuses =
    parsed.statuses.length > 0 ? new Set<Status>(parsed.statuses) : null;
  const activeAssigneesUi =
    filters.assignees.length > 0 ? new Set<string>(filters.assignees) : null;

  const jqlAssigneeTerms = parsed.assigneeTerms;
  const freeTerms = parsed.freeTextTerms;

  const matchedIssues: Issue[] = [];

  for (const entry of index.values()) {
    const { issue, keyLower, titleLower, assigneeLower } = entry;

    if (activePriorities !== null && !activePriorities.has(issue.priority)) {
      continue;
    }

    if (activeCategories !== null && !activeCategories.has(issue.category)) {
      continue;
    }

    if (activeStatuses !== null && !activeStatuses.has(issue.status)) {
      continue;
    }

    if (activeAssigneesUi !== null && !activeAssigneesUi.has(issue.assignee)) {
      continue;
    }

    if (jqlAssigneeTerms.length > 0) {
      let assigneeMatched = false;
      for (let i = 0; i < jqlAssigneeTerms.length; i++) {
        if (assigneeLower.includes(jqlAssigneeTerms[i]!)) {
          assigneeMatched = true;
          break;
        }
      }
      if (!assigneeMatched) continue;
    }

    if (freeTerms.length > 0) {
      let allTermsMatch = true;
      for (let i = 0; i < freeTerms.length; i++) {
        const term = freeTerms[i]!;
        if (
          !keyLower.includes(term) &&
          !titleLower.includes(term) &&
          !assigneeLower.includes(term)
        ) {
          allTermsMatch = false;
          break;
        }
      }
      if (!allTermsMatch) continue;
    }

    matchedIssues.push(issue);
  }

  // Table view uses the user's active sort; Board columns always respect rank order
  // when sort.field === 'rank', or reflect active sort cleanly across both views.
  matchedIssues.sort((a, b) => compareIssues(a, b, sort));

  const allFilteredIds = new Array<string>(matchedIssues.length);
  const filteredIdsByStatus: FilteredIdsByStatus = {
    backlog: [],
    in_progress: [],
    in_review: [],
    done: [],
  };

  if (sort.field === 'rank' && sort.direction === 'asc') {
    for (let i = 0; i < matchedIssues.length; i++) {
      const issue = matchedIssues[i]!;
      allFilteredIds[i] = issue.id;
      filteredIdsByStatus[issue.status].push(issue.id);
    }
  } else {
    // Keep allFilteredIds in the active Table sort order, while Kanban columns
    // preserve deterministic fractional rank order for unambiguous O(1) drag-and-drop.
    const byStatusIssues: Record<Status, Issue[]> = {
      backlog: [],
      in_progress: [],
      in_review: [],
      done: [],
    };
    for (let i = 0; i < matchedIssues.length; i++) {
      const issue = matchedIssues[i]!;
      allFilteredIds[i] = issue.id;
      byStatusIssues[issue.status].push(issue);
    }
    const statuses: Status[] = ['backlog', 'in_progress', 'in_review', 'done'];
    for (const status of statuses) {
      const bucket = byStatusIssues[status];
      bucket.sort((a, b) => compareRanks(a.rank, b.rank));
      filteredIdsByStatus[status] = bucket.map((item) => item.id);
    }
  }

  const durationMs = Math.max(0.1, Number((nowMs() - start).toFixed(2)));

  return {
    filteredIdsByStatus,
    allFilteredIds,
    totalMatches: matchedIssues.length,
    durationMs,
  };
}

function resolveFacetSet<T>(
  uiValues: readonly T[],
  jqlValues: readonly T[],
): Set<T> | null {
  if (uiValues.length === 0 && jqlValues.length === 0) {
    return null;
  }
  if (uiValues.length > 0 && jqlValues.length === 0) {
    return new Set(uiValues);
  }
  if (uiValues.length === 0 && jqlValues.length > 0) {
    return new Set(jqlValues);
  }
  const jqlSet = new Set(jqlValues);
  const intersection = new Set<T>();
  for (const val of uiValues) {
    if (jqlSet.has(val)) {
      intersection.add(val);
    }
  }
  return intersection;
}
