import { create } from 'zustand';
import { compareRanks, generateRankBetween } from '../domain/fractionalIndex';
import { ASSIGNEES, STATUS_LABELS } from '../domain/types';
import type {
  Category,
  FilteredIdsByStatus,
  FilterQueryResult,
  FilterState,
  Issue,
  Priority,
  SortField,
  SortState,
  Status,
  ViewMode,
  WorkspacePage,
  WorkspaceStats,
} from '../domain/types';
import type { HydrationProgress } from '../services/db';
import { mockCloudApi } from '../services/mockCloudApi';
import { tabSync } from '../services/tabSync';
import type { TabSyncMessage } from '../services/tabSync';
import { createEmptyWorkspaceStats } from '../workers/issueFilterLogic';
import { StaleWorkerRequestError, workerClient } from '../workers/workerClient';

export const DEFAULT_FILTERS: FilterState = {
  query: '',
  priorities: [],
  categories: [],
  assignees: [],
};

export const DEFAULT_SORT: SortState = {
  field: 'rank',
  direction: 'asc',
};

const EMPTY_BY_STATUS: FilteredIdsByStatus = {
  backlog: [],
  in_progress: [],
  in_review: [],
  done: [],
};

const CURRENT_USER_STORAGE_KEY = 'cadence-active-user';
const SESSION_ENTERED_KEY = 'cadence-entered-session';

function readInitialEnteredSession(): boolean {
  if (typeof window === 'undefined') return false;
  try {
    return window.sessionStorage.getItem(SESSION_ENTERED_KEY) === 'true';
  } catch {
    return false;
  }
}

function readInitialCurrentUser(): string {
  if (typeof window === 'undefined') return ASSIGNEES[0];
  try {
    const stored = window.localStorage.getItem(CURRENT_USER_STORAGE_KEY);
    if (stored && (ASSIGNEES as readonly string[]).includes(stored)) {
      return stored;
    }
  } catch {
    // Ignore storage errors
  }
  return ASSIGNEES[0];
}

export interface ToastNotice {
  id: string;
  variant: 'error' | 'info';
  title: string;
  description?: string;
  retryLabel?: string;
  onRetry?: () => void;
}

export interface CreateIssueInput {
  title: string;
  description: string;
  status: Status;
  priority: Priority;
  category: Category;
  assignee: string;
}

export type IssuePatch = Partial<
  Pick<
    Issue,
    'title' | 'description' | 'status' | 'priority' | 'category' | 'assignee' | 'rank'
  >
>;

export interface IssueStoreState {
  byId: Record<string, Issue>;
  totalIssueCount: number;
  maxIssueNumber: number;
  filteredIdsByStatus: FilteredIdsByStatus;
  allFilteredIds: string[];
  totalMatches: number;
  workspaceStats: WorkspaceStats;

  hasEnteredWorkspace: boolean;
  activePage: WorkspacePage;
  currentUser: string;
  isSidebarCollapsed: boolean;
  showSummaryStrip: boolean;

  viewMode: ViewMode;
  selectedIssueId: string | null;
  isCreateModalOpen: boolean;
  createModalDefaults: {
    status: Status;
    assignee?: string;
    priority?: Priority;
  };
  isCommandPaletteOpen: boolean;
  filters: FilterState;
  sort: SortState;

  simulateFailure: boolean;
  pendingIssueIds: Record<string, boolean>;
  toasts: ToastNotice[];

  isHydrating: boolean;
  hydrationProgress: HydrationProgress;
  dbStatus: 'initializing' | 'seeding' | 'ready' | 'error';
  lastWorkerDurationMs: number;
  liveAnnouncement: string;
  apiLatencyMs?: number;

  hydrateWorkspace: () => Promise<void>;
  resetDataset: () => Promise<void>;
  enterWorkspace: (destination?: WorkspacePage) => void;
  openWelcomePortal: () => void;
  setActivePage: (page: WorkspacePage) => void;
  setCurrentUser: (userName: string) => void;
  toggleSidebar: () => void;
  toggleSummaryStrip: () => void;

  setViewMode: (mode: ViewMode) => void;
  selectIssue: (issueId: string | null) => void;
  setCreateModalOpen: (
    open: boolean,
    defaults?: { status?: Status; assignee?: string; priority?: Priority },
  ) => void;
  setCommandPaletteOpen: (open: boolean) => void;

  setSearchQuery: (query: string) => Promise<void>;
  navigateToFilteredWorkboard: (nextFilters: Partial<FilterState>) => Promise<void>;
  togglePriorityFilter: (priority: Priority) => Promise<void>;
  toggleCategoryFilter: (category: Category) => Promise<void>;
  toggleAssigneeFilter: (assignee: string) => Promise<void>;
  clearFilters: () => Promise<void>;
  setSort: (field: SortField) => Promise<void>;
  setSimulateFailure: (enabled: boolean) => void;

  updateIssueOptimistic: (issueId: string, patch: IssuePatch) => Promise<boolean>;
  moveIssueOptimistic: (
    issueId: string,
    targetStatus: Status,
    prevIssueId?: string,
    nextIssueId?: string,
  ) => Promise<boolean>;
  createIssueOptimistic: (input: CreateIssueInput) => Promise<Issue | null>;
  deleteIssueOptimistic: (issueId: string) => Promise<boolean>;

  applyExternalTabMessage: (message: TabSyncMessage) => Promise<void>;
  pushToast: (toast: Omit<ToastNotice, 'id'>) => string;
  dismissToast: (id: string) => void;
}

function normalizeIssues(issues: readonly Issue[]): {
  byId: Record<string, Issue>;
  maxIssueNumber: number;
} {
  const byId: Record<string, Issue> = {};
  let maxIssueNumber = 1000;
  for (let i = 0; i < issues.length; i++) {
    const issue = issues[i]!;
    byId[issue.id] = issue;
    if (issue.number > maxIssueNumber) {
      maxIssueNumber = issue.number;
    }
  }
  return { byId, maxIssueNumber };
}

function toggleArrayItem<T>(items: readonly T[], value: T): T[] {
  return items.includes(value) ? items.filter((item) => item !== value) : [...items, value];
}

function syncUpdateFilteredByStatus(
  current: FilteredIdsByStatus,
  byId: Record<string, Issue>,
  updatedIssue: Issue,
  previousStatus?: Status,
): FilteredIdsByStatus {
  const next: FilteredIdsByStatus = {
    backlog: current.backlog,
    in_progress: current.in_progress,
    in_review: current.in_review,
    done: current.done,
  };

  if (previousStatus && previousStatus !== updatedIssue.status) {
    next[previousStatus] = current[previousStatus].filter((id) => id !== updatedIssue.id);
  }

  const targetListWithoutId = next[updatedIssue.status].filter(
    (id) => id !== updatedIssue.id,
  );

  let low = 0;
  let high = targetListWithoutId.length;
  while (low < high) {
    const mid = (low + high) >>> 1;
    const midId = targetListWithoutId[mid]!;
    const midIssue = byId[midId];
    if (midIssue && compareRanks(midIssue.rank, updatedIssue.rank) < 0) {
      low = mid + 1;
    } else {
      high = mid;
    }
  }

  const updatedBucket = targetListWithoutId.slice();
  updatedBucket.splice(low, 0, updatedIssue.id);
  next[updatedIssue.status] = updatedBucket;

  return next;
}

function findFirstRankInStatus(
  byId: Record<string, Issue>,
  status: Status,
): string | undefined {
  let minRank: string | undefined;
  for (const key in byId) {
    const issue = byId[key];
    if (issue && issue.status === status) {
      if (minRank === undefined || compareRanks(issue.rank, minRank) < 0) {
        minRank = issue.rank;
      }
    }
  }
  return minRank;
}

function buildRollbackMessage(previous: Issue, attempted: Issue): string {
  if (previous.status !== attempted.status) {
    return `Sync failed — reverted ${previous.key} to ${STATUS_LABELS[previous.status]}`;
  }
  if (previous.rank !== attempted.rank) {
    return `Sync failed — reverted ${previous.key} position in ${STATUS_LABELS[previous.status]}`;
  }
  if (previous.priority !== attempted.priority) {
    return `Sync failed — reverted ${previous.key} priority to ${previous.priority}`;
  }
  return `Sync failed — reverted ${previous.key} changes`;
}

const PAGE_NAMES: Record<WorkspacePage, string> = {
  workboard: 'Workboard',
  my_issues: 'My Issues',
  triage: 'P0 War Room',
  insights: 'Workspace Insights',
};

let toastSequence = 0;

export const useIssueStore = create<IssueStoreState>((set, get) => {
  const applyQueryResult = (result: FilterQueryResult, announcement?: string): void => {
    set((state) => ({
      filteredIdsByStatus: result.filteredIdsByStatus,
      allFilteredIds: result.allFilteredIds,
      totalMatches: result.totalMatches,
      lastWorkerDurationMs: result.durationMs,
      workspaceStats: result.workspaceStats,
      liveAnnouncement:
        announcement ??
        `Showing ${result.totalMatches.toLocaleString()} of ${state.totalIssueCount.toLocaleString()} issues`,
    }));
  };

  const runWorkerQuery = async (
    nextFilters: FilterState,
    nextSort: SortState,
  ): Promise<void> => {
    try {
      const result = await workerClient.query(nextFilters, nextSort);
      applyQueryResult(result);
    } catch (err) {
      if (err instanceof StaleWorkerRequestError) {
        return;
      }
      throw err;
    }
  };

  const syncWorkerUpsert = async (issue: Issue, announcement?: string): Promise<void> => {
    try {
      const { filters, sort } = get();
      const result = await workerClient.upsertIssue(issue, filters, sort);
      applyQueryResult(result, announcement);
    } catch (err) {
      if (err instanceof StaleWorkerRequestError) {
        return;
      }
      throw err;
    }
  };

  const syncWorkerDelete = async (
    issueId: string,
    announcement?: string,
  ): Promise<void> => {
    try {
      const { filters, sort } = get();
      const result = await workerClient.deleteIssue(issueId, filters, sort);
      applyQueryResult(result, announcement);
    } catch (err) {
      if (err instanceof StaleWorkerRequestError) {
        return;
      }
      throw err;
    }
  };

  const clearPendingFlag = (issueId: string): void => {
    set((state) => {
      if (!state.pendingIssueIds[issueId]) return state;
      const nextPending = { ...state.pendingIssueIds };
      delete nextPending[issueId];
      return { pendingIssueIds: nextPending };
    });
  };

  return {
    byId: {},
    totalIssueCount: 0,
    maxIssueNumber: 1000,
    filteredIdsByStatus: EMPTY_BY_STATUS,
    allFilteredIds: [],
    totalMatches: 0,
    workspaceStats: createEmptyWorkspaceStats(),

    hasEnteredWorkspace: readInitialEnteredSession(),
    activePage: 'workboard',
    currentUser: readInitialCurrentUser(),
    isSidebarCollapsed: false,
    showSummaryStrip: true,

    viewMode: 'board',
    selectedIssueId: null,
    isCreateModalOpen: false,
    createModalDefaults: { status: 'backlog' },
    isCommandPaletteOpen: false,
    filters: DEFAULT_FILTERS,
    sort: DEFAULT_SORT,

    simulateFailure: false,
    pendingIssueIds: {},
    toasts: [],

    isHydrating: true,
    hydrationProgress: { phase: 'checking', loaded: 0, total: 50_000 },
    dbStatus: 'initializing',
    lastWorkerDurationMs: 0,
    liveAnnouncement: '',
    apiLatencyMs: undefined,

    pushToast: (toastInput) => {
      toastSequence += 1;
      const id = `toast-${Date.now()}-${toastSequence}`;
      const notice: ToastNotice = { id, ...toastInput };
      set((state) => ({
        toasts: [...state.toasts.slice(-3), notice],
      }));
      return id;
    },

    dismissToast: (id) => {
      set((state) => ({
        toasts: state.toasts.filter((t) => t.id !== id),
      }));
    },

    hydrateWorkspace: async () => {
      set({ isHydrating: true, dbStatus: 'initializing' });
      try {
        const { loadOrSeedIssues } = await import('../services/db');
        const issues = await loadOrSeedIssues((progress) => {
          set({
            hydrationProgress: progress,
            dbStatus: progress.phase === 'seeding' ? 'seeding' : 'initializing',
          });
        });

        const { byId, maxIssueNumber } = normalizeIssues(issues);
        const { filters, sort } = get();
        const queryResult = await workerClient.hydrate(issues, filters, sort);

        set({
          byId,
          totalIssueCount: issues.length,
          maxIssueNumber,
          filteredIdsByStatus: queryResult.filteredIdsByStatus,
          allFilteredIds: queryResult.allFilteredIds,
          totalMatches: queryResult.totalMatches,
          lastWorkerDurationMs: queryResult.durationMs,
          workspaceStats: queryResult.workspaceStats,
          isHydrating: false,
          dbStatus: 'ready',
          liveAnnouncement: `Loaded ${issues.length.toLocaleString()} workspace issues`,
        });
      } catch (err) {
        if (err instanceof StaleWorkerRequestError) return;
        set({ isHydrating: false, dbStatus: 'error' });
      }
    },

    resetDataset: async () => {
      set({
        isHydrating: true,
        selectedIssueId: null,
        filters: DEFAULT_FILTERS,
        sort: DEFAULT_SORT,
        dbStatus: 'seeding',
      });
      try {
        const { resetAndReseedDatabase } = await import('../services/db');
        const issues = await resetAndReseedDatabase((progress) => {
          set({ hydrationProgress: progress });
        });
        const { byId, maxIssueNumber } = normalizeIssues(issues);
        const queryResult = await workerClient.hydrate(
          issues,
          DEFAULT_FILTERS,
          DEFAULT_SORT,
        );
        set({
          byId,
          totalIssueCount: issues.length,
          maxIssueNumber,
          filteredIdsByStatus: queryResult.filteredIdsByStatus,
          allFilteredIds: queryResult.allFilteredIds,
          totalMatches: queryResult.totalMatches,
          lastWorkerDurationMs: queryResult.durationMs,
          workspaceStats: queryResult.workspaceStats,
          isHydrating: false,
          dbStatus: 'ready',
          liveAnnouncement: 'Reset workspace to 50,000 baseline issues',
        });
        tabSync.broadcastReset();
      } catch (err) {
        if (err instanceof StaleWorkerRequestError) return;
        set({ isHydrating: false, dbStatus: 'error' });
      }
    },

    enterWorkspace: (destination = 'workboard') => {
      try {
        window.sessionStorage.setItem(SESSION_ENTERED_KEY, 'true');
      } catch {
        // Ignore storage errors
      }
      set({
        hasEnteredWorkspace: true,
        activePage: destination,
        liveAnnouncement: `Entered Cadence workspace — ${PAGE_NAMES[destination]}`,
      });
    },

    openWelcomePortal: () => {
      try {
        window.sessionStorage.removeItem(SESSION_ENTERED_KEY);
      } catch {
        // Ignore storage errors
      }
      set({
        hasEnteredWorkspace: false,
        selectedIssueId: null,
        isCommandPaletteOpen: false,
        liveAnnouncement: 'Returned to Cadence welcome portal',
      });
    },

    setActivePage: (page) => {
      set({
        activePage: page,
        liveAnnouncement: `Navigated to ${PAGE_NAMES[page]}`,
      });
    },

    setCurrentUser: (userName) => {
      set({
        currentUser: userName,
        liveAnnouncement: `Viewing workspace as ${userName}`,
      });
      try {
        window.localStorage.setItem(CURRENT_USER_STORAGE_KEY, userName);
      } catch {
        // Ignore storage errors
      }
    },

    toggleSidebar: () => {
      set((s) => ({ isSidebarCollapsed: !s.isSidebarCollapsed }));
    },

    toggleSummaryStrip: () => {
      set((s) => ({ showSummaryStrip: !s.showSummaryStrip }));
    },

    setViewMode: (mode) => {
      set({
        activePage: 'workboard',
        viewMode: mode,
        liveAnnouncement: `Switched to ${mode === 'board' ? 'Board' : 'Table'} view`,
      });
    },

    selectIssue: (issueId) => {
      set({ selectedIssueId: issueId });
    },

    setCreateModalOpen: (open, defaults) => {
      set((s) => ({
        isCreateModalOpen: open,
        createModalDefaults: open
          ? {
              status: defaults?.status ?? 'backlog',
              assignee:
                defaults?.assignee ??
                (s.activePage === 'my_issues' ? s.currentUser : undefined),
              priority:
                defaults?.priority ?? (s.activePage === 'triage' ? 'P0' : undefined),
            }
          : { status: 'backlog' },
      }));
    },

    setCommandPaletteOpen: (open) => {
      set({ isCommandPaletteOpen: open });
    },

    setSearchQuery: async (query) => {
      const nextFilters: FilterState = { ...get().filters, query };
      set({ filters: nextFilters });
      await runWorkerQuery(nextFilters, get().sort);
    },

    navigateToFilteredWorkboard: async (partialFilters) => {
      const nextFilters: FilterState = {
        ...DEFAULT_FILTERS,
        ...partialFilters,
      };
      set({
        activePage: 'workboard',
        filters: nextFilters,
      });
      await runWorkerQuery(nextFilters, get().sort);
    },

    togglePriorityFilter: async (priority) => {
      const current = get().filters;
      const nextFilters: FilterState = {
        ...current,
        priorities: toggleArrayItem(current.priorities, priority),
      };
      set({ filters: nextFilters });
      await runWorkerQuery(nextFilters, get().sort);
    },

    toggleCategoryFilter: async (category) => {
      const current = get().filters;
      const nextFilters: FilterState = {
        ...current,
        categories: toggleArrayItem(current.categories, category),
      };
      set({ filters: nextFilters });
      await runWorkerQuery(nextFilters, get().sort);
    },

    toggleAssigneeFilter: async (assignee) => {
      const current = get().filters;
      const nextFilters: FilterState = {
        ...current,
        assignees: toggleArrayItem(current.assignees, assignee),
      };
      set({ filters: nextFilters });
      await runWorkerQuery(nextFilters, get().sort);
    },

    clearFilters: async () => {
      set({ filters: DEFAULT_FILTERS });
      await runWorkerQuery(DEFAULT_FILTERS, get().sort);
    },

    setSort: async (field) => {
      const currentSort = get().sort;
      const nextSort: SortState =
        currentSort.field === field
          ? {
              field,
              direction: currentSort.direction === 'asc' ? 'desc' : 'asc',
            }
          : {
              field,
              direction: field === 'updatedAt' ? 'desc' : 'asc',
            };
      set({ sort: nextSort });
      await runWorkerQuery(get().filters, nextSort);
    },

    setSimulateFailure: (enabled) => {
      set({
        simulateFailure: enabled,
        liveAnnouncement: enabled
          ? 'Simulated API failure mode enabled'
          : 'Simulated API failure mode disabled',
      });
    },

    updateIssueOptimistic: async (issueId, patch) => {
      const previousIssue = get().byId[issueId];
      if (!previousIssue) return false;

      const updatedIssue: Issue = {
        ...previousIssue,
        ...patch,
        updatedAt: Date.now(),
      };

      set((state) => {
        const nextById = { ...state.byId, [issueId]: updatedIssue };
        const nextByStatus = syncUpdateFilteredByStatus(
          state.filteredIdsByStatus,
          nextById,
          updatedIssue,
          previousIssue.status,
        );
        return {
          byId: nextById,
          filteredIdsByStatus: nextByStatus,
          pendingIssueIds: { ...state.pendingIssueIds, [issueId]: true },
          liveAnnouncement: `Updated ${updatedIssue.key} to ${STATUS_LABELS[updatedIssue.status]}`,
        };
      });

      void syncWorkerUpsert(
        updatedIssue,
        `Updated ${updatedIssue.key} to ${STATUS_LABELS[updatedIssue.status]}`,
      );

      try {
        const { simulateFailure, apiLatencyMs } = get();
        const confirmed = await mockCloudApi.updateIssue(updatedIssue, {
          shouldFail: simulateFailure,
          latencyMs: apiLatencyMs,
        });

        clearPendingFlag(issueId);

        const { persistIssue } = await import('../services/db');
        await persistIssue(confirmed);
        tabSync.broadcastUpsert(confirmed);
        return true;
      } catch {
        const rollbackTitle = buildRollbackMessage(previousIssue, updatedIssue);

        set((state) => {
          const revertedById = { ...state.byId, [issueId]: previousIssue };
          const revertedByStatus = syncUpdateFilteredByStatus(
            state.filteredIdsByStatus,
            revertedById,
            previousIssue,
            updatedIssue.status,
          );
          const nextPending = { ...state.pendingIssueIds };
          delete nextPending[issueId];

          return {
            byId: revertedById,
            filteredIdsByStatus: revertedByStatus,
            pendingIssueIds: nextPending,
            liveAnnouncement: rollbackTitle,
          };
        });

        await syncWorkerUpsert(previousIssue, rollbackTitle);

        get().pushToast({
          variant: 'error',
          title: rollbackTitle,
          description: 'The cloud mutation failed. Local state was restored atomically.',
          retryLabel: 'Retry',
          onRetry: () => {
            void get().updateIssueOptimistic(issueId, patch);
          },
        });

        return false;
      }
    },

    moveIssueOptimistic: async (issueId, targetStatus, prevIssueId, nextIssueId) => {
      const state = get();
      const activeIssue = state.byId[issueId];
      if (!activeIssue) return false;

      const prevRank = prevIssueId ? state.byId[prevIssueId]?.rank : undefined;
      let nextRank = nextIssueId ? state.byId[nextIssueId]?.rank : undefined;

      if (prevRank !== undefined && nextRank !== undefined && prevRank >= nextRank) {
        nextRank = undefined;
      }

      if (prevRank === undefined && nextRank === undefined) {
        nextRank = findFirstRankInStatus(state.byId, targetStatus);
      }

      if (
        activeIssue.status === targetStatus &&
        (prevRank === undefined || compareRanks(prevRank, activeIssue.rank) < 0) &&
        (nextRank === undefined || compareRanks(activeIssue.rank, nextRank) < 0) &&
        (prevIssueId !== undefined || nextIssueId !== undefined)
      ) {
        return true;
      }

      const nextRankString = generateRankBetween(prevRank, nextRank);

      return state.updateIssueOptimistic(issueId, {
        status: targetStatus,
        rank: nextRankString,
      });
    },

    createIssueOptimistic: async (input) => {
      const state = get();
      const nextNumber = state.maxIssueNumber + 1;
      const key = `CAD-${nextNumber}`;
      const firstRank = findFirstRankInStatus(state.byId, input.status);
      const rank = generateRankBetween(undefined, firstRank);
      const now = Date.now();

      const newIssue: Issue = {
        id: key,
        key,
        number: nextNumber,
        title: input.title.trim(),
        description: input.description.trim(),
        status: input.status,
        priority: input.priority,
        category: input.category,
        assignee: input.assignee,
        rank,
        createdAt: now,
        updatedAt: now,
      };

      set((prev) => {
        const nextById = { ...prev.byId, [newIssue.id]: newIssue };
        const nextByStatus = syncUpdateFilteredByStatus(
          prev.filteredIdsByStatus,
          nextById,
          newIssue,
        );
        return {
          byId: nextById,
          totalIssueCount: prev.totalIssueCount + 1,
          maxIssueNumber: nextNumber,
          filteredIdsByStatus: nextByStatus,
          allFilteredIds: [newIssue.id, ...prev.allFilteredIds],
          totalMatches: prev.totalMatches + 1,
          pendingIssueIds: { ...prev.pendingIssueIds, [newIssue.id]: true },
          liveAnnouncement: `Created ${newIssue.key} in ${STATUS_LABELS[newIssue.status]}`,
        };
      });

      void syncWorkerUpsert(
        newIssue,
        `Created ${newIssue.key} in ${STATUS_LABELS[newIssue.status]}`,
      );

      try {
        const { simulateFailure, apiLatencyMs } = get();
        const confirmed = await mockCloudApi.createIssue(newIssue, {
          shouldFail: simulateFailure,
          latencyMs: apiLatencyMs,
        });

        clearPendingFlag(newIssue.id);

        const { persistIssue } = await import('../services/db');
        await persistIssue(confirmed);
        tabSync.broadcastUpsert(confirmed);
        return confirmed;
      } catch {
        const rollbackTitle = `Sync failed — rolled back creation of ${newIssue.key}`;

        set((prev) => {
          const revertedById = { ...prev.byId };
          delete revertedById[newIssue.id];

          const nextPending = { ...prev.pendingIssueIds };
          delete nextPending[newIssue.id];

          return {
            byId: revertedById,
            totalIssueCount: Math.max(0, prev.totalIssueCount - 1),
            filteredIdsByStatus: {
              backlog: prev.filteredIdsByStatus.backlog.filter((id) => id !== newIssue.id),
              in_progress: prev.filteredIdsByStatus.in_progress.filter(
                (id) => id !== newIssue.id,
              ),
              in_review: prev.filteredIdsByStatus.in_review.filter(
                (id) => id !== newIssue.id,
              ),
              done: prev.filteredIdsByStatus.done.filter((id) => id !== newIssue.id),
            },
            allFilteredIds: prev.allFilteredIds.filter((id) => id !== newIssue.id),
            totalMatches: Math.max(0, prev.totalMatches - 1),
            selectedIssueId:
              prev.selectedIssueId === newIssue.id ? null : prev.selectedIssueId,
            pendingIssueIds: nextPending,
            liveAnnouncement: rollbackTitle,
          };
        });

        await syncWorkerDelete(newIssue.id, rollbackTitle);

        get().pushToast({
          variant: 'error',
          title: rollbackTitle,
          description: 'Cloud API rejected issue creation. Local state was reverted.',
          retryLabel: 'Retry',
          onRetry: () => {
            void get().createIssueOptimistic(input);
          },
        });

        return null;
      }
    },

    deleteIssueOptimistic: async (issueId) => {
      const snapshot = get().byId[issueId];
      if (!snapshot) return false;

      set((prev) => {
        const nextById = { ...prev.byId };
        delete nextById[issueId];

        const nextPending = { ...prev.pendingIssueIds };
        delete nextPending[issueId];

        const wasInFiltered = prev.allFilteredIds.includes(issueId);

        return {
          byId: nextById,
          totalIssueCount: Math.max(0, prev.totalIssueCount - 1),
          filteredIdsByStatus: {
            backlog: prev.filteredIdsByStatus.backlog.filter((id) => id !== issueId),
            in_progress: prev.filteredIdsByStatus.in_progress.filter(
              (id) => id !== issueId,
            ),
            in_review: prev.filteredIdsByStatus.in_review.filter((id) => id !== issueId),
            done: prev.filteredIdsByStatus.done.filter((id) => id !== issueId),
          },
          allFilteredIds: prev.allFilteredIds.filter((id) => id !== issueId),
          totalMatches: wasInFiltered
            ? Math.max(0, prev.totalMatches - 1)
            : prev.totalMatches,
          selectedIssueId: prev.selectedIssueId === issueId ? null : prev.selectedIssueId,
          pendingIssueIds: nextPending,
          liveAnnouncement: `Deleted ${snapshot.key}`,
        };
      });

      void syncWorkerDelete(issueId, `Deleted ${snapshot.key}`);

      try {
        const { simulateFailure, apiLatencyMs } = get();
        await mockCloudApi.deleteIssue(snapshot.key, {
          shouldFail: simulateFailure,
          latencyMs: apiLatencyMs,
        });

        const { removePersistedIssue } = await import('../services/db');
        await removePersistedIssue(issueId);
        tabSync.broadcastDelete(issueId);

        get().pushToast({
          variant: 'info',
          title: `Deleted ${snapshot.key}`,
          description: 'Removed from workspace and local IndexedDB cache.',
        });
        return true;
      } catch {
        const rollbackTitle = `Sync failed — restored ${snapshot.key} to ${STATUS_LABELS[snapshot.status]}`;

        set((prev) => {
          const restoredById = { ...prev.byId, [snapshot.id]: snapshot };
          const restoredByStatus = syncUpdateFilteredByStatus(
            prev.filteredIdsByStatus,
            restoredById,
            snapshot,
          );
          return {
            byId: restoredById,
            totalIssueCount: prev.totalIssueCount + 1,
            filteredIdsByStatus: restoredByStatus,
            liveAnnouncement: rollbackTitle,
          };
        });

        await syncWorkerUpsert(snapshot, rollbackTitle);

        get().pushToast({
          variant: 'error',
          title: rollbackTitle,
          description: 'Cloud deletion failed. The issue was restored atomically.',
          retryLabel: 'Retry',
          onRetry: () => {
            void get().deleteIssueOptimistic(issueId);
          },
        });

        return false;
      }
    },

    applyExternalTabMessage: async (message) => {
      if (message.type === 'ISSUE_UPSERTED') {
        const incoming = message.issue;
        set((state) => {
          const existed = Boolean(state.byId[incoming.id]);
          return {
            byId: { ...state.byId, [incoming.id]: incoming },
            totalIssueCount: existed ? state.totalIssueCount : state.totalIssueCount + 1,
            maxIssueNumber: Math.max(state.maxIssueNumber, incoming.number),
          };
        });
        await syncWorkerUpsert(
          incoming,
          `Synced ${incoming.key} update from another open tab`,
        );
      } else if (message.type === 'ISSUE_DELETED') {
        set((state) => {
          if (!state.byId[message.issueId]) return state;
          const nextById = { ...state.byId };
          delete nextById[message.issueId];
          return {
            byId: nextById,
            totalIssueCount: Math.max(0, state.totalIssueCount - 1),
            selectedIssueId:
              state.selectedIssueId === message.issueId ? null : state.selectedIssueId,
          };
        });
        await syncWorkerDelete(message.issueId);
      } else if (message.type === 'DATASET_RESET') {
        await get().hydrateWorkspace();
      }
    },
  };
});
