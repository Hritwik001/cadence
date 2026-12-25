import type { Issue } from '../domain/types';

export class SimulatedApiError extends Error {
  public readonly statusCode: number;

  public constructor(message: string, statusCode: number = 503) {
    super(message);
    this.name = 'SimulatedApiError';
    this.statusCode = statusCode;
  }
}

export interface CloudRequestOptions {
  shouldFail: boolean;
  latencyMs?: number;
}

function computeRealisticLatency(overrideMs?: number): number {
  if (typeof overrideMs === 'number') {
    return overrideMs;
  }
  // Deterministic-feeling cloud round-trip window: 280ms – 360ms
  return 280 + Math.floor(Math.random() * 81);
}

function delay(ms: number): Promise<void> {
  return new Promise((resolve) => {
    globalThis.setTimeout(resolve, ms);
  });
}

export const mockCloudApi = {
  async updateIssue(issue: Issue, options: CloudRequestOptions): Promise<Issue> {
    const waitMs = computeRealisticLatency(options.latencyMs);
    await delay(waitMs);

    if (options.shouldFail) {
      throw new SimulatedApiError(
        `Cloud mutation rejected for ${issue.key} (503 Service Unavailable)`,
        503,
      );
    }

    return issue;
  },

  async createIssue(issue: Issue, options: CloudRequestOptions): Promise<Issue> {
    const waitMs = computeRealisticLatency(options.latencyMs);
    await delay(waitMs);

    if (options.shouldFail) {
      throw new SimulatedApiError(
        `Cloud creation rejected for ${issue.key} (503 Service Unavailable)`,
        503,
      );
    }

    return issue;
  },

  async deleteIssue(issueKey: string, options: CloudRequestOptions): Promise<void> {
    const waitMs = computeRealisticLatency(options.latencyMs);
    await delay(waitMs);

    if (options.shouldFail) {
      throw new SimulatedApiError(
        `Cloud deletion rejected for ${issueKey} (503 Service Unavailable)`,
        503,
      );
    }
  },
};
