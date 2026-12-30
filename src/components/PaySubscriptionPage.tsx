import { useState } from 'react';
import { Loader2, LogOut, RefreshCw } from 'lucide-react';
import { supabase } from '../lib/supabase';
import { formatDateOnly } from '../lib/formatters';
import { sanitizeLicenseKey, sanitizeSafeUrl, sanitizeStoreName, sanitizeText } from '../lib/sanitize';

const BRAND_LOGO = '/assets/aistudio/Gemini_Generated_Image_95vt8t95vt8t95vt_3a4f76e9.png';

interface PaySubscriptionPageProps {
  storeName: string;
  licenseKey: string;
  expiresAt: string | null;
  reason?: string | null;
  logoUrl?: string | null;
  onRefreshSubscription: () => Promise<void>;
  onSignOut: () => void;
}

interface SlantedPlanOption {
  id: '30_days' | '60_days' | '90_days' | '365_days';
  durationLabel: string;
  durationDays: number;
  priceAmount: string;
  subText: string;
  perMonth: string;
  isBestValue?: boolean;
}

const SUBSCRIPTION_PLANS: SlantedPlanOption[] = [
  {
    id: '30_days',
    durationLabel: '30 يوم',
    durationDays: 30,
    priceAmount: '150',
    subText: 'اشتراك شهر',
    perMonth: '150 د.ل في الشهر',
  },
  {
    id: '60_days',
    durationLabel: '60 يوم',
    durationDays: 60,
    priceAmount: '270',
    subText: 'وفّر 30 د.ل',
    perMonth: '135 د.ل في الشهر',
  },
  {
    id: '90_days',
    durationLabel: '90 يوم',
    durationDays: 90,
    priceAmount: '380',
    subText: 'وفّر 70 د.ل',
    perMonth: '126 د.ل في الشهر',
  },
  {
    id: '365_days',
    durationLabel: '365 يوم',
    durationDays: 365,
    priceAmount: '1500',
    subText: 'وفّر 300 د.ل - ادفع 10 شهور وخوذ شهرين مجانا',
    perMonth: '125 د.ل في الشهر',
    isBestValue: true,
  },
];

export function PaySubscriptionPage({
  storeName,
  licenseKey,
  expiresAt,
  reason,
  logoUrl,
  onRefreshSubscription,
  onSignOut,
}: PaySubscriptionPageProps) {
  const [selectedPlan, setSelectedPlan] = useState<SlantedPlanOption | null>(null);
  const [isProcessing, setIsProcessing] = useState(false);
  const [isVerifying, setIsVerifying] = useState(false);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const safeStoreName = sanitizeStoreName(storeName);
  const safeLogo = sanitizeSafeUrl(logoUrl) || BRAND_LOGO;

  const handleSelectPlan = async (plan: SlantedPlanOption) => {
    setSelectedPlan(plan);
    setErrorMessage(null);
    setStatusMessage(null);
    setIsProcessing(true);

    try {
      if (supabase) {
        const cleanStore = sanitizeStoreName(storeName);
        const cleanKey = sanitizeLicenseKey(licenseKey);
        const { data, error } = await supabase.rpc('create_subscription_checkout', {
          store_name: cleanStore,
          license_key: cleanKey,
          plan_id: plan.id,
          duration_days: plan.durationDays,
        });

        if (!error && data && typeof data === 'object') {
          const checkoutUrl = sanitizeSafeUrl((data as Record<string, unknown>).checkout_url);
          if (checkoutUrl && checkoutUrl.startsWith('https://')) {
            window.location.assign(checkoutUrl);
            return;
          }
        }
      }

      setStatusMessage(
        `اخترت باقة ${plan.durationLabel} (${plan.priceAmount} د.ل). الدفع كاش أو حوالة مصرفية باسم المحل "${safeStoreName}"، وبعد التجديد اضغط على "تأكد من الاشتراك توا".`
      );
    } catch {
      setStatusMessage(
        `اخترت باقة ${plan.durationLabel} (${plan.priceAmount} د.ل). الدفع كاش أو حوالة مصرفية باسم المحل "${safeStoreName}"، وبعد التجديد اضغط على "تأكد من الاشتراك توا".`
      );
    } finally {
      setIsProcessing(false);
    }
  };

  const handleVerifyNow = async () => {
    setIsVerifying(true);
    setErrorMessage(null);
    try {
      await onRefreshSubscription();
    } catch {
      setErrorMessage('الاشتراك مازال مش مفعل أو منتهي الصلاحية.');
    } finally {
      setIsVerifying(false);
    }
  };

  const blockedMessage =
    sanitizeText(reason, 240) ||
    (expiresAt
      ? `انتهت صلاحية اشتراك الموقع يوم ${formatDateOnly(expiresAt)}`
      : 'ما فيش اشتراك موقع مفعل للمحل هذا توا');

  return (
    <div className="min-h-screen system-backdrop text-[#F0F9FF] overflow-x-hidden pb-[env(safe-area-inset-bottom)]">
      <header className="sticky top-0 z-30 pt-safe border-b border-[#38BDF8]/35 bg-[#030A1C]/92 backdrop-blur-xl">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 h-14 sm:h-16 flex items-center justify-between gap-4">
          <div className="flex items-center gap-2.5 sm:gap-3 min-w-0">
            <div className="p-0.5 border border-[#38BDF8]/50 bg-[#050E22] shrink-0">
              <img
                src={safeLogo}
                alt={safeStoreName}
                referrerPolicy="no-referrer"
                className="w-8 h-8 object-cover bg-[#030712]"
              />
            </div>
            <span className="font-bold text-sm sm:text-base text-[#F0F9FF] system-title-glow truncate whitespace-nowrap">
              {safeStoreName}
            </span>
          </div>

          <button
            type="button"
            onClick={onSignOut}
            className="slanted-plan-panel inline-flex items-center gap-2 px-4 sm:px-5 py-2 min-h-[40px] bg-[#0B1B38] hover:bg-[#132A52] text-xs sm:text-sm font-semibold text-[#F0F9FF] transition-colors cursor-pointer whitespace-nowrap shrink-0"
          >
            <LogOut className="w-4 h-4 text-[#38BDF8]" />
            <span>بدّل المحل</span>
          </button>
        </div>
      </header>

      <main className="max-w-6xl mx-auto px-4 sm:px-6 py-8 sm:py-14 system-appear">
        <div className="max-w-2xl mb-10">
          <div
            role="alert"
            className="slanted-plan-panel mb-5 bg-[#BE123C] px-6 py-3 text-sm font-bold text-[#FFFFFF]"
          >
            {blockedMessage}
          </div>

          <div className="flex items-center gap-3">
            <span className="system-diamond-mark" aria-hidden="true" />
            <h1 className="text-2xl sm:text-4xl font-extrabold text-[#F0F9FF] system-title-glow text-balance leading-[1.2]">
              جدّد اشتراك لوحة التحكم لصالتك
            </h1>
          </div>
          <p className="mt-3 text-base text-[#CBD5E1] leading-[1.4]">
            اختر الباقة المناسبة لمحل{' '}
            <span className="text-[#38BDF8] font-bold">{safeStoreName}</span> بش تفتح متابعة الأجهزة
            لايف، المبيعات، الورديات، والفواتير.
          </p>
        </div>

        {statusMessage && (
          <div className="slanted-plan-panel mb-8 bg-[#0A1936] px-6 py-4 text-sm text-[#F0F9FF] flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <p className="font-medium text-[#E0F2FE]">{statusMessage}</p>
            <button
              type="button"
              onClick={handleVerifyNow}
              disabled={isVerifying}
              className="slanted-plan-panel inline-flex items-center justify-center gap-2 px-5 py-2 min-h-[38px] bg-[#F59E0B] hover:bg-[#D97706] text-[#050A18] font-bold text-xs sm:text-sm transition-colors cursor-pointer whitespace-nowrap shrink-0"
            >
              {isVerifying ? (
                <Loader2 className="w-4 h-4 animate-spin text-[#050A18]" />
              ) : (
                <RefreshCw className="w-4 h-4 text-[#050A18]" />
              )}
              <span>تأكد من الاشتراك توا</span>
            </button>
          </div>
        )}

        {errorMessage && (
          <div className="slanted-plan-panel mb-8 bg-[#BE123C] px-6 py-3.5 text-sm font-semibold text-[#FFFFFF]">
            {errorMessage}
          </div>
        )}

        {/* 4 Slanted Plans in a Row (Desktop) / Stacked Vertically (Mobile) */}
        <div className="slanted-plan-wrap flex flex-col gap-[4px] lg:flex-row lg:items-stretch lg:gap-0 lg:[&>*:not(:first-child)]:-ms-[10px]">
          {SUBSCRIPTION_PLANS.map((plan) => {
            const isSelected = selectedPlan?.id === plan.id;
            const isFirst = plan.id === '30_days';
            const isBest = Boolean(plan.isBestValue);

            const bgClass = isBest
              ? 'bg-[#F59E0B] hover:bg-[#FBBF24] text-[#050A18]'
              : isFirst
                ? 'bg-[#08152E] hover:bg-[#0D2147] text-[#F0F9FF]'
                : 'bg-[#0D2040] hover:bg-[#132C57] text-[#F0F9FF]';

            const labelColor = isBest ? 'text-[#050A18]' : 'text-[#7DD3FC]';
            const numberColor = isBest ? 'text-[#050A18]' : 'text-[#FFFFFF]';
            const subTextColor = isBest ? 'text-[#050A18]' : 'text-[#CBD5E1]';

            return (
              <button
                key={plan.id}
                type="button"
                disabled={isProcessing && isSelected}
                onClick={() => void handleSelectPlan(plan)}
                className={`slanted-plan-panel min-w-0 text-center flex flex-col items-center justify-between transition-colors cursor-pointer ${
                  isBest
                    ? 'lg:flex-[1.24] px-[26px] py-[24px] lg:py-[28px] lg:-my-1.5'
                    : 'lg:flex-1 px-[22px] py-[20px]'
                } ${bgClass}`}
              >
                <div className="w-full space-y-2">
                  <div className="flex flex-wrap items-center justify-center gap-2">
                    <span className={`text-sm font-bold ${labelColor}`}>{plan.durationLabel}</span>
                    {isBest && (
                      <span
                        dir="ltr"
                        className="slanted-plan-panel bg-[#050A18] text-[#F59E0B] px-3 py-0.5 text-[11px] font-extrabold leading-[1.2]"
                      >
                        BEST VALUE
                      </span>
                    )}
                  </div>

                  <div dir="ltr" className="flex items-baseline justify-center gap-1.5 pt-1">
                    <span
                      className={`font-extrabold tabular-nums leading-[1.2] ${
                        isBest ? 'text-[34px]' : 'text-[30px]'
                      } ${numberColor}`}
                    >
                      {plan.priceAmount}
                    </span>
                    <span className={`text-sm font-bold ${numberColor}`}>د.ل</span>
                  </div>

                  <p className={`text-xs font-semibold leading-[1.4] ${subTextColor}`}>
                    {plan.subText}
                  </p>
                </div>

                <div className="w-full mt-4 pt-3 border-t border-current/20 flex items-center justify-center gap-2">
                  {isProcessing && isSelected && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                  <span className={`text-xs font-bold ${labelColor}`}>{plan.perMonth}</span>
                </div>
              </button>
            );
          })}
        </div>

        <p className="mt-7 text-center text-sm sm:text-base font-bold text-[#E0F2FE]">
          الدفع كاش أو حوالة مصرفية، جدد اشتراكك
        </p>

        <div className="system-divider my-8" />

        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
          <p className="text-xs font-medium text-[#94A3B8]">
            لو جددت اشتراكك خلاص، اضغط على إعادة التحقق بش تدخل طول بدون ما تسجل خروج.
          </p>
          <button
            type="button"
            onClick={handleVerifyNow}
            disabled={isVerifying}
            className="slanted-plan-panel inline-flex items-center gap-2 px-5 py-2 min-h-[38px] bg-[#0B1B38] hover:bg-[#132A52] text-xs font-semibold text-[#F0F9FF] transition-colors cursor-pointer whitespace-nowrap"
          >
            {isVerifying ? (
              <Loader2 className="w-3.5 h-3.5 animate-spin text-[#38BDF8]" />
            ) : (
              <RefreshCw className="w-3.5 h-3.5 text-[#38BDF8]" />
            )}
            <span>إعادة التحقق</span>
          </button>
        </div>
      </main>
    </div>
  );
}
