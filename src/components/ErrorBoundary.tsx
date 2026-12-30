import { Component, type ErrorInfo, type ReactNode } from 'react';
import { AlertTriangle, RotateCcw } from 'lucide-react';
import { clearStoreCredentials } from '../lib/supabase';

interface ErrorBoundaryProps {
  children: ReactNode;
}

interface ErrorBoundaryState {
  hasError: boolean;
}

export class ErrorBoundary extends Component<ErrorBoundaryProps, ErrorBoundaryState> {
  constructor(props: ErrorBoundaryProps) {
    super(props);
    this.state = {
      hasError: false,
    };
  }

  static getDerivedStateFromError(_error: Error): ErrorBoundaryState {
    return {
      hasError: true,
    };
  }

  componentDidCatch(_error: Error, _errorInfo: ErrorInfo): void {
    // Intentionally suppress runtime stack traces and session data from browser console
  }

  handleRetry = (): void => {
    this.setState({ hasError: false });
  };

  handleResetSession = (): void => {
    clearStoreCredentials();
    this.setState({ hasError: false });
    window.location.reload();
  };

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen system-backdrop text-[#F0F9FF] flex items-center justify-center px-4 py-10">
          <div className="system-window-danger w-full max-w-lg p-6 space-y-5">
            <div className="flex items-start gap-3">
              <AlertTriangle className="w-5 h-5 text-[#F43F5E] shrink-0 mt-0.5" />
              <div className="min-w-0">
                <h1 className="text-lg font-bold text-[#F0F9FF]">صارت مشكلة تقنية</h1>
                <p className="mt-2 text-xs text-[#FECDD3] leading-[1.6]">
                  تعذر عرض الصفحة مؤقتاً. جرّب إعادة التحميل أو مسح الجلسة والدخول من جديد.
                </p>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-3">
              <button
                type="button"
                onClick={this.handleRetry}
                className="system-btn-primary min-h-[40px] inline-flex items-center gap-2 px-5 py-2 text-sm font-semibold cursor-pointer whitespace-nowrap"
              >
                <RotateCcw className="w-4 h-4 text-[#38BDF8]" />
                <span>جرّب من جديد</span>
              </button>
              <button
                type="button"
                onClick={this.handleResetSession}
                className="system-btn-secondary min-h-[40px] inline-flex items-center gap-2 px-5 py-2 text-sm font-semibold cursor-pointer whitespace-nowrap"
              >
                <span>امسح الجلسة وحدّث الصفحة</span>
              </button>
            </div>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
