import { useMemo, useState } from 'react';
import type { SaleRecord } from '../types/dashboard';
import { formatCurrency, isTodayLocal } from '../lib/formatters';

interface DailySummarySectionProps {
  sales: SaleRecord[];
  isLoading: boolean;
}

const DEFAULT_DEVICE_TYPES: string[] = [
  'بلايستيشن 5',
  'بلياردو / سنوكر',
  'كمبيوتر PC',
  'إير هوكي',
  'تنس طاولة',
];

function normalizeDeviceType(
  deviceType: string | null | undefined,
  saleType: string | null | undefined
): string | null {
  const dev = typeof deviceType === 'string' ? deviceType.trim() : '';
  const typ = typeof saleType === 'string' ? saleType.trim() : '';
  const raw = dev || typ;
  if (!raw) return null;

  const cleaned = raw.toLowerCase().replace(/[_-]+/g, ' ').replace(/\s+/g, ' ').trim();

  if (
    cleaned === 'ps4' ||
    cleaned === 'playstation 4' ||
    cleaned === 'بلايستيشن 4' ||
    cleaned === 'بلاي ستيشن 4'
  ) {
    return 'بلايستيشن 4';
  }

  if (
    cleaned === 'ps5' ||
    cleaned === 'playstation' ||
    cleaned === 'playstation 5' ||
    cleaned === 'بلايستيشن 5' ||
    cleaned === 'بلاي ستيشن 5' ||
    cleaned === 'بلايستيشن' ||
    cleaned === 'بلاي ستيشن' ||
    cleaned.includes('ps5') ||
    cleaned.includes('playstation') ||
    cleaned.includes('بلايستيشن') ||
    cleaned.includes('بلاي ستيشن')
  ) {
    return 'بلايستيشن 5';
  }

  if (
    cleaned.includes('pool') ||
    cleaned.includes('billiard') ||
    cleaned.includes('snooker') ||
    cleaned.includes('بلياردو') ||
    cleaned.includes('سنوكر')
  ) {
    return 'بلياردو / سنوكر';
  }

  if (
    cleaned === 'pc' ||
    cleaned === 'computer' ||
    cleaned === 'gaming pc' ||
    cleaned === 'كمبيوتر' ||
    cleaned === 'كمبيوتر pc' ||
    cleaned.includes('كمبيوتر')
  ) {
    return 'كمبيوتر PC';
  }

  if (cleaned.includes('hockey') || cleaned.includes('هوكي')) {
    return 'إير هوكي';
  }

  if (cleaned.includes('tennis') || cleaned.includes('ping') || cleaned.includes('تنس')) {
    return 'تنس طاولة';
  }

  if (
    cleaned === 'canteen' ||
    cleaned === 'cafeteria' ||
    cleaned === 'buffet' ||
    cleaned === 'كانتين' ||
    cleaned === 'بوفية' ||
    cleaned === 'مقصف'
  ) {
    return 'canteen';
  }

  // Keep Arabic as is; normalize pure ASCII to lowercase trimmed
  return /[\u0600-\u06FF]/.test(raw) ? raw.trim() : cleaned;
}

export function DailySummarySection({ sales, isLoading }: DailySummarySectionProps) {
  const [breakdownScope, setBreakdownScope] = useState<'all' | 'today'>('all');

  const summary = useMemo(() => {
    const todayCompletedSales = sales.filter((sale) => {
      const amt = Number(sale.total);
      return Number.isFinite(amt) && amt > 0 && isTodayLocal(sale.created_at);
    });

    let totalToday = 0;
    let gamesTotal = 0;
    let productsTotal = 0;

    for (const sale of todayCompletedSales) {
      const amount = Number(sale.total);
      totalToday += amount;

      const saleType = String(sale.type || '').trim().toLowerCase();
      const norm = normalizeDeviceType(sale.device_type, sale.type);
      if (saleType === 'product' || saleType === 'food' || norm === 'canteen') {
        productsTotal += amount;
      } else {
        gamesTotal += amount;
      }
    }

    const breakdownSource =
      breakdownScope === 'today'
        ? todayCompletedSales
        : sales.filter((sale) => {
            const amt = Number(sale.total);
            return Number.isFinite(amt) && amt > 0;
          });

    const statsMap = new Map<string, { total: number; count: number }>();
    for (const key of DEFAULT_DEVICE_TYPES) {
      statsMap.set(key, { total: 0, count: 0 });
    }

    let breakdownGrandTotal = 0;

    for (const sale of breakdownSource) {
      const amount = Number(sale.total);
      if (!Number.isFinite(amount) || amount <= 0) continue;

      breakdownGrandTotal += amount;
      const groupKey = normalizeDeviceType(sale.device_type, sale.type) || 'أخرى';
      const current = statsMap.get(groupKey) ?? { total: 0, count: 0 };
      statsMap.set(groupKey, {
        total: current.total + amount,
        count: current.count + 1,
      });
    }

    const deviceRows = Array.from(statsMap.entries()).map(([label, stats]) => ({
      label,
      total: stats.total,
      count: stats.count,
    }));

    return {
      totalToday,
      gamesTotal,
      productsTotal,
      todayCount: todayCompletedSales.length,
      breakdownCount: breakdownSource.length,
      breakdownGrandTotal,
      deviceRows,
    };
  }, [sales, breakdownScope]);

  if (isLoading) {
    return (
      <section aria-label="ملخص اليوم" className="space-y-4">
        <div className="flex flex-col gap-[4px] md:flex-row md:gap-0 md:[&>*:not(:first-child)]:-ms-[21px]">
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

      {/* Style 4 Diagonal Slanted Panels */}
      <div className="flex flex-col gap-[4px] md:flex-row md:gap-0 md:[&>*:not(:first-child)]:-ms-[21px]">
        <div className="slanted-summary-panel md:flex-1 min-w-0 bg-[#111827] pt-[18px] pb-[22px] px-[30px] flex flex-col items-center justify-center text-center">
          <p className="text-[12px] font-semibold text-[#9CA3AF]">إجمالي اليوم</p>
          <p
            dir="ltr"
            className="mt-1 text-[26px] font-extrabold text-[#FFFFFF] leading-[1.2] tabular-nums"
          >
            {formatCurrency(summary.totalToday)}
          </p>
        </div>

        <div className="slanted-summary-panel md:flex-1 min-w-0 bg-[#1F2937] pt-[18px] pb-[22px] px-[30px] flex flex-col items-center justify-center text-center">
          <p className="text-[12px] font-semibold text-[#9CA3AF]">إجمالي الألعاب</p>
          <p
            dir="ltr"
            className="mt-1 text-[26px] font-extrabold text-[#F59E0B] leading-[1.2] tabular-nums"
          >
            {formatCurrency(summary.gamesTotal)}
          </p>
        </div>

        <div className="slanted-summary-panel md:flex-1 min-w-0 bg-[#F59E0B] pt-[18px] pb-[22px] px-[30px] flex flex-col items-center justify-center text-center">
          <p className="text-[12px] font-semibold text-[#111827]">إجمالي المنتجات والمشروبات</p>
          <p
            dir="ltr"
            className="mt-1 text-[26px] font-extrabold text-[#111827] leading-[1.2] tabular-nums"
          >
            {formatCurrency(summary.productsTotal)}
          </p>
        </div>
      </div>

      {/* Breakdown by normalized device_type from sales (SUM(total) & COUNT(*) FILTER (WHERE total > 0)) */}
      <div className="rounded-[6px] border border-[#E5E7EB] bg-[#FFFFFF] p-5">
        <div className="flex flex-wrap items-center justify-between gap-3 pb-3 mb-4 border-b border-[#E5E7EB]">
          <div>
            <h3 className="text-sm font-bold text-[#111827] leading-[1.2]">
              تفصيل الدخل حسب نوع الجهاز
            </h3>
            <p className="text-xs font-medium text-[#6B7280] tabular-nums mt-0.5">
              {summary.breakdownCount} عملية مكتملة
            </p>
          </div>

          <div className="inline-flex items-center gap-1 p-1 rounded-[6px] bg-[#F9FAFB] border border-[#E5E7EB]">
            <button
              type="button"
              onClick={() => setBreakdownScope('all')}
              className={`px-3 py-1 text-xs font-semibold rounded-[4px] transition-colors cursor-pointer ${
                breakdownScope === 'all'
                  ? 'bg-[#111827] text-[#FFFFFF]'
                  : 'text-[#4B5563] hover:text-[#111827]'
              }`}
            >
              الكل
            </button>
            <button
              type="button"
              onClick={() => setBreakdownScope('today')}
              className={`px-3 py-1 text-xs font-semibold rounded-[4px] transition-colors cursor-pointer ${
                breakdownScope === 'today'
                  ? 'bg-[#111827] text-[#FFFFFF]'
                  : 'text-[#4B5563] hover:text-[#111827]'
              }`}
            >
              اليوم
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-5">
          {summary.deviceRows.map((item) => {
            const sharePercent =
              summary.breakdownGrandTotal > 0
                ? Math.min(100, (item.total / summary.breakdownGrandTotal) * 100)
                : 0;

            return (
              <div
                key={item.label}
                className="flex flex-col justify-between pb-3 sm:pb-0 border-b sm:border-b-0 border-[#E5E7EB] last:border-b-0"
              >
                <div className="flex items-baseline justify-between gap-2">
                  <div className="min-w-0">
                    <span className="text-xs font-semibold text-[#111827] block truncate">
                      {item.label}
                    </span>
                    <span className="text-[11px] font-medium text-[#6B7280] tabular-nums">
                      {item.count} عملية
                    </span>
                  </div>
                  <span
                    dir="ltr"
                    className="text-sm font-bold text-[#111827] tabular-nums shrink-0"
                  >
                    {formatCurrency(item.total)}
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
