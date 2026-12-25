import { generateInitialRanks } from './fractionalIndex';
import { ASSIGNEES, CATEGORIES } from './types';
import type { Category, Issue, Priority, Status } from './types';

export const TOTAL_SEED_ISSUES = 50_000;
export const STARTING_ISSUE_NUMBER = 1001;

/**
 * Mulberry32 deterministic PRNG — fast, reproducible 32-bit generator
 * ensuring identical 50,000-issue datasets across runs and tests.
 */
function createPrng(seed: number): () => number {
  let state = seed >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const VERBS_BY_CATEGORY: Record<Category, readonly string[]> = {
  Frontend: [
    'Fix memory leak in',
    'Eliminate layout shift on',
    'Optimize virtualized scroll throughput for',
    'Add WCAG 2.1 AA keyboard navigation to',
    'Refactor state selector memoization in',
    'Debounce high-frequency pointer events on',
    'Streamline optimistic rollback state for',
    'Resolve stale closure race condition in',
  ],
  Infra: [
    'Configure zero-downtime rolling deploy for',
    'Reduce cold-start container latency on',
    'Tune Kubernetes HPA autoscaling thresholds for',
    'Add Prometheus p99 latency histograms to',
    'Migrate regional failover DNS routing for',
    'Harden Terraform remote state locking on',
    'Optimize multi-stage Docker build cache for',
    'Partition high-cardinality telemetry stream in',
  ],
  API: [
    'Add exponential retry backoff to',
    'Enforce idempotency key validation on',
    'Optimize cursor-based pagination query for',
    'Eliminate N+1 relational join bottleneck in',
    'Add schema version negotiation header to',
    'Implement token-bucket rate limiting on',
    'Streamline bulk mutation transaction lock in',
    'Add dead-letter queue replay handler for',
  ],
  Design: [
    'Standardize hairline border contrast tokens across',
    'Refine tabular monospace alignment inside',
    'Audit dark-mode surface elevation hierarchy on',
    'Unify focus-visible ring geometry across',
    'Tighten compact density spacing tokens for',
    'Replace legacy saturated status pills in',
    'Calibrate micro-interaction timing curve on',
    'Document responsive breakpoint collapse rules for',
  ],
  Security: [
    'Migrate auth token refresh to HttpOnly cookie flow in',
    'Enforce strict CSP nonce validation across',
    'Rotate envelope encryption KMS master keys for',
    'Audit RBAC tenant isolation boundary on',
    'Add SSRF allowlist egress verification to',
    'Harden OAuth PKCE state verification in',
    'Sanitize untrusted webhook payload headers on',
    'Enforce mTLS certificate pinning between',
  ],
};

const TARGETS_BY_CATEGORY: Record<Category, readonly string[]> = {
  Frontend: [
    'virtualized grid scroll handler',
    'board column drag overlay portal',
    'command palette search input',
    'slide-over issue detail drawer',
    'Web Worker filter synchronization bridge',
    'multi-tab BroadcastChannel listener',
    'inline title editor component',
    'bulk status transition toolbar',
    'telemetry popover metrics view',
    'sticky table sort header',
  ],
  Infra: [
    'edge ingestion gateway cluster',
    'regional PostgreSQL read-replica pool',
    'distributed Redis session cache',
    'artifact build runner fleet',
    'CloudFront static asset pipeline',
    'Kafka audit event consumer group',
    'ClickHouse analytics rollup cluster',
    'canary release traffic splitter',
    'gRPC internal service mesh',
    'automated backup snapshot worker',
  ],
  API: [
    'webhook ingestion worker',
    'batch issue rank update endpoint',
    'GraphQL workspace federation gateway',
    'JQL search indexing pipeline',
    'project permissions resolver',
    'audit log streaming endpoint',
    'attachment presigned URL service',
    'organization billing usage aggregator',
    'SSO SAML assertion callback',
    'notification digest dispatcher',
  ],
  Design: [
    'enterprise workboard card anatomy',
    'dense table row typography scale',
    'modal and drawer header chrome',
    'monochrome avatar initials badge',
    'segmented view switcher control',
    'keyboard shortcut hint kbd primitives',
    'toast rollback notification banner',
    'inline select dropdown menu',
    'empty state filter summary view',
    'priority signal icon set',
  ],
  Security: [
    'enterprise SSO session service',
    'cross-tenant attachment proxy',
    'organization API token issuer',
    'webhook signature verification middleware',
    'admin audit export endpoint',
    'service-to-service auth interceptor',
    'browser IndexedDB offline cache',
    'SCIM directory provisioning sync',
    'rate-limited login challenge flow',
    'automated secret scanning pipeline',
  ],
};

const CONTEXT_QUALIFIERS = [
  'under 50k workspace concurrency',
  'for enterprise SSO workspaces',
  'during offline reconnect replay',
  'on Safari and Chromium high-DPI displays',
  'when rapid filter queries overlap',
  'without blocking main-thread frame budget',
  'across multi-region active-active clusters',
  'for strict zero-downtime SLA compliance',
  'during peak Monday sprint planning load',
  'with deterministic rollback telemetry',
] as const;

const DESCRIPTION_TEMPLATES = [
  'Observed p99 latency spikes during enterprise scale load testing. Profiling indicates redundant work along the hot path that can be eliminated with bounded batching and stricter invariants.',
  'Customer engineering teams reported intermittent friction in large monorepo workspaces (>40,000 issues). Ensure zero main-thread stalls, deterministic ordering, and full rollback safety on transient network failures.',
  'Part of the Q4 Enterprise Reliability & Quiet Luxury Polish initiative. Changes must maintain strict WCAG 2.1 AA keyboard operability, zero layout shift, and full unit/E2E coverage.',
  'Follow-up from Staff Architecture review: decouple state mutation from network confirmation, preserve O(1) rank updates, and emit clean telemetry markers for regression monitoring.',
] as const;

function pickStatus(r: number): Status {
  // Realistic engineering distribution across 50,000 issues:
  // ~34% Backlog, ~18% In Progress, ~14% In Review, ~34% Done
  if (r < 0.34) return 'backlog';
  if (r < 0.52) return 'in_progress';
  if (r < 0.66) return 'in_review';
  return 'done';
}

function pickPriority(r: number): Priority {
  // Realistic enterprise distribution: 7% P0, 23% P1, 46% P2, 24% P3
  if (r < 0.07) return 'P0';
  if (r < 0.3) return 'P1';
  if (r < 0.76) return 'P2';
  return 'P3';
}

/**
 * Deterministically generates `count` realistic engineering issues (default 50,000:
 * CAD-1001 through CAD-51000) with clean O(1)-compatible fractional rank ordering.
 */
export function generateSeedIssues(
  count: number = TOTAL_SEED_ISSUES,
  seed: number = 20261019,
): Issue[] {
  const rand = createPrng(seed);
  const ranks = generateInitialRanks(count);
  const issues = new Array<Issue>(count);

  // Fixed anchor timestamp so deterministic builds & tests stay reproducible
  const anchorTimestamp = 1_761_000_000_000;
  const ninetyDaysMs = 90 * 24 * 60 * 60 * 1000;

  for (let i = 0; i < count; i++) {
    const number = STARTING_ISSUE_NUMBER + i;
    const key = `CAD-${number}`;
    const category = CATEGORIES[Math.floor(rand() * CATEGORIES.length)]!;
    const status = pickStatus(rand());
    const priority = pickPriority(rand());
    const assignee = ASSIGNEES[Math.floor(rand() * ASSIGNEES.length)]!;

    const verbs = VERBS_BY_CATEGORY[category];
    const targets = TARGETS_BY_CATEGORY[category];
    const verb = verbs[Math.floor(rand() * verbs.length)]!;
    const target = targets[Math.floor(rand() * targets.length)]!;
    const qualifier = CONTEXT_QUALIFIERS[Math.floor(rand() * CONTEXT_QUALIFIERS.length)]!;
    const descTemplate =
      DESCRIPTION_TEMPLATES[Math.floor(rand() * DESCRIPTION_TEMPLATES.length)]!;

    const useQualifier = rand() > 0.35;
    const title = useQualifier ? `${verb} ${target} ${qualifier}` : `${verb} ${target}`;
    const description = `${descTemplate}\n\nComponent: ${category} · Target: ${target}\nAcceptance Criteria:\n- Maintain <50ms INP and zero main-thread blocking at 50k issue scale\n- Preserve deterministic state rollback on transient API failure`;

    const createdOffset = Math.floor(rand() * ninetyDaysMs);
    const createdAt = anchorTimestamp - createdOffset;
    const updatedAt =
      createdAt + Math.floor(rand() * Math.min(createdOffset, 14 * 86_400_000));

    issues[i] = {
      id: key,
      key,
      number,
      title,
      description,
      status,
      priority,
      category,
      assignee,
      rank: ranks[i]!,
      createdAt,
      updatedAt,
    };
  }

  return issues;
}
