import React from 'react';
import { UserPlus, LogOut, IndianRupee, Clock } from 'lucide-react';
import { inr } from '../ipdUtils';

const cards = [
  { key: 'totalAdmissions', label: 'TOTAL ADMISSIONS', icon: UserPlus, color: 'text-brand-start', bg: 'bg-brand-start/10' },
  { key: 'discharged', label: 'DISCHARGED', icon: LogOut, color: 'text-blue-600', bg: 'bg-blue-50' },
  { key: 'totalRevenue', label: 'TOTAL REVENUE', icon: IndianRupee, color: 'text-brand-start', bg: 'bg-brand-start/10', format: inr },
  { key: 'avgStay', label: 'AVG STAY', icon: Clock, color: 'text-amber-600', bg: 'bg-amber-50', suffix: ' days' },
];

export default function IpdKpiCards({ analytics }) {
  return (
    <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
      {cards.map((c) => {
        const Icon = c.icon;
        const raw = analytics?.[c.key] ?? 0;
        const value = c.format ? c.format(raw) : `${raw}${c.suffix || ''}`;
        return (
          <div key={c.key} className="bg-white rounded-2xl border border-slate-200 p-4 shadow-sm">
            <div className="flex items-center justify-between mb-3">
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
  );
}
