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
    <div className="min-h-screen bg-[#F9FAFB] text-[#111827]">
      <header className="border-b border-[#E5E7EB] bg-[#FFFFFF]">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <img
              src={safeLogo}
              alt={safeStoreName}
              referrerPolicy="no-referrer"
              className="w-9 h-9 rounded-[6px] object-cover bg-[#111827] border border-[#E5E7EB] shrink-0"
            />
            <span className="font-bold text-base text-[#111827] truncate whitespace-nowrap">
              {safeStoreName}
            </span>
          </div>

          <button
            type="button"
            onClick={onSignOut}
            className="inline-flex items-center gap-2 px-4 py-2 min-h-[38px] rounded-[6px] border border-[#D1D5DB] bg-[#FFFFFF] hover:border-[#111827] text-xs sm:text-sm font-semibold text-[#111827] transition-colors cursor-pointer whitespace-nowrap shrink-0"
          >
            <LogOut className="w-4 h-4 text-[#F59E0B]" />
            <span>بدّل المحل</span>
          </button>
        </div>
      </header>

      <main className="max-w-6xl mx-auto px-4 sm:px-6 py-10 sm:py-14">
        <div className="max-w-2xl mb-10">
          <div
            role="alert"
            className="mb-4 rounded-[6px] border border-red-200 bg-red-50 px-4 py-3 text-sm font-semibold text-red-700"
          >
            {blockedMessage}
          </div>
          <h1 className="text-3xl sm:text-4xl font-extrabold text-[#111827] text-balance">
            فعّل اشتراك لوحة التحكم لصالتك
          </h1>
          <p className="mt-3 text-base text-[#4B5563]">
            اختار باقة 30 يوم أو 90 يوم أو سنة كاملة لمحل{' '}
            <span className="text-[#111827] font-bold">{safeStoreName}</span> بش تفتح متابعة الأجهزة
            لايف، المبيعات، الورديات، والفواتير.
          </p>
        </div>

        {statusMessage && (
          <div className="mb-8 rounded-[6px] border border-[#F59E0B] bg-[#FFFBEB] p-5 text-sm text-[#111827] flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <p className="font-medium text-[#111827]">{statusMessage}</p>
            <button
              type="button"
              onClick={handleVerifyNow}
              disabled={isVerifying}
              className="inline-flex items-center justify-center gap-2 px-5 py-2.5 min-h-[40px] rounded-[6px] bg-[#111827] text-[#FFFFFF] font-semibold text-sm hover:bg-[#1F2937] transition-colors cursor-pointer whitespace-nowrap shrink-0"
            >
              {isVerifying ? (
                <Loader2 className="w-4 h-4 animate-spin text-[#F59E0B]" />
              ) : (
                <RefreshCw className="w-4 h-4 text-[#F59E0B]" />
              )}
              <span>تأكد من الاشتراك توا</span>
            </button>
          </div>
        )}

        {errorMessage && (
          <div className="mb-8 rounded-[6px] border border-red-200 bg-red-50 p-4 text-sm text-red-700">
            {errorMessage}
          </div>
        )}

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 items-stretch">
          {SUBSCRIPTION_PLANS.map((plan) => {
            const isSelected = selectedPlan?.id === plan.id;
            return (
              <div
                key={plan.id}
                className={`relative rounded-[6px] border p-6 flex flex-col justify-between transition-colors ${
                  plan.recommended
                    ? 'bg-[#111827] border-[#111827] text-[#FFFFFF]'
                    : 'bg-[#FFFFFF] border-[#E5E7EB] text-[#111827]'
                }`}
              >
                <div>
                  <div className="flex items-baseline justify-between gap-2 mb-1.5">
                    <h2
                      className={`text-xl font-bold ${
                        plan.recommended ? 'text-[#FFFFFF]' : 'text-[#111827]'
                      }`}
                    >
                      {plan.label}
                    </h2>
                    {plan.recommended && (
                      <span className="text-xs font-bold text-[#F59E0B]">الأكثر توفيراً</span>
                    )}
                  </div>
                  <p
                    className={`text-sm mb-6 ${
                      plan.recommended ? 'text-[#9CA3AF]' : 'text-[#6B7280]'
                    }`}
                  >
                    {plan.audience}
                  </p>

                  <div
                    className={`pb-5 mb-5 border-b ${
                      plan.recommended ? 'border-[#374151]' : 'border-[#E5E7EB]'
                    }`}
                  >
                    <div className="flex items-baseline gap-2">
                      <span
                        dir="ltr"
                        className={`text-3xl font-extrabold tabular-nums ${
                          plan.recommended ? 'text-[#F59E0B]' : 'text-[#111827]'
                        }`}
                      >
                        {plan.price}
                      </span>
                      <span
                        className={`text-xs ${
                          plan.recommended ? 'text-[#9CA3AF]' : 'text-[#6B7280]'
                        }`}
                      >
                        / {plan.durationDays} يوم
                      </span>
                    </div>
                    <p
                      className={`mt-1.5 text-xs ${
                        plan.recommended ? 'text-[#9CA3AF]' : 'text-[#6B7280]'
                      }`}
                    >
                      {plan.billingNote}
                    </p>
                  </div>

                  <ul className="space-y-3 mb-8">
                    {plan.features.map((feat) => (
                      <li
                        key={feat}
                        className={`flex items-start gap-2.5 text-sm ${
                          plan.recommended ? 'text-[#E5E7EB]' : 'text-[#4B5563]'
                        }`}
                      >
                        <Check
                          className={`w-4 h-4 shrink-0 mt-0.5 ${
                            plan.recommended ? 'text-[#22C55E]' : 'text-[#111827]'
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
                  className={`w-full min-h-[44px] inline-flex items-center justify-center gap-2 rounded-[6px] px-5 py-2.5 text-sm font-bold transition-colors cursor-pointer whitespace-nowrap ${
                    plan.recommended
                      ? 'bg-[#F59E0B] text-[#111827] hover:bg-[#D97706]'
                      : 'bg-[#111827] text-[#FFFFFF] hover:bg-[#1F2937]'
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

        <div className="mt-10 pt-6 border-t border-[#E5E7EB] flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
          <p className="text-xs text-[#6B7280]">
            لو جددت اشتراكك خلاص، اضغط على إعادة التحقق بش تدخل طول بدون ما تسجل خروج.
          </p>
          <button
            type="button"
            onClick={handleVerifyNow}
            disabled={isVerifying}
            className="inline-flex items-center gap-2 px-4 py-2 min-h-[38px] rounded-[6px] border border-[#D1D5DB] bg-[#FFFFFF] hover:border-[#111827] text-xs font-semibold text-[#111827] transition-colors cursor-pointer whitespace-nowrap"
          >
            {isVerifying ? (
              <Loader2 className="w-3.5 h-3.5 animate-spin text-[#F59E0B]" />
            ) : (
              <RefreshCw className="w-3.5 h-3.5 text-[#F59E0B]" />
            )}
            <span>إعادة التحقق</span>
          </button>
        </div>
      </main>
    </div>
  );
}
