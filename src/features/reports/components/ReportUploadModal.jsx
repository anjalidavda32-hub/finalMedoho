import React, { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { X, Upload, UserPlus } from 'lucide-react';
import { getPatientList, addReportToPatient } from '../../patients/mockPatientStore';

const TYPES = ['Laboratory', 'Radiology', 'Cardiology', 'Other'];

function fileToDataUrl(file) {
  return new Promise((resolve, reject) => {
    const r = new FileReader();
    r.onload = () => resolve(r.result);
    r.onerror = reject;
    r.readAsDataURL(file);
  });
}

const ReportUploadModal = ({ open, onClose, onSuccess }) => {
  const [patients, setPatients] = useState([]);
  const [patientId, setPatientId] = useState('');
  const [name, setName] = useState('');
  const [type, setType] = useState('Laboratory');
  const [date, setDate] = useState(() => new Date().toISOString().split('T')[0]);
  const [files, setFiles] = useState([]);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (open) {
      const list = getPatientList();
      setPatients(list);
      setPatientId(list[0]?.id || '');
      setName('');
      setType('Laboratory');
      setDate(new Date().toISOString().split('T')[0]);
      setFiles([]);
    }
  }, [open]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e) => {
      if (e.key === 'Escape') onClose();
    };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  if (!open) return null;

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!patientId || !name.trim()) {
      window.alert('Please select a patient and enter a report name.');
      return;
    }
    if (files.length === 0) {
      window.alert('Please add at least one image for this report.');
      return;
    }

    setBusy(true);
    try {
      const images = [];
      let totalBytes = 0;
      for (const f of files) {
        totalBytes += f.size;
        images.push(await fileToDataUrl(f));
      }
      const sizeMb = totalBytes / (1024 * 1024);
      const sizeStr = sizeMb >= 1 ? `${sizeMb.toFixed(2)} MB` : `${Math.round(totalBytes / 1024)} KB`;

      const id = `REP-${Date.now()}`;
      const report = {
        id,
        name: name.trim(),
        type,
        date,
        size: sizeStr,
        images,
      };

      addReportToPatient(patientId, report);
      onSuccess?.();
      onClose();
    } catch (err) {
      console.error(err);
      window.alert('Could not save the report. Please try again.');
    } finally {
      setBusy(false);
    }
  };

  return createPortal(
    <div className="fixed inset-0 z-[9999] flex items-center justify-center p-4">
      <div
        className="absolute inset-0 bg-slate-900/60 backdrop-blur-sm cursor-default"
        role="presentation"
        onClick={onClose}
        aria-hidden="true"
      />
      <div
        className="relative w-full max-w-lg rounded-[28px] overflow-hidden shadow-2xl border border-white/10 bg-white flex flex-col max-h-[90vh]"
        role="dialog"
        aria-modal="true"
        aria-labelledby="report-upload-title"
      >
        <div className="relative bg-gradient-to-r from-[#2ab5b5] to-[#1a6b8a] px-6 pt-6 pb-7 shrink-0">
          <button
            type="button"
            onClick={onClose}
            className="absolute top-4 right-4 w-10 h-10 rounded-full bg-white/15 hover:bg-white/25 flex items-center justify-center text-white border border-white/20"
            aria-label="Close"
          >
            <X size={20} strokeWidth={2.5} />
          </button>
          <div className="flex items-start gap-4 pr-14">
            <div className="w-12 h-12 rounded-2xl bg-white/20 flex items-center justify-center shrink-0">
              <UserPlus className="text-white" size={26} strokeWidth={2.5} />
            </div>
            <div>
              <h2 id="report-upload-title" className="text-[22px] font-black text-white tracking-tight">
                Upload new report
              </h2>
              <p className="mt-2 text-[10px] font-black text-white/95 tracking-[0.2em]">
                ADD REPORT &amp; IMAGES
              </p>
            </div>
          </div>
        </div>

        <form onSubmit={handleSubmit} className="overflow-y-auto flex-1 px-6 py-6 space-y-4">
          <div>
            <label className="block text-[11px] font-black text-[#1E293B] tracking-[0.12em] mb-2">PATIENT</label>
            <select
              value={patientId}
              onChange={(e) => setPatientId(e.target.value)}
              className="w-full rounded-xl border-2 border-[#E2E8F0] py-3 px-4 text-sm font-bold text-[#1E293B] outline-none focus:border-[#1a6b8a] focus:ring-4 focus:ring-[#1a6b8a]/10"
              required
            >
              {patients.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name} ({p.id})
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-[11px] font-black text-[#1E293B] tracking-[0.12em] mb-2">REPORT NAME</label>
            <input
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g. Chest X-Ray follow-up"
              className="w-full rounded-xl border-2 border-[#E2E8F0] py-3 px-4 text-sm font-bold text-[#1E293B] outline-none focus:border-[#1a6b8a] focus:ring-4 focus:ring-[#1a6b8a]/10"
              required
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-[11px] font-black text-[#1E293B] tracking-[0.12em] mb-2">TYPE</label>
              <select
                value={type}
                onChange={(e) => setType(e.target.value)}
                className="w-full rounded-xl border-2 border-[#E2E8F0] py-3 px-3 text-sm font-bold text-[#1E293B] outline-none focus:border-[#1a6b8a]"
              >
                {TYPES.map((t) => (
                  <option key={t} value={t}>
                    {t}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-[11px] font-black text-[#1E293B] tracking-[0.12em] mb-2">DATE</label>
              <input
                type="date"
                value={date}
                onChange={(e) => setDate(e.target.value)}
                className="w-full rounded-xl border-2 border-[#E2E8F0] py-3 px-3 text-sm font-bold text-[#1E293B] outline-none focus:border-[#1a6b8a]"
                required
              />
            </div>
          </div>

          <div>
            <label className="block text-[11px] font-black text-[#1E293B] tracking-[0.12em] mb-2">IMAGES</label>
            <label className="flex flex-col items-center justify-center border-2 border-dashed border-[#1a6b8a]/40 rounded-xl py-8 px-4 cursor-pointer hover:bg-[#1a6b8a]/5 transition-colors">
              <Upload className="text-[#1a6b8a] mb-2" size={28} />
              <span className="text-sm font-bold text-[#1a6b8a]">Choose images</span>
              <span className="text-xs text-[#64748B] mt-1">PNG, JPG, WebP — multiple files allowed</span>
              <input
                type="file"
                accept="image/*"
                multiple
                className="hidden"
                onChange={(e) => setFiles(Array.from(e.target.files || []))}
              />
            </label>
            {files.length > 0 && (
              <p className="mt-2 text-xs font-bold text-[#64748B]">
                {files.length} file{files.length !== 1 ? 's' : ''} selected
              </p>
            )}
          </div>

          <div className="flex gap-3 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="flex-1 py-3.5 rounded-xl font-bold text-sm text-[#64748B] border border-[#E2E8F0] hover:bg-slate-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={busy}
              className="flex-1 py-3.5 rounded-xl font-black text-sm text-white bg-gradient-to-r from-[#2ab5b5] to-[#1a6b8a] shadow-lg shadow-[#1a6b8a]/20 hover:brightness-105 disabled:opacity-60"
            >
              {busy ? 'Saving…' : 'Save report'}
            </button>
          </div>
        </form>
      </div>
    </div>,
    document.body
  );
};

export default ReportUploadModal;
