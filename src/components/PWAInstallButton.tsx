import { useState } from 'react';
import { Download, Share, X } from 'lucide-react';
import { usePWAInstall } from '../hooks/usePWAInstall';

interface PWAInstallButtonProps {
  compact?: boolean;
}

export function PWAInstallButton({ compact = false }: PWAInstallButtonProps) {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [showIOSGuide, setShowIOSGuide] = useState(false);

  if (isInstalled) {
    return null;
  }

  if (isInstallable) {
    return (
      <button
        type="button"
        onClick={() => void install()}
        aria-label="تثبيت التطبيق"
        className={`system-btn-secondary inline-flex items-center justify-center gap-1.5 font-semibold cursor-pointer whitespace-nowrap shrink-0 ${
          compact ? 'w-10 h-10 p-0' : 'min-h-[38px] px-3.5 py-2 text-xs'
        }`}
      >
        <Download className="w-4 h-4 text-[#38BDF8] shrink-0" />
        {!compact && <span>تثبيت التطبيق</span>}
      </button>
    );
  }

  if (isIOS) {
    return (
      <>
        <button
          type="button"
          onClick={() => setShowIOSGuide(true)}
          aria-label="إضافة إلى الشاشة الرئيسية"
          className={`system-btn-secondary inline-flex items-center justify-center gap-1.5 font-semibold cursor-pointer whitespace-nowrap shrink-0 ${
            compact ? 'w-10 h-10 p-0' : 'min-h-[38px] px-3.5 py-2 text-xs'
          }`}
        >
          <Download className="w-4 h-4 text-[#38BDF8] shrink-0" />
          {!compact && <span>تثبيت على iPhone</span>}
        </button>

        {showIOSGuide && (
          <div
            role="dialog"
            aria-modal="true"
            aria-label="تثبيت التطبيق على iPhone"
            className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-[#020612]/80 backdrop-blur-sm p-0 sm:p-4"
            onClick={() => setShowIOSGuide(false)}
          >
            <div
              className="system-window system-appear w-full sm:max-w-sm p-6 pb-[calc(1.5rem+env(safe-area-inset-bottom))] space-y-4"
              onClick={(e) => e.stopPropagation()}
            >
              {/* Drag handle for mobile bottom sheet feel */}
              <div className="sm:hidden w-12 h-1 bg-[#38BDF8]/40 mx-auto -mt-2 mb-2" />

              <div className="flex items-start justify-between gap-3 border-b border-[#38BDF8]/25 pb-3">
                <div className="flex items-center gap-2.5">
                  <span className="system-crest-icon" aria-hidden="true">
                    <Download className="w-3.5 h-3.5 text-[#38BDF8]" />
                  </span>
                  <h3 className="text-base font-extrabold text-[#F0F9FF] system-title-glow">
                    تثبيت التطبيق على هاتفك
                  </h3>
                </div>
                <button
                  type="button"
                  onClick={() => setShowIOSGuide(false)}
                  aria-label="إغلاق"
                  className="w-9 h-9 inline-flex items-center justify-center text-[#94A3B8] hover:text-[#F0F9FF] cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <ol className="space-y-3 text-sm text-[#CBD5E1] leading-[1.6]">
                <li className="flex items-start gap-2.5">
                  <span className="text-[#38BDF8] font-extrabold tabular-nums">1.</span>
                  <span>
                    اضغط على زر <strong className="text-[#F0F9FF] inline-flex items-center gap-1">المشاركة <Share className="w-3.5 h-3.5 text-[#38BDF8] inline" /></strong> في شريط Safari.
                  </span>
                </li>
                <li className="flex items-start gap-2.5">
                  <span className="text-[#38BDF8] font-extrabold tabular-nums">2.</span>
                  <span>
                    اختر <strong className="text-[#F0F9FF]">إضافة إلى الصفحة الرئيسية</strong> ليفتح معك كتطبيق كامل الشاشة.
                  </span>
                </li>
              </ol>

              <button
                type="button"
                onClick={() => setShowIOSGuide(false)}
                className="system-btn-primary w-full min-h-[44px] text-sm font-bold cursor-pointer"
              >
                حسناً
              </button>
            </div>
          </div>
        )}
      </>
    );
  }

  return null;
}
