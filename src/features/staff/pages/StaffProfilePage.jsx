import React, { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { ArrowLeft, User, Phone, Mail, MapPin, Briefcase, Calendar, ShieldCheck, FileText, CheckCircle2, ShieldOff, Edit, ShieldAlert } from 'lucide-react';
import { getStaffById } from '../mockStaffStore';

const StaffProfilePage = () => {
    const { id } = useParams();
    const navigate = useNavigate();
    const [staff, setStaff] = useState(null);

    useEffect(() => {
        const data = getStaffById(id);
        if (data) setStaff(data);
    }, [id]);

    if (!staff) return <div className="p-10 text-center font-bold text-slate-500">Loading profile...</div>;

    return (
        <div className="min-h-screen bg-[#F8FAFC]">
            <header className="h-20 bg-white border-b border-[#E2E8F0] px-8 flex items-center justify-between sticky top-0 z-20">
                <div className="flex items-center gap-4">
                    <button onClick={() => navigate('/staff')} className="text-[#64748B] hover:text-brand-start transition-colors">
                        <ArrowLeft size={20} />
                    </button>
                    <div className="h-6 w-[1px] bg-slate-200"></div>
                    <h1 className="text-xl font-black text-[#1E293B] tracking-tight">Staff Profile</h1>
                </div>
                <div className="flex items-center gap-4">
                    <button 
                        onClick={() => navigate(`/staff/documents/${id}`)}
                        className="bg-slate-100 hover:bg-slate-200 text-slate-700 py-2 px-5 rounded-lg font-bold text-sm tracking-wide transition-all flex items-center gap-2"
                    >
                        <FileText size={16} /> View Documents
                    </button>
                    <button 
                        onClick={() => navigate(`/staff/edit/${id}`)}
                        className="btn-brand py-2 px-6 rounded-lg font-bold text-sm tracking-wide flex items-center gap-2 shadow-lg shadow-brand-start/20 transition-all text-white"
                    >
                        <Edit size={16} /> Edit Profile
                    </button>
                </div>
            </header>

            <div className="max-w-[1200px] mx-auto py-10 px-6">
                
                {/* Header Card */}
                <div className="bg-white rounded-[40px] border border-[#E2E8F0] shadow-sm p-10 mb-8 flex flex-col md:flex-row items-center md:items-start gap-8">
                    <div className="w-32 h-32 rounded-full bg-brand-start/10 text-brand-start flex items-center justify-center font-black text-4xl shadow-inner border-[6px] border-white ring-1 ring-slate-100">
                        {staff.name.substring(0, 2).toUpperCase()}
                    </div>
                    <div className="flex-grow text-center md:text-left">
                        <div className="flex flex-col md:flex-row md:items-center gap-4 mb-2">
                            <h1 className="text-4xl font-black text-[#1E293B] tracking-tight">{staff.name}</h1>
                            <span className="bg-brand-start/10 text-brand-start px-4 py-1 rounded-full text-xs font-black uppercase tracking-widest self-center md:self-auto">{staff.role}</span>
                        </div>
                        <p className="text-[#64748B] font-medium text-lg mb-6">{staff.department} Department • ID: {staff.id}</p>
                        
                        <div className="flex flex-wrap items-center justify-center md:justify-start gap-6">
                            <div className="flex items-center gap-2 text-[#475569] font-bold text-sm"><Phone size={16} className="text-[#94A3B8]" />{staff.mobile}</div>
                            <div className="flex items-center gap-2 text-[#475569] font-bold text-sm"><Mail size={16} className="text-[#94A3B8]" />{staff.email}</div>
                            <div className="flex items-center gap-2 text-[#475569] font-bold text-sm"><Calendar size={16} className="text-[#94A3B8]" />Joined {staff.joinDate || 'N/A'}</div>
                        </div>
                    </div>
                    <div className="flex flex-col gap-3 min-w-[200px]">
                        <div className={`p-4 rounded-2xl flex items-center gap-4 border ${staff.status === 'Active' ? 'bg-emerald-50 border-emerald-100' : 'bg-rose-50 border-rose-100'}`}>
                            <div className={`w-10 h-10 rounded-xl flex items-center justify-center ${staff.status === 'Active' ? 'bg-emerald-100/50 text-emerald-600' : 'bg-rose-100/50 text-rose-600'}`}>
                                {staff.status === 'Active' ? <CheckCircle2 size={20} /> : <ShieldAlert size={20} />}
                            </div>
                            <div>
                                <p className="text-[10px] font-black uppercase tracking-widest text-[#94A3B8]">Account Status</p>
                                <p className={`text-sm font-bold ${staff.status === 'Active' ? 'text-emerald-700' : 'text-rose-700'}`}>{staff.status}</p>
                            </div>
                        </div>
                        <div className={`p-4 rounded-2xl flex items-center gap-4 border ${staff.verificationStatus === 'Verified' ? 'bg-blue-50 border-blue-100' : 'bg-amber-50 border-amber-100'}`}>
                            <div className={`w-10 h-10 rounded-xl flex items-center justify-center ${staff.verificationStatus === 'Verified' ? 'bg-blue-100/50 text-blue-600' : 'bg-amber-100/50 text-amber-600'}`}>
                                {staff.verificationStatus === 'Verified' ? <ShieldCheck size={20} /> : <ShieldOff size={20} />}
                            </div>
                            <div>
                                <p className="text-[10px] font-black uppercase tracking-widest text-[#94A3B8]">KYC Status</p>
                                <p className={`text-sm font-bold ${staff.verificationStatus === 'Verified' ? 'text-blue-700' : 'text-amber-700'}`}>{staff.verificationStatus}</p>
                            </div>
                        </div>
                    </div>
                </div>

                {/* Details Grid */}
                <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
                    
                    {/* Security & Access */}
                    <div className="lg:col-span-1 space-y-8">
                        <div className="bg-white rounded-[32px] border border-[#E2E8F0] shadow-sm p-8">
                            <h3 className="text-lg font-black text-[#1E293B] mb-6 flex items-center gap-2 tracking-tight">
                                <ShieldCheck className="text-brand-start" /> Access Control
                            </h3>
                            <div className="space-y-5">
                                <div>
                                    <p className="text-[10px] font-black uppercase tracking-widest text-[#94A3B8] mb-1">System Username</p>
                                    <p className="font-bold text-[#1E293B]">{staff.username}</p>
                                </div>
                                <div>
                                    <p className="text-[10px] font-black uppercase tracking-widest text-[#94A3B8] mb-1">Login Permission</p>
                                    {staff.loginAccess ? (
                                        <span className="bg-emerald-100 text-emerald-700 px-3 py-1 rounded-md text-xs font-bold inline-block">Granted</span>
                                    ) : (
                                        <span className="bg-rose-100 text-rose-700 px-3 py-1 rounded-md text-xs font-bold inline-block">Revoked</span>
                                    )}
                                </div>
                                <div className="pt-4 border-t border-slate-100">
                                    <button className="w-full py-2.5 rounded-xl border border-slate-200 text-[#475569] font-bold text-xs hover:bg-slate-50 transition-colors">
                                        Send Password Reset Link
                                    </button>
                                </div>
                            </div>
                        </div>
                    </div>

                    {/* Role specific info */}
                    <div className="lg:col-span-2">
                        <div className="bg-white rounded-[32px] border border-[#E2E8F0] shadow-sm p-8 h-full">
                            <h3 className="text-lg font-black text-[#1E293B] mb-6 tracking-tight">Professional Information</h3>
                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-y-6 gap-x-8">
                                <InfoItem label="Department" value={staff.department || 'General'} />
                                <InfoItem label="Role" value={staff.role} />
                                {staff.role === 'Doctor' && (
                                    <>
                                        <InfoItem label="Specialization" value={staff.specialization || "General Medicine"} />
                                        <InfoItem label="Experience" value={staff.experience || "10 Years"} />
                                        <InfoItem label="Medical Reg No" value={staff.medicalRegNo || "MCI-192837"} />
                                        <InfoItem label="Consultation Fee" value={`₹${staff.consultationFee || 500}`} />
                                    </>
                                )}
                                {staff.role === 'Admin' && (
                                    <>
                                        <InfoItem label="Admin Level" value={staff.adminLevel || "Super Admin"} />
                                    </>
                                )}
                            </div>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
};

const InfoItem = ({ label, value }) => (
    <div>
        <p className="text-[10px] font-black uppercase tracking-widest text-[#94A3B8] mb-1.5">{label}</p>
        <p className="font-bold text-[#1E293B] text-sm">{value}</p>
    </div>
);

export default StaffProfilePage;
