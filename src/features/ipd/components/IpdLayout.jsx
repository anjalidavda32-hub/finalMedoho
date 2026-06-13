import React, { useEffect, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import {
  Bell,
  LayoutDashboard,
  UserPlus,
  BedDouble,
  Users,
  Stethoscope,
  ClipboardList,
  IndianRupee,
  LogOut as LogOutIcon,
  BarChart3,
  Menu,
  X,
} from 'lucide-react';
import MedohoLogo from '../../../assets/Medoho.png';

const navItems = [
  { label: 'Dashboard', path: '/ipd/dashboard', icon: LayoutDashboard },
  { label: 'Admissions', path: '/ipd/admissions', icon: UserPlus },
  { label: 'Bed Management', path: '/ipd/beds', icon: BedDouble },
  { label: 'Patients', path: '/ipd/patients', icon: Users },
  { label: 'Treatment', path: '/ipd/treatment', icon: Stethoscope },
  { label: 'Nursing Notes', path: '/ipd/nursing-notes', icon: ClipboardList },
  { label: 'Billing', path: '/ipd/billing', icon: IndianRupee },
  { label: 'Discharge', path: '/ipd/discharge', icon: LogOutIcon },
  { label: 'Reports', path: '/ipd/reports', icon: BarChart3 },
];

export default function IpdLayout({ children }) {
  const location = useLocation();
  const navigate = useNavigate();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [user, setUser] = useState({ fullName: 'Admin User', role: 'Super Admin' });

  useEffect(() => {
    const readUser = () => {
      try {
        const raw = localStorage.getItem('currentUser');
        if (!raw) return setUser({ fullName: 'Admin User', role: 'Super Admin' });
        const parsed = JSON.parse(raw);
        setUser({
          fullName: parsed?.fullName || parsed?.name || 'Admin User',
          role: parsed?.role || 'Super Admin',
        });
      } catch {
        setUser({ fullName: 'Admin User', role: 'Super Admin' });
      }
    };
    readUser();
    window.addEventListener('storage', readUser);
    return () => window.removeEventListener('storage', readUser);
  }, []);

  useEffect(() => {
    setMobileOpen(false);
  }, [location.pathname]);

  const renderNav = (afterNav) => (
    <div className="px-3 pt-4 flex-1 overflow-y-auto min-h-0">
      <p className="text-[10px] font-black text-slate-400 tracking-[0.16em] uppercase px-2 mb-2">
        IPD Module
      </p>
      <div className="space-y-1.5 pb-4">
        {navItems.map((item) => {
          const Icon = item.icon;
          const active =
            location.pathname === item.path ||
            (item.path === '/ipd/admissions' && location.pathname.startsWith('/ipd/admissions/'));
          return (
            <button
              key={item.path}
              type="button"
              onClick={() => {
                navigate(item.path);
                afterNav?.();
              }}
              className={`w-full flex items-center gap-2 px-3 py-2.5 rounded-xl text-sm font-bold transition-colors ${
                active
                  ? 'bg-brand-start/10 text-brand-start shadow-sm ring-1 ring-brand-start/15'
                  : 'text-slate-600 hover:bg-slate-50 hover:text-brand-start'
              }`}
            >
              <Icon size={16} />
              {item.label}
            </button>
          );
        })}
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-[#f4f7fb] flex">
      <aside className="w-60 bg-white border-r border-slate-200 hidden lg:flex lg:flex-col shrink-0">
        <button
          type="button"
          onClick={() => navigate('/dashboard/superadmindashboard')}
          className="px-3 py-2.5 border-b border-slate-100 flex items-center justify-start"
        >
          <img src={MedohoLogo} alt="Medoho" className="h-[4.25rem] w-auto object-contain object-left" />
        </button>
        {renderNav()}
      </aside>

      {mobileOpen && (
        <div
          role="presentation"
          className="fixed inset-0 z-40 bg-slate-900/50 lg:hidden backdrop-blur-sm"
          onClick={() => setMobileOpen(false)}
        />
      )}

      <aside
        className={`fixed inset-y-0 left-0 z-50 w-[min(17rem,100vw-2rem)] bg-white border-r border-slate-200 flex flex-col lg:hidden transition-transform duration-300 ${
          mobileOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        <div className="flex items-center justify-between px-2 py-2 border-b border-slate-100">
          <img src={MedohoLogo} alt="Medoho" className="h-14 w-auto" />
          <button type="button" onClick={() => setMobileOpen(false)} className="p-1.5 rounded-lg hover:bg-slate-100">
            <X size={20} />
          </button>
        </div>
        {renderNav(() => setMobileOpen(false))}
      </aside>

      <div className="flex-1 min-w-0 flex flex-col">
        <header className="h-16 bg-white border-b border-slate-200 px-4 sm:px-6 flex items-center justify-between shrink-0">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              className="lg:hidden inline-flex items-center justify-center size-10 rounded-xl border border-slate-200 text-brand-start"
              onClick={() => setMobileOpen(true)}
            >
              <Menu size={20} />
            </button>
            <h1 className="text-base sm:text-lg font-black text-slate-800 truncate">Inpatient Department</h1>
          </div>
          <div className="flex items-center gap-3 shrink-0">
            <Bell size={18} className="text-brand-start/55" />
            <div className="w-8 h-8 rounded-full bg-brand-gradient text-white text-xs font-black flex items-center justify-center">
              {user.fullName.split(' ').map((w) => w[0]).join('').slice(0, 2).toUpperCase() || 'AU'}
            </div>
            <div className="hidden sm:block">
              <p className="text-xs font-black text-slate-800">{user.fullName}</p>
              <p className="text-[10px] text-slate-500 font-semibold">{user.role}</p>
            </div>
          </div>
        </header>
        <main className="p-5 sm:p-6 flex-1 min-h-0 overflow-y-auto">{children}</main>
      </div>
    </div>
  );
}
