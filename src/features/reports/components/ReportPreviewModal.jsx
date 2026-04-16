import React, { useEffect } from 'react';
import { createPortal } from 'react-dom';
import { X, FileText, User, Calendar, Hash, Stethoscope, ImageIcon } from 'lucide-react';
import { formatReportDateForDisplay } from '../reportExportHelpers';
import { normalizeReportImages } from '../reportImages';

const ReportPreviewModal = ({ report, onClose }) => {
  useEffect(() => {
    if (!report) return;
    const onKey = (e) => {
      if (e.key === 'Escape') onClose();
    };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [report, onClose]);

  if (!report) return null;

  const images = normalizeReportImages(report);

  return createPortal(
    <div className="fixed inset-0 z-[9999] flex items-center justify-center p-4">
      <div
        className="absolute inset-0 bg-slate-900/60 backdrop-blur-sm cursor-default"
        role="presentation"
        onClick={onClose}
        aria-hidden="true"
      />
      <div
        className="relative w-full max-w-3xl max-h-[92vh] overflow-hidden rounded-[28px] shadow-2xl border border-[#E2E8F0] flex flex-col bg-white"
        role="dialog"
        aria-modal="true"
        aria-labelledby="report-preview-title"
      >
        <div className="bg-gradient-to-r from-[#2ab5b5] to-[#1a6b8a] px-6 py-5 flex items-start justify-between gap-4 shrink-0">
          <div className="flex items-start gap-3 min-w-0">
            <div className="w-11 h-11 rounded-xl bg-white/20 flex items-center justify-center shrink-0">
              <FileText className="text-white" size={22} />
            </div>
            <div className="min-w-0">
              <p className="text-[10px] font-black text-white/90 uppercase tracking-[0.2em] mb-1">Report preview</p>
              <h2 id="report-preview-title" className="text-lg font-black text-white leading-snug break-words">
                {report.name}
              </h2>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="w-10 h-10 rounded-full bg-white/15 hover:bg-white/25 flex items-center justify-center text-white border border-white/20 shrink-0"
            aria-label="Close"
          >
            <X size={20} />
          </button>
        </div>

        <div className="overflow-y-auto flex-1 px-8 py-8 space-y-6 text-[#1E293B]">
          <div className="grid sm:grid-cols-2 gap-4">
            <div className="flex items-start gap-3 p-4 rounded-2xl bg-[#F8FAFC] border border-[#E2E8F0]">
              <Hash className="text-[#1a6b8a] shrink-0 mt-0.5" size={18} />
              <div>
                <p className="text-[10px] font-black text-[#94A3B8] uppercase tracking-widest mb-1">Report ID</p>
                <p className="font-bold text-sm">{report.id}</p>
              </div>
            </div>
            <div className="flex items-start gap-3 p-4 rounded-2xl bg-[#F8FAFC] border border-[#E2E8F0]">
              <Stethoscope className="text-[#1a6b8a] shrink-0 mt-0.5" size={18} />
              <div>
                <p className="text-[10px] font-black text-[#94A3B8] uppercase tracking-widest mb-1">Type</p>
                <p className="font-bold text-sm">{report.type}</p>
              </div>
            </div>
            <div className="flex items-start gap-3 p-4 rounded-2xl bg-[#F8FAFC] border border-[#E2E8F0]">
              <User className="text-[#1a6b8a] shrink-0 mt-0.5" size={18} />
              <div>
                <p className="text-[10px] font-black text-[#94A3B8] uppercase tracking-widest mb-1">Patient</p>
                <p className="font-bold text-sm">{report.patientName}</p>
                <p className="text-xs text-[#64748B] mt-0.5">{report.patientId}</p>
              </div>
            </div>
            <div className="flex items-start gap-3 p-4 rounded-2xl bg-[#F8FAFC] border border-[#E2E8F0]">
              <Calendar className="text-[#1a6b8a] shrink-0 mt-0.5" size={18} />
              <div>
                <p className="text-[10px] font-black text-[#94A3B8] uppercase tracking-widest mb-1">Report date</p>
                <p className="font-bold text-sm">{formatReportDateForDisplay(report.date)}</p>
              </div>
            </div>
          </div>

          <div className="rounded-2xl border border-[#E2E8F0] bg-white p-6 shadow-sm">
            <h3 className="text-xs font-black text-[#1a6b8a] uppercase tracking-[0.15em] mb-3">Clinical summary</h3>
            <p className="text-sm leading-relaxed text-[#475569]">
              Structured report metadata for {report.name}. File size on record:{' '}
              <span className="font-bold text-[#1E293B]">{report.size}</span>.
            </p>
          </div>

          <div className="rounded-2xl border border-[#E2E8F0] bg-[#F8FAFC] p-6">
            <div className="flex items-center gap-2 mb-4">
              <ImageIcon className="text-[#1a6b8a]" size={20} />
              <h3 className="text-sm font-black text-[#1E293B] uppercase tracking-[0.12em]">
                Uploaded images ({images.length})
              </h3>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {images.map((src, idx) => (
                <figure
                  key={`${report.id}-img-${idx}`}
                  className="rounded-xl overflow-hidden border border-[#E2E8F0] bg-white shadow-sm"
                >
                  <img
                    src={src}
                    alt={`Report attachment ${idx + 1}`}
                    className="w-full h-auto object-contain max-h-64 bg-slate-100"
                    loading="lazy"
                  />
                  <figcaption className="text-[10px] font-bold text-[#64748B] px-3 py-2 text-center">
                    Attachment {idx + 1}
                  </figcaption>
                </figure>
              ))}
            </div>
          </div>
        </div>

        <div className="px-8 py-4 border-t border-[#E2E8F0] bg-[#F8FAFC] shrink-0">
          <p className="text-[11px] text-center text-[#94A3B8] font-medium">
            Medoho — Healthcare Management Platform
          </p>
        </div>
      </div>
    </div>,
    document.body
  );
};

export default ReportPreviewModal;
