import React, { useEffect, useState } from 'react';
import * as Dialog from '@radix-ui/react-dialog';
import * as Select from '@radix-ui/react-select';
import { Check, ChevronDown, Clock, Maximize2, Minimize2, Trash2, X } from 'lucide-react';
import {
  ASSIGNEES,
  CATEGORIES,
  PRIORITIES,
  PRIORITY_LABELS,
  STATUSES,
  STATUS_LABELS,
} from '../../domain/types';
import type { Category, Priority, Status } from '../../domain/types';
import { useIssueStore } from '../../store/useIssueStore';
import { Avatar } from '../ui/Avatar';
import { PriorityIcon } from '../ui/PriorityIcon';

const TIMESTAMP_FORMATTER = new Intl.DateTimeFormat('en-US', {
  month: 'short',
  day: 'numeric',
  year: 'numeric',
  hour: '2-digit',
  minute: '2-digit',
});

interface DrawerSelectFieldProps<T extends string> {
  label: string;
  value: T;
  options: readonly T[];
  onValueChange: (value: T) => void;
  renderValue: (value: T) => React.ReactNode;
  renderOption: (value: T) => React.ReactNode;
  testId: string;
}

function DrawerSelectField<T extends string>({
  label,
  value,
  options,
  onValueChange,
  renderValue,
  renderOption,
  testId,
}: DrawerSelectFieldProps<T>): React.ReactElement {
  return (
    <div className="flex flex-col gap-1.5">
      <span className="text-[11px] font-medium uppercase tracking-wider text-muted">
        {label}
      </span>
      <Select.Root
        value={value}
        onValueChange={(next) => {
          onValueChange(next as T);
        }}
      >
        <Select.Trigger
          aria-label={label}
          data-testid={testId}
          className="calm-transition flex h-9 w-full items-center justify-between rounded-md border border-hairline bg-canvas px-2.5 text-[12.5px] font-medium text-primary outline-none hover:border-hairline-strong focus:border-accent"
        >
          <Select.Value>{renderValue(value)}</Select.Value>
          <Select.Icon>
            <ChevronDown className="h-3.5 w-3.5 text-muted" strokeWidth={1.75} />
          </Select.Icon>
        </Select.Trigger>

        <Select.Portal>
          <Select.Content
            position="popper"
            sideOffset={4}
            className="z-[70] max-h-64 min-w-[var(--radix-select-trigger-width)] overflow-hidden rounded-lg border border-hairline bg-surface p-1 shadow-popover"
          >
            <Select.Viewport>
              {options.map((option) => (
                <Select.Item
                  key={option}
                  value={option}
                  data-testid={`${testId}-option-${option}`}
                  className="calm-transition relative flex cursor-pointer select-none items-center justify-between rounded-md px-2.5 py-1.5 text-[12.5px] text-primary outline-none hover:bg-track focus:bg-track"
                >
                  <Select.ItemText>{renderOption(option)}</Select.ItemText>
                  <Select.ItemIndicator>
                    <Check className="h-3.5 w-3.5 text-accent" strokeWidth={1.75} />
                  </Select.ItemIndicator>
                </Select.Item>
              ))}
            </Select.Viewport>
          </Select.Content>
        </Select.Portal>
      </Select.Root>
    </div>
  );
}

export const IssueDetailDrawer: React.FC = () => {
  const selectedIssueId = useIssueStore((s) => s.selectedIssueId);
  const issue = useIssueStore((s) =>
    s.selectedIssueId ? s.byId[s.selectedIssueId] : undefined,
  );
  const isPending = useIssueStore((s) =>
    s.selectedIssueId ? Boolean(s.pendingIssueIds[s.selectedIssueId]) : false,
  );
  const selectIssue = useIssueStore((s) => s.selectIssue);
  const updateIssueOptimistic = useIssueStore((s) => s.updateIssueOptimistic);
  const deleteIssueOptimistic = useIssueStore((s) => s.deleteIssueOptimistic);

  const [titleDraft, setTitleDraft] = useState<string>('');
  const [descriptionDraft, setDescriptionDraft] = useState<string>('');
  const [confirmingDelete, setConfirmingDelete] = useState<boolean>(false);
  const [isExpandedWidth, setIsExpandedWidth] = useState<boolean>(false);

  // Keep local inline drafts synchronized with selected issue & atomic rollbacks
  const issueId = issue?.id;
  const issueTitle = issue?.title;
  const issueDescription = issue?.description;

  useEffect(() => {
    if (
      issueId !== undefined &&
      issueTitle !== undefined &&
      issueDescription !== undefined
    ) {
      setTitleDraft(issueTitle);
      setDescriptionDraft(issueDescription);
    }
    setConfirmingDelete(false);
  }, [issueId, issueTitle, issueDescription]);

  const isOpen = Boolean(selectedIssueId && issue);

  const commitTitle = () => {
    if (!issue) return;
    const trimmed = titleDraft.trim();
    if (trimmed.length === 0) {
      setTitleDraft(issue.title);
      return;
    }
    if (trimmed !== issue.title) {
      void updateIssueOptimistic(issue.id, { title: trimmed });
    }
  };

  const commitDescription = () => {
    if (!issue) return;
    const normalized = descriptionDraft.trim();
    if (normalized !== issue.description) {
      void updateIssueOptimistic(issue.id, { description: normalized });
    }
  };

  return (
    <Dialog.Root
      open={isOpen}
      onOpenChange={(open) => {
        if (!open) selectIssue(null);
      }}
    >
      <Dialog.Portal>
        <Dialog.Overlay className="overlay-enter fixed inset-0 z-40 bg-black/25 dark:bg-black/50" />
        <Dialog.Content
          data-testid="issue-detail-drawer"
          aria-describedby={undefined}
          className={`drawer-enter fixed bottom-0 right-0 top-0 z-50 flex w-full flex-col border-l border-hairline bg-surface text-primary shadow-popover outline-none transition-[max-width] duration-150 ${
            isExpandedWidth ? 'max-w-[760px]' : 'max-w-[520px]'
          }`}
        >
          {issue && (
            <>
              {/* Top Drawer Chrome */}
              <div className="flex h-14 shrink-0 items-center justify-between border-b border-hairline px-5">
                <div className="flex items-center gap-2.5">
                  <Dialog.Title className="font-mono text-[12.5px] font-medium text-secondary">
                    {issue.key}
                  </Dialog.Title>
                  {isPending && (
                    <span
                      data-testid="drawer-syncing-indicator"
                      className="rounded border border-hairline bg-track px-1.5 py-0.5 font-mono text-[10px] text-muted"
                    >
                      Syncing…
                    </span>
                  )}
                </div>

                <div className="flex items-center gap-1.5">
                  {confirmingDelete ? (
                    <div className="inline-flex items-center gap-1 rounded-md border border-priority-p0/30 bg-priority-p0/5 px-1.5 py-0.5">
                      <span className="px-1 text-[11px] font-medium text-priority-p0">
                        Delete {issue.key}?
                      </span>
                      <button
                        type="button"
                        data-testid="confirm-delete-issue-button"
                        onClick={() => {
                          setConfirmingDelete(false);
                          void deleteIssueOptimistic(issue.id);
                        }}
                        className="calm-transition rounded bg-priority-p0 px-2 py-0.5 text-[11px] font-medium text-white hover:opacity-90"
                      >
                        Delete
                      </button>
                      <button
                        type="button"
                        data-testid="cancel-delete-issue-button"
                        onClick={() => setConfirmingDelete(false)}
                        className="calm-transition rounded px-1.5 py-0.5 text-[11px] font-medium text-secondary hover:bg-track hover:text-primary"
                      >
                        Cancel
                      </button>
                    </div>
                  ) : (
                    <button
                      type="button"
                      onClick={() => setConfirmingDelete(true)}
                      aria-label={`Delete issue ${issue.key}`}
                      data-testid="delete-issue-button"
                      title="Delete issue"
                      className="calm-transition inline-flex h-7 w-7 items-center justify-center rounded-md text-muted hover:bg-priority-p0/10 hover:text-priority-p0"
                    >
                      <Trash2 className="h-3.5 w-3.5" strokeWidth={1.75} />
                    </button>
                  )}

                  <button
                    type="button"
                    onClick={() => setIsExpandedWidth((v) => !v)}
                    aria-label={
                      isExpandedWidth
                        ? 'Restore default drawer width'
                        : 'Expand drawer width'
                    }
                    title={isExpandedWidth ? 'Compact drawer width' : 'Expand drawer width'}
                    className="calm-transition inline-flex h-7 w-7 items-center justify-center rounded-md text-muted hover:bg-track hover:text-primary"
                  >
                    {isExpandedWidth ? (
                      <Minimize2 className="h-3.5 w-3.5" strokeWidth={1.75} />
                    ) : (
                      <Maximize2 className="h-3.5 w-3.5" strokeWidth={1.75} />
                    )}
                  </button>

                  <Dialog.Close asChild>
                    <button
                      type="button"
                      aria-label="Close issue detail drawer"
                      data-testid="close-drawer-button"
                      className="calm-transition inline-flex h-7 w-7 items-center justify-center rounded-md text-muted hover:bg-track hover:text-primary"
                    >
                      <X className="h-4 w-4" strokeWidth={1.75} />
                    </button>
                  </Dialog.Close>
                </div>
              </div>

              {/* Drawer Body */}
              <div className="cadence-scroll flex flex-1 flex-col gap-5 overflow-y-auto p-5">
                {/* Inline Editable Title */}
                <div className="flex flex-col gap-1.5">
                  <label
                    htmlFor="drawer-issue-title"
                    className="text-[11px] font-medium uppercase tracking-wider text-muted"
                  >
                    Title
                  </label>
                  <input
                    id="drawer-issue-title"
                    type="text"
                    value={titleDraft}
                    data-testid="drawer-title-input"
                    onChange={(e) => setTitleDraft(e.target.value)}
                    onBlur={commitTitle}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') {
                        e.preventDefault();
                        e.currentTarget.blur();
                      } else if (e.key === 'Escape') {
                        e.stopPropagation();
                        setTitleDraft(issue.title);
                        e.currentTarget.blur();
                      }
                    }}
                    className="calm-transition rounded-md border border-transparent bg-transparent px-2 py-1.5 -mx-2 text-[16px] font-semibold leading-snug text-primary hover:border-hairline focus:border-accent focus:bg-canvas focus:outline-none"
                  />
                </div>

                {/* Structured Metadata Grid */}
                <div className="grid grid-cols-1 gap-3 rounded-xl border border-hairline bg-track/50 p-3.5 sm:grid-cols-2 sm:gap-3.5">
                  <DrawerSelectField<Status>
                    label="Status"
                    value={issue.status}
                    options={STATUSES}
                    testId="drawer-status-select"
                    onValueChange={(nextStatus) => {
                      if (nextStatus !== issue.status) {
                        void updateIssueOptimistic(issue.id, { status: nextStatus });
                      }
                    }}
                    renderValue={(val) => STATUS_LABELS[val]}
                    renderOption={(val) => STATUS_LABELS[val]}
                  />

                  <DrawerSelectField<Priority>
                    label="Priority"
                    value={issue.priority}
                    options={PRIORITIES}
                    testId="drawer-priority-select"
                    onValueChange={(nextPriority) => {
                      if (nextPriority !== issue.priority) {
                        void updateIssueOptimistic(issue.id, { priority: nextPriority });
                      }
                    }}
                    renderValue={(val) => (
                      <span className="inline-flex items-center gap-2">
                        <PriorityIcon priority={val} />
                        <span>{PRIORITY_LABELS[val]}</span>
                      </span>
                    )}
                    renderOption={(val) => (
                      <span className="inline-flex items-center gap-2">
                        <PriorityIcon priority={val} />
                        <span>{PRIORITY_LABELS[val]}</span>
                      </span>
                    )}
                  />

                  <DrawerSelectField<Category>
                    label="Category"
                    value={issue.category}
                    options={CATEGORIES}
                    testId="drawer-category-select"
                    onValueChange={(nextCategory) => {
                      if (nextCategory !== issue.category) {
                        void updateIssueOptimistic(issue.id, { category: nextCategory });
                      }
                    }}
                    renderValue={(val) => val}
                    renderOption={(val) => val}
                  />

                  <DrawerSelectField<string>
                    label="Assignee"
                    value={issue.assignee}
                    options={ASSIGNEES}
                    testId="drawer-assignee-select"
                    onValueChange={(nextAssignee) => {
                      if (nextAssignee !== issue.assignee) {
                        void updateIssueOptimistic(issue.id, { assignee: nextAssignee });
                      }
                    }}
                    renderValue={(val) => (
                      <span className="inline-flex items-center gap-2">
                        <Avatar name={val} size="sm" />
                        <span className="truncate">{val}</span>
                      </span>
                    )}
                    renderOption={(val) => (
                      <span className="inline-flex items-center gap-2">
                        <Avatar name={val} size="sm" />
                        <span>{val}</span>
                      </span>
                    )}
                  />
                </div>

                {/* Inline Editable Description */}
                <div className="flex flex-1 flex-col gap-1.5">
                  <div className="flex items-center justify-between">
                    <label
                      htmlFor="drawer-issue-description"
                      className="text-[11px] font-medium uppercase tracking-wider text-muted"
                    >
                      Engineering Specification
                    </label>
                    {descriptionDraft.trim() !== issue.description && (
                      <button
                        type="button"
                        onClick={commitDescription}
                        className="calm-transition rounded bg-accent px-2 py-0.5 text-[11px] font-medium text-white hover:bg-accent-hover"
                      >
                        Save
                      </button>
                    )}
                  </div>
                  <textarea
                    id="drawer-issue-description"
                    rows={8}
                    value={descriptionDraft}
                    data-testid="drawer-description-input"
                    onChange={(e) => setDescriptionDraft(e.target.value)}
                    onBlur={commitDescription}
                    className="calm-transition min-h-[168px] w-full resize-y rounded-lg border border-hairline bg-canvas p-3 text-[13px] leading-relaxed text-primary placeholder:text-muted hover:border-hairline-strong focus:border-accent focus:outline-none"
                  />
                </div>
              </div>

              {/* Footer Audit Timestamps & Fractional Rank */}
              <div className="flex shrink-0 flex-wrap items-center justify-between gap-1.5 border-t border-hairline bg-track/40 px-4 py-2.5 text-[10.5px] text-muted sm:px-5 sm:py-3 sm:text-[11px]">
                <div className="flex items-center gap-1.5">
                  <Clock className="h-3.5 w-3.5" strokeWidth={1.5} />
                  <span>Updated {TIMESTAMP_FORMATTER.format(issue.updatedAt)}</span>
                </div>
                <span className="font-mono">
                  Created {TIMESTAMP_FORMATTER.format(issue.createdAt)} · rank:{issue.rank}
                </span>
              </div>
            </>
          )}
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
};
