import React, { useEffect, useState } from 'react';
import * as Dialog from '@radix-ui/react-dialog';
import * as Select from '@radix-ui/react-select';
import { Check, ChevronDown, X } from 'lucide-react';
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

interface ModalSelectProps<T extends string> {
  label: string;
  value: T;
  options: readonly T[];
  formatOption: (opt: T) => string;
  onChange: (next: T) => void;
  testId: string;
}

function ModalSelect<T extends string>({
  label,
  value,
  options,
  formatOption,
  onChange,
  testId,
}: ModalSelectProps<T>): React.ReactElement {
  return (
    <div className="flex flex-col gap-1">
      <span className="text-[11px] font-medium uppercase tracking-wider text-muted">
        {label}
      </span>
      <Select.Root value={value} onValueChange={(v) => onChange(v as T)}>
        <Select.Trigger
          aria-label={label}
          data-testid={testId}
          className="calm-transition flex h-8 w-full items-center justify-between rounded-md border border-hairline bg-canvas px-2.5 text-[12.5px] font-medium text-primary outline-none hover:border-hairline-strong focus:border-accent"
        >
          <Select.Value>{formatOption(value)}</Select.Value>
          <Select.Icon>
            <ChevronDown className="h-3.5 w-3.5 text-muted" strokeWidth={1.75} />
          </Select.Icon>
        </Select.Trigger>
        <Select.Portal>
          <Select.Content
            position="popper"
            sideOffset={4}
            className="z-[75] max-h-60 min-w-[var(--radix-select-trigger-width)] overflow-hidden rounded-lg border border-hairline bg-surface p-1 shadow-popover"
          >
            <Select.Viewport>
              {options.map((opt) => (
                <Select.Item
                  key={opt}
                  value={opt}
                  className="calm-transition flex cursor-pointer select-none items-center justify-between rounded-md px-2.5 py-1.5 text-[12.5px] text-primary outline-none hover:bg-track focus:bg-track"
                >
                  <Select.ItemText>{formatOption(opt)}</Select.ItemText>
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

export const CreateIssueModal: React.FC = () => {
  const isOpen = useIssueStore((s) => s.isCreateModalOpen);
  const createModalDefaults = useIssueStore((s) => s.createModalDefaults);
  const currentUser = useIssueStore((s) => s.currentUser);
  const setOpen = useIssueStore((s) => s.setCreateModalOpen);
  const maxIssueNumber = useIssueStore((s) => s.maxIssueNumber);
  const createIssueOptimistic = useIssueStore((s) => s.createIssueOptimistic);

  const [title, setTitle] = useState<string>('');
  const [description, setDescription] = useState<string>('');
  const [status, setStatus] = useState<Status>(createModalDefaults.status);
  const [priority, setPriority] = useState<Priority>(createModalDefaults.priority ?? 'P2');
  const [category, setCategory] = useState<Category>('Frontend');
  const [assignee, setAssignee] = useState<string>(
    createModalDefaults.assignee ?? currentUser,
  );
  const [validationError, setValidationError] = useState<string>('');

  useEffect(() => {
    if (isOpen) {
      setStatus(createModalDefaults.status);
      setPriority(createModalDefaults.priority ?? 'P2');
      setAssignee(createModalDefaults.assignee ?? currentUser);
      setValidationError('');
    }
  }, [
    createModalDefaults.assignee,
    createModalDefaults.priority,
    createModalDefaults.status,
    currentUser,
    isOpen,
  ]);

  const resetForm = () => {
    setTitle('');
    setDescription('');
    setStatus('backlog');
    setPriority('P2');
    setCategory('Frontend');
    setAssignee(currentUser);
    setValidationError('');
  };

  const handleSubmit = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (title.trim().length < 3) {
      setValidationError('Issue title must be at least 3 characters.');
      return;
    }

    const payload = {
      title: title.trim(),
      description:
        description.trim() || 'Created via Cadence workspace quick-create modal.',
      status,
      priority,
      category,
      assignee,
    };

    resetForm();
    setOpen(false);
    void createIssueOptimistic(payload);
  };

  const nextKeyPreview = `CAD-${maxIssueNumber + 1}`;

  return (
    <Dialog.Root
      open={isOpen}
      onOpenChange={(open) => {
        if (!open) resetForm();
        setOpen(open);
      }}
    >
      <Dialog.Portal>
        <Dialog.Overlay className="overlay-enter fixed inset-0 z-50 bg-black/30 dark:bg-black/55" />
        <Dialog.Content
          data-testid="create-issue-modal"
          aria-describedby={undefined}
          className="modal-enter cadence-scroll fixed left-1/2 top-1/2 z-[55] max-h-[90dvh] w-[calc(100vw-1.5rem)] max-w-[500px] -translate-x-1/2 -translate-y-1/2 overflow-y-auto rounded-xl border border-hairline bg-surface text-primary shadow-popover outline-none"
        >
          <div className="flex items-center justify-between border-b border-hairline px-5 py-3.5">
            <div className="flex items-center gap-2">
              <Dialog.Title className="text-[14px] font-semibold text-primary">
                Create Issue
              </Dialog.Title>
              <span className="rounded border border-hairline bg-track px-1.5 py-0.5 font-mono text-[10.5px] text-muted">
                {nextKeyPreview}
              </span>
            </div>
            <Dialog.Close asChild>
              <button
                type="button"
                aria-label="Close create issue modal"
                className="calm-transition inline-flex h-7 w-7 items-center justify-center rounded-md text-muted hover:bg-track hover:text-primary"
              >
                <X className="h-4 w-4" strokeWidth={1.75} />
              </button>
            </Dialog.Close>
          </div>

          <form onSubmit={handleSubmit} className="flex flex-col gap-4 p-5">
            <div className="flex flex-col gap-1.5">
              <label
                htmlFor="create-issue-title"
                className="text-[11px] font-medium uppercase tracking-wider text-muted"
              >
                Title
              </label>
              <input
                id="create-issue-title"
                type="text"
                autoFocus
                value={title}
                data-testid="create-issue-title-input"
                onChange={(e) => {
                  setTitle(e.target.value);
                  if (validationError) setValidationError('');
                }}
                placeholder="e.g., Fix cursor jump inside virtualized JQL filter bar"
                className="calm-transition h-9 w-full rounded-md border border-hairline bg-canvas px-3 text-[13px] text-primary placeholder:text-muted hover:border-hairline-strong focus:border-accent focus:outline-none"
              />
              {validationError && (
                <p className="text-[11.5px] text-priority-p0">{validationError}</p>
              )}
            </div>

            <div className="flex flex-col gap-1.5">
              <label
                htmlFor="create-issue-description"
                className="text-[11px] font-medium uppercase tracking-wider text-muted"
              >
                Description
              </label>
              <textarea
                id="create-issue-description"
                rows={3}
                value={description}
                data-testid="create-issue-description-input"
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Add technical context, reproduction notes, or acceptance criteria..."
                className="calm-transition w-full resize-none rounded-md border border-hairline bg-canvas p-3 text-[12.5px] leading-relaxed text-primary placeholder:text-muted hover:border-hairline-strong focus:border-accent focus:outline-none"
              />
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <ModalSelect<Status>
                label="Status"
                value={status}
                options={STATUSES}
                formatOption={(s) => STATUS_LABELS[s]}
                onChange={setStatus}
                testId="create-issue-status-select"
              />
              <ModalSelect<Priority>
                label="Priority"
                value={priority}
                options={PRIORITIES}
                formatOption={(p) => PRIORITY_LABELS[p]}
                onChange={setPriority}
                testId="create-issue-priority-select"
              />
              <ModalSelect<Category>
                label="Category"
                value={category}
                options={CATEGORIES}
                formatOption={(c) => c}
                onChange={setCategory}
                testId="create-issue-category-select"
              />
              <ModalSelect<string>
                label="Assignee"
                value={assignee}
                options={ASSIGNEES}
                formatOption={(a) => a}
                onChange={setAssignee}
                testId="create-issue-assignee-select"
              />
            </div>

            <div className="mt-1 flex items-center justify-end gap-2 border-t border-hairline pt-3.5">
              <Dialog.Close asChild>
                <button
                  type="button"
                  className="calm-transition h-8 rounded-md border border-hairline bg-surface px-3 text-[12.5px] font-medium text-secondary hover:border-hairline-strong hover:text-primary"
                >
                  Cancel
                </button>
              </Dialog.Close>
              <button
                type="submit"
                data-testid="create-issue-submit-button"
                className="calm-transition h-8 rounded-md bg-accent px-3.5 text-[12.5px] font-medium text-white hover:bg-accent-hover"
              >
                Create Issue
              </button>
            </div>
          </form>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
};
