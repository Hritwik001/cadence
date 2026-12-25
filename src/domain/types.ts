export const STATUSES = ['backlog', 'in_progress', 'in_review', 'done'] as const;
export type Status = (typeof STATUSES)[number];

export const PRIORITIES = ['P0', 'P1', 'P2', 'P3'] as const;
export type Priority = (typeof PRIORITIES)[number];

export const CATEGORIES = ['Frontend', 'Infra', 'API', 'Design', 'Security'] as const;
export type Category = (typeof CATEGORIES)[number];

export type ViewMode = 'board' | 'table';

export type WorkspacePage = 'workboard' | 'my_issues' | 'triage' | 'insights';

export type SortField = 'rank' | 'priority' | 'updatedAt' | 'key';
export type SortDirection = 'asc' | 'desc';

export interface Issue {
  id: string;
  key: string;
  number: number;
  title: string;
  description: string;
  status: Status;
  priority: Priority;
  category: Category;
  assignee: string;
  rank: string;
  createdAt: number;
  updatedAt: number;
}

export interface FilterState {
  query: string;
  priorities: Priority[];
  categories: Category[];
  assignees: string[];
}

export interface SortState {
  field: SortField;
  direction: SortDirection;
}

export interface ParsedJqlQuery {
  freeTextTerms: string[];
  priorities: Priority[];
  statuses: Status[];
  categories: Category[];
  assigneeTerms: string[];
}

export const STATUS_LABELS: Record<Status, string> = {
  backlog: 'Backlog',
  in_progress: 'In Progress',
  in_review: 'In Review',
  done: 'Done',
};

export const PRIORITY_LABELS: Record<Priority, string> = {
  P0: 'P0 · Urgent',
  P1: 'P1 · High',
  P2: 'P2 · Medium',
  P3: 'P3 · Low',
};

export const PRIORITY_WEIGHT: Record<Priority, number> = {
  P0: 0,
  P1: 1,
  P2: 2,
  P3: 3,
};

export const ASSIGNEES = [
  'Ananya Rao',
  'Marcus Vance',
  'Elena Rostova',
  'Devon Brooks',
  'Kenji Takahashi',
  'Sarah Jenkins',
  'Liam O’Connor',
  'Priya Nair',
  'Tomasz Kowalski',
  'Maya Lin',
] as const;

export type AssigneeName = (typeof ASSIGNEES)[number];

export const ASSIGNEE_ROLES: Record<string, string> = {
  'Ananya Rao': 'Staff Frontend Architect',
  'Marcus Vance': 'Principal Distributed Systems',
  'Elena Rostova': 'Staff Security Engineer',
  'Devon Brooks': 'Senior Cloud Infrastructure',
  'Kenji Takahashi': 'Staff Design Systems',
  'Sarah Jenkins': 'Senior Platform API Engineer',
  'Liam O’Connor': 'Staff Reliability Engineer',
  'Priya Nair': 'Senior Product Frontend',
  'Tomasz Kowalski': 'Core Database Architect',
  'Maya Lin': 'Senior Edge & Identity Engineer',
};

export type FilteredIdsByStatus = Record<Status, string[]>;

export interface AssigneeWorkloadStats {
  assignee: string;
  total: number;
  backlog: number;
  inProgress: number;
  inReview: number;
  done: number;
  p0Count: number;
  p1Count: number;
}

export interface WorkspaceStats {
  totalIssues: number;
  byStatus: Record<Status, number>;
  byPriority: Record<Priority, number>;
  byCategory: Record<Category, number>;
  byAssignee: Record<string, AssigneeWorkloadStats>;
  openP0Ids: string[];
  openP0Count: number;
}

export interface FilterQueryResult {
  filteredIdsByStatus: FilteredIdsByStatus;
  allFilteredIds: string[];
  totalMatches: number;
  durationMs: number;
  workspaceStats: WorkspaceStats;
}

export type WorkerRequest =
  | {
      type: 'HYDRATE';
      requestId: number;
      issues: Issue[];
      filters: FilterState;
      sort: SortState;
    }
  | {
      type: 'UPSERT_ISSUE';
      requestId: number;
      issue: Issue;
      filters: FilterState;
      sort: SortState;
    }
  | {
      type: 'DELETE_ISSUE';
      requestId: number;
      issueId: string;
      filters: FilterState;
      sort: SortState;
    }
  | {
      type: 'QUERY';
      requestId: number;
      filters: FilterState;
      sort: SortState;
    };

export type WorkerResponse =
  | ({
      type: 'QUERY_RESULT';
      requestId: number;
    } & FilterQueryResult)
  | {
      type: 'ERROR';
      requestId: number;
      message: string;
    };
