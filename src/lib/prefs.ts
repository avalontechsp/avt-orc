const PREFIX = 'avt_pref_';

export function getPref<T>(key: string, fallback: T): T {
  try {
    const v = localStorage.getItem(PREFIX + key);
    return v ? (JSON.parse(v) as T) : fallback;
  } catch {
    return fallback;
  }
}

export function setPref(key: string, value: unknown) {
  localStorage.setItem(PREFIX + key, JSON.stringify(value));
}
