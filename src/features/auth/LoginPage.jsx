import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Mail, Phone, ShieldCheck, Eye, ArrowRight, ArrowLeft } from 'lucide-react';
import Medoho from '../../assets/Medoho.png';

const LoginPage = () => {
  const navigate = useNavigate();
  const [activeTab, setActiveTab] = useState('email');
  const [showPassword, setShowPassword] = useState(false);

  return (
    <div className="min-h-screen bg-[#F8FAFC] flex items-center justify-center p-4">
      <div className="bg-white rounded-3xl shadow-xl border border-[#E2E8F0] w-full max-w-md p-8 md:p-12">

        {/* Back Button */}
        <button
          onClick={() => navigate('/')}
          className="flex items-center gap-2 text-[#1E293B] hover:text-primary transition-colors mb-8 font-semibold text-sm group"
        >
          <ArrowLeft className="w-4 h-4 group-hover:-translate-x-1 transition-transform" />
          Back to Home
        </button>

        <div className="mb-8">
          <div className="flex items-center gap-2 mb-4">
            <div className="flex items-center justify-center">
              <img src={Medoho} alt="Medoho Logo" className="h-15 w-auto cursor-pointer" onClick={() => navigate('/')} />
            </div>
            <h1 className="text-3xl font-bold text-[#1E293B] tracking-tight">Welcome back</h1>
          </div>
          <p className="text-[#64748B]">Sign in to your Medoho account</p>
        </div>

        {/* Tab Switcher */}
        <div className="bg-[#F1F5F9] p-1.5 rounded-2xl flex items-center mb-8">
          <button
            onClick={() => setActiveTab('email')}
            className={`flex-1 flex items-center justify-center gap-2 py-2.5 rounded-xl text-sm font-semibold transition-all ${activeTab === 'email' ? 'bg-white text-[#1E293B] shadow-sm' : 'text-[#64748B] hover:text-[#1E293B]'
              }`}
          >
            <Mail className="w-4 h-4" />
            Email
          </button>
          <button
            onClick={() => setActiveTab('mobile')}
            className={`flex-1 flex items-center justify-center gap-2 py-2.5 rounded-xl text-sm font-semibold transition-all ${activeTab === 'mobile' ? 'bg-white text-[#1E293B] shadow-sm' : 'text-[#64748B] hover:text-[#1E293B]'
              }`}
          >
            <Phone className="w-4 h-4" />
            Mobile
          </button>
          <button
            onClick={() => setActiveTab('otp')}
            className={`flex-1 flex items-center justify-center gap-2 py-2.5 rounded-xl text-sm font-semibold transition-all ${activeTab === 'otp' ? 'bg-white text-[#1E293B] shadow-sm' : 'text-[#64748B] hover:text-[#1E293B]'
              }`}
          >
            OTP
          </button>
        </div>

        {/* Form */}
        <div className="space-y-6">
          <div>
            <label className="block text-sm font-bold text-[#1E293B] mb-2">Email</label>
            <input
              type="email"
              placeholder="doctor@example.com"
              className="w-full px-4 py-3 rounded-xl border border-[#E2E8F0] focus:border-brand-start outline-none transition-all text-[#1E293B]"
            />
          </div>

          <div>
            <label className="block text-sm font-bold text-[#1E293B] mb-2">Password</label>
            <div className="relative">
              <input
                type={showPassword ? 'text' : 'password'}
                placeholder="........"
                className="w-full px-4 py-3 rounded-xl border border-[#E2E8F0] focus:border-brand-start outline-none transition-all text-[#1E293B]"
              />
              <button
                onClick={() => setShowPassword(!showPassword)}
                className="absolute right-4 top-1/2 -translate-y-1/2 text-[#94A3B8] hover:text-[#64748B]"
              >
                <Eye className="w-5 h-5" />
              </button>
            </div>
          </div>

          <button className="w-full btn-brand py-4 rounded-xl font-bold flex items-center justify-center gap-2 transition-all">
            Sign in
            <ArrowRight className="w-5 h-5" />
          </button>

          <div className="text-center">
            <span className="text-primary hover:underline font-semibold text-sm cursor-pointer block mt-2">
              Forgot your password?
            </span>
          </div>
        </div>

        <div className="mt-8 pt-8 border-t border-[#F1F5F9] text-center">
          <p className="text-[#64748B] text-sm">
            Don't have an account? {' '}
            <span
              onClick={() => navigate('/signup')}
              className="text-brand-start font-black cursor-pointer hover:underline"
            >
              Sign up
            </span>
          </p>
        </div>

      </div>
    </div>
  );
};

export default LoginPage;
