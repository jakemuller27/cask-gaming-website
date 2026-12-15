import type { ShiftRecord } from '../types/dashboard';
import { extractSqlDate, getCurrentSqlDate, parseTimestampMs } from './formatters';
import { sanitizeEmployeeName } from './sanitize';

export interface ActiveShiftWindow {
  shift: ShiftRecord | null;
  isOpen: boolean;
  shiftStart: string | null;
  shiftEnd: string | null;
  shiftStartMs: number | null;
  shiftEndMs: number | null;
  employeeName: string;
  crossesMidnight: boolean;
}

export function getCoalescedShiftStart(shift: ShiftRecord): string | null {
  const sTime = typeof shift.start_time === 'string' ? shift.start_time.trim() : '';
  if (sTime) return sTime;
  const sAt = typeof shift.start_at === 'string' ? shift.start_at.trim() : '';
  return sAt || null;
}

export function getCoalescedShiftEnd(shift: ShiftRecord): string | null {
  const eTime = typeof shift.end_time === 'string' ? shift.end_time.trim() : '';
  if (eTime) return eTime;
  const eAt = typeof shift.end_at === 'string' ? shift.end_at.trim() : '';
  return eAt || null;
}

export function getShiftEmployeeName(shift: ShiftRecord | null | undefined): string {
  if (!shift) return 'موظف';
  return sanitizeEmployeeName(shift.employee_name) || 'موظف';
}

export function isShiftOpen(shift: ShiftRecord, nowMs: number = Date.now()): boolean {
  const endVal = getCoalescedShiftEnd(shift);
  const statusLower = String(shift.status ?? '').trim().toLowerCase();

  if (statusLower === 'open' || statusLower === 'active') {
    if (!endVal) return true;
    const endMs = parseTimestampMs(endVal);
    return endMs === null || endMs > nowMs;
  }

  if (statusLower === 'closed') {
    return false;
  }

  if (!endVal) return true;
  const endMs = parseTimestampMs(endVal);
  if (endMs === null) return false;
  return endMs > nowMs;
}

export function sortShiftsDescending(shifts: ShiftRecord[]): ShiftRecord[] {
  return [...shifts].sort((a, b) => {
    const aMs = parseTimestampMs(getCoalescedShiftStart(a)) ?? 0;
    const bMs = parseTimestampMs(getCoalescedShiftStart(b)) ?? 0;
    return bMs - aMs;
  });
}

export function resolveShiftWindow(
  shifts: ShiftRecord[],
  nowMs: number = Date.now()
): ActiveShiftWindow {
  const sorted = sortShiftsDescending(shifts);
  const openShift = sorted.find((s) => isShiftOpen(s, nowMs)) ?? null;

  if (openShift) {
    const shiftStart = getCoalescedShiftStart(openShift);
    const shiftStartMs = parseTimestampMs(shiftStart);
    const startDate = extractSqlDate(shiftStart);
    const todayDate = getCurrentSqlDate();
    return {
      shift: openShift,
      isOpen: true,
      shiftStart,
      shiftEnd: null,
      shiftStartMs,
      shiftEndMs: null,
      employeeName: getShiftEmployeeName(openShift),
      crossesMidnight: Boolean(startDate && todayDate && startDate !== todayDate),
    };
  }

  const lastShift = sorted[0] ?? null;
  if (!lastShift) {
    return {
      shift: null,
      isOpen: false,
      shiftStart: null,
      shiftEnd: null,
      shiftStartMs: null,
      shiftEndMs: null,
      employeeName: 'موظف',
      crossesMidnight: false,
    };
  }

  const shiftStart = getCoalescedShiftStart(lastShift);
  const shiftEnd = getCoalescedShiftEnd(lastShift);
  const startDate = extractSqlDate(shiftStart);
  const endDate = extractSqlDate(shiftEnd);

  return {
    shift: lastShift,
    isOpen: false,
    shiftStart,
    shiftEnd,
    shiftStartMs: parseTimestampMs(shiftStart),
    shiftEndMs: parseTimestampMs(shiftEnd),
    employeeName: getShiftEmployeeName(lastShift),
    crossesMidnight: Boolean(startDate && endDate && startDate !== endDate),
  };
}

export function isWithinShiftWindow(
  createdAt: string | null | undefined,
  window: ActiveShiftWindow
): boolean {
  if (!window.shift || window.shiftStartMs === null) return false;
  const rowMs = parseTimestampMs(createdAt);
  if (rowMs === null) return false;
  if (rowMs < window.shiftStartMs) return false;
  if (window.shiftEndMs !== null && rowMs > window.shiftEndMs) return false;
  return true;
}
