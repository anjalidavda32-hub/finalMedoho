import React, { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Search, Plus, UserPlus, X } from 'lucide-react';
import {
  getAdmissions,
  getIpdPatients,
  getDoctors,
  getDepartments,
  getBeds,
  addAdmission,
} from '../mockIpdStore';
import { formatIpdDateTime, inputClass, labelClass } from '../ipdUtils';

function AdmitModal({ open, onClose, onSubmit }) {
  const patients = getIpdPatients();
  const doctors = getDoctors();
  const departments = getDepartments();
  const availableBeds = getBeds().filter((b) => b.status === 'available');
  const [form, setForm] = useState({
    patientId: '',
    doctorId: '',
    department: '',
    admissionType: 'Planned',
    reason: '',
    diagnosis: '',
    expectedStay: 3,
    source: 'Direct Admission',
    bedId: '',
  });

  if (!open) return null;

  const set = (k, v) => setForm((f) => ({ ...f, [k]: v }));

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50 backdrop-blur-sm">
      <div className="bg-white rounded-2xl w-full max-w-2xl max-h-[90vh] overflow-y-auto shadow-xl">
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-100">
          <h3 className="text-lg font-black text-slate-800">Admit Patient</h3>
          <button type="button" onClick={onClose} className="p-1 rounded-lg hover:bg-slate-100">
            <X size={20} />
          </button>
        </div>
        <div className="p-6 space-y-4">
          <div className="grid sm:grid-cols-2 gap-4">
            <div>
              <label className={labelClass}>Patient</label>
              <select className={inputClass} value={form.patientId} onChange={(e) => set('patientId', e.target.value)}>
                <option value="">Select patient</option>
                {patients.map((p) => (
                  <option key={p.id} value={p.id}>{p.name}</option>
                ))}
              </select>
            </div>
            <div>
              <label className={labelClass}>Admitting Doctor</label>
              <select className={inputClass} value={form.doctorId} onChange={(e) => set('doctorId', e.target.value)}>
                <option value="">Select doctor</option>
                {doctors.map((d) => (
                  <option key={d.id} value={d.id}>{d.name}</option>
                ))}
              </select>
            </div>
            <div>
              <label className={labelClass}>Department</label>
              <select className={inputClass} value={form.department} onChange={(e) => set('department', e.target.value)}>
                <option value="">Select department</option>
                {departments.map((d) => (
                  <option key={d} value={d}>{d}</option>
                ))}
              </select>
            </div>
            <div>
              <label className={labelClass}>Admission Type</label>
              <select className={inputClass} value={form.admissionType} onChange={(e) => set('admissionType', e.target.value)}>
                <option>Planned</option>
                <option>Emergency</option>
                <option>OPD Conversion</option>
              </select>
            </div>
          </div>
          <div>
            <label className={labelClass}>Reason for admission</label>
            <input className={inputClass} value={form.reason} onChange={(e) => set('reason', e.target.value)} />
          </div>
          <div>
            <label className={labelClass}>Provisional Diagnosis</label>
            <textarea className={`${inputClass} min-h-[80px]`} value={form.diagnosis} onChange={(e) => set('diagnosis', e.target.value)} />
          </div>
          <div className="grid sm:grid-cols-2 gap-4">
            <div>
              <label className={labelClass}>Expected Stay (days)</label>
              <input type="number" className={inputClass} value={form.expectedStay} onChange={(e) => set('expectedStay', e.target.value)} />
            </div>
            <div>
              <label className={labelClass}>Source</label>
              <select className={inputClass} value={form.source} onChange={(e) => set('source', e.target.value)}>
                <option>Direct Admission</option>
                <option>OPD Conversion</option>
                <option>Emergency</option>
              </select>
            </div>
          </div>
          <div>
            <label className={labelClass}>Assign Bed (optional)</label>
            <select className={inputClass} value={form.bedId} onChange={(e) => set('bedId', e.target.value)}>
              <option value="">Select bed (or assign later)</option>
              {availableBeds.map((b) => (
                <option key={b.id} value={b.id}>{b.id} — {b.wardName} ({b.status})</option>
              ))}
            </select>
          </div>
        </div>
        <div className="flex justify-end gap-3 px-6 py-4 border-t border-slate-100">
          <button type="button" onClick={onClose} className="px-4 py-2 rounded-xl border border-slate-200 text-sm font-bold text-slate-600">
            Cancel
          </button>
          <button
            type="button"
            onClick={() => {
              if (!form.patientId || !form.doctorId || !form.department) return;
              onSubmit(form);
              onClose();
            }}
            className="px-4 py-2 rounded-xl bg-brand-start text-white text-sm font-bold flex items-center gap-2"
          >
            <UserPlus size={16} /> Admit Patient
          </button>
        </div>
      </div>
    </div>
  );
}

export default function IpdAdmissionsPage() {
  const navigate = useNavigate();
  const [search, setSearch] = useState('');
  const [admissions, setAdmissions] = useState([]);
  const [modalOpen, setModalOpen] = useState(false);

  useEffect(() => {
    const refresh = () => setAdmissions(getAdmissions());
    refresh();
    window.addEventListener('medoho-ipd-changed', refresh);
    return () => window.removeEventListener('medoho-ipd-changed', refresh);
  }, []);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return admissions;
    return admissions.filter(
      (a) =>
        a.patientName.toLowerCase().includes(q) ||
        a.department.toLowerCase().includes(q)
    );
  }, [admissions, search]);

  return (
    <div>
      <div className="flex flex-wrap items-start justify-between gap-4 mb-6">
        <div>
          <h2 className="text-2xl font-black text-slate-800">Admissions</h2>
          <p className="text-sm text-slate-500 mt-1">Manage patient admissions — direct & OPD conversion</p>
        </div>
        <button
          type="button"
          onClick={() => setModalOpen(true)}
          className="flex items-center gap-2 px-4 py-2.5 rounded-xl bg-brand-start text-white text-sm font-bold"
        >
          <Plus size={16} /> New Admission
        </button>
      </div>

      <div className="relative mb-4 max-w-md">
        <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
        <input
          className={`${inputClass} pl-9`}
          placeholder="Search patient or department..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
      </div>

      <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b border-slate-100 text-left text-[10px] font-black uppercase tracking-widest text-slate-400">
              <th className="px-5 py-3">Patient</th>
              <th className="px-5 py-3">Department</th>
              <th className="px-5 py-3">Admitted</th>
              <th className="px-5 py-3">Status</th>
              <th className="px-5 py-3 text-right">Action</th>
            </tr>
          </thead>
          <tbody>
            {filtered.map((a) => (
              <tr key={a.id} className="border-b border-slate-50 hover:bg-slate-50/50">
                <td className="px-5 py-4">
                  <p className="font-bold text-slate-800">{a.patientName}</p>
                  <p className="text-xs text-slate-500">{a.age}/{a.gender?.[0]} · {a.phone}</p>
                </td>
                <td className="px-5 py-4 text-slate-700">{a.department}</td>
                <td className="px-5 py-4 text-slate-600">{formatIpdDateTime(a.admittedAt)}</td>
                <td className="px-5 py-4">
                  <span className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-bold ${
                    a.status === 'admitted' ? 'bg-emerald-50 text-emerald-700' : 'bg-slate-100 text-slate-600'
                  }`}>
                    <span className={`w-1.5 h-1.5 rounded-full ${a.status === 'admitted' ? 'bg-emerald-500' : 'bg-slate-400'}`} />
                    {a.status === 'admitted' ? 'Admitted' : 'Discharged'}
                  </span>
                </td>
                <td className="px-5 py-4 text-right">
                  <button
                    type="button"
                    onClick={() => navigate(`/ipd/admissions/${a.id}`)}
                    className="text-brand-start font-bold text-sm hover:underline"
                  >
                    Open →
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        {!filtered.length && <p className="p-8 text-center text-slate-400">No admissions found</p>}
      </div>

      <AdmitModal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        onSubmit={(form) => addAdmission(form)}
      />
    </div>
  );
}
