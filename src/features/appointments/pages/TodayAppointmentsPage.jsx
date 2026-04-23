import React, { useState, useEffect, useMemo } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import {
    Calendar, Clock, User, CheckCircle2,
    Search, MoreVertical, AlertCircle,
    ChevronRight, Activity, MapPin, Plus, FileText, Video, Download
} from 'lucide-react';
import ExcelJS from 'exceljs';
import { getPatientList, normalizeConsultationType } from '../../patients/mockPatientStore';
import { getFollowUpList } from '../../follow-ups/mockFollowUpStore';
import { isDateInExportRange } from '../../../utils/exportDateRange';
import { formatDateDisplay } from '../../../utils/dateDisplay';

function formatRegisterStyleDate(value) {
    return formatDateDisplay(value) || '—';
}

function toYmdLocal(d = new Date()) {
    const y = d.getFullYear();
    const m = String(d.getMonth() + 1).padStart(2, '0');
    const day = String(d.getDate()).padStart(2, '0');
    return `${y}-${m}-${day}`;
}

/** Compare appointmentDate to calendar day (ISO YYYY-MM-DD prefix). */
function appointmentDateYmd(value) {
    if (value == null || value === '') return null;
    const m = String(value).trim().match(/^(\d{4}-\d{2}-\d{2})/);
    return m ? m[1] : null;
}

function labelForDateSection(ymd) {
    if (ymd == null || ymd === '__none__') return 'No appointment date';
    return formatDateDisplay(ymd);
}

/** Earlier times first within the same day (e.g. 9:00 AM before 2:00 PM). */
function parseTimeToMinutes(value) {
    if (value == null || value === '') return 0;
    const s = String(value).trim();
    const m = s.match(/^(\d{1,2}):(\d{2})\s*(AM|PM)/i);
    if (!m) return 0;
    let h = parseInt(m[1], 10);
    const min = parseInt(m[2], 10);
    const ap = m[3].toUpperCase();
    if (ap === 'PM' && h !== 12) h += 12;
    if (ap === 'AM' && h === 12) h = 0;
    return h * 60 + min;
}

const TodayAppointmentsPage = () => {
    const navigate = useNavigate();
    const location = useLocation();
    const [appointments, setAppointments] = useState([]);
    const [searchTerm, setSearchTerm] = useState('');
    const [filterStatus, setFilterStatus] = useState('All');
    const [filterMode, setFilterMode] = useState('All');
    const [filterDate, setFilterDate] = useState('');
    const [error, setError] = useState(null);
    const [downloadPeriod, setDownloadPeriod] = useState('1m');
    const [downloadFrom, setDownloadFrom] = useState('');
    const [downloadTo, setDownloadTo] = useState('');
    const [showDownloadModal, setShowDownloadModal] = useState(false);

    const loadAppointments = () => {
        const patients = getPatientList();
        if (!Array.isArray(patients)) {
            console.error("Patients data is not an array:", patients);
            setAppointments([]);
            return;
        }
        const followUps = getFollowUpList();
        const patientById = new Map(patients.map((p) => [p.id, p]));

        const followUpAppointments = (Array.isArray(followUps) ? followUps : []).map((fu) => {
            const patient = patientById.get(fu.patientId) || {};
            const rawFollowUpStatus = String(fu.status || 'Scheduled').trim();
            const normalizedStatusKey = rawFollowUpStatus.toLowerCase();
            const normalizedStatus =
                normalizedStatusKey === 'completed'
                    ? 'Completed'
                    : normalizedStatusKey === 'rejected'
                        ? 'Rejected'
                        : normalizedStatusKey === 'rescheduled'
                            ? 'Rescheduled'
                            : normalizedStatusKey === 'in-progress' || normalizedStatusKey === 'ongoing'
                                ? 'In-Progress'
                                : 'Scheduled';
            return {
                ...patient,
                appointmentRowId: `FU-APPT-${fu.id}`,
                followUpId: fu.id,
                id: fu.patientId || patient.id || fu.id,
                patientId: fu.patientId || patient.id || '',
                name: fu.patientName || patient.name || 'Unknown Patient',
                appointmentDate: fu.followUpDate || patient.appointmentDate || '',
                appointmentTime: fu.time || patient.appointmentTime || '10:00 AM',
                appointmentStatus: normalizedStatus,
                consultationType: normalizeConsultationType(patient.consultationType || 'In Person'),
                department: patient.department || 'General Medicine',
                doctorName: (fu.doctorName || patient.doctorName || '').trim() || '—',
                doctorSpeciality: patient.doctorSpeciality || patient.department || 'General Medicine',
                appointmentType: 'Follow-up',
                reason: fu.reason || ''
            };
        });

        const merged = [...followUpAppointments, ...patients.map((p) => ({ ...p, appointmentRowId: `PT-APPT-${p.id}` }))];
        setAppointments(merged);
    };

    useEffect(() => {
        try {
            loadAppointments();
        } catch (err) {
            console.error("Error loading appointments:", err);
            setError(err.message);
        }
    }, [location.pathname]);

    useEffect(() => {
        const onPatientsChanged = () => {
            try {
                loadAppointments();
            } catch (err) {
                console.error("Error loading appointments:", err);
            }
        };
        const onFollowUpsChanged = () => {
            try {
                loadAppointments();
            } catch (err) {
                console.error("Error loading appointments:", err);
            }
        };
        window.addEventListener('medoho-patients-changed', onPatientsChanged);
        window.addEventListener('medoho-followups-changed', onFollowUpsChanged);
        return () => {
            window.removeEventListener('medoho-patients-changed', onPatientsChanged);
            window.removeEventListener('medoho-followups-changed', onFollowUpsChanged);
        };
    }, []);

    const { todayTotal, todayScheduled, todayCompleted } = useMemo(() => {
        const ymd = toYmdLocal();
        const rows = appointments.filter((a) => appointmentDateYmd(a?.appointmentDate) === ymd);
        return {
            todayTotal: rows.length,
            todayScheduled: rows.filter((a) => a.appointmentStatus === 'Scheduled' || !a.appointmentStatus).length,
            todayCompleted: rows.filter((a) => a.appointmentStatus === 'Completed').length,
        };
    }, [appointments]);

    const filteredAppointments = useMemo(() => {
        return appointments.filter((app) => {
            if (!app) return false;
            const name = (app.name || '').toLowerCase();
            const id = (app.id || '').toLowerCase();
            const search = searchTerm.toLowerCase();

            const matchesSearch = name.includes(search) || id.includes(search);
            const matchesStatus = filterStatus === 'All' || app.appointmentStatus === filterStatus;
            const mode = normalizeConsultationType(app.consultationType);
            const matchesMode =
                filterMode === 'All' ||
                (filterMode === 'Video' && mode === 'Video Consultation') ||
                (filterMode === 'In Clinic' && mode !== 'Video Consultation');
            const matchesDate = !filterDate || app.appointmentDate === filterDate;

            return matchesSearch && matchesStatus && matchesMode && matchesDate;
        });
    }, [appointments, searchTerm, filterStatus, filterMode, filterDate]);

    /** Newest date first; within a day, earlier time first; unscheduled last. */
    const groupedAppointments = useMemo(() => {
        const list = [...filteredAppointments];
        list.sort((a, b) => {
            const ay = appointmentDateYmd(a?.appointmentDate);
            const by = appointmentDateYmd(b?.appointmentDate);
            const aMiss = ay == null;
            const bMiss = by == null;
            if (aMiss && bMiss) {
                const k = (a.appointmentRowId || a.id || '').localeCompare(b.appointmentRowId || b.id || '');
                return k;
            }
            if (aMiss) return 1;
            if (bMiss) return -1;
            const d = new Date(`${by}T12:00:00`).getTime() - new Date(`${ay}T12:00:00`).getTime();
            if (d !== 0) return d;
            const t = parseTimeToMinutes(a.appointmentTime) - parseTimeToMinutes(b.appointmentTime);
            if (t !== 0) return t;
            return (a.name || '').localeCompare(b.name || '');
        });

        const out = [];
        let lastKey = null;
        for (const app of list) {
            const ymd = appointmentDateYmd(app?.appointmentDate);
            const key = ymd == null ? '__none__' : ymd;
            if (key !== lastKey) {
                lastKey = key;
                out.push({ type: 'dateHeader', key, label: labelForDateSection(ymd ?? '__none__') });
            }
            out.push({ type: 'row', app });
        }
        return out;
    }, [filteredAppointments]);

    const exportToExcel = async () => {
        const workbook = new ExcelJS.Workbook();
        const worksheet = workbook.addWorksheet('Appointments');

        worksheet.columns = [
            { header: 'Patient ID', key: 'id', width: 14 },
            { header: 'Patient Name', key: 'name', width: 26 },
            { header: 'Age', key: 'age', width: 8 },
            { header: 'Gender', key: 'gender', width: 10 },
            { header: 'Department', key: 'department', width: 20 },
            { header: 'Appointment Date', key: 'appointmentDate', width: 16 },
            { header: 'Appointment Time', key: 'appointmentTime', width: 16 },
            { header: 'Appointment Status', key: 'appointmentStatus', width: 16 },
            { header: 'Total visits', key: 'visitCount', width: 12 },
            { header: 'Doctor', key: 'doctorName', width: 22 },
            { header: 'Speciality', key: 'doctorSpeciality', width: 18 },
            { header: 'Phone', key: 'phone', width: 16 },
            { header: 'Email', key: 'email', width: 28 },
        ];

        const dataToExport = filteredAppointments.filter((a) => {
            const exportPreset =
                downloadPeriod === 'custom'
                    ? { value: 'custom', from: downloadFrom, to: downloadTo }
                    : downloadPeriod;
            return isDateInExportRange(a?.appointmentDate, exportPreset);
        });

        dataToExport.forEach((row) => {
            const visits = typeof row?.visitCount === 'number' && row.visitCount >= 1 ? row.visitCount : 1;
            worksheet.addRow({
                id: row?.id ?? '',
                name: row?.name ?? '',
                age: row?.age ?? '',
                gender: row?.gender ?? '',
                department: row?.department ?? '',
                appointmentDate: formatDateDisplay(row?.appointmentDate),
                appointmentTime: row?.appointmentTime ?? '',
                appointmentStatus: row?.appointmentStatus ?? 'Scheduled',
                visitCount: visits,
                doctorName: row?.doctorName ?? '',
                doctorSpeciality: row?.doctorSpeciality ?? '',
                phone: row?.phone ?? '',
                email: row?.email ?? '',
            });
        });

        worksheet.getRow(1).font = { bold: true };
        worksheet.getRow(1).alignment = { vertical: 'middle', horizontal: 'center' };

        const buffer = await workbook.xlsx.writeBuffer();
        const blob = new Blob([buffer], {
            type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
        });
        const url = window.URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        const rangeLabel =
            downloadPeriod === 'custom' && downloadFrom && downloadTo
                ? `${downloadFrom}_to_${downloadTo}`
                : downloadPeriod;
        a.download = `Medoho_Appointments_${rangeLabel}_${new Date().toISOString().split('T')[0]}.xlsx`;
        a.click();
        window.URL.revokeObjectURL(url);
        setShowDownloadModal(false);
    };

    const handleViewAppointment = (appointment) => {
        const patientId = appointment?.patientId || appointment?.id;
        if (!patientId) return;

        if (appointment?.appointmentType === 'Follow-up') {
            navigate(`/patients/view/${patientId}`, {
                state: {
                    appointmentDate: appointment?.appointmentDate || '',
                    followUpId: appointment?.followUpId || ''
                }
            });
            return;
        }

        const consultationMode = normalizeConsultationType(appointment?.consultationType);
        if (consultationMode === 'Video Consultation') {
            navigate(`/video-consultation/room/${patientId}`);
            return;
        }

        navigate(`/patients/view/${patientId}`, {
            state: {
                appointmentDate: appointment?.appointmentDate || ''
            }
        });
    };

    if (error) {
        return (
            <div className="p-10 text-center">
                <h2 className="text-2xl font-bold text-rose-600">Something went wrong</h2>
                <p className="text-slate-600 mt-2">{error}</p>
                <button onClick={() => window.location.reload()} className="mt-4 px-6 py-2 bg-brand-start text-white rounded-lg">Retry</button>
            </div>
        );
    }

    return (
        <div className="min-h-screen bg-[#F8FAFC] p-5 sm:p-6 lg:p-8 overflow-y-auto">
            <div className="max-w-[1440px] mx-auto">

                {/* Header */}
                <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 md:gap-5 mb-6 lg:mb-8">
                    <div>
                        <div className="flex items-center gap-2 mb-2">
                            <span className="px-3 py-1 bg-brand-start/10 text-brand-start rounded-full text-[10px] font-black uppercase tracking-widest">
                                Appointment Module
                            </span>
                        </div>
                        <h1 className="text-3xl font-black text-[#1E293B] tracking-tight mb-2">Patient Appointments</h1>
                        <p className="text-[#64748B] font-medium flex items-center gap-2">
                            <Calendar size={16} /> Manage all patient visits and consultations
                        </p>
                    </div>
                    <div className="w-full md:w-auto flex flex-col items-stretch md:items-end gap-2.5">
                        <div className="w-full md:w-auto grid grid-cols-1 lg:grid-cols-[auto_auto] gap-2.5">
                            {/* Consultation Type Toggle */}
                            <div className="flex flex-wrap items-center justify-center md:justify-start bg-white p-1.5 rounded-xl border border-[#E2E8F0] shadow-sm w-full">
                                <button 
                                    onClick={() => setFilterMode('All')} 
                                    className={`px-3.5 sm:px-4 py-1.5 text-center rounded-lg transition-colors ${filterMode === 'All' ? 'bg-slate-100 shadow-sm' : 'hover:bg-slate-50'}`}
                                >
                                    <p className={`text-[10px] font-black uppercase tracking-widest ${filterMode === 'All' ? 'text-slate-700' : 'text-slate-400'}`}>All Area</p>
                                </button>
                                <div className="w-[1px] h-6 bg-slate-100 mx-1"></div>
                                <button 
                                    onClick={() => setFilterMode('In Clinic')} 
                                    className={`px-3.5 sm:px-4 py-1.5 text-center rounded-lg transition-colors flex items-center gap-1.5 ${filterMode === 'In Clinic' ? 'bg-[#E8F5F3] shadow-sm border border-[#B2DFDB]' : 'hover:bg-slate-50 border border-transparent'}`}
                                >
                                    <MapPin size={11} className={filterMode === 'In Clinic' ? 'text-[#1a6b8a]' : 'text-slate-400'} />
                                    <p className={`text-[10px] font-black uppercase tracking-widest ${filterMode === 'In Clinic' ? 'text-[#1a6b8a]' : 'text-slate-400'}`}>In Clinic</p>
                                </button>
                                <div className="w-[1px] h-6 bg-slate-100 mx-1"></div>
                                <button 
                                    onClick={() => setFilterMode('Video')} 
                                    className={`px-3.5 sm:px-4 py-1.5 text-center rounded-lg transition-colors flex items-center gap-1.5 ${filterMode === 'Video' ? 'bg-emerald-50 shadow-sm border border-emerald-100' : 'hover:bg-slate-50 border border-transparent'}`}
                                >
                                    <Video size={11} className={filterMode === 'Video' ? 'text-emerald-600' : 'text-slate-400'} />
                                    <p className={`text-[10px] font-black uppercase tracking-widest ${filterMode === 'Video' ? 'text-emerald-600' : 'text-slate-400'}`}>Video</p>
                                </button>
                            </div>

                            <div className="grid grid-cols-3 bg-white p-1.5 rounded-xl border border-[#E2E8F0] shadow-sm w-full min-w-0">
                                <div className="px-2 sm:px-3 py-1.5 text-center border-r border-slate-100 min-w-0">
                                    <p className="text-[10px] font-black text-[#94A3B8] uppercase tracking-widest">Today</p>
                                    <p className="text-base sm:text-lg font-black text-[#1E293B]">{todayTotal}</p>
                                </div>
                                <div className="px-2 sm:px-3 py-1.5 text-center border-r border-slate-100 min-w-0">
                                    <p className="text-[10px] font-black text-amber-500 uppercase tracking-widest">Scheduled</p>
                                    <p className="text-base sm:text-lg font-black text-[#1E293B]">{todayScheduled}</p>
                                </div>
                                <div className="px-2 sm:px-3 py-1.5 text-center min-w-0">
                                    <p className="text-[10px] font-black text-slate-600 uppercase tracking-widest">Completed</p>
                                    <p className="text-base sm:text-lg font-black text-[#1E293B]">{todayCompleted}</p>
                                </div>
                            </div>
                        </div>
                    </div>
                </div>

                {/* Filters Row */}
                <div className="flex flex-col md:flex-row gap-3 mb-5 lg:mb-6">
                    <div className="relative flex-1 group">
                        <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-[#94A3B8] group-focus-within:text-brand-start transition-colors" size={18} />
                        <input
                            type="text"
                            placeholder="Search patient by name or ID..."
                            value={searchTerm}
                            onChange={(e) => setSearchTerm(e.target.value)}
                            className="w-full bg-white border border-[#E2E8F0] rounded-2xl py-3.5 px-12 outline-none shadow-sm focus:border-brand-start focus:ring-4 focus:ring-brand-start/5 transition-all font-medium"
                        />
                    </div>
                    <div className="flex flex-wrap gap-3">
                        <button
                            onClick={() => setShowDownloadModal(true)}
                            className="bg-white border-2 border-[#E2E8F0] text-[#64748B] hover:text-[#1E293B] hover:border-[#CBD5E1] py-3.5 px-6 rounded-2xl font-black text-sm tracking-wide flex items-center gap-2 hover:scale-[1.02] transition-all shadow-sm"
                        >
                            <Download size={14} /> Download Excel
                        </button>
                        <select
                            value={filterStatus}
                            onChange={(e) => setFilterStatus(e.target.value)}
                            className="bg-white border border-[#E2E8F0] rounded-2xl px-6 py-3.5 outline-none shadow-sm font-bold text-[#475569] cursor-pointer focus:border-brand-start transition-all"
                        >
                            <option value="All">All Status</option>
                            <option value="Scheduled">Scheduled</option>
                            <option value="In-Progress">In-Progress</option>
                            <option value="Completed">Completed</option>
                            <option value="Rejected">Rejected</option>
                        </select>
                        <div
                            className="flex items-center gap-2 bg-white border border-[#E2E8F0] rounded-2xl px-4 py-3.5 shadow-sm hover:bg-slate-50 transition-all text-[#64748B]"
                            title={filterDate ? `Filtered: ${formatDateDisplay(filterDate)}` : 'Filter by date'}
                        >
                            <input
                                type="date"
                                value={filterDate}
                                onChange={(e) => setFilterDate(e.target.value)}
                                className="bg-transparent outline-none text-sm font-bold text-[#475569] cursor-pointer"
                            />
                            {filterDate && (
                                <button
                                    onClick={() => setFilterDate('')}
                                    className="text-rose-500 hover:text-rose-600 font-black text-[10px] uppercase tracking-widest"
                                >
                                    Clear
                                </button>
                            )}
                        </div>
                    </div>
                </div>

                {/* Appointments List — sorted by date (newest first), grouped by day */}
                <div className="space-y-3">
                    {filteredAppointments.length === 0 ? (
                        <div className="bg-white border border-[#E2E8F0] rounded-[32px] p-20 text-center shadow-sm">
                            <div className="w-20 h-20 bg-slate-50 rounded-full flex items-center justify-center mx-auto mb-6">
                                <Plus size={32} className="text-[#CBD5E1]" />
                            </div>
                            <h3 className="text-xl font-black text-[#1E293B] mb-2">No Patients Found</h3>
                            <p className="text-[#64748B] font-medium">There are no matching patients in the database yet.</p>
                        </div>
                    ) : (
                        groupedAppointments.map((row, rowIdx) => {
                            if (row.type === 'dateHeader') {
                                return (
                                    <div
                                        key={`appt-date-${row.key}-${rowIdx}`}
                                        className="flex items-center gap-2 px-1 pt-2 pb-0.5"
                                    >
                                        <Calendar size={16} className="text-brand-start shrink-0" />
                                        <h2 className="text-sm sm:text-base font-black text-[#1E293B] tracking-tight whitespace-nowrap">
                                            {row.label}
                                        </h2>
                                        <div className="flex-1 h-px bg-slate-200/90 min-w-0" />
                                    </div>
                                );
                            }
                            const app = row.app;
                            return (
                        <div key={app.appointmentRowId || app.id} className="bg-white border border-[#E2E8F0] rounded-[24px] p-4 sm:p-5 shadow-sm hover:shadow-md transition-all group relative overflow-hidden">
                                {app.appointmentStatus === 'In-Progress' && (
                                    <div className="absolute left-0 top-0 bottom-0 w-1.5 bg-brand-start animate-pulse" />
                                )}

                                <div className="flex flex-col lg:flex-row items-stretch lg:items-center justify-between gap-4 lg:gap-5">

                                    {/* Patient Info */}
                                    <div className="flex items-center gap-3 sm:gap-4 w-full lg:flex-1 lg:min-w-0">
                                        <div className="w-14 h-14 rounded-2xl bg-brand-start/10 text-brand-start flex items-center justify-center font-black text-lg shadow-inner shrink-0">
                                            {(app.name || "P").substring(0, 2).toUpperCase()}
                                        </div>
                                        <div>
                                            <div className="flex items-center gap-3 mb-1">
                                                <h3 className="text-lg font-black text-[#1E293B] group-hover:text-brand-start transition-colors">{app.name || "Unknown Patient"}</h3>
                                                <span className={`px-3 py-0.5 rounded-full text-[10px] font-black uppercase tracking-widest border 
                                                    ${app.appointmentStatus === 'Scheduled' || !app.appointmentStatus ? 'bg-amber-50 border-amber-100 text-amber-600' :
                                                        app.appointmentStatus === 'In-Progress' ? 'bg-emerald-50 border-emerald-100 text-emerald-600' :
                                                            app.appointmentStatus === 'Completed' ? 'bg-teal-50 border-teal-100 text-teal-700' :
                                                                app.appointmentStatus === 'Rejected' ? 'bg-rose-50 border-rose-100 text-rose-600' :
                                                                    app.appointmentStatus === 'Rescheduled' ? 'bg-sky-50 border-sky-100 text-sky-700' :
                                                                        'bg-slate-50 border-slate-100 text-slate-500'}`}>
                                                    {app.appointmentStatus || 'Scheduled'}
                                                </span>
                                            </div>
                                            <div className="flex flex-wrap items-center gap-x-6 gap-y-2 text-sm font-bold text-[#64748B]">
                                                <span className="flex items-center gap-1.5"><User size={14} className="text-[#94A3B8]" /> {app.patientId || app.id || "N/A"} • {app.age || "???"} Yrs • {app.gender || "N/A"}</span>
                                                <span className="flex items-center gap-1.5"><Activity size={14} className="text-[#94A3B8]" /> {app.department || "General"}</span>
                                                {app.appointmentType === 'Follow-up' && (
                                                    <span className="px-2 py-0.5 rounded-full text-[9px] font-black uppercase tracking-widest bg-teal-50 text-teal-700 border border-teal-100">
                                                        Follow-up
                                                    </span>
                                                )}
                                            </div>
                                        </div>
                                    </div>

                                    {/* Timing: register-style date (small) + time; Consultation Mode — original 2-col layout */}
                                    <div className="w-full lg:flex-none lg:w-[340px] xl:w-[380px] px-3 py-2.5 bg-slate-50 rounded-xl border border-slate-100">
                                        <div className="grid grid-cols-1 sm:grid-cols-[1fr_auto_1fr] items-center gap-2 sm:gap-3">
                                            <div className="min-w-0">
                                                <p className="text-[10px] font-black text-[#94A3B8] uppercase tracking-widest mb-0.5">Timing</p>
                                                <div className="space-y-0.5">
                                                    <div className="flex items-center gap-1.5 min-w-0 text-xs font-bold text-[#1E293B]">
                                                        <Calendar size={12} className="text-[#64748B] shrink-0" />
                                                        <span className="truncate tabular-nums">{formatRegisterStyleDate(app.appointmentDate)}</span>
                                                    </div>
                                                    <div className="flex items-center gap-1.5 text-sm text-[#1E293B] font-black min-w-0">
                                                        <Clock size={15} className="text-brand-start shrink-0" />
                                                        <span className="truncate">{app.appointmentTime || 'As scheduled'}</span>
                                                    </div>
                                                </div>
                                            </div>
                                            <div className="hidden sm:block h-9 w-px bg-slate-200 shrink-0" />
                                            <div className="min-w-0">
                                                <p className="text-[10px] font-black text-[#94A3B8] uppercase tracking-widest mb-0.5">Consultation Mode</p>
                                                <div className="flex items-center gap-1.5 text-sm font-black text-[#1E293B]">
                                                    {app.consultationType === 'Video Consultation' ? (
                                                        <><Video size={14} className="text-[#2ab5b5] shrink-0" /> Video</>
                                                    ) : (
                                                        <><MapPin size={14} className="text-brand-start shrink-0" /> In Clinic</>
                                                    )}
                                                </div>
                                            </div>
                                        </div>
                                    </div>

                                    {/* Actions */}
                                    <div className="flex items-center gap-2 w-full lg:w-auto lg:self-center">
                                        <button
                                            className="flex-1 lg:flex-none px-5 py-2.5 bg-brand-gradient text-white rounded-xl font-black text-xs uppercase tracking-widest flex items-center justify-center gap-1.5 hover:scale-[1.03] active:scale-95 transition-all shadow-lg shadow-brand-start/25"
                                            onClick={() => handleViewAppointment(app)}
                                        >
                                            <FileText size={14} /> View
                                        </button>
                                    </div>

                                </div>
                        </div>
                            );
                        })
                    )}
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
                                    Download Appointments
                                </div>
                                <p className="text-[10px] uppercase tracking-[0.1em] font-bold text-emerald-50">
                                    Select export timeframe
                                </p>
                            </div>
                            <button
                                onClick={() => setShowDownloadModal(false)}
                                className="w-8 h-8 rounded-full bg-white/20 flex items-center justify-center hover:bg-white/30 transition-colors shrink-0"
                            >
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
                                    <option value="all">All Time Records</option>
                                    <option value="1w">Past 7 Days</option>
                                    <option value="1m">Past 30 Days</option>
                                    <option value="1y">Past 1 Year</option>
                                    <option value="custom">Custom Date Range</option>
                                </select>
                            </div>
                            {downloadPeriod === 'custom' && (
                                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                                    <div className="space-y-2">
                                        <label className="text-[10px] font-black text-[#1E293B] uppercase tracking-widest pl-1">From</label>
                                        <input
                                            type="date"
                                            value={downloadFrom}
                                            onChange={(e) => setDownloadFrom(e.target.value)}
                                            className="w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-3 text-sm font-bold text-slate-700 outline-none focus:border-brand-start shadow-sm"
                                        />
                                    </div>
                                    <div className="space-y-2">
                                        <label className="text-[10px] font-black text-[#1E293B] uppercase tracking-widest pl-1">To</label>
                                        <input
                                            type="date"
                                            value={downloadTo}
                                            onChange={(e) => setDownloadTo(e.target.value)}
                                            className="w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-3 text-sm font-bold text-slate-700 outline-none focus:border-brand-start shadow-sm"
                                        />
                                    </div>
                                </div>
                            )}
                            <button
                                onClick={exportToExcel}
                                disabled={downloadPeriod === 'custom' && (!downloadFrom || !downloadTo || downloadFrom > downloadTo)}
                                className="w-full py-4 rounded-xl bg-brand-gradient text-white font-black text-[11px] uppercase tracking-widest hover:scale-105 transition-all shadow-xl shadow-brand-start/20 flex justify-center items-center gap-2"
                            >
                                <Download size={16} /> Download Excel File
                            </button>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
};

export default TodayAppointmentsPage;
