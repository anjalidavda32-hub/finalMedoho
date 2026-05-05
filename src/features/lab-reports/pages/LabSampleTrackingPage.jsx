import React from 'react';
import { useLabDerivedData } from '../useLabDerivedData';
import LabTestsListDropdown from '../components/LabTestsListDropdown';

const columns = ['Requested', 'Accepted', 'Sample Collected', 'Processing', 'Report Ready'];

export default function LabSampleTrackingPage() {
  const { orders } = useLabDerivedData();
  return (
    <div>
      <p className="text-[11px] font-black text-brand-start uppercase tracking-[0.16em]">Sample Tracking</p>
      <h1 className="text-4xl font-black text-slate-900 tracking-tight mt-1">Sample Workflow</h1>
      <p className="text-sm text-slate-600 font-semibold mb-4">Kanban view of every sample moving through the lab.</p>

      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-5 gap-3">
        {columns.map((col) => {
          const list = orders.filter((o) => o.status === col);
          return (
            <div key={col} className="rounded-xl border border-slate-200 bg-white p-3 min-h-[360px]">
              <div className="flex items-center justify-between mb-3">
                <h3 className="font-black text-slate-900">{col.replace('Sample Collected', 'Collected')}</h3>
                <span className="text-xs font-black text-slate-500">{list.length}</span>
              </div>
              <div className="space-y-2">
                {list.length === 0 ? (
                  <div className="border border-dashed border-slate-200 rounded-lg p-6 text-center text-sm text-slate-400">Empty</div>
                ) : (
                  list.map((item) => (
                    <div key={item.id} className="border border-slate-200 rounded-lg p-2.5">
                      <p className="text-sm font-black text-slate-900 leading-snug">{item.patientName}</p>
                      <p className="text-[11px] text-slate-600 mt-0.5">
                        <span className="font-bold text-slate-500">Patient ID</span>{' '}
                        {item.patientId || '—'}
                      </p>
                      <p className="text-[10px] text-slate-600 mt-0.5 font-mono font-bold">
                        {item.invoiceNumber || '—'}
                      </p>
                      <div className="mt-0.5">
                        <LabTestsListDropdown tests={item.tests} singleClassName="text-[11px] text-slate-500 font-semibold" compact />
                      </div>
                      <p className="text-[10px] text-slate-400 mt-1 uppercase tracking-wide font-bold">
                        Order <span className="font-mono normal-case">{item.id.slice(-8)}</span>
                      </p>
                    </div>
                  ))
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
