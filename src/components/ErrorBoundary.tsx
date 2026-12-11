import { Component, type ErrorInfo, type ReactNode } from 'react';
import { AlertTriangle, RotateCcw } from 'lucide-react';
import { clearStoreCredentials } from '../lib/supabase';
import { sanitizeText } from '../lib/sanitize';

interface ErrorBoundaryProps {
  children: ReactNode;
}

interface ErrorBoundaryState {
  hasError: boolean;
  errorMessage: string;
}

export class ErrorBoundary extends Component<ErrorBoundaryProps, ErrorBoundaryState> {
  constructor(props: ErrorBoundaryProps) {
    super(props);
    this.state = {
      hasError: false,
      errorMessage: '',
    };
  }

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return {
      hasError: true,
      errorMessage: sanitizeText(error?.message, 200) || 'صار خطأ غير متوقع في عرض الصفحة.',
    };
  }

  componentDidCatch(_error: Error, _errorInfo: ErrorInfo): void {
    // Avoid logging session details, store names, or license keys to the browser console
  }

  handleRetry = (): void => {
    this.setState({ hasError: false, errorMessage: '' });
  };

  handleResetSession = (): void => {
    clearStoreCredentials();
    this.setState({ hasError: false, errorMessage: '' });
    window.location.reload();
  };

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen bg-[#F9FAFB] text-[#111827] flex items-center justify-center px-4 py-10">
          <div className="w-full max-w-lg rounded-[6px] border border-[#E5E7EB] bg-[#FFFFFF] p-6 space-y-5">
            <div className="flex items-start gap-3">
              <AlertTriangle className="w-5 h-5 text-red-600 shrink-0 mt-0.5" />
              <div className="min-w-0">
                <h1 className="text-lg font-bold text-[#111827]">صارت مشكلة تقنية</h1>
                <p
                  dir="ltr"
                  className="mt-2 text-xs text-red-700 break-words bg-red-50 border border-red-200 rounded-[4px] p-3 text-left"
                >
                  {this.state.errorMessage}
                </p>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-3">
              <button
                type="button"
                onClick={this.handleRetry}
                className="min-h-[40px] inline-flex items-center gap-2 rounded-[6px] bg-[#111827] px-5 py-2 text-sm font-semibold text-[#FFFFFF] hover:bg-[#1F2937] transition-colors cursor-pointer whitespace-nowrap"
              >
                <RotateCcw className="w-4 h-4 text-[#F59E0B]" />
                <span>جرّب من جديد</span>
              </button>
              <button
                type="button"
                onClick={this.handleResetSession}
                className="min-h-[40px] inline-flex items-center gap-2 rounded-[6px] border border-[#D1D5DB] bg-[#FFFFFF] px-5 py-2 text-sm font-semibold text-[#111827] hover:border-[#111827] transition-colors cursor-pointer whitespace-nowrap"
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
