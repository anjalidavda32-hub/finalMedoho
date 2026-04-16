import React, { useState } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { ArrowLeft, ArrowRight, Upload, FileText, CheckCircle2 } from 'lucide-react';
import MedohoLogo from '../../assets/Medoho.png';

const DoctorDetailsPage = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const accountType = location.state?.accountType || 'doctor'; // Default to doctor if state is missing

  const [fileName, setFileName] = useState("");

  const specializations = [
    "General Physician", "Dentist", "Cardiologist", "Neurologist",
    "Orthopedic", "Pediatrician", "Gynecologist", "Dermatologist"
  ];

  const handleFileUpload = (e) => {
    if (e.target.files && e.target.files[0]) {
      setFileName(e.target.files[0].name);
    }
  };

  return (
    <div className="min-h-screen bg-[#F8FAFC] flex flex-col items-center p-4">

      {/* Top Header Bar */}
      <div className="w-full max-w-7xl flex flex-col md:flex-row items-center justify-between py-6 gap-6">
        <div className="flex-shrink-0">
          <img src={MedohoLogo} alt="Medoho Logo" className="h-12 w-auto cursor-pointer" onClick={() => navigate('/')} />
        </div>

        {/* Progress Stepper - Step 2 */}
        <div className="flex items-center gap-3 w-full max-w-md px-4">
          <div className="h-2 flex-1 bg-brand-start rounded-full shadow-sm shadow-brand-start/20"></div>
          <div className="h-2 flex-1 bg-brand-start rounded-full shadow-sm shadow-brand-start/20"></div>
          <div className="h-2 flex-1 bg-slate-200 rounded-full"></div>
        </div>

        <div className="w-48 hidden md:block"></div>
      </div>

      {/* Main Content Card */}
      <div className="w-full max-w-2xl mt-8 bg-white rounded-[32px] shadow-2xl border border-[#E2E8F0] overflow-hidden">
        <div className="p-8 md:p-12">

          <div className="mb-10">
            <h1 className="text-3xl font-extrabold text-[#1E293B] mb-2">
              {accountType === 'doctor' ? 'Doctor Details' : 'Hospital Details'}
            </h1>
            <p className="text-[#64748B] font-medium leading-relaxed">
              Provide your professional information for verification
            </p>
          </div>

          <div className="space-y-6">

            {/* --- CONDITIONAL FIELDS --- */}
            {accountType === 'doctor' ? (
              <>
                {/* Doctor Fields */}
                <div className="flex flex-col">
                  <label className="text-sm font-bold text-[#1E293B] mb-2 ml-1">Specialization</label>
                  <select className="w-full px-4 py-3.5 rounded-xl bg-[#F3F5F9] border-none focus:ring-2 focus:ring-brand-start/20 outline-none transition-all text-[#1E293B] font-medium appearance-none">
                    <option value="">Select specialization</option>
                    {specializations.map(spec => <option key={spec} value={spec}>{spec}</option>)}
                  </select>
                </div>

                <div className="flex flex-col">
                  <label className="text-sm font-bold text-[#1E293B] mb-2 ml-1">Aadhaar Card Number</label>
                  <input type="text" placeholder="XXXX XXXX XXXX" className="w-full px-4 py-3.5 rounded-xl bg-[#F3F5F9] border-none focus:ring-2 focus:ring-brand-start/20 outline-none transition-all text-[#1E293B] font-medium" />
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="flex flex-col">
                    <label className="text-sm font-bold text-[#1E293B] mb-2 ml-1">Medical Registration Number</label>
                    <input type="text" placeholder="Enter registration number" className="w-full px-4 py-3.5 rounded-xl bg-[#F3F5F9] border-none focus:ring-2 focus:ring-brand-start/20 outline-none transition-all text-[#1E293B] font-medium" />
                  </div>

                  <div className="flex flex-col">
                    <label className="text-sm font-bold text-[#1E293B] mb-2 ml-1">License Number</label>
                    <input type="text" placeholder="Enter license number" className="w-full px-4 py-3.5 rounded-xl bg-[#F3F5F9] border-none focus:ring-2 focus:ring-brand-start/20 outline-none transition-all text-[#1E293B] font-medium" />
                  </div>
                </div>

                {/* Upload Section (Doctor) */}
                <div className="pt-4">
                  <label className="text-sm font-bold text-[#1E293B] mb-3 ml-1 block text-brand-gradient flex items-center gap-2">
                    <FileText className="w-4 h-4 text-brand-start shadow-sm" />
                    Upload Registration Certificate
                  </label>
                  <div className="relative group">
                    <input type="file" onChange={handleFileUpload} className="absolute inset-0 w-full h-full opacity-0 cursor-pointer z-10" />
                    <div className="border-2 border-dashed border-slate-200 group-hover:border-brand-start group-hover:bg-brand-start/[0.01] rounded-2xl p-8 flex flex-col items-center justify-center transition-all">
                      <div className="bg-brand-start/10 p-3 rounded-full mb-3 shadow-md shadow-brand-start/5 group-hover:scale-110 transition-transform">
                        <Upload className="w-6 h-6 text-brand-start" />
                      </div>
                      <p className="text-slate-500 font-bold text-sm mb-1">{fileName || "Click to upload or drag & drop"}</p>
                      <p className="text-slate-400 text-xs uppercase font-black tracking-widest">PDF, JPG, PNG (Max 5MB)</p>
                    </div>
                  </div>
                </div>
              </>
            ) : (
              <>
                {/* Hospital Fields */}
                <div className="flex flex-col">
                  <label className="text-sm font-bold text-[#1E293B] mb-2 ml-1">Hospital / Clinic Name</label>
                  <input type="text" placeholder="Enter hospital name" className="w-full px-4 py-3.5 rounded-xl bg-[#F3F5F9] border-none focus:ring-2 focus:ring-brand-start/20 outline-none transition-all text-[#1E293B] font-medium" />
                </div>

                <div className="flex flex-col">
                  <label className="text-sm font-bold text-[#1E293B] mb-2 ml-1">Address</label>
                  <textarea placeholder="Full address" rows="3" className="w-full px-4 py-3.5 rounded-xl bg-[#F3F5F9] border-none focus:ring-2 focus:ring-brand-start/20 outline-none transition-all text-[#1E293B] font-medium resize-none" />
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="flex flex-col">
                    <label className="text-sm font-bold text-[#1E293B] mb-2 ml-1">Registration Number</label>
                    <input type="text" placeholder="Hospital registration number" className="w-full px-4 py-3.5 rounded-xl bg-[#F3F5F9] border-none focus:ring-2 focus:ring-brand-start/20 outline-none transition-all text-[#1E293B] font-medium" />
                  </div>

                  <div className="flex flex-col">
                    <label className="text-sm font-bold text-[#1E293B] mb-2 ml-1">License Certificate Number</label>
                    <input type="text" placeholder="License certificate number" className="w-full px-4 py-3.5 rounded-xl bg-[#F3F5F9] border-none focus:ring-2 focus:ring-brand-start/20 outline-none transition-all text-[#1E293B] font-medium" />
                  </div>
                </div>

                {/* Upload Section (Hospital) */}
                <div className="pt-4 grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="flex flex-col">
                    <label className="text-xs font-black uppercase tracking-widest text-[#64748B] mb-3 ml-1 block flex items-center gap-2">
                      Registration Certificate
                    </label>
                    <div className="relative group">
                      <input type="file" className="absolute inset-0 w-full h-full opacity-0 cursor-pointer z-10" />
                      <div className="border border-dashed border-slate-200 group-hover:border-brand-start group-hover:bg-brand-start/[0.01] rounded-2xl p-6 flex flex-col items-center transition-all bg-white shadow-sm shadow-slate-100">
                        <Upload className="w-5 h-5 text-brand-start mb-2" />
                        <p className="text-[10px] text-slate-500 font-bold uppercase tracking-wider">Upload PDF/JPG</p>
                      </div>
                    </div>
                  </div>
                  <div className="flex flex-col">
                    <label className="text-xs font-black uppercase tracking-widest text-[#64748B] mb-3 ml-1 block flex items-center gap-2">
                      Clinic Operation License
                    </label>
                    <div className="relative group">
                      <input type="file" className="absolute inset-0 w-full h-full opacity-0 cursor-pointer z-10" />
                      <div className="border border-dashed border-slate-200 group-hover:border-brand-start group-hover:bg-brand-start/[0.01] rounded-2xl p-6 flex flex-col items-center transition-all bg-white shadow-sm shadow-slate-100">
                        <Upload className="w-5 h-5 text-brand-start mb-2" />
                        <p className="text-[10px] text-slate-500 font-bold uppercase tracking-wider">Upload PDF/JPG</p>
                      </div>
                    </div>
                  </div>
                </div>
              </>
            )}

          </div>

          <div className="flex items-center gap-4 mt-12 pt-8 border-t border-slate-100">
            <button
              onClick={() => navigate('/account-type')}
              className="flex-1 px-8 py-4 bg-white border border-[#E2E8F0] hover:bg-slate-50 text-[#1E293B] font-bold rounded-2xl transition-all flex items-center justify-center gap-2"
            >
              <ArrowLeft className="w-5 h-5" />
              Back
            </button>
            <button
              className="flex-[2] btn-brand py-4 px-8 rounded-2xl font-bold text-lg shadow-xl shadow-brand-start/20 transition-all flex items-center justify-center gap-2"
            >
              Continue
              <ArrowRight className="w-5 h-5" />
            </button>
          </div>

        </div>
      </div>

    </div>
  );
};

export default DoctorDetailsPage;
