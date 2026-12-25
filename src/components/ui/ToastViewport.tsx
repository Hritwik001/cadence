import React from 'react';
import * as Toast from '@radix-ui/react-toast';
import { AlertCircle, X } from 'lucide-react';
import { useIssueStore } from '../../store/useIssueStore';

export const ToastViewport: React.FC = () => {
  const toasts = useIssueStore((s) => s.toasts);
  const dismissToast = useIssueStore((s) => s.dismissToast);

  return (
    <Toast.Provider swipeDirection="right" duration={6500}>
      {toasts.map((notice) => {
        const isError = notice.variant === 'error';
        return (
          <Toast.Root
            key={notice.id}
            open
            onOpenChange={(open) => {
              if (!open) dismissToast(notice.id);
            }}
            data-testid="rollback-toast"
            className={`calm-transition flex w-full max-w-[400px] items-start justify-between gap-3 rounded-xl border bg-surface p-3.5 shadow-popover ${
              isError ? 'border-priority-p0/40' : 'border-hairline-strong'
            }`}
          >
            <div className="flex items-start gap-2.5">
              {isError && (
                <AlertCircle
                  className="mt-0.5 h-4 w-4 shrink-0 text-priority-p0"
                  strokeWidth={1.75}
                />
              )}
              <div className="flex flex-col gap-1">
                <Toast.Title className="text-[12.5px] font-semibold leading-snug text-primary">
                  {notice.title}
                </Toast.Title>
                {notice.description && (
                  <Toast.Description className="text-[11.5px] leading-relaxed text-secondary">
                    {notice.description}
                  </Toast.Description>
                )}
              </div>
            </div>

            <div className="flex shrink-0 items-center gap-1.5">
              {notice.onRetry && (
                <Toast.Action altText={notice.retryLabel ?? 'Retry failed sync'} asChild>
                  <button
                    type="button"
                    data-testid="toast-retry-button"
                    onClick={() => {
                      dismissToast(notice.id);
                      notice.onRetry?.();
                    }}
                    className="calm-transition h-7 rounded-md border border-hairline-strong bg-track px-2.5 text-[11.5px] font-medium text-primary hover:border-accent hover:text-accent"
                  >
                    {notice.retryLabel ?? 'Retry'}
                  </button>
                </Toast.Action>
              )}

              <Toast.Close
                aria-label="Dismiss notification"
                className="calm-transition rounded p-1 text-muted hover:bg-track hover:text-primary"
              >
                <X className="h-3.5 w-3.5" strokeWidth={1.75} />
              </Toast.Close>
            </div>
          </Toast.Root>
        );
      })}

      <Toast.Viewport className="fixed bottom-4 right-4 z-[60] flex w-[400px] max-w-[calc(100vw-2rem)] flex-col gap-2 outline-none" />
    </Toast.Provider>
  );
};
