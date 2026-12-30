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
        <div className="h-7 w-44 bg-[#120A2C]/80 animate-pulse" />
        <div className="h-64 bg-[#0C081F]/80 border border-[#BAE6FD]/25 animate-pulse" />
      </section>
    );
  }

  return (
    <section aria-label="الفواتير" className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <div className="flex items-center gap-2.5">
            <span className="system-diamond-mark" aria-hidden="true" />
            <h2 className="text-lg sm:text-xl font-bold text-[#FFFFFF] system-title-glow leading-[1.2]">
              الفواتير
            </h2>
          </div>
          <p className="text-xs font-medium text-[#BAE6FD] tabular-nums mt-1">
            إيصالات PDF جاهزة للتحميل والمشاركة · {filteredInvoices.length} فاتورة في الوردية
          </p>
        </div>

        <div className="relative w-full sm:w-72">
          <Search className="w-4 h-4 text-[#C084FC]/85 absolute right-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="search"
            maxLength={80}
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="دور برقم الفاتورة أو اسم الزبون..."
            aria-label="بحث في الفواتير"
            className="system-input w-full min-h-[44px] sm:min-h-[42px] pr-10 pl-3 py-1.5 text-xs"
          />
        </div>
      </div>

      {error && (
        <div className="system-window-danger p-4 text-sm text-[#FECDD3]">
          {sanitizeText(error, 200)}
        </div>
      )}

      {feedback && (
        <div className="system-window my-2 px-4 py-3 text-xs text-[#E0F2FE] flex items-center justify-between gap-3">
          <span>{feedback}</span>
          <button
            type="button"
            onClick={() => setFeedback(null)}
            className="text-[#C084FC] font-bold hover:underline cursor-pointer shrink-0"
          >
            إخفاء
          </button>
        </div>
      )}

      <div className="system-window my-2 p-3 sm:p-4 space-y-3">
        <div className="system-status-plaque px-4 py-2.5 flex items-center justify-between gap-2">
          <div className="flex items-center gap-2.5">
            <span className="system-crest-icon" aria-hidden="true">
              <FileText className="w-3.5 h-3.5 text-[#BAE6FD]" />
            </span>
            <h3 className="text-sm font-bold text-[#FFFFFF] system-title-glow leading-[1.2]">
              سجل الإيصالات
            </h3>
          </div>
          <span className="text-xs font-bold text-[#4ADE80] system-emerald-glow tabular-nums">
            {filteredInvoices.length} فاتورة
          </span>
        </div>

        {filteredInvoices.length === 0 ? (
          <div className="system-inner-frame px-5 py-12 text-center">
            <FileText className="w-6 h-6 text-[#C084FC]/70 mx-auto mb-2" />
            <p className="text-sm text-[#94A3B8]">
              {invoices.length === 0
                ? 'ما فيش فواتير مسجلة في الوردية هذه توا.'
                : 'ما فيش فواتير مطابقة للبحث.'}
            </p>
          </div>
        ) : (
          <div className="system-inner-frame">
            {/* Mobile Cards */}
            <div className="divide-y divide-[#BAE6FD]/14 md:hidden">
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
                        <p dir="ltr" className="text-xs font-bold text-[#BAE6FD] text-right">
                          #{cleanId}
                        </p>
                        <p className="text-sm font-semibold text-[#F8FAFC] truncate mt-0.5">
                          {cleanCustomer}
                        </p>
                      </div>
                      <span
                        dir="ltr"
                        className="text-sm font-bold text-[#F59E0B] tabular-nums shrink-0"
                      >
                        {formatCurrency(inv.total)}
                      </span>
                    </div>

                    <div className="flex flex-wrap items-center gap-x-2 text-xs text-[#94A3B8]">
                      <span dir="ltr" className="tabular-nums">
                        {formatDateTime(inv.created_at)}
                      </span>
                      <span aria-hidden="true">·</span>
                      <span>{cleanEmp}</span>
                    </div>

                    <div className="grid grid-cols-2 gap-2.5 pt-1">
                      <button
                        type="button"
                        disabled={dlBusy || shBusy}
                        onClick={() => handleDownload(inv)}
                        className="system-btn-secondary min-h-[44px] inline-flex items-center justify-center gap-1.5 px-3 py-2 text-xs font-bold cursor-pointer whitespace-nowrap"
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
                        className="system-btn-primary min-h-[44px] inline-flex items-center justify-center gap-1.5 px-3 py-2 text-xs font-bold cursor-pointer whitespace-nowrap"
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

            {/* Tablet & Desktop Table */}
            <div className="hidden md:block table-scroll-x">
              <table className="w-full text-right border-collapse">
                <thead>
                  <tr className="border-b border-[#BAE6FD]/25 text-[12px] font-semibold text-[#BAE6FD] bg-[#0C081F]/88">
                    <th className="py-3 px-5 font-semibold">رقم الفاتورة</th>
                    <th className="py-3 px-4 font-semibold">الزبون</th>
                    <th className="py-3 px-4 font-semibold">الموظف</th>
                    <th className="py-3 px-4 font-semibold">التاريخ</th>
                    <th className="py-3 px-4 font-semibold text-left">الإجمالي</th>
                    <th className="py-3 px-5 font-semibold text-left">إجراءات PDF</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#BAE6FD]/12 text-sm">
                  {filteredInvoices.map((inv, idx) => {
                    const dlBusy = busyId === `dl-${inv.invoice_id}`;
                    const shBusy = busyId === `sh-${inv.invoice_id}`;
                    const cleanId = sanitizeText(inv.invoice_id, 40) || '—';
                    const cleanCustomer = sanitizeCustomerName(inv.customer_name) || 'زبون مباشر';
                    const cleanEmp = sanitizeEmployeeName(inv.employee_name) || '—';

                    return (
                      <tr
                        key={`${cleanId}-${idx}`}
                        className="hover:bg-[#A855F7]/12 transition-colors"
                      >
                        <td
                          dir="ltr"
                          className="py-3 px-5 text-xs font-bold text-[#BAE6FD] whitespace-nowrap text-right"
                        >
                          #{cleanId}
                        </td>
                        <td className="py-3 px-4 font-semibold text-[#F8FAFC] whitespace-nowrap">
                          {cleanCustomer}
                        </td>
                        <td className="py-3 px-4 text-[#CBD5E1] whitespace-nowrap">{cleanEmp}</td>
                        <td
                          dir="ltr"
                          className="py-3 px-4 text-xs text-[#94A3B8] tabular-nums whitespace-nowrap text-right"
                        >
                          {formatDateTime(inv.created_at)}
                        </td>
                        <td
                          dir="ltr"
                          className="py-3 px-4 text-left text-sm font-bold text-[#F59E0B] tabular-nums whitespace-nowrap"
                        >
                          {formatCurrency(inv.total)}
                        </td>
                        <td className="py-3 px-5 text-left whitespace-nowrap">
                          <div className="inline-flex items-center gap-2">
                            <button
                              type="button"
                              disabled={dlBusy || shBusy}
                              onClick={() => handleDownload(inv)}
                              className="system-btn-secondary min-h-[34px] inline-flex items-center gap-1.5 px-3.5 py-1 text-xs font-semibold cursor-pointer whitespace-nowrap"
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
                              className="system-btn-primary min-h-[34px] inline-flex items-center gap-1.5 px-3.5 py-1 text-xs font-semibold cursor-pointer whitespace-nowrap"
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
          </div>
        )}
      </div>
    </section>
  );
}
