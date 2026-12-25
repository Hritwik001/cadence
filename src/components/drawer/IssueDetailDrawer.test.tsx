import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { Issue } from '../../domain/types';

vi.mock('../../services/db', () => ({
  persistIssue: vi.fn(async () => {}),
  loadOrSeedIssues: vi.fn(async () => []),
  resetAndReseedDatabase: vi.fn(async () => []),
  removePersistedIssue: vi.fn(async () => {}),
}));

import { DEFAULT_FILTERS, DEFAULT_SORT, useIssueStore } from '../../store/useIssueStore';
import { IssueDetailDrawer } from './IssueDetailDrawer';

const TEST_ISSUE: Issue = {
  id: 'CAD-2048',
  key: 'CAD-2048',
  number: 2048,
  title: 'Migrate auth token refresh to HttpOnly cookie flow',
  description: 'Enforce strict token rotation across enterprise SSO sessions.',
  status: 'backlog',
  priority: 'P1',
  category: 'Security',
  assignee: 'Elena Rostova',
  rank: 'M010V',
  createdAt: 1_760_500_000_000,
  updatedAt: 1_761_000_000_000,
};

describe('IssueDetailDrawer — accessible slide-over editing & optimistic updates', () => {
  beforeEach(() => {
    useIssueStore.setState({
      byId: { [TEST_ISSUE.id]: TEST_ISSUE },
      totalIssueCount: 1,
      maxIssueNumber: 2048,
      filteredIdsByStatus: {
        backlog: [TEST_ISSUE.id],
        in_progress: [],
        in_review: [],
        done: [],
      },
      allFilteredIds: [TEST_ISSUE.id],
      totalMatches: 1,
      selectedIssueId: TEST_ISSUE.id,
      filters: DEFAULT_FILTERS,
      sort: DEFAULT_SORT,
      simulateFailure: false,
      pendingIssueIds: {},
      toasts: [],
      isHydrating: false,
      apiLatencyMs: 5,
    });
  });

  it('renders selected issue metadata, inline editable title, and description', () => {
    render(<IssueDetailDrawer />);

    expect(screen.getByTestId('issue-detail-drawer')).toBeInTheDocument();
    expect(screen.getByText('CAD-2048')).toBeInTheDocument();

    const titleInput = screen.getByTestId('drawer-title-input') as HTMLInputElement;
    expect(titleInput.value).toBe('Migrate auth token refresh to HttpOnly cookie flow');

    const descInput = screen.getByTestId('drawer-description-input') as HTMLTextAreaElement;
    expect(descInput.value).toContain('Enforce strict token rotation');
  });

  it('commits inline title edits optimistically on Enter/blur and closes cleanly', async () => {
    const user = userEvent.setup();
    render(<IssueDetailDrawer />);

    const titleInput = screen.getByTestId('drawer-title-input');
    await user.clear(titleInput);
    await user.type(titleInput, 'Harden OAuth PKCE refresh cookie rotation{Enter}');

    await waitFor(() => {
      expect(useIssueStore.getState().byId['CAD-2048']?.title).toBe(
        'Harden OAuth PKCE refresh cookie rotation',
      );
    });

    const closeBtn = screen.getByTestId('close-drawer-button');
    await user.click(closeBtn);
    expect(useIssueStore.getState().selectedIssueId).toBeNull();
  });

  it('updates issue status via Radix Select and reverts cleanly when Simulate API Failure is enabled', async () => {
    const user = userEvent.setup();
    useIssueStore.getState().setSimulateFailure(true);

    render(<IssueDetailDrawer />);

    const statusTrigger = screen.getByTestId('drawer-status-select');
    expect(statusTrigger).toHaveTextContent('Backlog');

    await user.click(statusTrigger);
    const inProgressOption = await screen.findByTestId(
      'drawer-status-select-option-in_progress',
    );
    await user.click(inProgressOption);

    // Wait for simulated failure rollback to restore Backlog status and push rollback toast
    await waitFor(() => {
      expect(useIssueStore.getState().byId['CAD-2048']?.status).toBe('backlog');
      expect(useIssueStore.getState().toasts.length).toBeGreaterThan(0);
    });

    expect(useIssueStore.getState().toasts[0]?.title).toContain(
      'Sync failed — reverted CAD-2048 to Backlog',
    );
  });

  it('requires inline confirmation before deleting an issue from the drawer', async () => {
    const user = userEvent.setup();
    render(<IssueDetailDrawer />);

    await user.click(screen.getByTestId('delete-issue-button'));
    expect(screen.getByTestId('confirm-delete-issue-button')).toBeInTheDocument();

    // Cancel keeps the issue intact
    await user.click(screen.getByTestId('cancel-delete-issue-button'));
    expect(useIssueStore.getState().byId['CAD-2048']).toBeDefined();

    // Confirm removes the issue optimistically and closes drawer
    await user.click(screen.getByTestId('delete-issue-button'));
    await user.click(screen.getByTestId('confirm-delete-issue-button'));

    await waitFor(() => {
      expect(useIssueStore.getState().byId['CAD-2048']).toBeUndefined();
      expect(useIssueStore.getState().selectedIssueId).toBeNull();
    });
  });
});
