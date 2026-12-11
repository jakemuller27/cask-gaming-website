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
        <div className="h-7 w-44 rounded-[7px] bg-[#E2E2E8] animate-pulse" />
        <div className="h-64 rounded-[16px] bg-[#E2E2E8] animate-pulse" />
      </section>
    );
  }

  return (
    <section aria-label="حركة المبيعات لايف" className="space-y-4">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <h2 className="text-xl font-bold tracking-[-0.02em] text-[#2E2D3D]">
          حركة المبيعات لايف
        </h2>
        <span className="text-xs font-medium text-[#696678] tabular-nums">
          الأحدث فوق · {sales.length} عملية
        </span>
      </div>

      {error && (
        <div className="rounded-[7px] border border-[#F3C9C9] bg-[#FDEEEE] p-4 text-sm text-[#B50000]">
          {sanitizeText(error, 200)}
        </div>
      )}

      <div className="rounded-[16px] border border-[#DFDFE6] bg-[#FFFFFF] overflow-hidden shadow-[0_2px_12px_rgba(46,45,61,0.06)]">
        {sales.length === 0 ? (
          <div className="px-5 py-12 text-center">
            <ReceiptText className="w-6 h-6 text-[#918DA3] mx-auto mb-2" />
            <p className="text-sm text-[#696678]">ما فيش مبيعات مسجلة للمحل هذا توا.</p>
          </div>
        ) : (
          <>
            {/* Mobile compact list */}
            <div className="divide-y divide-[#E2E2E8] md:hidden">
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
                      <p className="font-semibold text-sm text-[#2E2D3D] truncate">{cleanItem}</p>
                      <span
                        dir="ltr"
                        className="font-mono text-sm font-bold text-[#DA0000] tabular-nums shrink-0"
                      >
                        {formatCurrency(sale.total)}
                      </span>
                    </div>
                    <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-[#696678]">
                      <span dir="ltr" className="font-mono tabular-nums">
                        {formatDateTime(sale.created_at)}
                      </span>
                      <span aria-hidden="true">·</span>
                      <span>{cleanEmp}</span>
                      <span aria-hidden="true">·</span>
                      <span>{getArabicSaleType(sale.type)}</span>
                      <span aria-hidden="true">·</span>
                      <span className="text-[#2E2D3D] font-semibold">{cleanPay}</span>
                    </div>
                  </div>
                );
              })}
            </div>

            {/* SENET Tablet & Desktop Table */}
            <div className="hidden md:block overflow-x-auto">
              <table className="w-full text-right border-collapse">
                <thead>
                  <tr className="border-b border-[#DFDFE6] text-[12px] font-semibold text-[#555459] bg-[#F5F5FA]">
                    <th className="py-3.5 px-5 font-semibold">الوقت</th>
                    <th className="py-3.5 px-4 font-semibold">الموظف</th>
                    <th className="py-3.5 px-4 font-semibold">الصنف</th>
                    <th className="py-3.5 px-4 font-semibold">النوع</th>
                    <th className="py-3.5 px-4 font-semibold">الدفع</th>
                    <th className="py-3.5 px-5 font-semibold text-left">الإجمالي</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E2E2E8] text-sm">
                  {sales.slice(0, 60).map((sale, idx) => {
                    const cleanItem = sanitizeItemName(sale.item_name) || 'صنف كاشير';
                    const cleanEmp = sanitizeEmployeeName(sale.employee_name) || '—';
                    const cleanDevType = sanitizeText(sale.device_type, 40);
                    const cleanPay = sanitizeText(sale.payment, 40) || '—';

                    return (
                      <tr
                        key={sale.sale_id ?? `${sale.created_at ?? 'sale'}-${idx}`}
                        className="hover:bg-[#F6F6FA] transition-colors"
                      >
                        <td
                          dir="ltr"
                          className="py-3 px-5 font-mono text-xs text-[#696678] tabular-nums whitespace-nowrap text-right"
                        >
                          {formatDateTime(sale.created_at)}
                        </td>
                        <td className="py-3 px-4 text-[#555459] whitespace-nowrap">{cleanEmp}</td>
                        <td className="py-3 px-4 font-semibold text-[#2E2D3D] max-w-[260px] truncate">
                          {cleanItem}
                        </td>
                        <td className="py-3 px-4 text-xs text-[#696678] whitespace-nowrap">
                          {getArabicSaleType(sale.type)}
                          {cleanDevType ? ` · ${cleanDevType}` : ''}
                        </td>
                        <td className="py-3 px-4 text-xs font-semibold text-[#2E2D3D] whitespace-nowrap">
                          {cleanPay}
                        </td>
                        <td
                          dir="ltr"
                          className="py-3 px-5 text-left font-mono text-sm font-bold text-[#DA0000] tabular-nums whitespace-nowrap"
                        >
                          {formatCurrency(sale.total)}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </>
        )}
      </div>
    </section>
  );
}
