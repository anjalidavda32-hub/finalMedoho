import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { User, Building2, CheckCircle2, Circle, ArrowRight } from 'lucide-react';
import Medoho from '../../assets/Medoho.png';

const AccountTypePage = () => {
  const navigate = useNavigate();
  const [selectedType, setSelectedType] = useState('doctor');

  return (
    <div className="min-h-screen bg-[#F8FAFC] flex flex-col items-center p-4">

      {/* Top Header Bar */}
      <div className="w-full max-w-7xl flex flex-col md:flex-row items-center justify-between py-6 gap-6">
        <div className="flex-shrink-0">
          <img src={Medoho} alt="Medoho Logo" className="h-12 w-auto cursor-pointer" onClick={() => navigate('/')} />
        </div>

        {/* Progress Stepper */}
        <div className="flex items-center gap-3 w-full max-w-md px-4">
          <div className="h-2 flex-1 bg-brand-start rounded-full shadow-sm shadow-brand-start/20"></div>
          <div className="h-2 flex-1 bg-slate-200 rounded-full"></div>
          <div className="h-2 flex-1 bg-slate-200 rounded-full"></div>
        </div>

        <div className="w-48 hidden md:block"></div> {/* Spacer for symmetry */}
      </div>

      {/* Main Content Card */}
      <div className="w-full max-w-2xl mt-8 bg-white rounded-[32px] shadow-2xl border border-[#E2E8F0] overflow-hidden">
        <div className="p-8 md:p-12">

          <div className="mb-10">
            <h1 className="text-3xl font-extrabold text-[#1E293B] mb-2">Select Account Type</h1>
            <p className="text-[#64748B] font-medium leading-relaxed">
              Are you an individual doctor or representing a hospital/clinic?
            </p>
          </div>

          <div className="space-y-4 mb-10">

            {/* Individual Doctor Card */}
            <div
              onClick={() => setSelectedType('doctor')}
              className={`relative flex items-center p-6 rounded-2xl border-2 transition-all cursor-pointer group ${selectedType === 'doctor'
                  ? 'border-brand-start bg-brand-start/[0.02] shadow-lg shadow-brand-start/5'
                  : 'border-slate-100 hover:border-slate-200 hover:bg-slate-50'
                }`}
            >
              <div className="mr-6">
                {selectedType === 'doctor'
                  ? <CheckCircle2 className="w-6 h-6 text-brand-start fill-brand-start/10" />
                  : <Circle className="w-6 h-6 text-slate-300" />
                }
              </div>
              <div className="bg-slate-50 p-3 rounded-xl mr-5 group-hover:scale-110 transition-transform">
                <User className={`w-6 h-6 ${selectedType === 'doctor' ? 'text-brand-start' : 'text-slate-400'}`} />
              </div>
              <div>
                <h3 className={`text-lg font-bold ${selectedType === 'doctor' ? 'text-[#1E293B]' : 'text-slate-500'}`}>
                  Individual Doctor
                </h3>
                <p className="text-sm text-slate-500 font-medium mt-0.5">
                  For independent practitioners offering personal consultations
                </p>
              </div>
            </div>

            {/* Hospital / Clinic Card */}
            <div
              onClick={() => setSelectedType('hospital')}
              className={`relative flex items-center p-6 rounded-2xl border-2 transition-all cursor-pointer group ${selectedType === 'hospital'
                  ? 'border-brand-start bg-brand-start/[0.02] shadow-lg shadow-brand-start/5'
                  : 'border-slate-100 hover:border-slate-200 hover:bg-slate-50'
                }`}
            >
              <div className="mr-6">
                {selectedType === 'hospital'
                  ? <CheckCircle2 className="w-6 h-6 text-brand-start fill-brand-start/10" />
                  : <Circle className="w-6 h-6 text-slate-300" />
                }
              </div>
              <div className="bg-slate-50 p-3 rounded-xl mr-5 group-hover:scale-110 transition-transform">
                <Building2 className={`w-6 h-6 ${selectedType === 'hospital' ? 'text-brand-start' : 'text-slate-400'}`} />
              </div>
              <div>
                <h3 className={`text-lg font-bold ${selectedType === 'hospital' ? 'text-[#1E293B]' : 'text-slate-500'}`}>
                  Hospital / Clinic
                </h3>
                <p className="text-sm text-slate-500 font-medium mt-0.5">
                  For healthcare facilities with multiple doctors and staff
                </p>
              </div>
            </div>

          </div>

          <button
            className="w-full btn-brand py-4 rounded-2xl font-bold text-lg shadow-xl shadow-brand-start/20 transition-all flex items-center justify-center gap-2"
            onClick={() => navigate('/details', { state: { accountType: selectedType } })}
          >
            Continue
            <ArrowRight className="w-5 h-5" />
          </button>

        </div>
      </div>

    </div>
  );
};

export default AccountTypePage;
