import React, { useEffect, useState, useCallback, useMemo } from 'react';
import { createPortal } from 'react-dom';
import {
  X,
  FileText,
  User,
  Calendar,
  Hash,
  Stethoscope,
  ImageIcon,
  ZoomIn,
  ZoomOut,
  Maximize2,
  Download
} from 'lucide-react';
import { formatReportDateForDisplay } from '../reportExportHelpers';
import { normalizeReportImages } from '../reportImages';
import GeneratedLabReportPreview from '../../lab-reports/components/GeneratedLabReportPreview';
import { useLabReportDocumentModel } from '../../lab-reports/useLabReportDocumentModel';

const ZOOM_MIN = 0.35;
const ZOOM_MAX = 4;
const ZOOM_STEP = 0.15;

const ReportPreviewModal = ({ report, onClose }) => {
  const [lightbox, setLightbox] = useState(null);
  const [zoom, setZoom] = useState(1);
  const lab = useLabReportDocumentModel(report);
  const images = useMemo(() => (report ? normalizeReportImages(report) : []), [report]);

  const openLightbox = useCallback((src, idx) => {
    setZoom(1);
    setLightbox({ src, idx });
  }, []);

  const closeLightbox = useCallback(() => {
    setLightbox(null);
    setZoom(1);
  }, []);

  useEffect(() => {
    if (!report) return;
    const onKey = (e) => {
      if (e.key === 'Escape') {
        if (lightbox) closeLightbox();
        else onClose();
      }
    };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [report, onClose, lightbox, closeLightbox]);

  useEffect(() => {
    if (lightbox) document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = '';
    };
  }, [lightbox]);

  if (!report) return null;

  const linkedLab = Boolean(report.linkedLabRequestId);
  const wideModal = linkedLab && (lab.showPdfViewer || lab.showStructuredLab);

  return (
    <>
      {createPortal(
        <div className="fixed inset-0 z-[9999] flex items-center justify-center p-2 sm:p-4">
          <div
            className="absolute inset-0 bg-slate-900/60 backdrop-blur-sm cursor-default"
            role="presentation"
            onClick={onClose}
            aria-hidden="true"
          />
          <div
            className={`relative w-full max-h-[min(95dvh,100vh-1rem)] overflow-hidden rounded-[28px] shadow-2xl border border-[#E2E8F0] flex flex-col bg-white min-h-0 ${
              wideModal ? 'max-w-[min(90rem,calc(100vw-1rem))]' : 'max-w-3xl'
            }`}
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

            <div className="overflow-y-auto flex-1 min-h-0 px-6 sm:px-8 py-6 sm:py-8 space-y-6 text-[#1E293B]">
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
                {linkedLab && (
                  <div className="flex items-start gap-3 p-4 rounded-2xl bg-[#F8FAFC] border border-[#E2E8F0] sm:col-span-2">
                    <Hash className="text-[#1a6b8a] shrink-0 mt-0.5" size={18} />
                    <div className="min-w-0">
                      <p className="text-[10px] font-black text-[#94A3B8] uppercase tracking-widest mb-1">Lab order</p>
                      <p className="font-mono font-bold text-sm break-all">{report.linkedLabRequestId}</p>
                    </div>
                  </div>
                )}
              </div>

              {linkedLab ? (
                <div className="rounded-2xl border border-[#E2E8F0] bg-[#F8FAFC] p-4 sm:p-6 flex flex-col min-w-0 w-full">
                  {lab.showPdfViewer ? (
                    <div className="w-full min-h-[min(280px,40dvh)] h-[clamp(240px,50dvh,560px)] rounded-xl bg-slate-100 mb-4 overflow-hidden border-2 border-white shadow-sm">
                      <iframe
                        title={report.name}
                        src={lab.pdfIframeSrc || lab.preview}
                        className="w-full h-full border-0 bg-white"
                      />
                    </div>
                  ) : null}
                  {lab.showImageViewer && lab.preview ? (
                    <button
                      type="button"
                      onClick={() => openLightbox(lab.preview, 0)}
                      className="w-full max-w-md mx-auto mb-4 rounded-xl overflow-hidden border-2 border-white shadow-sm cursor-zoom-in focus:outline-none focus:ring-2 focus:ring-[#2ab5b5]"
                    >
                      <img
                        src={lab.preview}
                        alt={report.name}
                        className="w-full h-auto object-contain max-h-64 bg-slate-100"
                      />
                    </button>
                  ) : null}
                  {lab.showStructuredLab && lab.mergedLabOrder ? (
                    <div className="w-full overflow-x-auto -mx-1 px-1 sm:mx-0 sm:px-0">
                      <GeneratedLabReportPreview
                        order={lab.mergedLabOrder}
                        sections={lab.parameterSectionsForExport}
                        organization={lab.labReportOrg}
                        primaryDoctor={lab.labReportPrimaryDoctor}
                        reportNote={lab.mergedLabOrder.reportNote}
                      />
                    </div>
                  ) : null}
                  {!lab.showAnyMedia && !lab.showStructuredLab ? (
                    <p className="text-sm text-center text-slate-500 font-semibold py-8 px-2">
                      Full report preview is not available here yet. Open the patient file or Lab order to refresh
                      data, or use Download if a PDF was saved.
                    </p>
                  ) : null}
                  <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest mt-4 text-center">
                    {report.size}
                  </p>
                </div>
              ) : (
                <>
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
                          className="rounded-xl overflow-hidden border border-[#E2E8F0] bg-white shadow-sm group"
                        >
                          <button
                            type="button"
                            onClick={() => openLightbox(src, idx)}
                            className="block w-full text-left cursor-zoom-in focus:outline-none focus:ring-2 focus:ring-[#2ab5b5] focus:ring-inset"
                            title="Click to zoom"
                            aria-label={`Zoom report attachment ${idx + 1}`}
                          >
                            <img
                              src={src}
                              alt={`Report attachment ${idx + 1}`}
                              className="w-full h-auto object-contain max-h-64 bg-slate-100 transition-transform group-hover:scale-[1.02]"
                              loading="lazy"
                              onError={(e) => {
                                e.currentTarget.src = normalizeReportImages({ id: report.id })[idx % 2];
                              }}
                            />
                            <span className="flex items-center justify-center gap-1.5 py-1.5 text-[10px] font-black uppercase tracking-wider text-[#1a6b8a] bg-[#f0fdfa] border-t border-[#E2E8F0]">
                              <Maximize2 size={12} /> Tap to zoom
                            </span>
                          </button>
                          <figcaption className="text-[10px] font-bold text-[#64748B] px-3 py-2 text-center">
                            Attachment {idx + 1}
                          </figcaption>
                        </figure>
                      ))}
                    </div>
                  </div>
                </>
              )}
            </div>

            <div className="px-6 sm:px-8 py-4 border-t border-[#E2E8F0] bg-[#F8FAFC] shrink-0 flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
              {linkedLab ? (
                <button
                  type="button"
                  onClick={() => void lab.downloadReport()}
                  disabled={!lab.canDownloadReport || lab.downloadBusy}
                  className="inline-flex items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-[#2ab5b5] to-[#1a6b8a] px-5 py-3 text-xs font-black uppercase tracking-widest text-white shadow-md disabled:opacity-40 disabled:pointer-events-none"
                >
                  <Download size={16} strokeWidth={2.5} />
                  {lab.downloadBusy ? 'Preparing PDF…' : 'Download report'}
                </button>
              ) : (
                <span />
              )}
              <p className="text-[11px] text-center sm:text-right text-[#94A3B8] font-medium">
                Medoho — Healthcare Management Platform
              </p>
            </div>
          </div>
        </div>,
        document.body
      )}
      {lightbox &&
        createPortal(
          <ImageZoomLightbox
            src={lightbox.src}
            alt={`Report attachment ${lightbox.idx + 1}`}
            zoom={zoom}
            setZoom={setZoom}
            onClose={closeLightbox}
          />,
          document.body
        )}
    </>
  );
};

const ImageZoomLightbox = ({ src, alt, zoom, setZoom, onClose }) => {
  const clampZoom = useCallback((z) => Math.min(ZOOM_MAX, Math.max(ZOOM_MIN, z)), []);

  useEffect(() => {
    const onKey = (e) => {
      if (e.key === 'Escape') {
        onClose();
        return;
      }
      if (e.key === '+' || e.key === '=') {
        e.preventDefault();
        setZoom((z) => clampZoom(z + ZOOM_STEP));
      }
      if (e.key === '-' || e.key === '_') {
        e.preventDefault();
        setZoom((z) => clampZoom(z - ZOOM_STEP));
      }
    };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [onClose, setZoom, clampZoom]);

  return (
    <div
      className="fixed inset-0 z-[10000] flex flex-col bg-black/88 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-label="Image zoom"
      onClick={onClose}
    >
      <div className="flex flex-col h-full min-h-0" onClick={(e) => e.stopPropagation()}>
        <div className="flex items-center justify-between gap-2 px-4 py-3 border-b border-white/10 shrink-0">
          <p className="text-xs font-black text-white/90 uppercase tracking-widest">Zoom preview</p>
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => setZoom((z) => clampZoom(z - ZOOM_STEP))}
              className="p-2.5 rounded-xl bg-white/10 text-white hover:bg-white/20 border border-white/20"
              aria-label="Zoom out"
            >
              <ZoomOut size={18} />
            </button>
            <button
              type="button"
              onClick={() => setZoom(1)}
              className="px-3 py-2 rounded-xl text-[11px] font-black text-white bg-white/10 hover:bg-white/20 border border-white/20 min-w-[3.5rem]"
            >
              {Math.round(zoom * 100)}%
            </button>
            <button
              type="button"
              onClick={() => setZoom((z) => clampZoom(z + ZOOM_STEP))}
              className="p-2.5 rounded-xl bg-white/10 text-white hover:bg-white/20 border border-white/20"
              aria-label="Zoom in"
            >
              <ZoomIn size={18} />
            </button>
            <button
              type="button"
              onClick={onClose}
              className="p-2.5 rounded-xl bg-white/10 text-white hover:bg-rose-500/80 border border-white/20 ml-1"
              aria-label="Close zoom"
            >
              <X size={18} />
            </button>
          </div>
        </div>
        <div
          className="flex-1 min-h-0 overflow-auto flex items-center justify-center p-4 cursor-grab active:cursor-grabbing"
          onWheel={(e) => {
            e.preventDefault();
            const delta = e.deltaY > 0 ? -ZOOM_STEP : ZOOM_STEP;
            setZoom((z) => clampZoom(z + delta));
          }}
        >
          <div
            className="inline-flex max-w-none"
            style={{
              transform: `scale(${zoom})`,
              transformOrigin: 'center center',
              transition: 'transform 0.12s ease-out'
            }}
          >
            <img
              src={src}
              alt={alt}
              className="max-w-[min(100vw,1200px)] max-h-[min(85vh,900px)] w-auto h-auto object-contain select-none pointer-events-none"
              draggable={false}
            />
          </div>
        </div>
        <p className="text-center text-[10px] font-bold text-white/50 pb-3 shrink-0">Scroll wheel to zoom · + / − keys</p>
      </div>
    </div>
  );
};

export default ReportPreviewModal;
