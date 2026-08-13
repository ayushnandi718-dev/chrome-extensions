import { Component, type ReactNode } from 'react';

interface Props {
  children: ReactNode;
}

interface State {
  error: Error | null;
}

export class ErrorBoundary extends Component<Props, State> {
  state: State = { error: null };

  static getDerivedStateFromError(error: Error): State {
    return { error };
  }

  render() {
    if (this.state.error) {
      return (
        <div className="flex h-screen w-full flex-col items-center justify-center gap-3 bg-bg-0 p-6 text-center">
          <div className="text-[14px] font-semibold text-bad">Something went wrong</div>
          <div className="max-w-[300px] break-words rounded-lg border border-bad/25 bg-bad/10 p-2 text-[11.5px] text-muted">
            {this.state.error.message}
          </div>
          <button
            type="button"
            onClick={() => this.setState({ error: null })}
            className="rounded-lg bg-accent px-4 py-1.5 text-[12.5px] font-medium text-white hover:bg-accent-hi"
          >
            Reload panel
          </button>
        </div>
      );
    }
    return this.props.children;
  }
}
