import React, { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { getNursingNotes } from '../mockIpdStore';
import { formatIpdDateTime } from '../ipdUtils';

export default function IpdNursingNotesPage() {
  const navigate = useNavigate();
  const [notes, setNotes] = useState([]);

  useEffect(() => {
    const refresh = () => setNotes(getNursingNotes());
    refresh();
    window.addEventListener('medoho-ipd-changed', refresh);
    return () => window.removeEventListener('medoho-ipd-changed', refresh);
  }, []);

  const sorted = useMemo(
    () => [...notes].sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt)),
    [notes]
  );

  return (
    <div>
      <div className="mb-6">
        <h2 className="text-2xl font-black text-slate-800">Nursing Notes</h2>
        <p className="text-sm text-slate-500 mt-1">All vital logs and nursing observations</p>
      </div>

      <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b border-slate-100 text-left text-[10px] font-black uppercase tracking-widest text-slate-400">
              <th className="px-5 py-3">Patient</th>
              <th className="px-5 py-3">Vitals</th>
              <th className="px-5 py-3">Observations</th>
              <th className="px-5 py-3">Nurse</th>
              <th className="px-5 py-3">Date</th>
              <th className="px-5 py-3 text-right">Action</th>
            </tr>
          </thead>
          <tbody>
            {sorted.map((n) => (
              <tr key={n.id} className="border-b border-slate-50 hover:bg-slate-50/50">
                <td className="px-5 py-4 font-bold text-slate-800">{n.patientName}</td>
                <td className="px-5 py-4 text-slate-600 text-xs">
                  <span className="mr-2">BP {n.bp}</span>
                  <span className="mr-2">P {n.pulse}</span>
                  <span className="mr-2">T {n.temperature}</span>
                  <span>SpO2 {n.spo2}{n.spo2 <= 100 ? '%' : ''}</span>
                </td>
                <td className="px-5 py-4 text-slate-700">{n.observations || '—'}</td>
                <td className="px-5 py-4 text-slate-600">{n.nurse}</td>
                <td className="px-5 py-4 text-slate-600">{formatIpdDateTime(n.createdAt)}</td>
                <td className="px-5 py-4 text-right">
                  <button
                    type="button"
                    onClick={() => n.admissionId && navigate(`/ipd/admissions/${n.admissionId}`)}
                    className="text-brand-start font-bold text-sm hover:underline"
                  >
                    Open →
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        {!sorted.length && <p className="p-8 text-center text-slate-400">No nursing notes yet</p>}
      </div>
    </div>
  );
}
