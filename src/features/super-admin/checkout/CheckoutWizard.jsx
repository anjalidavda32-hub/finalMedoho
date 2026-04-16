import React, { useState, useEffect } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import {
    CheckCircle2, ShieldCheck, CreditCard, ArrowLeft, ArrowRight, Loader2, Sparkles
} from 'lucide-react';
import PaymentStep from './steps/PaymentStep';
import Medoho from '../../../assets/Medoho.png';

const CheckoutWizard = () => {
    const location = useLocation();
    const navigate = useNavigate();
    const selectedPlan = location.state?.plan;


    const [isSuccessModalOpen, setIsSuccessModalOpen] = useState(false);
    const [isProcessing, setIsProcessing] = useState(false);
    const [billingFullName, setBillingFullName] = useState('');

    // Redirect if no plan selected (protection)
    useEffect(() => {
        if (!selectedPlan) {
            navigate('/dashboard/superadmindashboard');
        }
    }, [selectedPlan, navigate]);

    const handleFinalPayment = () => {
        setIsProcessing(true);
        // Mock payment processing delay
        setTimeout(() => {
            setIsProcessing(false);
            setIsSuccessModalOpen(true);
        }, 3000);
    };

    const handleGoToDashboard = () => {
        // Save to localStorage so it survives hard refreshes
        localStorage.setItem('isActivated', 'true');
        if (billingFullName && billingFullName.trim()) {
            localStorage.setItem('superAdminName', billingFullName.trim());
        }
        // Navigate back to dashboard with activation success state
        navigate('/dashboard/superadmindashboard', { state: { activationSuccess: true, plan: selectedPlan } });
    };

    return (
        <div className="min-h-screen bg-[#F8FAFC]">

            {/* Header / Logo bar */}
            <header className="h-20 bg-white border-b border-[#E2E8F0] px-8 flex items-center justify-between sticky top-0 z-20">
                <div className="flex items-center gap-4">
                    <img src={Medoho} alt="Medoho" className="h-10 w-auto" />
                    <div className="h-6 w-[1px] bg-slate-200"></div>
                    <span className="text-[10px] font-black text-[#94A3B8] uppercase tracking-[0.2em] shadow-sm">Secure Activation</span>
                </div>
                <button
                    onClick={() => navigate('/onboarding', { state: { plan: selectedPlan } })}
                    className="text-xs font-black text-[#64748B] hover:text-[#1E293B] transition-all flex items-center gap-2"
                >
                    <ArrowLeft size={16} /> Edit Details
                </button>
            </header>

            <div className="max-w-[1400px] mx-auto py-12 px-6 lg:py-16">

                <div className="flex flex-col lg:flex-row gap-12 items-start">

                    {/* Left Column: Summary & Billing */}
                    <div className="flex-grow w-full lg:w-3/5 space-y-8">
                        <div>
                            <h1 className="text-4xl font-black text-[#1E293B] mb-4 tracking-tighter">Activate Your Workspace</h1>
                            <p className="text-[#64748B] font-medium leading-relaxed">
                                Complete your activation to unlock the full potential of your hospital management platform.
                            </p>
                        </div>

                        {/* Plan Summary Card */}
                        <div className="bg-white rounded-[40px] border border-[#E2E8F0] shadow-xl p-8 lg:p-10 relative overflow-hidden group">
                            <div className="absolute top-0 right-0 p-12 opacity-[0.03] rotate-12 group-hover:rotate-0 transition-transform duration-700">
                                <Sparkles size={160} className="text-brand-start" />
                            </div>

                            <div className="flex flex-col md:flex-row md:items-center justify-between gap-6 mb-8 border-b border-[#F1F5F9] pb-8">
                                <div>
                                    <div className="flex items-center gap-3 mb-2">
                                        <span className="bg-brand-start text-white text-[10px] font-black px-3 py-1 rounded-full uppercase tracking-widest">Active Plan</span>
                                    </div>
                                    <h2 className="text-3xl font-black text-[#1E293B] tracking-tight">{selectedPlan?.name} <span className="text-brand-start">/ {selectedPlan?.price}</span></h2>
                                </div>
                                <button
                                    onClick={() => navigate('/subscription')}
                                    className="text-sm font-black text-brand-start underline hover:text-brand-end transition-colors"
                                >
                                    Change Plan
                                </button>
                            </div>

                            <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                                <div>
                                    <p className="text-[10px] font-black text-[#94A3B8] uppercase tracking-[0.2em] mb-4">What's Included</p>
                                    <ul className="space-y-3">
                                        {selectedPlan?.modules?.included.slice(0, 5).map((feature, idx) => (
                                            <li key={idx} className="flex items-start gap-2.5">
                                                <CheckCircle2 size={16} className="text-emerald-500 shrink-0 mt-0.5" />
                                                <span className="text-[13px] font-bold text-[#1E293B] leading-tight">{feature}</span>
                                            </li>
                                        ))}
                                    </ul>
                                </div>
                                <div className="bg-slate-50/50 rounded-3xl p-6 border border-slate-100/50">
                                    <p className="text-[10px] font-black text-[#94A3B8] uppercase tracking-[0.2em] mb-4">Price Breakdown</p>
                                    <div className="space-y-3">
                                        <div className="flex justify-between text-sm">
                                            <span className="text-[#64748B] font-medium">Subtotal</span>
                                            <span className="text-[#1E293B] font-black">₹{selectedPlan?.price}</span>
                                        </div>
                                        <div className="flex justify-between text-sm">
                                            <span className="text-[#64748B] font-medium">Platform Fee</span>
                                            <span className="text-emerald-600 font-bold">Free</span>
                                        </div>
                                        <div className="pt-3 border-t border-slate-200 flex justify-between">
                                            <span className="text-sm font-black text-[#1E293B]">Total Today</span>
                                            <span className="text-xl font-black text-brand-start">₹{selectedPlan?.price}</span>
                                        </div>
                                    </div>
                                </div>
                            </div>
                        </div>

                        {/* Billing Information Form */}
                        <div className="bg-white rounded-[40px] border border-[#E2E8F0] shadow-sm p-8 lg:p-10">
                            <h3 className="text-xl font-black text-[#1E293B] mb-8 tracking-tight">Billing Information</h3>
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                                <div className="md:col-span-2">
                                    <label className="block text-[11px] font-black text-[#94A3B8] uppercase tracking-widest mb-2 ml-1">Full Name *</label>
                                    <input
                                        type="text"
                                        placeholder="e.g. Dr. Sameer Khan"
                                        value={billingFullName}
                                        onChange={(e) => setBillingFullName(e.target.value)}
                                        className="w-full px-5 py-3.5 rounded-2xl border border-[#E2E8F0] focus:border-brand-start outline-none transition-all placeholder:text-[#CBD5E1] bg-[#F8FAFC]/50 hover:bg-white"
                                    />
                                </div>
                                <div>
                                    <label className="block text-[11px] font-black text-[#94A3B8] uppercase tracking-widest mb-2 ml-1">Email Address *</label>
                                    <input
                                        type="email"
                                        placeholder="billing@hospital.com"
                                        className="w-full px-5 py-3.5 rounded-2xl border border-[#E2E8F0] focus:border-brand-start outline-none transition-all placeholder:text-[#CBD5E1] bg-[#F8FAFC]/50 hover:bg-white"
                                    />
                                </div>
                                <div>
                                    <label className="block text-[11px] font-black text-[#94A3B8] uppercase tracking-widest mb-2 ml-1">GSTIN (Optional)</label>
                                    <input
                                        type="text"
                                        placeholder="22AAAAA0000A1Z5"
                                        className="w-full px-5 py-3.5 rounded-2xl border border-[#E2E8F0] focus:border-brand-start outline-none transition-all placeholder:text-[#CBD5E1] bg-[#F8FAFC]/50 hover:bg-white"
                                    />
                                </div>
                            </div>
                        </div>
                    </div>

                    {/* Right Column: Payment */}
                    <div className="w-full lg:w-2/5 sticky top-32">
                        <div className="bg-white rounded-[40px] border border-[#E2E8F0] shadow-2xl shadow-slate-200/50 p-8 lg:p-10 relative overflow-hidden">

                            {/* Loading Overlay */}
                            {isProcessing && (
                                <div className="absolute inset-0 bg-white/90 backdrop-blur-sm z-30 rounded-[40px] flex flex-col items-center justify-center transition-all animate-in fade-in">
                                    <Loader2 className="text-brand-start animate-spin mb-4" size={48} />
                                    <h3 className="text-2xl font-black text-[#1E293B] mb-2 tracking-tight">Processing Payment...</h3>
                                    <p className="text-[#64748B] font-medium">Almost there, stay on this page.</p>
                                </div>
                            )}

                            <PaymentStep
                                plan={selectedPlan}
                                onNext={handleFinalPayment}
                                onBack={() => navigate('/onboarding', { state: { plan: selectedPlan } })}
                            />
                        </div>

                        <div className="mt-8 flex flex-col items-center gap-2">
                            <div className="flex items-center gap-1.5 grayscale opacity-50 px-4 py-1.5 rounded-full border border-slate-200 bg-white shadow-sm scale-90">
                                <ShieldCheck size={14} className="text-[#94A3B8]" />
                                <span className="text-[10px] font-black uppercase tracking-widest text-[#64748B]">PCI-DSS COMPLIANT</span>
                            </div>
                            <p className="text-[10px] font-bold text-[#94A3B8] text-center max-w-[240px] leading-relaxed">
                                Payments are handled via our secure partner. We do not store your card details.
                            </p>
                        </div>
                    </div>

                </div>
            </div>

            {/* Success Modal */}
            {isSuccessModalOpen && (
                <div className="fixed inset-0 z-50 flex items-center justify-center p-6 bg-slate-900/40 backdrop-blur-md animate-in fade-in duration-500">
                    <div className="bg-white w-full max-w-lg rounded-[48px] overflow-hidden shadow-2xl animate-in zoom-in-95 duration-500">
                        <div className="bg-brand-gradient h-3"></div>
                        <div className="p-10 lg:p-16 text-center">
                            <div className="w-24 h-24 bg-emerald-50 text-emerald-500 rounded-[32px] flex items-center justify-center mx-auto mb-10 shadow-inner relative">
                                <div className="absolute -top-3 -right-3 p-3 bg-white rounded-2xl shadow-lg animate-bounce duration-[2000ms]">
                                    <Sparkles className="text-amber-400" size={24} />
                                </div>
                                <CheckCircle2 size={48} strokeWidth={3} />
                            </div>

                            <h2 className="text-4xl font-black text-[#1E293B] mb-4 tracking-tighter">Payment Successful!</h2>
                            <p className="text-[#64748B] font-medium max-w-xs mx-auto mb-12 leading-relaxed">
                                Congratulations! Your <span className="text-brand-start font-black">{selectedPlan?.name}</span> account is now fully activated.
                            </p>

                            <button
                                onClick={handleGoToDashboard}
                                className="w-full btn-brand py-5 rounded-[24px] font-black text-sm tracking-widest uppercase shadow-2xl shadow-brand-start/30 transition-all active:scale-95 text-white flex items-center justify-center gap-3 group"
                            >
                                Enter Dashboard <ArrowRight size={20} className="group-hover:translate-x-1 transition-transform" />
                            </button>
                        </div>
                    </div>
                </div>
            )}

        </div>
    );
};

export default CheckoutWizard;
