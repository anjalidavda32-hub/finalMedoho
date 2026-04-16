import React, { useEffect } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { Building2, ArrowLeft, ShieldCheck } from 'lucide-react';
import HospitalDetailsStep from './steps/HospitalDetailsStep';
import Medoho from '../../assets/Medoho.png';

const HospitalDetailsPage = () => {
    const location = useLocation();
    const navigate = useNavigate();
    const selectedPlan = location.state?.plan;

    // Redirect if no plan selected
    useEffect(() => {
        if (!selectedPlan) {
            navigate('/dashboard/superadmindashboard');
        }
    }, [selectedPlan, navigate]);

    const handleNext = () => {
        navigate('/upload-documents', { state: { plan: selectedPlan } });
    };

    return (
        <div className="min-h-screen bg-[#F8FAFC]">

            {/* Header / Logo bar */}
            <header className="h-20 bg-white border-b border-[#E2E8F0] px-8 flex items-center justify-between sticky top-0 z-20">
                <div className="flex items-center gap-4">
                    <img src={Medoho} alt="Medoho" className="h-10 w-auto" />
                    <div className="h-6 w-[1px] bg-slate-200"></div>
                    <span className="text-[10px] font-black text-[#94A3B8] uppercase tracking-[0.2em] shadow-sm">Setup Step 01</span>
                </div>
                <button
                    onClick={() => navigate('/dashboard/superadmindashboard')}
                    className="text-xs font-black text-[#64748B] hover:text-[#1E293B] transition-all flex items-center gap-2"
                >
                    <ArrowLeft size={16} /> Cancel
                </button>
            </header>

            <div className="max-w-6xl mx-auto py-12 px-6 lg:py-20 flex flex-col lg:flex-row gap-12">

                {/* Left Side: Info */}
                <div className="lg:w-1/3">
                    <div className="sticky top-32">
                        <div className="mb-10">
                            <h1 className="text-4xl font-black text-[#1E293B] mb-4 tracking-tighter">Hospital Details</h1>
                            <p className="text-[#64748B] font-medium leading-relaxed">
                                Please provide your medical facility's official information for the <span className="text-brand-start font-black">{selectedPlan?.name}</span> plan.
                            </p>
                        </div>

                        <div className="p-6 bg-white border border-slate-100 rounded-3xl shadow-sm">
                            <div className="flex items-center gap-3 mb-4">
                                <div className="p-2 bg-emerald-50 text-emerald-500 rounded-lg">
                                    <ShieldCheck size={18} />
                                </div>
                                <span className="text-xs font-black uppercase text-[#1E293B] tracking-widest">KYC Verification</span>
                            </div>
                            <p className="text-[11px] text-[#64748B] font-medium leading-relaxed">
                                This information is used for regulatory compliance and will be displayed on your digital prescriptions.
                            </p>
                        </div>
                    </div>
                </div>

                {/* Right Side: Form */}
                <div className="lg:w-2/3">
                    <div className="bg-white rounded-[40px] border border-[#E2E8F0] shadow-2xl shadow-slate-200/50 p-8 lg:p-14 relative">
                        <HospitalDetailsStep onNext={handleNext} />
                    </div>
                </div>
            </div>
        </div>
    );
};

export default HospitalDetailsPage;
