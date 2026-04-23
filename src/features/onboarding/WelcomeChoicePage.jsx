import React from 'react';
import { useNavigate } from 'react-router-dom';
import { Video, Hospital, CheckCircle2, ArrowRight } from 'lucide-react';

const WelcomeChoicePage = () => {
  const navigate = useNavigate();

  const freeFeatures = [
    "Start immediately - No approval needed",
    "Set your own consultation price",
    "Earn per consultation from day one",
    "Access today's appointments",
    "View earnings dashboard",
    "Create prescriptions & create patients community"
  ];

  const paidFeatures = [
    "Everything in Free Plan",
    "Complete patient management",
    "Appointment scheduling & calendar",
    "Prescription & billing system",
    "Multi-user access with roles",
    "Advanced analytics & referrals",
    "Get hospital website"
  ];

  return (
    <div className="min-h-screen bg-[#F8FAFC] py-12 px-4 flex flex-col items-center">

      {/* Success Badge */}
      <div className="mb-8 animate-fade-in flex items-center gap-2 bg-emerald-50 text-emerald-600 px-4 py-1.5 rounded-full border border-emerald-100 text-xs font-bold">
        <CheckCircle2 className="w-3.5 h-3.5" />
        Account Created Successfully!
      </div>

      {/* Header */}
      <div className="text-center mb-12">
        <h1 className="text-4xl md:text-5xl font-black mb-4 tracking-tight">
          Welcome to Medoho, <span className="text-brand-gradient">Doctor!</span>
        </h1>
        <p className="text-slate-500 font-medium text-lg">
          Choose how you want to get started
        </p>
      </div>

      {/* Choices Grid */}
      <div className="max-w-6xl w-full grid grid-cols-1 lg:grid-cols-2 gap-8 mb-12">

        {/* FREE CARD */}
        <div className="bg-white rounded-[32px] p-8 md:p-10 shadow-xl border-2 border-emerald-50 flex flex-col group hover:border-emerald-200 transition-all duration-300">
          <div className="flex justify-between items-start mb-8">
            <div className="bg-emerald-500 p-4 rounded-2xl shadow-lg shadow-emerald-500/20">
              <Video className="w-8 h-8 text-white" />
            </div>
            <span className="bg-emerald-500 text-white text-[10px] font-black px-3 py-1 rounded-full uppercase tracking-widest">
              Free
            </span>
          </div>

          <h2 className="text-2xl font-bold text-slate-800 mb-4">Video Consultation</h2>
          <p className="text-slate-500 mb-8 leading-relaxed">
            Start earning with video consultations right away — No subscription required!
          </p>

          <ul className="space-y-4 mb-10 flex-grow">
            {freeFeatures.map((feature, i) => (
              <li key={i} className="flex items-center gap-3 text-slate-600 font-medium text-sm">
                <CheckCircle2 className="w-5 h-5 text-emerald-500 flex-shrink-0" />
                {feature}
              </li>
            ))}
          </ul>

          <button
            onClick={() => navigate('/account-type')}
            className="w-full bg-emerald-600 hover:bg-emerald-700 text-white py-4 rounded-2xl font-bold text-lg shadow-xl shadow-emerald-600/20 transition-all flex items-center justify-center gap-2 group-hover:scale-[1.01]"
          >
            Start Video Consultation
            <ArrowRight className="w-5 h-5 group-hover:translate-x-1 transition-transform" />
          </button>

          <p className="text-center text-[11px] text-slate-400 mt-6 font-medium">
            You can upgrade to unlock clinic features anytime
          </p>
        </div>

        {/* PAID CARD */}
        <div className="bg-white rounded-[32px] p-8 md:p-10 shadow-xl border-2 border-brand-start/5 flex flex-col group hover:border-brand-start/20 transition-all duration-300">
          <div className="flex justify-between items-start mb-8">
            <div className="bg-brand-gradient p-4 rounded-2xl shadow-lg shadow-brand-start/20">
              <Hospital className="w-8 h-8 text-white" />
            </div>
            <span className="bg-brand-gradient text-white text-[10px] font-black px-3 py-1 rounded-full uppercase tracking-widest flex items-center gap-1">
              <span>✦</span> Paid
            </span>
          </div>

          <h2 className="text-2xl font-bold text-slate-800 mb-4">Full Clinic System</h2>
          <p className="text-slate-500 mb-8 leading-relaxed">
            Unlock complete clinic management with subscription plans starting at ₹499/month
          </p>

          <ul className="space-y-4 mb-10 flex-grow">
            {paidFeatures.map((feature, i) => (
              <li key={i} className="flex items-center gap-3 text-slate-600 font-medium text-sm">
                <CheckCircle2 className="w-5 h-5 text-brand-start flex-shrink-0" />
                {feature}
              </li>
            ))}
          </ul>

          <button
            onClick={() => navigate('/subscription')}
            className="w-full btn-brand py-4 rounded-2xl font-bold text-lg shadow-xl shadow-brand-start/20 transition-all flex items-center justify-center gap-2 group-hover:scale-[1.01]"
          >
            View Plans & Subscribe
            <ArrowRight className="w-5 h-5 group-hover:translate-x-1 transition-transform" />
          </button>

          <p className="text-center text-[11px] text-slate-400 mt-6 font-medium">
            Instant activation - Become Super Admin immediately
          </p>
        </div>

      </div>

      {/* Footer Text */}
      <p className="text-slate-500 text-[13px] font-medium max-w-lg text-center leading-relaxed opacity-80 hover:opacity-100 transition-opacity">
        Not sure? Start with free video consultations and upgrade when you're ready
      </p>

    </div>
  );
};

export default WelcomeChoicePage;
