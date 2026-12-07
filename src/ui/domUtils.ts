/**
 * Safe DOM manipulation, HTML escaping and cross-version notification bridge
 */

import { escapeHtml, getCS } from '@config-studio/plugin-sdk';

export { escapeHtml };

/**
 * Extracts clean hostname from a full URL (e.g. "http://192.168.0.234:8085/api" -> "192.168.0.234"),
 * or returns raw host/IP unchanged.
 */
export function extractHostname(raw?: string): string {
  const val = (raw || '').trim();
  if (!val) return '';
  if (/^https?:\/\//i.test(val)) {
    try {
      return new URL(val).hostname || val;
    } catch {
      return val;
    }
  }
  return val;
}

export function showToast(
  msg: string,
  type: 'info' | 'success' | 'warning' | 'error' = 'info'
): void {
  try {
    const cs = getCS();
    if (cs) {
      if (typeof cs.showNotification === 'function') {
        cs.showNotification(msg, type);
        return;
      }
      if (typeof cs.showToast === 'function') {
        cs.showToast(msg, type);
        return;
      }
      if (cs.ui && typeof cs.ui.toast === 'function') {
        cs.ui.toast(msg, type);
        return;
      }
    }
    console.log(`[Toast ${type}]`, msg);
  } catch (err) {
    console.warn('[Toast fallback]', msg, err);
  }
}
