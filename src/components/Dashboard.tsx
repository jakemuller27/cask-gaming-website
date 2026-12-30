import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { LogOut, RefreshCw, WifiOff } from 'lucide-react';
import { supabase } from '../lib/supabase';
import { extractSqlDate, parseTimestampMs } from '../lib/formatters';
import { sanitizeSafeUrl, sanitizeStoreName } from '../lib/sanitize';
import {
  isWithinShiftWindow,
  resolveShiftWindow,
} from '../lib/shiftWindow';
import type {
  InvoiceRecord,
  LiveDevice,
  SaleRecord,
  ShiftRecord,
  StoreSession,
} from '../types/dashboard';
import { DailySummarySection } from './DailySummarySection';
import { ShiftSection } from './ShiftSection';
import { LiveDevicesSection } from './LiveDevicesSection';
import { LiveSalesSection } from './LiveSalesSection';
import { InvoicesSection } from './InvoicesSection';

const BRAND_LOGO = '/assets/aistudio/Gemini_Generated_Image_95vt8t95vt8t95vt_3a4f76e9.png';

const POLL_INTERVAL_MS = 10_000;
const REQUEST_TIMEOUT_MS = 15_000;
const RETRY_BACKOFF_MS = [5_000, 10_000, 15_000] as const;

interface DashboardProps {
  session: StoreSession;
  onSignOut: () => void;
}

type DashboardTab = 'overview' | 'devices' | 'sales' | 'invoices' | 'shifts';

const NAV_TABS: Array<{ id: DashboardTab; label: string }> = [
  { id: 'overview', label: 'الكل' },
  { id: 'devices', label: 'الأجهزة' },
  { id: 'sales', label: 'المبيعات' },
  { id: 'invoices', label: 'الفواتير' },
  { id: 'shifts', label: 'الورديات' },
];

export function Dashboard({ session, onSignOut }: DashboardProps) {
  const [activeTab, setActiveTab] = useState<DashboardTab>('overview');

  const [shifts, setShifts] = useState<ShiftRecord[]>([]);
  const [devices, setDevices] = useState<LiveDevice[]>([]);
  const [sales, setSales] = useState<SaleRecord[]>([]);
  const [invoices, setInvoices] = useState<InvoiceRecord[]>([]);

  const [lastDeviceSyncAt, setLastDeviceSyncAt] = useState<number>(() => Date.now());
  const [nowMs, setNowMs] = useState<number>(() => Date.now());
  const [isLoading, setIsLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [consecutiveFailures, setConsecutiveFailures] = useState(0);

  const isMountedRef = useRef(true);
  const activeAbortRef = useRef<AbortController | null>(null);
  const requestSeqRef = useRef(0);
  const retryTimerRef = useRef<number | null>(null);
  const realtimeDebounceTimerRef = useRef<number | null>(null);
  const lastFetchAttemptAtRef = useRef(0);
  const consecutiveFailuresRef = useRef(0);

  const storeName = sanitizeStoreName(session.store_name);
  const resolvedLogo = sanitizeSafeUrl(session.logo_url) || BRAND_LOGO;

  const isMissingColumnError = (err: { code?: string; message?: string } | null): boolean => {
    if (!err) return false;
    const msg = String(err.message ?? '').toLowerCase();
    return err.code === '42703' || msg.includes('does not exist');
  };

  const clearRetryTimer = useCallback(() => {
    if (retryTimerRef.current !== null) {
      window.clearTimeout(retryTimerRef.current);
      retryTimerRef.current = null;
    }
  }, []);

  const fetchAllDataRef = useRef<
    (mode?: 'initial' | 'manual' | 'silent') => Promise<void>
  >(async () => {});

  const fetchAllData = useCallback(
    async (mode: 'initial' | 'manual' | 'silent' = 'initial') => {
      if (!supabase || !storeName) {
        if (isMountedRef.current) {
          setIsLoading(false);
          setIsRefreshing(false);
        }
        return;
      }

      // Abort any pending request before starting a new one so requests never stack
      if (activeAbortRef.current) {
        try {
          activeAbortRef.current.abort('superseded');
        } catch {
          // Ignore abort errors
        }
      }

      const controller = new AbortController();
      activeAbortRef.current = controller;
      const mySeq = ++requestSeqRef.current;
      lastFetchAttemptAtRef.current = Date.now();

      let timedOut = false;
      const timeoutId = window.setTimeout(() => {
        timedOut = true;
        try {
          controller.abort('timeout');
        } catch {
          // Ignore abort errors
        }
      }, REQUEST_TIMEOUT_MS);

      if (mode === 'manual') {
        clearRetryTimer();
        setIsRefreshing(true);
      } else if (mode === 'initial') {
        setIsLoading(true);
      }

      let hadFetchFailure = false;

      try {
        const normalizedStore = storeName.trim().toLowerCase();
        const escapedStorePattern = storeName.trim().replace(/[\\%_]/g, (ch) => `\\${ch}`);

        const safeQuery = async <T,>(
          runner: () => PromiseLike<{ data: T | null; error: { code?: string; message?: string } | null }>
        ): Promise<{ data: T | null; error: { code?: string; message?: string } | null; threw: boolean }> => {
          try {
            const res = await runner();
            return { data: res.data, error: res.error, threw: false };
          } catch (err) {
            const msg = err instanceof Error ? err.message : 'Network error';
            return { data: null, error: { message: msg }, threw: true };
          }
        };

        const [shiftsRes, devicesRes, salesRes, invoicesRes] = await Promise.all([
          safeQuery(() =>
            supabase!
              .from('shifts')
              .select('*')
              .ilike('store_name', `%${escapedStorePattern}%`)
              .order('start_time', { ascending: false, nullsFirst: false })
              .order('start_at', { ascending: false, nullsFirst: false })
              .limit(100)
              .abortSignal(controller.signal)
          ),
          safeQuery(() =>
            supabase!
              .from('live_devices')
              .select('*')
              .eq('store_name', storeName)
              .order('device_name', { ascending: true })
              .abortSignal(controller.signal)
          ),
          safeQuery(() =>
            supabase!
              .from('sales')
              .select('*')
              .ilike('store_name', `%${escapedStorePattern}%`)
              .order('created_at', { ascending: false })
              .range(0, 999)
              .abortSignal(controller.signal)
          ),
          safeQuery(() =>
            supabase!
              .from('invoices')
              .select('*')
              .eq('store_name', storeName)
              .order('created_at', { ascending: false })
              .limit(500)
              .abortSignal(controller.signal)
          ),
        ]);

        // If superseded by a newer poll or unmounted, exit cleanly without modifying state
        if (!isMountedRef.current || mySeq !== requestSeqRef.current || (controller.signal.aborted && !timedOut)) {
          return;
        }

        const sortShiftsByStart = (rows: ShiftRecord[]): ShiftRecord[] =>
          rows
            .filter(
              (row) => String(row.store_name ?? '').trim().toLowerCase() === normalizedStore
            )
            .sort((a, b) => {
              const aRaw = (a.start_time && a.start_time.trim()) || (a.start_at && a.start_at.trim()) || '';
              const bRaw = (b.start_time && b.start_time.trim()) || (b.start_at && b.start_at.trim()) || '';
              const aMs = parseTimestampMs(aRaw) ?? 0;
              const bMs = parseTimestampMs(bRaw) ?? 0;
              return bMs - aMs;
            });

        // Shifts: only update on success or missing column; NEVER clear last good data on fetch error
        if (shiftsRes.error || shiftsRes.threw) {
          if (shiftsRes.error && isMissingColumnError(shiftsRes.error)) {
            const fallbackShiftsRes = await safeQuery(() =>
              supabase!
                .from('shifts')
                .select('*')
                .ilike('store_name', `%${escapedStorePattern}%`)
                .limit(100)
                .abortSignal(controller.signal)
            );
            if (!isMountedRef.current || mySeq !== requestSeqRef.current) return;
            if (!fallbackShiftsRes.error && !fallbackShiftsRes.threw && Array.isArray(fallbackShiftsRes.data)) {
              setShifts(sortShiftsByStart(fallbackShiftsRes.data as ShiftRecord[]));
            } else if (fallbackShiftsRes.error && !isMissingColumnError(fallbackShiftsRes.error)) {
              hadFetchFailure = true;
            }
          } else {
            hadFetchFailure = true;
          }
        } else if (Array.isArray(shiftsRes.data)) {
          setShifts(sortShiftsByStart(shiftsRes.data as ShiftRecord[]));
        }

        // Live Devices: keep last good devices on fetch error
        if (devicesRes.error || devicesRes.threw) {
          if (devicesRes.error && isMissingColumnError(devicesRes.error)) {
            setDevices([]);
          } else {
            hadFetchFailure = true;
          }
        } else if (Array.isArray(devicesRes.data)) {
          setDevices(devicesRes.data as LiveDevice[]);
          setLastDeviceSyncAt(Date.now());
        }

        // Sales: keep last good sales on fetch error
        if (salesRes.error || salesRes.threw) {
          if (salesRes.error && isMissingColumnError(salesRes.error)) {
            setSales([]);
          } else {
            hadFetchFailure = true;
          }
        } else {
          let allSalesRows: SaleRecord[] = Array.isArray(salesRes.data)
            ? (salesRes.data as SaleRecord[])
            : [];

          // Paginate if store has >= 1000 sales rows so SUM(total) is exact
          let offset = 1000;
          let paginationFailed = false;
          while (allSalesRows.length === offset && offset < 5000) {
            if (controller.signal.aborted) {
              paginationFailed = true;
              break;
            }
            const nextPage = await safeQuery(() =>
              supabase!
                .from('sales')
                .select('*')
                .ilike('store_name', `%${escapedStorePattern}%`)
                .order('created_at', { ascending: false })
                .range(offset, offset + 999)
                .abortSignal(controller.signal)
            );
            if (nextPage.error || nextPage.threw) {
              paginationFailed = true;
              break;
            }
            if (!Array.isArray(nextPage.data) || nextPage.data.length === 0) {
              break;
            }
            allSalesRows = allSalesRows.concat(nextPage.data as SaleRecord[]);
            offset += 1000;
          }

          if (!isMountedRef.current || mySeq !== requestSeqRef.current) return;

          if (paginationFailed) {
            hadFetchFailure = true;
          } else {
            setSales(
              allSalesRows.filter(
                (row) => String(row.store_name ?? '').trim().toLowerCase() === normalizedStore
              )
            );
          }
        }

        // Invoices: keep last good invoices on fetch error
        if (invoicesRes.error || invoicesRes.threw) {
          if (invoicesRes.error && isMissingColumnError(invoicesRes.error)) {
            setInvoices([]);
          } else {
            hadFetchFailure = true;
          }
        } else if (Array.isArray(invoicesRes.data)) {
          setInvoices(invoicesRes.data as InvoiceRecord[]);
        }
      } catch {
        if (!isMountedRef.current || mySeq !== requestSeqRef.current || (controller.signal.aborted && !timedOut)) {
          return;
        }
        hadFetchFailure = true;
      } finally {
        window.clearTimeout(timeoutId);

        const isCurrentAndAlive =
          isMountedRef.current &&
          mySeq === requestSeqRef.current &&
          (!controller.signal.aborted || timedOut);

        if (isCurrentAndAlive) {
          if (activeAbortRef.current === controller) {
            activeAbortRef.current = null;
          }
          setIsLoading(false);
          setIsRefreshing(false);

          if (hadFetchFailure) {
            const nextFailures = consecutiveFailuresRef.current + 1;
            consecutiveFailuresRef.current = nextFailures;
            setConsecutiveFailures(nextFailures);

            // Exponential backoff retry: 5s -> 10s -> 15s
            clearRetryTimer();
            const delayIndex = Math.min(nextFailures - 1, RETRY_BACKOFF_MS.length - 1);
            const retryDelay = RETRY_BACKOFF_MS[delayIndex];
            retryTimerRef.current = window.setTimeout(() => {
              retryTimerRef.current = null;
              if (isMountedRef.current) {
                void fetchAllDataRef.current('silent');
              }
            }, retryDelay);
          } else {
            consecutiveFailuresRef.current = 0;
            setConsecutiveFailures(0);
            clearRetryTimer();
          }
        }
      }
    },
    [storeName, clearRetryTimer]
  );

  fetchAllDataRef.current = fetchAllData;

  const scheduleCoalescedRefresh = useCallback(() => {
    if (!isMountedRef.current) return;
    if (realtimeDebounceTimerRef.current !== null) {
      window.clearTimeout(realtimeDebounceTimerRef.current);
    }

    const elapsed = Date.now() - lastFetchAttemptAtRef.current;
    const waitMs = elapsed >= POLL_INTERVAL_MS ? 400 : POLL_INTERVAL_MS - elapsed;

    realtimeDebounceTimerRef.current = window.setTimeout(() => {
      realtimeDebounceTimerRef.current = null;
      if (isMountedRef.current) {
        void fetchAllDataRef.current('silent');
      }
    }, waitMs);
  }, []);

  useEffect(() => {
    isMountedRef.current = true;
    if (!supabase || !storeName) return;

    void fetchAllData('initial');

    // Calm 10s background poll (never every 1-2s; skips when backoff timer is active or tab hidden)
    const pollInterval = window.setInterval(() => {
      if (!isMountedRef.current) return;
      if (document.visibilityState === 'hidden') return;
      if (consecutiveFailuresRef.current > 0) return;
      if (Date.now() - lastFetchAttemptAtRef.current < POLL_INTERVAL_MS - 1000) return;
      void fetchAllDataRef.current('silent');
    }, POLL_INTERVAL_MS);

    const handleOnlineOrVisible = () => {
      if (!isMountedRef.current) return;
      if (document.visibilityState === 'visible' && navigator.onLine !== false) {
        void fetchAllDataRef.current('silent');
      }
    };

    window.addEventListener('online', handleOnlineOrVisible);
    document.addEventListener('visibilitychange', handleOnlineOrVisible);

    return () => {
      isMountedRef.current = false;
      window.clearInterval(pollInterval);
      window.removeEventListener('online', handleOnlineOrVisible);
      document.removeEventListener('visibilitychange', handleOnlineOrVisible);
      clearRetryTimer();
      if (realtimeDebounceTimerRef.current !== null) {
        window.clearTimeout(realtimeDebounceTimerRef.current);
        realtimeDebounceTimerRef.current = null;
      }
      if (activeAbortRef.current) {
        try {
          activeAbortRef.current.abort('unmount');
        } catch {
          // Ignore
        }
        activeAbortRef.current = null;
      }
    };
  }, [fetchAllData, storeName, clearRetryTimer]);

  // Resilient Realtime subscription with automatic re-subscribe on CLOSED / ERROR / TIMED_OUT
  useEffect(() => {
    if (!supabase || !storeName) return;
    const client = supabase;

    let active = true;
    let currentChannel: ReturnType<typeof client.channel> | null = null;
    let reconnectTimer: number | null = null;
    let channelSeq = 0;

    const cleanupChannel = () => {
      if (currentChannel) {
        try {
          void client.removeChannel(currentChannel);
        } catch {
          // Ignore removeChannel failures
        }
        currentChannel = null;
      }
    };

    const connectRealtime = (attempt: number = 0) => {
      if (!active) return;
      cleanupChannel();

      const suffix = ++channelSeq;
      try {
        const channel = client
          .channel(`live-${suffix}`)
          .on('postgres_changes', { event: '*', schema: 'public', table: 'live_devices' }, () => {
            scheduleCoalescedRefresh();
          })
          .on('postgres_changes', { event: '*', schema: 'public', table: 'shifts' }, () => {
            scheduleCoalescedRefresh();
          })
          .on('postgres_changes', { event: '*', schema: 'public', table: 'sales' }, () => {
            scheduleCoalescedRefresh();
          })
          .on('postgres_changes', { event: '*', schema: 'public', table: 'invoices' }, () => {
            scheduleCoalescedRefresh();
          });

        currentChannel = channel;

        channel.subscribe((status: string) => {
          if (!active) return;

          if (status === 'SUBSCRIBED') {
            if (attempt > 0) {
              scheduleCoalescedRefresh();
            }
            return;
          }

          if (
            status === 'CLOSED' ||
            status === 'CHANNEL_ERROR' ||
            status === 'ERROR' ||
            status === 'TIMED_OUT'
          ) {
            if (reconnectTimer !== null) {
              window.clearTimeout(reconnectTimer);
            }
            const delayIndex = Math.min(attempt, RETRY_BACKOFF_MS.length - 1);
            const delay = RETRY_BACKOFF_MS[delayIndex];
            reconnectTimer = window.setTimeout(() => {
              reconnectTimer = null;
              if (active) {
                connectRealtime(attempt + 1);
              }
            }, delay);
          }
        });
      } catch {
        if (!active) return;
        const delayIndex = Math.min(attempt, RETRY_BACKOFF_MS.length - 1);
        reconnectTimer = window.setTimeout(() => {
          reconnectTimer = null;
          if (active) {
            connectRealtime(attempt + 1);
          }
        }, RETRY_BACKOFF_MS[delayIndex]);
      }
    };

    connectRealtime(0);

    return () => {
      active = false;
      if (reconnectTimer !== null) {
        window.clearTimeout(reconnectTimer);
        reconnectTimer = null;
      }
      cleanupChannel();
    };
  }, [storeName, scheduleCoalescedRefresh]);

  useEffect(() => {
    const timer = window.setInterval(() => {
      setNowMs(Date.now());
    }, 30_000);
    return () => window.clearInterval(timer);
  }, []);

  const shiftWindow = useMemo(() => resolveShiftWindow(shifts, nowMs), [shifts, nowMs]);

  const shiftSales = useMemo(
    () => sales.filter((sale) => isWithinShiftWindow(sale.created_at, shiftWindow)),
    [sales, shiftWindow]
  );

  const shiftInvoices = useMemo(
    () => invoices.filter((inv) => isWithinShiftWindow(inv.created_at, shiftWindow)),
    [invoices, shiftWindow]
  );

  const shiftTotal = useMemo(
    () =>
      shiftSales.reduce((sum, sale) => {
        const amt = Number(sale.total);
        return Number.isFinite(amt) && amt > 0 ? sum + amt : sum;
      }, 0),
    [shiftSales]
  );

  const hasNextDaySales = useMemo(() => {
    const startDate = extractSqlDate(shiftWindow.shiftStart);
    if (!startDate) return false;
    return shiftSales.some((sale) => {
      const d = extractSqlDate(sale.created_at);
      return Boolean(d && d !== startDate);
    });
  }, [shiftSales, shiftWindow.shiftStart]);

  return (
    <div className="min-h-screen system-backdrop text-[#F0F9FF] overflow-x-hidden">
      {/* Holographic Top Command Bar */}
      <header className="sticky top-0 z-30 border-b border-[#38BDF8]/30 bg-[#050C1F]/92 backdrop-blur-md shadow-[0_6px_24px_-12px_rgba(14,165,233,0.45)]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-6">
          {/* Zone 1: Store Logo + Name */}
          <button
            type="button"
            onClick={() => setActiveTab('overview')}
            className="flex items-center gap-3 min-w-0 cursor-pointer text-right shrink-0"
          >
            <img
              src={resolvedLogo}
              alt={storeName}
              referrerPolicy="no-referrer"
              className="w-10 h-10 object-cover bg-[#050B18] border border-[#38BDF8]/45 shrink-0"
            />
            <span className="font-bold text-base text-[#F0F9FF] system-title-glow truncate whitespace-nowrap">
              {storeName}
            </span>
          </button>

          {/* Zone 2: Clean Single-Line Nav Links */}
          <nav
            aria-label="أقسام لوحة التحكم"
            className="hidden md:flex items-center gap-7 text-sm font-semibold h-full"
          >
            {NAV_TABS.map((tab) => {
              const isActive = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setActiveTab(tab.id)}
                  className={`h-full inline-flex items-center border-b-2 transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                    isActive
                      ? 'text-[#38BDF8] border-[#38BDF8] font-bold system-title-glow'
                      : 'text-[#94A3B8] border-transparent hover:text-[#F0F9FF]'
                  }`}
                >
                  {tab.label}
                </button>
              );
            })}
          </nav>

          {/* Zone 3: Sign Out Action Button */}
          <div className="flex items-center shrink-0">
            <button
              type="button"
              onClick={onSignOut}
              className="system-btn-secondary inline-flex items-center gap-2 px-4 py-2 min-h-[38px] text-xs sm:text-sm font-semibold cursor-pointer whitespace-nowrap shrink-0"
            >
              <LogOut className="w-4 h-4 text-[#38BDF8]" />
              <span>تسجيل خروج</span>
            </button>
          </div>
        </div>
      </header>

      {/* Mobile horizontal nav strip */}
      <nav
        aria-label="أقسام الموبايل"
        className="md:hidden border-b border-[#38BDF8]/25 bg-[#050C1F]/90 px-4 py-2.5 overflow-x-auto flex items-center gap-2"
      >
        {NAV_TABS.map((tab) => {
          const isActive = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveTab(tab.id)}
              className={`px-3.5 py-1.5 min-h-[34px] text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap shrink-0 border ${
                isActive
                  ? 'bg-[#0EA5E9]/25 border-[#38BDF8] text-[#F0F9FF]'
                  : 'border-transparent text-[#94A3B8] hover:text-[#F0F9FF]'
              }`}
            >
              {tab.label}
            </button>
          );
        })}
      </nav>

      {/* Main Content Workspace */}
      <main className="max-w-7xl mx-auto px-4 sm:px-6 py-7 sm:py-9 space-y-8">
        {/* Non-blocking amber reconnect banner (keeps last good data on screen, never shows red error box) */}
        {consecutiveFailures > 0 && (
          <div
            role="status"
            aria-live="polite"
            className="system-window-warning flex flex-wrap items-center justify-between gap-3 px-4 py-2.5 text-xs font-semibold text-[#FDE68A]"
          >
            <div className="inline-flex items-center gap-2">
              <WifiOff className="w-4 h-4 text-[#F59E0B] shrink-0" />
              <span>
                {consecutiveFailures >= 3
                  ? 'تأكد من النت - جارٍ المحاولة...'
                  : 'جارٍ إعادة الاتصال...'}
              </span>
            </div>

            {consecutiveFailures >= 3 && (
              <button
                type="button"
                onClick={() => void fetchAllData('manual')}
                disabled={isRefreshing}
                className="system-btn-primary inline-flex items-center gap-1.5 px-3 py-1 text-xs font-semibold cursor-pointer whitespace-nowrap"
              >
                <RefreshCw className={`w-3.5 h-3.5 ${isRefreshing ? 'animate-spin' : ''}`} />
                <span>تحديث البيانات</span>
              </button>
            )}
          </div>
        )}

        <div className="space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <h1 className="text-2xl sm:text-3xl font-extrabold text-[#F0F9FF] system-title-glow text-balance leading-[1.2]">
                {activeTab === 'overview' && 'متابعة الصالة لايف'}
                {activeTab === 'devices' && 'الأجهزة والشاشات الشغالة'}
                {activeTab === 'sales' && 'حركة المبيعات واليومية'}
                {activeTab === 'invoices' && 'سجل الفواتير'}
                {activeTab === 'shifts' && 'الورديات والحضور'}
              </h1>
              <p className="mt-1.5 text-xs sm:text-sm font-medium text-[#94A3B8] leading-[1.4]">
                {storeName}
                {session.website_expiry
                  ? ` · ${session.is_trial ? 'فترة تجريبية' : 'اشتراك الموقع'} ساري لعند ${new Date(session.website_expiry).toLocaleDateString('en-US')}`
                  : session.is_trial
                    ? ' · فترة تجريبية'
                    : ''}
              </p>
            </div>

            <button
              type="button"
              onClick={() => void fetchAllData('manual')}
              disabled={isRefreshing}
              className="system-btn-primary self-start sm:self-auto inline-flex items-center gap-2 px-5 py-2 min-h-[40px] text-xs sm:text-sm font-semibold cursor-pointer whitespace-nowrap shrink-0"
            >
              <RefreshCw
                className={`w-4 h-4 text-[#38BDF8] ${isRefreshing ? 'animate-spin' : ''}`}
              />
              <span>{isRefreshing ? 'جاري التحديث...' : 'تحديث البيانات'}</span>
            </button>
          </div>
          <div className="system-divider" />
        </div>

        {(activeTab === 'overview' || activeTab === 'shifts') && (
          <ShiftSection
            shifts={shifts}
            shiftWindow={shiftWindow}
            shiftTotal={shiftTotal}
            hasNextDaySales={hasNextDaySales}
            isLoading={isLoading}
            error={null}
          />
        )}

        {(activeTab === 'overview' || activeTab === 'sales') && (
          <DailySummarySection
            sales={shiftSales}
            shiftWindow={shiftWindow}
            isLoading={isLoading}
          />
        )}

        {(activeTab === 'overview' || activeTab === 'devices') && (
          <LiveDevicesSection
            devices={devices}
            lastSyncAt={lastDeviceSyncAt}
            isLoading={isLoading}
            error={null}
          />
        )}

        {(activeTab === 'overview' || activeTab === 'sales') && (
          <LiveSalesSection sales={shiftSales} isLoading={isLoading} error={null} />
        )}

        {(activeTab === 'overview' || activeTab === 'invoices') && (
          <InvoicesSection
            invoices={shiftInvoices}
            storeName={storeName}
            logoUrl={resolvedLogo}
            isLoading={isLoading}
            error={null}
          />
        )}
      </main>
    </div>
  );
}
