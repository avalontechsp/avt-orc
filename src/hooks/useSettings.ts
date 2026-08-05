import { useEffect, useState } from 'react';
import {
  AppPreferences,
  CompanyProfile,
  DEFAULT_COMPANY,
  DEFAULT_PREFS,
  loadSetting,
  saveSetting,
  readCachedSetting,
} from '../lib/settings';

export function useCompanyProfile(): [CompanyProfile, (patch: Partial<CompanyProfile>) => Promise<void>] {
  const [profile, setProfile] = useState<CompanyProfile>(() =>
    readCachedSetting<CompanyProfile>('company', DEFAULT_COMPANY)
  );

  useEffect(() => {
    let cancelled = false;
    loadSetting<CompanyProfile>('company', DEFAULT_COMPANY).then((v) => {
      if (!cancelled) setProfile(v);
    });

    const handler = (e: Event) => {
      const detail = (e as CustomEvent).detail;
      if (detail?.key === 'company') setProfile(detail.value as CompanyProfile);
    };
    window.addEventListener('avt-settings-changed', handler);
    return () => {
      cancelled = true;
      window.removeEventListener('avt-settings-changed', handler);
    };
  }, []);

  const update = async (patch: Partial<CompanyProfile>) => {
    const merged = { ...profile, ...patch };
    setProfile(merged);
    await saveSetting('company', merged);
  };

  return [profile, update];
}

export function usePreferences(): [AppPreferences, (patch: Partial<AppPreferences>) => Promise<void>] {
  const [prefs, setPrefs] = useState<AppPreferences>(() =>
    readCachedSetting<AppPreferences>('preferences', DEFAULT_PREFS)
  );

  useEffect(() => {
    let cancelled = false;
    loadSetting<AppPreferences>('preferences', DEFAULT_PREFS).then((v) => {
      if (!cancelled) setPrefs(v);
    });

    const handler = (e: Event) => {
      const detail = (e as CustomEvent).detail;
      if (detail?.key === 'preferences') setPrefs(detail.value as AppPreferences);
    };
    window.addEventListener('avt-settings-changed', handler);
    return () => {
      cancelled = true;
      window.removeEventListener('avt-settings-changed', handler);
    };
  }, []);

  const update = async (patch: Partial<AppPreferences>) => {
    const merged = { ...prefs, ...patch };
    setPrefs(merged);
    await saveSetting('preferences', merged);
  };

  return [prefs, update];
}
