import React, { useEffect, useMemo, useState } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import {
  LayoutDashboard, Pill, Package, ShoppingCart, 
  FileText, BarChart3, AlertCircle, Settings, Lock, LogOut, X
} from 'lucide-react';
import MedohoLogo from '../assets/Medoho.png';
import { getAppLanguage, tCommon } from '../utils/appLanguage';

const PharmaSidebar = ({ isOpen = false, onClose = () => { } }) => {
  const navigate = useNavigate();
  const location = useLocation();
  const [lang, setLang] = useState(getAppLanguage());
  const [user, setUser] = useState({ fullName: '', role: 'Pharmacist' });

  useEffect(() => {
    const refresh = () => setLang(getAppLanguage());
    window.addEventListener('storage', refresh);
    window.addEventListener('medoho-language-changed', refresh);
    return () => {
      window.removeEventListener('storage', refresh);
      window.removeEventListener('medoho-language-changed', refresh);
    };
  }, []);

  useEffect(() => {
    const readUser = () => {
      try {
        const raw = localStorage.getItem('currentUser');
        if (!raw) return setUser({ fullName: '', role: 'Pharmacist' });
        const parsed = JSON.parse(raw);
        setUser({
          fullName: parsed?.fullName || parsed?.name || '',
          role: parsed?.role || 'Pharmacist'
        });
      } catch {
        setUser({ fullName: '', role: 'Pharmacist' });
      }
    };
    readUser();
    window.addEventListener('storage', readUser);
    return () => window.removeEventListener('storage', readUser);
  }, []);

  const userInitials = useMemo(() => {
    const n = (user?.fullName || '').trim();
    if (!n) return 'PH';
    const parts = n.split(/\s+/).filter(Boolean);
    const a = (parts[0]?.[0] || 'P') + (parts[1]?.[0] || 'H');
    return a.toUpperCase();
  }, [user?.fullName]);

  const tx = useMemo(() => (key, fallback) => tCommon(lang, key, fallback), [lang]);

  const sidebarItems = [
    { icon: <LayoutDashboard size={20} />, label: 'Dashboard', path: "/pharma" },
    { icon: <Pill size={20} />, label: 'Medicines', path: "/pharma/medicines" },
    { icon: <Package size={20} />, label: 'Consumables', path: "/pharma/consumables" },
    { icon: <ShoppingCart size={20} />, label: 'Pharmacy POS', path: "/pharma/pos" },
    { icon: <FileText size={20} />, label: 'Sales History', path: "/pharma/sales" },
    { icon: <FileText size={20} />, label: 'Purchase Orders', path: "/pharma/purchases" },
    { icon: <FileText size={20} />, label: 'Prescriptions', path: "/pharma/prescriptions" },
    { icon: <BarChart3 size={20} />, label: 'Reports', path: "/pharma/reports" },
    { icon: <AlertCircle size={20} />, label: 'Alerts', path: "/pharma/alerts" },
  ];

  const renderNavItem = (item, idx) => {
    const active = location.pathname === item.path || (item.label === 'Dashboard' && location.pathname === '/pharma');

    return (
      <div
        key={idx}
        onClick={() => {
          navigate(item.path || '#', { state: location.state });
          onClose();
        }}
        className={`relative flex items-center justify-between px-3 py-2 rounded-xl transition-all group cursor-pointer opacity-100 ${active
          ? 'bg-[#E3F2F2] text-brand-start font-bold border border-brand-start/10 shadow-sm'
          : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900'
          }`}
      >
        <div className="flex items-center gap-3">
          <div className={`${active ? 'text-brand-start' : 'text-slate-400 group-hover:text-brand-start'} transition-colors`}>
            {item.icon}
          </div>
          <span className="text-[15px] font-bold tracking-tight">{item.label}</span>
        </div>
      </div>
    );
  };

  const handleLogout = () => {
    localStorage.clear();
    navigate('/login');
  };

  return (
    <aside className={`w-72 bg-white border-r border-[#E2E8F0] flex flex-col h-screen fixed lg:sticky top-0 shadow-[4px_0_24px_rgba(0,0,0,0.02)] z-50 transform transition-transform duration-300 ease-in-out ${isOpen ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'}`}>
      <div className="px-3 py-2 flex items-start justify-between border-b border-[#E2E8F0] lg:border-none lg:py-2 cursor-pointer" onClick={() => navigate('/dashboard/superadmindashboard')}>
        <div className="flex min-w-0 flex-col">
          <img
            src={MedohoLogo}
            alt="Medoho"
            className="h-[4.75rem] w-auto max-w-[300px] object-contain object-left sm:h-20"
          />
          <span className="mt-1 text-[10px] font-bold uppercase tracking-[0.2em] text-brand-start">
            Pharmacy OS
          </span>
        </div>
        <button onClick={(e) => { e.stopPropagation(); onClose(); }} className="lg:hidden p-2 text-[#64748B] hover:bg-slate-50 hover:text-brand-start rounded-xl">
          <X size={20} />
        </button>
      </div>

      <nav className="flex-grow px-3 space-y-1 overflow-y-auto overflow-x-hidden no-scrollbar pb-3 pt-4">
        {sidebarItems.map((item, idx) => renderNavItem(item, idx))}
      </nav>

      <div className="p-3 border-t border-[#E2E8F0] mt-auto space-y-1.5">
        <div className="px-3 py-2 rounded-2xl border border-white/20 bg-brand-gradient shadow-xl shadow-brand-start/25 mb-1 text-white">
          <div className="text-[10px] font-bold uppercase tracking-[0.14em] opacity-80 mb-1">
            SIGNED IN AS
          </div>
          <div className="text-[15px] font-bold truncate">
            {user?.fullName || 'Shrasti'}
          </div>
          <div className="text-[11px] font-medium opacity-90">
            {user?.role || 'Pharmacist'}
          </div>
        </div>
      </div>
    </aside>
  );
};

export default PharmaSidebar;
