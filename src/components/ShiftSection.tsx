import { useEffect, useState } from 'react';
import { Clock, UserCheck } from 'lucide-react';
import type { ShiftRecord } from '../types/dashboard';
import { calculateShiftHours, formatDateTime, formatTimeOnly } from '../lib/formatters';
import { sanitizeEmployeeName, sanitizeText } from '../lib/sanitize';

interface ShiftSectionProps {
  shifts: ShiftRecord[];
  isLoading: boolean;
  error: string | null;
}

export function ShiftSection({ shifts, isLoading, error }: ShiftSectionProps) {
  const [nowMs, setNowMs] = useState(() => Date.now());

  const currentShift = shifts.find((s) => s.end_time === null) ?? null;

  useEffect(() => {
    if (!currentShift) return;
    const interval = window.setInterval(() => {
      setNowMs(Date.now());
    }, 30000);
    return () => window.clearInterval(interval);
  }, [currentShift]);

  if (isLoading) {
    return (
      <section aria-label="الورديات" className="space-y-4">
        <div className="slanted-shift-bar h-24 bg-[#E5E7EB] animate-pulse" />
        <div className="h-56 rounded-[6px] bg-[#E5E7EB] animate-pulse" />
      </section>
    );
  }

  return (
    <section aria-label="الورديات" className="space-y-4">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <h2 className="text-xl font-bold text-[#111827] leading-[1.2]">
          الوردية الحالية وسجل الحضور
        </h2>
        <span className="text-xs font-medium text-[#6B7280] tabular-nums">
          {shifts.length} سجل
        </span>
      </div>

      {error && (
        <div className="rounded-[6px] border border-[#FECACA] bg-[#FEF2F2] p-4 text-sm text-[#DC2626]">
          {sanitizeText(error, 200)}
        </div>
      )}

      {/* Style 4 Diagonal Slanted Current Shift Bar */}
      <div className="slanted-shift-bar bg-[#111827] text-[#FFFFFF] py-[16px] px-[22px]">
        {currentShift ? (
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="flex items-start gap-3">
              <UserCheck className="w-5 h-5 text-[#22C55E] shrink-0 mt-1" />
              <div>
                <p className="text-[12px] font-semibold text-[#9CA3AF]">
                  الموظف المستلم الوردية توا
                </p>
                <p className="mt-0.5 text-lg font-bold text-[#FFFFFF] leading-[1.2]">
                  {sanitizeEmployeeName(currentShift.employee_name) || '—'}
                </p>
                <div className="mt-1.5 flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs text-[#D1D5DB]">
                  <span>بداية الوردية: {formatDateTime(currentShift.start_time)}</span>
                  <span aria-hidden="true">·</span>
                  <span className="text-[#22C55E] font-bold">
                    {sanitizeText(currentShift.status, 40) || 'شغال توا'}
                  </span>
                </div>
              </div>
            </div>

            <div className="sm:text-left border-t sm:border-t-0 pt-3 sm:pt-0 border-[#1F2937]">
              <p className="text-[12px] font-semibold text-[#9CA3AF]">ساعات الشغل</p>
              <p
                dir="ltr"
                className="mt-0.5 text-[26px] font-extrabold text-[#FFFFFF] leading-[1.2] tabular-nums"
              >
                {calculateShiftHours(currentShift.start_time, null, nowMs)}
              </p>
            </div>
          </div>
        ) : (
          <div className="flex items-center gap-3 text-sm text-[#E5E7EB] py-1">
            <Clock className="w-4 h-4 text-[#F59E0B] shrink-0" />
            <span>ما فيش موظف مسجل دخول في وردية مفتوحة توا.</span>
          </div>
        )}
      </div>

      {/* Previous Shifts Table */}
      <div className="rounded-[6px] border border-[#E5E7EB] bg-[#FFFFFF] overflow-hidden">
        <div className="px-5 py-3 bg-[#F3F4F6] border-b border-[#E5E7EB] flex items-center justify-between gap-2">
          <h3 className="text-sm font-bold text-[#111827] leading-[1.2]">سجل الورديات السابقة</h3>
          <span className="text-xs font-medium text-[#6B7280] tabular-nums">{shifts.length} سجل</span>
        </div>

        {shifts.length === 0 ? (
          <div className="px-5 py-10 text-center text-sm text-[#6B7280]">
            ما فيش ورديات مسجلة للمحل هذا توا.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-right border-collapse">
              <thead>
                <tr className="border-b border-[#E5E7EB] text-[12px] font-semibold text-[#4B5563] bg-[#F9FAFB]">
                  <th className="py-3 px-5 font-semibold">الموظف</th>
                  <th className="py-3 px-4 font-semibold">وقت الدخول</th>
                  <th className="py-3 px-4 font-semibold">وقت الخروج</th>
                  <th className="py-3 px-5 font-semibold text-left">الساعات</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E5E7EB] text-sm">
                {shifts.map((shift, idx) => {
                  const isOpen = shift.end_time === null || shift.end_time === undefined;
                  return (
                    <tr
                      key={`${shift.employee_name ?? 'staff'}-${shift.start_time ?? idx}-${idx}`}
                      className="hover:bg-[#F9FAFB] transition-colors"
                    >
                      <td className="py-3 px-5 font-semibold text-[#111827] whitespace-nowrap">
                        {sanitizeEmployeeName(shift.employee_name) || '—'}
                      </td>
                      <td
                        dir="ltr"
                        className="py-3 px-4 text-[#4B5563] text-xs tabular-nums whitespace-nowrap text-right"
                      >
                        {formatDateTime(shift.start_time)}
                      </td>
                      <td className="py-3 px-4 text-xs tabular-nums whitespace-nowrap">
                        {isOpen ? (
                          <span className="text-[#16A34A] font-bold">مازال شغال</span>
                        ) : (
                          <span dir="ltr" className="text-[#6B7280]">
                            {formatTimeOnly(shift.end_time)}
                          </span>
                        )}
                      </td>
                      <td
                        dir="ltr"
                        className="py-3 px-5 text-left text-xs font-bold text-[#111827] tabular-nums whitespace-nowrap"
                      >
                        {calculateShiftHours(shift.start_time, shift.end_time, nowMs)}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </section>
  );
}
