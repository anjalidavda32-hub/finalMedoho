import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowLeft, Save, BriefcaseMedical, ShieldCheck, User, X } from 'lucide-react';
import { addStaff } from '../mockStaffStore';

const roles = [
    { id: 'Doctor', icon: <BriefcaseMedical size={16} /> },
    { id: 'Admin', icon: <ShieldCheck size={16} /> },
    { id: 'Receptionist', icon: <User size={16} /> },
    { id: 'Nurse', icon: <BriefcaseMedical size={16} /> },
    { id: 'Ward Boy', icon: <User size={16} /> }
];

const AddStaffPage = () => {
    const navigate = useNavigate();
    
    const [formData, setFormData] = useState({
        role: 'Doctor',
        name: '', mobile: '', email: '', employeeId: '',
        department: '', shift: 'Morning',
        
        // Role Specific
        specialization: '', experience: '', medicalRegNo: '', consultationFee: '',
        adminLevel: 'Manager', canManageStaff: false,
        nursingRegNo: '', assignedWard: '', supervisorName: '', deskAllocation: '',
        
        // Login Access
        username: '', password: ''
    });

    const [error, setError] = useState('');

    const updateData = (field, value) => {
        setFormData(prev => ({ ...prev, [field]: value }));
        setError('');
    };

    const handleSave = () => {
        if (!formData.name.trim() || !formData.mobile.trim() || !formData.username.trim() || !formData.password.trim()) {
            setError('Please fill out all required fields marked with *');
            return;
        }

        addStaff({
            ...formData,
            status: 'Active',
            verificationStatus: 'Pending',
            loginAccess: true
        });
        navigate('/staff');
    };

    return (
        <div className="min-h-screen bg-[#F1F5F9] pb-24">
            
            {/* Header */}
            <header className="h-16 bg-white border-b border-[#E2E8F0] px-6 lg:px-10 flex items-center justify-between sticky top-0 z-20 shadow-sm">
                <div className="flex items-center gap-4">
                    <button onClick={() => navigate('/staff')} className="p-2 text-[#64748B] hover:text-[#1E293B] hover:bg-slate-100 rounded-lg transition-colors">
                        <ArrowLeft size={18} />
                    </button>
                    <div className="h-5 w-[1px] bg-slate-200"></div>
                    <h1 className="text-lg font-black text-[#1E293B] tracking-tight">Add New Staff</h1>
                </div>
                <div className="flex items-center gap-3">
                    {error && <span className="text-sm font-bold text-rose-500 mr-2">{error}</span>}
                    <button onClick={() => navigate('/staff')} className="px-5 py-2 text-sm font-bold text-[#64748B] hover:text-[#1E293B] transition-colors">
                        Cancel
                    </button>
                    <button onClick={handleSave} className="bg-brand-start hover:bg-brand-start/90 text-white px-6 py-2 rounded-lg text-sm font-bold shadow-md shadow-brand-start/20 flex items-center gap-2 transition-all active:scale-95">
                        <Save size={16} /> Save Profile
                    </button>
                </div>
            </header>

            <div className="max-w-[900px] mx-auto mt-8 px-6 space-y-6">
                
                {/* 1. Role Selection Sub-Header */}
                <div className="bg-white rounded-2xl border border-[#E2E8F0] shadow-sm p-6 flex flex-col md:flex-row md:items-center justify-between gap-4">
                    <div>
                        <h2 className="text-base font-black text-[#1E293B]">Staff Role</h2>
                        <p className="text-xs text-[#64748B] font-medium mt-1">Select the primary system role for this user.</p>
                    </div>
                    <div className="flex flex-wrap gap-2">
                        {roles.map(r => (
                            <button
                                key={r.id}
                                onClick={() => updateData('role', r.id)}
                                className={`flex items-center gap-1.5 px-4 py-2 rounded-full text-xs font-bold transition-all border ${formData.role === r.id ? 'bg-brand-start text-white border-brand-start' : 'bg-slate-50 text-[#64748B] border-slate-200 hover:border-brand-start/50 hover:bg-white'}`}
                            >
                                {r.icon} {r.id}
                            </button>
                        ))}
                    </div>
                </div>

                {/* 2. Basic Information */}
                <div className="bg-white rounded-2xl border border-[#E2E8F0] shadow-sm p-6 lg:p-8">
                    <h2 className="text-sm font-black text-[#1E293B] uppercase tracking-widest mb-6">Basic Information</h2>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                        <InputField label="Full Name *" value={formData.name} onChange={(e) => updateData('name', e.target.value)} />
                        <InputField label="Employee ID" value={formData.employeeId} onChange={(e) => updateData('employeeId', e.target.value)} />
                        <InputField label="Mobile Number *" value={formData.mobile} onChange={(e) => updateData('mobile', e.target.value)} />
                        <InputField label="Email Address" type="email" value={formData.email} onChange={(e) => updateData('email', e.target.value)} />
                        <InputField label="Department" value={formData.department} onChange={(e) => updateData('department', e.target.value)} />
                        <div className="space-y-1.5">
                            <label className="text-[11px] font-black text-[#64748B] uppercase tracking-widest ml-1">Shift Timing</label>
                            <select className="w-full bg-[#F8FAFC] border border-[#E2E8F0] rounded-xl py-2.5 px-4 text-sm font-bold text-[#1E293B] outline-none focus:border-brand-start transition-all"
                                    value={formData.shift} onChange={(e) => updateData('shift', e.target.value)}>
                                <option>Morning (08:00 AM - 04:00 PM)</option>
                                <option>Evening (04:00 PM - 12:00 AM)</option>
                                <option>Night (12:00 AM - 08:00 AM)</option>
                            </select>
                        </div>
                    </div>
                </div>

                {/* 3. Professional Details (Dynamic) */}
                <div className="bg-white rounded-2xl border border-[#E2E8F0] shadow-sm p-6 lg:p-8">
                    <h2 className="text-sm font-black text-[#1E293B] uppercase tracking-widest mb-6">Professional Details ({formData.role})</h2>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                        {formData.role === 'Doctor' && (
                            <>
                                <InputField label="Specialization" value={formData.specialization} onChange={(e) => updateData('specialization', e.target.value)} />
                                <InputField label="Medical Reg Number" value={formData.medicalRegNo} onChange={(e) => updateData('medicalRegNo', e.target.value)} />
                                <InputField label="Experience (Years)" value={formData.experience} onChange={(e) => updateData('experience', e.target.value)} />
                                <InputField label="Consultation Fee (₹)" value={formData.consultationFee} onChange={(e) => updateData('consultationFee', e.target.value)} />
                            </>
                        )}
                        {formData.role === 'Admin' && (
                            <>
                                <InputField label="Admin Level" value={formData.adminLevel} onChange={(e) => updateData('adminLevel', e.target.value)} />
                                <label className="flex items-center gap-3 mt-6">
                                    <input type="checkbox" checked={formData.canManageStaff} onChange={(e) => updateData('canManageStaff', e.target.checked)} className="w-4 h-4 rounded border-gray-300 text-brand-start focus:ring-brand-start" />
                                    <span className="text-sm font-bold text-[#1E293B]">Can Manage Other Staff Account</span>
                                </label>
                            </>
                        )}
                        {(formData.role === 'Nurse' || formData.role === 'Ward Boy') && (
                            <>
                                <InputField label="Assigned Ward" value={formData.assignedWard} onChange={(e) => updateData('assignedWard', e.target.value)} />
                                <InputField label="Supervisor Name" value={formData.supervisorName} onChange={(e) => updateData('supervisorName', e.target.value)} />
                            </>
                        )}
                        {formData.role === 'Nurse' && <InputField label="Nursing Reg Number" value={formData.nursingRegNo} onChange={(e) => updateData('nursingRegNo', e.target.value)} />}
                        {formData.role === 'Receptionist' && (
                            <InputField label="Desk Allocation" value={formData.deskAllocation} onChange={(e) => updateData('deskAllocation', e.target.value)} placeholder="e.g. Main Lobby, OPD 1" />
                        )}
                    </div>
                </div>

                {/* 4. Credentials */}
                <div className="bg-white rounded-2xl border border-[#E2E8F0] shadow-sm p-6 lg:p-8">
                    <h2 className="text-sm font-black text-[#1E293B] uppercase tracking-widest mb-1">System Credentials</h2>
                    <p className="text-[#64748B] font-medium text-xs mb-6">Assign temporary logic details. They will be forced to change this upon login.</p>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                        <InputField label="Username (Login ID) *" value={formData.username} onChange={(e) => updateData('username', e.target.value)} placeholder="e.g. jdoe_medic" />
                        <InputField label="Temporary Password *" type="password" value={formData.password} onChange={(e) => updateData('password', e.target.value)} />
                    </div>
                </div>
            </div>
        </div>
    );
};

const InputField = ({ label, type = "text", value, onChange, placeholder }) => (
    <div className="space-y-1.5">
        <label className="text-[11px] font-black text-[#64748B] uppercase tracking-widest ml-1">{label}</label>
        <input 
            type={type} value={value} onChange={onChange} placeholder={placeholder}
            className="w-full bg-[#F8FAFC] border border-[#E2E8F0] rounded-xl py-2.5 px-4 text-sm font-bold text-[#1E293B] placeholder:text-[#CBD5E1] outline-none focus:border-brand-start transition-all"
        />
    </div>
);

export default AddStaffPage;
