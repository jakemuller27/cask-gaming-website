import { useMemo, useState } from 'react';
import { Download, FileText, Loader2, Search, Share2 } from 'lucide-react';
import type { InvoiceRecord } from '../types/dashboard';
import { formatCurrency, formatDateTime } from '../lib/formatters';
import { downloadInvoicePdf, shareInvoicePdf } from '../lib/invoicePdf';
import {
  sanitizeCustomerName,
  sanitizeEmployeeName,
  sanitizeSearchQuery,
  sanitizeText,
} from '../lib/sanitize';

interface InvoicesSectionProps {
  invoices: InvoiceRecord[];
  storeName: string;
  logoUrl?: string | null;
  isLoading: boolean;
  error: string | null;
}

export function InvoicesSection({
  invoices,
  storeName,
  logoUrl,
  isLoading,
  error,
}: InvoicesSectionProps) {
  const [searchQuery, setSearchQuery] = useState('');
  const [busyId, setBusyId] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<string | null>(null);

  const filteredInvoices = useMemo(() => {
    const q = sanitizeSearchQuery(searchQuery).toLowerCase();
    if (!q) return invoices;
    return invoices.filter(
      (inv) =>
        sanitizeText(inv.invoice_id, 60).toLowerCase().includes(q) ||
        sanitizeCustomerName(inv.customer_name).toLowerCase().includes(q) ||
        sanitizeEmployeeName(inv.employee_name).toLowerCase().includes(q)
    );
  }, [invoices, searchQuery]);

  const handleDownload = async (invoice: InvoiceRecord) => {
    const key = `dl-${invoice.invoice_id}`;
    setBusyId(key);
    setFeedback(null);
    try {
      await downloadInvoicePdf(invoice, storeName, logoUrl);
    } catch {
      setFeedback('ما قدرناش نجهزوا ملف الـ PDF للفاتورة هذه.');
    } finally {
      setBusyId(null);
    }
  };

  const handleShare = async (invoice: InvoiceRecord) => {
    const key = `sh-${invoice.invoice_id}`;
    setBusyId(key);
    setFeedback(null);
    try {
      const outcome = await shareInvoicePdf(invoice, storeName, logoUrl);
      if (outcome === 'downloaded') {
        setFeedback(
          `نزلنا الفاتورة #${sanitizeText(invoice.invoice_id, 40)} على جهازك لأن المتصفح هذا ما يدعمش المشاركة المباشرة.`
        );
      }
    } catch {
      setFeedback('صارت مشكلة أثناء مشاركة الفاتورة.');
    } finally {
      setBusyId(null);
    }
  };

  if (isLoading) {
    return (
      <section aria-label="الفواتير" className="space-y-4">
        <div className="h-7 w-44 rounded-[7px] bg-[#E2E2E8] animate-pulse" />
        <div className="h-64 rounded-[16px] bg-[#E2E2E8] animate-pulse" />
      </section>
    );
  }

  return (
    <section aria-label="الفواتير" className="space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 className="text-xl font-bold tracking-[-0.02em] text-[#2E2D3D]">الفواتير</h2>
          <p className="text-xs font-medium text-[#696678] tabular-nums mt-0.5">
            إيصالات PDF جاهزة للتحميل والمشاركة · {filteredInvoices.length} فاتورة
          </p>
        </div>

        <div className="relative w-full sm:w-72">
          <Search className="w-4 h-4 text-[#696678] absolute right-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="search"
            maxLength={80}
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="دور برقم الفاتورة أو اسم الزبون..."
            aria-label="بحث في الفواتير"
            className="w-full min-h-[42px] rounded-[7px] bg-[#F6F6FA] border border-[#DFDFE6] focus:border-[#6469BD] focus:bg-[#FFFFFF] focus:outline-none focus:ring-2 focus:ring-[#6469BD]/20 pr-10 pl-3 py-1.5 text-xs text-[#2E2D3D] placeholder:text-[#918DA3] transition-colors"
          />
        </div>
      </div>

      {error && (
        <div className="rounded-[7px] border border-[#F3C9C9] bg-[#FDEEEE] p-4 text-sm text-[#B50000]">
          {sanitizeText(error, 200)}
        </div>
      )}

      {feedback && (
        <div className="rounded-[7px] border border-[#DFDFE6] bg-[#FFFFFF] px-4 py-3 text-xs text-[#2E2D3D] flex items-center justify-between gap-3 shadow-[0_2px_12px_rgba(46,45,61,0.06)]">
          <span>{feedback}</span>
          <button
            type="button"
            onClick={() => setFeedback(null)}
            className="text-[#DA0000] font-semibold hover:underline cursor-pointer shrink-0"
          >
            إخفاء
          </button>
        </div>
      )}

      <div className="rounded-[16px] border border-[#DFDFE6] bg-[#FFFFFF] overflow-hidden shadow-[0_2px_12px_rgba(46,45,61,0.06)]">
        {filteredInvoices.length === 0 ? (
          <div className="px-5 py-12 text-center">
            <FileText className="w-6 h-6 text-[#918DA3] mx-auto mb-2" />
            <p className="text-sm text-[#696678]">
              {invoices.length === 0
                ? 'ما فيش فواتير مسجلة للمحل هذا توا.'
                : 'ما فيش فواتير مطابقة للبحث.'}
            </p>
          </div>
        ) : (
          <>
            {/* Mobile Cards */}
            <div className="divide-y divide-[#E2E2E8] md:hidden">
              {filteredInvoices.map((inv, idx) => {
                const dlBusy = busyId === `dl-${inv.invoice_id}`;
                const shBusy = busyId === `sh-${inv.invoice_id}`;
                const cleanId = sanitizeText(inv.invoice_id, 40) || '—';
                const cleanCustomer = sanitizeCustomerName(inv.customer_name) || 'زبون مباشر';
                const cleanEmp = sanitizeEmployeeName(inv.employee_name) || '—';

                return (
                  <div key={`${cleanId}-${idx}`} className="p-4 space-y-3">
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0">
                        <p dir="ltr" className="font-mono text-xs font-bold text-[#2E2D3D] text-right">
                          #{cleanId}
                        </p>
                        <p className="text-sm font-semibold text-[#2E2D3D] truncate mt-0.5">
                          {cleanCustomer}
                        </p>
                      </div>
                      <span
                        dir="ltr"
                        className="font-mono text-sm font-bold text-[#DA0000] tabular-nums shrink-0"
                      >
                        {formatCurrency(inv.total)}
                      </span>
                    </div>

                    <div className="flex flex-wrap items-center gap-x-2 text-xs text-[#696678]">
                      <span dir="ltr" className="font-mono tabular-nums">
                        {formatDateTime(inv.created_at)}
                      </span>
                      <span aria-hidden="true">·</span>
                      <span>{cleanEmp}</span>
                    </div>

                    <div className="grid grid-cols-2 gap-2 pt-1">
                      <button
                        type="button"
                        disabled={dlBusy || shBusy}
                        onClick={() => handleDownload(inv)}
                        className="min-h-[38px] inline-flex items-center justify-center gap-1.5 rounded-[16px] border-2 border-[#DA0000] bg-transparent hover:bg-[#DA0000] px-3 py-1.5 text-xs font-semibold text-[#DA0000] hover:text-[#FFFFFF] transition-colors cursor-pointer whitespace-nowrap"
                      >
                        {dlBusy ? (
                          <Loader2 className="w-3.5 h-3.5 animate-spin" />
                        ) : (
                          <Download className="w-3.5 h-3.5" />
                        )}
                        <span>تحميل PDF</span>
                      </button>

                      <button
                        type="button"
                        disabled={dlBusy || shBusy}
                        onClick={() => handleShare(inv)}
                        className="min-h-[38px] inline-flex items-center justify-center gap-1.5 rounded-[16px] border-2 border-[#DA0000] bg-[#DA0000] hover:bg-[#F40000] hover:border-[#F40000] px-3 py-1.5 text-xs font-semibold text-[#FFFFFF] transition-colors cursor-pointer whitespace-nowrap"
                      >
                        {shBusy ? (
                          <Loader2 className="w-3.5 h-3.5 animate-spin" />
                        ) : (
                          <Share2 className="w-3.5 h-3.5" />
                        )}
                        <span>مشاركة PDF</span>
                      </button>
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
                    <th className="py-3.5 px-5 font-semibold">رقم الفاتورة</th>
                    <th className="py-3.5 px-4 font-semibold">الزبون</th>
                    <th className="py-3.5 px-4 font-semibold">الموظف</th>
                    <th className="py-3.5 px-4 font-semibold">التاريخ</th>
                    <th className="py-3.5 px-4 font-semibold text-left">الإجمالي</th>
                    <th className="py-3.5 px-5 font-semibold text-left">إجراءات PDF</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E2E2E8] text-sm">
                  {filteredInvoices.map((inv, idx) => {
                    const dlBusy = busyId === `dl-${inv.invoice_id}`;
                    const shBusy = busyId === `sh-${inv.invoice_id}`;
                    const cleanId = sanitizeText(inv.invoice_id, 40) || '—';
                    const cleanCustomer = sanitizeCustomerName(inv.customer_name) || 'زبون مباشر';
                    const cleanEmp = sanitizeEmployeeName(inv.employee_name) || '—';

                    return (
                      <tr
                        key={`${cleanId}-${idx}`}
                        className="hover:bg-[#F6F6FA] transition-colors"
                      >
                        <td
                          dir="ltr"
                          className="py-3 px-5 font-mono text-xs font-bold text-[#2E2D3D] whitespace-nowrap text-right"
                        >
                          #{cleanId}
                        </td>
                        <td className="py-3 px-4 font-semibold text-[#2E2D3D] whitespace-nowrap">
                          {cleanCustomer}
                        </td>
                        <td className="py-3 px-4 text-[#555459] whitespace-nowrap">{cleanEmp}</td>
                        <td
                          dir="ltr"
                          className="py-3 px-4 font-mono text-xs text-[#696678] tabular-nums whitespace-nowrap text-right"
                        >
                          {formatDateTime(inv.created_at)}
                        </td>
                        <td
                          dir="ltr"
                          className="py-3 px-4 text-left font-mono text-sm font-bold text-[#DA0000] tabular-nums whitespace-nowrap"
                        >
                          {formatCurrency(inv.total)}
                        </td>
                        <td className="py-3 px-5 text-left whitespace-nowrap">
                          <div className="inline-flex items-center gap-2">
                            <button
                              type="button"
                              disabled={dlBusy || shBusy}
                              onClick={() => handleDownload(inv)}
                              className="min-h-[34px] inline-flex items-center gap-1.5 rounded-[16px] border-2 border-[#DA0000] bg-transparent hover:bg-[#DA0000] px-3.5 py-1 text-xs font-semibold text-[#DA0000] hover:text-[#FFFFFF] transition-colors cursor-pointer whitespace-nowrap"
                            >
                              {dlBusy ? (
                                <Loader2 className="w-3.5 h-3.5 animate-spin" />
                              ) : (
                                <Download className="w-3.5 h-3.5" />
                              )}
                              <span>تحميل PDF</span>
                            </button>

                            <button
                              type="button"
                              disabled={dlBusy || shBusy}
                              onClick={() => handleShare(inv)}
                              className="min-h-[34px] inline-flex items-center gap-1.5 rounded-[16px] border-2 border-[#DA0000] bg-[#DA0000] hover:bg-[#F40000] hover:border-[#F40000] px-3.5 py-1 text-xs font-semibold text-[#FFFFFF] transition-colors cursor-pointer whitespace-nowrap"
                            >
                              {shBusy ? (
                                <Loader2 className="w-3.5 h-3.5 animate-spin" />
                              ) : (
                                <Share2 className="w-3.5 h-3.5" />
                              )}
                              <span>مشاركة PDF</span>
                            </button>
                          </div>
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
