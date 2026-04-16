import React, { useState, useEffect } from 'react';
import { Plus, Check, X, ArrowRight, Activity, Clock, CheckCircle2, CheckSquare, Download, Calendar, Search } from 'lucide-react';
import { getReferralsData, updateReferralStatus, createReferral } from './mockReferralsStore';
import ExcelJS from 'exceljs';
import { isDateInExportRange, exportRangeLabel, parseRecordDate } from '../../utils/exportDateRange';
import { matchesMultiWordQuery } from '../../utils/textSearch';
import ReportExportModal from '../reports/components/ReportExportModal';

const AV = ['av-blue', 'av-teal', 'av-green', 'av-amber'];

const getInitials = (name) => {
    return name.split(' ').filter((_, i) => i < 2).map((w) => w[0]).join('').toUpperCase();
};

const getAvatarClass = (av) => {
    switch(av) {
        case 'av-blue': return 'bg-[#1a6b8a]/10 text-[#1a6b8a]';
        case 'av-teal': return 'bg-[#2ab5b5]/10 text-[#0F6E56]';
        case 'av-green': return 'bg-[#F0FDF4] text-[#16a34a]';
        case 'av-amber': return 'bg-[#FFFBEB] text-[#d97706]';
        default: return 'bg-gray-100 text-gray-600';
    }
};

const getBadgeClass = (status) => {
    switch(status) {
        case 'PENDING': return 'bg-[#FFFBEB] text-[#92400e] border-[#FDE68A]';
        case 'ACCEPTED': return 'bg-[#F0FDF4] text-[#065f46] border-[#A7F3D0]';
        case 'COMPLETED': return 'bg-[#EFF6FF] text-[#1e40af] border-[#BFDBFE]';
        case 'REJECTED': return 'bg-[#FEF2F2] text-[#991b1b] border-[#FECACA]';
        default: return 'bg-gray-100 text-gray-600 border-gray-200';
    }
};

const getBadgeLabel = (status) => {
    switch(status) {
        case 'PENDING': return 'Pending';
        case 'ACCEPTED': return 'Accepted';
        case 'COMPLETED': return 'Completed';
        case 'REJECTED': return 'Rejected';
        default: return status;
    }
};

const ReferralsPage = () => {
    const [data, setData] = useState([]);
    const [activeFilter, setActiveFilter] = useState('ALL');
    const [searchQ, setSearchQ] = useState('');
    const [isModalOpen, setIsModalOpen] = useState(false);
    const [toastMsg, setToastMsg] = useState('');
    const [exportPickerOpen, setExportPickerOpen] = useState(false);
    const [listDateFilter, setListDateFilter] = useState('');

    // Form states
    const [fFrom, setFFrom] = useState('');
    const [fTo, setFTo] = useState('');
    const [fPatient, setFPatient] = useState('');
    const [fReason, setFReason] = useState('');

    useEffect(() => {
        setData(getReferralsData());
    }, []);

    const showToast = (msg) => {
        setToastMsg(msg);
        setTimeout(() => setToastMsg(''), 3000);
    };

    const handleSetStatus = (id, newStatus) => {
        updateReferralStatus(id, newStatus);
        setData(getReferralsData());
        showToast(`#${id} marked as ${newStatus}`);
    };

    const handleSubmit = () => {
        if (!fFrom || !fTo || !fPatient || !fReason) {
            alert('Please fill all fields');
            return;
        }

        const fp = fFrom.split(' — ');
        const tp = fTo.split(' — ');
        const pp = fPatient.split(' — ');
        const idx = data.length;

        const newReferral = {
            id: 'REF-00' + (idx + 1),
            from: fp[0],
            fromSpec: fp[1] || 'Doctor',
            fav: AV[idx % 4],
            to: tp[0],
            toSpec: tp[1] || 'Doctor',
            tav: AV[(idx + 1) % 4],
            patient: pp[0],
            patMeta: pp[1] || '',
            pav: AV[(idx + 2) % 4],
            reason: fReason,
            status: 'PENDING',
            date: new Date().toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })
        };

        createReferral(newReferral);
        setData(getReferralsData());
        
        setIsModalOpen(false);
        setFFrom('');
        setFTo('');
        setFPatient('');
        setFReason('');
        
        if (activeFilter !== 'ALL' && activeFilter !== 'PENDING') {
            setActiveFilter('ALL');
        }
        
        showToast('Referral created successfully!');
    };

    const filteredData = data.filter((r) => {
        const statusOk = activeFilter === 'ALL' || r.status === activeFilter;
        const searchable = `${r.from} ${r.to} ${r.patient} ${r.reason ?? ''} ${r.id}`;
        const searchOk = !String(searchQ).trim() || matchesMultiWordQuery(searchable, searchQ);
        const rowDate = parseRecordDate(r.date);
        const rowDateIso = rowDate ? rowDate.toISOString().split('T')[0] : '';
        const dateOk = !listDateFilter || rowDateIso === listDateFilter;
        return statusOk && searchOk && dateOk;
    });

    const exportToExcel = async (exportTimeRange) => {
        const rowsForExport = filteredData.filter((r) =>
            isDateInExportRange(r.date, exportTimeRange)
        );
        if (rowsForExport.length === 0) {
            showToast('No referrals in the selected time range.');
            return;
        }

        const workbook = new ExcelJS.Workbook();
        const worksheet = workbook.addWorksheet('Referrals');

        worksheet.columns = [
            { header: 'Referral ID', key: 'id', width: 15 },
            { header: 'Date', key: 'date', width: 15 },
            { header: 'From Doctor', key: 'from', width: 25 },
            { header: 'From Specialty', key: 'fromSpec', width: 20 },
            { header: 'To Doctor', key: 'to', width: 25 },
            { header: 'To Specialty', key: 'toSpec', width: 20 },
            { header: 'Patient Name', key: 'patient', width: 25 },
            { header: 'Patient Info', key: 'patMeta', width: 20 },
            { header: 'Reason', key: 'reason', width: 30 },
            { header: 'Status', key: 'status', width: 15 }
        ];

        worksheet.addRows(rowsForExport);
        
        // Formatting header
        worksheet.getRow(1).font = { bold: true };

        const buffer = await workbook.xlsx.writeBuffer();
        const blob = new Blob([buffer], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' });
        const url = window.URL.createObjectURL(blob);
        const anchor = document.createElement('a');
        anchor.href = url;
        anchor.download = `Referrals_${exportRangeLabel(exportTimeRange)}_${new Date().toISOString().split('T')[0]}.xlsx`;
        anchor.click();
        window.URL.revokeObjectURL(url);
        
        showToast('Referrals exported successfully!');
    };

    return (
        <div className="p-8 lg:px-10 py-8 relative max-w-[1400px] w-full mx-auto">
            <ReportExportModal
                open={exportPickerOpen}
                onClose={() => setExportPickerOpen(false)}
                onConfirm={({ preset }) => void exportToExcel(preset)}
            />

            {/* Toast */}
            {toastMsg && (
                <div className="fixed top-8 right-8 z-50 flex items-center gap-2 bg-[#F0FDF4] text-[#065f46] border-[1.5px] border-[#10B981] rounded-2xl px-[18px] py-3 text-[13px] font-bold shadow-lg animate-fade-in">
                    <Check size={16} strokeWidth={2.5} />
                    <span>{toastMsg}</span>
                </div>
            )}

            {/* Header */}
            <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-4 mb-8">
                <div>
                    <h2 className="text-[28px] font-black text-[#1E293B] tracking-[-0.5px] mb-1.5">Referrals</h2>
                    <p className="text-sm font-medium text-[#64748B]">Manage and track all doctor-to-doctor patient referrals</p>
                </div>
                <div className="flex items-center gap-3">
                    <button 
                        type="button"
                        onClick={() => setExportPickerOpen(true)}
                        className="bg-white border-[1.5px] border-[#E2E8F0] text-[#1a6b8a] py-[11px] px-[18px] rounded-2xl font-black text-[13px] tracking-[0.02em] flex items-center justify-center gap-2 hover:border-[#1a6b8a] hover:bg-[#1a6b8a]/5 shadow-[0_4px_12px_rgba(0,0,0,0.02)] transition-all"
                    >
                        <Download size={16} strokeWidth={2.5} /> <span className="hidden sm:inline">Export File</span>
                    </button>
                    <button 
                        onClick={() => setIsModalOpen(true)}
                        className="bg-gradient-to-br from-[#1a6b8a] to-[#2ab5b5] text-white border-none py-[12px] px-[24px] rounded-2xl font-black text-[13px] tracking-[0.02em] flex items-center gap-2 shadow-[0_10px_20px_-10px_rgba(26,107,138,0.5)] hover:brightness-105 hover:-translate-y-px hover:shadow-[0_14px_24px_-10px_rgba(26,107,138,0.5)] transition-all"
                    >
                        <Plus size={16} strokeWidth={2.5} /> New Referral
                    </button>
                </div>
            </div>

            {/* Stats Grid */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
                <div className="bg-white rounded-[24px] border border-[#E2E8F0] p-5 shadow-[0_1px_4px_rgba(0,0,0,0.03)]">
                    <div className="w-[42px] h-[42px] rounded-xl flex items-center justify-center mb-3.5 bg-gradient-to-br from-[#EFF8FF] to-[#E0F0FF]">
                        <Activity size={20} strokeWidth={2} color="#1a6b8a" />
                    </div>
                    <div className="text-[30px] font-black text-[#1E293B] tracking-[-1px] leading-none mb-1.5">{data.length}</div>
                    <div className="text-xs font-bold text-[#64748B] uppercase tracking-[0.05em]">Total Referrals</div>
                    <div className="text-[11px] font-semibold text-[#10b981] mt-2">↑ All time</div>
                </div>

                <div className="bg-white rounded-[24px] border border-[#E2E8F0] p-5 shadow-[0_1px_4px_rgba(0,0,0,0.03)]">
                    <div className="w-[42px] h-[42px] rounded-xl flex items-center justify-center mb-3.5 bg-[#FFFBEB]">
                        <Clock size={20} strokeWidth={2} color="#d97706" />
                    </div>
                    <div className="text-[30px] font-black text-[#d97706] tracking-[-1px] leading-none mb-1.5">{data.filter(r=>r.status==='PENDING').length}</div>
                    <div className="text-xs font-bold text-[#64748B] uppercase tracking-[0.05em]">Awaiting Response</div>
                    <div className="text-[11px] font-semibold text-[#d97706] mt-2">Action needed</div>
                </div>

                <div className="bg-white rounded-[24px] border border-[#E2E8F0] p-5 shadow-[0_1px_4px_rgba(0,0,0,0.03)]">
                    <div className="w-[42px] h-[42px] rounded-xl flex items-center justify-center mb-3.5 bg-[#F0FDF4]">
                        <CheckCircle2 size={20} strokeWidth={2} color="#16a34a" />
                    </div>
                    <div className="text-[30px] font-black text-[#16a34a] tracking-[-1px] leading-none mb-1.5">{data.filter(r=>r.status==='ACCEPTED').length}</div>
                    <div className="text-xs font-bold text-[#64748B] uppercase tracking-[0.05em]">Accepted</div>
                    <div className="text-[11px] font-semibold text-[#10b981] mt-2">In progress</div>
                </div>

                <div className="bg-white rounded-[24px] border border-[#E2E8F0] p-5 shadow-[0_1px_4px_rgba(0,0,0,0.03)]">
                    <div className="w-[42px] h-[42px] rounded-xl flex items-center justify-center mb-3.5 bg-[#F0FDFA]">
                        <CheckSquare size={20} strokeWidth={2} color="#0F6E56" />
                    </div>
                    <div className="text-[30px] font-black text-[#0F6E56] tracking-[-1px] leading-none mb-1.5">{data.filter(r=>r.status==='COMPLETED').length}</div>
                    <div className="text-xs font-bold text-[#64748B] uppercase tracking-[0.05em]">Completed</div>
                    <div className="text-[11px] font-semibold text-[#10b981] mt-2">Successfully closed</div>
                </div>
            </div>

            {/* Section Bar & Filters */}
            <div className="flex flex-wrap items-center justify-between gap-4 mb-4">
                <h3 className="text-base font-black text-[#1E293B]">All Referrals</h3>
                <div className="flex flex-wrap items-center gap-2">
                    <div className="relative">
                        <Search size={18} className="absolute left-4 top-1/2 -translate-y-1/2 text-[#94A3B8]" />
                        <input
                            type="text"
                            value={searchQ}
                            onChange={(e) => setSearchQ(e.target.value)}
                            placeholder="Search patient name..."
                            className="bg-white border border-[#E2E8F0] rounded-[12px] pl-12 pr-4 py-3 text-[14px] font-bold text-[#1E293B] outline-none focus:border-[#1a6b8a] focus:ring-2 focus:ring-[#1a6b8a]/10 w-[240px] sm:w-[320px]"
                            aria-label="Search by patient name"
                        />
                    </div>
                    <div className="flex items-center gap-2 bg-white border border-[#E2E8F0] rounded-[12px] px-4 py-2.5">
                        <Calendar size={18} className="text-[#1a6b8a]" />
                        <input
                            type="date"
                            value={listDateFilter}
                            onChange={(e) => setListDateFilter(e.target.value)}
                            className="bg-transparent border-none outline-none text-[14px] font-bold text-[#1E293B] cursor-pointer min-w-[165px]"
                            aria-label="Filter referrals by date"
                        />
                        {listDateFilter && (
                            <button
                                type="button"
                                onClick={() => setListDateFilter('')}
                                className="text-[#94A3B8] hover:text-[#1a6b8a] transition-colors"
                                aria-label="Clear date filter"
                            >
                                <X size={16} />
                            </button>
                        )}
                    </div>
                    <div className="flex flex-wrap gap-1.5">
                    {['ALL', 'PENDING', 'ACCEPTED', 'COMPLETED', 'REJECTED'].map((filterItem) => (
                        <button
                            key={filterItem}
                            onClick={() => setActiveFilter(filterItem)}
                            className={`px-4 py-[7px] rounded-[10px] text-xs font-bold tracking-[0.01em] transition-all border
                                ${activeFilter === filterItem 
                                    ? 'bg-gradient-to-br from-[#1a6b8a] to-[#2ab5b5] text-white border-transparent shadow-[0_4px_12px_-4px_rgba(26,107,138,0.4)]' 
                                    : 'bg-white border-[#E2E8F0] text-[#475569] hover:border-[#2ab5b5] hover:text-[#1a6b8a]'
                                }
                            `}
                        >
                            {filterItem === 'ALL' ? 'All' : filterItem.charAt(0) + filterItem.slice(1).toLowerCase()}
                        </button>
                    ))}
                    </div>
                </div>
            </div>

            {/* Table */}
            <div className="bg-white rounded-[28px] border border-[#E2E8F0] shadow-[0_1px_4px_rgba(0,0,0,0.03)] overflow-x-auto mb-6 scrollbar-hide">
                <table className="w-full text-left border-collapse min-w-[900px]">
                    <thead>
                        <tr className="bg-[#F8FAFC] border-b border-[#E2E8F0] text-[10px] uppercase font-black text-[#64748B] tracking-[0.15em]">
                            <th className="px-5 py-3.5 w-[18%]">From Doctor</th>
                            <th className="px-5 py-3.5 w-[5%]"></th>
                            <th className="px-5 py-3.5 w-[18%]">To Doctor</th>
                            <th className="px-5 py-3.5 w-[15%]">Patient</th>
                            <th className="px-5 py-3.5 w-[22%]">Reason</th>
                            <th className="px-5 py-3.5 w-[10%]">Status</th>
                            <th className="px-5 py-3.5 w-[12%] text-right">Actions</th>
                        </tr>
                    </thead>
                    <tbody>
                        {filteredData.length === 0 ? (
                            <tr>
                                <td colSpan="7" className="px-10 py-10 text-center text-[#94A3B8] text-[13px] font-semibold">
                                    No referrals found.
                                </td>
                            </tr>
                        ) : (
                            filteredData.map((r) => (
                                <tr key={r.id} className="border-b border-[#F1F5F9] hover:bg-[#F8FAFC] transition-colors last:border-b-0">
                                    <td className="px-5 py-3.5 align-middle">
                                        <div className="flex items-center gap-2.5">
                                            <div className={`w-[34px] h-[34px] rounded-full flex items-center justify-center text-[11px] font-black shrink-0 border-2 border-white shadow-[0_0_0_1px_#E2E8F0] ${getAvatarClass(r.fav)}`}>
                                                {getInitials(r.from)}
                                            </div>
                                            <div>
                                                <div className="text-[13px] font-extrabold text-[#1E293B]">{r.from}</div>
                                                <div className="text-[11px] font-semibold text-[#64748B] mt-px">{r.fromSpec}</div>
                                            </div>
                                        </div>
                                    </td>
                                    <td className="px-5 py-3.5 align-middle text-center w-[60px]">
                                        <ArrowRight size={18} className="text-[#2ab5b5] mx-auto" />
                                    </td>
                                    <td className="px-5 py-3.5 align-middle">
                                        <div className="flex items-center gap-2.5">
                                            <div className={`w-[34px] h-[34px] rounded-full flex items-center justify-center text-[11px] font-black shrink-0 border-2 border-white shadow-[0_0_0_1px_#E2E8F0] ${getAvatarClass(r.tav)}`}>
                                                {getInitials(r.to)}
                                            </div>
                                            <div>
                                                <div className="text-[13px] font-extrabold text-[#1E293B]">{r.to}</div>
                                                <div className="text-[11px] font-semibold text-[#64748B] mt-px">{r.toSpec}</div>
                                            </div>
                                        </div>
                                    </td>
                                    <td className="px-5 py-3.5 align-middle">
                                        <div className="text-[13px] font-extrabold text-[#1E293B]">{r.patient}</div>
                                        <div className="text-[11px] font-semibold text-[#94A3B8] mt-0.5">{r.patMeta}</div>
                                    </td>
                                    <td className="px-5 py-3.5 align-middle">
                                        <div className="text-xs font-medium text-[#64748B] leading-relaxed max-w-[200px]">
                                            {r.reason}
                                        </div>
                                    </td>
                                    <td className="px-5 py-3.5 align-middle">
                                        <span className={`text-[10px] font-black px-3 py-1 rounded-[20px] tracking-[0.05em] inline-block uppercase border ${getBadgeClass(r.status)}`}>
                                            {getBadgeLabel(r.status)}
                                        </span>
                                    </td>
                                    <td className="px-5 py-3.5 align-middle">
                                        <div className="flex gap-1.5 items-center justify-end">
                                            {r.status === 'PENDING' && (
                                                <>
                                                    <button onClick={() => handleSetStatus(r.id, 'ACCEPTED')} className="text-[11px] font-extrabold px-3.5 py-1.5 rounded-[10px] border-[1.5px] border-[#10B981] text-[#065f46] bg-[#F0FDF4] hover:bg-[#dcfce7] transition-colors whitespace-nowrap">Accept</button>
                                                    <button onClick={() => handleSetStatus(r.id, 'REJECTED')} className="text-[11px] font-extrabold px-3.5 py-1.5 rounded-[10px] border-[1.5px] border-[#ef4444] text-[#991b1b] bg-[#FEF2F2] hover:bg-[#fee2e2] transition-colors whitespace-nowrap">Reject</button>
                                                </>
                                            )}
                                            {r.status === 'ACCEPTED' && (
                                                <button onClick={() => handleSetStatus(r.id, 'COMPLETED')} className="text-[11px] font-extrabold px-3.5 py-1.5 rounded-[10px] border-[1.5px] border-[#2ab5b5] text-[#0F6E56] bg-[#F0FDFA] hover:bg-[#ccfbf1] transition-colors whitespace-nowrap">Complete</button>
                                            )}
                                            {r.status !== 'PENDING' && r.status !== 'ACCEPTED' && (
                                                <span className="text-[#94A3B8] font-bold">—</span>
                                            )}
                                        </div>
                                    </td>
                                </tr>
                            ))
                        )}
                    </tbody>
                </table>
            </div>



            {/* Modal */}
            {isModalOpen && (
                <div className="fixed inset-0 bg-slate-900/40 z-50 flex items-center md:items-start justify-center p-4 md:pt-16">
                    <div className="bg-white rounded-[28px] p-6 md:p-8 w-full max-w-[520px] border border-[#E2E8F0] shadow-[0_24px_48px_-12px_rgba(0,0,0,0.18)] animate-fade-in-up">
                        <div className="flex items-center justify-between mb-6">
                            <h3 className="text-[20px] font-black text-[#1E293B] tracking-[-0.3px]">Create New Referral</h3>
                            <button onClick={() => setIsModalOpen(false)} className="w-[34px] h-[34px] rounded-[10px] border-[1.5px] border-[#E2E8F0] bg-white flex items-center justify-center text-[#64748B] hover:border-[#ef4444] hover:text-[#ef4444] transition-colors">
                                <X size={20} />
                            </button>
                        </div>

                        <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5 mb-3.5">
                            <div>
                                <label className="block text-[12px] font-extrabold text-[#1E293B] mb-1.5 tracking-[0.02em] uppercase">From Doctor</label>
                                <select value={fFrom} onChange={e => setFFrom(e.target.value)} className="w-full rounded-[14px] border-[1.5px] border-[#E2E8F0] bg-[#F8FAFC] text-[#1E293B] text-[13px] font-medium px-3.5 py-2.5 outline-none focus:border-[#2ab5b5] focus:bg-white focus:ring-[4px] focus:ring-[#2ab5b5]/10 transition-all">
                                    <option value="">Select doctor</option>
                                    <option>Dr. D. Shah — Cardiologist</option>
                                    <option>Dr. P. Joshi — General Physician</option>
                                    <option>Dr. N. Kumar — Pediatrician</option>
                                    <option>Dr. S. Mehta — Orthopedic</option>
                                </select>
                            </div>
                            <div>
                                <label className="block text-[12px] font-extrabold text-[#1E293B] mb-1.5 tracking-[0.02em] uppercase">To Doctor</label>
                                <select value={fTo} onChange={e => setFTo(e.target.value)} className="w-full rounded-[14px] border-[1.5px] border-[#E2E8F0] bg-[#F8FAFC] text-[#1E293B] text-[13px] font-medium px-3.5 py-2.5 outline-none focus:border-[#2ab5b5] focus:bg-white focus:ring-[4px] focus:ring-[#2ab5b5]/10 transition-all">
                                    <option value="">Select doctor</option>
                                    <option>Dr. R. Mehta — Neurologist</option>
                                    <option>Dr. S. Kapoor — Orthopedic</option>
                                    <option>Dr. A. Verma — Dermatologist</option>
                                    <option>Dr. D. Shah — Cardiologist</option>
                                </select>
                            </div>
                        </div>

                        <div className="mb-3.5">
                            <label className="block text-[12px] font-extrabold text-[#1E293B] mb-1.5 tracking-[0.02em] uppercase">Patient</label>
                            <select value={fPatient} onChange={e => setFPatient(e.target.value)} className="w-full rounded-[14px] border-[1.5px] border-[#E2E8F0] bg-[#F8FAFC] text-[#1E293B] text-[13px] font-medium px-3.5 py-2.5 outline-none focus:border-[#2ab5b5] focus:bg-white focus:ring-[4px] focus:ring-[#2ab5b5]/10 transition-all">
                                <option value="">Select patient</option>
                                <option>Arjun Patel — M, 34 yrs</option>
                                <option>Meera Verma — F, 28 yrs</option>
                                <option>Ravi Trivedi — M, 52 yrs</option>
                                <option>Priya Sharma — F, 41 yrs</option>
                                <option>Suresh Nair — M, 60 yrs</option>
                            </select>
                        </div>

                        <div className="mb-6">
                            <label className="block text-[12px] font-extrabold text-[#1E293B] mb-1.5 tracking-[0.02em] uppercase">Reason for Referral</label>
                            <textarea value={fReason} onChange={e => setFReason(e.target.value)} placeholder="Describe why this patient is being referred..." className="w-full rounded-[14px] border-[1.5px] border-[#E2E8F0] bg-[#F8FAFC] text-[#1E293B] text-[13px] font-medium px-3.5 py-2.5 outline-none focus:border-[#2ab5b5] focus:bg-white focus:ring-[4px] focus:ring-[#2ab5b5]/10 transition-all resize-y min-h-[80px] leading-relaxed"></textarea>
                        </div>

                        <div className="flex justify-end gap-2.5 pt-5 border-t border-[#F1F5F9]">
                            <button onClick={() => setIsModalOpen(false)} className="bg-white border-[1.5px] border-[#E2E8F0] text-[#64748B] px-5 py-2.5 rounded-[14px] text-[13px] font-extrabold hover:border-[#1a6b8a] hover:text-[#1a6b8a] transition-colors">
                                Cancel
                            </button>
                            <button onClick={handleSubmit} className="bg-gradient-to-br from-[#1a6b8a] to-[#2ab5b5] text-white border-none px-5 py-2.5 rounded-[14px] text-[13px] font-extrabold flex items-center gap-2 hover:brightness-105 transition-all shadow-sm">
                                <Plus size={14} strokeWidth={2.5} />
                                Send Referral
                            </button>
                        </div>
                    </div>
                </div>
            )}

        </div>
    );
};

export default ReferralsPage;
