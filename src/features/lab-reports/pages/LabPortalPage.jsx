import React, { useMemo, useState } from 'react';
import { Search } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { useLabReports } from '../LabReportsContext';
import { useLabDerivedData } from '../useLabDerivedData';
import LabTestsListDropdown from '../components/LabTestsListDropdown';

const statusFilters = ['all', 'requested', 'accepted', 'sample_collected', 'processing', 'completed'];

const statusClassMap = {
  requested: 'bg-amber-50 text-amber-700 border-amber-200',
  accepted: 'bg-brand-start/10 text-brand-start border-brand-start/20',
  sample_collected: 'bg-brand-end/15 text-brand-start border-brand-end/30',
  processing: 'bg-brand-end/10 text-brand-start border-brand-start/15',
  completed: 'bg-brand-end/20 text-brand-start border-brand-end/35'
};

const priorityClassMap = {
  urgent: 'bg-rose-50 text-rose-700 border-rose-200',
  normal: 'bg-brand-end/15 text-brand-start border-brand-start/20',
  routine: 'bg-slate-50 text-slate-700 border-slate-200'
};

const formatCreated = (value) => {
  if (!value) return '--';
  return new Date(value).toLocaleDateString('en-US');
};

export default function LabPortalPage() {
  const navigate = useNavigate();
  const { recentRequestIds } = useLabReports();
  const { orders } = useLabDerivedData();
  const [query, setQuery] = useState('');
  const [activeFilter, setActiveFilter] = useState('all');

  const rows = useMemo(() => {
    const q = query.trim().toLowerCase();
    return orders.filter((item) => {
      const matchesFilter = activeFilter === 'all' || item.status === activeFilter;
      if (!matchesFilter) return false;
      if (!q) return true;
      const haystack = [
        item.id,
        item.patientName,
        item.patientId,
        item.doctorName,
        ...(Array.isArray(item.tests) ? item.tests : [])
      ]
        .join(' ')
        .toLowerCase();
      return haystack.includes(q);
    });
  }, [orders, query, activeFilter]);

  return (
    <div className="min-h-screen bg-[#F8FAFC] p-5 sm:p-6 lg:p-8">
      <div className="max-w-7xl mx-auto">
        <p className="text-[11px] font-black text-brand-start tracking-[0.16em] uppercase">Diagnostics · Test Orders</p>
        <h1 className="text-4xl font-black text-[#0F172A] tracking-tight mt-1">Test Orders</h1>
        <p className="text-sm text-[#64748B] font-semibold mt-1">Track every order from request to review.</p>

        <div className="bg-white border border-[#E2E8F0] rounded-2xl shadow-sm mt-5">
          <div className="p-3 sm:p-4 border-b border-[#E2E8F0] flex flex-col lg:flex-row gap-3">
            <div className="relative lg:w-[340px]">
              <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
              <input
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search by patient, doctor, test..."
                className="w-full h-10 rounded-xl border border-slate-200 pl-9 pr-3 text-sm font-semibold text-slate-700 outline-none focus:border-brand-start focus:ring-2 focus:ring-brand-start/15"
              />
            </div>
            <div className="flex flex-wrap items-center gap-2">
              {statusFilters.map((filter) => (
                <button
                  key={filter}
                  onClick={() => setActiveFilter(filter)}
                  className={`px-3 py-1.5 rounded-full text-xs font-black border transition-all ${
                    activeFilter === filter
                      ? 'btn-brand text-white border-transparent shadow-md shadow-brand-start/25'
                      : 'bg-white text-slate-600 border-slate-200 hover:border-brand-start/30 hover:text-brand-start'
                  }`}
                >
                  {filter === 'all'
                    ? 'All'
                    : filter.split('_').map((v) => v[0].toUpperCase() + v.slice(1)).join(' ')}
                </button>
              ))}
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full min-w-[980px]">
              <thead>
                <tr className="text-left border-b border-[#E2E8F0]">
                  <th className="px-4 py-3 text-[11px] font-black uppercase tracking-widest text-slate-500">Order</th>
                  <th className="px-4 py-3 text-[11px] font-black uppercase tracking-widest text-slate-500">Patient</th>
                  <th className="px-4 py-3 text-[11px] font-black uppercase tracking-widest text-slate-500">Doctor</th>
                  <th className="px-4 py-3 text-[11px] font-black uppercase tracking-widest text-slate-500">Tests</th>
                  <th className="px-4 py-3 text-[11px] font-black uppercase tracking-widest text-slate-500">Priority</th>
                  <th className="px-4 py-3 text-[11px] font-black uppercase tracking-widest text-slate-500">Status</th>
                  <th className="px-4 py-3 text-[11px] font-black uppercase tracking-widest text-slate-500">Created</th>
                  <th className="px-4 py-3 text-[11px] font-black uppercase tracking-widest text-slate-500">Action</th>
                </tr>
              </thead>
              <tbody>
                {rows.length === 0 ? (
                  <tr>
                    <td colSpan={8} className="px-4 py-10 text-center text-sm font-semibold text-slate-500">
                      No requests found.
                    </td>
                  </tr>
                ) : (
                  rows.map((item) => {
                    const visualStatus = item.status;
                    return (
                      <tr
                        key={item.id}
                        className={`border-b border-slate-100 hover:bg-slate-50/70 ${
                          recentRequestIds.includes(item.id) ? 'bg-brand-start/[0.06]' : ''
                        }`}
                      >
                        <td className="px-4 py-3 text-[12px] font-bold text-slate-600">{item.id.slice(-8)}</td>
                        <td className="px-4 py-3 align-top min-w-[200px]">
                          <p className="text-sm font-black text-slate-900 leading-snug">
                            {item.patientName}
                            <span className="font-semibold text-slate-600"> · Patient ID </span>
                            <span className="font-bold text-slate-800">{item.patientId || '—'}</span>
                          </p>
                          <p className="text-[11px] text-slate-600 mt-1 font-mono font-bold text-slate-800 leading-snug break-all">
                            {item.invoiceNumber || '—'}
                          </p>
                        </td>
                        <td className="px-4 py-3 text-sm font-semibold text-slate-700">{item.doctorName}</td>
                        <td className="px-4 py-3 align-top min-w-[200px] max-w-[320px]">
                          <LabTestsListDropdown tests={item.tests} singleClassName="text-sm font-semibold text-slate-700" />
                        </td>
                        <td className="px-4 py-3">
                          <span className={`px-2 py-1 rounded-full text-[11px] font-black border ${priorityClassMap[item.priority] || priorityClassMap.normal}`}>
                            {String(item.priority || 'Normal').toLowerCase()}
                          </span>
                        </td>
                        <td className="px-4 py-3">
                          <span className={`px-2 py-1 rounded-full text-[11px] font-black border ${statusClassMap[visualStatus] || statusClassMap.requested}`}>
                            {item.statusLabel}
                          </span>
                        </td>
                        <td className="px-4 py-3 text-[12px] font-semibold text-slate-600">{formatCreated(item.sentAt)}</td>
                        <td className="px-4 py-3">
                          <button
                            onClick={() => navigate(`/lab/orders/${item.id}`)}
                            className="text-[12px] font-black text-brand-start hover:underline"
                          >
                            Open
                          </button>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
}
