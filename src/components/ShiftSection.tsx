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
        <div className="slanted-shift-bar h-14 bg-[#120A2C]/80 animate-pulse" />
        <div className="h-56 bg-[#0C081F]/80 border border-[#BAE6FD]/25 animate-pulse" />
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
    <section aria-label="الورديات" className="space-y-5">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <div className="flex items-center gap-2.5">
          <span className="system-diamond-mark" aria-hidden="true" />
          <h2 className="text-lg sm:text-xl font-bold text-[#FFFFFF] system-title-glow leading-[1.2]">
            الوردية الحالية وسجل الحضور
          </h2>
        </div>
        <span className="text-xs font-medium text-[#BAE6FD] tabular-nums">
          {sortedShifts.length} سجل
        </span>
      </div>

      {error && (
        <div className="system-window-danger p-4 text-sm text-[#FECDD3]">
          {sanitizeText(error, 200)}
        </div>
      )}

      {/* Style 4 Diagonal Slanted Current Shift Ribbon Bar */}
      <div className="slanted-shift-wrap">
        <div className="slanted-shift-bar bg-gradient-to-b from-[#170C38] to-[#0A051B] text-[#F8FAFC] py-[14px] px-[26px] border-y border-[#C084FC]/70">
          {shiftWindow.isOpen && shiftWindow.shift ? (
            <div className="flex flex-wrap items-center justify-center gap-x-3 gap-y-1.5 text-center">
              <span className="inline-flex items-center gap-1.5 text-sm sm:text-base font-bold text-[#FFFFFF]">
                <UserCheck className="w-4 h-4 text-[#4ADE80] shrink-0" />
                <span>الوردية الحالية: {shiftWindow.employeeName}</span>
              </span>
              <span className="text-xs sm:text-sm font-semibold text-[#BAE6FD] tabular-nums">
                - من <span dir="ltr">{openStartText}</span> إلى الآن
              </span>
              <span aria-hidden="true" className="text-[#C084FC]/60">
                •
              </span>
              <span className="text-xs sm:text-sm font-bold text-[#4ADE80] system-emerald-glow">
                {sanitizeText(shiftWindow.shift.status, 40) || 'شغال توا'}
              </span>
              <span aria-hidden="true" className="text-[#C084FC]/60">
                •
              </span>
              <span
                dir="ltr"
                className="text-base sm:text-lg font-extrabold text-[#FFFFFF] system-title-glow leading-[1.2] tabular-nums"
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
                  <span aria-hidden="true" className="text-[#C084FC]/60">
                    •
                  </span>
                  <span className="text-xs sm:text-sm font-semibold text-[#E0F2FE]">
                    آخر وردية: {shiftWindow.employeeName} - من{' '}
                    <span dir="ltr" className="tabular-nums">
                      {closedStartText}
                    </span>{' '}
                    إلى{' '}
                    <span dir="ltr" className="tabular-nums">
                      {closedEndText}
                    </span>
                  </span>
                  <span aria-hidden="true" className="text-[#C084FC]/60">
                    •
                  </span>
                  <span
                    dir="ltr"
                    className="text-base sm:text-lg font-extrabold text-[#F59E0B] system-gold-glow leading-[1.2] tabular-nums"
                  >
                    {formatCurrency(shiftTotal)}
                  </span>
                </>
              )}
            </div>
          )}
        </div>
      </div>

      {/* Previous Shifts Table inside Shadow Monarch Status Window (no overflow-hidden so violet rails stay visible) */}
      <div className="system-window my-2 p-3 sm:p-4 space-y-3">
        <div className="system-status-plaque px-4 py-2.5 flex items-center justify-between gap-2">
          <div className="flex items-center gap-2.5">
            <span className="system-crest-icon" aria-hidden="true">
              <Clock className="w-3.5 h-3.5 text-[#BAE6FD]" />
            </span>
            <h3 className="text-sm font-bold text-[#FFFFFF] system-title-glow leading-[1.2]">
              سجل الورديات السابقة
            </h3>
          </div>
          <span className="text-xs font-medium text-[#BAE6FD] tabular-nums">
            {sortedShifts.length} سجل
          </span>
        </div>

        {sortedShifts.length === 0 ? (
          <div className="system-inner-frame px-5 py-10 text-center text-sm text-[#94A3B8]">
            ما فيش ورديات مسجلة للمحل هذا توا.
          </div>
        ) : (
          <div className="system-inner-frame table-scroll-x">
            <table className="w-full text-right border-collapse">
              <thead>
                <tr className="border-b border-[#BAE6FD]/25 text-[12px] font-semibold text-[#BAE6FD] bg-[#0C081F]/88">
                  <th className="py-3 px-5 font-semibold">الموظف</th>
                  <th className="py-3 px-4 font-semibold">وقت الدخول</th>
                  <th className="py-3 px-4 font-semibold">وقت الخروج</th>
                  <th className="py-3 px-5 font-semibold text-left">الساعات</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#BAE6FD]/12 text-sm">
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
                      className="hover:bg-[#A855F7]/12 transition-colors"
                    >
                      <td className="py-3 px-5 font-semibold text-[#F8FAFC] whitespace-nowrap">
                        {getShiftEmployeeName(shift)}
                      </td>
                      <td
                        dir="ltr"
                        className="py-3 px-4 text-[#CBD5E1] text-xs tabular-nums whitespace-nowrap text-right"
                      >
                        {rowCrossesMidnight
                          ? formatDayMonthHHMM(startVal)
                          : formatTimeHHMM(startVal)}
                      </td>
                      <td className="py-3 px-4 text-xs tabular-nums whitespace-nowrap">
                        {isOpen ? (
                          <span className="text-[#4ADE80] system-emerald-glow font-bold">
                            مازال شغال
                          </span>
                        ) : (
                          <span dir="ltr" className="text-[#94A3B8]">
                            {rowCrossesMidnight
                              ? formatDayMonthHHMM(endVal)
                              : formatTimeHHMM(endVal)}
                          </span>
                        )}
                      </td>
                      <td
                        dir="ltr"
                        className="py-3 px-5 text-left text-xs font-bold text-[#BAE6FD] tabular-nums whitespace-nowrap"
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
