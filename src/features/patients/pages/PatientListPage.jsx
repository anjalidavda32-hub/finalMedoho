import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { Search, Plus, Eye, Edit, Activity, Filter, FileText } from 'lucide-react';
import { getPatientList } from '../mockPatientStore';

const PatientListPage = () => {
    const navigate = useNavigate();
    const [patients, setPatients] = useState([]);
    const [searchTerm, setSearchTerm] = useState('');
    const [filterDept, setFilterDept] = useState('All');

    useEffect(() => {
        setPatients(getPatientList());
    }, []);

    const filteredPatients = patients.filter(p => {
        const matchesSearch = p.name.toLowerCase().includes(searchTerm.toLowerCase()) || p.id.toLowerCase().includes(searchTerm.toLowerCase());
        const matchesDept = filterDept === 'All' || p.department === filterDept;
        return matchesSearch && matchesDept;
    });

    return (
        <div className="min-h-screen bg-[#F8FAFC] p-8 lg:p-10">
            <div className="max-w-[1440px] mx-auto">

                {/* Header */}
                <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-6 mb-10">
                    <div>
                        <h1 className="text-3xl font-black text-[#1E293B] tracking-tight mb-2">Patient Directory</h1>
                        <p className="text-[#64748B] font-medium">Manage patient records, vitals, and documents.</p>
                    </div>
                    <button
                        onClick={() => navigate('/patients/add')}
                        className="btn-brand py-3.5 px-8 rounded-2xl font-black text-sm tracking-wide flex items-center gap-2 shadow-2xl shadow-brand-start/30 hover:scale-[1.02] transition-all text-white"
                    >
                        <Plus size={20} /> Add New Patient
                    </button>
                </div>

                {/* Filters */}
                <div className="bg-white rounded-[28px] border border-[#E2E8F0] shadow-sm p-6 mb-8 flex flex-col md:flex-row gap-4 items-center justify-between">
                    <div className="relative w-full md:w-96 group">
                        <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-[#94A3B8] group-focus-within:text-brand-start transition-colors" size={18} />
                        <input
                            type="text"
                            placeholder="Search by name or ID..."
                            value={searchTerm}
                            onChange={(e) => setSearchTerm(e.target.value)}
                            className="w-full bg-[#F8FAFC] border border-[#E2E8F0] rounded-xl py-3 px-12 outline-none text-sm focus:border-brand-start focus:ring-4 focus:ring-brand-start/10 transition-all font-medium text-[#1E293B]"
                        />
                    </div>
                    <div className="flex items-center gap-2 w-full md:w-auto">
                        <Filter size={18} className="text-[#94A3B8]" />
                        <select
                            value={filterDept}
                            onChange={(e) => setFilterDept(e.target.value)}
                            className="bg-[#F8FAFC] border border-[#E2E8F0] rounded-xl py-2.5 px-4 text-sm font-bold text-[#475569] outline-none focus:border-brand-start transition-all cursor-pointer"
                        >
                            <option value="All">All Departments</option>
                            <option value="General Medicine">General Medicine</option>
                            <option value="Cardiology">Cardiology</option>
                            <option value="Orthopedics">Orthopedics</option>
                            <option value="Pediatrics">Pediatrics</option>
                        </select>
                    </div>
                </div>

                {/* Table Layout */}
                <div className="bg-white rounded-[28px] border border-[#E2E8F0] shadow-sm overflow-hidden">
                    <div className="overflow-x-auto">
                        <table className="w-full text-left border-collapse">
                            <thead>
                                <tr className="bg-[#F8FAFC] border-b border-[#E2E8F0] text-[11px] uppercase tracking-widest text-[#64748B] font-black">
                                    <th className="px-6 py-4">Patient Info</th>
                                    <th className="px-6 py-4">Contact</th>
                                    <th className="px-6 py-4">Department</th>
                                    <th className="px-6 py-4">Status</th>
                                    <th className="px-6 py-4 text-center">Actions</th>
                                </tr>
                            </thead>
                            <tbody>
                                {filteredPatients.length === 0 ? (
                                    <tr>
                                        <td colSpan="5" className="px-6 py-10 text-center text-[#64748B] font-medium">No patients found.</td>
                                    </tr>
                                ) : (
                                    filteredPatients.map((p) => (
                                        <tr key={p.id} className="border-b border-[#F1F5F9] hover:bg-[#F8FAFC]/50 transition-colors group cursor-pointer" onClick={() => navigate(`/patients/view/${p.id}`)}>
                                            <td className="px-6 py-4">
                                                <div className="flex items-center gap-3">
                                                    <div className="w-10 h-10 rounded-full bg-brand-start/10 text-brand-start flex items-center justify-center font-black text-xs uppercase shadow-inner border border-white">
                                                        {p.name.substring(0, 2)}
                                                    </div>
                                                    <div>
                                                        <div className="flex items-center gap-2 mb-0.5">
                                                            <p className="text-sm font-black text-[#1E293B]">{p.name}</p>
                                                            {p.visitCount > 1 ? (
                                                                <span className="bg-indigo-50 text-indigo-600 text-[8px] font-black uppercase px-1.5 py-0.5 rounded-md border border-indigo-100 tracking-tighter">Returning</span>
                                                            ) : (
                                                                <span className="bg-emerald-50 text-emerald-600 text-[8px] font-black uppercase px-1.5 py-0.5 rounded-md border border-emerald-100 tracking-tighter">First Visit</span>
                                                            )}
                                                        </div>
                                                        <p className="text-[11px] font-bold text-[#64748B] tracking-wider">{p.id} • {p.age} Yrs • {p.gender}</p>
                                                    </div>
                                                </div>
                                            </td>
                                            <td className="px-6 py-4">
                                                <p className="text-[13px] font-bold text-[#1E293B]">{p.phone}</p>
                                                <p className="text-xs font-medium text-[#94A3B8]">{p.email}</p>
                                            </td>
                                            <td className="px-6 py-4">
                                                <span className="bg-slate-100 text-slate-700 border border-slate-200 px-3 py-1 rounded-lg text-xs font-bold">{p.department}</span>
                                            </td>
                                            <td className="px-6 py-4">
                                                <span className={`px-3 py-1 rounded-full text-[10px] font-black uppercase tracking-wider ${p.status === 'Active' || p.status === 'Admitted' ? 'bg-emerald-50 text-emerald-600 border border-emerald-100' : 'bg-slate-50 text-slate-500 border border-slate-200'}`}>
                                                    {p.status}
                                                </span>
                                            </td>
                                            <td className="px-6 py-4 text-center">
                                                <div className="flex items-center justify-center gap-2 opacity-0 group-hover:opacity-100 transition-opacity">
                                                    <button onClick={(e) => { e.stopPropagation(); navigate(`/patients/view/${p.id}`); }} className="p-2 text-[#64748B] hover:text-brand-start hover:bg-brand-start/10 rounded-xl transition-all" title="View Profile">
                                                        <Eye size={18} />
                                                    </button>
                                                    <button onClick={(e) => { e.stopPropagation(); navigate(`/patients/view/${p.id}`); }} className="p-2 text-[#64748B] hover:text-brand-start hover:bg-brand-start/10 rounded-xl transition-all" title="Medical Records">
                                                        <FileText size={18} />
                                                    </button>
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

export default PatientListPage;
