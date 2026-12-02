/**
 * Safe DOM manipulation, HTML escaping and cross-version notification bridge
 */

import { escapeHtml, getCS } from '@config-studio/plugin-sdk';

export { escapeHtml };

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
