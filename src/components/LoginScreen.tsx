import { useEffect, useState, type FormEvent } from 'react';
import { ArrowLeft, KeyRound, Loader2, ShieldCheck, Store } from 'lucide-react';
import portalBackdrop from '../assets/images/system_portal_backdrop_1798651544175.jpg';
import { sanitizeLicenseKey, sanitizeStoreName } from '../lib/sanitize';
import { PWAInstallButton } from './PWAInstallButton';

const BRAND_LOGO = '/assets/aistudio/Gemini_Generated_Image_95vt8t95vt8t95vt_3a4f76e9.png';

interface LoginScreenProps {
  initialStoreName?: string;
  initialLicenseKey?: string;
  initialRememberMe?: boolean;
  isSubmitting: boolean;
  errorMessage: string | null;
  onSubmit: (storeName: string, licenseKey: string, rememberMe: boolean) => Promise<void>;
}

export function LoginScreen({
  initialStoreName = '',
  initialLicenseKey = '',
  initialRememberMe = false,
  isSubmitting,
  errorMessage,
  onSubmit,
}: LoginScreenProps) {
  const [storeName, setStoreName] = useState(initialStoreName);
  const [licenseKey, setLicenseKey] = useState(initialLicenseKey);
  const [rememberMe, setRememberMe] = useState(initialRememberMe);
  const [localError, setLocalError] = useState<string | null>(null);
  const [backdropFailed, setBackdropFailed] = useState(false);

  useEffect(() => {
    setStoreName(initialStoreName);
    setLicenseKey(initialLicenseKey);
  }, [initialStoreName, initialLicenseKey]);

  useEffect(() => {
    setRememberMe(initialRememberMe);
  }, [initialRememberMe]);

  const handleFormSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setLocalError(null);

    const cleanStore = sanitizeStoreName(storeName);
    const cleanKey = sanitizeLicenseKey(licenseKey);

    if (!cleanStore || !cleanKey) {
      setLocalError('بالله عليك اكتب اسم المحل ومفتاح الترخيص.');
      return;
    }

    await onSubmit(cleanStore, cleanKey, rememberMe);
  };

  const displayError = localError || errorMessage;

  return (
    <div className="relative min-h-screen bg-[#020611] text-[#F0F9FF] flex items-center justify-center px-4 sm:px-8 pt-[calc(2rem+env(safe-area-inset-top))] pb-[calc(2rem+env(safe-area-inset-bottom))] overflow-hidden">
      {/* Dark holographic command chamber backdrop */}
      <div className="fixed inset-0 z-0 pointer-events-none select-none system-backdrop">
        {!backdropFailed && (
          <img
            src={portalBackdrop}
            alt="خلفية قاعة تحكم إلكترونية داكنة بإضاءة زرقاء"
            referrerPolicy="no-referrer"
            onError={() => setBackdropFailed(true)}
            className="w-full h-full object-cover object-center opacity-70"
          />
        )}
        <div className="absolute inset-0 bg-gradient-to-t from-[#030712]/90 via-[#030712]/45 to-[#030712]/75" />
      </div>

      {/* Two-Column Layout */}
      <div className="relative z-10 w-full max-w-5xl grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-14 items-center">
        {/* Brand & System Overview */}
        <div className="lg:col-span-6 space-y-6 text-right">
          <div className="flex items-center gap-4">
            <div className="relative p-1 border border-[#38BDF8]/45 bg-[#061024]/90 shrink-0 shadow-[0_0_20px_-6px_rgba(14,165,233,0.5)]">
              <img
                src={BRAND_LOGO}
                alt="شعار نظام البشتي"
                referrerPolicy="no-referrer"
                className="w-20 h-20 sm:w-24 sm:h-24 object-cover bg-[#050B18]"
              />
            </div>
            <div className="min-w-0">
              <p className="text-xs font-bold text-[#38BDF8]">
                نظام البشتي لإدارة صالات الألعاب
              </p>
              <h1 className="mt-1.5 text-3xl sm:text-4xl font-extrabold text-[#F0F9FF] system-title-glow text-balance leading-[1.2]">
                بوابة أصحاب صالات الألعاب
              </h1>
            </div>
          </div>

          <p className="text-sm sm:text-base text-[#CBD5E1] max-w-xl leading-[1.55]">
            لوحة تحكم متكاملة تخلّيك تتابع صالتك لايف من أي جهاز — أجهزة البلاي ستيشن، طاولات البلياردو، الكمبيوتر، المبيعات، والورديات بدقة اللحظة.
          </p>

          <div className="system-divider max-w-xl" />

          <div className="hidden sm:grid grid-cols-3 gap-6 max-w-xl">
            <div>
              <p className="text-xs font-bold text-[#38BDF8]">متابعة الأجهزة</p>
              <p className="mt-1 text-xs text-[#94A3B8] leading-[1.5]">
                زمن الجلسة والحساب بالدينار الليبي
              </p>
            </div>
            <div>
              <p className="text-xs font-bold text-[#38BDF8]">المبيعات واليومية</p>
              <p className="mt-1 text-xs text-[#94A3B8] leading-[1.5]">
                تحديث مباشر مع حركة الكاشير
              </p>
            </div>
            <div>
              <p className="text-xs font-bold text-[#38BDF8]">إيصالات PDF</p>
              <p className="mt-1 text-xs text-[#94A3B8] leading-[1.5]">
                تحميل ومشاركة فورية للفواتير
              </p>
            </div>
          </div>
        </div>

        {/* Floating Holographic System Login Window */}
        <div className="lg:col-span-6">
          <div className="system-window system-appear w-full max-w-md mx-auto lg:mr-auto lg:ml-0 p-6 sm:p-8 backdrop-blur-md">
            <div className="mb-6 pb-4 border-b border-[#38BDF8]/25 flex items-start gap-3">
              <span className="system-crest-icon mt-1" aria-hidden="true">
                <ShieldCheck className="w-4 h-4 text-[#38BDF8]" />
              </span>
              <div>
                <h2 className="text-2xl font-extrabold text-[#F0F9FF] system-title-glow">
                  تسجيل الدخول
                </h2>
                <p className="mt-1 text-sm text-[#94A3B8]">
                  اكتب اسم المحل ومفتاح الترخيص بش تخش للوحة التحكم.
                </p>
              </div>
            </div>

            <form onSubmit={handleFormSubmit} className="space-y-5">
              <div>
                <label
                  htmlFor="store-name"
                  className="block text-xs font-semibold text-[#BAE6FD] mb-2"
                >
                  اسم المحل
                </label>
                <div className="relative">
                  <Store className="w-4 h-4 text-[#38BDF8]/80 absolute right-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    id="store-name"
                    type="text"
                    autoComplete="organization"
                    maxLength={80}
                    value={storeName}
                    onChange={(e) => setStoreName(e.target.value)}
                    placeholder="مثلاً: صالة الأبطال"
                    className="system-input w-full h-[46px] pr-10 pl-4 text-sm"
                  />
                </div>
              </div>

              <div>
                <label
                  htmlFor="license-key"
                  className="block text-xs font-semibold text-[#BAE6FD] mb-2"
                >
                  مفتاح الترخيص
                </label>
                <div className="relative">
                  <KeyRound className="w-4 h-4 text-[#38BDF8]/80 absolute right-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    id="license-key"
                    type="password"
                    dir="ltr"
                    autoComplete="current-password"
                    maxLength={128}
                    value={licenseKey}
                    onChange={(e) => setLicenseKey(e.target.value)}
                    placeholder="XXXX-XXXX-XXXX-XXXX"
                    className="system-input w-full h-[46px] pr-10 pl-4 text-sm text-left"
                  />
                </div>
              </div>

              <div className="flex items-center justify-between">
                <label
                  htmlFor="remember-me"
                  className="inline-flex items-center gap-2.5 cursor-pointer select-none"
                >
                  <input
                    id="remember-me"
                    type="checkbox"
                    checked={rememberMe}
                    onChange={(e) => setRememberMe(e.target.checked)}
                    className="w-4 h-4 rounded-[2px] border border-[#38BDF8]/50 bg-[#040B1A] accent-[#0EA5E9] cursor-pointer"
                  />
                  <span className="text-xs font-semibold text-[#CBD5E1]">تذكرني</span>
                </label>
              </div>

              {displayError && (
                <div
                  role="alert"
                  className="system-window-danger px-4 py-3 text-sm font-semibold text-[#FECDD3]"
                >
                  {displayError}
                </div>
              )}

              <button
                type="submit"
                disabled={isSubmitting}
                className="system-btn-primary w-full min-h-[48px] inline-flex items-center justify-center gap-2 disabled:opacity-45 disabled:cursor-not-allowed px-6 py-2.5 text-sm font-bold cursor-pointer whitespace-nowrap"
              >
                {isSubmitting ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin text-[#38BDF8]" />
                    <span>جاري التحقق من المفتاح...</span>
                  </>
                ) : (
                  <>
                    <span>خش للوحة التحكم</span>
                    <ArrowLeft className="w-4 h-4 text-[#F59E0B]" />
                  </>
                )}
              </button>
            </form>

            <div className="mt-5 flex justify-center empty:hidden">
              <PWAInstallButton />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
