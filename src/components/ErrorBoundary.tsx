import React from 'react';

interface ErrorBoundaryState {
  hasError: boolean;
  message: string;
  isPermissionError: boolean;
}

export class ErrorBoundary extends React.Component<
  { children: React.ReactNode },
  ErrorBoundaryState
> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false, message: '', isPermissionError: false };
  }

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    let message = error.message || 'An unexpected application error occurred.';
    let isPermissionError = false;
    try {
      const parsed = JSON.parse(error.message);
      if (parsed && parsed.operationType && parsed.error) {
        message = `Database ${parsed.operationType} failed on "${parsed.path || 'unknown'}": ${parsed.error}`;
        isPermissionError = String(parsed.error).toLowerCase().includes('permission');
      }
    } catch {
      // Standard non-JSON error
    }
    return { hasError: true, message, isPermissionError };
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen bg-[#080D1F] flex items-center justify-center p-6">
          <div className="max-w-lg w-full rounded-xl border border-[#22336B] bg-[#101936] p-6 shadow-xl">
            <h1 className="text-lg font-bold text-white">
              {this.state.isPermissionError
                ? 'Access Restricted'
                : 'Something went wrong in ReClaim'}
            </h1>
            <p className="mt-2 text-sm text-slate-300 leading-relaxed">{this.state.message}</p>
            <div className="mt-5 flex items-center gap-3">
              <button
                type="button"
                onClick={() => this.setState({ hasError: false, message: '', isPermissionError: false })}
                className="rounded-lg bg-[#2563EB] px-4 py-2 text-sm font-medium text-white hover:bg-[#3B82F6]"
              >
                Try Again
              </button>
              <button
                type="button"
                onClick={() => window.location.reload()}
                className="rounded-lg border border-[#2B3F7D] bg-[#0B122B] px-4 py-2 text-sm font-medium text-slate-200 hover:border-[#38BDF8]"
              >
                Reload Page
              </button>
            </div>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}
