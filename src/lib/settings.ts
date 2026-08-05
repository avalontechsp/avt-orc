import { supabase } from './supabase';

export interface CompanyProfile {
  name: string;
  cnpj: string;
  phone: string;
  email: string;
  address: string;
  logo?: string;
  pdf_footer?: string;
  pdf_signature?: string;
}

export interface AppPreferences {
  theme: 'dark' | 'light' | 'system';
  density: 'compact' | 'default' | 'comfortable';
  language: 'pt-BR' | 'en-US';
  currency: 'BRL' | 'USD' | 'EUR';
  date_format: 'dd/MM/yyyy' | 'yyyy-MM-dd' | 'MM/dd/yyyy';
  notifications_toast: boolean;
  notifications_sound: boolean;
  quote_auto_number: boolean;
  quote_prefix: string;
  sidebar_collapsed: boolean;
}

export const DEFAULT_PREFS: AppPreferences = {
  theme: 'dark',
  density: 'default',
  language: 'pt-BR',
  currency: 'BRL',
  date_format: 'dd/MM/yyyy',
  notifications_toast: true,
  notifications_sound: false,
  quote_auto_number: true,
  quote_prefix: 'AVT',
  sidebar_collapsed: false,
};

export const DEFAULT_COMPANY: CompanyProfile = {
  name: 'Avalon Tech',
  cnpj: '',
  phone: '',
  email: '',
  address: '',
  logo: undefined,
  pdf_footer: '',
  pdf_signature: '',
};

const CACHE: Record<string, unknown> = {};

export async function loadSetting<T>(key: string, fallback: T): Promise<T> {
  if (CACHE[key]) return CACHE[key] as T;
  const local = localStorage.getItem('avt_setting_' + key);
  if (local) {
    try {
      const parsed = JSON.parse(local);
      CACHE[key] = parsed;
      return parsed;
    } catch { /* ignore */ }
  }
  const { data } = await supabase.from('app_settings').select('value').eq('key', key).maybeSingle();
  const val = (data?.value as T) ?? fallback;
  CACHE[key] = val;
  localStorage.setItem('avt_setting_' + key, JSON.stringify(val));
  return val;
}

export async function saveSetting<T>(key: string, value: T): Promise<void> {
  CACHE[key] = value;
  localStorage.setItem('avt_setting_' + key, JSON.stringify(value));
  await supabase.from('app_settings').upsert({ key, value: value as never, updated_at: new Date().toISOString() }, { onConflict: 'key' });
  window.dispatchEvent(new CustomEvent('avt-settings-changed', { detail: { key, value } }));
}

export function readCachedSetting<T>(key: string, fallback: T): T {
  if (CACHE[key]) return CACHE[key] as T;
  const local = localStorage.getItem('avt_setting_' + key);
  if (local) {
    try {
      const parsed = JSON.parse(local);
      CACHE[key] = parsed;
      return parsed;
    } catch { /* ignore */ }
  }
  return fallback;
}
