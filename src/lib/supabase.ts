import type { SupabaseClient } from '@supabase/supabase-js';
import {
  supabase as rawSupabase,
  supabaseConfigError as rawConfigError,
} from '../supabaseClient.js';
import type { LoginCheckResult } from '../types/dashboard';
import {
  sanitizeLicenseKey,
  sanitizeSafeUrl,
  sanitizeStoreName,
  sanitizeText,
} from './sanitize';

export const supabase: SupabaseClient | null =
  (rawSupabase as SupabaseClient | null) ?? null;
export const supabaseConfigError: string | null = rawConfigError ?? null;

export const STORAGE_STORE_NAME_KEY = 'store_name';
export const STORAGE_LICENSE_KEY = 'license_key';
export const STORAGE_REMEMBER_ME_KEY = 'remember_me';
export const STORAGE_REMEMBERED_STORE_KEY = 'remembered_store_name';

export function saveStoreCredentials(storeName: string, licenseKey: string): void {
  const cleanStore = sanitizeStoreName(storeName);
  const cleanKey = sanitizeLicenseKey(licenseKey);
  if (!cleanStore || !cleanKey) return;

  try {
    sessionStorage.setItem(STORAGE_STORE_NAME_KEY, cleanStore);
    sessionStorage.setItem(STORAGE_LICENSE_KEY, cleanKey);
  } catch {
    // Ignore storage errors in restricted environments
  }
}

export function loadSavedStoreCredentials(): { storeName: string; licenseKey: string } | null {
  try {
    const storeName = sanitizeStoreName(sessionStorage.getItem(STORAGE_STORE_NAME_KEY));
    const licenseKey = sanitizeLicenseKey(sessionStorage.getItem(STORAGE_LICENSE_KEY));
    if (!storeName || !licenseKey) return null;
    return { storeName, licenseKey };
  } catch {
    return null;
  }
}

export function saveRememberMePreference(remember: boolean, storeName?: string): void {
  try {
    if (remember) {
      localStorage.setItem(STORAGE_REMEMBER_ME_KEY, '1');
      const cleanStore = sanitizeStoreName(storeName);
      if (cleanStore) {
        localStorage.setItem(STORAGE_REMEMBERED_STORE_KEY, cleanStore);
      }
    } else {
      localStorage.removeItem(STORAGE_REMEMBER_ME_KEY);
      localStorage.removeItem(STORAGE_REMEMBERED_STORE_KEY);
    }
  } catch {
    // Ignore storage errors in restricted environments
  }
}

export function loadRememberMePreference(): { rememberMe: boolean; rememberedStoreName: string } {
  try {
    const rememberMe = localStorage.getItem(STORAGE_REMEMBER_ME_KEY) === '1';
    const rememberedStoreName = rememberMe
      ? sanitizeStoreName(localStorage.getItem(STORAGE_REMEMBERED_STORE_KEY))
      : '';
    return { rememberMe, rememberedStoreName };
  } catch {
    return { rememberMe: false, rememberedStoreName: '' };
  }
}

export function clearStoreCredentials(): void {
  try {
    sessionStorage.removeItem(STORAGE_STORE_NAME_KEY);
    sessionStorage.removeItem(STORAGE_LICENSE_KEY);
  } catch {
    // Ignore storage errors in restricted environments
  }

  try {
    localStorage.removeItem(STORAGE_STORE_NAME_KEY);
    localStorage.removeItem(STORAGE_LICENSE_KEY);
  } catch {
    // Ignore storage errors in restricted environments
  }
}

/**
 * Calls Supabase RPC `check_store_login` with `{ license_key, store_name }`
 * and reads `res_store_name`, `res_website_expiry`, `res_website_active`,
 * `res_is_trial`, `res_allowed`, `res_reason`.
 */
export async function checkStoreLogin(
  storeName: string,
  licenseKey: string
): Promise<LoginCheckResult> {
  if (!supabase) {
    throw new Error('Config missing');
  }

  const trimmedStore = sanitizeStoreName(storeName);
  const trimmedKey = sanitizeLicenseKey(licenseKey);

  if (!trimmedStore || !trimmedKey) {
    throw new Error('بالله عليك اكتب اسم المحل ومفتاح الترخيص.');
  }

  const { data, error } = await supabase.rpc('check_store_login', {
    license_key: trimmedKey,
    store_name: trimmedStore,
  });

  if (error) {
    throw new Error('تعذر التحقق من بيانات الدخول حالياً، حاول مرة ثانية.');
  }

  if (!data || (Array.isArray(data) && data.length === 0)) {
    return {
      found: false,
      allowed: false,
      reason: null,
      storeName: trimmedStore,
      licenseKey: trimmedKey,
      websiteExpiry: null,
      websiteActive: false,
      isTrial: false,
      logoUrl: null,
      message: 'المحل مش موجود',
    };
  }

  const record = Array.isArray(data) ? data[0] : data;

  if (!record || typeof record !== 'object') {
    return {
      found: false,
      allowed: false,
      reason: null,
      storeName: trimmedStore,
      licenseKey: trimmedKey,
      websiteExpiry: null,
      websiteActive: false,
      isTrial: false,
      logoUrl: null,
      message: 'المحل مش موجود',
    };
  }

  const row = record as Record<string, unknown>;

  const resolvedStoreName = sanitizeStoreName(row.res_store_name) || trimmedStore;

  const resolvedWebsiteExpiry =
    typeof row.res_website_expiry === 'string' ? row.res_website_expiry : null;

  const resolvedWebsiteActive = Boolean(row.res_website_active);
  const resolvedIsTrial = Boolean(row.res_is_trial);
  const resolvedAllowed = Boolean(row.res_allowed);
  const resolvedReasonRaw = sanitizeText(row.res_reason, 240);
  const resolvedReason = resolvedReasonRaw || null;

  return {
    found: true,
    allowed: resolvedAllowed,
    reason: resolvedReason,
    storeName: resolvedStoreName,
    licenseKey: trimmedKey,
    websiteExpiry: resolvedWebsiteExpiry,
    websiteActive: resolvedWebsiteActive,
    isTrial: resolvedIsTrial,
    logoUrl: sanitizeSafeUrl(row.logo_url),
  };
}
