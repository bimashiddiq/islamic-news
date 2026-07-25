import { Component, type ErrorInfo, type ReactNode } from 'react';

interface Props {
  children: ReactNode;
  fallback?: ReactNode;
}
interface State {
  hasError: boolean;
  message: string;
}

export class ErrorBoundary extends Component<Props, State> {
  state: State = { hasError: false, message: '' };

  static getDerivedStateFromError(err: unknown): State {
    return { hasError: true, message: err instanceof Error ? err.message : 'Render error' };
  }

  componentDidCatch(err: Error, info: ErrorInfo) {
    // eslint-disable-next-line no-console
    console.error('Render error:', err, info.componentStack);
  }

  render() {
    if (this.state.hasError) {
      return (
        this.props.fallback ?? (
          <div className="flex h-full w-full items-center justify-center">
            <div className="max-w-sm rounded-sm border border-hairline bg-raised px-6 py-5 text-center">
              <p className="text-champagne">The globe failed to render.</p>
              <p className="eyebrow mt-2 text-faint">{this.state.message}</p>
            </div>
          </div>
        )
      );
    }
    return this.props.children;
  }
}
