import React, { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { ArrowLeft, User, Phone, Mail, MapPin, Briefcase, Calendar, ShieldCheck, FileText, CheckCircle2, ShieldOff, Edit, ShieldAlert } from 'lucide-react';
import { getStaffById } from './mockStaffStore';

const StaffProfilePage = () => {
    const { id } = useParams();
    const navigate = useNavigate();
    const [staff, setStaff] = useState(null);
    const [resetLinkMessage, setResetLinkMessage] = useState('');

    useEffect(() => {
        const data = getStaffById(id);
        if (data) setStaff(data);
    }, [id]);

    const handleSendPasswordResetLink = async () => {
        if (!staff) return;
        const baseUrl = window.location.origin;
        const resetToken = btoa(`${staff.id}:${Date.now()}`);
        const resetLink = `${baseUrl}/reset-password?staffId=${encodeURIComponent(staff.id)}&token=${encodeURIComponent(resetToken)}`;

        try {
            await navigator.clipboard.writeText(resetLink);
            setResetLinkMessage('Password reset link copied to clipboard.');
        } catch {
            setResetLinkMessage(`Reset link: ${resetLink}`);
        }

        window.setTimeout(() => {
            setResetLinkMessage('');
        }, 5000);
    };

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
                        onClick={() => navigate('/staff/add', { state: { editStaffId: id } })}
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
                            <div className="flex items-center gap-2 text-[#475569] font-bold text-sm"><Calendar size={16} className="text-[#94A3B8]" />Registered Date {staff.registeredDate || staff.joinDate || 'N/A'}</div>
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
                    <div className="lg:col-span-1 space-y-8">
                        <div className="bg-white rounded-[32px] border border-[#E2E8F0] shadow-sm p-8">
                            <h3 className="text-lg font-black text-[#1E293B] mb-6 tracking-tight">Personal Information</h3>
                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                                <InfoItem label="Department" value={staff.department || 'N/A'} />
                                <InfoItem label="Role" value={staff.role || 'N/A'} />
                                <InfoItem label="Gender" value={staff.gender || 'N/A'} />
                                <InfoItem label="Date of Birth" value={staff.dateOfBirth || 'N/A'} />
                                <InfoItem label="Age" value={staff.age || 'N/A'} />
                                <InfoItem label="Registered Date" value={staff.registeredDate || staff.joinDate || 'N/A'} />
                            </div>
                            <h4 className="text-sm font-black uppercase tracking-widest text-[#64748B] mt-7 mb-4">Professional Information</h4>
                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-y-6 gap-x-8">
                                {staff.role === 'Doctor' && (
                                    <>
                                        <InfoItem label="Doctor Level" value={staff.doctorLevel || 'N/A'} />
                                        <InfoItem label="Specialization" value={staff.specialization || 'N/A'} />
                                        <InfoItem label="Qualification" value={staff.qualification || 'N/A'} />
                                        <InfoItem label="Experience" value={staff.experience || 'N/A'} />
                                        <InfoItem label="Medical Reg No" value={staff.medicalRegNo || 'N/A'} />
                                        <InfoItem label="Consultation Date" value={staff.consultationDate || 'N/A'} />
                                    </>
                                )}
                                {staff.role === 'Admin' && <InfoItem label="Admin Level" value={staff.adminLevel || 'N/A'} />}
                                {staff.role === 'Nurse' && <InfoItem label="Nursing Reg No" value={staff.nursingRegNo || 'N/A'} />}
                                {(staff.role === 'Nurse' || staff.role === 'Ward Boy') && (
                                    <>
                                        <InfoItem label="Assigned Ward" value={staff.assignedWard || 'N/A'} />
                                        <InfoItem label="Supervisor Name" value={staff.supervisorName || 'N/A'} />
                                    </>
                                )}
                                {staff.role === 'Receptionist' && <InfoItem label="Desk Allocation" value={staff.deskAllocation || 'N/A'} />}
                            </div>
                        </div>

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
                                    <button
                                        type="button"
                                        onClick={handleSendPasswordResetLink}
                                        className="w-full py-2.5 rounded-xl border border-slate-200 text-[#475569] font-bold text-xs hover:bg-slate-50 transition-colors"
                                    >
                                        Send Password Reset Link
                                    </button>
                                    {resetLinkMessage && (
                                        <p className="mt-2 text-[11px] font-semibold text-emerald-600 break-all">
                                            {resetLinkMessage}
                                        </p>
                                    )}
                                </div>
                            </div>
                        </div>
                    </div>

                    <div className="lg:col-span-2">
                        <div className="bg-white rounded-[32px] border border-[#E2E8F0] shadow-sm p-8 h-full">
                            <div className="flex items-center justify-between gap-3 mb-6">
                                <h3 className="text-lg font-black text-[#1E293B] tracking-tight">Assigned Permissions</h3>
                                <span className="px-3 py-1.5 rounded-lg bg-[#ecfdf5] text-[#0f766e] text-xs font-black tracking-wide uppercase">
                                    {getPermissionBadges(staff.permissions).length} Active
                                </span>
                            </div>
                            {getPermissionBadges(staff.permissions).length > 0 ? (
                                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-8">
                                    {getPermissionGroups(staff.permissions).map((group) => (
                                        <div key={group.title} className="rounded-2xl border border-[#d9eaf0] bg-[#f8fcfe] p-4">
                                            <p className="text-xs font-black uppercase tracking-widest text-[#0f766e] mb-2">{group.title}</p>
                                            <div className="space-y-1.5">
                                                {group.items.map((item) => (
                                                    <p key={item} className="text-sm font-semibold text-[#12303d] leading-snug">
                                                        - {item}
                                                    </p>
                                                ))}
                                            </div>
                                        </div>
                                    ))}
                                </div>
                            ) : (
                                <div className="mb-8 rounded-2xl border border-dashed border-slate-300 bg-slate-50 p-5 text-sm font-medium text-slate-500">
                                    No custom permissions assigned.
                                </div>
                            )}

                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
};

const formatPermissionLabel = (section, action) => {
    const sectionName = section.replace(/([A-Z])/g, ' $1').replace(/^./, (x) => x.toUpperCase());
    const actionName = action.replace(/([A-Z])/g, ' $1').replace(/^./, (x) => x.toUpperCase());
    return `${sectionName} ${actionName}`;
};

const getPermissionBadges = (permissions) => {
    if (!permissions) return [];
    if (Array.isArray(permissions)) return permissions.map((id) => id.replaceAll('.', ' '));
    return Object.entries(permissions).flatMap(([section, actions]) =>
        Object.entries(actions || {})
            .filter(([, enabled]) => enabled)
            .map(([action]) => formatPermissionLabel(section, action))
    );
};

const getPermissionGroups = (permissions) => {
    if (!permissions || Array.isArray(permissions)) {
        return [{ title: 'General', items: getPermissionBadges(permissions) }];
    }
    return Object.entries(permissions)
        .map(([section, actions]) => {
            const items = Object.entries(actions || {})
                .filter(([, enabled]) => enabled)
                .map(([action]) => formatPermissionLabel(section, action));
            return {
                title: section.replace(/([A-Z])/g, ' $1').replace(/^./, (x) => x.toUpperCase()),
                items
            };
        })
        .filter((group) => group.items.length > 0);
};

const InfoItem = ({ label, value }) => (
    <div className="rounded-xl border border-slate-200 bg-slate-50/70 px-3 py-2.5">
        <p className="text-[10px] font-black uppercase tracking-widest text-[#94A3B8] mb-1">{label}</p>
        <p className="font-bold text-[#1E293B] text-sm leading-snug">{value}</p>
    </div>
);

export default StaffProfilePage;
