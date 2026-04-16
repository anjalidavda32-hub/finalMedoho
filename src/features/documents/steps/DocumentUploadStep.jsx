import React, { useState } from 'react';
import { FileUp, X, CheckCircle2, ShieldCheck, FileText, ArrowLeft } from 'lucide-react';

const FileUploadZone = ({ id, label, type, currentFile, onFileChange, onRemove }) => (
    <div className="group">
        <label className="block text-sm font-bold text-[#1E293B] mb-3">{label} *</label>
        {!currentFile ? (
            <label className="flex flex-col items-center justify-center w-full h-44 bg-[#F8FAFC] border-2 border-dashed border-[#E2E8F0] rounded-[24px] cursor-pointer hover:bg-brand-start/5 hover:border-brand-start/20 transition-all group/zone relative overflow-hidden">
                <div className="flex flex-col items-center justify-center pt-5 pb-6">
                    <div className="p-3 bg-white rounded-2xl shadow-sm mb-3 group-hover/zone:scale-110 transition-transform">
                        <FileUp className="text-brand-start" size={24} />
                    </div>
                    <p className="mb-1 text-sm text-[#1E293B] font-bold">Click to upload or drag and drop</p>
                    <p className="text-xs text-[#94A3B8] font-medium">PDF, JPG or PNG (max. 10MB)</p>
                </div>
                <input id={id} type="file" className="hidden" accept=".pdf,.jpg,.png" onChange={(e) => onFileChange(e, type)} />
            </label>
        ) : (
            <div className="flex items-center justify-between p-5 bg-emerald-50 border border-emerald-100 rounded-[24px] animate-in zoom-in-95 duration-300">
                <div className="flex items-center gap-4">
                    <div className="p-3 bg-white rounded-2xl shadow-sm text-emerald-500">
                        <FileText size={24} />
                    </div>
                    <div>
                        <p className="text-sm font-bold text-[#1E293B] truncate max-w-[200px]">{currentFile.name}</p>
                        <p className="text-[11px] font-black text-emerald-600 uppercase tracking-widest">Ready to upload</p>
                    </div>
                </div>
                <button
                    onClick={() => onRemove(type)}
                    className="p-2 hover:bg-emerald-100 rounded-xl transition-colors text-emerald-600"
                >
                    <X size={20} />
                </button>
            </div>
        )}
    </div>
);

const DocumentUploadStep = ({ onNext, onBack }) => {
    const [files, setFiles] = useState({
        registration: null,
        identity: null
    });

    const [agreements, setAgreements] = useState({
        terms: false,
        recurring: false
    });

    const handleFileChange = (e, type) => {
        const file = e.target.files[0];
        if (file) {
            setFiles(prev => ({ ...prev, [type]: file }));
        }
    };

    const removeFile = (type) => {
        setFiles(prev => ({ ...prev, [type]: null }));
    };

    const toggleAgreement = (type) => {
        setAgreements(prev => ({ ...prev, [type]: !prev[type] }));
    };



    const isStepComplete = agreements.terms && agreements.recurring;

    return (
        <div className="animate-in fade-in slide-in-from-right-4 duration-500">
            <div className="mb-8">
                <h2 className="text-2xl font-black text-[#1E293B] mb-2">KYC Documentation</h2>
                <p className="text-[#64748B] font-medium text-sm">Medoho requires clinical validation to protect patient privacy.</p>
            </div>

            <div className="space-y-8">
                <FileUploadZone
                    id="registration-upload"
                    label="Hospital Registration Certificate"
                    type="registration"
                    currentFile={files.registration}
                    onFileChange={handleFileChange}
                    onRemove={removeFile}
                />

                <FileUploadZone
                    id="identity-upload"
                    label="Director's Identity Proof (PAN / Aadhar)"
                    type="identity"
                    currentFile={files.identity}
                    onFileChange={handleFileChange}
                    onRemove={removeFile}
                />

                <div className="space-y-4 pt-4 border-t border-slate-100">
                    <label className="flex items-start gap-3 cursor-pointer group">
                        <div 
                            onClick={() => toggleAgreement('terms')}
                            className={`mt-1 h-5 w-5 rounded border transition-all flex items-center justify-center ${agreements.terms ? 'bg-brand-start border-brand-start' : 'bg-white border-slate-300 group-hover:border-brand-start'}`}
                        >
                            {agreements.terms && <CheckCircle2 size={14} className="text-white" />}
                        </div>
                        <span className="text-sm font-medium text-[#64748B] select-none">
                            I agree to the <span className="text-[#1E293B] font-bold hover:underline">Terms & Conditions</span> and <span className="text-[#1E293B] font-bold hover:underline">Subscription Policy</span>
                        </span>
                    </label>

                    <label className="flex items-start gap-3 cursor-pointer group">
                        <div 
                            onClick={() => toggleAgreement('recurring')}
                            className={`mt-1 h-5 w-5 rounded border transition-all flex items-center justify-center ${agreements.recurring ? 'bg-brand-start border-brand-start' : 'bg-white border-slate-300 group-hover:border-brand-start'}`}
                        >
                            {agreements.recurring && <CheckCircle2 size={14} className="text-white" />}
                        </div>
                        <span className="text-sm font-medium text-[#64748B] select-none">
                            I understand this is a recurring subscription plan and I can manage it from the settings
                        </span>
                    </label>
                </div>

                <div className="flex items-center gap-4 p-5 bg-brand-start/[0.03] border border-brand-start/10 rounded-2xl">
                    <ShieldCheck className="text-brand-start shrink-0" size={24} />
                    <p className="text-xs text-[#64748B] font-medium leading-relaxed">
                        Your documents are encrypted and only used for identity validation by our compliance team. All data is processed according to HIPAA guidelines.
                    </p>
                </div>
            </div>

            <div className="mt-10 flex items-center justify-between">
                <button
                    onClick={onBack}
                    className="flex items-center gap-2 text-[#64748B] hover:text-[#1E293B] font-bold text-sm transition-all py-2"
                >
                    <ArrowLeft size={16} />
                    Back
                </button>
                <button
                    onClick={onNext}
                    disabled={!isStepComplete}
                    className={`btn-brand py-4 px-10 rounded-xl font-black text-sm tracking-wide shadow-lg transition-all active:scale-95 text-white ${!isStepComplete ? 'opacity-40 cursor-not-allowed grayscale' : 'shadow-brand-start/30'}`}
                >
                    Confirm & Proceed &rarr;
                </button>
            </div>
        </div>
    );
};

export default DocumentUploadStep;
