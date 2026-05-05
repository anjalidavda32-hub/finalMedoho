import React from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import {
  LayoutDashboard, Users, Calendar, Video, FileText, CreditCard,
  Users2, BarChart3, Settings, CheckCircle2, Building2, UserCircle, Lock, LogOut
} from 'lucide-react';
import MedohoLogo from '../assets/Medoho.png';
import { X } from 'lucide-react';

const Sidebar = ({ isActivated = false, selectedPlan = null, isOpen = false, onClose = () => { } }) => {
  const navigate = useNavigate();
  const location = useLocation();

  const sidebarItems = [
    { icon: <LayoutDashboard size={20} />, label: "Dashboard", path: "/dashboard/superadmindashboard", protected: false },
    { icon: <LayoutDashboard size={20} />, label: "Pharma & Inventory", path: "/pharma", protected: false },
    { icon: <Users size={20} />, label: "Patients", path: "/patients", protected: true },
    { icon: <Calendar size={20} />, label: "Appointments", path: "/appointments", protected: true },
    { icon: <FileText size={20} />, label: "Prescriptions", path: "/pharma/prescriptions", protected: true },
    { icon: <CheckCircle2 size={20} />, label: "Follow-ups", path: "/follow-ups", protected: true },
    { icon: <Video size={20} />, label: "Video Consultation", path: "/video-consultation", protected: true },

    { icon: <CreditCard size={20} />, label: "Billing", path: "/billing", protected: false },
    { icon: <Users2 size={20} />, label: "Referrals", path: "/referrals", protected: true },
    { icon: <BarChart3 size={20} />, label: "Analytics", path: "/analytics", protected: true },

  ];

  const adminItems = [
    { icon: <Users2 size={20} />, label: "Staff Management", path: "/staff", protected: true },
    { icon: <Building2 size={20} />, label: "Organization", path: "/hospital-details", protected: false },
  ];

  // Logic to determine if a feature is part of the selected plan's modules
  const isIncludedInPlan = (label) => {
    if (!selectedPlan) return true; // Show as available to be picked

    const included = selectedPlan.modules?.included || [];
    const normalizedLabel = label.toLowerCase();

    // Simple substring matching for plan features
    return included.some(module =>
      module.toLowerCase().includes(normalizedLabel) ||
      normalizedLabel.includes(module.toLowerCase()) ||
      (normalizedLabel === 'dashboard') ||
      (normalizedLabel === 'billing') ||
      (normalizedLabel === 'organization') ||
      (normalizedLabel === 'referrals') ||
      (normalizedLabel === 'analytics') ||
      (normalizedLabel === 'follow-ups')
    );
  };

  const renderNavItem = (item, idx) => {
    const included = true;
    const locked = false;
    const active = location.pathname === item.path || (item.label === 'Dashboard' && location.pathname.includes('dashboard'));

    let itemOpacity = 'opacity-100';
    let showLock = false;
    let tooltipText = "";

    if (!included) {
      itemOpacity = 'opacity-30 pointer-events-none grayscale';
      tooltipText = "Not included in " + (selectedPlan?.name || "current") + " plan";
    } else if (locked) {
      itemOpacity = 'opacity-60 grayscale-[0.5]';
      showLock = true;
      tooltipText = "Complete payment to unlock " + item.label;
    }

    return (
      <div
        key={idx}
        onClick={() => {
          if (!locked && included) {
            navigate(item.path || '#', { state: location.state });
            onClose();
          }
        }}
        title={tooltipText}
        className={`relative flex items-center justify-between px-3 py-2 rounded-xl transition-all group cursor-pointer ${itemOpacity} ${active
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

        {showLock && (
          <div className="flex items-center justify-center w-5 h-5 bg-slate-50 rounded-full border border-slate-200 shadow-sm">
            <Lock size={10} className="text-[#94A3B8]" />
          </div>
        )}

        {!included && (
          <Lock size={10} className="text-[#CBD5E1] opacity-50" />
        )}

      </div>
    );
  };

  const handleLogout = () => {
    localStorage.clear();
    navigate('/login');
  };

  return (
    <aside className={`w-72 bg-white border-r border-[#E2E8F0] flex flex-col h-screen fixed lg:sticky top-0 shadow-[4px_0_24px_rgba(0,0,0,0.02)] z-50 transform transition-transform duration-300 ease-in-out ${isOpen ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'}`}>
      <div className="px-4 py-2.5 flex items-center justify-between border-b border-[#E2E8F0] lg:border-none lg:py-1.5">
        <img src={MedohoLogo} alt="Medoho" className="h-14 lg:h-20 w-auto cursor-pointer" onClick={() => navigate('/')} />
        <button onClick={onClose} className="lg:hidden p-2 text-[#64748B] hover:bg-slate-50 hover:text-brand-start rounded-xl">
          <X size={20} />
        </button>
      </div>

      <nav className="flex-grow px-3 space-y-1 overflow-y-auto overflow-x-hidden no-scrollbar pb-3 pt-2 lg:pt-1.5">

        {sidebarItems.map((item, idx) => renderNavItem(item, idx))}

        {/* Administration Section */}
        <div className="pt-4 mb-1">
          <span className="px-3 text-[11px] font-bold tracking-[0.2em] text-[#94A3B8] uppercase opacity-80">Administration</span>
        </div>

        <div className="space-y-1.5">
          {adminItems.map((item, idx) => renderNavItem(item, idx))}
        </div>

        {/* Plan Identity Badge */}
        {isActivated && selectedPlan && (
          <div className="mt-4 px-3 py-2 rounded-2xl border transition-all duration-500 shadow-sm"
            style={{
              backgroundColor: `${selectedPlan.color}10`,
              borderColor: `${selectedPlan.color}20`
            }}>
            <div className="flex items-center gap-2 mb-1">
              <div className="w-1.5 h-1.5 rounded-full animate-pulse" style={{ backgroundColor: selectedPlan.color }}></div>
              <span className="text-[10px] font-black uppercase tracking-[0.1em] opacity-80" style={{ color: selectedPlan.color }}>Active Plan</span>
            </div>
            <p className="text-sm font-black tracking-tight" style={{ color: selectedPlan.color }}>{selectedPlan.name}</p>
          </div>
        )}
      </nav>

      <div className="p-3 border-t border-[#E2E8F0] mt-auto space-y-1.5">
        <div
          onClick={() => {
            navigate('/settings', { state: location.state });
            onClose();
          }}
          className="flex items-center gap-3 px-3 py-2 rounded-xl cursor-pointer text-[#475569] hover:bg-slate-50 hover:text-brand-start transition-all group"
        >
          <Settings size={20} className="group-hover:rotate-45 transition-transform duration-500" />
          <span className="text-[15px] font-bold">Settings</span>
        </div>

        <div
          onClick={handleLogout}
          className="flex items-center gap-3 px-3 py-2 rounded-xl cursor-pointer text-red-600 hover:bg-red-50 transition-all group"
        >
          <LogOut size={20} className="group-hover:-translate-x-1 transition-transform" />
          <span className="text-[15px] font-bold">Logout</span>
        </div>
      </div>
    </aside>
  );
};

export default Sidebar;
