export const RESERVED_HANDLES = new Set([
  'admin',
  'login',
  'logout',
  'signup',
  'signin',
  'auth',
  'api',
  'support',
  'orders',
  'order',
  'settings',
  'builder',
  'onboarding',
  'privacy',
  'terms',
  'help',
  'about',
  'contact',
  'app',
  'www',
  'static',
  'assets',
  'dashboard',
  'profile',
  'profiles',
]);

export function isReservedHandle(handle: string): boolean {
  const normalized = handle.trim().toLowerCase();
  return RESERVED_HANDLES.has(normalized);
}

export function normalizeAccentText(raw: string): string {
  return raw.normalize('NFD').replace(/[\u0300-\u036f]/g, '');
}
