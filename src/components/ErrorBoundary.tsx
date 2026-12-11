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
        <div className="min-h-screen bg-[#F6F6FA] text-[#2E2D3D] flex items-center justify-center px-4 py-10">
          <div className="w-full max-w-lg rounded-[16px] border border-[#DFDFE6] bg-[#FFFFFF] p-6 sm:p-8 space-y-5 shadow-[0_4px_24px_rgba(46,45,61,0.12)]">
            <div className="flex items-start gap-3">
              <AlertTriangle className="w-5 h-5 text-[#DA0000] shrink-0 mt-0.5" />
              <div className="min-w-0">
                <h1 className="text-lg font-bold text-[#2E2D3D]">صارت مشكلة تقنية</h1>
                <p
                  dir="ltr"
                  className="mt-2 text-xs text-[#B50000] break-words font-mono bg-[#FDEEEE] border border-[#F3C9C9] rounded-[7px] p-3 text-left"
                >
                  {this.state.errorMessage}
                </p>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-3">
              <button
                type="button"
                onClick={this.handleRetry}
                className="min-h-[42px] inline-flex items-center gap-2 rounded-[16px] border-2 border-[#DA0000] bg-[#DA0000] px-5 py-2 text-sm font-semibold text-[#FFFFFF] hover:bg-[#F40000] hover:border-[#F40000] active:bg-[#B20000] active:border-[#B20000] transition-colors cursor-pointer whitespace-nowrap"
              >
                <RotateCcw className="w-4 h-4" />
                <span>جرّب من جديد</span>
              </button>
              <button
                type="button"
                onClick={this.handleResetSession}
                className="min-h-[42px] inline-flex items-center gap-2 rounded-[16px] border-2 border-[#DA0000] bg-transparent px-5 py-2 text-sm font-semibold text-[#DA0000] hover:bg-[#DA0000] hover:text-[#FFFFFF] active:bg-[#B20000] transition-colors cursor-pointer whitespace-nowrap"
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
