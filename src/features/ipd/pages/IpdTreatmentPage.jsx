import React, { useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Search, ChevronDown, Check } from 'lucide-react';
import { getTreatmentOrders } from '../mockIpdStore';
import { formatIpdDateTime, inr, inputClass } from '../ipdUtils';

const TYPE_FILTERS = ['All types', 'Treatment', 'Medicine', 'Lab Test', 'Procedure', 'Lab'];

export default function IpdTreatmentPage() {
  const navigate = useNavigate();
  const [search, setSearch] = useState('');
  const [typeFilter, setTypeFilter] = useState('All types');
  const [orders, setOrders] = useState([]);
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const dropdownRef = useRef(null);

  useEffect(() => {
    const refresh = () => setOrders(getTreatmentOrders());
    refresh();
    window.addEventListener('medoho-ipd-changed', refresh);
    return () => window.removeEventListener('medoho-ipd-changed', refresh);
  }, []);

  useEffect(() => {
    const handler = (e) => {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target)) setDropdownOpen(false);
    };
    document.addEventListener('mousedown', handler);
    return () => document.removeEventListener('mousedown', handler);
  }, []);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return orders.filter((o) => {
      const matchSearch =
        !q ||
        o.patientName.toLowerCase().includes(q) ||
        o.order.toLowerCase().includes(q) ||
        o.type.toLowerCase().includes(q);
      const matchType =
        typeFilter === 'All types' ||
        o.type.toLowerCase() === typeFilter.toLowerCase() ||
        (typeFilter === 'Lab Test' && o.type.toLowerCase() === 'lab');
      return matchSearch && matchType;
    });
  }, [orders, search, typeFilter]);

  return (
    <div>
      <div className="mb-6">
        <h2 className="text-2xl font-black text-slate-800">Treatment Orders</h2>
        <p className="text-sm text-slate-500 mt-1">All orders across admitted patients</p>
      </div>

      <div className="flex flex-wrap gap-3 mb-4">
        <div className="relative flex-1 min-w-[200px] max-w-md">
          <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
          <input
            className={`${inputClass} pl-9`}
            placeholder="Search..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>
        <div className="relative" ref={dropdownRef}>
          <button
            type="button"
            onClick={() => setDropdownOpen(!dropdownOpen)}
            className="flex items-center gap-2 px-4 py-2.5 rounded-xl border border-slate-200 bg-white text-sm font-bold text-slate-700 min-w-[140px] justify-between"
          >
            {typeFilter}
            <ChevronDown size={16} />
          </button>
          {dropdownOpen && (
            <div className="absolute left-0 mt-1 w-full min-w-[160px] bg-white rounded-xl border border-slate-200 shadow-lg z-20">
              {TYPE_FILTERS.map((t) => (
                <button
                  key={t}
                  type="button"
                  onClick={() => { setTypeFilter(t); setDropdownOpen(false); }}
                  className={`w-full flex items-center justify-between px-4 py-2.5 text-sm font-semibold ${
                    typeFilter === t ? 'bg-brand-start text-white' : 'text-slate-700 hover:bg-slate-50'
                  }`}
                >
                  {t}
                  {typeFilter === t && <Check size={14} />}
                </button>
              ))}
            </div>
          )}
        </div>
      </div>

      <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b border-slate-100 text-left text-[10px] font-black uppercase tracking-widest text-slate-400">
              <th className="px-5 py-3">Type</th>
              <th className="px-5 py-3">Patient</th>
              <th className="px-5 py-3">Order</th>
              <th className="px-5 py-3">Cost</th>
              <th className="px-5 py-3">By</th>
              <th className="px-5 py-3">Date</th>
              <th className="px-5 py-3 text-right">Action</th>
            </tr>
          </thead>
          <tbody>
            {filtered.map((o) => (
              <tr key={o.id} className="border-b border-slate-50 hover:bg-slate-50/50">
                <td className="px-5 py-4 font-semibold text-slate-700">{o.type}</td>
                <td className="px-5 py-4 text-slate-800">{o.patientName}</td>
                <td className="px-5 py-4 text-slate-700">{o.order}</td>
                <td className="px-5 py-4 font-semibold text-slate-800">{inr(o.cost)}</td>
                <td className="px-5 py-4 text-slate-600">{o.orderedBy}</td>
                <td className="px-5 py-4 text-slate-600">{formatIpdDateTime(o.createdAt)}</td>
                <td className="px-5 py-4 text-right">
                  <button
                    type="button"
                    onClick={() => o.admissionId && navigate(`/ipd/admissions/${o.admissionId}`)}
                    className="text-brand-start font-bold text-sm hover:underline"
                  >
                    Open →
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        {!filtered.length && <p className="p-8 text-center text-slate-400">No treatment orders</p>}
      </div>
    </div>
  );
}
