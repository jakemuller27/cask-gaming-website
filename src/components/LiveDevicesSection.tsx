import { useEffect, useMemo, useState } from 'react';
import { MonitorPlay } from 'lucide-react';
import type { LiveDevice } from '../types/dashboard';
import { computeDeviceSessionMetrics } from '../lib/formatters';
import { sanitizeText } from '../lib/sanitize';
import { DeviceProgressIcon } from './DeviceProgressIcon';

interface LiveDevicesSectionProps {
  devices: LiveDevice[];
  lastSyncAt: number;
  isLoading: boolean;
  error: string | null;
}

function getArabicDeviceTypeLabel(raw: string | null | undefined): string {
  const cleanedRaw = sanitizeText(raw, 50);
  const s = cleanedRaw.toLowerCase().replace(/[_-]+/g, ' ');
  if (s === 'ps5' || s === 'playstation 5') return 'بلاي ستيشن 5';
  if (s === 'pc' || s === 'computer') return 'كمبيوتر PC';
  if (s === 'pool' || s === 'billiards') return 'بلياردو';
  if (s === 'air hockey' || s === 'airhockey') return 'إير هوكي';
  if (s === 'table tennis' || s === 'ping pong') return 'تنس طاولة';
  return cleanedRaw || 'جهاز';
}

export function LiveDevicesSection({
  devices,
  lastSyncAt,
  isLoading,
  error,
}: LiveDevicesSectionProps) {
  const [statusFilter, setStatusFilter] = useState<'all' | 'playing' | 'available'>('all');
  const [typeFilter, setTypeFilter] = useState<string>('all');
  const [nowMs, setNowMs] = useState(() => Date.now());

  useEffect(() => {
    const timer = window.setInterval(() => {
      setNowMs(Date.now());
    }, 1000);
    return () => window.clearInterval(timer);
  }, []);

  const deviceTypes = useMemo(() => {
    const set = new Set<string>();
    for (const d of devices) {
      const cleanType = sanitizeText(d.device_type, 50);
      if (cleanType) set.add(cleanType);
    }
    return ['all', ...Array.from(set)];
  }, [devices]);

  const counts = useMemo(() => {
    let playing = 0;
    let available = 0;
    for (const d of devices) {
      if (String(d.status ?? '').toLowerCase() === 'playing') playing++;
      else available++;
    }
    return { total: devices.length, playing, available };
  }, [devices]);

  const filteredDevices = useMemo(() => {
    return devices.filter((d) => {
      const isPlaying = String(d.status ?? '').toLowerCase() === 'playing';
      if (statusFilter === 'playing' && !isPlaying) return false;
      if (statusFilter === 'available' && isPlaying) return false;
      if (typeFilter !== 'all' && sanitizeText(d.device_type, 50) !== typeFilter) return false;
      return true;
    });
  }, [devices, statusFilter, typeFilter]);

  if (isLoading) {
    return (
      <section aria-label="الأجهزة لايف" className="space-y-4">
        <div className="h-7 w-48 rounded-[7px] bg-[#E2E2E8] animate-pulse" />
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {[1, 2, 3, 4, 5, 6].map((idx) => (
            <div key={idx} className="h-52 rounded-[16px] bg-[#E2E2E8] animate-pulse" />
          ))}
        </div>
      </section>
    );
  }

  return (
    <section aria-label="الأجهزة لايف" className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 className="text-xl font-bold tracking-[-0.02em] text-[#2E2D3D]">
            الأجهزة شغالة لايف
          </h2>
          <p className="text-xs font-medium text-[#696678] tabular-nums mt-0.5">
            {counts.playing} يلعب توا · {counts.available} فاضي · {counts.total} المجموع
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <div className="inline-flex items-center gap-1 p-1 rounded-[16px] bg-[#FFFFFF] border border-[#DFDFE6]">
            {(
              [
                { id: 'all', label: 'الكل' },
                { id: 'playing', label: 'شغال' },
                { id: 'available', label: 'فاضي' },
              ] as const
            ).map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setStatusFilter(tab.id)}
                className={`px-3.5 py-1.5 min-h-[32px] text-xs font-semibold rounded-[12px] transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                  statusFilter === tab.id
                    ? 'bg-[#DA0000] text-[#FFFFFF]'
                    : 'text-[#555459] hover:text-[#2E2D3D]'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          {deviceTypes.length > 2 && (
            <select
              aria-label="تصفية حسب نوع الجهاز"
              value={typeFilter}
              onChange={(e) => setTypeFilter(sanitizeText(e.target.value, 50) || 'all')}
              className="min-h-[40px] rounded-[7px] bg-[#F6F6FA] border border-[#DFDFE6] px-3 py-1.5 text-xs font-semibold text-[#2E2D3D] focus:border-[#6469BD] focus:outline-none"
            >
              {deviceTypes.map((type) => (
                <option key={type} value={type}>
                  {type === 'all' ? 'كل الأنواع' : getArabicDeviceTypeLabel(type)}
                </option>
              ))}
            </select>
          )}
        </div>
      </div>

      {error && (
        <div className="rounded-[7px] border border-[#F3C9C9] bg-[#FDEEEE] p-4 text-sm text-[#B50000]">
          {sanitizeText(error, 200)}
        </div>
      )}

      {filteredDevices.length === 0 ? (
        <div className="rounded-[16px] border border-[#DFDFE6] bg-[#FFFFFF] px-5 py-12 text-center shadow-[0_2px_12px_rgba(46,45,61,0.06)]">
          <MonitorPlay className="w-6 h-6 text-[#918DA3] mx-auto mb-2" />
          <p className="text-sm text-[#696678]">
            {devices.length === 0
              ? 'ما فيش أجهزة مسجلة للمحل هذا توا.'
              : 'ما فيش أجهزة مطابقة للتصفية.'}
          </p>
        </div>
      ) : (
        /* Unboxed free-standing device icons with glowing perimeter progress path + SENET status badge + Time & Amount */
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-x-6 gap-y-10 py-2">
          {filteredDevices.map((device, idx) => {
            const metrics = computeDeviceSessionMetrics(device, nowMs, lastSyncAt);
            const typeLabel = getArabicDeviceTypeLabel(device.device_type);
            const safeDeviceName = sanitizeText(device.device_name, 80) || typeLabel;

            return (
              <div
                key={`${safeDeviceName}-${idx}`}
                className="flex flex-col items-center text-center"
              >
                <DeviceProgressIcon
                  deviceType={device.device_type}
                  isPlaying={metrics.isPlaying}
                  progressPercent={metrics.progressPercent}
                  isTimeUp={metrics.isTimeUp}
                />

                <div className="mt-2.5 space-y-2">
                  <div className="flex items-center justify-center gap-2 text-xs">
                    <span className="font-bold text-[#2E2D3D]">{safeDeviceName}</span>

                    {metrics.isPlaying ? (
                      metrics.isTimeUp ? (
                        <span className="inline-flex items-center px-2 py-0.5 rounded-[4px] border border-[#F3C9C9] bg-[#FDEEEE] text-[#B50000] text-[11px] font-bold">
                          انتهى الوقت
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-[4px] bg-[#292637] text-[#16FF9E] text-[11px] font-bold">
                          <span className="w-1.5 h-1.5 rounded-full bg-[#16FF9E]" aria-hidden="true" />
                          <span>شغال</span>
                        </span>
                      )
                    ) : (
                      <span className="inline-flex items-center px-2 py-0.5 rounded-[4px] border border-[#DFDFE6] bg-[#F5F5FA] text-[#696678] text-[11px] font-semibold">
                        فاضي
                      </span>
                    )}
                  </div>

                  <div className="flex items-baseline justify-center gap-4 pt-0.5">
                    <div>
                      <span className="text-[11px] text-[#696678] block">الزمن</span>
                      <span
                        dir="ltr"
                        className={`text-xl font-bold font-mono tabular-nums ${
                          metrics.isPlaying
                            ? metrics.isTimeUp
                              ? 'text-[#B50000]'
                              : 'text-[#2E2D3D]'
                            : 'text-[#918DA3]'
                        }`}
                      >
                        {metrics.timerDisplay}
                      </span>
                    </div>

                    <div className="h-6 w-px bg-[#DFDFE6]" aria-hidden="true" />

                    <div>
                      <span className="text-[11px] text-[#696678] block">المبلغ</span>
                      <span
                        dir="ltr"
                        className={`text-xl font-bold font-mono tabular-nums ${
                          metrics.isPlaying ? 'text-[#DA0000]' : 'text-[#918DA3]'
                        }`}
                      >
                        {metrics.amountDisplay}
                      </span>
                    </div>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </section>
  );
}
