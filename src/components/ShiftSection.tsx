import { useEffect, useMemo, useState } from 'react';
import { Clock, UserCheck } from 'lucide-react';
import type { ShiftRecord } from '../types/dashboard';
import {
  calculateShiftHours,
  extractSqlDate,
  formatCurrency,
  formatDayMonthHHMM,
  formatTimeHHMM,
} from '../lib/formatters';
import {
  getCoalescedShiftEnd,
  getCoalescedShiftStart,
  getShiftEmployeeName,
  isShiftOpen,
  sortShiftsDescending,
  type ActiveShiftWindow,
} from '../lib/shiftWindow';
import { sanitizeText } from '../lib/sanitize';

interface ShiftSectionProps {
  shifts: ShiftRecord[];
  shiftWindow: ActiveShiftWindow;
  shiftTotal: number;
  hasNextDaySales: boolean;
  isLoading: boolean;
  error: string | null;
}

export function ShiftSection({
  shifts,
  shiftWindow,
  shiftTotal,
  hasNextDaySales,
  isLoading,
  error,
}: ShiftSectionProps) {
  const [nowMs, setNowMs] = useState(() => Date.now());

  const sortedShifts = useMemo(() => sortShiftsDescending(shifts), [shifts]);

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

  const showOpenDates = shiftWindow.crossesMidnight || hasNextDaySales;
  const openStartText = shiftWindow.shiftStart
    ? showOpenDates
      ? formatDayMonthHHMM(shiftWindow.shiftStart)
      : formatTimeHHMM(shiftWindow.shiftStart)
    : '--:--';

  const closedCrossesMidnight = shiftWindow.crossesMidnight;
  const closedStartText = shiftWindow.shiftStart
    ? closedCrossesMidnight
      ? formatDayMonthHHMM(shiftWindow.shiftStart)
      : formatTimeHHMM(shiftWindow.shiftStart)
    : '--:--';
  const closedEndText = shiftWindow.shiftEnd
    ? closedCrossesMidnight
      ? formatDayMonthHHMM(shiftWindow.shiftEnd)
      : formatTimeHHMM(shiftWindow.shiftEnd)
    : '--:--';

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

      {/* Style 4 Diagonal Slanted Current Shift Ribbon Bar */}
      <div className="slanted-shift-bar bg-[#111827] text-[#FFFFFF] py-[14px] px-[28px]">
        {shiftWindow.isOpen && shiftWindow.shift ? (
          <div className="flex flex-wrap items-center justify-center gap-x-3 gap-y-1.5 text-center">
            <span className="inline-flex items-center gap-1.5 text-sm sm:text-base font-bold text-[#FFFFFF]">
              <UserCheck className="w-4 h-4 text-[#22C55E] shrink-0" />
              <span>الوردية الحالية: {shiftWindow.employeeName}</span>
            </span>
            <span className="text-xs sm:text-sm font-semibold text-[#D1D5DB] tabular-nums">
              - من <span dir="ltr">{openStartText}</span> إلى الآن
            </span>
            <span aria-hidden="true" className="text-[#4B5563]">
              •
            </span>
            <span className="text-xs sm:text-sm font-bold text-[#22C55E]">
              {sanitizeText(shiftWindow.shift.status, 40) || 'شغال توا'}
            </span>
            <span aria-hidden="true" className="text-[#4B5563]">
              •
            </span>
            <span
              dir="ltr"
              className="text-base sm:text-lg font-extrabold text-[#FFFFFF] leading-[1.2] tabular-nums"
            >
              {calculateShiftHours(shiftWindow.shiftStart, null, nowMs)}
            </span>
          </div>
        ) : (
          <div className="flex flex-wrap items-center justify-center gap-x-3 gap-y-1.5 text-center">
            <span className="inline-flex items-center gap-1.5 text-xs sm:text-sm font-bold text-[#F59E0B]">
              <Clock className="w-4 h-4 text-[#F59E0B] shrink-0" />
              <span>لا توجد وردية مفتوحة - افتح وردية من الكاشير</span>
            </span>
            {shiftWindow.shift && (
              <>
                <span aria-hidden="true" className="text-[#4B5563]">
                  •
                </span>
                <span className="text-xs sm:text-sm font-semibold text-[#E5E7EB]">
                  آخر وردية: {shiftWindow.employeeName} - من{' '}
                  <span dir="ltr" className="tabular-nums">
                    {closedStartText}
                  </span>{' '}
                  إلى{' '}
                  <span dir="ltr" className="tabular-nums">
                    {closedEndText}
                  </span>
                </span>
                <span aria-hidden="true" className="text-[#4B5563]">
                  •
                </span>
                <span
                  dir="ltr"
                  className="text-base sm:text-lg font-extrabold text-[#F59E0B] leading-[1.2] tabular-nums"
                >
                  {formatCurrency(shiftTotal)}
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
                  const startVal = getCoalescedShiftStart(shift);
                  const endVal = getCoalescedShiftEnd(shift);
                  const isOpen = isShiftOpen(shift, nowMs);
                  const rowCrossesMidnight = Boolean(
                    startVal &&
                      endVal &&
                      extractSqlDate(startVal) &&
                      extractSqlDate(endVal) &&
                      extractSqlDate(startVal) !== extractSqlDate(endVal)
                  );

                  return (
                    <tr
                      key={`${shift.employee_name ?? 'staff'}-${startVal ?? idx}-${idx}`}
                      className="hover:bg-[#F9FAFB] transition-colors"
                    >
                      <td className="py-3 px-5 font-semibold text-[#111827] whitespace-nowrap">
                        {getShiftEmployeeName(shift)}
                      </td>
                      <td
                        dir="ltr"
                        className="py-3 px-4 text-[#4B5563] text-xs tabular-nums whitespace-nowrap text-right"
                      >
                        {rowCrossesMidnight
                          ? formatDayMonthHHMM(startVal)
                          : formatTimeHHMM(startVal)}
                      </td>
                      <td className="py-3 px-4 text-xs tabular-nums whitespace-nowrap">
                        {isOpen ? (
                          <span className="text-[#16A34A] font-bold">مازال شغال</span>
                        ) : (
                          <span dir="ltr" className="text-[#6B7280]">
                            {rowCrossesMidnight
                              ? formatDayMonthHHMM(endVal)
                              : formatTimeHHMM(endVal)}
                          </span>
                        )}
                      </td>
                      <td
                        dir="ltr"
                        className="py-3 px-5 text-left text-xs font-bold text-[#111827] tabular-nums whitespace-nowrap"
                      >
                        {calculateShiftHours(startVal, isOpen ? null : endVal, nowMs)}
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
