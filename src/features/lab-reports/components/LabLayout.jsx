import React, { useEffect, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import {
  Bell,
  LayoutDashboard,
  ClipboardList,
  AlertTriangle,
  BookOpenText,
  IndianRupee,
  BarChart3,
  FileText,
  Menu,
  X
} from 'lucide-react';
import { useLabReports } from '../LabReportsContext';
import MedohoLogo from '../../../assets/Medoho.png';

const navItems = [
  { label: 'Lab Dashboard', path: '/lab/dashboard', icon: LayoutDashboard },
  { label: 'Incoming Requests', path: '/lab/incoming-requests', icon: ClipboardList },
  { label: 'Reports', path: '/lab/reports', icon: FileText },
  { label: 'Critical Alerts', path: '/lab/critical-alerts', icon: AlertTriangle },
  { label: 'Test Catalog', path: '/lab/test-catalog', icon: BookOpenText },
  { label: 'Billing', path: '/lab/billing', icon: IndianRupee },
  { label: 'Analytics', path: '/lab/analytics', icon: BarChart3 }
];

export default function LabLayout({ children }) {
  const location = useLocation();
  const navigate = useNavigate();
  const { pendingCount } = useLabReports();
  const [mobileOpen, setMobileOpen] = useState(false);

  const closeMobile = () => setMobileOpen(false);

  useEffect(() => {
    closeMobile();
  }, [location.pathname]);

  useEffect(() => {
    if (!mobileOpen) return undefined;
    const onKey = (e) => {
      if (e.key === 'Escape') closeMobile();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [mobileOpen]);

  const renderNavLinks = (afterNav) => (
    <div className="px-3 pt-4 flex-1 overflow-y-auto min-h-0">
      <p className="text-[10px] font-black text-slate-400 tracking-[0.16em] uppercase px-2 mb-2">Diagnostics</p>
      <div className="space-y-1.5 pb-4">
        {navItems.map((item) => {
          const Icon = item.icon;
          const active =
            location.pathname === item.path ||
            (item.path === '/lab/incoming-requests' && location.pathname.startsWith('/lab/orders/'));
          return (
            <button
              key={item.path}
              type="button"
              onClick={() => {
                navigate(item.path);
                afterNav?.();
              }}
              className={`w-full flex items-center justify-between px-3 py-2.5 rounded-xl text-sm font-bold transition-colors ${
                active
                  ? 'bg-brand-start/10 text-brand-start shadow-sm ring-1 ring-brand-start/15'
                  : 'text-slate-600 hover:bg-slate-50 hover:text-brand-start'
              }`}
            >
              <span className="flex items-center gap-2">
                <Icon size={16} />
                {item.label}
              </span>
              {item.path === '/lab/incoming-requests' && pendingCount > 0 && (
                <span className="px-1.5 py-0.5 rounded-full text-[10px] bg-amber-50 border border-amber-200 text-amber-700">
                  {pendingCount}
                </span>
              )}
            </button>
          );
        })}
      </div>
    </div>
  );

  return (
    <div className="lab-module min-h-screen bg-[#f4f7fb] flex">
      {/* Desktop sidebar */}
      <aside className="w-60 bg-white border-r border-slate-200 hidden lg:flex lg:flex-col shrink-0">
        <button
          type="button"
          onClick={() => navigate('/dashboard/superadmindashboard')}
          className="px-3 py-2.5 lg:px-4 lg:py-3 border-b border-slate-100 flex items-center justify-center lg:justify-start gap-2 text-left hover:bg-slate-50/80 transition-colors"
        >
          <img src={MedohoLogo} alt="Medoho" className="h-[4.25rem] lg:h-[5rem] w-auto max-w-none cursor-pointer object-contain object-left" />
        </button>
        {renderNavLinks()}
      </aside>

      {/* Mobile overlay */}
      {mobileOpen && (
        <div
          role="presentation"
          className="fixed inset-0 z-40 bg-slate-900/50 lg:hidden backdrop-blur-sm"
          onClick={closeMobile}
        />
      )}

      {/* Mobile drawer */}
      <aside
        className={`fixed inset-y-0 left-0 z-50 w-[min(17rem,100vw-2rem)] max-w-[17rem] bg-white border-r border-slate-200 flex flex-col lg:hidden transition-transform duration-300 ease-out shadow-xl ${
          mobileOpen ? 'translate-x-0 pointer-events-auto' : '-translate-x-full pointer-events-none'
        }`}
      >
        <div className="flex items-center justify-between gap-1 px-1 py-1 border-b border-slate-100 shrink-0">
          <button
            type="button"
            onClick={() => {
              navigate('/dashboard/superadmindashboard');
              closeMobile();
            }}
            className="m-0 min-w-0 flex-1 flex items-center justify-start border-0 bg-transparent p-0 text-left leading-none outline-none hover:opacity-90 transition-opacity"
          >
            <img src={MedohoLogo} alt="Medoho" className="m-0 block h-[4.25rem] sm:h-[4.75rem] w-auto max-w-full object-contain object-left" />
          </button>
          <button
            type="button"
            onClick={closeMobile}
            className="m-0 shrink-0 rounded-lg border-0 bg-transparent p-1.5 text-slate-500 outline-none hover:bg-slate-100 hover:text-slate-800 transition-colors"
            aria-label="Close menu"
          >
            <X size={22} />
          </button>
        </div>
        {renderNavLinks(closeMobile)}
      </aside>

      <div className="flex-1 min-w-0 flex flex-col">
        <header className="h-16 bg-white border-b border-slate-200 px-3 sm:px-5 flex items-center justify-between shrink-0 gap-3">
          <div className="flex items-center gap-2 min-w-0">
            <button
              type="button"
              className="xl:hidden inline-flex items-center justify-center size-10 rounded-xl border border-slate-200 bg-white text-brand-start shadow-sm hover:bg-brand-start/5 hover:border-brand-start/30 transition-colors"
              aria-label="Open menu"
              onClick={() => setMobileOpen(true)}
            >
              <Menu size={22} strokeWidth={2.25} />
            </button>
          </div>
          <div className="flex items-center gap-3 shrink-0">
            <Bell size={18} className="text-brand-start/55" aria-hidden />
            <div className="w-8 h-8 rounded-full bg-brand-gradient text-white text-xs font-black flex items-center justify-center shadow-sm shadow-brand-start/25">
              SA
            </div>
            <div>
              <p className="text-xs font-black text-slate-800">Super Admin</p>
              <p className="text-[10px] text-slate-500 font-semibold">Lab Super Admin</p>
            </div>
          </div>
        </header>
        <main className="p-5 sm:p-6 flex-1 min-h-0 overflow-y-auto">{children}</main>
      </div>
    </div>
  );
}
