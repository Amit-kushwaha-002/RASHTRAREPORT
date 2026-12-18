import { Component, ErrorInfo, ReactNode } from 'react';

interface Props {
  children: ReactNode;
}

interface State {
  hasError: boolean;
  message: string;
}

export class ErrorBoundary extends Component<Props, State> {
  state: State = { hasError: false, message: '' };

  static getDerivedStateFromError(error: Error): State {
    return { hasError: true, message: error.message || 'Unexpected application error' };
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    console.error('[ErrorBoundary]', error, info.componentStack);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-dvh flex items-center justify-center bg-[var(--rr-bg)] text-[var(--rr-text)] px-4">
          <div className="max-w-md w-full border border-[var(--rr-border-strong)] bg-[var(--rr-surface)] p-6">
            <span className="text-xs font-brand uppercase tracking-[0.18em] text-[#1970D8] font-semibold">
              RASHTRAREPORT
            </span>
            <h1 className="font-serif text-2xl font-bold mt-1">Something went wrong</h1>
            <p className="text-sm text-[var(--rr-text-muted)] mt-2">{this.state.message}</p>
            <div className="mt-5 flex gap-3">
              <button
                type="button"
                onClick={() => window.location.reload()}
                className="px-4 py-2 bg-[#0F1E33] text-white text-xs font-brand uppercase tracking-wider"
              >
                Reload Page
              </button>
              <a
                href="/"
                className="px-4 py-2 border border-[var(--rr-border)] text-xs font-brand uppercase tracking-wider"
              >
                Return Home
              </a>
            </div>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
