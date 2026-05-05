import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { Zap, ArrowRight, Pill, Package } from 'lucide-react';
import { getStockMovements } from './mockPharmaStore';


const StockMovementsPage = () => {
  const navigate = useNavigate();
  const [movements, setMovements] = useState([]);

  const loadData = () => {
    setMovements(getStockMovements());
  };

  useEffect(() => {
    loadData();
    const handleStoreChange = () => loadData();
    window.addEventListener('medoho-pharma-store-changed', handleStoreChange);
    return () => window.removeEventListener('medoho-pharma-store-changed', handleStoreChange);
  }, []);

  return (
    <div className="bg-[#F8FAFC] min-h-full p-4 md:p-6 lg:p-7 relative">
      <div className="max-w-[1500px] mx-auto">
        
        {/* Header Section */}
        <div className="mb-6">
          <p className="text-[10px] font-bold tracking-[0.18em] uppercase text-brand-start mb-1">Audit Trail</p>
          <h1 className="text-3xl md:text-[34px] leading-tight font-black text-[#0F172A] tracking-tight">Stock Movements</h1>
          <p className="text-sm text-[#64748B] mt-1">Every in, out, adjustment and damage is logged here.</p>
        </div>

        <div className="bg-brand-gradient p-4 sm:p-5 lg:p-6 rounded-2xl sm:rounded-[24px] text-white shadow-2xl shadow-brand-start/20 relative overflow-hidden mb-6">
          <div className="absolute top-0 right-0 w-64 h-64 bg-white/5 rounded-full -translate-y-1/2 translate-x-1/3 blur-3xl pointer-events-none" />
          <h2 className="text-lg sm:text-xl font-black text-white tracking-tight flex items-center gap-2 relative">
            <Zap size={22} className="text-amber-300 shrink-0" /> Inventory shortcuts
          </h2>
          <p className="text-xs sm:text-sm font-bold text-white/70 mt-1 mb-3 relative">
            Same brand theme as the main dashboard — jump back to stock sources.
          </p>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 relative">
            <button
              type="button"
              onClick={() => navigate('/pharma/medicines')}
              className="w-full bg-white/10 hover:bg-white/20 border border-white/10 hover:border-white/30 transition-all rounded-xl p-2.5 flex items-center justify-between group text-left"
            >
              <span className="flex items-center gap-3 min-w-0">
                <span className="w-9 h-9 bg-white/10 rounded-xl flex items-center justify-center shrink-0">
                  <Pill size={18} />
                </span>
                <span className="font-black text-sm truncate">Medicine catalog</span>
              </span>
              <ArrowRight size={16} className="opacity-60 group-hover:opacity-100 group-hover:translate-x-0.5 transition-all shrink-0" />
            </button>
            <button
              type="button"
              onClick={() => navigate('/pharma')}
              className="w-full bg-white/10 hover:bg-white/20 border border-white/10 hover:border-white/30 transition-all rounded-xl p-2.5 flex items-center justify-between group text-left"
            >
              <span className="flex items-center gap-3 min-w-0">
                <span className="w-9 h-9 bg-white/10 rounded-xl flex items-center justify-center shrink-0">
                  <Package size={18} />
                </span>
                <span className="font-black text-sm truncate">Pharmacy dashboard</span>
              </span>
              <ArrowRight size={16} className="opacity-60 group-hover:opacity-100 group-hover:translate-x-0.5 transition-all shrink-0" />
            </button>
          </div>
        </div>

        {/* Data Table */}
        <div className="bg-white border border-[#E2E8F0] rounded-2xl overflow-x-auto shadow-sm shadow-brand-start/5">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-[#E2E8F0] bg-brand-start/[0.06]">
                <th className="px-5 py-4 text-[10px] font-bold text-brand-start uppercase tracking-[0.1em] whitespace-nowrap">
                  WHEN
                </th>
                <th className="px-5 py-4 text-[10px] font-bold text-brand-start uppercase tracking-[0.1em] whitespace-nowrap">
                  MEDICINE
                </th>
                <th className="px-5 py-4 text-[10px] font-bold text-brand-start uppercase tracking-[0.1em] whitespace-nowrap">
                  TYPE
                </th>
                <th className="px-5 py-4 text-[10px] font-bold text-brand-start uppercase tracking-[0.1em] whitespace-nowrap">
                  QTY
                </th>
                <th className="px-5 py-4 text-[10px] font-bold text-brand-start uppercase tracking-[0.1em] whitespace-nowrap">
                  REFERENCE
                </th>
                <th className="px-5 py-4 text-[10px] font-bold text-brand-start uppercase tracking-[0.1em] whitespace-nowrap">
                  BY
                </th>
                <th className="px-5 py-4 text-[10px] font-bold text-brand-start uppercase tracking-[0.1em] whitespace-nowrap">
                  NOTE
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E2E8F0]">
              {movements.map((item) => (
                <tr key={item.id} className="hover:bg-[#F8FAFC] transition-colors">
                  <td className="px-5 py-4 whitespace-nowrap">
                    <span className="text-[12px] font-medium text-[#475569]">{item.date}</span>
                  </td>
                  <td className="px-5 py-4 whitespace-nowrap">
                    <span className="text-[13px] font-bold text-[#1E293B]">{item.medicineName}</span>
                  </td>
                  <td className="px-5 py-4 whitespace-nowrap">
                    <span className={`inline-flex items-center px-2.5 py-1 rounded-full text-[11px] font-bold ${
                      item.type === 'Sale' ? 'bg-[#FEE2E2] text-[#B91C1C]' : 'bg-[#D1FAE5] text-[#065F46]'
                    }`}>
                      {item.type}
                    </span>
                  </td>
                  <td className="px-5 py-4 whitespace-nowrap">
                    <span className={`text-[13px] font-black ${item.qty > 0 ? 'text-emerald-600' : 'text-rose-600'}`}>
                      {item.qty > 0 ? `+${item.qty}` : item.qty}
                    </span>
                  </td>
                  <td className="px-5 py-4 whitespace-nowrap">
                    <span className="text-[12px] font-medium text-[#94A3B8] font-mono">{item.source}</span>
                  </td>
                  <td className="px-5 py-4 whitespace-nowrap">
                    <span className="text-[13px] font-medium text-[#475569]">{item.type === 'Sale' ? 'POS User' : 'Admin'}</span>
                  </td>
                  <td className="px-5 py-4 whitespace-nowrap">
                    <span className="text-[13px] font-medium text-[#64748B]">{item.type === 'Sale' ? 'Pharmacy Sale' : 'Stock Inward'}</span>
                  </td>
                </tr>
              ))}
              {movements.length === 0 && (
                <tr>
                  <td colSpan="7" className="px-5 py-8 text-center text-slate-500 font-medium">
                    No stock movements recorded yet.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>

      </div>
    </div>
  );
};

export default StockMovementsPage;
