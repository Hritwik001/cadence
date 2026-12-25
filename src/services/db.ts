import Dexie from 'dexie';
import type { Table } from 'dexie';
import type { Issue } from '../domain/types';

const TOTAL_SEED_ISSUES = 50_000;
const SEED_BATCH_SIZE = 10_000;

export class CadenceDatabase extends Dexie {
  public issues!: Table<Issue, string>;

  public constructor() {
    super('CadenceEnterpriseWorkboardDB_v2');
    // Primary-key index only: all multi-facet search/filter/sort executes in the
    // dedicated Web Worker index, avoiding 7x redundant IndexedDB B-Tree write amplification.
    this.version(1).stores({
      issues: 'id',
    });
  }
}

export const db = new CadenceDatabase();

function yieldToNextFrame(): Promise<void> {
  if (typeof window !== 'undefined' && typeof window.requestAnimationFrame === 'function') {
    return new Promise((resolve) => {
      window.requestAnimationFrame(() => resolve());
    });
  }
  return Promise.resolve();
}

export interface HydrationProgress {
  phase: 'checking' | 'seeding' | 'loading' | 'ready';
  loaded: number;
  total: number;
}

/**
 * Loads existing issues from IndexedDB, or deterministically generates and
 * persists 50,000 realistic issues in non-blocking 5,000-row batches.
 */
export async function loadOrSeedIssues(
  onProgress?: (progress: HydrationProgress) => void,
): Promise<Issue[]> {
  onProgress?.({ phase: 'checking', loaded: 0, total: TOTAL_SEED_ISSUES });

  const existingCount = await db.issues.count();
  if (existingCount > 0) {
    onProgress?.({ phase: 'loading', loaded: existingCount, total: existingCount });
    const storedIssues = await db.issues.toArray();
    onProgress?.({
      phase: 'ready',
      loaded: storedIssues.length,
      total: storedIssues.length,
    });
    return storedIssues;
  }

  const { generateSeedIssues } = await import('../domain/seedGenerator');
  const generated = generateSeedIssues(TOTAL_SEED_ISSUES);

  for (let offset = 0; offset < generated.length; offset += SEED_BATCH_SIZE) {
    const chunk = generated.slice(offset, offset + SEED_BATCH_SIZE);
    await db.issues.bulkPut(chunk);
    const completed = Math.min(offset + SEED_BATCH_SIZE, generated.length);
    onProgress?.({
      phase: 'seeding',
      loaded: completed,
      total: generated.length,
    });
    await yieldToNextFrame();
  }

  onProgress?.({ phase: 'ready', loaded: generated.length, total: generated.length });
  return generated;
}

export async function resetAndReseedDatabase(
  onProgress?: (progress: HydrationProgress) => void,
): Promise<Issue[]> {
  await db.issues.clear();
  return loadOrSeedIssues(onProgress);
}

export async function persistIssue(issue: Issue): Promise<void> {
  await db.issues.put(issue);
}

export async function removePersistedIssue(issueId: string): Promise<void> {
  await db.issues.delete(issueId);
}
