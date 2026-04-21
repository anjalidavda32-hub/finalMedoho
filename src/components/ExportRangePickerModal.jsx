import React, { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { X, Download } from 'lucide-react';
import { EXPORT_MODAL_OPTIONS } from '../utils/exportDateRange';

const ExportRangePickerModal = ({ open, onClose, onSelectRange }) => {
  const [preset, setPreset] = useState('1m');
  const [customFrom, setCustomFrom] = useState('');
  const [customTo, setCustomTo] = useState('');

  useEffect(() => {
    if (open) {
      setPreset('1m');
      setCustomFrom('');
      setCustomTo('');
    }
  }, [open]);

  useEffect(() => {
    if (!open) return;

    const onKeyDown = (event) => {
      if (event.key === 'Escape') onClose();
    };

    document.addEventListener('keydown', onKeyDown);
    return () => document.removeEventListener('keydown', onKeyDown);
  }, [open, onClose]);

  if (!open) return null;

  const handleConfirm = () => {
    const selectedPreset =
      preset === 'custom'
        ? {
            value: 'custom',
            from: customFrom,
            to: customTo,
          }
        : preset;
    onSelectRange(selectedPreset);
    onClose();
  };
  const isCustomInvalid = preset === 'custom' && (!customFrom || !customTo || customFrom > customTo);

  return createPortal(
    <div className="fixed inset-0 z-[9999] flex items-center justify-center p-4">
      <div
        className="absolute inset-0 bg-slate-900/60 backdrop-blur-sm cursor-default"
        role="presentation"
        onClick={onClose}
        aria-hidden="true"
      />
      <div
        className="relative w-full max-w-[440px] rounded-[28px] overflow-hidden shadow-2xl border border-white/10"
        role="dialog"
        aria-modal="true"
        aria-labelledby="export-range-picker-title"
      >
        <div className="relative bg-gradient-to-r from-[#2ab5b5] to-[#1a6b8a] px-6 pt-6 pb-7">
          <button
            type="button"
            onClick={onClose}
            className="absolute top-4 right-4 w-10 h-10 rounded-full bg-white/15 hover:bg-white/25 flex items-center justify-center text-white transition-colors border border-white/20"
            aria-label="Close"
          >
            <X size={20} strokeWidth={2.5} />
          </button>
          <div className="flex items-start gap-4 pr-14">
            <div className="w-12 h-12 rounded-2xl bg-white/20 flex items-center justify-center shrink-0 mt-0.5">
              <Download className="text-white" size={26} strokeWidth={2.5} />
            </div>
            <div>
              <h2 id="export-range-picker-title" className="text-[22px] font-black text-white tracking-tight leading-tight">
                Export Range
              </h2>
              <p className="mt-2 text-[10px] font-black text-white/95 tracking-[0.24em]">
                SELECT A TIME RANGE
              </p>
            </div>
          </div>
        </div>

        <div className="bg-white px-6 py-7 rounded-b-[28px] space-y-5">
          <div>
            <label
              htmlFor="export-range-preset"
              className="block text-[11px] font-black text-[#1E293B] tracking-[0.14em] mb-2"
            >
              TIME RANGE
            </label>
            <div className="relative">
              <select
                id="export-range-preset"
                value={preset}
                onChange={(e) => setPreset(e.target.value)}
                className="w-full appearance-none rounded-xl border-2 border-[#1E293B] bg-white py-3.5 pl-4 pr-11 text-[15px] font-bold text-[#1E293B] outline-none focus:ring-4 focus:ring-[#1a6b8a]/15 cursor-pointer"
              >
                {EXPORT_MODAL_OPTIONS.map((option) => (
                  <option key={option.value} value={option.value}>
                    {option.label}
                  </option>
                ))}
              </select>
              <span className="pointer-events-none absolute right-4 top-1/2 -translate-y-1/2 text-[#1E293B]">
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" aria-hidden>
                  <path d="M6 9l6 6 6-6" />
                </svg>
              </span>
            </div>
          </div>
          {preset === 'custom' && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-[10px] font-black text-[#64748B] uppercase tracking-[0.12em] mb-1.5">
                  From
                </label>
                <input
                  type="date"
                  value={customFrom}
                  onChange={(e) => setCustomFrom(e.target.value)}
                  className="w-full rounded-xl border border-[#CBD5E1] bg-white py-3 px-3.5 text-sm font-bold text-[#1E293B] outline-none focus:ring-4 focus:ring-[#1a6b8a]/10 focus:border-[#1a6b8a]"
                />
              </div>
              <div>
                <label className="block text-[10px] font-black text-[#64748B] uppercase tracking-[0.12em] mb-1.5">
                  To
                </label>
                <input
                  type="date"
                  value={customTo}
                  onChange={(e) => setCustomTo(e.target.value)}
                  className="w-full rounded-xl border border-[#CBD5E1] bg-white py-3 px-3.5 text-sm font-bold text-[#1E293B] outline-none focus:ring-4 focus:ring-[#1a6b8a]/10 focus:border-[#1a6b8a]"
                />
              </div>
            </div>
          )}

          <button
            type="button"
            onClick={handleConfirm}
            disabled={isCustomInvalid}
            className="w-full py-4 rounded-xl font-black text-[14px] tracking-wide text-white bg-gradient-to-r from-[#2ab5b5] to-[#1a6b8a] shadow-lg shadow-[#1a6b8a]/25 hover:brightness-105 active:scale-[0.99] transition-all disabled:opacity-50 disabled:cursor-not-allowed"
          >
            Download
          </button>
        </div>
      </div>
    </div>,
    document.body
  );
};

export default ExportRangePickerModal;
