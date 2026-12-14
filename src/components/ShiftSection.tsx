import { useEffect, useMemo, useState } from 'react';
import { Clock, UserCheck } from 'lucide-react';
import type { ShiftRecord } from '../types/dashboard';
import { calculateShiftHours, formatTimeHHMM } from '../lib/formatters';
import { sanitizeEmployeeName, sanitizeText } from '../lib/sanitize';

interface ShiftSectionProps {
  shifts: ShiftRecord[];
  isLoading: boolean;
  error: string | null;
}

function getCoalescedStart(shift: ShiftRecord): string | null {
  const sTime = typeof shift.start_time === 'string' ? shift.start_time.trim() : '';
  if (sTime) return sTime;
  const sAt = typeof shift.start_at === 'string' ? shift.start_at.trim() : '';
  return sAt || null;
}

function getCoalescedEnd(shift: ShiftRecord): string | null {
  const eTime = typeof shift.end_time === 'string' ? shift.end_time.trim() : '';
  if (eTime) return eTime;
  const eAt = typeof shift.end_at === 'string' ? shift.end_at.trim() : '';
  return eAt || null;
}

function isShiftCurrent(shift: ShiftRecord, nowMs: number): boolean {
  const endVal = getCoalescedEnd(shift);
  if (!endVal) return true;
  const endMs = new Date(endVal).getTime();
  if (Number.isNaN(endMs)) return false;
  return endMs > nowMs;
}

function getEmployeeDisplay(shift: ShiftRecord | null | undefined): string {
  if (!shift) return 'موظف';
  return sanitizeEmployeeName(shift.employee_name) || 'موظف';
}

export function ShiftSection({ shifts, isLoading, error }: ShiftSectionProps) {
  const [nowMs, setNowMs] = useState(() => Date.now());

  const sortedShifts = useMemo(() => {
    return [...shifts].sort((a, b) => {
      const aStart = getCoalescedStart(a);
      const bStart = getCoalescedStart(b);
      const aMs = aStart ? new Date(aStart).getTime() : 0;
      const bMs = bStart ? new Date(bStart).getTime() : 0;
      return (Number.isNaN(bMs) ? 0 : bMs) - (Number.isNaN(aMs) ? 0 : aMs);
    });
  }, [shifts]);

  const currentShift = useMemo(
    () => sortedShifts.find((s) => isShiftCurrent(s, nowMs)) ?? null,
    [sortedShifts, nowMs]
  );

  const lastShift = sortedShifts[0] ?? null;

  useEffect(() => {
    const interval = window.setInterval(() => {
      setNowMs(Date.now());
    }, 30000);
    return () => window.clearInterval(interval);
  }, []);

  if (isLoading) {
    return (
      <section aria-label="الورديات" className="space-y-4">
        <div className="slanted-shift-bar h-14 bg-[#E5E7EB] animate-pulse" />
        <div className="h-56 rounded-[6px] bg-[#E5E7EB] animate-pulse" />
      </section>
    );
  }

  const activeStart = currentShift ? getCoalescedStart(currentShift) : null;
  const activeEnd = currentShift ? getCoalescedEnd(currentShift) : null;
  const lastStart = lastShift ? getCoalescedStart(lastShift) : null;
  const lastEnd = lastShift ? getCoalescedEnd(lastShift) : null;

  return (
    <section aria-label="الورديات" className="space-y-4">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <h2 className="text-xl font-bold text-[#111827] leading-[1.2]">
          الوردية الحالية وسجل الحضور
        </h2>
        <span className="text-xs font-medium text-[#6B7280] tabular-nums">
          {sortedShifts.length} سجل
        </span>
      </div>

      {error && (
        <div className="rounded-[6px] border border-[#FECACA] bg-[#FEF2F2] p-4 text-sm text-[#DC2626]">
          {sanitizeText(error, 200)}
        </div>
      )}

      {/* Style 4 Diagonal Slanted Current Shift Ribbon Bar (always visible) */}
      <div className="slanted-shift-bar bg-[#111827] text-[#FFFFFF] py-[14px] px-[28px]">
        {currentShift ? (
          <div className="flex flex-wrap items-center justify-center gap-x-3 gap-y-1.5 text-center">
            <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#9CA3AF]">
              <UserCheck className="w-4 h-4 text-[#22C55E] shrink-0" />
              <span>الوردية الحالية</span>
            </span>
            <span aria-hidden="true" className="text-[#4B5563]">
              •
            </span>
            <span className="text-sm sm:text-base font-bold text-[#FFFFFF]">
              {getEmployeeDisplay(currentShift)}
            </span>
            <span className="text-xs sm:text-sm font-bold text-[#22C55E]">
              {sanitizeText(currentShift.status, 40) || 'شغال توا'}
            </span>
            <span aria-hidden="true" className="text-[#4B5563]">
              •
            </span>
            <span dir="ltr" className="text-xs font-medium text-[#D1D5DB] tabular-nums">
              {formatTimeHHMM(activeStart)} - {activeEnd ? formatTimeHHMM(activeEnd) : '--:--'}
            </span>
            <span aria-hidden="true" className="text-[#4B5563]">
              •
            </span>
            <span
              dir="ltr"
              className="text-base sm:text-lg font-extrabold text-[#FFFFFF] leading-[1.2] tabular-nums"
            >
              {calculateShiftHours(activeStart, activeEnd, nowMs)}
            </span>
          </div>
        ) : (
          <div className="flex flex-wrap items-center justify-center gap-x-3 gap-y-1.5 text-center">
            <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#F59E0B]">
              <Clock className="w-4 h-4 text-[#F59E0B] shrink-0" />
              <span>لا يوجد شيفت نشط</span>
            </span>
            <span aria-hidden="true" className="text-[#4B5563]">
              •
            </span>
            <span className="text-sm sm:text-base font-bold text-[#FFFFFF]">
              {getEmployeeDisplay(lastShift)}
            </span>
            {lastShift && (
              <>
                <span aria-hidden="true" className="text-[#4B5563]">
                  •
                </span>
                <span dir="ltr" className="text-xs font-medium text-[#D1D5DB] tabular-nums">
                  {formatTimeHHMM(lastStart)} - {formatTimeHHMM(lastEnd)}
                </span>
                <span aria-hidden="true" className="text-[#4B5563]">
                  •
                </span>
                <span
                  dir="ltr"
                  className="text-base sm:text-lg font-extrabold text-[#FFFFFF] leading-[1.2] tabular-nums"
                >
                  {calculateShiftHours(lastStart, lastEnd, nowMs)}
                </span>
              </>
            )}
          </div>
        )}
      </div>

      {/* Previous Shifts Table */}
      <div className="rounded-[6px] border border-[#E5E7EB] bg-[#FFFFFF] overflow-hidden">
        <div className="px-5 py-3 bg-[#F3F4F6] border-b border-[#E5E7EB] flex items-center justify-between gap-2">
          <h3 className="text-sm font-bold text-[#111827] leading-[1.2]">سجل الورديات السابقة</h3>
          <span className="text-xs font-medium text-[#6B7280] tabular-nums">
            {sortedShifts.length} سجل
          </span>
        </div>

        {sortedShifts.length === 0 ? (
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
                {sortedShifts.map((shift, idx) => {
                  const startVal = getCoalescedStart(shift);
                  const endVal = getCoalescedEnd(shift);
                  const isOpen = isShiftCurrent(shift, nowMs);

                  return (
                    <tr
                      key={`${shift.employee_name ?? 'staff'}-${startVal ?? idx}-${idx}`}
                      className="hover:bg-[#F9FAFB] transition-colors"
                    >
                      <td className="py-3 px-5 font-semibold text-[#111827] whitespace-nowrap">
                        {getEmployeeDisplay(shift)}
                      </td>
                      <td
                        dir="ltr"
                        className="py-3 px-4 text-[#4B5563] text-xs tabular-nums whitespace-nowrap text-right"
                      >
                        {formatTimeHHMM(startVal)}
                      </td>
                      <td className="py-3 px-4 text-xs tabular-nums whitespace-nowrap">
                        {isOpen ? (
                          <span className="text-[#16A34A] font-bold">
                            {endVal ? `مازال شغال (${formatTimeHHMM(endVal)})` : 'مازال شغال'}
                          </span>
                        ) : (
                          <span dir="ltr" className="text-[#6B7280]">
                            {formatTimeHHMM(endVal)}
                          </span>
                        )}
                      </td>
                      <td
                        dir="ltr"
                        className="py-3 px-5 text-left text-xs font-bold text-[#111827] tabular-nums whitespace-nowrap"
                      >
                        {calculateShiftHours(startVal, endVal, nowMs)}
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
