import { useCallback, useEffect, useState } from 'react';
import { AlertTriangle, Loader2 } from 'lucide-react';
import {
  checkStoreLogin,
  clearStoreCredentials,
  loadRememberMePreference,
  loadSavedStoreCredentials,
  saveRememberMePreference,
  saveStoreCredentials,
  supabase,
  supabaseConfigError,
} from './lib/supabase';
import type { StoreSession } from './types/dashboard';
import { LoginScreen } from './components/LoginScreen';
import { PaySubscriptionPage } from './components/PaySubscriptionPage';
import { Dashboard } from './components/Dashboard';

type AppView = 'booting' | 'login' | 'pay' | 'dashboard';

function FallbackConfigScreen() {
  const [urlInput, setUrlInput] = useState('');
  const [keyInput, setKeyInput] = useState('');
  const [configInputError, setConfigInputError] = useState<string | null>(null);

  const handleSaveConfig = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanedUrl = urlInput.replace(/[<>\u0000-\u001F\u007F]/g, '').trim();
    const cleanedKey = keyInput.replace(/[<>\u0000-\u001F\u007F]/g, '').trim();

    let validUrl = false;
    try {
      const parsed = new URL(cleanedUrl);
      validUrl = parsed.protocol === 'https:' || parsed.protocol === 'http:';
    } catch {
      validUrl = false;
    }

    if (!validUrl) {
      setConfigInputError('يرجى إدخال رابط Supabase صحيح يبدأ بـ https://');
      return;
    }

    if (!cleanedKey) {
      setConfigInputError('يرجى إدخال Publishable / Anon Key.');
      return;
    }

    const lowerKey = cleanedKey.toLowerCase();
    if (lowerKey.startsWith('sb_secret_') || lowerKey.includes('service_role')) {
      setConfigInputError('ممنوع استخدام Secret Key هنا. استخدم Publishable Key فقط.');
      return;
    }

    try {
      sessionStorage.setItem('VITE_SUPABASE_URL', cleanedUrl);
      sessionStorage.setItem('VITE_SUPABASE_ANON_KEY', cleanedKey);
      window.location.reload();
    } catch {
      setConfigInputError('تعذر الحفظ في sessionStorage.');
    }
  };

  return (
    <div className="min-h-screen bg-[#F9FAFB] text-[#111827] flex items-center justify-center px-4 py-10">
      <div className="w-full max-w-md rounded-[6px] border border-[#E5E7EB] bg-[#FFFFFF] p-6 sm:p-7 space-y-5">
        <div className="flex items-start gap-3 border-b border-[#E5E7EB] pb-4">
          <AlertTriangle className="w-5 h-5 text-[#F59E0B] shrink-0 mt-0.5" />
          <div>
            <h1 className="text-lg font-extrabold text-[#111827] leading-[1.2]">Config missing</h1>
            <p className="mt-1 text-xs font-medium text-[#6B7280] leading-[1.4]">
              متغيرات البيئة غير مضبوطة في المعاينة. أدخل رابط المشروع ومفتاح Publishable مؤقتاً لهذه
              الجلسة:
            </p>
          </div>
        </div>

        <form onSubmit={handleSaveConfig} className="space-y-4">
          <div>
            <label
              htmlFor="fallback-supabase-url"
              className="block text-xs font-semibold text-[#111827] mb-1.5"
            >
              Supabase URL
            </label>
            <input
              id="fallback-supabase-url"
              type="url"
              dir="ltr"
              required
              maxLength={300}
              value={urlInput}
              onChange={(e) => setUrlInput(e.target.value)}
              placeholder="https://your-project.supabase.co"
              className="w-full min-h-[42px] rounded-[6px] border border-[#D1D5DB] bg-[#FFFFFF] px-3.5 py-2 text-sm text-[#111827] placeholder:text-[#9CA3AF] focus:border-[#111827] focus:outline-none focus:ring-1 focus:ring-[#111827]"
            />
          </div>

          <div>
            <label
              htmlFor="fallback-supabase-key"
              className="block text-xs font-semibold text-[#111827] mb-1.5"
            >
              Publishable Key (Anon)
            </label>
            <input
              id="fallback-supabase-key"
              type="password"
              dir="ltr"
              required
              maxLength={1024}
              value={keyInput}
              onChange={(e) => setKeyInput(e.target.value)}
              placeholder="sb_publishable_..."
              className="w-full min-h-[42px] rounded-[6px] border border-[#D1D5DB] bg-[#FFFFFF] px-3.5 py-2 text-sm text-[#111827] placeholder:text-[#9CA3AF] focus:border-[#111827] focus:outline-none focus:ring-1 focus:ring-[#111827]"
            />
          </div>

          {configInputError && (
            <div
              role="alert"
              className="rounded-[6px] border border-[#FECACA] bg-[#FEF2F2] px-3.5 py-2.5 text-xs font-medium text-[#DC2626]"
            >
              {configInputError}
            </div>
          )}

          <button
            type="submit"
            className="w-full min-h-[44px] rounded-[6px] bg-[#111827] hover:bg-[#1F2937] text-sm font-bold text-[#FFFFFF] transition-colors cursor-pointer"
          >
            حفظ وتشغيل الموقع
          </button>
        </form>
      </div>
    </div>
  );
}

export default function App() {
  const [view, setView] = useState<AppView>('login');
  const [session, setSession] = useState<StoreSession | null>(null);
  const [initialStoreName, setInitialStoreName] = useState('');
  const [initialLicenseKey, setInitialLicenseKey] = useState('');
  const [initialRememberMe, setInitialRememberMe] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [loginError, setLoginError] = useState<string | null>(null);

  const authenticateStore = useCallback(
    async (storeName: string, licenseKey: string, rememberMe: boolean = true) => {
      if (!supabase) {
        setLoginError('Config missing');
        setView('login');
        return;
      }

      setIsSubmitting(true);
      setLoginError(null);

      try {
        const result = await checkStoreLogin(storeName, licenseKey);

        if (!result.found) {
          clearStoreCredentials();
          setSession(null);
          setLoginError(result.message || 'المحل مش موجود');
          setView('login');
          return;
        }

        if (rememberMe) {
          saveStoreCredentials(result.storeName, result.licenseKey);
          saveRememberMePreference(true, result.storeName);
        } else {
          clearStoreCredentials();
          saveRememberMePreference(false);
        }

        const nextSession: StoreSession = {
          store_name: result.storeName,
          license_key: result.licenseKey,
          website_expiry: result.websiteExpiry,
          website_active: result.websiteActive,
          is_trial: result.isTrial,
          allowed: result.allowed,
          reason: result.reason,
          logo_url: result.logoUrl,
        };
        setSession(nextSession);

        if (!result.allowed) {
          setView('pay');
        } else {
          setView('dashboard');
        }
      } catch (err) {
        setLoginError(
          err instanceof Error ? err.message : 'تعذر الاتصال بالسيرفر للتحقق من المحل.'
        );
        setView('login');
      } finally {
        setIsSubmitting(false);
      }
    },
    []
  );

  useEffect(() => {
    if (!supabase) return;
    const pref = loadRememberMePreference();
    setInitialRememberMe(pref.rememberMe);

    const stored = loadSavedStoreCredentials();
    if (stored) {
      setInitialStoreName(stored.storeName);
      setInitialLicenseKey(stored.licenseKey);
      setInitialRememberMe(true);
      setView('booting');
      void authenticateStore(stored.storeName, stored.licenseKey, true);
    } else if (pref.rememberedStoreName) {
      setInitialStoreName(pref.rememberedStoreName);
    }
  }, [authenticateStore]);

  const handleSignOut = () => {
    clearStoreCredentials();
    const pref = loadRememberMePreference();
    setSession(null);
    setInitialStoreName(pref.rememberMe ? pref.rememberedStoreName : '');
    setInitialLicenseKey('');
    setInitialRememberMe(pref.rememberMe);
    setLoginError(null);
    setView('login');
  };

  const handleRefreshSubscription = async () => {
    if (!session) return;
    const pref = loadRememberMePreference();
    await authenticateStore(session.store_name, session.license_key, pref.rememberMe);
  };

  if (!supabase || supabaseConfigError) {
    return <FallbackConfigScreen />;
  }

  if (view === 'booting') {
    return (
      <div className="min-h-screen bg-[#F9FAFB] text-[#111827] flex flex-col items-center justify-center gap-3 px-4">
        <Loader2 className="w-6 h-6 animate-spin text-[#111827]" />
        <p className="text-sm font-medium text-[#6B7280]">جاري التحقق من اشتراك المحل...</p>
      </div>
    );
  }

  if (view === 'pay' && session) {
    return (
      <PaySubscriptionPage
        storeName={session.store_name}
        licenseKey={session.license_key}
        expiresAt={session.website_expiry}
        reason={session.reason}
        logoUrl={session.logo_url}
        onRefreshSubscription={handleRefreshSubscription}
        onSignOut={handleSignOut}
      />
    );
  }

  if (view === 'dashboard' && session && session.allowed) {
    return <Dashboard session={session} onSignOut={handleSignOut} />;
  }

  return (
    <LoginScreen
      initialStoreName={initialStoreName}
      initialLicenseKey={initialLicenseKey}
      initialRememberMe={initialRememberMe}
      isSubmitting={isSubmitting}
      errorMessage={loginError}
      onSubmit={authenticateStore}
    />
  );
}
