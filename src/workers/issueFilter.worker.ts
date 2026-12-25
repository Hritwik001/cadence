/// <reference lib="webworker" />
import type { WorkerRequest, WorkerResponse } from '../domain/types';
import { IssueSearchIndex, runFilterAndSort } from './issueFilterLogic';

const searchIndex = new IssueSearchIndex();
const workerScope = self as unknown as DedicatedWorkerGlobalScope;

workerScope.onmessage = (event: MessageEvent<WorkerRequest>) => {
  const msg = event.data;

  try {
    switch (msg.type) {
      case 'HYDRATE': {
        searchIndex.hydrate(msg.issues);
        const result = runFilterAndSort(searchIndex, msg.filters, msg.sort);
        const response: WorkerResponse = {
          type: 'QUERY_RESULT',
          requestId: msg.requestId,
          ...result,
        };
        workerScope.postMessage(response);
        break;
      }

      case 'UPSERT_ISSUE': {
        searchIndex.upsert(msg.issue);
        const result = runFilterAndSort(searchIndex, msg.filters, msg.sort);
        const response: WorkerResponse = {
          type: 'QUERY_RESULT',
          requestId: msg.requestId,
          ...result,
        };
        workerScope.postMessage(response);
        break;
      }

      case 'DELETE_ISSUE': {
        searchIndex.remove(msg.issueId);
        const result = runFilterAndSort(searchIndex, msg.filters, msg.sort);
        const response: WorkerResponse = {
          type: 'QUERY_RESULT',
          requestId: msg.requestId,
          ...result,
        };
        workerScope.postMessage(response);
        break;
      }

      case 'QUERY': {
        const result = runFilterAndSort(searchIndex, msg.filters, msg.sort);
        const response: WorkerResponse = {
          type: 'QUERY_RESULT',
          requestId: msg.requestId,
          ...result,
        };
        workerScope.postMessage(response);
        break;
      }
    }
  } catch (err) {
    const response: WorkerResponse = {
      type: 'ERROR',
      requestId: msg.requestId,
      message: err instanceof Error ? err.message : 'Unknown worker error',
    };
    workerScope.postMessage(response);
  }
};
