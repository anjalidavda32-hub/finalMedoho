import React from 'react';
import { useNavigate } from 'react-router-dom';
import { Check, X, ArrowLeft, ArrowRight, User, Home, Building2, Crown } from 'lucide-react';

const SubscriptionPlansPage = () => {
    const navigate = useNavigate();

    const plans = [
        {
            name: "SOLO",
            icon: <User className="w-5 h-5 text-brand-start" />,
            price: "499",
            originalPrice: "999",
            discount: "50% off",
            description: "For individual doctors",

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
                    "Get hospital website",

                ]
            }
        },
        {
            name: "CLINIC",
            icon: <Home className="w-5 h-5 text-brand-start" />,
            price: "999",
            originalPrice: "1,999",
            discount: "50% off",
            description: "For small clinics with up to 5 doctors",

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
                    "Multi-branch Support",
                    "Get hospital website"
                ],
                excluded: [
                    "Lead Tracking System"
                ]
            }
        },
        {
            name: "HOSPITAL",
            icon: <Building2 className="w-5 h-5 text-brand-start" />,
            price: "2,499",
            originalPrice: "4,999",
            discount: "50% off",
            description: "For clinics or hospitals with up to 15 doctors",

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
                    "Advanced Analytics",
                    "Get hospital website"
                ],
                excluded: [
                    "Dedicated Support"
                ]
            }
        },
        {
            name: "ENTERPRISE",
            icon: <Crown className="w-5 h-5 text-brand-start" />,
            price: "4,999",
            originalPrice: "9,999",
            discount: "50% off",
            description: "For large hospitals with up to 30 doctors",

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
                    "Priority Support",
                    "Get hospital website"
                ],
                excluded: []
            }
        }
    ];

    return (
        <div className="min-h-screen bg-[#F8FAFC] py-10 sm:py-14 lg:py-16 px-3 sm:px-4 lg:px-6">

            {/* Page Header */}
            <div className="max-w-7xl mx-auto mb-8 sm:mb-10 lg:mb-12 relative">
                <button
                    onClick={() => navigate('/welcome')}
                    className="lg:absolute left-0 top-1/2 lg:-translate-y-1/2 flex items-center gap-2 text-slate-500 hover:text-brand-start font-bold transition-all group mb-5 sm:mb-6 lg:mb-0"
                >
                    <ArrowLeft className="w-5 h-5 group-hover:-translate-x-1 transition-transform" />
                    Back
                </button>
                <div className="text-center">
                    <h1 className="text-3xl sm:text-4xl lg:text-5xl font-black mb-3 sm:mb-4 tracking-tighter text-brand-gradient">
                        Choose Your Plan
                    </h1>
                    <p className="text-sm sm:text-base text-[#64748B] font-medium max-w-2xl mx-auto px-2 sm:px-4">
                        Start building your medical digital ecosystem today
                    </p>
                </div>
            </div>

            {/* Grid of Plans */}
            <div className="max-w-[1400px] mx-auto grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4 sm:gap-5 lg:gap-6 items-stretch">
                {plans.map((plan) => (
                    <div
                        key={plan.name}
                        className={`relative bg-white rounded-3xl border ${plan.popular ? 'border-brand-start shadow-2xl' : 'border-[#E2E8F0] shadow-xl'} flex flex-col transition-all duration-300 hover:translate-y-[-4px] overflow-hidden`}
                    >
                        {/* Banner Labels */}
                        {plan.popular && (
                            <div className="absolute top-0 inset-x-0 bg-[#2D3F9E] text-white text-[10px] sm:text-xs font-black py-2 text-center rounded-t-3xl uppercase tracking-widest">
                                {plan.popularLabel}
                            </div>
                        )}
                        {plan.optimal && (
                            <div className="absolute top-0 inset-x-0 bg-[#C8324A] text-white text-[10px] sm:text-xs font-black py-2 text-center rounded-t-3xl uppercase tracking-widest">
                                {plan.optimalLabel}
                            </div>
                        )}

                        <div className="p-5 sm:p-6 lg:p-7 pt-8 sm:pt-9 lg:pt-10 flex flex-col flex-grow">
                            {/* Header: Icon + Name */}
                            <div className="mb-4 sm:mb-5">
                                <div className="w-10 h-10 bg-slate-50 rounded-xl flex items-center justify-center mb-4 border border-slate-100 shadow-sm">
                                    {plan.icon}
                                </div>
                                <h3 className="text-xl sm:text-2xl font-black text-[#1E293B] tracking-tighter">{plan.name}</h3>
                                <p className="text-[#64748B] text-xs font-bold leading-relaxed mt-1 h-8">{plan.description}</p>
                            </div>

                            {/* Pricing Section */}
                            <div className="mb-6 sm:mb-8">
                                <div className="flex items-baseline gap-1">
                                    <span className="text-3xl sm:text-4xl font-black text-[#1E293B] tracking-tighter">₹{plan.price}</span>
                                    <span className="text-[#64748B] font-bold text-sm">/- per month</span>
                                </div>
                                <div className="flex items-center gap-2 mt-2">
                                    <span className="text-[#94A3B8] font-bold text-xl line-through whitespace-nowrap">₹{plan.originalPrice}/-</span>
                                    <span className="bg-[#22C55E] text-white text-[15px] font-black px-2.5 py-1 rounded-md uppercase tracking-tighter">
                                        {plan.discount}
                                    </span>
                                </div>
                            </div>

                            {/* Action Button */}
                            <button
                                onClick={() => {
                                    const { icon, ...planWithoutIcon } = plan;
                                    navigate('/dashboard/superadmindashboard', { state: { plan: planWithoutIcon } });
                                }}
                                className={`w-full py-3.5 sm:py-4 rounded-xl font-black cursor-pointer text-sm tracking-wide shadow-lg transition-all active:scale-95 mb-7 sm:mb-10 ${plan.optimal ? 'bg-[#C8324A] hover:bg-[#B02A3E]' : 'btn-brand shadow-brand-start/20'} text-white`}
                            >
                                {plan.buttonText}
                            </button>

                            {/* Divider */}
                            <div className="border-t border-slate-100 mb-6 sm:mb-8"></div>

                            {/* Modules Header */}
                            <div className="text-[10px] font-black tracking-widest text-[#94A3B8] mb-6 uppercase">
                                {plan.modules.header || "MODULES"}
                            </div>

                            {/* Feature List */}
                            <ul className="space-y-3 mb-6 sm:mb-8 flex-grow">
                                {plan.modules.included.map((module, idx) => (
                                    <li key={idx} className="flex items-start gap-3">
                                        <Check className={`w-4 h-4 flex-shrink-0 mt-0.5 ${plan.optimal ? 'text-[#C8324A]' : 'text-brand-start'}`} />
                                        <span className="text-[13px] font-bold text-[#1E293B] leading-snug">{module}</span>
                                    </li>
                                ))}
                                {plan.modules.excluded.map((module, idx) => (
                                    <li key={idx} className="flex items-start gap-3 opacity-30">
                                        <X className="w-4 h-4 flex-shrink-0 mt-0.5 text-[#94A3B8]" />
                                        <span className="text-[13px] font-bold text-[#94A3B8] leading-snug line-through">{module}</span>
                                    </li>
                                ))}
                            </ul>
                        </div>
                    </div>
                ))}
            </div>

            {/* Page Footer */}
            <div className="max-w-7xl mx-auto mt-16 pt-8 border-t border-slate-200">
                <div className="flex flex-col md:flex-row items-center justify-center gap-4 text-xs font-bold text-[#64748B]">
                    <span className="flex items-center gap-1.5 text-center md:text-left"><X className="w-3 h-3 text-[#C8324A]" /> Start free — no credit card required.</span>
                    <span className="hidden md:block text-slate-300">|</span>
                    <span className="text-[#1E293B]">14-day free trial on all plans</span>
                    <span className="hidden md:block text-slate-300">|</span>
                    <span>Cancel anytime, no questions asked.</span>
                    <span className="hidden md:block text-slate-300">|</span>
                    <button className="text-brand-start hover:underline flex items-center gap-1">
                        Talk to our team <ArrowRight className="w-3 h-3" />
                    </button>
                </div>
            </div>

        </div>
    );
};

export default SubscriptionPlansPage;
