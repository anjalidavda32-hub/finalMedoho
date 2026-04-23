import React, { useState, useEffect, useMemo } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { Search, Plus, Filter, Download, Calendar, Clock } from 'lucide-react';
import ExcelJS from 'exceljs';
import { getPatientList } from './mockPatientStore';

function extractAppointmentYmd(value) {
    if (value == null || value === '') return null;
    const m = String(value).trim().match(/^(\d{4}-\d{2}-\d{2})/);
    return m ? m[1] : null;
}

function formatDateToDmy(value) {
    if (value == null || value === '') return '';
    const ymd = extractAppointmentYmd(value);
    if (ymd) {
        const [year, month, day] = ymd.split('-');
        return `${day}-${month}-${year.slice(-2)}`;
    }
    const d = new Date(value);
    if (Number.isNaN(d.getTime())) return String(value);
    const day = String(d.getDate()).padStart(2, '0');
    const month = String(d.getMonth() + 1).padStart(2, '0');
    const year = String(d.getFullYear()).slice(-2);
    return `${day}-${month}-${year}`;
}

function labelForAppointmentGroup(ymd) {
    if (ymd == null || ymd === '__none__') return 'No appointment date';
    return formatDateToDmy(ymd);
}

const PatientListPage = () => {
    const navigate = useNavigate();
    const location = useLocation();
    const [patients, setPatients] = useState([]);
    const [searchTerm, setSearchTerm] = useState('');
    const [filterDept, setFilterDept] = useState('All');
    const [downloadPeriod, setDownloadPeriod] = useState('All Time');
    const [showDownloadModal, setShowDownloadModal] = useState(false);
    const [customFromDate, setCustomFromDate] = useState('');
    const [customToDate, setCustomToDate] = useState('');

    // pathname + key: refetch when you navigate back to this screen (stable dep array length for Fast Refresh)
    useEffect(() => {
        setPatients(getPatientList());
    }, [location.pathname, location.key]);

    const filteredPatients = useMemo(() => {
        return patients.filter((p) => {
            const matchesSearch =
                p.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
                p.id.toLowerCase().includes(searchTerm.toLowerCase());
            const matchesDept = filterDept === 'All' || p.department === filterDept;
            return matchesSearch && matchesDept;
        });
    }, [patients, searchTerm, filterDept]);

    /** Newest appointment dates first; rows without a date appear last. */
    const appointmentsGrouped = useMemo(() => {
        const list = [...filteredPatients];
        list.sort((a, b) => {
            const ay = extractAppointmentYmd(a.appointmentDate);
            const by = extractAppointmentYmd(b.appointmentDate);
            const aMissing = ay == null;
            const bMissing = by == null;
            if (aMissing && bMissing) return (a.name || '').localeCompare(b.name || '');
            if (aMissing) return 1;
            if (bMissing) return -1;
            const diff = new Date(`${by}T12:00:00`).getTime() - new Date(`${ay}T12:00:00`).getTime();
            if (diff !== 0) return diff;
            const ta = a.appointmentTime || '';
            const tb = b.appointmentTime || '';
            if (ta !== tb) return ta.localeCompare(tb, undefined, { numeric: true });
            return (a.name || '').localeCompare(b.name || '');
        });

        const out = [];
        let lastKey = null;
        for (const p of list) {
            const ymd = extractAppointmentYmd(p.appointmentDate);
            const key = ymd == null ? '__none__' : ymd;
            if (key !== lastKey) {
                lastKey = key;
                out.push({ type: 'dateHeader', key, ymd, label: labelForAppointmentGroup(ymd ?? '__none__') });
            }
            out.push({ type: 'patient', patient: p });
        }
        return out;
    }, [filteredPatients]);

    const exportToExcel = async () => {
        const workbook = new ExcelJS.Workbook();
        const worksheet = workbook.addWorksheet('Patients');

        worksheet.columns = [
            { header: 'Patient ID', key: 'patientId', width: 12 },
            { header: 'Name', key: 'name', width: 26 },
            { header: 'Age', key: 'age', width: 8 },
            { header: 'Email', key: 'email', width: 28 },
            { header: 'Phone No', key: 'phone', width: 16 },
            { header: 'Address', key: 'address', width: 28 },
            { header: 'Gender', key: 'gender', width: 10 },
            { header: 'Total Visits', key: 'visitCount', width: 12 },
            { header: 'Last Appointment Date', key: 'lastAppointmentDate', width: 18 },
            { header: 'Join Date', key: 'joinDate', width: 14 },
        ];

        const now = new Date();
        // Same rows as the on-screen table, then optional period (by appointment date, else join date)
        const patientsToExport = filteredPatients.filter((p) => {
            if (downloadPeriod === 'All Time') return true;
            const refStr = p.appointmentDate || p.joinDate;
            const refDate = refStr ? new Date(refStr) : null;
            if (!refDate || Number.isNaN(refDate.getTime())) return false;
            if (downloadPeriod === 'Custom') {
                if (!customFromDate || !customToDate) return false;
                const from = new Date(customFromDate);
                const to = new Date(customToDate);
                if (Number.isNaN(from.getTime()) || Number.isNaN(to.getTime())) return false;
                return refDate >= from && refDate <= to;
            }
            const daysDiff = (now.getTime() - refDate.getTime()) / (1000 * 3600 * 24);
            if (downloadPeriod === 'Weekly') return daysDiff <= 7;
            if (downloadPeriod === 'Monthly') return daysDiff <= 30;
            if (downloadPeriod === 'Yearly') return daysDiff <= 365;
            return true;
        });

        patientsToExport.forEach((patient) => {
            const visits = typeof patient.visitCount === 'number' && patient.visitCount >= 1 ? patient.visitCount : 1;
            worksheet.addRow({
                patientId: patient.id ?? '',
                name: patient.name ?? '',
                age: patient.age ?? '',
                email: patient.email ?? '',
                phone: patient.phone ?? '',
                address: patient.address ?? patient.adress ?? '',
                gender: patient.gender ?? '',
                visitCount: visits,
                lastAppointmentDate: formatDateToDmy(patient.appointmentDate),
                joinDate: formatDateToDmy(patient.joinDate),
            });
        });

        // Style header row
        worksheet.getRow(1).font = { bold: true };
        worksheet.getRow(1).alignment = { vertical: 'middle', horizontal: 'center' };

        const buffer = await workbook.xlsx.writeBuffer();
        const blob = new Blob([buffer], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' });
        const url = window.URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `Medoho_Patients_${new Date().toISOString().split('T')[0]}.xlsx`;
        a.click();
        window.URL.revokeObjectURL(url);
        setShowDownloadModal(false);
    };

    return (
        <div className="min-h-screen bg-[#F8FAFC] p-8 lg:p-10">
            <div className="max-w-[1440px] mx-auto">

                {/* Header */}
                <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-6 mb-10">
                    <div>
                        <h1 className="text-3xl font-black text-[#1E293B] tracking-tight mb-2">Patient Directory</h1>
                        <p className="text-[#64748B] font-medium">Manage patient records, vitals, and documents.</p>
                    </div>
                    <div className="flex items-center gap-3">
                        <button
                            onClick={() => setShowDownloadModal(true)}
                            className="bg-white border-2 border-[#E2E8F0] text-[#64748B] hover:text-[#1E293B] hover:border-[#CBD5E1] py-3.5 px-6 rounded-2xl font-black text-sm tracking-wide flex items-center gap-2 hover:scale-[1.02] transition-all shadow-sm"
                        >
                            <Download size={20} /> Download Excel
                        </button>
                        <button
                            onClick={() => navigate('/patients/add')}
                            className="btn-brand py-3.5 px-8 rounded-2xl font-black text-sm tracking-wide flex items-center gap-2 shadow-2xl shadow-brand-start/30 hover:scale-[1.02] transition-all text-white"
                        >
                            <Plus size={20} /> Add New Patient
                        </button>
                    </div>
                </div>

                {/* Filters — search + department */}
                <div className="mb-8 flex flex-col gap-3 rounded-[28px] border border-[#E2E8F0] bg-white p-4 shadow-sm sm:flex-row sm:items-center sm:justify-between sm:gap-4 sm:p-5 lg:gap-6 lg:p-6">
                    <div className="group relative min-w-0 w-full sm:flex-1 lg:max-w-md xl:max-w-[24rem]">
                        <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-[#94A3B8] group-focus-within:text-brand-start transition-colors" size={18} />
                        <input
                            type="text"
                            placeholder="Search by name or ID..."
                            value={searchTerm}
                            onChange={(e) => setSearchTerm(e.target.value)}
                            className="w-full min-w-0 rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] py-3 pl-12 pr-4 text-sm font-medium text-[#1E293B] outline-none transition-all focus:border-brand-start focus:ring-4 focus:ring-brand-start/10"
                        />
                    </div>
                    <div className="flex min-w-0 w-full items-center gap-2 rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] px-3 py-2.5 transition-all hover:border-[#CBD5E1] sm:w-auto sm:min-w-[230px] sm:max-w-[280px] sm:px-4">
                        <Filter size={16} className="shrink-0 text-[#94A3B8]" />
                        <select
                            value={filterDept}
                            onChange={(e) => setFilterDept(e.target.value)}
                            className="w-full min-w-0 max-w-full cursor-pointer bg-transparent text-sm font-bold text-[#475569] outline-none"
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
                                    <th className="px-6 py-4 text-center">Visits</th>
                                    <th className="px-6 py-4">Visit time</th>
                                    <th className="px-6 py-4">Status</th>
                                    <th className="px-6 py-4 text-center">Actions</th>
                                </tr>
                            </thead>
                            <tbody>
                                {filteredPatients.length === 0 ? (
                                    <tr>
                                        <td colSpan="6" className="px-6 py-10 text-center text-[#64748B] font-medium">No patients found.</td>
                                    </tr>
                                ) : (
                                    appointmentsGrouped.map((row, i) => {
                                        if (row.type === 'dateHeader') {
                                            return (
                                                <tr key={`date-${row.key}-${i}`} className="bg-slate-100/90 border-b border-slate-200/80">
                                                    <td colSpan="6" className="px-6 py-2.5">
                                                        <div className="flex items-center gap-2 min-w-0">
                                                            <Calendar size={15} className="text-brand-start shrink-0" />
                                                            <span className="text-[11px] font-black text-[#475569] uppercase tracking-widest">
                                                                Appointments — {row.label}
                                                            </span>
                                                        </div>
                                                    </td>
                                                </tr>
                                            );
                                        }
                                        const p = row.patient;
                                        return (
                                            <tr key={p.id} className="border-b border-[#F1F5F9] hover:bg-[#F8FAFC]/50 transition-colors group">
                                                <td className="px-6 py-4">
                                                    <div className="flex items-center gap-3">
                                                        <div className="w-10 h-10 rounded-full bg-brand-start/10 text-brand-start flex items-center justify-center font-black text-xs uppercase shadow-inner border border-white">
                                                            {p.name.substring(0, 2)}
                                                        </div>
                                                        <div>
                                                            <p className="text-sm font-black text-[#1E293B]">{p.name}</p>
                                                            <p className="text-[11px] font-bold text-[#64748B] mt-0.5 tracking-wider">{p.id} • {p.age} Yrs • {p.gender}</p>
                                                        </div>
                                                    </div>
                                                </td>
                                                <td className="px-6 py-4">
                                                    <p className="text-[13px] font-bold text-[#1E293B]">{p.phone}</p>
                                                    <p className="text-xs font-medium text-[#94A3B8]">{p.email}</p>
                                                </td>
                                                <td className="px-6 py-4 text-center">
                                                    <span className="inline-flex min-w-[2.25rem] h-9 items-center justify-center rounded-full bg-brand-start/10 text-brand-start text-sm font-black border border-brand-start/15 tabular-nums">
                                                        {typeof p.visitCount === 'number' ? p.visitCount : 1}
                                                    </span>
                                                </td>
                                                <td className="px-6 py-4">
                                                    <p className="text-[13px] font-black text-[#1E293B]">{p.appointmentTime || '—'}</p>
                                                    <p className="text-[11px] font-bold text-[#94A3B8] mt-0.5 tabular-nums">{formatDateToDmy(p.appointmentDate) || '—'}</p>
                                                </td>
                                                <td className="px-6 py-4">
                                                    <span className={`px-3 py-1 rounded-full text-[10px] font-black uppercase tracking-wider ${p.status === 'Active' || p.status === 'Admitted' ? 'bg-emerald-50 text-emerald-600 border border-emerald-100' : 'bg-slate-50 text-slate-500 border border-slate-200'}`}>
                                                        {p.status}
                                                    </span>
                                                </td>
                                                <td className="px-6 py-4">
                                                    <div className="flex justify-center">
                                                        <button
                                                            type="button"
                                                            onClick={() => navigate(`/patients/reschedule/${p.id}`)}
                                                            className="flex items-center gap-2 bg-[#E8F5F3] text-[#2ab5b5] px-4 py-2 rounded-xl font-bold text-[11px] border border-[#B2DFDB] hover:bg-brand-gradient hover:text-white hover:border-transparent transition-all duration-300 shadow-sm"
                                                        >
                                                            <Clock size={14} />
                                                            RESCHEDULE
                                                        </button>
                                                    </div>
                                                </td>
                                            </tr>
                                        );
                                    })
                                )}
                            </tbody>
                        </table>
                    </div>
                </div>
            </div>

            {/* Excel Download Modal */}
            {showDownloadModal && (
                <div className="fixed inset-0 z-[200] bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-4">
                    <div className="bg-white w-full max-w-[400px] rounded-[32px] shadow-2xl flex flex-col overflow-hidden animate-in zoom-in-95 duration-300">
                        <div className="bg-brand-gradient p-6 text-white relative flex justify-between items-start">
                            <div className="flex flex-col gap-1.5 pt-1">
                                <div className="flex items-center gap-2 font-black text-lg tracking-tight">
                                    <Download size={20} />
                                    Download Directory
                                </div>
                                <p className="text-[10px] uppercase tracking-[0.1em] font-bold text-emerald-50">
                                    Select export timeframe
                                </p>
                            </div>
                            <button onClick={() => setShowDownloadModal(false)} className="w-8 h-8 rounded-full bg-white/20 flex items-center justify-center hover:bg-white/30 transition-colors shrink-0">
                                <svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round"><path d="M18 6 6 18"/><path d="m6 6 12 12"/></svg>
                            </button>
                        </div>
                        <div className="p-8 space-y-6">
                            <div className="space-y-3">
                                <label className="text-[10px] font-black text-[#1E293B] uppercase tracking-widest pl-1">Target Period</label>
                                <select
                                    value={downloadPeriod}
                                    onChange={(e) => setDownloadPeriod(e.target.value)}
                                    className="w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-3.5 text-sm font-bold text-slate-700 outline-none focus:border-brand-start cursor-pointer shadow-sm"
                                >
                                    <option value="All Time">All Time Records</option>
                                    <option value="Weekly">Past 7 Days</option>
                                    <option value="Monthly">Past 30 Days</option>
                                    <option value="Yearly">Past 1 Year</option>
                                    <option value="Custom">Custom Date Range</option>
                                </select>
                            </div>
                            {downloadPeriod === 'Custom' && (
                                <div className="space-y-3">
                                    <label className="text-[10px] font-black text-[#1E293B] uppercase tracking-widest pl-1">
                                        Custom Calendar Range
                                    </label>
                                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                                        <div className="space-y-1.5">
                                            <p className="text-[10px] font-black text-[#64748B] uppercase tracking-wider pl-1">From</p>
                                            <input
                                                type="date"
                                                value={customFromDate}
                                                max={customToDate || undefined}
                                                onChange={(e) => setCustomFromDate(e.target.value)}
                                                className="w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-3 text-sm font-bold text-slate-700 outline-none focus:border-brand-start focus:ring-2 focus:ring-brand-start/15"
                                            />
                                        </div>
                                        <div className="space-y-1.5">
                                            <p className="text-[10px] font-black text-[#64748B] uppercase tracking-wider pl-1">To</p>
                                            <input
                                                type="date"
                                                value={customToDate}
                                                min={customFromDate || undefined}
                                                onChange={(e) => setCustomToDate(e.target.value)}
                                                className="w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-3 text-sm font-bold text-slate-700 outline-none focus:border-brand-start focus:ring-2 focus:ring-brand-start/15"
                                            />
                                        </div>
                                    </div>
                                </div>
                            )}
                            <button onClick={exportToExcel} className="w-full py-4 rounded-xl bg-brand-gradient text-white font-black text-[11px] uppercase tracking-widest hover:scale-105 transition-all shadow-xl shadow-brand-start/20 flex justify-center items-center gap-2">
                                <Download size={16} /> Download Excel File
                            </button>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
};

export default PatientListPage;
