/**
 * Dispatches to the app's existing `ToastContainer` (`app-toast` event).
 * Same API as final-medoho (2) so lab / stores can share helpers.
 */

export const APP_TOAST_EVENT = 'medoho-app-toast';

/**
 * @param {string} message
 * @param {'success'|'cancel'|'alert'} variant
 */
export function emitAppToast(message, variant = 'success', _opts = {}) {
  if (typeof window === 'undefined') return;
  /** Maps to Toast.jsx types: success | error | warning | info */
  const type =
    variant === 'alert' ? 'error' : variant === 'cancel' ? 'info' : 'success';
  window.dispatchEvent(
    new CustomEvent('app-toast', {
      detail: { message: String(message ?? ''), type }
    })
  );
}

export function notifyAdded(label = 'Item') {
  emitAppToast(`${label} added successfully.`, 'success');
}

export function notifyUpdated(label = 'Item') {
  emitAppToast(`${label} updated successfully.`, 'success');
}

export function notifyDeleted(label = 'Item') {
  emitAppToast(`${label} deleted successfully.`, 'success');
}

export function notifyCanceled(message) {
  emitAppToast(String(message ?? 'Cancelled.'), 'cancel');
}

export function notifyAlert(message) {
  emitAppToast(String(message ?? ''), 'alert');
}
