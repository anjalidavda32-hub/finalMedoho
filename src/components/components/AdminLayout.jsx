import React, { useState } from 'react';
import { useLocation } from 'react-router-dom';
import { Search, Bell, ChevronDown, Menu } from 'lucide-react';
import Sidebar from '../Sidebar';

const AdminLayout = ({ children }) => {
    const location = useLocation();
    const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
    const isActivated = location.state?.activationSuccess || localStorage.getItem('isActivated') === 'true';
    const isVerified = location.state?.activationSuccess || localStorage.getItem('isActivated') === 'true';

    return (
        <div className="flex h-screen w-full bg-[#F8FAFC] overflow-hidden">
            <Sidebar 
                isActivated={isActivated} 
                selectedPlan={location.state?.plan} 
                isOpen={isMobileMenuOpen} 
                onClose={() => setIsMobileMenuOpen(false)}
            />
            
            {/* Mobile Overlay */}
            {isMobileMenuOpen && (
                <div 
                    className="fixed inset-0 bg-slate-900/50 z-40 lg:hidden backdrop-blur-sm"
                    onClick={() => setIsMobileMenuOpen(false)}
                />
            )}

            <main className="flex-grow flex flex-col h-screen overflow-hidden relative min-w-0">
                <header className="h-16 md:h-20 bg-white border-b border-[#E2E8F0] px-4 md:px-8 flex items-center justify-between z-10 shrink-0 gap-4">
                    <div className="flex items-center gap-3">
                        <button 
                            className="lg:hidden p-2 text-[#64748B] hover:bg-slate-50 hover:text-brand-start rounded-xl transition-colors"
                            onClick={() => setIsMobileMenuOpen(true)}
                        >
                            <Menu size={24} />
                        </button>
                        <div className="w-full max-w-[200px] md:max-w-xs xl:w-96 relative group hidden sm:block">
                        <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400 group-focus-within:text-brand-start transition-colors" size={18} />
                        <input
                            type="text"
                            placeholder="Search patients..."
                            className="w-full bg-slate-100 border border-transparent rounded-2xl py-2 px-12 outline-none text-sm placeholder:text-slate-400 focus:bg-white focus:border-brand-start/20 focus:ring-4 focus:ring-brand-start/5 transition-all font-black shadow-sm"
                        />
                    </div>
                </div>

                <div className="flex items-center gap-3 md:gap-6 ml-auto">
                        <div className="relative cursor-pointer group">
                            <div className="p-2.5 bg-slate-50 rounded-xl border border-slate-100 group-hover:bg-brand-start/5 transition-colors">
                                <Bell className="text-[#64748B] group-hover:text-brand-start transition-colors" size={20} />
                            </div>
                            <div className="absolute top-2.5 right-2.5 w-2.5 h-2.5 bg-red-500 border-2 border-white rounded-full"></div>
                        </div>

                        <div className="flex items-center gap-2 md:gap-3 border-l border-[#E2E8F0] pl-3 md:pl-6 h-10 cursor-pointer group">
                            <div className="w-8 h-8 md:w-9 md:h-9 rounded-xl bg-brand-gradient text-white flex items-center justify-center font-black text-xs shadow-lg shadow-brand-start/20 shrink-0">S</div>
                            <div className="hidden xl:block">
                                <p className="text-[13px] font-black text-[#1E293B] mb-1">Super Admin</p>
                                <div className="flex items-center gap-1.5">
                                    <span className={`w-2 h-2 rounded-full ${isVerified ? 'bg-emerald-500' : 'bg-amber-500'}`}></span>
                                    <p className="text-[10px] text-[#64748B] font-bold uppercase tracking-wider">{isVerified ? 'Verified' : 'Pending Verification'}</p>
                                </div>
                            </div>
                            <ChevronDown size={14} className="text-[#94A3B8] group-hover:text-brand-start transition-colors hidden sm:block" />
                        </div>
                    </div>
                </header>

                <div className="flex-grow overflow-y-auto">
                    {children}
                </div>
            </main>
        </div>
    );
};

export default AdminLayout;
