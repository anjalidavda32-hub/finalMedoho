import React, { useEffect, useMemo, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  Droplet,
  Phone,
  MapPin,
  Plus,
} from 'lucide-react';
import {
  getAdmissionById,
  getTreatmentOrders,
  getNursingNotes,
  getIpdBills,
  addTreatmentOrder,
  addNursingNote,
  recordPayment,
} from '../mockIpdStore';
import {
  formatIpdDate,
  formatIpdDateTime,
  daysAgo,
  getInitials,
  inr,
  inputClass,
  labelClass,
} from '../ipdUtils';

const TABS = ['Overview', 'Treatment', 'Nursing Notes', 'Billing'];

function AddOrderModal({ open, onClose, admissionId, onSubmit }) {
  const [form, setForm] = useState({ type: 'Medicine', order: '', cost: 0 });
  if (!open) return null;
  const set = (k, v) => setForm((f) => ({ ...f, [k]: v }));
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50">
      <div className="bg-white rounded-2xl w-full max-w-md p-6 shadow-xl">
        <h3 className="text-lg font-black mb-4">Add Treatment Order</h3>
        <div className="space-y-3">
          <div>
            <label className={labelClass}>Type</label>
            <select className={inputClass} value={form.type} onChange={(e) => set('type', e.target.value)}>
              <option>Medicine</option>
              <option>Procedure</option>
              <option>Lab</option>
              <option>Treatment</option>
            </select>
          </div>
          <div>
            <label className={labelClass}>Order</label>
            <input className={inputClass} value={form.order} onChange={(e) => set('order', e.target.value)} />
          </div>
          <div>
            <label className={labelClass}>Cost (₹)</label>
            <input type="number" className={inputClass} value={form.cost} onChange={(e) => set('cost', e.target.value)} />
          </div>
        </div>
        <div className="flex justify-end gap-2 mt-4">
          <button type="button" onClick={onClose} className="px-4 py-2 rounded-xl border text-sm font-bold">Cancel</button>
          <button
            type="button"
            onClick={() => { onSubmit({ ...form, admissionId, orderedBy: 'Admin User' }); onClose(); }}
            className="px-4 py-2 rounded-xl bg-brand-start text-white text-sm font-bold"
          >
            Add Order
          </button>
        </div>
      </div>
    </div>
  );
}

function AddNoteModal({ open, onClose, admissionId, onSubmit }) {
  const [form, setForm] = useState({ bp: '', pulse: '', temperature: '', spo2: '', observations: '' });
  if (!open) return null;
  const set = (k, v) => setForm((f) => ({ ...f, [k]: v }));
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50">
      <div className="bg-white rounded-2xl w-full max-w-md p-6 shadow-xl">
        <h3 className="text-lg font-black mb-4">Add Nursing Note</h3>
        <div className="grid grid-cols-2 gap-3">
          <div><label className={labelClass}>BP</label><input className={inputClass} value={form.bp} onChange={(e) => set('bp', e.target.value)} /></div>
          <div><label className={labelClass}>Pulse</label><input className={inputClass} value={form.pulse} onChange={(e) => set('pulse', e.target.value)} /></div>
          <div><label className={labelClass}>Temp</label><input className={inputClass} value={form.temperature} onChange={(e) => set('temperature', e.target.value)} /></div>
          <div><label className={labelClass}>SpO2</label><input className={inputClass} value={form.spo2} onChange={(e) => set('spo2', e.target.value)} /></div>
        </div>
        <div className="mt-3">
          <label className={labelClass}>Observations</label>
          <textarea className={inputClass} value={form.observations} onChange={(e) => set('observations', e.target.value)} />
        </div>
        <div className="flex justify-end gap-2 mt-4">
          <button type="button" onClick={onClose} className="px-4 py-2 rounded-xl border text-sm font-bold">Cancel</button>
          <button
            type="button"
            onClick={() => { onSubmit({ ...form, admissionId, nurse: 'Admin User' }); onClose(); }}
            className="px-4 py-2 rounded-xl bg-brand-start text-white text-sm font-bold"
          >
            Save Note
          </button>
        </div>
      </div>
    </div>
  );
}

export default function IpdAdmissionDetailPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [admission, setAdmission] = useState(null);
  const [tab, setTab] = useState('Overview');
  const [orderModal, setOrderModal] = useState(false);
  const [noteModal, setNoteModal] = useState(false);

  const refresh = () => setAdmission(getAdmissionById(id));

  useEffect(() => {
    refresh();
    window.addEventListener('medoho-ipd-changed', refresh);
    return () => window.removeEventListener('medoho-ipd-changed', refresh);
  }, [id]);

  const orders = useMemo(
    () => (admission ? getTreatmentOrders().filter((o) => o.admissionId === admission.id) : []),
    [admission]
  );
  const notes = useMemo(
    () => (admission ? getNursingNotes().filter((n) => n.admissionId === admission.id) : []),
    [admission]
  );
  const bill = useMemo(
    () => (admission ? getIpdBills().find((b) => b.admissionId === admission.id) : null),
    [admission]
  );

  if (!admission) {
    return <p className="text-slate-500">Admission not found.</p>;
  }

  const currentDays = Math.max(1, Math.ceil((Date.now() - new Date(admission.admittedAt).getTime()) / 86400000));
  const latestNote = notes[0];

  return (
    <div>
      <button
        type="button"
        onClick={() => navigate('/ipd/admissions')}
        className="flex items-center gap-2 text-sm font-bold text-brand-start mb-4 hover:underline"
      >
        <ArrowLeft size={16} /> Back to admissions
      </button>

      <div className="bg-white rounded-2xl border border-slate-200 p-5 mb-4">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="flex items-start gap-4">
            <div className="w-14 h-14 rounded-xl bg-brand-start text-white text-lg font-black flex items-center justify-center">
              {getInitials(admission.patientName)}
            </div>
            <div>
              <h2 className="text-2xl font-black text-slate-800">{admission.patientName}</h2>
              <p className="text-sm text-slate-500 mt-1 flex flex-wrap items-center gap-3">
                <span>{admission.age} yrs · {admission.gender}</span>
                {admission.bloodGroup && (
                  <span className="flex items-center gap-1"><Droplet size={12} /> {admission.bloodGroup}</span>
                )}
                <span className="flex items-center gap-1"><Phone size={12} /> {admission.phone}</span>
                {(admission.city || admission.state) && (
                  <span className="flex items-center gap-1"><MapPin size={12} /> {admission.city}, {admission.state}</span>
                )}
              </p>
            </div>
          </div>
          <div className="flex flex-wrap gap-2">
            <span className="px-3 py-1 rounded-full text-xs font-bold bg-emerald-50 text-emerald-700">
              ● {admission.status === 'admitted' ? 'Admitted' : 'Discharged'}
            </span>
            <span className="px-3 py-1 rounded-full text-xs font-bold bg-blue-50 text-blue-700">
              ● {admission.admissionType}
            </span>
            <span className="px-3 py-1 rounded-full text-xs font-bold bg-emerald-50 text-emerald-700">
              ● {admission.condition}
            </span>
          </div>
        </div>
      </div>

      <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-3 mb-4">
        {[
          { label: 'Admitted', value: formatIpdDate(admission.admittedAt), sub: daysAgo(admission.admittedAt) },
          { label: 'Department', value: admission.department, sub: admission.doctorName },
          { label: 'Bed / Ward', value: admission.bedLabel, sub: admission.wardName },
          { label: 'Reason', value: admission.reason || '—', sub: '' },
        ].map((c) => (
          <div key={c.label} className="bg-white rounded-xl border border-slate-200 p-4">
            <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest">{c.label}</p>
            <p className="text-sm font-black text-slate-800 mt-1">{c.value}</p>
            {c.sub && <p className="text-xs text-slate-500 mt-0.5">{c.sub}</p>}
          </div>
        ))}
      </div>

      <div className="flex gap-1 bg-slate-100 rounded-xl p-1 mb-4 overflow-x-auto">
        {TABS.map((t) => (
          <button
            key={t}
            type="button"
            onClick={() => setTab(t)}
            className={`px-4 py-2 rounded-lg text-sm font-bold whitespace-nowrap transition-colors ${
              tab === t ? 'bg-white text-slate-800 shadow-sm' : 'text-slate-500 hover:text-slate-700'
            }`}
          >
            {t}
          </button>
        ))}
      </div>

      {tab === 'Overview' && (
        <div className="grid lg:grid-cols-2 gap-4">
          <div className="bg-white rounded-2xl border border-slate-200 p-5">
            <h3 className="text-sm font-black text-slate-800 mb-4">Admission Details</h3>
            <dl className="space-y-3 text-sm">
              {[
                ['Reason', admission.reason],
                ['Diagnosis', admission.diagnosis],
                ['Type', admission.admissionType],
                ['Source', admission.source],
                ['Expected Stay', `${admission.expectedStay} days`],
                ['Current Days', `${currentDays} days`],
              ].map(([k, v]) => (
                <div key={k} className="flex justify-between gap-4">
                  <dt className="text-slate-500 font-semibold">{k}</dt>
                  <dd className="text-slate-800 font-bold text-right">{v || '—'}</dd>
                </div>
              ))}
            </dl>
          </div>
          <div className="bg-white rounded-2xl border border-slate-200 p-5">
            <h3 className="text-sm font-black text-slate-800 mb-4">Latest Vitals</h3>
            {latestNote ? (
              <div className="text-sm space-y-2 text-slate-700">
                <p>BP {latestNote.bp} · P {latestNote.pulse} · T {latestNote.temperature} · SpO2 {latestNote.spo2}%</p>
                <p className="text-slate-500">{latestNote.observations}</p>
                <p className="text-xs text-slate-400">{formatIpdDateTime(latestNote.createdAt)}</p>
              </div>
            ) : (
              <p className="text-sm text-slate-400">No nursing notes yet.</p>
            )}
          </div>
        </div>
      )}

      {tab === 'Treatment' && (
        <div className="bg-white rounded-2xl border border-slate-200 p-5">
          <div className="flex justify-between items-center mb-4">
            <h3 className="text-sm font-black text-slate-800">Treatment Orders</h3>
            {admission.status === 'admitted' && (
              <button type="button" onClick={() => setOrderModal(true)} className="flex items-center gap-1 text-sm font-bold text-brand-start">
                <Plus size={16} /> Add Order
              </button>
            )}
          </div>
          <div className="space-y-2">
            {orders.map((o) => (
              <div key={o.id} className="flex justify-between p-3 rounded-xl border border-slate-100">
                <div>
                  <p className="font-bold text-slate-800">{o.order}</p>
                  <p className="text-xs text-slate-500">{o.type} · {o.orderedBy}</p>
                </div>
                <span className="font-bold text-slate-800">{inr(o.cost)}</span>
              </div>
            ))}
            {!orders.length && <p className="text-slate-400 text-sm">No orders yet</p>}
          </div>
        </div>
      )}

      {tab === 'Nursing Notes' && (
        <div className="bg-white rounded-2xl border border-slate-200 p-5">
          <div className="flex justify-between items-center mb-4">
            <h3 className="text-sm font-black text-slate-800">Nursing Notes</h3>
            {admission.status === 'admitted' && (
              <button type="button" onClick={() => setNoteModal(true)} className="flex items-center gap-1 text-sm font-bold text-brand-start">
                <Plus size={16} /> Add Note
              </button>
            )}
          </div>
          <div className="space-y-2">
            {notes.map((n) => (
              <div key={n.id} className="p-3 rounded-xl border border-slate-100">
                <p className="text-xs text-slate-500 mb-1">
                  BP {n.bp} · P {n.pulse} · T {n.temperature} · SpO2 {n.spo2}%
                </p>
                <p className="text-sm text-slate-800">{n.observations || '—'}</p>
                <p className="text-xs text-slate-400 mt-1">{n.nurse} · {formatIpdDateTime(n.createdAt)}</p>
              </div>
            ))}
            {!notes.length && <p className="text-slate-400 text-sm">No notes yet</p>}
          </div>
        </div>
      )}

      {tab === 'Billing' && bill && (
        <div className="bg-white rounded-2xl border border-slate-200 p-5">
          <h3 className="text-sm font-black text-slate-800 mb-4">Bill Summary</h3>
          <div className="grid sm:grid-cols-3 gap-4 mb-4">
            <div><p className="text-xs text-slate-500">Charges</p><p className="text-xl font-black">{inr(bill.charges)}</p></div>
            <div><p className="text-xs text-slate-500">Paid</p><p className="text-xl font-black text-emerald-600">{inr(bill.paid)}</p></div>
            <div><p className="text-xs text-slate-500">Due</p><p className="text-xl font-black text-rose-600">{inr(bill.due)}</p></div>
          </div>
          {bill.due > 0 && admission.status === 'admitted' && (
            <button
              type="button"
              onClick={() => recordPayment(bill.id, bill.due)}
              className="px-4 py-2 rounded-xl bg-brand-start text-white text-sm font-bold"
            >
              Record Full Payment ({inr(bill.due)})
            </button>
          )}
        </div>
      )}

      <AddOrderModal
        open={orderModal}
        onClose={() => setOrderModal(false)}
        admissionId={admission.id}
        onSubmit={(form) => addTreatmentOrder(form)}
      />
      <AddNoteModal
        open={noteModal}
        onClose={() => setNoteModal(false)}
        admissionId={admission.id}
        onSubmit={(form) => addNursingNote(form)}
      />
    </div>
  );
}
