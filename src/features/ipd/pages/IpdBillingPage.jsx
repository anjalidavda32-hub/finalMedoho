import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { IndianRupee, Receipt, AlertCircle, CheckCircle } from 'lucide-react';
import { getIpdBills, getIpdAnalytics } from '../mockIpdStore';
import { inr } from '../ipdUtils';

const summaryCards = [
  { key: 'totalRevenue', label: 'REVENUE COLLECTED', icon: IndianRupee, color: 'text-emerald-600', bg: 'bg-emerald-50' },
  { key: 'totalCharges', label: 'TOTAL CHARGES', icon: Receipt, color: 'text-emerald-600', bg: 'bg-emerald-50' },
  { key: 'pendingBills', label: 'PENDING BILLS', icon: AlertCircle, color: 'text-amber-600', bg: 'bg-amber-50' },
  { key: 'clearedBills', label: 'CLEARED BILLS', icon: CheckCircle, color: 'text-blue-600', bg: 'bg-blue-50' },
];

export default function IpdBillingPage() {
  const navigate = useNavigate();
  const [bills, setBills] = useState([]);
  const [analytics, setAnalytics] = useState(getIpdAnalytics());

  useEffect(() => {
    const refresh = () => {
      setBills(getIpdBills());
      setAnalytics(getIpdAnalytics());
    };
    refresh();
    window.addEventListener('medoho-ipd-changed', refresh);
    return () => window.removeEventListener('medoho-ipd-changed', refresh);
  }, []);

  return (
    <div>
      <div className="mb-6">
        <h2 className="text-2xl font-black text-slate-800">Billing</h2>
        <p className="text-sm text-slate-500 mt-1">Running bills & payments across admissions</p>
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
        {summaryCards.map((c) => {
          const Icon = c.icon;
          const raw = analytics[c.key] ?? 0;
          const value = c.key.includes('Bills') ? raw : inr(raw);
          return (
            <div key={c.key} className="bg-white rounded-2xl border border-slate-200 p-4">
              <div className="flex items-center justify-between mb-2">
                <span className="text-[10px] font-black text-slate-400 tracking-widest">{c.label}</span>
                <div className={`w-8 h-8 rounded-lg ${c.bg} flex items-center justify-center`}>
                  <Icon size={16} className={c.color} />
                </div>
              </div>
              <p className="text-2xl font-black text-slate-800">{value}</p>
            </div>
          );
        })}
      </div>

      <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b border-slate-100 text-left text-[10px] font-black uppercase tracking-widest text-slate-400">
              <th className="px-5 py-3">Patient</th>
              <th className="px-5 py-3">Charges</th>
              <th className="px-5 py-3">Paid</th>
              <th className="px-5 py-3">Due</th>
              <th className="px-5 py-3">Status</th>
              <th className="px-5 py-3">Admission</th>
              <th className="px-5 py-3 text-right">Action</th>
            </tr>
          </thead>
          <tbody>
            {bills.map((b) => (
              <tr key={b.id} className="border-b border-slate-50 hover:bg-slate-50/50">
                <td className="px-5 py-4 font-bold text-slate-800">{b.patientName}</td>
                <td className="px-5 py-4 text-slate-700">{inr(b.charges)}</td>
                <td className="px-5 py-4 text-emerald-600 font-semibold">{inr(b.paid)}</td>
                <td className="px-5 py-4 text-rose-600 font-semibold">{inr(b.due)}</td>
                <td className="px-5 py-4">
                  <span className={`px-2.5 py-1 rounded-full text-xs font-bold ${
                    b.status === 'paid' ? 'bg-emerald-50 text-emerald-700' : 'bg-amber-50 text-amber-700'
                  }`}>
                    {b.status === 'paid' ? 'Paid' : 'Pending'}
                  </span>
                </td>
                <td className="px-5 py-4">
                  <span className={`px-2.5 py-1 rounded-full text-xs font-bold ${
                    b.admissionStatus === 'admitted' ? 'bg-emerald-50 text-emerald-700' : 'bg-slate-100 text-slate-600'
                  }`}>
                    {b.admissionStatus === 'admitted' ? 'Admitted' : 'Discharged'}
                  </span>
                </td>
                <td className="px-5 py-4 text-right">
                  <button
                    type="button"
                    onClick={() => navigate(`/ipd/admissions/${b.admissionId}`)}
                    className="text-brand-start font-bold text-sm hover:underline"
                  >
                    Open →
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
