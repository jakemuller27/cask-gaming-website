import type { LiveDevice } from '../types/dashboard';

export function formatCurrency(value: number | string | null | undefined): string {
  const num = typeof value === 'number' ? value : Number(value ?? 0);
  const safe = Number.isFinite(num) ? num : 0;
  const formatted = new Intl.NumberFormat('en-US', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(safe);
  return `${formatted} د.ل`;
}

export function formatTimeOnly(iso: string | null | undefined): string {
  if (!iso) return '—';
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return String(iso);
  return date.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' });
}

export function parseTimestampMs(iso: string | null | undefined): number | null {
  if (!iso) return null;
  const trimmed = String(iso).trim();
  if (!trimmed) return null;
  const normalized = /^\d{4}-\d{2}-\d{2} /.test(trimmed)
    ? trimmed.replace(' ', 'T')
    : trimmed;
  const ms = new Date(normalized).getTime();
  return Number.isNaN(ms) ? null : ms;
}

export function formatTimeHHMM(iso: string | null | undefined): string {
  if (!iso) return '--:--';
  const trimmed = String(iso).trim();
  if (!trimmed) return '--:--';
  const timeOnlyMatch = trimmed.match(/^(\d{1,2}):(\d{2})(?::\d{2})?$/);
  if (timeOnlyMatch) {
    return `${timeOnlyMatch[1].padStart(2, '0')}:${timeOnlyMatch[2]}`;
  }
  const wallClockMatch = trimmed.match(/^\d{4}-\d{2}-\d{2}[T ](\d{2}):(\d{2})/);
  if (wallClockMatch && !/[Zz]|[+-]\d{2}:?\d{2}$/.test(trimmed)) {
    return `${wallClockMatch[1]}:${wallClockMatch[2]}`;
  }
  const normalized = /^\d{4}-\d{2}-\d{2} /.test(trimmed)
    ? trimmed.replace(' ', 'T')
    : trimmed;
  const date = new Date(normalized);
  if (Number.isNaN(date.getTime())) return trimmed;
  const hh = String(date.getHours()).padStart(2, '0');
  const mm = String(date.getMinutes()).padStart(2, '0');
  return `${hh}:${mm}`;
}

export function formatDayMonthHHMM(iso: string | null | undefined): string {
  if (!iso) return '--/-- --:--';
  const trimmed = String(iso).trim();
  if (!trimmed) return '--/-- --:--';
  const wallClockMatch = trimmed.match(/^\d{4}-(\d{2})-(\d{2})[T ](\d{2}):(\d{2})/);
  if (wallClockMatch && !/[Zz]|[+-]\d{2}:?\d{2}$/.test(trimmed)) {
    const [, month, day, hh, mm] = wallClockMatch;
    return `${day}/${month} ${hh}:${mm}`;
  }
  const normalized = /^\d{4}-\d{2}-\d{2} /.test(trimmed)
    ? trimmed.replace(' ', 'T')
    : trimmed;
  const date = new Date(normalized);
  if (Number.isNaN(date.getTime())) return trimmed;
  const day = String(date.getDate()).padStart(2, '0');
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const hh = String(date.getHours()).padStart(2, '0');
  const mm = String(date.getMinutes()).padStart(2, '0');
  return `${day}/${month} ${hh}:${mm}`;
}

export function formatDateTime(iso: string | null | undefined): string {
  if (!iso) return '—';
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return String(iso);
  return date.toLocaleString('en-US', {
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

export function formatDateOnly(iso: string | null | undefined): string {
  if (!iso) return '—';
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return String(iso);
  return date.toLocaleDateString('en-US', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  });
}

export function calculateShiftHours(
  startIso: string | null | undefined,
  endIso: string | null | undefined,
  nowMs: number = Date.now()
): string {
  const start = parseTimestampMs(startIso);
  const end = endIso ? parseTimestampMs(endIso) : nowMs;
  if (start === null || end === null || end < start) return '0.00 س';
  const hours = (end - start) / (1000 * 60 * 60);
  return `${hours.toFixed(2)} س`;
}

export function formatSecondsToClock(totalSeconds: number): string {
  const safe = Math.max(0, Math.floor(totalSeconds));
  const hrs = Math.floor(safe / 3600);
  const mins = Math.floor((safe % 3600) / 60);
  const secs = safe % 60;
  const pad = (n: number) => String(n).padStart(2, '0');
  return hrs > 0 ? `${pad(hrs)}:${pad(mins)}:${pad(secs)}` : `${pad(mins)}:${pad(secs)}`;
}

export function parseTimerBaseSeconds(timerLeft: number | string | null | undefined): number | null {
  if (timerLeft === null || timerLeft === undefined || timerLeft === '') {
    return null;
  }
  if (typeof timerLeft === 'number') {
    return Number.isFinite(timerLeft) ? Math.max(0, timerLeft) : null;
  }
  const trimmed = String(timerLeft).trim();
  if (!trimmed) return null;

  if (/^\d+:\d{2}(:\d{2})?$/.test(trimmed)) {
    const parts = trimmed.split(':').map(Number);
    if (parts.length === 3) {
      return parts[0] * 3600 + parts[1] * 60 + parts[2];
    }
    return parts[0] * 60 + parts[1];
  }

  const parsed = Number(trimmed);
  return Number.isFinite(parsed) ? Math.max(0, parsed) : null;
}

export function computeLiveTimerDisplay(
  timerLeft: number | string | null | undefined,
  status: string | null | undefined,
  secondsSinceSync: number
): string {
  if (String(status ?? '').toLowerCase() !== 'playing') {
    return '00:00';
  }
  const baseSeconds = parseTimerBaseSeconds(timerLeft);
  if (baseSeconds === null) {
    return 'مفتوح';
  }
  const remaining = Math.max(0, baseSeconds - secondsSinceSync);
  return formatSecondsToClock(remaining);
}

export interface DeviceSessionMetrics {
  isPlaying: boolean;
  timerDisplay: string;
  progressPercent: number;
  amountValue: number;
  amountDisplay: string;
  isTimeUp: boolean;
}

export function computeDeviceSessionMetrics(
  device: LiveDevice,
  nowMs: number,
  lastSyncAt: number
): DeviceSessionMetrics {
  const isPlaying = String(device.status ?? '').toLowerCase() === 'playing';
  const rate = Number(device.price_per_hour ?? 0) || 0;

  if (!isPlaying) {
    return {
      isPlaying: false,
      timerDisplay: '00:00',
      progressPercent: 0,
      amountValue: 0,
      amountDisplay: formatCurrency(0),
      isTimeUp: false,
    };
  }

  const secondsSinceSync = Math.max(0, Math.floor((nowMs - lastSyncAt) / 1000));
  const baseSeconds = parseTimerBaseSeconds(device.timer_left);
  const startMs = device.start_time ? new Date(device.start_time).getTime() : NaN;
  const hasValidStart = !Number.isNaN(startMs);

  let timerDisplay = 'مفتوح';
  let progressPercent = 0;
  let elapsedHours = 0;
  let isTimeUp = false;

  if (baseSeconds !== null) {
    const remaining = Math.max(0, baseSeconds - secondsSinceSync);
    timerDisplay = formatSecondsToClock(remaining);
    isTimeUp = remaining === 0;

    if (hasValidStart) {
      const elapsedAtSync = Math.max(0, (lastSyncAt - startMs) / 1000);
      const elapsedNow = Math.max(0, (nowMs - startMs) / 1000);
      const totalDuration = Math.max(1, elapsedAtSync + baseSeconds);
      progressPercent = isTimeUp
        ? 100
        : Math.min(100, Math.max(2, (elapsedNow / totalDuration) * 100));
      elapsedHours = elapsedNow / 3600;
    } else {
      progressPercent = isTimeUp
        ? 100
        : baseSeconds > 0
          ? Math.min(100, Math.max(2, (secondsSinceSync / baseSeconds) * 100))
          : 100;
      elapsedHours = baseSeconds / 3600;
    }
  } else if (hasValidStart) {
    // Open session without fixed end time: show elapsed clock & hourly progress cycle
    const elapsedSec = Math.max(0, Math.floor((nowMs - startMs) / 1000));
    timerDisplay = formatSecondsToClock(elapsedSec);
    elapsedHours = elapsedSec / 3600;
    progressPercent = Math.max(3, ((elapsedSec % 3600) / 3600) * 100);
  }

  const amountValue = rate > 0 ? elapsedHours * rate : 0;

  return {
    isPlaying: true,
    timerDisplay,
    progressPercent,
    amountValue,
    amountDisplay: formatCurrency(amountValue),
    isTimeUp,
  };
}

export function extractSqlDate(ts: string | null | undefined): string | null {
  if (!ts) return null;
  const trimmed = String(ts).trim();
  const match = trimmed.match(/^(\d{4}-\d{2}-\d{2})/);
  if (match) return match[1];
  const d = new Date(trimmed);
  if (Number.isNaN(d.getTime())) return null;
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

export function getCurrentSqlDate(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const day = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

export function isTodayLocal(iso: string | null | undefined): boolean {
  const rowDate = extractSqlDate(iso);
  if (!rowDate) return false;
  return rowDate === getCurrentSqlDate();
}
