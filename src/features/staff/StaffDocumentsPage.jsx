import React, { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { ArrowLeft, FileText, UploadCloud, ShieldCheck, CheckCircle2 } from 'lucide-react';
import { getStaffById, updateStaff } from './mockStaffStore';

const StaffDocumentsPage = () => {
    const { id } = useParams();
    const navigate = useNavigate();
    const [staff, setStaff] = useState(null);

    useEffect(() => {
        const data = getStaffById(id);
        if (data) setStaff(data);
    }, [id]);

    if (!staff) return <div className="p-10 text-center font-bold text-slate-500">Loading...</div>;

    const handleVerify = () => {
        updateStaff(id, { verificationStatus: 'Verified' });
        setStaff({ ...staff, verificationStatus: 'Verified' });
    };

    return (
        <div className="min-h-screen bg-[#F8FAFC]">
            <header className="h-20 bg-white border-b border-[#E2E8F0] px-8 flex items-center justify-between sticky top-0 z-20">
                <div className="flex items-center gap-4">
                    <button onClick={() => navigate(-1)} className="text-[#64748B] hover:text-brand-start transition-colors">
                        <ArrowLeft size={20} />
                    </button>
                    <div className="h-6 w-[1px] bg-slate-200"></div>
                    <h1 className="text-xl font-black text-[#1E293B] tracking-tight">Staff Documents</h1>
                </div>
            </header>

            <div className="max-w-[1200px] mx-auto py-10 px-6">
                <div className="flex items-center justify-between mb-8">
                    <div>
                        <h2 className="text-2xl font-black text-[#1E293B] mb-1 tracking-tight">KYC & Documents</h2>
                        <p className="text-[#64748B] text-sm font-medium">Manage uploaded documents for {staff.name} ({staff.role})</p>
                    </div>
                    {staff.verificationStatus === 'Verified' ? (
                        <button
                            type="button"
                            title="Verified: all required documents are approved"
                            className="py-2.5 px-6 rounded-xl text-sm font-black text-emerald-700 bg-emerald-50 border border-emerald-200 flex items-center gap-2 shadow-sm cursor-default"
                        >
                            <CheckCircle2 size={16} /> Verified Documents
                        </button>
                    ) : (
                        <button
                            type="button"
                            onClick={handleVerify}
                            title="Click to verify all uploaded documents"
                            className="btn-brand py-2.5 px-6 rounded-xl text-sm font-black text-white flex items-center gap-2 shadow-lg shadow-brand-start/20 hover:scale-105 transition-all"
                        >
                            <ShieldCheck size={16} /> Mark as Verified
                        </button>
                    )}
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-6">
                    <DocumentCard title="Aadhaar Card" status="Uploaded" />
                    <DocumentCard title="PAN Card" status="Missing" />
                    <DocumentCard title="Passport Photo" status="Uploaded" />
                    {staff.role === 'Doctor' && <DocumentCard title="Medical License" status="Uploaded" />}
                    {staff.role === 'Doctor' && <DocumentCard title="Degree Certificate" status="Uploaded" />}
                    {staff.role === 'Nurse' && <DocumentCard title="Nursing Reg Certificate" status="Missing" />}
                </div>
            </div>
        </div>
    );
};

const DocumentCard = ({ title, status }) => (
    <div className={`rounded-3xl border p-6 flex flex-col justify-between min-h-[220px] transition-all group cursor-pointer ${status === 'Uploaded' ? 'bg-white border-[#E2E8F0] hover:border-brand-start hover:shadow-xl' : 'bg-slate-50 border-dashed border-slate-300 hover:border-brand-start/50'}`}>
        <div>
            <div className={`w-12 h-12 rounded-xl flex items-center justify-center mb-4 ${status === 'Uploaded' ? 'bg-brand-start/10 text-brand-start' : 'bg-slate-200 text-slate-400'}`}>
                {status === 'Uploaded' ? <FileText size={24} /> : <UploadCloud size={24} />}
            </div>
            <h3 className="text-[15px] font-black text-[#1E293B] mb-2 leading-tight">{title}</h3>
            {status === 'Uploaded' ? (
                <span className="inline-flex items-center gap-1 bg-emerald-50 text-emerald-600 text-[10px] font-black uppercase tracking-widest px-2.5 py-1 rounded-md">
                    <CheckCircle2 size={12} /> Accepted
                </span>
            ) : (
                <span className="inline-flex items-center gap-1 bg-amber-50 text-amber-600 text-[10px] font-black uppercase tracking-widest px-2.5 py-1 rounded-md">
                    Pending Upload
                </span>
            )}
        </div>
        {status === 'Uploaded' ? (
            <div className="mt-6 text-brand-start text-xs font-bold flex items-center justify-between">
                <span className="opacity-0 group-hover:opacity-100 transition-opacity">View Document &rarr;</span>
                <span className="text-emerald-600 opacity-0 group-hover:opacity-100 transition-opacity">Verified</span>
            </div>
        ) : (
            <div className="mt-6 text-[#64748B] text-xs font-bold group-hover:text-brand-start transition-colors">Click to Upload</div>
        )}
    </div>
);

export default StaffDocumentsPage;
