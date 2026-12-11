import { useEffect, useState, type FormEvent } from 'react';
import { ArrowLeft, KeyRound, Loader2, Store } from 'lucide-react';
import loungeBackdrop from '../assets/images/gaming_lounge_backdrop_1796936459587.jpg';
import { sanitizeLicenseKey, sanitizeStoreName } from '../lib/sanitize';

const BRAND_LOGO = '/assets/aistudio/Gemini_Generated_Image_95vt8t95vt8t95vt_3a4f76e9.png';

interface LoginScreenProps {
  initialStoreName?: string;
  initialLicenseKey?: string;
  isSubmitting: boolean;
  errorMessage: string | null;
  onSubmit: (storeName: string, licenseKey: string) => Promise<void>;
}

export function LoginScreen({
  initialStoreName = '',
  initialLicenseKey = '',
  isSubmitting,
  errorMessage,
  onSubmit,
}: LoginScreenProps) {
  const [storeName, setStoreName] = useState(initialStoreName);
  const [licenseKey, setLicenseKey] = useState(initialLicenseKey);
  const [localError, setLocalError] = useState<string | null>(null);
  const [backdropFailed, setBackdropFailed] = useState(false);

  useEffect(() => {
    setStoreName(initialStoreName);
    setLicenseKey(initialLicenseKey);
  }, [initialStoreName, initialLicenseKey]);

  const handleFormSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setLocalError(null);

    const cleanStore = sanitizeStoreName(storeName);
    const cleanKey = sanitizeLicenseKey(licenseKey);

    if (!cleanStore || !cleanKey) {
      setLocalError('بالله عليك اكتب اسم المحل ومفتاح الترخيص.');
      return;
    }

    await onSubmit(cleanStore, cleanKey);
  };

  const displayError = localError || errorMessage;

  return (
    <div className="relative min-h-screen bg-[#292637] text-[#2E2D3D] flex items-center justify-center px-4 sm:px-8 py-10 overflow-hidden">
      {/* Semi-transparent gaming lounge backdrop */}
      <div className="fixed inset-0 z-0 pointer-events-none select-none">
        {!backdropFailed ? (
          <img
            src={loungeBackdrop}
            alt="صالة ألعاب تضم أجهزة بلاي ستيشن وطاولات بلياردو وكمبيوتر"
            referrerPolicy="no-referrer"
            onError={() => setBackdropFailed(true)}
            className="w-full h-full object-cover object-center opacity-50 scale-[1.01]"
          />
        ) : (
          <div
            className="w-full h-full opacity-40"
            style={{
              backgroundImage:
                'radial-gradient(circle at 25% 25%, rgba(218, 0, 0, 0.18), transparent 50%), radial-gradient(circle at 80% 75%, rgba(144, 120, 255, 0.16), transparent 45%)',
            }}
          />
        )}
        <div className="absolute inset-0 bg-gradient-to-l from-[#292637]/88 via-[#292637]/65 to-[#292637]/88" />
        <div className="absolute inset-0 bg-gradient-to-t from-[#292637]/85 via-transparent to-[#292637]/65" />
      </div>

      {/* SENET-styled Two-Column Architectural Layout */}
      <div className="relative z-10 w-full max-w-5xl grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-center">
        {/* Brand & Store Overview */}
        <div className="lg:col-span-6 space-y-6 text-right text-white">
          <div className="flex items-center gap-4">
            <img
              src={BRAND_LOGO}
              alt="شعار نظام البشتي"
              referrerPolicy="no-referrer"
              className="w-20 h-20 sm:w-24 sm:h-24 rounded-[16px] object-cover bg-[#292637] ring-1 ring-white/20 shadow-[0_15px_30px_rgba(31,28,72,0.28)] shrink-0"
            />
            <div className="min-w-0">
              <p className="text-xs font-semibold text-[#B4B0C0] tracking-wide">
                نظام البشتي لإدارة صالات الألعاب
              </p>
              <h1 className="mt-1 text-3xl sm:text-4xl font-extrabold tracking-[-0.025em] text-white text-balance leading-[1.12]">
                بوابة أصحاب صالات الألعاب
              </h1>
            </div>
          </div>

          <p className="text-sm sm:text-base text-[#DFDFE6] leading-[1.5] max-w-xl">
            لوحة تحكم متكاملة تخلّيك تتابع صالتك لايف من أي جهاز — أجهزة البلاي ستيشن، طاولات البلياردو، الكمبيوتر، المبيعات، والورديات بدقة اللحظة.
          </p>

          <div className="hidden sm:grid grid-cols-3 gap-5 pt-5 border-t border-white/15 max-w-xl">
            <div>
              <p className="text-xs font-bold text-white">متابعة الأجهزة</p>
              <p className="mt-1 text-xs text-[#B4B0C0] leading-[1.5]">
                زمن الجلسة والحساب بالدينار الليبي
              </p>
            </div>
            <div>
              <p className="text-xs font-bold text-white">المبيعات واليومية</p>
              <p className="mt-1 text-xs text-[#B4B0C0] leading-[1.5]">
                تحديث مباشر مع حركة الكاشير
              </p>
            </div>
            <div>
              <p className="text-xs font-bold text-white">إيصالات PDF</p>
              <p className="mt-1 text-xs text-[#B4B0C0] leading-[1.5]">
                تحميل ومشاركة فورية للفواتير
              </p>
            </div>
          </div>
        </div>

        {/* SENET Crisp White / Semi-Translucent Card */}
        <div className="lg:col-span-6">
          <div className="w-full max-w-md mx-auto lg:mr-auto lg:ml-0 rounded-[16px] bg-[#FFFFFF]/94 backdrop-blur-md border border-[#DFDFE6] p-6 sm:p-8 shadow-[0_15px_30px_rgba(31,28,72,0.22)]">
            <div className="mb-6 pb-5 border-b border-[#E2E2E8]">
              <h2 className="text-2xl font-bold text-[#2E2D3D] tracking-[-0.02em] leading-[1.15]">
                تسجيل الدخول
              </h2>
              <p className="mt-1.5 text-sm text-[#555459] leading-[1.5]">
                اكتب اسم المحل ومفتاح الترخيص بش تخش للوحة التحكم.
              </p>
            </div>

            <form onSubmit={handleFormSubmit} className="space-y-5">
              <div>
                <label
                  htmlFor="store-name"
                  className="block text-xs font-semibold text-[#2E2D3D] mb-2"
                >
                  اسم المحل
                </label>
                <div className="relative">
                  <Store className="w-4 h-4 text-[#696678] absolute right-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    id="store-name"
                    type="text"
                    autoComplete="organization"
                    maxLength={80}
                    value={storeName}
                    onChange={(e) => setStoreName(e.target.value)}
                    placeholder="مثلاً: صالة الأبطال"
                    className="w-full h-[50px] bg-[#F6F6FA] border border-[#DFDFE6] focus:border-[#6469BD] focus:bg-[#FFFFFF] focus:outline-none focus:ring-2 focus:ring-[#6469BD]/25 rounded-[7px] pr-10 pl-4 text-sm text-[#2E2D3D] placeholder:text-[#918DA3] transition-colors"
                  />
                </div>
              </div>

              <div>
                <label
                  htmlFor="license-key"
                  className="block text-xs font-semibold text-[#2E2D3D] mb-2"
                >
                  مفتاح الترخيص
                </label>
                <div className="relative">
                  <KeyRound className="w-4 h-4 text-[#696678] absolute right-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    id="license-key"
                    type="password"
                    dir="ltr"
                    autoComplete="current-password"
                    maxLength={128}
                    value={licenseKey}
                    onChange={(e) => setLicenseKey(e.target.value)}
                    placeholder="XXXX-XXXX-XXXX-XXXX"
                    className="w-full h-[50px] bg-[#F6F6FA] border border-[#DFDFE6] focus:border-[#6469BD] focus:bg-[#FFFFFF] focus:outline-none focus:ring-2 focus:ring-[#6469BD]/25 rounded-[7px] pr-10 pl-4 text-sm font-mono text-left text-[#2E2D3D] placeholder:text-[#918DA3] transition-colors"
                  />
                </div>
              </div>

              {displayError && (
                <div
                  role="alert"
                  className="rounded-[7px] border border-[#F3C9C9] bg-[#FDEEEE] px-4 py-3 text-sm font-medium text-[#B50000]"
                >
                  {displayError}
                </div>
              )}

              <button
                type="submit"
                disabled={isSubmitting}
                className="w-full min-h-[48px] inline-flex items-center justify-center gap-2 rounded-[16px] border-2 border-[#DA0000] bg-[#DA0000] hover:bg-[#F40000] hover:border-[#F40000] active:bg-[#B20000] active:border-[#B20000] disabled:opacity-30 disabled:cursor-not-allowed px-7 py-3 text-sm font-semibold text-white transition-colors cursor-pointer whitespace-nowrap"
              >
                {isSubmitting ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    <span>جاري التحقق من المفتاح...</span>
                  </>
                ) : (
                  <>
                    <span>خش للوحة التحكم</span>
                    <ArrowLeft className="w-4 h-4" />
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
