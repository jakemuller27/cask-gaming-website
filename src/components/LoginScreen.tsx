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
    <div className="relative min-h-screen bg-[#03020A] text-[#F8FAFC] flex items-center justify-center px-4 sm:px-8 pt-[calc(2.5rem+env(safe-area-inset-top))] pb-[calc(2.5rem+env(safe-area-inset-bottom))] overflow-x-clip">
      {/* Dark Shadow Monarch obsidian-violet chamber backdrop */}
      <div className="fixed inset-0 z-0 pointer-events-none select-none overflow-hidden system-backdrop">
        {!backdropFailed && (
          <img
            src={portalBackdrop}
            alt="خلفية قاعة تحكم إلكترونية داكنة بإضاءة بنفسجية وزرقاء"
            referrerPolicy="no-referrer"
            onError={() => setBackdropFailed(true)}
            className="w-full h-full object-cover object-center opacity-55 hue-rotate-[38deg] saturate-125"
          />
        )}
        <div className="absolute inset-0 bg-[radial-gradient(ellipse_65%_50%_at_50%_18%,rgba(168,85,247,0.34),transparent_68%)]" />
        <div className="absolute inset-0 bg-gradient-to-t from-[#03020A]/94 via-[#060318]/60 to-[#03020A]/82" />
      </div>

      {/* Two-Column Layout */}
      <div className="relative z-10 w-full max-w-5xl grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-14 items-center">
        {/* Brand & System Overview */}
        <div className="lg:col-span-6 space-y-6 text-right">
          <div className="flex items-center gap-4">
            <div className="relative p-1 border border-[#BAE6FD]/60 bg-[#08041C]/90 shrink-0 shadow-[0_0_22px_-6px_rgba(168,85,247,0.75)]">
              <img
                src={BRAND_LOGO}
                alt="شعار نظام البشتي"
                referrerPolicy="no-referrer"
                className="w-20 h-20 sm:w-24 sm:h-24 object-cover bg-[#03020A]"
              />
            </div>
            <div className="min-w-0">
              <p className="text-xs font-bold text-[#C084FC] system-violet-glow">
                نظام البشتي لإدارة صالات الألعاب
              </p>
              <h1 className="mt-1.5 text-3xl sm:text-4xl font-extrabold text-[#FFFFFF] system-title-glow text-balance leading-[1.2]">
                بوابة أصحاب صالات الألعاب
              </h1>
            </div>
          </div>

          <p className="text-sm sm:text-base text-[#CBD5E1] max-w-xl leading-[1.55]">
            لوحة تحكم متكاملة تخلّيك تتابع صالتك لايف من أي جهاز — أجهزة البلاي ستيشن، طاولات البلياردو، الكمبيوتر، المبيعات، والورديات بدقة اللحظة.
          </p>

          <div className="system-divider max-w-xl" />

          <div className="hidden sm:grid grid-cols-3 gap-6 max-w-xl">
            <div className="system-inner-frame p-3.5">
              <p className="text-xs font-bold text-[#4ADE80] system-emerald-glow">متابعة الأجهزة</p>
              <p className="mt-1 text-xs text-[#CBD5E1] leading-[1.5]">
                زمن الجلسة والحساب بالدينار الليبي
              </p>
            </div>
            <div className="system-inner-frame p-3.5">
              <p className="text-xs font-bold text-[#BAE6FD]">المبيعات واليومية</p>
              <p className="mt-1 text-xs text-[#CBD5E1] leading-[1.5]">
                تحديث مباشر مع حركة الكاشير
              </p>
            </div>
            <div className="system-inner-frame p-3.5">
              <p className="text-xs font-bold text-[#C084FC]">إيصالات PDF</p>
              <p className="mt-1 text-xs text-[#CBD5E1] leading-[1.5]">
                تحميل ومشاركة فورية للفواتير
              </p>
            </div>
          </div>
        </div>

        {/* Floating Shadow Monarch Status Window Login */}
        <div className="lg:col-span-6 py-2">
          <div className="system-window system-appear w-full max-w-md mx-auto lg:mr-auto lg:ml-0 p-6 sm:p-8 backdrop-blur-md">
            <div className="system-status-plaque mb-6 px-4 py-3 text-center">
              <div className="inline-flex items-center justify-center gap-2">
                <ShieldCheck className="w-4 h-4 text-[#BAE6FD]" />
                <h2 className="text-xl sm:text-2xl font-extrabold text-[#FFFFFF] system-title-glow">
                  تسجيل الدخول
                </h2>
              </div>
              <p className="mt-1 text-xs sm:text-sm text-[#CBD5E1]">
                اكتب اسم المحل ومفتاح الترخيص بش تخش للوحة التحكم.
              </p>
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
                  <Store className="w-4 h-4 text-[#C084FC]/90 absolute right-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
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
                  <KeyRound className="w-4 h-4 text-[#C084FC]/90 absolute right-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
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
                    className="w-4 h-4 rounded-[2px] border border-[#BAE6FD]/60 bg-[#060418] accent-[#A855F7] cursor-pointer"
                  />
                  <span className="text-xs font-semibold text-[#E2E8F0]">تذكرني</span>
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
                    <Loader2 className="w-4 h-4 animate-spin text-[#BAE6FD]" />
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
