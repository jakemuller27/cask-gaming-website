import { useState } from 'react';
import { Check, CreditCard, Loader2, LogOut, RefreshCw } from 'lucide-react';
import { supabase } from '../lib/supabase';
import { formatDateOnly } from '../lib/formatters';
import { sanitizeLicenseKey, sanitizeSafeUrl, sanitizeStoreName, sanitizeText } from '../lib/sanitize';
import type { PlanOption } from '../types/dashboard';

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

const SUBSCRIPTION_PLANS: PlanOption[] = [
  {
    id: '30_days',
    label: '30 يوم',
    durationDays: 30,
    audience: 'باقة شهرية مرنة',
    price: '29 د.ل',
    billingNote: 'تجدد كل 30 يوم',
    features: [
      'متابعة الأجهزة والوقت المتبقي لايف',
      'سجل المبيعات الفوري وملخص الدخل اليومي',
      'متابعة حضور وانصراف الموظفين والورديات',
      'تحميل ومشاركة الفواتير بصيغة PDF',
    ],
  },
  {
    id: '90_days',
    label: '90 يوم',
    durationDays: 90,
    audience: 'الأفضل للصالات النشطة',
    price: '75 د.ل',
    billingNote: 'وفر 14% · صلاحية 90 يوم كاملة',
    recommended: true,
    features: [
      'كل مميزات باقة الـ 30 يوم',
      'تحديث لحظي بدون ريفرش على الموبايل والكمبيوتر',
      'مشاركة سريعة للفواتير عبر واتساب والهاتف',
      'أولوية في الدعم وتجديد المفتاح',
    ],
  },
  {
    id: '1_year',
    label: 'سنة كاملة',
    durationDays: 365,
    audience: 'للصالات الكبيرة والمستقرة',
    price: '249 د.ل',
    billingNote: 'وفر 28% · ترخيص سنوي 365 يوم',
    features: [
      'سنة كاملة متواصلة بدون انقطاع',
      'متابعة من التابلت والموبايل والكمبيوتر في أي وقت',
      'أرشيف كامل للورديات والفواتير اليومية',
      'أقل تكلفة شهرية لصاحب الصالة',
    ],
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
  const [selectedPlan, setSelectedPlan] = useState<PlanOption | null>(null);
  const [isProcessing, setIsProcessing] = useState(false);
  const [isVerifying, setIsVerifying] = useState(false);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const safeStoreName = sanitizeStoreName(storeName);
  const safeLogo = sanitizeSafeUrl(logoUrl) || BRAND_LOGO;

  const handleSelectPlan = async (plan: PlanOption) => {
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
        `اخترت باقة ${plan.label} (${plan.price}). كمل الدفع مع إدارة نظام البشتي باسم المحل "${safeStoreName}"، وبعدها اضغط على "تأكد من الاشتراك توا".`
      );
    } catch {
      setStatusMessage(
        `اخترت باقة ${plan.label} (${plan.price}). كمل الدفع مع إدارة نظام البشتي باسم المحل "${safeStoreName}"، وبعدها اضغط على "تأكد من الاشتراك توا".`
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
    } catch (err) {
      setErrorMessage(
        err instanceof Error ? err.message : 'الاشتراك مازال مش مفعل أو منتهي الصلاحية.'
      );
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
    <div className="min-h-screen bg-[#F6F6FA] text-[#2E2D3D]">
      <header className="border-b border-[#E2E2E8] bg-[#FFFFFF]">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <img
              src={safeLogo}
              alt={safeStoreName}
              referrerPolicy="no-referrer"
              className="w-10 h-10 rounded-[12px] object-cover bg-[#292637] ring-1 ring-[#DFDFE6] shrink-0"
            />
            <span className="font-bold text-base text-[#2E2D3D] truncate whitespace-nowrap">
              {safeStoreName}
            </span>
          </div>

          <button
            type="button"
            onClick={onSignOut}
            className="inline-flex items-center gap-2 px-5 py-2 min-h-[38px] rounded-[16px] border-2 border-[#DA0000] bg-transparent hover:bg-[#DA0000] text-xs sm:text-sm font-semibold text-[#DA0000] hover:text-[#FFFFFF] transition-colors cursor-pointer whitespace-nowrap shrink-0"
          >
            <LogOut className="w-4 h-4" />
            <span>بدّل المحل</span>
          </button>
        </div>
      </header>

      <main className="max-w-6xl mx-auto px-4 sm:px-6 py-10 sm:py-14">
        <div className="max-w-2xl mb-10">
          <div
            role="alert"
            className="mb-4 rounded-[7px] border border-[#F3C9C9] bg-[#FDEEEE] px-4 py-3 text-sm font-semibold text-[#B50000]"
          >
            {blockedMessage}
          </div>
          <h1 className="text-3xl sm:text-4xl font-extrabold tracking-[-0.025em] text-[#2E2D3D] text-balance leading-[1.15]">
            فعّل اشتراك لوحة التحكم لصالتك
          </h1>
          <p className="mt-3 text-base text-[#555459] leading-[1.5]">
            اختار باقة 30 يوم أو 90 يوم أو سنة كاملة لمحل{' '}
            <span className="text-[#2E2D3D] font-bold">{safeStoreName}</span> بش تفتح متابعة الأجهزة
            لايف، المبيعات، الورديات، والفواتير.
          </p>
        </div>

        {statusMessage && (
          <div className="mb-8 rounded-[16px] border border-[#DFDFE6] bg-[#FFFFFF] p-5 text-sm text-[#2E2D3D] shadow-[0_2px_12px_rgba(46,45,61,0.08)] flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <p className="leading-relaxed font-medium text-[#555459]">{statusMessage}</p>
            <button
              type="button"
              onClick={handleVerifyNow}
              disabled={isVerifying}
              className="inline-flex items-center justify-center gap-2 px-5 py-2.5 min-h-[42px] rounded-[16px] border-2 border-[#DA0000] bg-[#DA0000] text-[#FFFFFF] font-semibold text-sm hover:bg-[#F40000] hover:border-[#F40000] transition-colors cursor-pointer whitespace-nowrap shrink-0"
            >
              {isVerifying ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <RefreshCw className="w-4 h-4" />
              )}
              <span>تأكد من الاشتراك توا</span>
            </button>
          </div>
        )}

        {errorMessage && (
          <div className="mb-8 rounded-[7px] border border-[#F3C9C9] bg-[#FDEEEE] p-4 text-sm text-[#B50000]">
            {errorMessage}
          </div>
        )}

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 items-stretch">
          {SUBSCRIPTION_PLANS.map((plan) => {
            const isSelected = selectedPlan?.id === plan.id;
            return (
              <div
                key={plan.id}
                className={`relative rounded-[16px] border p-6 sm:p-7 flex flex-col justify-between transition-all ${
                  plan.recommended
                    ? 'bg-[#292637] border-[#292637] text-[#FFFFFF] shadow-[0_15px_30px_rgba(31,28,72,0.2)]'
                    : 'bg-[#FFFFFF] border-[#DFDFE6] text-[#2E2D3D] shadow-[0_2px_12px_rgba(46,45,61,0.06)]'
                }`}
              >
                {plan.recommended && (
                  <span className="absolute -top-[1px] left-5 bg-[#9078FF] text-[#FFFFFF] px-3.5 py-1 rounded-b-[8px] text-[11px] font-bold tracking-[0.05em]">
                    الأكثر توفيراً
                  </span>
                )}

                <div>
                  <div className="mb-1.5">
                    <h2
                      className={`text-xl font-bold tracking-[-0.02em] ${
                        plan.recommended ? 'text-[#FFFFFF]' : 'text-[#2E2D3D]'
                      }`}
                    >
                      {plan.label}
                    </h2>
                  </div>
                  <p
                    className={`text-sm mb-6 ${
                      plan.recommended ? 'text-[#B4B0C0]' : 'text-[#696678]'
                    }`}
                  >
                    {plan.audience}
                  </p>

                  <div
                    className={`pb-5 mb-5 border-b ${
                      plan.recommended ? 'border-white/12' : 'border-[#E2E2E8]'
                    }`}
                  >
                    <div className="flex items-baseline gap-2">
                      <span
                        dir="ltr"
                        className={`text-3xl sm:text-4xl font-extrabold tracking-tight tabular-nums ${
                          plan.recommended ? 'text-[#FFFFFF]' : 'text-[#2E2D3D]'
                        }`}
                      >
                        {plan.price}
                      </span>
                      <span
                        className={`text-xs ${
                          plan.recommended ? 'text-[#B4B0C0]' : 'text-[#696678]'
                        }`}
                      >
                        / {plan.durationDays} يوم
                      </span>
                    </div>
                    <p
                      className={`mt-1.5 text-xs ${
                        plan.recommended ? 'text-[#B4B0C0]' : 'text-[#696678]'
                      }`}
                    >
                      {plan.billingNote}
                    </p>
                  </div>

                  <ul className="space-y-3 mb-8">
                    {plan.features.map((feat) => (
                      <li
                        key={feat}
                        className={`flex items-start gap-2.5 text-sm leading-[1.5] ${
                          plan.recommended ? 'text-[#DFDFE6]' : 'text-[#555459]'
                        }`}
                      >
                        <Check
                          className={`w-4 h-4 shrink-0 mt-0.5 ${
                            plan.recommended ? 'text-[#16FF9E]' : 'text-[#DA0000]'
                          }`}
                        />
                        <span>{feat}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                <button
                  type="button"
                  disabled={isProcessing && isSelected}
                  onClick={() => handleSelectPlan(plan)}
                  className={`w-full min-h-[46px] inline-flex items-center justify-center gap-2 rounded-[16px] border-2 px-6 py-2.5 text-sm font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                    plan.recommended
                      ? 'border-[#DA0000] bg-[#DA0000] text-[#FFFFFF] hover:bg-[#F40000] hover:border-[#F40000] active:bg-[#B20000]'
                      : 'border-[#DA0000] bg-transparent text-[#DA0000] hover:bg-[#DA0000] hover:text-[#FFFFFF] active:bg-[#B20000]'
                  }`}
                >
                  {isProcessing && isSelected ? (
                    <Loader2 className="w-4 h-4 animate-spin" />
                  ) : (
                    <CreditCard className="w-4 h-4" />
                  )}
                  <span>اختار باقة {plan.label}</span>
                </button>
              </div>
            );
          })}
        </div>

        <div className="mt-10 pt-6 border-t border-[#DFDFE6] flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
          <p className="text-xs text-[#696678]">
            لو جددت اشتراكك خلاص، اضغط على إعادة التحقق بش تدخل طول بدون ما تسجل خروج.
          </p>
          <button
            type="button"
            onClick={handleVerifyNow}
            disabled={isVerifying}
            className="inline-flex items-center gap-2 px-5 py-2 min-h-[38px] rounded-[16px] border-2 border-[#DA0000] bg-transparent hover:bg-[#DA0000] text-xs font-semibold text-[#DA0000] hover:text-[#FFFFFF] transition-colors cursor-pointer whitespace-nowrap"
          >
            {isVerifying ? (
              <Loader2 className="w-3.5 h-3.5 animate-spin" />
            ) : (
              <RefreshCw className="w-3.5 h-3.5" />
            )}
            <span>إعادة التحقق</span>
          </button>
        </div>
      </main>
    </div>
  );
}
