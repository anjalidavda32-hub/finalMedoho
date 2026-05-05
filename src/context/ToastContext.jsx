import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { AlertTriangle, Ban, CheckCircle2, X } from 'lucide-react';
import { APP_TOAST_EVENT } from '../utils/appToast';

const ToastContext = createContext(null);

const VARIANT_META = {
  success: {
    Icon: CheckCircle2,
    label: 'Success',
    box: 'border-emerald-200 bg-emerald-50 text-emerald-950 shadow-emerald-900/10',
    icon: 'text-emerald-600'
  },
  /** Cancelled / aborted / discarded — neutral, user knows nothing failed */
  cancel: {
    Icon: Ban,
    label: 'Cancelled',
    box: 'border-slate-200 bg-slate-50 text-slate-900 shadow-slate-900/10',
    icon: 'text-slate-600'
  },
  /** Errors, validation failures, critical warnings */
  alert: {
    Icon: AlertTriangle,
    label: 'Alert',
    box: 'border-rose-200 bg-rose-50 text-rose-950 shadow-rose-900/10',
    icon: 'text-rose-600'
  }
};

export function ToastProvider({ children }) {
  const [toasts, setToasts] = useState([]);
  const timersRef = useRef(new Map());

  const clearTimer = useCallback((id) => {
    const t = timersRef.current.get(id);
    if (t != null) {
      window.clearTimeout(t);
      timersRef.current.delete(id);
    }
  }, []);

  const dismiss = useCallback(
    (id) => {
      clearTimer(id);
      setToasts((prev) => prev.filter((x) => x.id !== id));
    },
    [clearTimer]
  );

  const dismissAll = useCallback(() => {
    timersRef.current.forEach((tid) => window.clearTimeout(tid));
    timersRef.current.clear();
    setToasts([]);
  }, []);

  /** @param {string} message @param {'success'|'cancel'|'alert'} variant @param {number|undefined} duration ms — omit/null = sensible default per variant; 0 = sticky */
  const show = useCallback((message, variant = 'success', duration) => {
    const id =
      typeof crypto !== 'undefined' && crypto.randomUUID
        ? crypto.randomUUID()
        : `toast_${Date.now()}_${Math.random().toString(16).slice(2)}`;
    const v = VARIANT_META[variant] ? variant : 'alert';
    const defaultMs = v === 'alert' ? 5000 : v === 'cancel' ? 3000 : 3600;
    const ms = typeof duration === 'number' && duration >= 0 ? duration : defaultMs;
    setToasts((prev) => [...prev.slice(-5), { id, message: String(message ?? ''), variant: v }]);
    clearTimer(id);
    if (ms > 0) {
      const tid = window.setTimeout(() => dismiss(id), ms);
      timersRef.current.set(id, tid);
    }
    return id;
  }, [clearTimer, dismiss]);

  const api = useMemo(
    () => ({
      /** Successful action finished */
      success: (msg, opts) => show(msg, 'success', opts?.duration ?? 3600),
      /** User cancelled or action was aborted */
      cancel: (msg, opts) => show(msg, 'cancel', opts?.duration ?? 3000),
      /** Error, validation failure, or important warning */
      alert: (msg, opts) => show(msg, 'alert', opts?.duration ?? 5000),
      show,
      dismiss,
      dismissAll
    }),
    [dismiss, dismissAll, show]
  );

  useEffect(() => {
    const handler = (e) => {
      const d = e?.detail;
      if (!d || typeof d.message !== 'string' || !d.message.trim()) return;
      show(d.message, d.variant ?? 'success', d.duration);
    };
    window.addEventListener(APP_TOAST_EVENT, handler);
    return () => window.removeEventListener(APP_TOAST_EVENT, handler);
  }, [show]);

  const portal =
    typeof document !== 'undefined'
      ? createPortal(
          <div
            className="fixed top-4 right-4 z-[10050] flex max-h-[calc(100vh-2rem)] w-[min(22rem,calc(100vw-2rem))] flex-col gap-2 pointer-events-none"
            aria-live="polite"
            aria-relevant="additions removals"
          >
            {toasts.map((t) => {
              const meta = VARIANT_META[t.variant] || VARIANT_META.alert;
              const Icon = meta.Icon;
              return (
                <div
                  key={t.id}
                  role="status"
                  className={`pointer-events-auto flex gap-3 rounded-xl border px-3.5 py-3 shadow-lg ring-1 ring-black/[0.04] ${meta.box}`}
                >
                  <Icon className={`mt-0.5 h-5 w-5 shrink-0 ${meta.icon}`} aria-hidden />
                  <div className="min-w-0 flex-1 pt-px">
                    <p className="text-[11px] font-black uppercase tracking-wider opacity-75">{meta.label}</p>
                    <p className="mt-0.5 text-sm font-semibold leading-snug">{t.message}</p>
                  </div>
                  <button
                    type="button"
                    onClick={() => dismiss(t.id)}
                    className={`shrink-0 rounded-lg p-1.5 outline-none hover:bg-black/5 focus-visible:ring-2 focus-visible:ring-black/15 ${meta.icon}`}
                    aria-label="Dismiss notification"
                  >
                    <X className="h-4 w-4" />
                  </button>
                </div>
              );
            })}
          </div>,
          document.body
        )
      : null;

  return (
    <ToastContext.Provider value={api}>
      {children}
      {portal}
    </ToastContext.Provider>
  );
}

export function useToast() {
  const ctx = useContext(ToastContext);
  if (!ctx) throw new Error('useToast must be used within ToastProvider');
  return ctx;
}
