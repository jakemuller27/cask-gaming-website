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
        <div className="h-28 rounded-[16px] bg-[#E2E2E8] animate-pulse" />
        <div className="h-56 rounded-[16px] bg-[#E2E2E8] animate-pulse" />
      </section>
    );
  }

  return (
    <section aria-label="الورديات" className="space-y-4">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <h2 className="text-xl font-bold tracking-[-0.02em] text-[#2E2D3D]">
          الوردية الحالية وسجل الحضور
        </h2>
        <span className="text-xs font-medium text-[#696678] tabular-nums">
          {shifts.length} سجل
        </span>
      </div>

      {error && (
        <div className="rounded-[7px] border border-[#F3C9C9] bg-[#FDEEEE] p-4 text-sm text-[#B50000]">
          {sanitizeText(error, 200)}
        </div>
      )}

      {/* SENET Night Highlight Card for Active Shift */}
      <div className="rounded-[16px] bg-[#292637] text-[#FFFFFF] p-6 border border-[#292637] shadow-[0_4px_24px_rgba(46,45,61,0.12)]">
        {currentShift ? (
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="flex items-start gap-3.5">
              <div className="w-11 h-11 rounded-[12px] bg-white/10 border border-white/15 flex items-center justify-center shrink-0">
                <UserCheck className="w-5 h-5 text-[#16FF9E]" />
              </div>
              <div>
                <p className="text-xs font-medium text-[#B4B0C0]">الموظف المستلم الوردية توا</p>
                <p className="mt-0.5 text-lg font-bold text-[#FFFFFF]">
                  {sanitizeEmployeeName(currentShift.employee_name) || '—'}
                </p>
                <div className="mt-1.5 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-[#DFDFE6]">
                  <span>بداية الوردية: {formatDateTime(currentShift.start_time)}</span>
                  <span aria-hidden="true">·</span>
                  <span className="inline-flex items-center px-2.5 py-0.5 rounded-[4px] bg-[#16FF9E]/15 border border-[#16FF9E]/35 text-[#16FF9E] font-semibold text-[11px]">
                    {sanitizeText(currentShift.status, 40) || 'شغال توا'}
                  </span>
                </div>
              </div>
            </div>

            <div className="sm:text-left border-t sm:border-t-0 pt-3 sm:pt-0 border-white/12">
              <p className="text-xs text-[#B4B0C0]">ساعات الشغل</p>
              <p
                dir="ltr"
                className="mt-0.5 text-2xl font-extrabold text-[#FFFFFF] font-mono tabular-nums"
              >
                {calculateShiftHours(currentShift.start_time, null, nowMs)}
              </p>
            </div>
          </div>
        ) : (
          <div className="flex items-center gap-3 text-sm text-[#DFDFE6] py-1">
            <Clock className="w-4 h-4 text-[#DA0000] shrink-0" />
            <span>ما فيش موظف مسجل دخول في وردية مفتوحة توا.</span>
          </div>
        )}
      </div>

      {/* SENET Table Style */}
      <div className="rounded-[16px] border border-[#DFDFE6] bg-[#FFFFFF] overflow-hidden shadow-[0_2px_12px_rgba(46,45,61,0.06)]">
        <div className="px-5 py-3.5 bg-[#F5F5FA] border-b border-[#DFDFE6] flex items-center justify-between gap-2">
          <h3 className="text-sm font-bold text-[#2E2D3D]">سجل الورديات السابقة</h3>
          <span className="text-xs text-[#696678] tabular-nums">{shifts.length} سجل</span>
        </div>

        {shifts.length === 0 ? (
          <div className="px-5 py-10 text-center text-sm text-[#696678]">
            ما فيش ورديات مسجلة للمحل هذا توا.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-right border-collapse">
              <thead>
                <tr className="border-b border-[#DFDFE6] text-[12px] font-semibold text-[#555459] bg-[#F5F5FA]">
                  <th className="py-3.5 px-5 font-semibold">الموظف</th>
                  <th className="py-3.5 px-4 font-semibold">وقت الدخول</th>
                  <th className="py-3.5 px-4 font-semibold">وقت الخروج</th>
                  <th className="py-3.5 px-5 font-semibold text-left">الساعات</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E2E2E8] text-sm">
                {shifts.map((shift, idx) => {
                  const isOpen = shift.end_time === null || shift.end_time === undefined;
                  return (
                    <tr
                      key={`${shift.employee_name ?? 'staff'}-${shift.start_time ?? idx}-${idx}`}
                      className="hover:bg-[#F6F6FA] transition-colors"
                    >
                      <td className="py-3 px-5 font-semibold text-[#2E2D3D] whitespace-nowrap">
                        {sanitizeEmployeeName(shift.employee_name) || '—'}
                      </td>
                      <td
                        dir="ltr"
                        className="py-3 px-4 text-[#555459] font-mono text-xs tabular-nums whitespace-nowrap text-right"
                      >
                        {formatDateTime(shift.start_time)}
                      </td>
                      <td className="py-3 px-4 text-xs tabular-nums whitespace-nowrap">
                        {isOpen ? (
                          <span className="inline-flex items-center px-2.5 py-0.5 rounded-[4px] border border-[#0E9F6E]/25 bg-[#ECFDF5] text-[#047857] font-semibold text-[11px]">
                            مازال شغال
                          </span>
                        ) : (
                          <span dir="ltr" className="font-mono text-[#696678]">
                            {formatTimeOnly(shift.end_time)}
                          </span>
                        )}
                      </td>
                      <td
                        dir="ltr"
                        className="py-3 px-5 text-left font-mono text-xs font-bold text-[#2E2D3D] tabular-nums whitespace-nowrap"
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
