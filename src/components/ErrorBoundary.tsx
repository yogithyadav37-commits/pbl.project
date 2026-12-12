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
        <div className="min-h-screen bg-[#F2F5F2] flex items-center justify-center p-6">
          <div className="max-w-lg w-full rounded-xl border border-[#D5E0D7] bg-white p-6 shadow-sm">
            <h1 className="text-lg font-bold text-[#13221A]">
              {this.state.isPermissionError
                ? 'Access Restricted'
                : 'Something went wrong in ReClaim'}
            </h1>
            <p className="mt-2 text-sm text-[#4A5D52] leading-relaxed">{this.state.message}</p>
            <div className="mt-5 flex items-center gap-3">
              <button
                type="button"
                onClick={() =>
                  this.setState({ hasError: false, message: '', isPermissionError: false })
                }
                className="rounded-lg bg-[#15803D] px-4 py-2 text-sm font-semibold text-white hover:bg-[#166534] focus-visible:outline-2 focus-visible:outline-[#15803D]"
              >
                Try Again
              </button>
              <button
                type="button"
                onClick={() => window.location.reload()}
                className="rounded-lg border border-[#CBD7CE] bg-[#E3EAE4] px-4 py-2 text-sm font-medium text-[#13221A] hover:bg-[#EAF0EB]"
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
