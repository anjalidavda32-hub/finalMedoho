import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Heart, ArrowLeft, Eye, ArrowRight } from 'lucide-react';
import Medoho from '../../assets/Medoho.png';

const SignupPage = () => {
  const navigate = useNavigate();
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [fullName, setFullName] = useState('');

  const handleCreate = () => {
    try {
      localStorage.setItem('currentUser', JSON.stringify({ fullName: fullName.trim(), role: 'Super Admin' }));
      localStorage.setItem('isActivated', 'true');
    } catch {
      // ignore storage errors
    }
    navigate('/dashboard/superadmindashboard');
  };

  return (
    <div className="min-h-screen bg-[#F8FAFC] flex items-center justify-center p-4 py-8">
      <div className="bg-white rounded-3xl shadow-2xl border border-[#E2E8F0] w-full max-w-2xl p-6 md:p-10">

        {/* Back Button */}
        <button
          onClick={() => navigate('/')}
          className="flex items-center gap-2 text-[#1E293B] hover:text-primary transition-colors mb-8 font-semibold text-sm group"
        >
          <ArrowLeft className="w-4 h-4 group-hover:-translate-x-1 transition-transform" />
          Back to Home
        </button>

        {/* Header Section */}
        <div className="flex flex-col mb-10">
          <div className="flex items-center gap-4">
            <div className="flex items-center justify-center">
              <img src={Medoho} alt="Medoho Logo" className="h-15 w-auto cursor-pointer" onClick={() => navigate('/')} />
            </div>
            <h1 className="text-3xl md:text-4xl font-extrabold text-brand-gradient tracking-tight">
              Create Your Account
            </h1>
          </div>
          <p className="text-[#64748B] font-medium ml-1">
            Join Medoho and start earning with video consultations
          </p>
        </div>

        {/* Form Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-x-6 gap-y-5">

          {/* Row 1 */}
          <div className="flex flex-col">
            <label className="text-[13px] font-bold text-[#1E293B] mb-1.5 ml-1">Full Name *</label>
            <input
              type="text"
              placeholder="Dr. John Doe"
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              className="w-full px-4 py-3.5 rounded-xl bg-[#F3F5F9] border-none focus:ring-2 focus:ring-brand-start/20 outline-none transition-all text-[#1E293B] font-medium"
            />
          </div>

          <div className="flex flex-col">
            <label className="text-[13px] font-bold text-[#1E293B] mb-1.5 ml-1">Email Address *</label>
            <input
              type="email"
              placeholder="john@example.com"
              className="w-full px-4 py-3.5 rounded-xl bg-[#F3F5F9] border-none focus:ring-2 focus:ring-brand-start/20 outline-none transition-all text-[#1E293B] font-medium"
            />
          </div>

          {/* Row 2 */}
          <div className="flex flex-col">
            <label className="text-[13px] font-bold text-[#1E293B] mb-1.5 ml-1">Mobile Number *</label>
            <input
              type="tel"
              placeholder="+91 9876543210"
              className="w-full px-4 py-3.5 rounded-xl bg-[#F3F5F9] border-none focus:ring-2 focus:ring-brand-start/20 outline-none transition-all text-[#1E293B] font-medium"
            />
          </div>

          <div className="flex flex-col">
            <label className="text-[13px] font-bold text-[#1E293B] mb-1.5 ml-1">Gender *</label>
            <div className="relative">
              <select className="w-full px-4 py-3.5 rounded-xl bg-[#F3F5F9] border-none focus:ring-2 focus:ring-brand-start/20 outline-none transition-all text-[#1E293B] appearance-none font-medium">
                <option value="">Select gender</option>
                <option value="male">Male</option>
                <option value="female">Female</option>
                <option value="other">Other</option>
              </select>
              <div className="absolute right-4 top-1/2 -translate-y-1/2 pointer-events-none opacity-40">
                <ArrowRight className="w-4 h-4 rotate-90" />
              </div>
            </div>
          </div>

          {/* Row 3 */}
          <div className="flex flex-col">
            <label className="text-[13px] font-bold text-[#1E293B] mb-1.5 ml-1">Age *</label>
            <input
              type="number"
              placeholder="35"
              className="w-full px-4 py-3.5 rounded-xl bg-[#F3F5F9] border-none focus:ring-2 focus:ring-brand-start/20 outline-none transition-all text-[#1E293B] font-medium"
            />
          </div>

          <div className="flex flex-col">
            <label className="text-[13px] font-bold text-[#1E293B] mb-1.5 ml-1">Password *</label>
            <div className="relative">
              <input
                type={showPassword ? 'text' : 'password'}
                placeholder="........"
                className="w-full px-4 py-3.5 rounded-xl bg-[#F3F5F9] border-none focus:ring-2 focus:ring-brand-start/20 outline-none transition-all text-[#1E293B] font-medium"
              />
              <button
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                className="absolute right-4 top-1/2 -translate-y-1/2 text-[#94A3B8] hover:text-primary"
              >
                <Eye className="w-5 h-5" />
              </button>
            </div>
          </div>

          {/* Full Width Row */}
          <div className="md:col-span-2 flex flex-col">
            <label className="text-[13px] font-bold text-[#1E293B] mb-1.5 ml-1">Confirm Password *</label>
            <div className="relative">
              <input
                type={showConfirmPassword ? 'text' : 'password'}
                placeholder="........"
                className="w-full px-4 py-3.5 rounded-xl bg-[#F3F5F9] border-none focus:ring-2 focus:ring-brand-start/20 outline-none transition-all text-[#1E293B] font-medium"
              />
              <button
                type="button"
                onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                className="absolute right-4 top-1/2 -translate-y-1/2 text-[#94A3B8] hover:text-primary"
              >
                <Eye className="w-5 h-5" />
              </button>
            </div>
          </div>

          <div className="md:col-span-2 pt-6">
            <button
              onClick={handleCreate}
              className="w-full btn-brand py-4 rounded-xl cursor-pointer font-bold text-lg shadow-xl hover:shadow-brand-start/30 transition-all flex items-center justify-center gap-3"
            >
              Create Account
            </button>
          </div>
        </div>

        <div className="mt-8 text-center">
          <p className="text-[#64748B] text-[15px] font-medium">
            Already have an account? {' '}
            <span
              onClick={() => navigate('/login')}
              className="text-primary font-bold cursor-pointer hover:underline ml-1"
            >
              Login here
            </span>
          </p>
        </div>

      </div>
    </div>
  );
};

export default SignupPage;

