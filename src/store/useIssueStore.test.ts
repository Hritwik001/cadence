import { beforeEach, describe, expect, it, vi } from 'vitest';
import { generateSeedIssues } from '../domain/seedGenerator';
import type { Issue } from '../domain/types';

const mockDbIssues = new Map<string, Issue>();

vi.mock('../services/db', () => ({
  loadOrSeedIssues: vi.fn(
    async (onProgress?: (p: { phase: string; loaded: number; total: number }) => void) => {
      const list = Array.from(mockDbIssues.values());
      onProgress?.({ phase: 'ready', loaded: list.length, total: list.length });
      return list;
    },
  ),
  resetAndReseedDatabase: vi.fn(async () => {
    const fresh = generateSeedIssues(40, 99);
    mockDbIssues.clear();
    for (const item of fresh) {
      mockDbIssues.set(item.id, item);
    }
    return fresh;
  }),
  persistIssue: vi.fn(async (issue: Issue) => {
    mockDbIssues.set(issue.id, issue);
  }),
  removePersistedIssue: vi.fn(async (id: string) => {
    mockDbIssues.delete(id);
  }),
}));

import { DEFAULT_FILTERS, DEFAULT_SORT, useIssueStore } from './useIssueStore';

describe('useIssueStore — normalized state, optimistic mutations & atomic failure rollback', () => {
  beforeEach(async () => {
    mockDbIssues.clear();
    const initial = generateSeedIssues(60, 2026);
    for (const issue of initial) {
      mockDbIssues.set(issue.id, issue);
    }

    useIssueStore.setState({
      byId: {},
      totalIssueCount: 0,
      maxIssueNumber: 1000,
      filteredIdsByStatus: {
        backlog: [],
        in_progress: [],
        in_review: [],
        done: [],
      },
      allFilteredIds: [],
      totalMatches: 0,
      viewMode: 'board',
      selectedIssueId: null,
      isCreateModalOpen: false,
      isCommandPaletteOpen: false,
      filters: DEFAULT_FILTERS,
      sort: DEFAULT_SORT,
      simulateFailure: false,
      pendingIssueIds: {},
      toasts: [],
      isHydrating: true,
      apiLatencyMs: 5,
    });

    await useIssueStore.getState().hydrateWorkspace();
  });

  it('hydrates and normalizes all issues into O(1) byId lookup map', () => {
    const state = useIssueStore.getState();
    expect(state.isHydrating).toBe(false);
    expect(state.dbStatus).toBe('ready');
    expect(state.totalIssueCount).toBe(60);
    expect(state.maxIssueNumber).toBe(1060);
    expect(Object.keys(state.byId)).toHaveLength(60);
    expect(state.allFilteredIds).toHaveLength(60);
  });

  it('applies search queries, facet filter toggles, clearFilters, and sort toggles', async () => {
    const store = useIssueStore.getState();

    await store.togglePriorityFilter('P0');
    expect(useIssueStore.getState().filters.priorities).toEqual(['P0']);
    for (const id of useIssueStore.getState().allFilteredIds) {
      expect(useIssueStore.getState().byId[id]?.priority).toBe('P0');
    }

    await store.toggleCategoryFilter('Frontend');
    expect(useIssueStore.getState().filters.categories).toEqual(['Frontend']);

    await store.toggleAssigneeFilter('Ananya Rao');
    expect(useIssueStore.getState().filters.assignees).toEqual(['Ananya Rao']);

    await store.setSearchQuery('priority:P0');
    expect(useIssueStore.getState().filters.query).toBe('priority:P0');

    await store.clearFilters();
    expect(useIssueStore.getState().totalMatches).toBe(60);

    await store.setSort('key');
    expect(useIssueStore.getState().sort).toEqual({ field: 'key', direction: 'asc' });
    await store.setSort('key');
    expect(useIssueStore.getState().sort).toEqual({ field: 'key', direction: 'desc' });
  });

  it('optimistically updates status & rank and persists to IndexedDB on success', async () => {
    const target = useIssueStore.getState().byId['CAD-1001']!;
    const newStatus = target.status === 'done' ? 'in_progress' : 'done';
    const destIds = useIssueStore.getState().filteredIdsByStatus[newStatus];

    const promise = useIssueStore
      .getState()
      .moveIssueOptimistic('CAD-1001', newStatus, undefined, destIds[0]);

    // Immediate 0ms optimistic state assertion before Promise resolves
    expect(useIssueStore.getState().byId['CAD-1001']?.status).toBe(newStatus);
    expect(useIssueStore.getState().pendingIssueIds['CAD-1001']).toBe(true);

    const ok = await promise;
    expect(ok).toBe(true);
    expect(useIssueStore.getState().pendingIssueIds['CAD-1001']).toBeUndefined();
    expect(mockDbIssues.get('CAD-1001')?.status).toBe(newStatus);
  });

  it('atomically rolls back status & rank on simulated API failure and supports Toast retry', async () => {
    const original = useIssueStore.getState().byId['CAD-1002']!;
    const originalStatus = original.status;
    const originalRank = original.rank;
    const attemptedStatus = originalStatus === 'in_review' ? 'done' : 'in_review';

    useIssueStore.getState().setSimulateFailure(true);

    const movePromise = useIssueStore
      .getState()
      .moveIssueOptimistic('CAD-1002', attemptedStatus);

    // 0ms optimistic transition happened immediately
    expect(useIssueStore.getState().byId['CAD-1002']?.status).toBe(attemptedStatus);

    const ok = await movePromise;
    expect(ok).toBe(false);

    // Verified atomic rollback back to exact prior snapshot
    const afterRollback = useIssueStore.getState();
    expect(afterRollback.byId['CAD-1002']?.status).toBe(originalStatus);
    expect(afterRollback.byId['CAD-1002']?.rank).toBe(originalRank);
    expect(afterRollback.filteredIdsByStatus[originalStatus]).toContain('CAD-1002');
    expect(afterRollback.filteredIdsByStatus[attemptedStatus]).not.toContain('CAD-1002');
    expect(afterRollback.toasts).toHaveLength(1);
    expect(afterRollback.toasts[0]?.title).toContain('Sync failed — reverted CAD-1002');

    // Disable failure mode and invoke the toast's Retry handler
    useIssueStore.getState().setSimulateFailure(false);
    const retryFn = afterRollback.toasts[0]?.onRetry;
    expect(retryFn).toBeTypeOf('function');
    retryFn?.();

    await vi.waitFor(() => {
      expect(useIssueStore.getState().byId['CAD-1002']?.status).toBe(attemptedStatus);
      expect(useIssueStore.getState().pendingIssueIds['CAD-1002']).toBeUndefined();
    });
  });

  it('creates sequential CAD-xxxxx issues optimistically and rolls back creation on API failure', async () => {
    const created = await useIssueStore.getState().createIssueOptimistic({
      title: 'Harden Web Worker request cancellation guard',
      description: 'Verify monotonic requestId sequence',
      status: 'backlog',
      priority: 'P1',
      category: 'Frontend',
      assignee: 'Ananya Rao',
    });

    expect(created?.key).toBe('CAD-1061');
    expect(useIssueStore.getState().totalIssueCount).toBe(61);
    expect(useIssueStore.getState().filteredIdsByStatus.backlog[0]).toBe('CAD-1061');

    // Now test failed creation rollback
    useIssueStore.getState().setSimulateFailure(true);
    const failedCreate = await useIssueStore.getState().createIssueOptimistic({
      title: 'Transient issue that will fail cloud sync',
      description: 'Should vanish on rollback',
      status: 'in_progress',
      priority: 'P0',
      category: 'API',
      assignee: 'Marcus Vance',
    });

    expect(failedCreate).toBeNull();
    expect(useIssueStore.getState().byId['CAD-1062']).toBeUndefined();
    expect(useIssueStore.getState().totalIssueCount).toBe(61);
  });

  it('synchronizes external BroadcastChannel tab messages and dataset resets cleanly', async () => {
    const externalIssue: Issue = {
      ...useIssueStore.getState().byId['CAD-1005']!,
      title: 'Updated from sibling browser tab',
      status: 'done',
    };

    await useIssueStore.getState().applyExternalTabMessage({
      type: 'ISSUE_UPSERTED',
      senderTabId: 'other-tab-id',
      issue: externalIssue,
    });
    expect(useIssueStore.getState().byId['CAD-1005']?.title).toBe(
      'Updated from sibling browser tab',
    );

    await useIssueStore.getState().applyExternalTabMessage({
      type: 'ISSUE_DELETED',
      senderTabId: 'other-tab-id',
      issueId: 'CAD-1005',
    });
    expect(useIssueStore.getState().byId['CAD-1005']).toBeUndefined();

    await useIssueStore.getState().resetDataset();
    expect(useIssueStore.getState().totalIssueCount).toBe(40);
  });

  it('optimistically deletes an issue from store & IndexedDB and atomically restores it on API failure', async () => {
    // 1. Simulated failure restores deleted issue atomically
    useIssueStore.getState().setSimulateFailure(true);
    useIssueStore.getState().selectIssue('CAD-1003');

    const failPromise = useIssueStore.getState().deleteIssueOptimistic('CAD-1003');
    // Immediate 0ms removal & drawer close
    expect(useIssueStore.getState().byId['CAD-1003']).toBeUndefined();
    expect(useIssueStore.getState().selectedIssueId).toBeNull();

    const failOk = await failPromise;
    expect(failOk).toBe(false);
    expect(useIssueStore.getState().byId['CAD-1003']).toBeDefined();
    expect(useIssueStore.getState().totalIssueCount).toBe(60);

    // 2. Successful deletion removes from store & IndexedDB permanently
    useIssueStore.getState().setSimulateFailure(false);
    const deleteOk = await useIssueStore.getState().deleteIssueOptimistic('CAD-1003');
    expect(deleteOk).toBe(true);
    expect(useIssueStore.getState().byId['CAD-1003']).toBeUndefined();
    expect(useIssueStore.getState().totalIssueCount).toBe(59);
    expect(mockDbIssues.has('CAD-1003')).toBe(false);
  });

  it('tracks live workspaceStats analytics, switches active engineer persona, and navigates across pages', async () => {
    const store = useIssueStore.getState();
    expect(store.workspaceStats.totalIssues).toBe(60);

    store.setCurrentUser('Marcus Vance');
    expect(useIssueStore.getState().currentUser).toBe('Marcus Vance');

    store.setActivePage('my_issues');
    expect(useIssueStore.getState().activePage).toBe('my_issues');

    store.setActivePage('insights');
    expect(useIssueStore.getState().activePage).toBe('insights');

    store.toggleSidebar();
    expect(useIssueStore.getState().isSidebarCollapsed).toBe(true);

    store.toggleSummaryStrip();
    expect(useIssueStore.getState().showSummaryStrip).toBe(false);

    await store.navigateToFilteredWorkboard({ categories: ['Security'] });
    expect(useIssueStore.getState().activePage).toBe('workboard');
    expect(useIssueStore.getState().filters.categories).toEqual(['Security']);

    store.enterWorkspace('my_issues');
    expect(useIssueStore.getState().hasEnteredWorkspace).toBe(true);
    expect(useIssueStore.getState().activePage).toBe('my_issues');

    store.openWelcomePortal();
    expect(useIssueStore.getState().hasEnteredWorkspace).toBe(false);
  });
});
