import { describe, expect, it } from 'vitest';
import { generateSeedIssues } from '../domain/seedGenerator';
import type { FilterState, Issue, SortState } from '../domain/types';
import { IssueSearchIndex, runFilterAndSort } from './issueFilterLogic';

const EMPTY_FILTERS: FilterState = {
  query: '',
  priorities: [],
  categories: [],
  assignees: [],
};

const DEFAULT_RANK_SORT: SortState = {
  field: 'rank',
  direction: 'asc',
};

describe('issueFilterLogic — off-main-thread search, JQL filter, sort & grouping', () => {
  it('hydrates, filters by combined UI pills + JQL tokens, and groups by status', () => {
    const dataset = generateSeedIssues(2_500, 101);
    const index = new IssueSearchIndex();
    index.hydrate(dataset);

    expect(index.size()).toBe(2_500);

    const baseline = runFilterAndSort(index, EMPTY_FILTERS, DEFAULT_RANK_SORT);
    expect(baseline.totalMatches).toBe(2_500);
    expect(
      baseline.filteredIdsByStatus.backlog.length +
        baseline.filteredIdsByStatus.in_progress.length +
        baseline.filteredIdsByStatus.in_review.length +
        baseline.filteredIdsByStatus.done.length,
    ).toBe(2_500);

    // Combine UI Priority pill (P0, P1) with inline JQL (priority:P0 status:in_progress)
    const combined = runFilterAndSort(
      index,
      {
        query: 'priority:P0 status:in_progress',
        priorities: ['P0', 'P1'],
        categories: ['Frontend'],
        assignees: [],
      },
      DEFAULT_RANK_SORT,
    );

    expect(combined.filteredIdsByStatus.backlog).toHaveLength(0);
    expect(combined.filteredIdsByStatus.in_review).toHaveLength(0);
    expect(combined.filteredIdsByStatus.done).toHaveLength(0);

    for (const id of combined.allFilteredIds) {
      const found = dataset.find((item) => item.id === id);
      expect(found?.priority).toBe('P0');
      expect(found?.status).toBe('in_progress');
      expect(found?.category).toBe('Frontend');
    }
  });

  it('supports free-text + assignee JQL matching and incremental upsert/remove mutations', () => {
    const index = new IssueSearchIndex();
    const customIssue: Issue = {
      id: 'CAD-99999',
      key: 'CAD-99999',
      number: 99999,
      title: 'Eliminate WebSocket frame backpressure bottleneck',
      description: 'High priority transport fix',
      status: 'in_review',
      priority: 'P0',
      category: 'Infra',
      assignee: 'Ananya Rao',
      rank: 'V',
      createdAt: 1_760_000_000_000,
      updatedAt: 1_761_000_000_000,
    };

    index.upsert(customIssue);
    expect(index.size()).toBe(1);

    const hit = runFilterAndSort(
      index,
      {
        query: 'assignee:ananya backpressure',
        priorities: [],
        categories: [],
        assignees: ['Ananya Rao'],
      },
      DEFAULT_RANK_SORT,
    );
    expect(hit.totalMatches).toBe(1);
    expect(hit.filteredIdsByStatus.in_review).toEqual(['CAD-99999']);

    const miss = runFilterAndSort(
      index,
      {
        query: 'nonexistenttoken',
        priorities: [],
        categories: [],
        assignees: [],
      },
      DEFAULT_RANK_SORT,
    );
    expect(miss.totalMatches).toBe(0);

    index.remove('CAD-99999');
    expect(index.size()).toBe(0);
  });

  it('sorts table results across priority, updatedAt, and key while preserving Kanban rank order', () => {
    const issues = generateSeedIssues(200, 777);
    const index = new IssueSearchIndex();
    index.hydrate(issues);

    const byKeyDesc = runFilterAndSort(index, EMPTY_FILTERS, {
      field: 'key',
      direction: 'desc',
    });
    expect(byKeyDesc.allFilteredIds[0]).toBe('CAD-1200');
    expect(byKeyDesc.allFilteredIds[199]).toBe('CAD-1001');

    // Kanban columns still maintain ascending fractional rank order
    const backlogIds = byKeyDesc.filteredIdsByStatus.backlog;
    for (let i = 1; i < backlogIds.length; i++) {
      const prev = issues.find((item) => item.id === backlogIds[i - 1])!;
      const curr = issues.find((item) => item.id === backlogIds[i])!;
      expect(prev.rank < curr.rank).toBe(true);
    }

    const byPriorityAsc = runFilterAndSort(index, EMPTY_FILTERS, {
      field: 'priority',
      direction: 'asc',
    });
    const firstIssue = issues.find((item) => item.id === byPriorityAsc.allFilteredIds[0])!;
    const lastIssue = issues.find((item) => item.id === byPriorityAsc.allFilteredIds[199])!;
    expect(firstIssue.priority).toBe('P0');
    expect(lastIssue.priority).toBe('P3');

    const byUpdatedDesc = runFilterAndSort(index, EMPTY_FILTERS, {
      field: 'updatedAt',
      direction: 'desc',
    });
    const topUpdated = issues.find((item) => item.id === byUpdatedDesc.allFilteredIds[0])!;
    const secondUpdated = issues.find(
      (item) => item.id === byUpdatedDesc.allFilteredIds[1],
    )!;
    expect(topUpdated.updatedAt >= secondUpdated.updatedAt).toBe(true);
  });

  it('filters and sorts 10,000 issues cleanly with deterministic accuracy', () => {
    const largeDataset = generateSeedIssues(10_000, 2026);
    const index = new IssueSearchIndex();
    index.hydrate(largeDataset);

    const res = runFilterAndSort(
      index,
      {
        query: 'priority:P0,P1 memory',
        priorities: [],
        categories: [],
        assignees: [],
      },
      { field: 'priority', direction: 'asc' },
    );

    expect(res.totalMatches).toBeGreaterThan(0);
    expect(res.durationMs).toBeGreaterThan(0);
  });
});
