import React, { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Search } from 'lucide-react';
import { getActiveAdmissions } from '../mockIpdStore';
import { formatIpdDate, getInitials, inputClass } from '../ipdUtils';

export default function IpdPatientsPage() {
  const navigate = useNavigate();
  const [search, setSearch] = useState('');
  const [patients, setPatients] = useState([]);

  useEffect(() => {
    const refresh = () => setPatients(getActiveAdmissions());
    refresh();
    window.addEventListener('medoho-ipd-changed', refresh);
    return () => window.removeEventListener('medoho-ipd-changed', refresh);
  }, []);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return patients;
    return patients.filter((p) => p.patientName.toLowerCase().includes(q));
  }, [patients, search]);

  return (
    <div>
      <div className="mb-6">
        <h2 className="text-2xl font-black text-slate-800">Admitted Patients</h2>
        <p className="text-sm text-slate-500 mt-1">View & manage patients currently under inpatient care</p>
      </div>

      <div className="relative mb-4 max-w-md">
        <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
        <input
          className={`${inputClass} pl-9`}
          placeholder="Search by name..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
      </div>

      <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b border-slate-100 text-left text-[10px] font-black uppercase tracking-widest text-slate-400">
              <th className="px-5 py-3">Patient</th>
              <th className="px-5 py-3">Age / Gender</th>
              <th className="px-5 py-3">Bed</th>
              <th className="px-5 py-3">Doctor</th>
              <th className="px-5 py-3">Condition</th>
              <th className="px-5 py-3">Admitted</th>
              <th className="px-5 py-3 text-right">Action</th>
            </tr>
          </thead>
          <tbody>
            {filtered.map((a) => (
              <tr key={a.id} className="border-b border-slate-50 hover:bg-slate-50/50">
                <td className="px-5 py-4">
                  <div className="flex items-center gap-3">
                    <div className="w-9 h-9 rounded-full bg-brand-start/10 text-brand-start text-xs font-black flex items-center justify-center">
                      {getInitials(a.patientName)}
                    </div>
                    <div>
                      <p className="font-bold text-slate-800">{a.patientName}</p>
                      <p className="text-xs text-slate-500">{a.phone}</p>
                    </div>
                  </div>
                </td>
                <td className="px-5 py-4 text-slate-700">{a.age} / {a.gender}</td>
                <td className="px-5 py-4">
                  <p className="font-semibold text-slate-800">{a.bedLabel}</p>
                  <p className="text-xs text-slate-500">{a.wardName}</p>
                </td>
                <td className="px-5 py-4 text-slate-700">{a.doctorName}</td>
                <td className="px-5 py-4">
                  <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-bold bg-emerald-50 text-emerald-700">
                    <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
                    {a.condition}
                  </span>
                </td>
                <td className="px-5 py-4 text-slate-600">{formatIpdDate(a.admittedAt)}</td>
                <td className="px-5 py-4 text-right">
                  <button
                    type="button"
                    onClick={() => navigate(`/ipd/admissions/${a.id}`)}
                    className="px-3 py-1.5 rounded-lg border border-slate-200 text-xs font-bold text-slate-700 hover:bg-slate-50"
                  >
                    Open Profile
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        {!filtered.length && <p className="p-8 text-center text-slate-400">No admitted patients</p>}
      </div>
    </div>
  );
}
