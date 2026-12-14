export interface StoreSession {
  store_name: string;
  license_key: string;
  website_expiry: string | null;
  website_active: boolean;
  is_trial: boolean;
  allowed: boolean;
  reason: string | null;
  logo_url?: string | null;
}

export interface LoginCheckResult {
  found: boolean;
  allowed: boolean;
  reason: string | null;
  storeName: string;
  licenseKey: string;
  websiteExpiry: string | null;
  websiteActive: boolean;
  isTrial: boolean;
  logoUrl: string | null;
  message?: string;
}

export interface ShiftRecord {
  store_name: string;
  employee_name: string | null;
  start_time: string | null;
  end_time: string | null;
  start_at?: string | null;
  end_at?: string | null;
  status?: string | null;
}

export type DeviceType = 'PS5' | 'PC' | 'Pool' | 'Air Hockey' | 'Table Tennis' | string;

export interface LiveDevice {
  store_name: string;
  device_name: string;
  device_type: DeviceType;
  status: 'Playing' | 'Available' | string;
  start_time: string | null;
  timer_left: number | string | null;
  price_per_hour?: number | null;
  updated_at?: string | null;
}

export interface SaleRecord {
  store_name: string;
  sale_id: string | number;
  item_name: string;
  type: 'game' | 'product' | 'food' | string;
  device_type?: DeviceType | null;
  price?: number | null;
  quantity?: number | null;
  total: number;
  employee_name: string;
  payment: string;
  created_at: string;
}

export interface InvoiceItem {
  name?: string;
  item_name?: string;
  qty?: number;
  quantity?: number;
  price?: number;
  unit_price?: number;
  total?: number;
}

export interface InvoiceRecord {
  store_name: string;
  invoice_id: string;
  customer_name: string;
  items?: InvoiceItem[] | string | null;
  total: number;
  employee_name: string;
  created_at: string;
}

export interface PlanOption {
  id: '30_days' | '90_days' | '1_year';
  label: string;
  durationDays: number;
  audience: string;
  price: string;
  billingNote: string;
  features: string[];
  recommended?: boolean;
}
