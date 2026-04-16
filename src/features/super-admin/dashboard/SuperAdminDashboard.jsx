import { useNavigate, useLocation } from 'react-router-dom';
import {
    Users, Calendar, Video, Search, Bell,
    ChevronDown, CheckCircle2, XCircle, Clock, Wallet, Plus,
    Zap, CreditCard, FileUp, ArrowRight, Lock,
    Check, X, User, Home, Building2, Crown, Activity
} from 'lucide-react';
import { useState, useEffect } from 'react';

const plans = [
    {
        name: "SOLO",
        price: "499",
        originalPrice: "999",
        discount: "50% off",
        description: "For individual doctors",
        color: "#1a6b8a",
        icon: <User size={22} />,

        buttonText: "Get Started",
        modules: {
            included: [
                "Dashboard",
                "1 Doctor + 2 Staff",
                "₹250 per extra doctor",
                "₹100 per extra staff",
                "Patient Management",
                "Digital Prescriptions",
                "Appointment Scheduling",
                "Basic Patient Database",
                "Video Consultancy"
            ],
            excluded: [
                "Team Management",
                "Report Management",
                "Tracking Leads"
            ]
        }
    },
    {
        name: "CLINIC",
        price: "999",
        originalPrice: "1,999",
        discount: "50% off",
        description: "For small clinics with up to 5 doctors",
        color: "#2D3F9E",
        icon: <Home size={22} />,

        buttonText: "Get Started",
        popular: true,
        popularLabel: "MOST POPULAR",
        modules: {
            included: [
                "Dashboard",
                "Solo features",
                "3 Doctors + 7 Staff",
                "₹250 per extra doctor",
                "₹100 per extra staff",
                "Team Management",
                "Report Management",
                "Digital Prescriptions",
                "Engine Prescription",
                "Patient Management",
                "Video Consultations (Basic)",
                "Appointment Analytics",
                "Multi-branch Support"
            ],
            excluded: [
                "Lead Tracking System"
            ]
        }
    },
    {
        name: "HOSPITAL",
        price: "2,499",
        originalPrice: "4,999",
        discount: "50% off",
        description: "For clinics or hospitals with up to 15 doctors",
        color: "#1a6b8a",
        icon: <Building2 size={22} />,

        buttonText: "Get Started",
        modules: {
            included: [
                "Dashboard",
                "Solo + Clinic",
                "10 Doctors + 20 Staff",
                "₹250 per extra doctor",
                "₹100 per extra staff",
                "Digital Prescriptions",
                "Appointment Management",
                "Patient Management",
                "Video Consultations (Unlimited)",
                "Report Management",
                "Lead Tracking System",
                "Referral Tracking System",
                "Advanced Analytics"
            ],
            excluded: [
                "Dedicated Support"
            ]
        }
    },
    {
        name: "ENTERPRISE",
        price: "4,999",
        originalPrice: "9,999",
        discount: "50% off",
        description: "For large hospitals with up to 30 doctors",
        color: "#C8324A",
        icon: <Crown size={22} />,

        buttonText: "Get Started",
        optimal: true,
        optimalLabel: "OPTIMAL CHOICE",
        modules: {
            header: "EVERYTHING IN HOSPITAL",
            included: [
                "Solo + Clinic + Hospital",
                "Up to 30 Doctors",
                "Digital Prescriptions",
                "Report Management",
                "Appointment Scheduling",
                "AI Analytics Dashboard",
                "Custom Branding",
                "Full Tracking System",
                "Custom Integrations",
                "Referral Tracking System",
                "Walk-in Tracking System",
                "Multi-Branch Control",
                "Dedicated Support",
                "Priority Support"
            ],
            excluded: []
        }
    }
];

const SuperAdminDashboard = () => {
    const navigate = useNavigate();
    const location = useLocation();

    useEffect(() => {
        if (location.state?.plan) {
            localStorage.setItem('selectedPlan', JSON.stringify(location.state.plan));
        }
    }, [location.state]);


    return (
        <div className="p-8 lg:p-10 bg-[#F8FAFC]">
            <div className="max-w-[1440px] mx-auto">
                <div className={`transition-all duration-500`}>
                    <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-6 mb-12">
                        <div>
                            <h1 className="text-4xl font-black text-[#1E293B] mb-2 tracking-tight">Welcome back, Super Admin!</h1>
                            <p className="text-[#475569] font-medium flex items-center gap-2">
                                <span className="w-2 h-2 bg-brand-start rounded-full animate-pulse"></span>
                                Here's what's happening with your practice today.
                            </p>
                        </div>

                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-8 mb-12">
                        {[
                            { label: "Total Patients", val: "1,248", bg: "bg-[#E0F7F6]", tint: "text-brand-start", icon: <Users size={24} /> },
                            { label: "Today's Appointments", val: "42", bg: "bg-[#F5F3FF]", tint: "text-purple-600", icon: <Calendar size={24} /> },
                            { label: "Video Consultations", val: "15", bg: "bg-[#ECFDF5]", tint: "text-emerald-600", icon: <Video size={24} /> },
                            { label: "Total Revenue", val: "₹1.2L", bg: "bg-[#FEF2F2]", tint: "text-rose-600", icon: <CreditCard size={24} /> }
                        ].map((card, i) => (
                            <div key={i} className="bg-white p-7 rounded-[28px] border border-[#E2E8F0] flex items-center justify-between shadow-sm">
                                <div>
                                    <p className="text-[13px] font-bold text-[#64748B] mb-1.5 uppercase tracking-wider">{card.label}</p>
                                    <p className="text-3xl font-black text-[#1E293B] tracking-tight">{card.val}</p>
                                </div>
                                <div className={`w-14 h-14 ${card.bg} ${card.tint} rounded-2xl flex items-center justify-center shadow-inner`}>{card.icon}</div>
                            </div>
                        ))}
                    </div>

                    <div className="grid grid-cols-1 lg:grid-cols-2 gap-10">
                        <div className="bg-white p-10 rounded-[32px] border border-[#E2E8F0] shadow-sm flex flex-col justify-center">
                            <h2 className="text-2xl font-black text-[#1E293B] mb-8 tracking-tight">Appointment Status</h2>
                            <div className="space-y-5">
                                {[
                                    { label: "Pending", val: "0", dot: "bg-amber-400" },
                                    { label: "Completed", val: "42", dot: "bg-emerald-500" },
                                    { label: "Cancelled", val: "0", dot: "bg-rose-500" }
                                ].map((s, i) => (
                                    <div key={i} className="flex items-center justify-between p-6 bg-slate-50/50 hover:bg-slate-50 transition-colors border border-transparent hover:border-slate-100 rounded-[24px]">
                                        <div className="flex items-center gap-4"><div className={`w-3 h-3 rounded-full ${s.dot}`}></div><span className="font-extrabold text-[#475569] tracking-wide">{s.label}</span></div>
                                        <span className="font-black text-2xl text-[#1E293B]">{s.val}</span>
                                    </div>
                                ))}
                            </div>
                        </div>

                        <div className="bg-brand-gradient p-10 rounded-[32px] text-white shadow-2xl shadow-brand-start/20 relative overflow-hidden flex flex-col justify-center gap-4">
                            <div className="absolute top-0 right-0 w-64 h-64 bg-white/5 rounded-full -translate-y-1/2 translate-x-1/3 blur-3xl pointer-events-none"></div>
                            
                            <h2 className="text-2xl font-black text-white tracking-tight flex items-center gap-3">
                                <Zap size={24} className="text-amber-300" /> Quick Actions
                            </h2>
                            <p className="text-sm font-bold text-white/70 mb-2">Access your most used clinical tools instantly.</p>

                            <div className="grid grid-cols-1 gap-4">
                                <button onClick={() => navigate('/analytics')} className="w-full bg-white/10 hover:bg-white/20 border border-white/10 hover:border-white/30 transition-all duration-300 rounded-[20px] p-5 flex items-center justify-between group shadow-sm backdrop-blur-sm">
                                    <div className="flex items-center gap-4">
                                        <div className="w-12 h-12 bg-white/10 rounded-2xl flex items-center justify-center text-white group-hover:scale-110 transition-transform"><Activity size={22} /></div>
                                        <span className="font-black tracking-wide text-lg">Data Analysis</span>
                                    </div>
                                    <ArrowRight size={20} className="opacity-50 group-hover:opacity-100 group-hover:translate-x-1 transition-all" />
                                </button>
                                
                                <button onClick={() => navigate('/patients/add')} className="w-full bg-white/10 hover:bg-white/20 border border-white/10 hover:border-white/30 transition-all duration-300 rounded-[20px] p-5 flex items-center justify-between group shadow-sm backdrop-blur-sm">
                                    <div className="flex items-center gap-4">
                                        <div className="w-12 h-12 bg-white/10 rounded-2xl flex items-center justify-center text-white group-hover:scale-110 transition-transform"><Plus size={22} /></div>
                                        <span className="font-black tracking-wide text-lg">Register New Patient</span>
                                    </div>
                                    <ArrowRight size={20} className="opacity-50 group-hover:opacity-100 group-hover:translate-x-1 transition-all" />
                                </button>

                                <button onClick={() => navigate('/patients')} className="w-full bg-white/10 hover:bg-white/20 border border-white/10 hover:border-white/30 transition-all duration-300 rounded-[20px] p-5 flex items-center justify-between group shadow-sm backdrop-blur-sm">
                                    <div className="flex items-center gap-4">
                                        <div className="w-12 h-12 bg-white/10 rounded-2xl flex items-center justify-center text-white group-hover:scale-110 transition-transform"><Users size={22} /></div>
                                        <span className="font-black tracking-wide text-lg">Patient Directory</span>
                                    </div>
                                    <ArrowRight size={20} className="opacity-50 group-hover:opacity-100 group-hover:translate-x-1 transition-all" />
                                </button>
                            </div>
                        </div>
                    </div>
                </div>


            </div>
        </div>
    );
};

export default SuperAdminDashboard;
