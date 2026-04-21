import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { Search, Plus, Filter, Trash2, Eye, ShieldOff, CheckCircle2, ShieldAlert, FileText } from 'lucide-react';
import { getStaffList, updateStaff, deleteStaff } from '../mockStaffStore';

const StaffListPage = () => {
    const navigate = useNavigate();
    const [staff, setStaff] = useState([]);
    const [searchTerm, setSearchTerm] = useState('');
    const [filterRole, setFilterRole] = useState('All');
    const [filterStatus, setFilterStatus] = useState('All');

    useEffect(() => {
        setStaff(getStaffList());
    }, []);

    const toggleStatus = (id, currentStatus) => {
        const newStatus = currentStatus === 'Active' ? 'Inactive' : 'Active';
        const newAccess = currentStatus === 'Active' ? false : true;
        updateStaff(id, { status: newStatus, loginAccess: newAccess });
        setStaff(getStaffList());
    };

    const handleDelete = (id, name) => {
        const shouldDelete = window.confirm(`Delete ${name}? This action cannot be undone.`);
        if (!shouldDelete) return;
        deleteStaff(id);
        setStaff(getStaffList());
    };

    const filteredStaff = staff.filter(s => {
        const matchesSearch = s.name.toLowerCase().includes(searchTerm.toLowerCase()) || s.email.toLowerCase().includes(searchTerm.toLowerCase());
        const matchesRole = filterRole === 'All' || s.role === filterRole;
        const matchesStatus = filterStatus === 'All' || s.status === filterStatus;
        return matchesSearch && matchesRole && matchesStatus;
    });

    const getRoleDisplay = (staffItem) => {
        const normalizedRole = (staffItem.role || '').toLowerCase();
        if (normalizedRole === 'doctor') {
            return { primary: 'Doctor', secondary: staffItem.doctorLevel || null };
        }
        if (normalizedRole === 'admin') {
            return { primary: 'Admin', secondary: staffItem.adminLevel || null };
        }
        if (staffItem.staffType) {
            return { primary: 'Staff', secondary: staffItem.staffType };
        }
        if (['nurse', 'ward boy', 'receptionist', 'lab assistant', 'pharmacist', 'technician'].includes(normalizedRole)) {
            return { primary: 'Staff', secondary: staffItem.role };
        }
        return { primary: staffItem.role || 'Staff', secondary: null };
    };

    return (
        <div className="min-h-screen bg-[#F8FAFC] p-8 lg:p-10">
            <div className="max-w-[1440px] mx-auto">
                <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-6 mb-10">
                    <div>
                        <h1 className="text-3xl font-black text-[#1E293B] tracking-tight mb-2">Staff Management</h1>
                        <p className="text-[#64748B] font-medium">Manage doctors, nurses, receptionists and other healthcare staff.</p>
                    </div>
                    <button 
                        onClick={() => navigate('/staff/add')}
                        className="btn-brand py-3.5 px-8 rounded-2xl font-black text-sm tracking-wide flex items-center gap-2 shadow-2xl shadow-brand-start/30 hover:scale-[1.02] transition-all text-white"
                    >
                        <Plus size={20} /> Add New Staff
                    </button>
                </div>

                <div className="bg-white rounded-[28px] border border-[#E2E8F0] shadow-sm p-6 mb-8 flex flex-col md:flex-row gap-4 items-center justify-between">
                    <div className="relative w-full md:w-96 group">
                        <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-[#94A3B8] group-focus-within:text-brand-start transition-colors" size={18} />
                        <input
                            type="text"
                            placeholder="Search by name, email..."
                            value={searchTerm}
                            onChange={(e) => setSearchTerm(e.target.value)}
                            className="w-full bg-[#F8FAFC] border border-[#E2E8F0] rounded-xl py-3 px-12 outline-none text-sm focus:border-brand-start focus:ring-4 focus:ring-brand-start/10 transition-all font-medium text-[#1E293B]"
                        />
                    </div>

                    <div className="flex items-center gap-4 w-full md:w-auto">
                        <div className="flex items-center gap-2">
                            <Filter size={18} className="text-[#94A3B8]" />
                            <select 
                                value={filterRole}
                                onChange={(e) => setFilterRole(e.target.value)}
                                className="bg-[#F8FAFC] border border-[#E2E8F0] rounded-xl py-2.5 px-4 text-sm font-bold text-[#475569] outline-none focus:border-brand-start transition-all cursor-pointer"
                            >
                                <option value="All">All Roles</option>
                                <option value="Doctor">Doctor</option>
                                <option value="Admin">Admin</option>
                                <option value="Receptionist">Receptionist</option>
                                <option value="Nurse">Nurse</option>
                                <option value="Ward Boy">Ward Boy</option>
                            </select>
                        </div>
                        <select 
                            value={filterStatus}
                            onChange={(e) => setFilterStatus(e.target.value)}
                            className="bg-[#F8FAFC] border border-[#E2E8F0] rounded-xl py-2.5 px-4 text-sm font-bold text-[#475569] outline-none focus:border-brand-start transition-all cursor-pointer"
                        >
                            <option value="All">All Status</option>
                            <option value="Active">Active</option>
                            <option value="Inactive">Inactive</option>
                        </select>
                    </div>
                </div>

                <div className="bg-white rounded-[28px] border border-[#E2E8F0] shadow-sm overflow-hidden">
                    <div className="overflow-x-auto">
                        <table className="w-full text-left border-collapse">
                            <thead>
                                <tr className="bg-[#F8FAFC] border-b border-[#E2E8F0] text-[11px] uppercase tracking-widest text-[#64748B] font-black">
                                    <th className="px-6 py-4">Name</th>
                                    <th className="px-6 py-4">Contact Info</th>
                                    <th className="px-6 py-4">Role</th>
                                    <th className="px-6 py-4">Specialization</th>
                                    <th className="px-6 py-4">Status</th>
                                    <th className="px-6 py-4 text-center">Actions</th>
                                </tr>
                            </thead>
                            <tbody>
                                {filteredStaff.length === 0 ? (
                                    <tr>
                                        <td colSpan="6" className="px-6 py-10 text-center text-[#64748B] font-medium">No staff found matching your criteria.</td>
                                    </tr>
                                ) : (
                                    filteredStaff.map((s) => (
                                        <tr key={s.id} className="border-b border-[#F1F5F9] hover:bg-[#F8FAFC]/50 transition-colors group">
                                            <td className="px-6 py-4">
                                                <div className="flex items-center gap-3">
                                                    <div className="w-10 h-10 rounded-full bg-brand-start/10 text-brand-start flex items-center justify-center font-black text-xs uppercase">
                                                        {s.name.substring(0, 2)}
                                                    </div>
                                                    <div>
                                                        <p className="text-sm font-black text-[#1E293B]">{s.name}</p>
                                                        <p className="text-xs font-semibold text-[#94A3B8] mt-0.5">ID: {s.id}</p>
                                                    </div>
                                                </div>
                                            </td>
                                            <td className="px-6 py-4">
                                                <p className="text-[13px] font-bold text-[#1E293B]">{s.mobile}</p>
                                                <p className="text-xs font-medium text-[#64748B]">{s.email}</p>
                                            </td>
                                            <td className="px-6 py-4">
                                                <div className="space-y-1">
                                                    <p className="text-sm font-black text-[#1E293B]">{getRoleDisplay(s).primary}</p>
                                                    {getRoleDisplay(s).secondary && (
                                                        <p className="text-xs font-bold text-[#64748B]">{getRoleDisplay(s).secondary}</p>
                                                    )}
                                                </div>
                                            </td>
                                            <td className="px-6 py-4">
                                                <span className="bg-slate-100 text-slate-600 px-3 py-1 rounded-lg text-xs font-bold">
                                                    {s.specialization || 'General'}
                                                </span>
                                            </td>
                                            <td className="px-6 py-4">
                                                <div className="flex flex-col gap-1.5 items-start">
                                                    <span className={`px-2.5 py-1 rounded-full text-[10px] font-black uppercase tracking-wider flex items-center gap-1 ${s.status === 'Active' ? 'bg-emerald-50 text-emerald-600' : 'bg-rose-50 text-rose-600'}`}>
                                                        {s.status === 'Active' ? <CheckCircle2 size={12} /> : <ShieldAlert size={12} />}
                                                        {s.status}
                                                    </span>
                                                    <span className="text-[10px] font-bold text-[#94A3B8] flex items-center gap-1 uppercase">
                                                        {s.verificationStatus === 'Verified' ? <CheckCircle2 size={10} className="text-emerald-500" /> : <ShieldOff size={10} className="text-amber-500" />}
                                                        KYC {s.verificationStatus}
                                                    </span>
                                                </div>
                                            </td>
                                            <td className="px-6 py-4 text-center">
                                                <div className="flex items-center justify-center gap-2">
                                                    <div className="relative group">
                                                        <button onClick={() => navigate(`/staff/view/${s.id}`)} className="p-2 text-[#64748B] hover:text-brand-start hover:bg-brand-start/10 rounded-xl transition-all" aria-label="View Profile">
                                                            <Eye size={18} />
                                                        </button>
                                                        <span className="pointer-events-none absolute -top-8 left-1/2 -translate-x-1/2 whitespace-nowrap rounded-md bg-[#0f172a] px-2.5 py-1 text-[10px] font-black text-white opacity-0 group-hover:opacity-100 transition-opacity">
                                                            View Profile
                                                        </span>
                                                    </div>
                                                    <div className="relative group">
                                                        <button onClick={() => handleDelete(s.id, s.name)} className="p-2 text-[#64748B] hover:text-rose-600 hover:bg-rose-50 rounded-xl transition-all" aria-label="Delete Staff">
                                                            <Trash2 size={18} />
                                                        </button>
                                                        <span className="pointer-events-none absolute -top-8 left-1/2 -translate-x-1/2 whitespace-nowrap rounded-md bg-[#0f172a] px-2.5 py-1 text-[10px] font-black text-white opacity-0 group-hover:opacity-100 transition-opacity">
                                                            Delete Staff
                                                        </span>
                                                    </div>
                                                    <div className="relative group">
                                                        <button onClick={() => navigate(`/staff/documents/${s.id}`)} className="p-2 text-[#64748B] hover:text-brand-start hover:bg-brand-start/10 rounded-xl transition-all" aria-label="Documents">
                                                            <FileText size={18} />
                                                        </button>
                                                        <span className="pointer-events-none absolute -top-8 left-1/2 -translate-x-1/2 whitespace-nowrap rounded-md bg-[#0f172a] px-2.5 py-1 text-[10px] font-black text-white opacity-0 group-hover:opacity-100 transition-opacity">
                                                            Documents
                                                        </span>
                                                    </div>
                                                    <div className="relative group">
                                                        <button onClick={() => toggleStatus(s.id, s.status)} className={`p-2 rounded-xl transition-all ${s.status === 'Active' ? 'text-[#64748B] hover:text-rose-500 hover:bg-rose-50' : 'text-[#64748B] hover:text-emerald-500 hover:bg-emerald-50'}`} aria-label={s.status === 'Active' ? "Disable Access" : "Enable Access"}>
                                                            {s.status === 'Active' ? <ShieldOff size={18} /> : <CheckCircle2 size={18} />}
                                                        </button>
                                                        <span className="pointer-events-none absolute -top-8 left-1/2 -translate-x-1/2 whitespace-nowrap rounded-md bg-[#0f172a] px-2.5 py-1 text-[10px] font-black text-white opacity-0 group-hover:opacity-100 transition-opacity">
                                                            {s.status === 'Active' ? 'Disable Access' : 'Enable Access'}
                                                        </span>
                                                    </div>
                                                </div>
                                            </td>
                                        </tr>
                                    ))
                                )}
                            </tbody>
                        </table>
                    </div>
                </div>
            </div>
        </div>
    );
};

export default StaffListPage;
