import type {
  FilterQueryResult,
  FilterState,
  Issue,
  SortState,
  WorkerRequest,
  WorkerResponse,
} from '../domain/types';
import IssueFilterWorker from './issueFilter.worker?worker';
import { IssueSearchIndex, runFilterAndSort } from './issueFilterLogic';

export class StaleWorkerRequestError extends Error {
  public constructor(requestId: number) {
    super(`Discarded stale worker response for request #${requestId}`);
    this.name = 'StaleWorkerRequestError';
  }
}

interface PendingResolver {
  resolve: (result: FilterQueryResult) => void;
  reject: (err: Error) => void;
}

/**
 * Typed Promise client around `issueFilter.worker.ts` with incremental `requestId`
 * stale-response cancellation: whenever a newer query is dispatched, any older
 * in-flight query is superseded and never overwrites fresher UI state.
 */
export class IssueFilterWorkerClient {
  private worker: Worker | null = null;
  private fallbackIndex: IssueSearchIndex | null = null;
  private latestRequestId = 0;
  private pending = new Map<number, PendingResolver>();

  public constructor() {
    if (typeof Worker !== 'undefined') {
      this.worker = new IssueFilterWorker();
      this.worker.onmessage = (event: MessageEvent<WorkerResponse>) => {
        this.handleMessage(event.data);
      };
    } else {
      // Pure non-browser fallback for jsdom unit tests
      this.fallbackIndex = new IssueSearchIndex();
    }
  }

  public hydrate(
    issues: Issue[],
    filters: FilterState,
    sort: SortState,
  ): Promise<FilterQueryResult> {
    const requestId = this.nextRequestId();
    if (this.fallbackIndex) {
      this.fallbackIndex.hydrate(issues);
      return Promise.resolve(runFilterAndSort(this.fallbackIndex, filters, sort));
    }
    return this.dispatch({
      type: 'HYDRATE',
      requestId,
      issues,
      filters,
      sort,
    });
  }

  public upsertIssue(
    issue: Issue,
    filters: FilterState,
    sort: SortState,
  ): Promise<FilterQueryResult> {
    const requestId = this.nextRequestId();
    if (this.fallbackIndex) {
      this.fallbackIndex.upsert(issue);
      return Promise.resolve(runFilterAndSort(this.fallbackIndex, filters, sort));
    }
    return this.dispatch({
      type: 'UPSERT_ISSUE',
      requestId,
      issue,
      filters,
      sort,
    });
  }

  public deleteIssue(
    issueId: string,
    filters: FilterState,
    sort: SortState,
  ): Promise<FilterQueryResult> {
    const requestId = this.nextRequestId();
    if (this.fallbackIndex) {
      this.fallbackIndex.remove(issueId);
      return Promise.resolve(runFilterAndSort(this.fallbackIndex, filters, sort));
    }
    return this.dispatch({
      type: 'DELETE_ISSUE',
      requestId,
      issueId,
      filters,
      sort,
    });
  }

  public query(filters: FilterState, sort: SortState): Promise<FilterQueryResult> {
    const requestId = this.nextRequestId();
    if (this.fallbackIndex) {
      return Promise.resolve(runFilterAndSort(this.fallbackIndex, filters, sort));
    }
    return this.dispatch({
      type: 'QUERY',
      requestId,
      filters,
      sort,
    });
  }

  public terminate(): void {
    if (this.worker) {
      this.worker.terminate();
      this.worker = null;
    }
    this.pending.clear();
  }

  private nextRequestId(): number {
    this.latestRequestId += 1;
    // Immediately reject any superseded in-flight resolvers so callers never apply stale data
    for (const [id, handlers] of this.pending.entries()) {
      if (id < this.latestRequestId) {
        this.pending.delete(id);
        handlers.reject(new StaleWorkerRequestError(id));
      }
    }
    return this.latestRequestId;
  }

  private dispatch(request: WorkerRequest): Promise<FilterQueryResult> {
    return new Promise<FilterQueryResult>((resolve, reject) => {
      if (!this.worker) {
        reject(new Error('IssueFilterWorker is not initialized'));
        return;
      }
      this.pending.set(request.requestId, { resolve, reject });
      this.worker.postMessage(request);
    });
  }

  private handleMessage(response: WorkerResponse): void {
    const handlers = this.pending.get(response.requestId);
    if (!handlers) {
      return;
    }
    this.pending.delete(response.requestId);

    if (response.requestId !== this.latestRequestId) {
      handlers.reject(new StaleWorkerRequestError(response.requestId));
      return;
    }

    if (response.type === 'ERROR') {
      handlers.reject(new Error(response.message));
      return;
    }

    handlers.resolve({
      filteredIdsByStatus: response.filteredIdsByStatus,
      allFilteredIds: response.allFilteredIds,
      totalMatches: response.totalMatches,
      durationMs: response.durationMs,
      workspaceStats: response.workspaceStats,
    });
  }
}

export const workerClient = new IssueFilterWorkerClient();
