import React, { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { ArrowLeft, CheckCircle2, ChevronRight, Save } from 'lucide-react';
import { getStaffById, updateStaff } from '../mockStaffStore';

const EditStaffPage = () => {
    const { id } = useParams();
    const navigate = useNavigate();
    const [formData, setFormData] = useState(null);

    useEffect(() => {
        const data = getStaffById(id);
        if (data) setFormData({ ...data });
    }, [id]);

    if (!formData) return <div className="p-10 text-center font-bold text-slate-500">Loading...</div>;

    const updateData = (field, value) => setFormData(prev => ({ ...prev, [field]: value }));

    const handleSave = () => {
        updateStaff(id, formData);
        navigate(`/staff/view/${id}`);
    };

    return (
        <div className="min-h-screen bg-[#F8FAFC]">
            <header className="h-20 bg-white border-b border-[#E2E8F0] px-8 flex items-center justify-between sticky top-0 z-20">
                <div className="flex items-center gap-4">
                    <button onClick={() => navigate(-1)} className="text-[#64748B] hover:text-brand-start transition-colors">
                        <ArrowLeft size={20} />
                    </button>
                    <div className="h-6 w-[1px] bg-slate-200"></div>
                    <h1 className="text-xl font-black text-[#1E293B] tracking-tight">Edit Staff Profile</h1>
                </div>
            </header>

            <div className="max-w-[1000px] mx-auto py-10 px-6">
                <div className="bg-white rounded-[40px] border border-[#E2E8F0] shadow-xl p-10">
                    <h2 className="text-2xl font-black text-[#1E293B] mb-2 tracking-tight">Update Details for {formData.name}</h2>
                    <p className="text-[#64748B] font-medium text-sm mb-8">Role: {formData.role} • ID: {formData.id}</p>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-10">
                        <InputField label="Full Name" value={formData.name} onChange={(e) => updateData('name', e.target.value)} />
                        <InputField label="Mobile Number" value={formData.mobile} onChange={(e) => updateData('mobile', e.target.value)} />
                        <InputField label="Email Address" type="email" value={formData.email} onChange={(e) => updateData('email', e.target.value)} />
                        <InputField label="Department" value={formData.department} onChange={(e) => updateData('department', e.target.value)} />
                        
                        <div className="space-y-2">
                            <label className="text-xs font-black text-[#1E293B] uppercase tracking-widest">Account Status</label>
                            <select className="w-full bg-[#F8FAFC] border border-[#E2E8F0] rounded-xl py-3 px-4 font-bold text-[#1E293B] outline-none focus:border-brand-start"
                                    value={formData.status} onChange={(e) => updateData('status', e.target.value)}>
                                <option value="Active">Active</option>
                                <option value="Inactive">Inactive</option>
                            </select>
                        </div>
                    </div>

                    <div className="flex justify-end pt-6 border-t border-slate-100">
                        <button 
                            onClick={handleSave}
                            className="bg-brand-start hover:bg-brand-start/90 py-3.5 px-8 rounded-xl font-black text-sm tracking-wide shadow-2xl shadow-brand-start/30 active:scale-95 transition-all text-white flex items-center gap-2"
                        >
                            <Save size={16} /> Save Changes
                        </button>
                    </div>
                </div>
            </div>
        </div>
    );
};

const InputField = ({ label, type = "text", value, onChange }) => (
    <div className="space-y-2">
        <label className="text-xs font-black text-[#1E293B] uppercase tracking-widest">{label}</label>
        <input 
            type={type} value={value || ''} onChange={onChange}
            className="w-full bg-[#F8FAFC] border border-[#E2E8F0] rounded-xl py-3 px-4 font-bold text-[#1E293B] outline-none focus:border-brand-start focus:ring-4 focus:ring-brand-start/10 transition-all shadow-sm"
        />
    </div>
);

export default EditStaffPage;
