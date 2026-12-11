import { useMemo } from 'react';
import type { SaleRecord } from '../types/dashboard';
import { formatCurrency, isTodayLocal } from '../lib/formatters';

interface DailySummarySectionProps {
  sales: SaleRecord[];
  isLoading: boolean;
}

const DEVICE_TYPES: Array<{ key: string; label: string }> = [
  { key: 'PS5', label: 'بلاي ستيشن 5' },
  { key: 'PC', label: 'كمبيوتر PC' },
  { key: 'Pool', label: 'بلياردو' },
  { key: 'Air Hockey', label: 'إير هوكي' },
  { key: 'Table Tennis', label: 'تنس طاولة' },
];

function normalizeDeviceType(raw: string | null | undefined): string | null {
  if (!raw) return null;
  const cleaned = raw.trim().toLowerCase().replace(/[_-]+/g, ' ');
  if (cleaned === 'ps5' || cleaned === 'playstation 5' || cleaned === 'بلاي ستيشن 5') return 'PS5';
  if (cleaned === 'pc' || cleaned === 'computer' || cleaned === 'كمبيوتر') return 'PC';
  if (cleaned === 'pool' || cleaned === 'billiards' || cleaned === 'بلياردو') return 'Pool';
  if (cleaned === 'air hockey' || cleaned === 'airhockey' || cleaned === 'إير هوكي') {
    return 'Air Hockey';
  }
  if (cleaned === 'table tennis' || cleaned === 'ping pong' || cleaned === 'تنس طاولة') {
    return 'Table Tennis';
  }
  return raw.trim();
}

export function DailySummarySection({ sales, isLoading }: DailySummarySectionProps) {
  const summary = useMemo(() => {
    const todaySales = sales.filter((sale) => isTodayLocal(sale.created_at));

    let totalToday = 0;
    let gamesTotal = 0;
    let productsTotal = 0;

    const byDeviceType: Record<string, number> = {
      PS5: 0,
      PC: 0,
      Pool: 0,
      'Air Hockey': 0,
      'Table Tennis': 0,
    };

    for (const sale of todaySales) {
      const amount = Number(sale.total) || 0;
      totalToday += amount;

      const saleType = String(sale.type || '').toLowerCase();
      if (saleType === 'game') {
        gamesTotal += amount;
      } else if (saleType === 'product' || saleType === 'food') {
        productsTotal += amount;
      }

      const normalizedDevice = normalizeDeviceType(sale.device_type);
      if (normalizedDevice && normalizedDevice in byDeviceType) {
        byDeviceType[normalizedDevice] += amount;
      }
    }

    return {
      totalToday,
      gamesTotal,
      productsTotal,
      todayCount: todaySales.length,
      byDeviceType,
    };
  }, [sales]);

  if (isLoading) {
    return (
      <section aria-label="ملخص اليوم" className="space-y-4">
        <div className="flex flex-col gap-[2px] md:flex-row md:gap-0 md:[&>*:not(:first-child)]:-ms-[10px]">
          {[1, 2, 3].map((idx) => (
            <div
              key={idx}
              className="slanted-summary-panel md:flex-1 h-24 bg-[#E5E7EB] animate-pulse"
            />
          ))}
        </div>
        <div className="h-24 rounded-[6px] bg-[#E5E7EB] animate-pulse" />
      </section>
    );
  }

  return (
    <section aria-label="ملخص اليوم" className="space-y-4">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <h2 className="text-xl font-bold text-[#111827] leading-[1.2]">ملخص دخل اليوم</h2>
        <span className="text-xs font-medium text-[#6B7280] tabular-nums">
          اليوم · {summary.todayCount} عملية بيع
        </span>
      </div>

      {/* Style 4 Diagonal Slanted HUD Strip: 3 touching panels with 2px gap on desktop, stacked on mobile */}
      <div className="flex flex-col gap-[2px] md:flex-row md:gap-0 md:[&>*:not(:first-child)]:-ms-[10px]">
        <div className="slanted-summary-panel md:flex-1 min-w-0 bg-[#111827] py-[16px] px-[20px]">
          <p className="text-[12px] font-semibold text-[#9CA3AF]">إجمالي اليوم</p>
          <p
            dir="ltr"
            className="mt-1.5 text-[26px] font-extrabold text-[#FFFFFF] leading-[1.2] tabular-nums text-right"
          >
            {formatCurrency(summary.totalToday)}
          </p>
          <p className="mt-1.5 text-xs font-normal text-[#9CA3AF]">
            كل مبيعات الألعاب والمشروبات والأصناف
          </p>
        </div>

        <div className="slanted-summary-panel md:flex-1 min-w-0 bg-[#1F2937] py-[16px] px-[20px]">
          <p className="text-[12px] font-semibold text-[#9CA3AF]">إجمالي الألعاب</p>
          <p
            dir="ltr"
            className="mt-1.5 text-[26px] font-extrabold text-[#F59E0B] leading-[1.2] tabular-nums text-right"
          >
            {formatCurrency(summary.gamesTotal)}
          </p>
          <p className="mt-1.5 text-xs font-normal text-[#9CA3AF]">
            دخل الأجهزة والطاولات اليوم
          </p>
        </div>

        <div className="slanted-summary-panel md:flex-1 min-w-0 bg-[#F59E0B] py-[16px] px-[20px]">
          <p className="text-[12px] font-semibold text-[#111827]">إجمالي المنتجات والمشروبات</p>
          <p
            dir="ltr"
            className="mt-1.5 text-[26px] font-extrabold text-[#111827] leading-[1.2] tabular-nums text-right"
          >
            {formatCurrency(summary.productsTotal)}
          </p>
          <p className="mt-1.5 text-xs font-medium text-[#111827]/80">قهوة ومشروبات وسناكس</p>
        </div>
      </div>

      {/* Breakdown by device_type */}
      <div className="rounded-[6px] border border-[#E5E7EB] bg-[#FFFFFF] p-5">
        <div className="flex items-baseline justify-between gap-2 pb-3 mb-4 border-b border-[#E5E7EB]">
          <h3 className="text-sm font-bold text-[#111827] leading-[1.2]">
            تفصيل الدخل حسب نوع الجهاز
          </h3>
          <span className="text-xs font-medium text-[#6B7280]">حساب اليوم</span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-5">
          {DEVICE_TYPES.map((item) => {
            const amount = summary.byDeviceType[item.key] ?? 0;
            const sharePercent =
              summary.totalToday > 0 ? Math.min(100, (amount / summary.totalToday) * 100) : 0;

            return (
              <div
                key={item.key}
                className="flex flex-col justify-between pb-3 sm:pb-0 border-b sm:border-b-0 border-[#E5E7EB] last:border-b-0"
              >
                <div className="flex items-baseline justify-between gap-2">
                  <span className="text-xs font-semibold text-[#4B5563]">{item.label}</span>
                  <span
                    dir="ltr"
                    className="text-sm font-bold text-[#111827] tabular-nums"
                  >
                    {formatCurrency(amount)}
                  </span>
                </div>
                <div className="mt-2.5 h-1.5 w-full bg-[#F3F4F6] overflow-hidden">
                  <div
                    className="h-full bg-[#F59E0B] transition-all duration-300"
                    style={{ width: `${sharePercent}%` }}
                  />
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
