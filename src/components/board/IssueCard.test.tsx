import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { Issue } from '../../domain/types';
import { useIssueStore } from '../../store/useIssueStore';
import { IssueCard } from './IssueCard';

const SAMPLE_ISSUE: Issue = {
  id: 'CAD-1042',
  key: 'CAD-1042',
  number: 1042,
  title: 'Fix memory leak in virtualized grid scroll handler',
  description: 'Detailed internal description that must remain hidden inside detail drawer',
  status: 'in_progress',
  priority: 'P0',
  category: 'Frontend',
  assignee: 'Ananya Rao',
  rank: 'M001V',
  createdAt: 1_760_000_000_000,
  updatedAt: 1_761_000_000_000,
};

describe('IssueCard — strict 4-signal Quiet Luxury card anatomy & keyboard accessibility', () => {
  beforeEach(() => {
    useIssueStore.setState({
      byId: {
        [SAMPLE_ISSUE.id]: SAMPLE_ISSUE,
      },
      selectedIssueId: null,
      pendingIssueIds: {},
    });
  });

  it('renders strictly the 4 allowed visual signals without description or timestamp clutter', () => {
    render(<IssueCard issueId="CAD-1042" />);

    // Signal 1: Monospace ticket key + Priority indicator
    expect(screen.getByText('CAD-1042')).toBeInTheDocument();
    expect(screen.getByLabelText('Priority P0 Urgent')).toBeInTheDocument();

    // Signal 2: 2-line clamped issue title
    expect(
      screen.getByRole('heading', {
        name: 'Fix memory leak in virtualized grid scroll handler',
      }),
    ).toBeInTheDocument();

    // Signal 3 & 4: Understated Category chip + monochrome initials Avatar
    expect(screen.getByText('Frontend')).toBeInTheDocument();
    expect(screen.getByLabelText('Assigned to Ananya Rao')).toHaveTextContent('AR');

    // Anti-clutter invariant: description text must NOT bleed onto the board card
    expect(screen.queryByText(/Detailed internal description/i)).not.toBeInTheDocument();
  });

  it('triggers onSelect via mouse click and keyboard Enter / Space activation', async () => {
    const user = userEvent.setup();
    const onSelect = vi.fn();

    render(<IssueCard issueId="CAD-1042" onSelect={onSelect} />);

    const cardButton = screen.getByRole('button', {
      name: /CAD-1042: Fix memory leak/i,
    });

    await user.click(cardButton);
    expect(onSelect).toHaveBeenCalledTimes(1);
    expect(onSelect).toHaveBeenLastCalledWith('CAD-1042');

    cardButton.focus();
    await user.keyboard('{Enter}');
    expect(onSelect).toHaveBeenCalledTimes(2);

    await user.keyboard(' ');
    expect(onSelect).toHaveBeenCalledTimes(3);
  });

  it('returns null gracefully if issue ID is absent from normalized store', () => {
    const { container } = render(<IssueCard issueId="CAD-MISSING" />);
    expect(container.firstChild).toBeNull();
  });
});
