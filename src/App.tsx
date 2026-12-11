import { useCallback, useEffect, useState } from 'react';
import { AlertTriangle, Loader2 } from 'lucide-react';
import {
  checkStoreLogin,
  clearStoreCredentials,
  loadSavedStoreCredentials,
  saveStoreCredentials,
  supabase,
  supabaseConfigError,
} from './lib/supabase';
import type { StoreSession } from './types/dashboard';
import { LoginScreen } from './components/LoginScreen';
import { PaySubscriptionPage } from './components/PaySubscriptionPage';
import { Dashboard } from './components/Dashboard';

type AppView = 'booting' | 'login' | 'pay' | 'dashboard';

export default function App() {
  const [view, setView] = useState<AppView>('login');
  const [session, setSession] = useState<StoreSession | null>(null);
  const [initialStoreName, setInitialStoreName] = useState('');
  const [initialLicenseKey, setInitialLicenseKey] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [loginError, setLoginError] = useState<string | null>(null);

  const authenticateStore = useCallback(async (storeName: string, licenseKey: string) => {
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

      saveStoreCredentials(result.storeName, result.licenseKey);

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
  }, []);

  useEffect(() => {
    if (!supabase) return;
    const stored = loadSavedStoreCredentials();
    if (stored) {
      setInitialStoreName(stored.storeName);
      setInitialLicenseKey(stored.licenseKey);
      setView('booting');
      void authenticateStore(stored.storeName, stored.licenseKey);
    }
  }, [authenticateStore]);

  const handleSignOut = () => {
    clearStoreCredentials();
    setSession(null);
    setInitialStoreName('');
    setInitialLicenseKey('');
    setLoginError(null);
    setView('login');
  };

  const handleRefreshSubscription = async () => {
    if (!session) return;
    await authenticateStore(session.store_name, session.license_key);
  };

  if (!supabase || supabaseConfigError) {
    return (
      <div className="min-h-screen bg-[#F6F6FA] text-[#2E2D3D] flex items-center justify-center px-4 py-10">
        <div
          role="alert"
          className="w-full max-w-md rounded-[16px] border border-[#F3C9C9] bg-[#FFFFFF] p-6 sm:p-8 shadow-[0_4px_24px_rgba(46,45,61,0.12)] space-y-4"
        >
          <div className="flex items-start gap-3">
            <AlertTriangle className="w-5 h-5 text-[#DA0000] shrink-0 mt-0.5" />
            <div>
              <h1 className="text-lg font-bold text-[#2E2D3D]">Config missing</h1>
              <p className="mt-1.5 text-sm text-[#555459] leading-[1.5]">
                إعدادات الربط غير متوفرة حالياً. تأكد من إضافة متغيرات البيئة{' '}
                <code dir="ltr" className="font-mono text-xs bg-[#F5F5FA] px-1.5 py-0.5 rounded">
                  VITE_SUPABASE_URL
                </code>{' '}
                و{' '}
                <code dir="ltr" className="font-mono text-xs bg-[#F5F5FA] px-1.5 py-0.5 rounded">
                  VITE_SUPABASE_ANON_KEY
                </code>{' '}
                قبل النشر.
              </p>
            </div>
          </div>
        </div>
      </div>
    );
  }

  if (view === 'booting') {
    return (
      <div className="min-h-screen bg-[#F6F6FA] text-[#2E2D3D] flex flex-col items-center justify-center gap-3 px-4">
        <Loader2 className="w-6 h-6 animate-spin text-[#DA0000]" />
        <p className="text-sm font-medium text-[#696678]">جاري التحقق من اشتراك المحل...</p>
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
      isSubmitting={isSubmitting}
      errorMessage={loginError}
      onSubmit={authenticateStore}
    />
  );
}
