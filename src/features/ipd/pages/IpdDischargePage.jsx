import React, { useEffect, useState } from 'react';
import { Plus, X, FileText } from 'lucide-react';
import {
  getDischarges,
  getActiveAdmissions,
  dischargePatient,
} from '../mockIpdStore';
import { formatIpdDate, inputClass, labelClass } from '../ipdUtils';

function DischargeModal({ open, onClose, onSubmit }) {
  const admissions = getActiveAdmissions();
  const [form, setForm] = useState({
    admissionId: '',
    finalDiagnosis: '',
    treatmentSummary: '',
    dischargeNotes: '',
    followUpPlan: '',
  });

  if (!open) return null;
  const set = (k, v) => setForm((f) => ({ ...f, [k]: v }));

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50 backdrop-blur-sm">
      <div className="bg-white rounded-2xl w-full max-w-lg max-h-[90vh] overflow-y-auto shadow-xl">
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-100">
          <h3 className="text-lg font-black text-slate-800">Discharge Patient</h3>
          <button type="button" onClick={onClose} className="p-1 rounded-lg hover:bg-slate-100">
            <X size={20} />
          </button>
        </div>
        <div className="p-6 space-y-4">
          <div>
            <label className={labelClass}>Admission</label>
            <select className={inputClass} value={form.admissionId} onChange={(e) => set('admissionId', e.target.value)}>
              <option value="">Select admitted patient</option>
              {admissions.map((a) => (
                <option key={a.id} value={a.id}>{a.patientName} — {a.department}</option>
              ))}
            </select>
          </div>
          <div>
            <label className={labelClass}>Final Diagnosis</label>
            <input className={inputClass} value={form.finalDiagnosis} onChange={(e) => set('finalDiagnosis', e.target.value)} />
          </div>
          <div>
            <label className={labelClass}>Treatment Summary</label>
            <textarea className={`${inputClass} min-h-[80px]`} value={form.treatmentSummary} onChange={(e) => set('treatmentSummary', e.target.value)} />
          </div>
          <div>
            <label className={labelClass}>Discharge Notes</label>
            <textarea className={`${inputClass} min-h-[80px]`} value={form.dischargeNotes} onChange={(e) => set('dischargeNotes', e.target.value)} />
          </div>
          <div>
            <label className={labelClass}>Follow-up Plan</label>
            <textarea className={`${inputClass} min-h-[80px]`} value={form.followUpPlan} onChange={(e) => set('followUpPlan', e.target.value)} />
          </div>
        </div>
        <div className="flex justify-end px-6 py-4 border-t border-slate-100">
          <button
            type="button"
            onClick={() => {
              if (!form.admissionId) return;
              onSubmit({ ...form, dischargedBy: 'Admin User' });
              onClose();
            }}
            className="px-4 py-2 rounded-xl bg-brand-start text-white text-sm font-bold"
          >
            Discharge Patient
          </button>
        </div>
      </div>
    </div>
  );
}

function SummaryModal({ discharge, onClose }) {
  if (!discharge) return null;
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50 backdrop-blur-sm">
      <div className="bg-white rounded-2xl w-full max-w-lg shadow-xl p-6">
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-lg font-black text-slate-800">Discharge Summary</h3>
          <button type="button" onClick={onClose} className="p-1 rounded-lg hover:bg-slate-100">
            <X size={20} />
          </button>
        </div>
        <div className="space-y-3 text-sm">
          <div><span className="font-bold text-slate-500">Patient:</span> {discharge.patientName}</div>
          <div><span className="font-bold text-slate-500">Diagnosis:</span> {discharge.diagnosis}</div>
          <div><span className="font-bold text-slate-500">Treatment:</span> {discharge.treatmentSummary || '—'}</div>
          <div><span className="font-bold text-slate-500">Notes:</span> {discharge.dischargeNotes || '—'}</div>
          <div><span className="font-bold text-slate-500">Follow-up:</span> {discharge.followUpPlan || '—'}</div>
          <div><span className="font-bold text-slate-500">Discharged:</span> {formatIpdDate(discharge.dischargedAt)} by {discharge.dischargedBy}</div>
        </div>
      </div>
    </div>
  );
}

export default function IpdDischargePage() {
  const [discharges, setDischarges] = useState([]);
  const [modalOpen, setModalOpen] = useState(false);
  const [summary, setSummary] = useState(null);

  useEffect(() => {
    const refresh = () => setDischarges(getDischarges());
    refresh();
    window.addEventListener('medoho-ipd-changed', refresh);
    return () => window.removeEventListener('medoho-ipd-changed', refresh);
  }, []);

  return (
    <div>
      <div className="flex flex-wrap items-start justify-between gap-4 mb-6">
        <div>
          <h2 className="text-2xl font-black text-slate-800">Discharge</h2>
          <p className="text-sm text-slate-500 mt-1">Finalize admissions with summary & follow-up</p>
        </div>
        <button
          type="button"
          onClick={() => setModalOpen(true)}
          className="flex items-center gap-2 px-4 py-2.5 rounded-xl bg-brand-start text-white text-sm font-bold"
        >
          <Plus size={16} /> New Discharge
        </button>
      </div>

      <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b border-slate-100 text-left text-[10px] font-black uppercase tracking-widest text-slate-400">
              <th className="px-5 py-3">Patient</th>
              <th className="px-5 py-3">Diagnosis</th>
              <th className="px-5 py-3">Discharged</th>
              <th className="px-5 py-3">By</th>
              <th className="px-5 py-3 text-right">Action</th>
            </tr>
          </thead>
          <tbody>
            {discharges.map((d) => (
              <tr key={d.id} className="border-b border-slate-50 hover:bg-slate-50/50">
                <td className="px-5 py-4 font-bold text-slate-800">{d.patientName}</td>
                <td className="px-5 py-4 text-slate-700">{d.diagnosis}</td>
                <td className="px-5 py-4 text-slate-600">{formatIpdDate(d.dischargedAt)}</td>
                <td className="px-5 py-4 text-slate-600">{d.dischargedBy}</td>
                <td className="px-5 py-4 text-right">
                  <button
                    type="button"
                    onClick={() => setSummary(d)}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-200 text-xs font-bold text-slate-700 hover:bg-slate-50"
                  >
                    <FileText size={14} /> Summary
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        {!discharges.length && <p className="p-8 text-center text-slate-400">No discharges yet</p>}
      </div>

      <DischargeModal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        onSubmit={(form) => dischargePatient(form)}
      />
      <SummaryModal discharge={summary} onClose={() => setSummary(null)} />
    </div>
  );
}
