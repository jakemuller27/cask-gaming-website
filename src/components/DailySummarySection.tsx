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
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {[1, 2, 3].map((idx) => (
            <div key={idx} className="h-28 rounded-[16px] bg-[#E2E2E8] animate-pulse p-5" />
          ))}
        </div>
        <div className="h-24 rounded-[16px] bg-[#E2E2E8] animate-pulse p-5" />
      </section>
    );
  }

  return (
    <section aria-label="ملخص اليوم" className="space-y-4">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <h2 className="text-xl font-bold tracking-[-0.02em] text-[#2E2D3D]">ملخص دخل اليوم</h2>
        <span className="text-xs font-medium text-[#696678] tabular-nums">
          اليوم · {summary.todayCount} عملية بيع
        </span>
      </div>

      {/* SENET KPI Cards: 1 column phone, 2 tablet, 3 PC */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
        <div className="rounded-[16px] bg-[#292637] text-[#FFFFFF] p-6 border border-[#292637] shadow-[0_4px_24px_rgba(46,45,61,0.12)]">
          <p className="text-xs font-semibold text-[#B4B0C0]">إجمالي اليوم</p>
          <p
            dir="ltr"
            className="mt-2 text-3xl font-extrabold text-[#FFFFFF] font-mono tabular-nums text-right"
          >
            {formatCurrency(summary.totalToday)}
          </p>
          <p className="mt-2 text-xs text-[#B4B0C0]">كل مبيعات الألعاب والمشروبات والأصناف</p>
        </div>

        <div className="rounded-[16px] border border-[#DFDFE6] bg-[#FFFFFF] p-6 shadow-[0_2px_12px_rgba(46,45,61,0.06)]">
          <p className="text-xs font-semibold text-[#696678]">إجمالي الألعاب</p>
          <p
            dir="ltr"
            className="mt-2 text-3xl font-extrabold text-[#2E2D3D] font-mono tabular-nums text-right"
          >
            {formatCurrency(summary.gamesTotal)}
          </p>
          <p className="mt-2 text-xs text-[#696678]">دخل الأجهزة والطاولات اليوم</p>
        </div>

        <div className="rounded-[16px] border border-[#DFDFE6] bg-[#FFFFFF] p-6 shadow-[0_2px_12px_rgba(46,45,61,0.06)] md:col-span-2 lg:col-span-1">
          <p className="text-xs font-semibold text-[#696678]">إجمالي المنتجات والمشروبات</p>
          <p
            dir="ltr"
            className="mt-2 text-3xl font-extrabold text-[#2E2D3D] font-mono tabular-nums text-right"
          >
            {formatCurrency(summary.productsTotal)}
          </p>
          <p className="mt-2 text-xs text-[#696678]">قهوة ومشروبات وسناكس</p>
        </div>
      </div>

      {/* Breakdown by device_type */}
      <div className="rounded-[16px] border border-[#DFDFE6] bg-[#FFFFFF] p-6 shadow-[0_2px_12px_rgba(46,45,61,0.06)]">
        <div className="flex items-baseline justify-between gap-2 pb-3.5 mb-4 border-b border-[#E2E2E8]">
          <h3 className="text-sm font-bold text-[#2E2D3D]">تفصيل الدخل حسب نوع الجهاز</h3>
          <span className="text-xs text-[#696678]">حساب اليوم</span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-5">
          {DEVICE_TYPES.map((item) => {
            const amount = summary.byDeviceType[item.key] ?? 0;
            const sharePercent =
              summary.totalToday > 0 ? Math.min(100, (amount / summary.totalToday) * 100) : 0;

            return (
              <div
                key={item.key}
                className="flex flex-col justify-between pb-3 sm:pb-0 border-b sm:border-b-0 border-[#E2E2E8] last:border-b-0"
              >
                <div className="flex items-baseline justify-between gap-2">
                  <span className="text-xs font-semibold text-[#555459]">{item.label}</span>
                  <span
                    dir="ltr"
                    className="text-sm font-bold text-[#2E2D3D] font-mono tabular-nums"
                  >
                    {formatCurrency(amount)}
                  </span>
                </div>
                <div className="mt-2.5 h-1.5 w-full rounded-full bg-[#F5F5FA] overflow-hidden">
                  <div
                    className="h-full rounded-full bg-[#DA0000] transition-all duration-300"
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
