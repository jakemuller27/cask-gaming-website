import { ReceiptText } from 'lucide-react';
import type { SaleRecord } from '../types/dashboard';
import { formatCurrency, formatDateTime } from '../lib/formatters';
import { sanitizeEmployeeName, sanitizeItemName, sanitizeText } from '../lib/sanitize';

interface LiveSalesSectionProps {
  sales: SaleRecord[];
  isLoading: boolean;
  error: string | null;
}

function getArabicSaleType(type: string | null | undefined): string {
  const s = sanitizeText(type, 40).toLowerCase();
  if (s === 'game') return 'لعب';
  if (s === 'product') return 'منتج';
  if (s === 'food') return 'مشروبات/أكل';
  return sanitizeText(type, 40) || 'بيع';
}

export function LiveSalesSection({ sales, isLoading, error }: LiveSalesSectionProps) {
  if (isLoading) {
    return (
      <section aria-label="حركة المبيعات لايف" className="space-y-4">
        <div className="h-7 w-44 bg-[#120A2C]/80 animate-pulse" />
        <div className="h-64 bg-[#0C081F]/80 border border-[#BAE6FD]/25 animate-pulse" />
      </section>
    );
  }

  return (
    <section aria-label="حركة المبيعات لايف" className="space-y-5">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <div className="flex items-center gap-2.5">
          <span className="system-diamond-mark" aria-hidden="true" />
          <h2 className="text-lg sm:text-xl font-bold text-[#FFFFFF] system-title-glow leading-[1.2]">
            حركة المبيعات لايف
          </h2>
        </div>
        <span className="text-xs font-medium text-[#BAE6FD] tabular-nums">
          الأحدث فوق · {sales.length} عملية في الوردية
        </span>
      </div>

      {error && (
        <div className="system-window-danger p-4 text-sm text-[#FECDD3]">
          {sanitizeText(error, 200)}
        </div>
      )}

      <div className="system-window my-2 p-3 sm:p-4 space-y-3">
        <div className="system-status-plaque px-4 py-2.5 flex items-center justify-between gap-2">
          <div className="flex items-center gap-2.5">
            <span className="system-crest-icon" aria-hidden="true">
              <ReceiptText className="w-3.5 h-3.5 text-[#BAE6FD]" />
            </span>
            <h3 className="text-sm font-bold text-[#FFFFFF] system-title-glow leading-[1.2]">
              سجل المبيعات
            </h3>
          </div>
          <span className="text-xs font-bold text-[#4ADE80] system-emerald-glow tabular-nums">
            {sales.length} عملية
          </span>
        </div>

        {sales.length === 0 ? (
          <div className="system-inner-frame px-5 py-12 text-center">
            <ReceiptText className="w-6 h-6 text-[#C084FC]/70 mx-auto mb-2" />
            <p className="text-sm text-[#94A3B8]">ما فيش مبيعات مسجلة في الوردية هذه توا.</p>
          </div>
        ) : (
          <div className="system-inner-frame">
            {/* Mobile compact native list */}
            <div className="divide-y divide-[#BAE6FD]/14 md:hidden">
              {sales.slice(0, 40).map((sale, idx) => {
                const cleanItem = sanitizeItemName(sale.item_name) || 'صنف كاشير';
                const cleanEmp = sanitizeEmployeeName(sale.employee_name) || '—';
                const cleanPay = sanitizeText(sale.payment, 40) || '—';

                return (
                  <div
                    key={sale.sale_id ?? `${sale.created_at ?? 'sale'}-${idx}`}
                    className="p-4 space-y-1.5"
                  >
                    <div className="flex items-baseline justify-between gap-3">
                      <p className="font-semibold text-sm text-[#F8FAFC] truncate">{cleanItem}</p>
                      <span
                        dir="ltr"
                        className="text-sm font-bold text-[#F59E0B] tabular-nums shrink-0"
                      >
                        {formatCurrency(sale.total)}
                      </span>
                    </div>
                    <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-[#94A3B8]">
                      <span dir="ltr" className="tabular-nums">
                        {formatDateTime(sale.created_at)}
                      </span>
                      <span aria-hidden="true">·</span>
                      <span>{cleanEmp}</span>
                      <span aria-hidden="true">·</span>
                      <span>{getArabicSaleType(sale.type)}</span>
                      <span aria-hidden="true">·</span>
                      <span className="text-[#BAE6FD] font-semibold">{cleanPay}</span>
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Tablet & Desktop Table */}
            <div className="hidden md:block table-scroll-x">
              <table className="w-full text-right border-collapse">
                <thead>
                  <tr className="border-b border-[#BAE6FD]/25 text-[12px] font-semibold text-[#BAE6FD] bg-[#0C081F]/88">
                    <th className="py-3 px-5 font-semibold">الوقت</th>
                    <th className="py-3 px-4 font-semibold">الموظف</th>
                    <th className="py-3 px-4 font-semibold">الصنف</th>
                    <th className="py-3 px-4 font-semibold">النوع</th>
                    <th className="py-3 px-4 font-semibold">الدفع</th>
                    <th className="py-3 px-5 font-semibold text-left">الإجمالي</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#BAE6FD]/12 text-sm">
                  {sales.slice(0, 60).map((sale, idx) => {
                    const cleanItem = sanitizeItemName(sale.item_name) || 'صنف كاشير';
                    const cleanEmp = sanitizeEmployeeName(sale.employee_name) || '—';
                    const cleanDevType = sanitizeText(sale.device_type, 40);
                    const cleanPay = sanitizeText(sale.payment, 40) || '—';

                    return (
                      <tr
                        key={sale.sale_id ?? `${sale.created_at ?? 'sale'}-${idx}`}
                        className="hover:bg-[#A855F7]/12 transition-colors"
                      >
                        <td
                          dir="ltr"
                          className="py-3 px-5 text-xs text-[#94A3B8] tabular-nums whitespace-nowrap text-right"
                        >
                          {formatDateTime(sale.created_at)}
                        </td>
                        <td className="py-3 px-4 text-[#CBD5E1] whitespace-nowrap">{cleanEmp}</td>
                        <td className="py-3 px-4 font-semibold text-[#F8FAFC] max-w-[260px] truncate">
                          {cleanItem}
                        </td>
                        <td className="py-3 px-4 text-xs text-[#94A3B8] whitespace-nowrap">
                          {getArabicSaleType(sale.type)}
                          {cleanDevType ? ` · ${cleanDevType}` : ''}
                        </td>
                        <td className="py-3 px-4 text-xs font-semibold text-[#BAE6FD] whitespace-nowrap">
                          {cleanPay}
                        </td>
                        <td
                          dir="ltr"
                          className="py-3 px-5 text-left text-sm font-bold text-[#F59E0B] tabular-nums whitespace-nowrap"
                        >
                          {formatCurrency(sale.total)}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </div>
    </section>
  );
}
