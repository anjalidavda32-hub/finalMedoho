import React, { useState, useEffect, useRef } from 'react';
import { 
    Search, Calendar, Clock, User,
    CheckCircle2, XCircle,
    AlertCircle, X, Info, FileSpreadsheet, ChevronDown, Phone, Mail
} from 'lucide-react';
import ExcelJS from 'exceljs';
import { getFollowUpList, updateFollowUp } from '../mockFollowUpStore';
import { getPatientList } from '../../patients/mockPatientStore';

const getTodayDate = () => {
    const now = new Date();
    const tzOffsetMs = now.getTimezoneOffset() * 60 * 1000;
    return new Date(now.getTime() - tzOffsetMs).toISOString().split('T')[0];
};

const SNAP_MIN = 15;

const snapDayMinutesToQuarterStep = (totalMinutes) => {
    let m = Math.round(totalMinutes / SNAP_MIN) * SNAP_MIN;
    m = Math.min(23 * 60 + 45, Math.max(0, m));
    const h = Math.floor(m / 60);
    const min = m % 60;
    return `${String(h).padStart(2, '0')}:${String(min).padStart(2, '0')}`;
};

/** Convert stored follow-up time (e.g. "10:00 AM" or "14:30") to HH:MM, snapped to 15 min */
const followUpTimeToInput24h = (t) => {
    if (!t || typeof t !== 'string') return '10:00';
    const trimmed = t.trim();
    const m24 = trimmed.match(/^(\d{1,2}):(\d{2})$/);
    if (m24) {
        const h = Math.min(23, Math.max(0, parseInt(m24[1], 10)));
        const min = Math.min(59, Math.max(0, parseInt(m24[2], 10)));
        return snapDayMinutesToQuarterStep(h * 60 + min);
    }
    const m12 = trimmed.match(/^(\d{1,2}):(\d{2})\s*(AM|PM)$/i);
    if (m12) {
        let h = parseInt(m12[1], 10);
        const min = parseInt(m12[2], 10);
        const ap = m12[3].toUpperCase();
        if (ap === 'PM' && h !== 12) h += 12;
        if (ap === 'AM' && h === 12) h = 0;
        return snapDayMinutesToQuarterStep(h * 60 + min);
    }
    return '10:00';
};

/** Save as "10:00 AM" style to match existing follow-up rows */
const input24hToAmPm = (hhmm) => {
    const [hs, ms] = hhmm.split(':');
    const h24 = parseInt(hs, 10);
    const min = parseInt(ms, 10);
    const period = h24 >= 12 ? 'PM' : 'AM';
    let h12 = h24 % 12;
    if (h12 === 0) h12 = 12;
    return `${h12}:${String(min).padStart(2, '0')} ${period}`;
};

/** Every 15 minutes — works the same in all browsers (native time+step does not) */
const RESCHEDULE_TIME_SLOTS = (() => {
    const slots = [];
    for (let h = 0; h < 24; h++) {
        for (const m of [0, 15, 30, 45]) {
            const value = `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
            slots.push({ value, label: input24hToAmPm(value) });
        }
    }
    return slots;
})();

/** Parse YYYY-MM-DD to local Date at midnight, or null */
const parseYmd = (s) => {
    if (!s || typeof s !== 'string') return null;
    const parts = s.trim().split('-');
    if (parts.length < 3) return null;
    const y = Number(parts[0]);
    const m = Number(parts[1]);
    const d = Number(parts[2]);
    if (!y || !m || !d) return null;
    const date = new Date(y, m - 1, d);
    if (Number.isNaN(date.getTime())) return null;
    return date;
};

const startOfWeekMonday = (d) => {
    const x = new Date(d.getFullYear(), d.getMonth(), d.getDate());
    const day = x.getDay();
    const offset = day === 0 ? -6 : 1 - day;
    x.setDate(x.getDate() + offset);
    x.setHours(0, 0, 0, 0);
    return x;
};

/** Whether follow-up date falls in the chosen period (anchor = reference date from picker) */
const followUpMatchesPeriod = (followUpDateStr, anchorYmd, period) => {
    if (period === 'all') return true;
    const fu = parseYmd(followUpDateStr);
    const anchor = parseYmd(anchorYmd);
    if (!fu) return false;
    if (!anchor) return true;
    if (period === 'week') {
        const start = startOfWeekMonday(anchor);
        const end = new Date(start);
        end.setDate(start.getDate() + 6);
        end.setHours(23, 59, 59, 999);
        const t = fu.getTime();
        return t >= start.getTime() && t <= end.getTime();
    }
    if (period === 'month') {
        return fu.getFullYear() === anchor.getFullYear() && fu.getMonth() === anchor.getMonth();
    }
    if (period === 'year') {
        return fu.getFullYear() === anchor.getFullYear();
    }
    return true;
};

const EXCEL_EXPORT_CHOICES = [
    { id: 'all', label: 'All dates' },
    { id: 'week', label: 'This week' },
    { id: 'month', label: 'This month' },
    { id: 'year', label: 'This year' },
    { id: 'custom', label: 'Custom date range' }
];

const FollowUpListPage = () => {
    const [followUps, setFollowUps] = useState([]);
    const [searchTerm, setSearchTerm] = useState('');
    const [statusFilter, setStatusFilter] = useState('All');
    const [selectedDate, setSelectedDate] = useState(getTodayDate());
    const [hasUserChangedDate, setHasUserChangedDate] = useState(false);
    const [excelMenuOpen, setExcelMenuOpen] = useState(false);
    const excelMenuRef = useRef(null);
    const [activeActionId, setActiveActionId] = useState(null);
    const [rejectTarget, setRejectTarget] = useState(null);
    const [rescheduleTarget, setRescheduleTarget] = useState(null);
    const [rejectReason, setRejectReason] = useState('Very expensive hospital');
    const [rejectOtherReason, setRejectOtherReason] = useState('');
    const [rescheduleDate, setRescheduleDate] = useState(getTodayDate());
    const [rescheduleTime, setRescheduleTime] = useState('10:00');
    const [rescheduleReason, setRescheduleReason] = useState('Patient requested another slot');
    const [rescheduleOtherReason, setRescheduleOtherReason] = useState('');
    const [reasonViewTarget, setReasonViewTarget] = useState(null);
    const [contactTarget, setContactTarget] = useState(null);
    const [customExportFrom, setCustomExportFrom] = useState('');
    const [customExportTo, setCustomExportTo] = useState('');

    useEffect(() => {
        const load = () => setFollowUps(getFollowUpList());
        load();
        const onChanged = () => load();
        const onStorage = (e) => {
            if (e.key === 'medoho_mock_follow_ups' || e.key === 'medoho_mock_patients') {
                load();
            }
        };
        const onPatientsChanged = () => load();
        window.addEventListener('medoho-followups-changed', onChanged);
        window.addEventListener('medoho-patients-changed', onPatientsChanged);
        window.addEventListener('storage', onStorage);
        return () => {
            window.removeEventListener('medoho-followups-changed', onChanged);
            window.removeEventListener('medoho-patients-changed', onPatientsChanged);
            window.removeEventListener('storage', onStorage);
        };
    }, []);

    useEffect(() => {
        if (!excelMenuOpen) return;
        const close = (e) => {
            if (excelMenuRef.current && !excelMenuRef.current.contains(e.target)) {
                setExcelMenuOpen(false);
            }
        };
        const onKey = (e) => {
            if (e.key === 'Escape') setExcelMenuOpen(false);
        };
        document.addEventListener('mousedown', close);
        document.addEventListener('keydown', onKey);
        return () => {
            document.removeEventListener('mousedown', close);
            document.removeEventListener('keydown', onKey);
        };
    }, [excelMenuOpen]);

    const refreshFollowUps = () => setFollowUps(getFollowUpList());

    const openContactModal = (fu) => {
        const patient = getPatientList().find((p) => p.id === fu.patientId);
        setContactTarget({
            ...fu,
            phone: patient?.phone || '',
            email: patient?.email || '',
            address: patient?.address || ''
        });
    };

    const applyComplete = (fu) => {
        updateFollowUp(fu.id, { status: 'Completed' });
        refreshFollowUps();
        setActiveActionId(null);
    };

    const openRejectModal = (fu) => {
        setRejectTarget(fu);
        setRejectReason('Very expensive hospital');
        setRejectOtherReason('');
        setActiveActionId(null);
    };

    const submitReject = () => {
        if (!rejectTarget) return;
        const finalReason = rejectReason === 'Other' ? rejectOtherReason.trim() : rejectReason;
        updateFollowUp(rejectTarget.id, { status: 'Rejected', rejectionReason: finalReason || 'Other' });
        refreshFollowUps();
        setRejectTarget(null);
    };

    const openRescheduleModal = (fu) => {
        setRescheduleTarget(fu);
        setRescheduleDate(fu.followUpDate || getTodayDate());
        setRescheduleTime(followUpTimeToInput24h(fu.time || '10:00'));
        setRescheduleReason('Patient requested another slot');
        setRescheduleOtherReason('');
        setActiveActionId(null);
    };

    const submitReschedule = () => {
        if (!rescheduleTarget) return;
        const finalRescheduleReason =
            rescheduleReason === 'Other' ? rescheduleOtherReason.trim() : rescheduleReason;
        updateFollowUp(rescheduleTarget.id, {
            status: 'Rescheduled',
            followUpDate: rescheduleDate,
            time: input24hToAmPm(rescheduleTime),
            rescheduleReason: finalRescheduleReason || 'Other'
        });
        refreshFollowUps();
        setRescheduleTarget(null);
    };

    const filteredFollowUps = followUps.filter((fu) => {
        const matchesSearch =
            fu.patientName.toLowerCase().includes(searchTerm.toLowerCase()) ||
            fu.id.toLowerCase().includes(searchTerm.toLowerCase());
        const matchesStatus = statusFilter === 'All' || fu.status === statusFilter;
        const matchesDate =
            !hasUserChangedDate || !selectedDate || fu.followUpDate === selectedDate;
        return matchesSearch && matchesStatus && matchesDate;
    });

    const exportToExcel = async (period, customRange = null) => {
        const exportRows = followUps.filter((fu) => {
            const matchesSearch =
                fu.patientName.toLowerCase().includes(searchTerm.toLowerCase()) ||
                fu.id.toLowerCase().includes(searchTerm.toLowerCase());
            const matchesStatus = statusFilter === 'All' || fu.status === statusFilter;
            const matchesExcelRange =
                period === 'custom'
                    ? Boolean(
                          customRange?.from &&
                              customRange?.to &&
                              fu.followUpDate >= customRange.from &&
                              fu.followUpDate <= customRange.to
                      )
                    : followUpMatchesPeriod(fu.followUpDate, selectedDate, period);
            return matchesSearch && matchesStatus && matchesExcelRange;
        });

        const workbook = new ExcelJS.Workbook();
        const worksheet = workbook.addWorksheet('Follow-ups');

        worksheet.columns = [
            { header: 'Follow-up ID', key: 'id', width: 22 },
            { header: 'Patient ID', key: 'patientId', width: 14 },
            { header: 'Patient Name', key: 'patientName', width: 26 },
            { header: 'Doctor ID', key: 'doctorId', width: 12 },
            { header: 'Doctor Name', key: 'doctorName', width: 24 },
            { header: 'Last Visit Date', key: 'lastVisitDate', width: 16 },
            { header: 'Follow-Up Date', key: 'followUpDate', width: 16 },
            { header: 'Time', key: 'time', width: 12 },
            { header: 'Reason', key: 'reason', width: 30 },
            { header: 'Notes', key: 'notes', width: 36 },
            { header: 'Status', key: 'status', width: 14 },
            { header: 'Reject Reason', key: 'rejectionReason', width: 32 },
            { header: 'Reschedule Reason', key: 'rescheduleReason', width: 32 },
            { header: 'Reminder Required', key: 'reminderRequired', width: 18 }
        ];

        const rows = exportRows.map((fu) => ({
            id: fu.id ?? '',
            patientId: fu.patientId ?? '',
            patientName: fu.patientName ?? '',
            doctorId: fu.doctorId ?? '',
            doctorName: fu.doctorName ?? '',
            lastVisitDate: fu.lastVisitDate ?? '',
            followUpDate: fu.followUpDate ?? '',
            time: fu.time ?? '',
            reason: fu.reason ?? '',
            notes: fu.notes ?? '',
            status: fu.status ?? '',
            rejectionReason: fu.rejectionReason ?? '',
            rescheduleReason: fu.rescheduleReason ?? '',
            reminderRequired:
                fu.reminderRequired === true ? 'Yes' : fu.reminderRequired === false ? 'No' : ''
        }));

        worksheet.addRows(rows);
        worksheet.getRow(1).font = { bold: true };

        const buffer = await workbook.xlsx.writeBuffer();
        const blob = new Blob([buffer], {
            type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'
        });
        const url = window.URL.createObjectURL(blob);
        const anchor = document.createElement('a');
        anchor.href = url;
        const periodSlug = period === 'custom' ? 'custom' : period;
        let rangePart = selectedDate || getTodayDate();
        if (period === 'month') rangePart = rangePart.slice(0, 7);
        if (period === 'year') rangePart = rangePart.slice(0, 4);
        if (period === 'custom' && customRange?.from && customRange?.to) {
            rangePart = `${customRange.from}_to_${customRange.to}`;
        }
        anchor.download = `Follow-ups_${periodSlug}_${rangePart}.xlsx`;
        anchor.click();
        window.URL.revokeObjectURL(url);
    };

    const getStatusStyle = (status) => {
        switch (status) {
            case 'Completed': return "bg-emerald-50 text-emerald-600 border-emerald-100";
            case 'Missed':
            case 'Rejected':
                return "bg-rose-50 text-rose-600 border-rose-100";
            case 'Rescheduled': return "bg-blue-50 text-blue-600 border-blue-100";
            default: return "bg-amber-50 text-amber-600 border-amber-100";
        }
    };

    const reasonDetail = reasonViewTarget;
    const reasonDetailStatus = reasonDetail ? reasonDetail.status : null;

    return (
        <div className="min-h-screen bg-[#F8FAFC] px-3 py-3 sm:px-4 sm:py-4 md:px-5 md:py-5 lg:px-6 max-w-[100vw] overflow-x-hidden">
            <div className="max-w-[1440px] mx-auto w-full min-w-0">
                
                {/* Header */}
                    <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-3 mb-4 sm:mb-5">
                        <div>
                            <div className="flex items-center gap-2 mb-2">
                                <span className="px-3 py-1 bg-brand-start/10 text-brand-start rounded-full text-[10px] font-black uppercase tracking-widest">
                                    Patient Retention
                                </span>
                            </div>
                            <h1 className="text-2xl sm:text-3xl font-black text-[#1E293B] tracking-tight mb-2 break-words">Follow-Up Management</h1>
                            <p className="text-[#64748B] font-medium flex items-center gap-2">
                                <Clock size={16} /> Track and manage patient return visits and health milestones
                            </p>
                        </div>
                    </div>

                    {/* Stats Summary */}
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 mb-4 sm:mb-5">
                        {[
                            { label: "Pending Today", val: "5", icon: <Clock size={20}/>, color: "text-amber-500", bg: "bg-amber-50" },
                            { label: "Completed", val: "28", icon: <CheckCircle2 size={20}/>, color: "text-emerald-500", bg: "bg-emerald-50" },
                            { label: "Missed Visits", val: "3", icon: <XCircle size={20}/>, color: "text-rose-500", bg: "bg-rose-50" },
                            { label: "Total Managed", val: "156", icon: <User size={20}/>, color: "text-brand-start", bg: "bg-brand-start/10" }
                        ].map((stat, i) => (
                            <div key={i} className="bg-white p-4 rounded-2xl border border-[#E2E8F0] shadow-sm flex items-center gap-3">
                                <div className={`w-10 h-10 sm:w-11 sm:h-11 ${stat.bg} ${stat.color} rounded-xl flex items-center justify-center shrink-0`}>{stat.icon}</div>
                                <div>
                                    <p className="text-[10px] font-black uppercase tracking-widest text-[#94A3B8] mb-0.5">{stat.label}</p>
                                    <p className="text-xl font-black text-[#1E293B]">{stat.val}</p>
                                </div>
                            </div>
                        ))}
                    </div>

                    {/* Filters & Actions bar — compact; xl+ single row */}
                    <div className="bg-gradient-to-r from-white via-[#f8fffe] to-white rounded-xl border border-[#E2E8F0] shadow-sm p-2 sm:p-3 mb-4 sm:mb-5">
                        <div className="flex flex-col lg:flex-row lg:items-center lg:gap-3 gap-2.5 w-full min-w-0">
                            <div className="flex flex-col sm:flex-row sm:items-stretch gap-2 min-w-0 lg:flex-1 lg:min-w-[280px]">
                                <div className="relative flex-1 min-w-0 max-w-full group">
                                    <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-[#94A3B8] group-focus-within:text-brand-start transition-colors pointer-events-none z-[1]" size={17} />
                                    <input 
                                        type="text" 
                                        placeholder="Search by patient name or ID..."
                                        value={searchTerm}
                                        onChange={(e) => setSearchTerm(e.target.value)}
                                        className="w-full h-10 min-w-0 bg-slate-50 border border-slate-200 rounded-lg py-0 pl-10 pr-3 text-sm outline-none font-medium focus:bg-white focus:border-brand-start/30 focus:ring-1 focus:ring-brand-start/15 transition-all"
                                    />
                                </div>
                                <label htmlFor="followup-date-filter" className="relative flex items-center gap-0 shrink-0 w-full sm:w-[200px] lg:w-[200px] h-10 rounded-lg border border-[#E2E8F0] bg-slate-50 pl-3 pr-2 focus-within:bg-white focus-within:border-brand-start/30 focus-within:ring-1 focus-within:ring-brand-start/15 transition-all cursor-pointer">
                                    <Calendar className="text-brand-start/80 shrink-0 pointer-events-none" size={18} aria-hidden />
                                    <input
                                        id="followup-date-filter"
                                        type="date"
                                        value={selectedDate}
                                        onChange={(e) => {
                                            setSelectedDate(e.target.value);
                                            setHasUserChangedDate(true);
                                        }}
                                        className="flex-1 min-w-0 h-full bg-transparent py-0 pl-2 pr-0 text-[13px] font-bold text-[#475569] outline-none cursor-pointer"
                                    />
                                </label>
                            </div>
                            <div className="flex flex-wrap items-center gap-1.5 lg:flex-1 lg:justify-center min-w-0 lg:px-1">
                                {['All', 'Pending', 'Completed', 'Rejected', 'Rescheduled'].map(status => (
                                    <button
                                        type="button"
                                        key={status}
                                        onClick={() => setStatusFilter(status)}
                                        className={`px-2.5 sm:px-3 py-1.5 rounded-lg text-[10px] sm:text-[11px] font-black uppercase tracking-widest transition-all whitespace-nowrap border shrink-0 ${
                                            statusFilter === status 
                                            ? 'bg-brand-gradient text-white border-transparent shadow-sm shadow-brand-start/20' 
                                            : 'bg-white text-[#0f766e] border-[#99f6e4] hover:bg-[#f0fdfa]'
                                        }`}
                                    >
                                        {status}
                                    </button>
                                ))}
                            </div>
                            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-end gap-1.5 w-full lg:w-auto lg:shrink-0 lg:min-w-[180px] pt-1.5 border-t border-slate-100 lg:border-t-0 lg:pt-0">
                            <p className="text-[10px] font-bold text-[#94A3B8] uppercase tracking-wider lg:hidden">
                                Export
                            </p>
                            <div className="relative w-full sm:w-auto lg:ml-auto" ref={excelMenuRef}>
                                <button
                                    type="button"
                                    onClick={() => setExcelMenuOpen((o) => !o)}
                                    aria-expanded={excelMenuOpen}
                                    aria-haspopup="menu"
                                    className="w-full lg:w-full bg-white border-2 border-[#E2E8F0] text-[#64748B] hover:text-[#1E293B] hover:border-[#CBD5E1] py-3.5 px-6 rounded-2xl font-black text-sm tracking-wide inline-flex items-center justify-center gap-2 hover:scale-[1.02] transition-all shadow-sm min-h-[40px] touch-manipulation whitespace-nowrap"
                                >
                                    <FileSpreadsheet size={16} className="shrink-0" />
                                    <span className="truncate">Download Excel</span>
                                    <ChevronDown size={16} className={`shrink-0 opacity-70 transition-transform ${excelMenuOpen ? 'rotate-180' : ''}`} />
                                </button>
                                {excelMenuOpen && (
                                    <div
                                        role="menu"
                                        className="absolute z-[100] left-0 right-0 sm:left-auto sm:right-0 mt-2 w-full sm:w-56 rounded-2xl border border-[#E2E8F0] bg-white py-1.5 shadow-xl shadow-slate-200/80 ring-1 ring-black/5 max-h-[70vh] overflow-y-auto"
                                    >
                                        <p className="px-3 py-2 text-[9px] font-black uppercase tracking-widest text-[#94A3B8] border-b border-slate-100 mb-1">
                                            Date range (uses date above)
                                        </p>
                                        {EXCEL_EXPORT_CHOICES.map(({ id, label }) => (
                                            <button
                                                key={id}
                                                type="button"
                                                role="menuitem"
                                                onClick={async () => {
                                                    if (id === 'custom') return;
                                                    setExcelMenuOpen(false);
                                                    await exportToExcel(id);
                                                }}
                                                className="w-full text-left px-4 py-3 text-sm font-bold text-[#334155] hover:bg-[#f0fdfa] hover:text-[#0f766e] transition-colors"
                                            >
                                                {label}
                                            </button>
                                        ))}
                                        <div className="px-3 py-3 border-t border-slate-100 space-y-2">
                                            <input
                                                type="date"
                                                value={customExportFrom}
                                                onChange={(e) => setCustomExportFrom(e.target.value)}
                                                className="w-full bg-slate-50 border border-slate-200 rounded-lg px-3 py-2 text-xs font-bold text-[#475569] outline-none focus:border-brand-start"
                                            />
                                            <input
                                                type="date"
                                                value={customExportTo}
                                                onChange={(e) => setCustomExportTo(e.target.value)}
                                                className="w-full bg-slate-50 border border-slate-200 rounded-lg px-3 py-2 text-xs font-bold text-[#475569] outline-none focus:border-brand-start"
                                            />
                                            <button
                                                type="button"
                                                disabled={!customExportFrom || !customExportTo || customExportFrom > customExportTo}
                                                onClick={async () => {
                                                    setExcelMenuOpen(false);
                                                    await exportToExcel('custom', { from: customExportFrom, to: customExportTo });
                                                }}
                                                className="w-full bg-white border-2 border-[#E2E8F0] text-[#64748B] hover:text-[#1E293B] hover:border-[#CBD5E1] py-3 px-4 rounded-xl font-black text-xs tracking-wide flex items-center justify-center gap-2 hover:scale-[1.01] transition-all shadow-sm disabled:opacity-50 disabled:cursor-not-allowed"
                                            >
                                                Download custom range
                                            </button>
                                        </div>
                                    </div>
                                )}
                            </div>
                            </div>
                        </div>
                    </div>

                    {/* Follow-up Table/Grid */}
                    <div className="bg-white rounded-xl sm:rounded-2xl border border-[#E2E8F0] shadow-sm overflow-x-auto">
                        <table className="w-full min-w-[980px] text-left">
                            <thead>
                                <tr className="bg-slate-50/50 border-b border-slate-100">
                                    <th className="px-4 md:px-8 py-4 md:py-5 text-[10px] font-black uppercase tracking-widest text-[#94A3B8]">Patient Details</th>
                                    <th className="px-4 md:px-8 py-4 md:py-5 text-[10px] font-black uppercase tracking-widest text-[#94A3B8]">Last Visit</th>
                                    <th className="px-4 md:px-8 py-4 md:py-5 text-[10px] font-black uppercase tracking-widest text-[#94A3B8]">Follow-Up Date</th>
                                    <th className="px-4 md:px-8 py-4 md:py-5 text-[10px] font-black uppercase tracking-widest text-[#94A3B8]">Reason</th>
                                    <th className="px-4 md:px-8 py-4 md:py-5 text-[10px] font-black uppercase tracking-widest text-[#94A3B8]">Status</th>
                                    <th className="px-4 md:px-8 py-4 md:py-5 text-[10px] font-black uppercase tracking-widest text-[#94A3B8] text-right">Follow-up Action</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-slate-50 text-[13px]">
                                {filteredFollowUps.map((fu) => (
                                    <tr key={fu.id} className="hover:bg-slate-50/30 transition-colors group">
                                        <td className="px-4 md:px-8 py-4 md:py-5">
                                            <div className="flex items-center gap-3">
                                                <div className="w-10 h-10 rounded-xl bg-indigo-50 text-indigo-500 flex items-center justify-center font-black text-xs border border-indigo-100">
                                                    {fu.patientName.substring(0, 2).toUpperCase()}
                                                </div>
                                                <div>
                                                    <button
                                                        type="button"
                                                        onClick={() => openContactModal(fu)}
                                                        className="font-black text-[#1E293B] group-hover:text-brand-start transition-colors hover:underline underline-offset-4"
                                                    >
                                                        {fu.patientName}
                                                    </button>
                                                    <p className="text-[10px] font-bold text-[#94A3B8]">ID: {fu.patientId}</p>
                                                </div>
                                            </div>
                                        </td>
                                        <td className="px-4 md:px-8 py-4 md:py-5 font-bold text-[#64748B]">{fu.lastVisitDate}</td>
                                        <td className="px-4 md:px-8 py-4 md:py-5">
                                            <div className="flex flex-col">
                                                <span className="font-black text-[#1E293B]">{fu.followUpDate}</span>
                                                <span className="text-[10px] font-bold text-[#94A3B8] uppercase">{fu.time}</span>
                                            </div>
                                        </td>
                                        <td className="px-4 md:px-8 py-4 md:py-5">
                                            <span className="font-bold text-[#475569]">{fu.reason}</span>
                                        </td>
                                        <td className="px-4 md:px-8 py-4 md:py-5">
                                            <span className={`px-3 py-1 rounded-full text-[9px] font-black uppercase tracking-widest border ${getStatusStyle(fu.status)}`}>
                                                {fu.status}
                                            </span>
                                        </td>
                                        <td className="px-4 md:px-8 py-4 md:py-5 text-right">
                                            <div className="relative inline-flex items-center gap-2 text-left">
                                                <button
                                                    type="button"
                                                    onClick={() => setReasonViewTarget(fu)}
                                                    className="w-8 h-8 rounded-lg border border-slate-200 text-slate-500 hover:text-brand-start hover:border-brand-start/30 hover:bg-brand-start/5 transition-colors flex items-center justify-center"
                                                    title="View reason"
                                                >
                                                    <Info size={14} />
                                                </button>
                                                <button
                                                    type="button"
                                                    onClick={() => setActiveActionId(activeActionId === fu.id ? null : fu.id)}
                                                    className="px-3 py-1.5 rounded-lg text-[9px] font-black uppercase tracking-widest bg-brand-gradient text-white shadow-sm shadow-brand-start/20 hover:brightness-105 transition-all"
                                                >
                                                    Update
                                                </button>
                                                {activeActionId === fu.id && (
                                                    <div className="absolute right-0 mt-2 w-44 rounded-xl bg-white border border-slate-200 shadow-xl z-20 overflow-hidden">
                                                        <button
                                                            type="button"
                                                            onClick={() => applyComplete(fu)}
                                                            className="w-full text-left px-4 py-3 text-xs font-bold text-emerald-700 hover:bg-emerald-50 border-b border-slate-100"
                                                        >
                                                            Complete
                                                        </button>
                                                        <button
                                                            type="button"
                                                            onClick={() => openRejectModal(fu)}
                                                            className="w-full text-left px-4 py-3 text-xs font-bold text-rose-700 hover:bg-rose-50 border-b border-slate-100"
                                                        >
                                                            Reject
                                                        </button>
                                                        <button
                                                            type="button"
                                                            onClick={() => openRescheduleModal(fu)}
                                                            className="w-full text-left px-4 py-3 text-xs font-bold text-sky-700 hover:bg-sky-50"
                                                        >
                                                            Reschedule
                                                        </button>
                                                    </div>
                                                )}
                                            </div>
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                        
                        {filteredFollowUps.length === 0 && (
                            <div className="p-20 text-center">
                                <div className="w-20 h-20 bg-slate-50 border-2 border-dashed border-slate-200 rounded-[32px] flex items-center justify-center mx-auto mb-6">
                                    <Clock className="text-[#94A3B8]" size={32} />
                                </div>
                                <h3 className="text-xl font-black text-[#1E293B] mb-2">No follow-ups found</h3>
                                <p className="text-[#64748B] font-medium">Try adjusting your filters or search term.</p>
                            </div>
                        )}
                    </div>

                </div>

            {rejectTarget && (
                <div className="fixed inset-0 z-[220] bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-4">
                    <div className="bg-white w-full max-w-[520px] rounded-3xl shadow-2xl overflow-hidden">
                        <div className="p-5 border-b border-slate-100 flex items-center justify-between">
                            <h3 className="text-lg font-black text-[#1E293B]">Reject Follow-up</h3>
                            <button onClick={() => setRejectTarget(null)} className="p-2 text-slate-400 hover:text-rose-500"><X size={18} /></button>
                        </div>
                        <div className="p-6 space-y-4">
                            {[
                                'Very expensive hospital',
                                'Doctor was not available',
                                'Doctor is not good',
                                'Issue resolved already',
                                'Patient not interested',
                                'Patient shifted to another hospital',
                                'Duplicate/accidental request',
                                'Other'
                            ].map((reason) => (
                                <label key={reason} className="flex items-center gap-3 text-sm font-bold text-slate-700 cursor-pointer">
                                    <input
                                        type="radio"
                                        name="rejectReason"
                                        checked={rejectReason === reason}
                                        onChange={() => setRejectReason(reason)}
                                    />
                                    {reason}
                                </label>
                            ))}
                            {rejectReason === 'Other' && (
                                <textarea
                                    value={rejectOtherReason}
                                    onChange={(e) => setRejectOtherReason(e.target.value)}
                                    rows={3}
                                    placeholder="Enter reason..."
                                    className="w-full bg-slate-50 border border-slate-200 rounded-xl p-3 text-sm font-medium outline-none focus:border-rose-400"
                                />
                            )}
                        </div>
                        <div className="p-5 border-t border-slate-100 flex justify-end gap-3 bg-slate-50/60">
                            <button onClick={() => setRejectTarget(null)} className="px-5 py-2.5 text-xs font-black uppercase tracking-widest text-slate-500">Cancel</button>
                            <button onClick={submitReject} className="px-5 py-2.5 rounded-xl bg-rose-600 text-white text-xs font-black uppercase tracking-widest">Submit Reject</button>
                        </div>
                    </div>
                </div>
            )}

            {rescheduleTarget && (
                <div className="fixed inset-0 z-[220] bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-4">
                    <div className="bg-white w-full max-w-[460px] rounded-3xl shadow-2xl overflow-hidden">
                        <div className="p-5 border-b border-slate-100 flex items-center justify-between">
                            <h3 className="text-lg font-black text-[#1E293B]">Reschedule Follow-up</h3>
                            <button onClick={() => setRescheduleTarget(null)} className="p-2 text-slate-400 hover:text-rose-500"><X size={18} /></button>
                        </div>
                        <div className="p-6 grid grid-cols-1 sm:grid-cols-2 gap-4">
                            <div className="space-y-2">
                                <label className="text-[10px] font-black uppercase tracking-widest text-slate-400">New Date</label>
                                <input
                                    type="date"
                                    value={rescheduleDate}
                                    onChange={(e) => setRescheduleDate(e.target.value)}
                                    className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2.5 text-sm font-bold outline-none focus:border-sky-400"
                                />
                            </div>
                            <div className="space-y-2">
                                <label htmlFor="followup-reschedule-time" className="text-[10px] font-black uppercase tracking-widest text-slate-400">
                                    New time <span className="font-bold text-slate-300 normal-case">(15 min)</span>
                                </label>
                                <select
                                    id="followup-reschedule-time"
                                    value={rescheduleTime}
                                    onChange={(e) => setRescheduleTime(e.target.value)}
                                    className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2.5 text-sm font-bold text-[#475569] outline-none focus:border-sky-400 cursor-pointer"
                                >
                                    {RESCHEDULE_TIME_SLOTS.map(({ value, label }) => (
                                        <option key={value} value={value}>
                                            {label}
                                        </option>
                                    ))}
                                </select>
                            </div>
                        </div>
                        <div className="px-6 pb-2 space-y-3">
                            <label className="text-[10px] font-black uppercase tracking-widest text-slate-400">Reason for Reschedule</label>
                            {[
                                'Patient requested another slot',
                                'Doctor not available at selected time',
                                'Clinic overload / queue full',
                                'Required pre-test pending',
                                'Other'
                            ].map((reason) => (
                                <label key={reason} className="flex items-center gap-3 text-sm font-bold text-slate-700 cursor-pointer">
                                    <input
                                        type="radio"
                                        name="rescheduleReason"
                                        checked={rescheduleReason === reason}
                                        onChange={() => setRescheduleReason(reason)}
                                    />
                                    {reason}
                                </label>
                            ))}
                            {rescheduleReason === 'Other' && (
                                <textarea
                                    value={rescheduleOtherReason}
                                    onChange={(e) => setRescheduleOtherReason(e.target.value)}
                                    rows={2}
                                    placeholder="Enter reschedule reason..."
                                    className="w-full bg-slate-50 border border-slate-200 rounded-xl p-3 text-sm font-medium outline-none focus:border-sky-400"
                                />
                            )}
                        </div>
                        <div className="p-5 border-t border-slate-100 flex justify-end gap-3 bg-slate-50/60">
                            <button onClick={() => setRescheduleTarget(null)} className="px-5 py-2.5 text-xs font-black uppercase tracking-widest text-slate-500">Cancel</button>
                            <button onClick={submitReschedule} className="px-5 py-2.5 rounded-xl bg-sky-600 text-white text-xs font-black uppercase tracking-widest">Confirm Reschedule</button>
                        </div>
                    </div>
                </div>
            )}
            {reasonDetail && (
                <div className="fixed inset-0 z-[220] bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-4">
                    <div className="bg-white w-full max-w-[460px] rounded-3xl shadow-2xl overflow-hidden">
                        <div className="p-5 border-b border-slate-100 flex items-center justify-between">
                            <h3 className="text-lg font-black text-[#1E293B]">Follow-up Details</h3>
                            <button type="button" onClick={() => setReasonViewTarget(null)} className="p-2 text-slate-400 hover:text-rose-500"><X size={18} /></button>
                        </div>
                        <div className="p-6 space-y-4 text-sm">
                            <div>
                                <p className="text-[10px] font-black uppercase tracking-widest text-slate-400 mb-1">Patient</p>
                                <p className="font-black text-slate-800">{reasonDetail.patientName}</p>
                            </div>
                            <div>
                                <p className="text-[10px] font-black uppercase tracking-widest text-slate-400 mb-1">Status</p>
                                <p className="font-bold text-slate-700">{reasonDetailStatus}</p>
                            </div>
                            {reasonDetailStatus === 'Rejected' && (
                                <div>
                                    <p className="text-[10px] font-black uppercase tracking-widest text-slate-400 mb-1">Reject Reason</p>
                                    <p className="font-bold text-rose-700">{reasonDetail.rejectionReason || 'Not provided'}</p>
                                </div>
                            )}
                            {reasonDetailStatus === 'Rescheduled' && (
                                <React.Fragment>
                                    <div>
                                        <p className="text-[10px] font-black uppercase tracking-widest text-slate-400 mb-1">Rescheduled To</p>
                                        <p className="font-bold text-sky-700">{reasonDetail.followUpDate} · {reasonDetail.time}</p>
                                    </div>
                                    <div>
                                        <p className="text-[10px] font-black uppercase tracking-widest text-slate-400 mb-1">Reschedule Reason</p>
                                        <p className="font-bold text-sky-700">{reasonDetail.rescheduleReason || 'Not provided'}</p>
                                    </div>
                                </React.Fragment>
                            )}
                            {reasonDetailStatus !== 'Rejected' && reasonDetailStatus !== 'Rescheduled' && (
                                <p className="text-slate-500 italic">No special reason recorded for this status.</p>
                            )}
                        </div>
                    </div>
                </div>
            )}
            {contactTarget && (
                <div className="fixed inset-0 z-[220] bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-4">
                    <div className="bg-white w-full max-w-[460px] rounded-3xl shadow-2xl overflow-hidden">
                        <div className="p-5 border-b border-slate-100 flex items-center justify-between bg-brand-gradient text-white">
                            <div>
                                <h3 className="text-lg font-black">Patient Contact</h3>
                                <p className="text-[10px] font-bold uppercase tracking-widest text-white/80 mt-1">{contactTarget.patientName}</p>
                            </div>
                            <button type="button" onClick={() => setContactTarget(null)} className="p-2 text-white/80 hover:text-white">
                                <X size={18} />
                            </button>
                        </div>
                        <div className="p-6 space-y-4">
                            <div className="rounded-2xl border border-slate-200 bg-slate-50 p-4 space-y-2">
                                <p className="text-[10px] font-black uppercase tracking-widest text-slate-400">Patient ID</p>
                                <p className="font-black text-slate-800">{contactTarget.patientId}</p>
                            </div>
                            <div className="rounded-2xl border border-slate-200 bg-slate-50 p-4 space-y-2">
                                <div className="flex items-center gap-2 text-slate-500">
                                    <Phone size={14} />
                                    <p className="text-[10px] font-black uppercase tracking-widest">Phone</p>
                                </div>
                                <p className="font-black text-slate-900">{contactTarget.phone || 'Not available'}</p>
                            </div>
                            <div className="rounded-2xl border border-slate-200 bg-slate-50 p-4 space-y-2">
                                <div className="flex items-center gap-2 text-slate-500">
                                    <Mail size={14} />
                                    <p className="text-[10px] font-black uppercase tracking-widest">Email</p>
                                </div>
                                <p className="font-black text-slate-900 break-all">{contactTarget.email || 'Not available'}</p>
                            </div>
                        </div>
                        <div className="p-5 border-t border-slate-100 flex justify-end gap-3 bg-slate-50/60">
                            <button onClick={() => setContactTarget(null)} className="px-5 py-2.5 text-xs font-black uppercase tracking-widest text-slate-500">Close</button>
                            <a
                                href={contactTarget.phone ? `tel:${String(contactTarget.phone).replace(/[^\d+]/g, '')}` : undefined}
                                className={`px-5 py-2.5 rounded-xl text-xs font-black uppercase tracking-widest text-white ${contactTarget.phone ? 'bg-emerald-600 hover:bg-emerald-700' : 'bg-slate-300 pointer-events-none'}`}
                            >
                                Call Now
                            </a>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
};

export default FollowUpListPage;
