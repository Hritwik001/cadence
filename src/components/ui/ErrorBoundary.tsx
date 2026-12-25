import React from 'react';
import { AlertTriangle, RotateCcw } from 'lucide-react';

interface ErrorBoundaryProps {
  children: React.ReactNode;
}

interface ErrorBoundaryState {
  hasError: boolean;
  errorMessage: string;
}

export class ErrorBoundary extends React.Component<ErrorBoundaryProps, ErrorBoundaryState> {
  public constructor(props: ErrorBoundaryProps) {
    super(props);
    this.state = {
      hasError: false,
      errorMessage: '',
    };
  }

  public static getDerivedStateFromError(error: unknown): ErrorBoundaryState {
    return {
      hasError: true,
      errorMessage:
        error instanceof Error ? error.message : 'Unexpected workspace runtime error',
    };
  }

  private handleReload = (): void => {
    window.location.reload();
  };

  public override render(): React.ReactNode {
    if (!this.state.hasError) {
      return this.props.children;
    }

    return (
      <div
        role="alert"
        className="flex h-screen w-screen items-center justify-center bg-canvas p-6 text-primary"
      >
        <div className="flex w-full max-w-[420px] flex-col gap-4 rounded-xl border border-hairline bg-surface p-6 shadow-popover">
          <div className="flex items-center gap-2.5">
            <span className="flex h-8 w-8 items-center justify-center rounded-lg border border-priority-p0/30 bg-priority-p0/10 text-priority-p0">
              <AlertTriangle className="h-4 w-4" strokeWidth={1.75} />
            </span>
            <div>
              <h1 className="text-[14px] font-semibold text-primary">
                Workspace Recovery Required
              </h1>
              <p className="text-[12px] text-secondary">
                Local IndexedDB state remains intact.
              </p>
            </div>
          </div>

          <p className="rounded-lg border border-hairline bg-track p-3 font-mono text-[11.5px] text-secondary">
            {this.state.errorMessage}
          </p>

          <div className="flex justify-end">
            <button
              type="button"
              onClick={this.handleReload}
              className="calm-transition inline-flex h-8 items-center gap-1.5 rounded-md bg-accent px-3 text-[12.5px] font-medium text-white hover:bg-accent-hover"
            >
              <RotateCcw className="h-3.5 w-3.5" strokeWidth={1.75} />
              <span>Reload Workspace</span>
            </button>
          </div>
        </div>
      </div>
    );
  }
}
