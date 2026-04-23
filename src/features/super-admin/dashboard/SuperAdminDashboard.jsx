import { useNavigate, useLocation } from 'react-router-dom';
import {
    Users, Calendar, Video, Search, Bell,
    ChevronDown, CheckCircle2, XCircle, Clock, Wallet, Plus,
    Zap, CreditCard, FileUp, ArrowRight, Lock,
    Check, X, User, Home, Building2, Crown, Activity, Eye
} from 'lucide-react';
import { useState, useEffect } from 'react';
import { getPatientList, normalizeConsultationType } from '../../patients/mockPatientStore';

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
                "Video Consultancy",
                "Tracking Leads"
            ],
            excluded: [
                "Team Management",
                "Report Management",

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

/** Short label for list rows: Video / In clinic */
const getAppointmentTypeShortLabel = (normalizedType) => {
    if (normalizedType === 'Video Consultation') return 'Video';
    if (normalizedType === 'In Person') return 'In clinic';
    return normalizedType || '—';
};

/** Type label text color only — not a control, so no border / shadow / pill */
const getAppointmentTypeTextClass = (normalizedType) => {
    if (normalizedType === 'Video Consultation') {
        return 'text-[#1a6b8a]';
    }
    return 'text-[#64748B]';
};

const SuperAdminDashboard = () => {
    const navigate = useNavigate();
    const location = useLocation();
    const [dashboardStats, setDashboardStats] = useState({
        totalPatients: 0,
        todayAppointments: 0,
        todayVideoConsultations: 0,
        todayRevenue: 0,
        latestAppointments: []
    });

    useEffect(() => {
        if (location.state?.plan) {
            localStorage.setItem('selectedPlan', JSON.stringify(location.state.plan));
        }
    }, [location.state]);

    useEffect(() => {
        const computeStats = () => {
            const patients = getPatientList();
            const today = new Date().toISOString().split('T')[0];

            const todayAppointments = patients.filter((p) => (p.appointmentDate || '') === today);
            const todayVideoConsultations = todayAppointments.filter(
                (p) => normalizeConsultationType(p.consultationType) === 'Video Consultation'
            ).length;
            const latestAppointments = [...patients]
                .filter((p) => p?.appointmentDate)
                .sort((a, b) => {
                    const aDate = new Date(`${a.appointmentDate || ''} ${a.appointmentTime || '00:00'}`).getTime() || 0;
                    const bDate = new Date(`${b.appointmentDate || ''} ${b.appointmentTime || '00:00'}`).getTime() || 0;
                    return bDate - aDate;
                })
                .slice(0, 5)
                .map((p) => ({
                    id: p.id,
                    name: p.name || 'Unknown Patient',
                    appointmentDate: p.appointmentDate || '-',
                    appointmentTime: p.appointmentTime || '-',
                    appointmentStatus: p.appointmentStatus || 'Scheduled',
                    consultationType: normalizeConsultationType(p.consultationType),
                }));

            const todayRevenue = patients.reduce((sum, p) => {
                const bills = Array.isArray(p.bills) ? p.bills : [];
                const todayBillsTotal = bills.reduce((billSum, b) => {
                    if ((b?.date || '') !== today) return billSum;
                    return billSum + Number(b?.total || 0);
                }, 0);
                return sum + todayBillsTotal;
            }, 0);

            setDashboardStats({
                totalPatients: patients.length,
                todayAppointments: todayAppointments.length,
                todayVideoConsultations,
                    todayRevenue,
                    latestAppointments
            });
        };

        computeStats();
        window.addEventListener('medoho-patients-changed', computeStats);
        window.addEventListener('storage', computeStats);
        return () => {
            window.removeEventListener('medoho-patients-changed', computeStats);
            window.removeEventListener('storage', computeStats);
        };
    }, []);

    const handleOpenAppointment = (appointment) => {
        const patientId = appointment?.id;
        if (!patientId) return;
        if (normalizeConsultationType(appointment?.consultationType) === 'Video Consultation') {
            navigate(`/video-consultation/room/${patientId}`);
            return;
        }
        navigate(`/patients/view/${patientId}`);
    };


    return (
        <div className="p-3 sm:p-4 lg:p-6 bg-[#F8FAFC]">
            <div className="max-w-[1440px] mx-auto">
                <div className={`transition-all duration-500`}>
                    <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-3 sm:gap-4 mb-4 sm:mb-6 lg:mb-8">
                        <div>
                            <h1 className="text-2xl sm:text-3xl lg:text-4xl font-black text-[#1E293B] tracking-tight">Welcome back, Super Admin!</h1>
                        </div>

                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4 lg:gap-5 mb-4 sm:mb-6 lg:mb-8">
                        {[
                            {
                                label: "Total Patients",
                                val: dashboardStats.totalPatients.toLocaleString('en-IN'),
                                bg: "bg-[#E0F7F6]",
                                tint: "text-brand-start",
                                icon: <Users size={24} />
                            },
                            {
                                label: "Today's Appointments",
                                val: dashboardStats.todayAppointments.toLocaleString('en-IN'),
                                bg: "bg-[#F5F3FF]",
                                tint: "text-purple-600",
                                icon: <Calendar size={24} />
                            },
                            {
                                label: "Today's Video Consultations",
                                val: dashboardStats.todayVideoConsultations.toLocaleString('en-IN'),
                                bg: "bg-[#ECFDF5]",
                                tint: "text-emerald-600",
                                icon: <Video size={24} />
                            },
                            {
                                label: "Today's Revenue",
                                val: `₹${Math.round(dashboardStats.todayRevenue).toLocaleString('en-IN')}`,
                                bg: "bg-[#FEF2F2]",
                                tint: "text-rose-600",
                                icon: <CreditCard size={24} />
                            }
                        ].map((card, i) => (
                            <div key={i} className="bg-white p-3 sm:p-4 lg:p-5 rounded-2xl sm:rounded-[24px] border border-[#E2E8F0] flex items-center justify-between shadow-sm">
                                <div>
                                    <p className="text-[13px] font-bold text-[#64748B] mb-1.5 uppercase tracking-wider">{card.label}</p>
                                    <p className="text-2xl sm:text-3xl font-black text-[#1E293B] tracking-tight">{card.val}</p>
                                </div>
                                <div className={`w-10 h-10 sm:w-11 sm:h-11 lg:w-12 lg:h-12 ${card.bg} ${card.tint} rounded-xl sm:rounded-2xl flex items-center justify-center shadow-inner`}>{card.icon}</div>
                            </div>
                        ))}
                    </div>

                    <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 sm:gap-5 lg:gap-6">
                        <div className="bg-white p-4 sm:p-5 lg:p-6 rounded-2xl sm:rounded-[24px] border border-[#E2E8F0] shadow-sm flex flex-col justify-center">
                            <h2 className="text-xl sm:text-2xl font-black text-[#1E293B] mb-3 sm:mb-4 lg:mb-5 tracking-tight">Latest 5 Appointments</h2>
                            <div className="space-y-3 sm:space-y-4">
                                {dashboardStats.latestAppointments.length === 0 ? (
                                    <div className="p-5 bg-slate-50 border border-slate-100 rounded-2xl text-sm font-bold text-[#64748B]">
                                        No appointments available.
                                    </div>
                                ) : (
                                    dashboardStats.latestAppointments.map((appt) => (
                                        <div key={`latest-appt-${appt.id}-${appt.appointmentDate}-${appt.appointmentTime}`} className="grid grid-cols-1 min-[400px]:grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)] items-center gap-2 sm:gap-3 p-3 bg-slate-50/60 hover:bg-slate-50 transition-colors border border-transparent hover:border-slate-100 rounded-xl">
                                            <div className="min-w-0 min-[400px]:pr-0">
                                                <p className="text-sm font-black text-[#1E293B] truncate">{appt.name}</p>
                                                <p className="text-[11px] font-bold text-[#64748B] mt-0.5 truncate">
                                                    {appt.id} · {appt.appointmentDate} · {appt.appointmentTime}
                                                </p>
                                            </div>
                                            <p
                                                className={`text-center text-xs sm:text-sm font-bold whitespace-nowrap min-[400px]:px-1 ${getAppointmentTypeTextClass(appt.consultationType)}`}
                                            >
                                                {getAppointmentTypeShortLabel(appt.consultationType)}
                                            </p>
                                            <div className="min-[400px]:flex min-[400px]:justify-end">
                                                <button
                                                    type="button"
                                                    onClick={() => handleOpenAppointment(appt)}
                                                    className="w-full min-[400px]:w-auto justify-center bg-white border border-[#E2E8F0] text-[#1a6b8a] py-1.5 min-[400px]:py-1 px-2.5 rounded-lg text-[10px] font-black uppercase tracking-wider inline-flex items-center gap-1 hover:border-[#1a6b8a] hover:bg-[#1a6b8a]/5 transition-all"
                                                >
                                                    <Eye size={12} />
                                                    View
                                                </button>
                                            </div>
                                        </div>
                                    ))
                                )}
                            </div>
                        </div>

                        <div className="bg-brand-gradient p-4 sm:p-5 lg:p-6 rounded-2xl sm:rounded-[24px] text-white shadow-2xl shadow-brand-start/20 relative overflow-hidden flex flex-col justify-center gap-2.5 sm:gap-3">
                            <div className="absolute top-0 right-0 w-64 h-64 bg-white/5 rounded-full -translate-y-1/2 translate-x-1/3 blur-3xl pointer-events-none"></div>

                            <h2 className="text-xl sm:text-2xl font-black text-white tracking-tight flex items-center gap-2 sm:gap-3">
                                <Zap size={24} className="text-amber-300" /> Quick Actions
                            </h2>
                            <p className="text-xs sm:text-sm font-bold text-white/70 mb-1">Access your most used clinical tools instantly.</p>

                            <div className="grid grid-cols-1 gap-2.5 sm:gap-3">

                                <button onClick={() => navigate('/patients/add')} className="w-full bg-white/10 hover:bg-white/20 border border-white/10 hover:border-white/30 transition-all duration-300 rounded-xl sm:rounded-2xl p-2.5 sm:p-3 lg:p-3.5 flex items-center justify-between group shadow-sm backdrop-blur-sm">
                                    <div className="flex items-center gap-3 sm:gap-4">
                                        <div className="w-9 h-9 sm:w-10 sm:h-10 lg:w-10 lg:h-10 bg-white/10 rounded-xl sm:rounded-xl flex items-center justify-center text-white group-hover:scale-110 transition-transform"><Plus size={18} /></div>
                                        <span className="font-black tracking-wide text-sm sm:text-[15px] lg:text-base">Register New Patient</span>
                                    </div>
                                    <ArrowRight size={18} className="opacity-50 group-hover:opacity-100 group-hover:translate-x-1 transition-all" />
                                </button>


                                <button onClick={() => navigate('/patients')} className="w-full bg-white/10 hover:bg-white/20 border border-white/10 hover:border-white/30 transition-all duration-300 rounded-xl sm:rounded-2xl p-2.5 sm:p-3 lg:p-3.5 flex items-center justify-between group shadow-sm backdrop-blur-sm">
                                    <div className="flex items-center gap-3 sm:gap-4">
                                        <div className="w-9 h-9 sm:w-10 sm:h-10 lg:w-10 lg:h-10 bg-white/10 rounded-xl sm:rounded-xl flex items-center justify-center text-white group-hover:scale-110 transition-transform"><Users size={18} /></div>
                                        <span className="font-black tracking-wide text-sm sm:text-[15px] lg:text-base">Patient Directory</span>
                                    </div>
                                    <ArrowRight size={18} className="opacity-50 group-hover:opacity-100 group-hover:translate-x-1 transition-all" />
                                </button>


                                <button onClick={() => navigate('/analytics')} className="w-full bg-white/10 hover:bg-white/20 border border-white/10 hover:border-white/30 transition-all duration-300 rounded-xl sm:rounded-2xl p-2.5 sm:p-3 lg:p-3.5 flex items-center justify-between group shadow-sm backdrop-blur-sm">
                                    <div className="flex items-center gap-3 sm:gap-4">
                                        <div className="w-9 h-9 sm:w-10 sm:h-10 lg:w-10 lg:h-10 bg-white/10 rounded-xl sm:rounded-xl flex items-center justify-center text-white group-hover:scale-110 transition-transform"><Activity size={18} /></div>
                                        <span className="font-black tracking-wide text-sm sm:text-[15px] lg:text-base">Data Analysis</span>
                                    </div>
                                    <ArrowRight size={18} className="opacity-50 group-hover:opacity-100 group-hover:translate-x-1 transition-all" />
                                </button>

                                <button onClick={() => navigate('/staff/add')} className="w-full bg-white/10 hover:bg-white/20 border border-white/10 hover:border-white/30 transition-all duration-300 rounded-xl sm:rounded-2xl p-2.5 sm:p-3 lg:p-3.5 flex items-center justify-between group shadow-sm backdrop-blur-sm">
                                    <div className="flex items-center gap-3 sm:gap-4">
                                        <div className="w-9 h-9 sm:w-10 sm:h-10 lg:w-10 lg:h-10 bg-white/10 rounded-xl sm:rounded-xl flex items-center justify-center text-white group-hover:scale-110 transition-transform"><Plus size={18} /></div>
                                        <span className="font-black tracking-wide text-sm sm:text-[15px] lg:text-base">Add Staff</span>
                                    </div>
                                    <ArrowRight size={18} className="opacity-50 group-hover:opacity-100 group-hover:translate-x-1 transition-all" />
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
