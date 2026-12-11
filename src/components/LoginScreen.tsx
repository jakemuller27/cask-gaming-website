import { useEffect, useState, type FormEvent } from 'react';
import { ArrowLeft, KeyRound, Loader2, Store } from 'lucide-react';
import loungeBackdrop from '../assets/images/gaming_lounge_backdrop_1796936459587.jpg';
import { sanitizeLicenseKey, sanitizeStoreName } from '../lib/sanitize';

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
    <div className="relative min-h-screen bg-[#111827] text-[#111827] flex items-center justify-center px-4 sm:px-8 py-10 overflow-hidden">
      {/* Semi-transparent gaming lounge backdrop */}
      <div className="fixed inset-0 z-0 pointer-events-none select-none">
        {!backdropFailed ? (
          <img
            src={loungeBackdrop}
            alt="صالة ألعاب تضم أجهزة بلاي ستيشن وطاولات بلياردو وكمبيوتر"
            referrerPolicy="no-referrer"
            onError={() => setBackdropFailed(true)}
            className="w-full h-full object-cover object-center opacity-45"
          />
        ) : null}
        <div className="absolute inset-0 bg-[#111827]/70" />
      </div>

      {/* Two-Column Layout */}
      <div className="relative z-10 w-full max-w-5xl grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-center">
        {/* Brand & Store Overview */}
        <div className="lg:col-span-6 space-y-5 text-right text-white">
          <div className="flex items-center gap-4">
            <img
              src={BRAND_LOGO}
              alt="شعار نظام البشتي"
              referrerPolicy="no-referrer"
              className="w-20 h-20 sm:w-24 sm:h-24 rounded-[6px] object-cover bg-[#111827] border border-white/15 shrink-0"
            />
            <div className="min-w-0">
              <p className="text-xs font-semibold text-[#F59E0B]">
                نظام البشتي لإدارة صالات الألعاب
              </p>
              <h1 className="mt-1 text-3xl sm:text-4xl font-extrabold text-white text-balance">
                بوابة أصحاب صالات الألعاب
              </h1>
            </div>
          </div>

          <p className="text-sm sm:text-base text-[#E5E7EB] max-w-xl">
            لوحة تحكم متكاملة تخلّيك تتابع صالتك لايف من أي جهاز — أجهزة البلاي ستيشن، طاولات البلياردو، الكمبيوتر، المبيعات، والورديات بدقة اللحظة.
          </p>

          <div className="hidden sm:grid grid-cols-3 gap-5 pt-5 border-t border-white/15 max-w-xl">
            <div>
              <p className="text-xs font-bold text-white">متابعة الأجهزة</p>
              <p className="mt-1 text-xs text-[#9CA3AF]">
                زمن الجلسة والحساب بالدينار الليبي
              </p>
            </div>
            <div>
              <p className="text-xs font-bold text-white">المبيعات واليومية</p>
              <p className="mt-1 text-xs text-[#9CA3AF]">
                تحديث مباشر مع حركة الكاشير
              </p>
            </div>
            <div>
              <p className="text-xs font-bold text-white">إيصالات PDF</p>
              <p className="mt-1 text-xs text-[#9CA3AF]">
                تحميل ومشاركة فورية للفواتير
              </p>
            </div>
          </div>
        </div>

        {/* Crisp Solid White Login Panel (no glass, no neon, no big radius) */}
        <div className="lg:col-span-6">
          <div className="w-full max-w-md mx-auto lg:mr-auto lg:ml-0 rounded-[6px] bg-[#FFFFFF] border border-[#E5E7EB] p-6 sm:p-8">
            <div className="mb-6 pb-4 border-b border-[#E5E7EB]">
              <h2 className="text-2xl font-bold text-[#111827]">تسجيل الدخول</h2>
              <p className="mt-1 text-sm text-[#4B5563]">
                اكتب اسم المحل ومفتاح الترخيص بش تخش للوحة التحكم.
              </p>
            </div>

            <form onSubmit={handleFormSubmit} className="space-y-5">
              <div>
                <label
                  htmlFor="store-name"
                  className="block text-xs font-semibold text-[#111827] mb-2"
                >
                  اسم المحل
                </label>
                <div className="relative">
                  <Store className="w-4 h-4 text-[#6B7280] absolute right-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    id="store-name"
                    type="text"
                    autoComplete="organization"
                    maxLength={80}
                    value={storeName}
                    onChange={(e) => setStoreName(e.target.value)}
                    placeholder="مثلاً: صالة الأبطال"
                    className="w-full h-[46px] bg-[#F9FAFB] border border-[#D1D5DB] focus:border-[#111827] focus:bg-[#FFFFFF] focus:outline-none rounded-[6px] pr-10 pl-4 text-sm text-[#111827] placeholder:text-[#9CA3AF] transition-colors"
                  />
                </div>
              </div>

              <div>
                <label
                  htmlFor="license-key"
                  className="block text-xs font-semibold text-[#111827] mb-2"
                >
                  مفتاح الترخيص
                </label>
                <div className="relative">
                  <KeyRound className="w-4 h-4 text-[#6B7280] absolute right-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    id="license-key"
                    type="password"
                    dir="ltr"
                    autoComplete="current-password"
                    maxLength={128}
                    value={licenseKey}
                    onChange={(e) => setLicenseKey(e.target.value)}
                    placeholder="XXXX-XXXX-XXXX-XXXX"
                    className="w-full h-[46px] bg-[#F9FAFB] border border-[#D1D5DB] focus:border-[#111827] focus:bg-[#FFFFFF] focus:outline-none rounded-[6px] pr-10 pl-4 text-sm text-left text-[#111827] placeholder:text-[#9CA3AF] transition-colors"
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
                    className="w-4 h-4 rounded-[4px] border border-[#D1D5DB] accent-[#111827] cursor-pointer"
                  />
                  <span className="text-xs font-semibold text-[#111827]">تذكرني</span>
                </label>
              </div>

              {displayError && (
                <div
                  role="alert"
                  className="rounded-[6px] border border-red-200 bg-red-50 px-4 py-3 text-sm font-medium text-red-700"
                >
                  {displayError}
                </div>
              )}

              <button
                type="submit"
                disabled={isSubmitting}
                className="w-full min-h-[46px] inline-flex items-center justify-center gap-2 rounded-[6px] bg-[#111827] hover:bg-[#1F2937] disabled:opacity-40 disabled:cursor-not-allowed px-6 py-2.5 text-sm font-bold text-[#FFFFFF] transition-colors cursor-pointer whitespace-nowrap"
              >
                {isSubmitting ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin text-[#F59E0B]" />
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
          </div>
        </div>
      </div>
    </div>
  );
}
