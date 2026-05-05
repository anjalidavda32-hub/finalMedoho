import React from 'react';
import { useNavigate } from 'react-router-dom';
import { useLabDerivedData } from '../useLabDerivedData';
import LabTestsListDropdown from '../components/LabTestsListDropdown';

export default function LabCriticalAlertsPage() {
  const navigate = useNavigate();
  const { orders } = useLabDerivedData();
  const open = orders.filter((o) => o.isCritical);
  const acknowledged = orders.filter((o) => !o.isCritical).slice(0, 4);

  return (
    <div className="space-y-4">
      <p className="text-[11px] font-black text-[#7f1d1d] uppercase tracking-[0.16em]">Critical Abnormal Alerts</p>
      <h1 className="text-4xl font-black text-slate-900 tracking-tight mt-1">Critical Alerts</h1>
      <p className="text-sm text-slate-600 font-semibold">Urgent values requiring immediate clinical attention.</p>

      <div>
        <p className="text-xs font-black uppercase text-slate-500 mb-2">Open ({open.length})</p>
        <div className="space-y-2">
          {open.length === 0 ? (
            <div className="bg-white border border-slate-200 rounded-xl p-4 text-sm text-slate-500">No critical alerts.</div>
          ) : (
            open.map((item) => (
              <div key={item.id} className="rounded-xl border border-rose-200 bg-rose-50 p-4 flex items-center justify-between">
                <div>
                  <p className="font-black text-rose-800">{item.patientName} <span className="ml-1 text-[10px] px-2 py-0.5 border border-rose-200 rounded-full">CRITICAL</span></p>
                  <p className="text-sm text-rose-700">{item.tests[0] || 'Lab marker'}: abnormal</p>
                </div>
                <button
                  onClick={() => navigate(`/lab/orders/${item.id}`)}
                  className="px-3 py-1.5 bg-rose-600 text-white text-xs font-black rounded-lg"
                >
                  Review
                </button>
              </div>
            ))
          )}
        </div>
      </div>

      <div>
        <p className="text-xs font-black uppercase text-slate-500 mb-2">Acknowledged ({acknowledged.length})</p>
        <div className="bg-white rounded-xl border border-slate-200 divide-y divide-slate-100">
          {acknowledged.map((item) => (
            <div key={item.id} className="px-4 py-3 text-sm text-slate-600 flex flex-col sm:flex-row sm:items-start sm:justify-between gap-2">
              <span className="font-black text-slate-800 shrink-0">{item.patientName}</span>
              <div className="min-w-0 flex-1 sm:max-w-[70%]">
                <LabTestsListDropdown tests={item.tests} singleClassName="text-sm text-slate-600 font-semibold" compact />
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
