import { useCallback, useEffect, useRef, useState } from 'react';
import { LogOut, RefreshCw } from 'lucide-react';
import { supabase } from '../lib/supabase';
import { sanitizeSafeUrl, sanitizeStoreName } from '../lib/sanitize';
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
  const [isLoading, setIsLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);

  const [shiftsError, setShiftsError] = useState<string | null>(null);
  const [devicesError, setDevicesError] = useState<string | null>(null);
  const [salesError, setSalesError] = useState<string | null>(null);
  const [invoicesError, setInvoicesError] = useState<string | null>(null);

  const storeName = sanitizeStoreName(session.store_name);
  const resolvedLogo = sanitizeSafeUrl(session.logo_url) || BRAND_LOGO;

  const isMissingColumnError = (err: { code?: string; message?: string } | null): boolean => {
    if (!err) return false;
    const msg = String(err.message ?? '').toLowerCase();
    return err.code === '42703' || msg.includes('does not exist');
  };

  const fetchAllData = useCallback(
    async (mode: 'initial' | 'manual' | 'silent' = 'initial') => {
      if (!supabase || !storeName) {
        setIsLoading(false);
        setIsRefreshing(false);
        return;
      }

      if (mode === 'manual') setIsRefreshing(true);
      else if (mode === 'initial') setIsLoading(true);

      try {
        const normalizedStore = storeName.trim().toLowerCase();
        const escapedStorePattern = storeName.trim().replace(/[\\%_]/g, (ch) => `\\${ch}`);

        const [shiftsRes, devicesRes, salesRes, invoicesRes] = await Promise.all([
          supabase
            .from('shifts')
            .select('*')
            .ilike('store_name', `%${escapedStorePattern}%`)
            .order('start_time', { ascending: false, nullsFirst: false })
            .order('start_at', { ascending: false, nullsFirst: false })
            .limit(100),
          supabase
            .from('live_devices')
            .select('*')
            .eq('store_name', storeName)
            .order('device_name', { ascending: true }),
          supabase
            .from('sales')
            .select('*')
            .ilike('store_name', `%${escapedStorePattern}%`)
            .order('created_at', { ascending: false })
            .range(0, 999),
          supabase
            .from('invoices')
            .select('*')
            .eq('store_name', storeName)
            .order('created_at', { ascending: false })
            .limit(100),
        ]);

        const sortShiftsByStart = (rows: ShiftRecord[]): ShiftRecord[] =>
          rows
            .filter(
              (row) => String(row.store_name ?? '').trim().toLowerCase() === normalizedStore
            )
            .sort((a, b) => {
              const aRaw = (a.start_time && a.start_time.trim()) || (a.start_at && a.start_at.trim()) || '';
              const bRaw = (b.start_time && b.start_time.trim()) || (b.start_at && b.start_at.trim()) || '';
              const aMs = aRaw ? new Date(aRaw).getTime() : 0;
              const bMs = bRaw ? new Date(bRaw).getTime() : 0;
              return (Number.isNaN(bMs) ? 0 : bMs) - (Number.isNaN(aMs) ? 0 : aMs);
            });

        if (shiftsRes.error) {
          if (isMissingColumnError(shiftsRes.error)) {
            const fallbackShiftsRes = await supabase
              .from('shifts')
              .select('*')
              .ilike('store_name', `%${escapedStorePattern}%`)
              .limit(100);
            if (!fallbackShiftsRes.error && Array.isArray(fallbackShiftsRes.data)) {
              setShiftsError(null);
              setShifts(sortShiftsByStart(fallbackShiftsRes.data as ShiftRecord[]));
            } else {
              setShiftsError(null);
              setShifts([]);
            }
          } else {
            setShiftsError(shiftsRes.error.message);
          }
        } else {
          setShiftsError(null);
          setShifts(
            Array.isArray(shiftsRes.data)
              ? sortShiftsByStart(shiftsRes.data as ShiftRecord[])
              : []
          );
        }

        if (devicesRes.error) {
          if (isMissingColumnError(devicesRes.error)) {
            setDevicesError(null);
            setDevices([]);
          } else {
            setDevicesError(devicesRes.error.message);
          }
        } else {
          setDevicesError(null);
          setDevices(Array.isArray(devicesRes.data) ? (devicesRes.data as LiveDevice[]) : []);
          setLastDeviceSyncAt(Date.now());
        }

        if (salesRes.error) {
          if (isMissingColumnError(salesRes.error)) {
            setSalesError(null);
            setSales([]);
          } else {
            setSalesError(salesRes.error.message);
          }
        } else {
          setSalesError(null);
          let allSalesRows: SaleRecord[] = Array.isArray(salesRes.data)
            ? (salesRes.data as SaleRecord[])
            : [];

          // Paginate if store has >= 1000 sales rows so SUM(total) is exact
          let offset = 1000;
          while (allSalesRows.length === offset && offset < 5000) {
            const nextPage = await supabase
              .from('sales')
              .select('*')
              .ilike('store_name', `%${escapedStorePattern}%`)
              .order('created_at', { ascending: false })
              .range(offset, offset + 999);
            if (nextPage.error || !Array.isArray(nextPage.data) || nextPage.data.length === 0) {
              break;
            }
            allSalesRows = allSalesRows.concat(nextPage.data as SaleRecord[]);
            offset += 1000;
          }

          setSales(
            allSalesRows.filter(
              (row) => String(row.store_name ?? '').trim().toLowerCase() === normalizedStore
            )
          );
        }

        if (invoicesRes.error) {
          if (isMissingColumnError(invoicesRes.error)) {
            setInvoicesError(null);
            setInvoices([]);
          } else {
            setInvoicesError(invoicesRes.error.message);
          }
        } else {
          setInvoicesError(null);
          setInvoices(Array.isArray(invoicesRes.data) ? (invoicesRes.data as InvoiceRecord[]) : []);
        }
      } catch (err) {
        const message = err instanceof Error ? err.message : 'تعذر تحميل بيانات المحل.';
        setShiftsError(message);
        setDevicesError(message);
        setSalesError(message);
        setInvoicesError(message);
      } finally {
        setIsLoading(false);
        setIsRefreshing(false);
      }
    },
    [storeName]
  );

  const refetchRef = useRef<() => void>(() => {});
  refetchRef.current = () => {
    void fetchAllData('silent');
  };

  useEffect(() => {
    if (!supabase || !storeName) return;
    void fetchAllData('initial');
  }, [fetchAllData, storeName]);

  useEffect(() => {
    if (!supabase || !storeName) return;
    const client = supabase;

    const channel = client
      .channel('live')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'live_devices' }, () => {
        refetchRef.current();
      })
      .on('postgres_changes', { event: '*', schema: 'public', table: 'shifts' }, () => {
        refetchRef.current();
      })
      .on('postgres_changes', { event: '*', schema: 'public', table: 'sales' }, () => {
        refetchRef.current();
      })
      .on('postgres_changes', { event: '*', schema: 'public', table: 'invoices' }, () => {
        refetchRef.current();
      })
      .subscribe();

    return () => {
      void client.removeChannel(channel);
    };
  }, [storeName]);

  return (
    <div className="min-h-screen bg-[#F9FAFB] text-[#111827] overflow-x-hidden">
      {/* Solid Flat Header Bar */}
      <header className="sticky top-0 z-30 border-b border-[#E5E7EB] bg-[#FFFFFF]">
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
              className="w-10 h-10 rounded-[6px] object-cover bg-[#111827] border border-[#E5E7EB] shrink-0"
            />
            <span className="font-bold text-base text-[#111827] truncate whitespace-nowrap">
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
                      ? 'text-[#111827] border-[#F59E0B] font-bold'
                      : 'text-[#6B7280] border-transparent hover:text-[#111827]'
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
              className="inline-flex items-center gap-2 px-4 py-2 min-h-[38px] rounded-[6px] border border-[#D1D5DB] bg-[#FFFFFF] hover:bg-[#111827] hover:border-[#111827] hover:text-[#FFFFFF] text-xs sm:text-sm font-semibold text-[#111827] transition-colors cursor-pointer whitespace-nowrap shrink-0"
            >
              <LogOut className="w-4 h-4" />
              <span>تسجيل خروج</span>
            </button>
          </div>
        </div>
      </header>

      {/* Mobile horizontal nav strip */}
      <nav
        aria-label="أقسام الموبايل"
        className="md:hidden border-b border-[#E5E7EB] bg-[#FFFFFF] px-4 py-2.5 overflow-x-auto flex items-center gap-2"
      >
        {NAV_TABS.map((tab) => {
          const isActive = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveTab(tab.id)}
              className={`px-3.5 py-1.5 min-h-[34px] rounded-[6px] text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                isActive
                  ? 'bg-[#111827] text-[#FFFFFF]'
                  : 'text-[#4B5563] hover:text-[#111827] hover:bg-[#F3F4F6]'
              }`}
            >
              {tab.label}
            </button>
          );
        })}
      </nav>

      {/* Main Content Workspace */}
      <main className="max-w-7xl mx-auto px-4 sm:px-6 py-7 sm:py-9 space-y-8">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-5 border-b border-[#E5E7EB]">
          <div>
            <h1 className="text-2xl sm:text-3xl font-extrabold text-[#111827] text-balance leading-[1.2]">
              {activeTab === 'overview' && 'متابعة الصالة لايف'}
              {activeTab === 'devices' && 'الأجهزة والشاشات الشغالة'}
              {activeTab === 'sales' && 'حركة المبيعات واليومية'}
              {activeTab === 'invoices' && 'سجل الفواتير'}
              {activeTab === 'shifts' && 'الورديات والحضور'}
            </h1>
            <p className="mt-1.5 text-xs sm:text-sm font-medium text-[#6B7280] leading-[1.4]">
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
            className="self-start sm:self-auto inline-flex items-center gap-2 px-5 py-2 min-h-[40px] rounded-[6px] bg-[#111827] hover:bg-[#1F2937] text-xs sm:text-sm font-semibold text-[#FFFFFF] transition-colors cursor-pointer whitespace-nowrap shrink-0"
          >
            <RefreshCw className={`w-4 h-4 ${isRefreshing ? 'animate-spin' : ''}`} />
            <span>{isRefreshing ? 'جاري التحديث...' : 'تحديث البيانات'}</span>
          </button>
        </div>

        {(activeTab === 'overview' || activeTab === 'shifts') && (
          <ShiftSection shifts={shifts} isLoading={isLoading} error={shiftsError} />
        )}

        {(activeTab === 'overview' || activeTab === 'sales') && (
          <DailySummarySection sales={sales} isLoading={isLoading} />
        )}

        {(activeTab === 'overview' || activeTab === 'devices') && (
          <LiveDevicesSection
            devices={devices}
            lastSyncAt={lastDeviceSyncAt}
            isLoading={isLoading}
            error={devicesError}
          />
        )}

        {(activeTab === 'overview' || activeTab === 'sales') && (
          <LiveSalesSection sales={sales} isLoading={isLoading} error={salesError} />
        )}

        {(activeTab === 'overview' || activeTab === 'invoices') && (
          <InvoicesSection
            invoices={invoices}
            storeName={storeName}
            logoUrl={resolvedLogo}
            isLoading={isLoading}
            error={invoicesError}
          />
        )}
      </main>
    </div>
  );
}
