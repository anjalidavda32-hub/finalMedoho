import React, { useEffect, useState, useRef, useMemo } from 'react';
import { useParams, useNavigate, useLocation } from 'react-router-dom';
import {
    ArrowLeft, User, UserPlus, Phone, Mail, FileText, Activity, Thermometer,
    Calendar, HeartPulse, Edit, Zap, Ruler, TestTube,
    FileSearch, ReceiptText, ClipboardList, Plus, Trash2, Camera,
    Upload, X, Check, ChevronDown, ChevronUp,     Download, Loader2,
    Share2, Stethoscope, Search, Clock, ArrowRight, ExternalLink,
    Info, Video, MapPin, Building2, CreditCard, Smartphone,
    LayoutGrid, Wallet, Banknote,
    Weight
} from 'lucide-react';
import { notifyDeleted } from '../../utils/appToast';
import { getPatientById, updatePatient, getPatientList, readReportFilePreview, updateReportInPatient, removeReportFromPatient } from './mockPatientStore';
import { addPrescriptionFromPatientProfile } from '../prescriptions/mockPrescriptionStore';
import { getFollowUpList, updateFollowUp } from '../follow-ups/mockFollowUpStore';
import { createReferralFromPatientProfile, createReferral } from '../referrals/mockReferralsStore';
import { addInvoice } from '../billing/mockBillingStore';
import { formatAttendingDoctorName, patientBillToInvoice } from '../billing/patientBillToInvoice';
import { getOrganizationProfile } from '../kyc/mockKycStore';
import { getStaffList } from '../staff/mockStaffStore';
import { exportPatientRecordPdf } from '../../utils/patientRecordPdf';
import AppointmentReportsSection from '../lab-reports/components/AppointmentReportsSection';
import {
    mergeLabRequestWithLocalOverrides,
    normalizeUploadedReports,
    useLabReports
} from '../lab-reports/LabReportsContext';
import GeneratedLabReportPreview from '../lab-reports/components/GeneratedLabReportPreview';
import { useLabReportDocumentModel } from '../lab-reports/useLabReportDocumentModel';

function readHospitalProfileLocal() {
    try {
        const raw = localStorage.getItem('hospitalProfile');
        if (!raw) return null;
        return JSON.parse(raw);
    } catch {
        return null;
    }
}

/** Letterhead for print/PDF — onboarding `hospitalProfile` first, else Organization profile */
function buildHospitalLetterhead() {
    const org = getOrganizationProfile();
    const hp = readHospitalProfileLocal();
    const name = (hp?.name || org?.name || 'Medoho Hospital Group').trim();
    const tagline = (org?.tagline || 'Excellence in Precision Medicine').trim() || 'Clinical care record';
    const address =
        (hp?.address && String(hp.address).trim()) ||
        (org?.address && String(org.address).trim()) ||
        [org?.addressLine, org?.area, org?.city, org?.state, org?.pincode].filter(Boolean).join(', ') ||
        '';
    const phone =
        (hp?.phone && String(hp.phone).trim()) ||
        (org?.contactNumber && String(org.contactNumber).trim()) ||
        (Array.isArray(org?.phones) && org.phones[0] ? String(org.phones[0]).trim() : '') ||
        '';
    const email = (hp?.email || org?.email || '').trim();
    const regNo = (hp?.regNo || org?.registrationNumber || '').trim();
    return { name, tagline, address, phone, email, regNo };
}

const MEDICINES_LIST = [
    'Paracetamol 500mg', 'Amoxicillin 250mg', 'Ibuprofen 400mg',
    'Cough Syrup', 'Vitamin C 1000mg', 'Omeprazole 20mg',
    'Metformin 500mg', 'Cetirizine 10mg', 'Amlodipine 5mg',
    'Atorvastatin 10mg', 'Azithromycin 500mg', 'Pantoprazole 40mg'
];

const formatDisplayDate = (value) => {
    if (!value) return '—';
    const parsed = new Date(value);
    if (Number.isNaN(parsed.getTime())) return String(value);
    return parsed.toLocaleDateString('en-GB', {
        day: 'numeric',
        month: 'short',
        year: 'numeric'
    });
};

/** Logo-aligned blue header for print/PDF pages */
const PrintableRecordHeader = ({ letterhead, patient, dept, pageIndex, ribbonTitle }) => {
    const reportDate = formatDisplayDate(new Date());
    return (
        <header className="pdf-header mb-4 rounded-2xl overflow-hidden print-avoid-break border border-[#1f8ea1]/40">
            <div className="bg-gradient-to-r from-[#1f6e96] via-[#238aa3] to-[#2ca6ac] text-white px-5 pt-4 pb-0">
                <div className="flex flex-col sm:flex-row sm:justify-between sm:items-start gap-4">
                    <div className="min-w-0">
                        <p className="text-[22px] font-black tracking-tight leading-none font-sans">Medoho</p>
                        <p className="text-[12px] font-bold text-white mt-1 font-sans">{letterhead.name}</p>
                        <p className="text-[10px] text-white/80 mt-2 leading-relaxed max-w-md font-sans">
                            {letterhead.address || '—'}
                        </p>
                        {letterhead.phone && letterhead.phone !== '—' ? (
                            <p className="text-[10px] font-bold mt-1.5 text-white/90 font-sans">Contact: {letterhead.phone}</p>
                        ) : null}
                    </div>
                    <div className="text-right shrink-0">
                        <span className="inline-block bg-white/20 text-white text-[9px] font-black px-3 py-1 rounded-full uppercase tracking-widest font-sans">
                            Patient record
                        </span>
                        <p className="text-3xl font-black mt-2 font-sans tabular-nums">{String(pageIndex).padStart(2, '0')}</p>
                        <p className="text-[9px] text-white/70 mt-0.5 font-sans">of 03</p>
                        <p className="text-[9px] font-bold mt-2 text-white/85 font-sans">Ref MDH-{patient.id}</p>
                    </div>
                </div>
                <div className="grid grid-cols-3 gap-3 mt-5 pt-4 border-t border-white/25">
                    <div>
                        <p className="text-[8px] font-black uppercase tracking-widest text-white/60 font-sans">Report date</p>
                        <p className="text-[12px] font-black mt-0.5 font-sans">{reportDate}</p>
                    </div>
                    <div>
                        <p className="text-[8px] font-black uppercase tracking-widest text-white/60 font-sans">Attending doctor</p>
                        <p className="text-[12px] font-black mt-0.5 truncate font-sans">{patient.doctorName || '—'}</p>
                    </div>
                    <div>
                        <p className="text-[8px] font-black uppercase tracking-widest text-white/60 font-sans">Department</p>
                        <p className="text-[12px] font-black mt-0.5 truncate font-sans">{dept || '—'}</p>
                    </div>
                </div>
                <div className="mt-3 px-5 py-2 bg-[#1f6e96]/95 border-t border-white/25 text-center -mx-5">
                    <p className="text-[10px] font-black uppercase tracking-[0.14em] font-sans text-white">{ribbonTitle}</p>
                </div>
            </div>
        </header>
    );
};

const PrintableRecordFooter = ({ pageIndex }) => (
    <div className="mt-auto flex flex-col sm:flex-row justify-between items-end gap-6 pt-4 print-avoid-break border-t border-[#18486d]/20">
        <p className="text-[10px] text-[#111827] max-w-md leading-relaxed font-bold">
            Note: This is a computer-generated document from Medoho. Valid with digital reference only.
        </p>
        <div className="text-right">
            <p className="text-[10px] font-black uppercase tracking-widest text-[#111827]">Powered by</p>
            <p className="text-base font-black text-black mt-0.5">Medoho</p>
            <p className="text-[9px] text-[#111827] mt-1 font-bold">Healthcare management · Page {pageIndex} of 3</p>
        </div>
    </div>
);

const PatientProfilePage = () => {
    // PRINT-ONLY STYLES FOR PROFESSIONAL FORMAT
    const printStyles = `
        #printable-report {
            color: #000000;
            font-size: 14px;
            line-height: 1.5;
            background: #f5f9fd;
        }
        #printable-report p,
        #printable-report span,
        #printable-report td,
        #printable-report th,
        #printable-report h3,
        #printable-report h4,
        #printable-report h5,
        #printable-report div {
            color: #000000 !important;
            font-weight: 800 !important;
        }
        #printable-report .pdf-header p,
        #printable-report .pdf-header span {
            color: #ffffff !important;
        }
        @media print {
            body * { visibility: hidden; }
            #printable-report, #printable-report * { visibility: visible; }
            #printable-report { 
                position: absolute; 
                left: 0; 
                top: 0; 
                width: 100%; 
                padding: 12mm 14mm;
                background: #fff !important;
                -webkit-print-color-adjust: exact;
                print-color-adjust: exact;
            }
            .no-print { display: none !important; }
            @page { size: A4; margin: 12mm; }
            .print-avoid-break { break-inside: avoid; page-break-inside: avoid; }
            .report-card { border: 1px solid #e2e8f0; break-inside: avoid; }
            #printable-report .print-record-page-2,
            #printable-report .print-record-page-3 {
                page-break-before: always;
                break-before: page;
            }
        }
    `;

    const { id } = useParams();
    const navigate = useNavigate();
    const location = useLocation();
    const appointmentDateFromNav = location?.state?.appointmentDate || '';
    const followUpIdFromNav = location?.state?.followUpId || '';
    const resolveFollowUpIdForCompletion = () => {
        if (followUpIdFromNav) return followUpIdFromNav;
        if (!patient?.id || !appointmentDateFromNav) return '';
        const followUps = getFollowUpList();
        const match = followUps.find((fu) => {
            if (!fu || fu.patientId !== patient.id) return false;
            if (fu.followUpDate !== appointmentDateFromNav) return false;
            const status = String(fu.status || '').trim().toLowerCase();
            return status !== 'completed' && status !== 'rejected';
        });
        return match?.id || '';
    };
    const [patient, setPatient] = useState(null);
    const [activeSection, setActiveSection] = useState('reports');
    const [showFullReport, setShowFullReport] = useState(false);
    const [isEditingProfile, setIsEditingProfile] = useState(false);
    const [tempPatient, setTempPatient] = useState(null);

    // Session State for Sidebar Sync
    const [sessionData, setSessionData] = useState({
        prescriptions: [],
        reports: [],
        followUp: null,
        referral: null,
        bills: [],
        notes: ''
    });
    const [showAddPrescriptionModal, setShowAddPrescriptionModal] = useState(false);
    /** When set, prescription modal opens in edit mode for this record */
    const [editingPrescription, setEditingPrescription] = useState(null);
    const [showAddReportModal, setShowAddReportModal] = useState(false);
    /** Lab visit request panel (list + request form); hidden until user taps Request report. */
    const [showLabRequestsPanel, setShowLabRequestsPanel] = useState(false);
    const [showAddFollowUpModal, setShowAddFollowUpModal] = useState(false);
    const [showAddReferralModal, setShowAddReferralModal] = useState(false);
    const [showAddBillModal, setShowAddBillModal] = useState(false);
    const [viewingPrescription, setViewingPrescription] = useState(null);
    const [viewingReport, setViewingReport] = useState(null);
    const [viewingFollowUp, setViewingFollowUp] = useState(null);
    const [viewingBill, setViewingBill] = useState(null);
    const [viewingReferral, setViewingReferral] = useState(null);
    const [showAllPrescriptions, setShowAllPrescriptions] = useState(false);
    const [showAllReports, setShowAllReports] = useState(false);
    const [showAllBills, setShowAllBills] = useState(false);
    const [showAllReferrals, setShowAllReferrals] = useState(false);
    const [showAllFollowUps, setShowAllFollowUps] = useState(false);
    const { reportsByPatient, replaceRequestReport, removeRequestReport, requestsToday } = useLabReports();

    const [letterhead, setLetterhead] = useState(() => buildHospitalLetterhead());
    const [pdfBusy, setPdfBusy] = useState(false);

    useEffect(() => {
        const sync = () => setLetterhead(buildHospitalLetterhead());
        sync();
        window.addEventListener('storage', sync);
        window.addEventListener('medoho-organization-changed', sync);
        return () => {
            window.removeEventListener('storage', sync);
            window.removeEventListener('medoho-organization-changed', sync);
        };
    }, []);

    useEffect(() => {
        const syncPatient = () => {
            const data = getPatientById(id);
            if (data) {
                setPatient({
                    ...data,
                    bills: data.bills || [],
                    referrals: data.referrals || [],
                    prescriptions: data.prescriptions || []
                });
            }
        };
        syncPatient();
        window.addEventListener('medoho-patients-changed', syncPatient);
        return () => window.removeEventListener('medoho-patients-changed', syncPatient);
    }, [id]);

    useEffect(() => {
        if (activeSection !== 'reports') {
            setShowLabRequestsPanel(false);
        }
    }, [activeSection]);

    const printSnapshot = useMemo(() => {
        if (!patient) {
            return { latestRx: null, meds: [], latestBill: null, dept: '—' };
        }
        const prescriptions = patient.prescriptions || [];
        const sortedPresc = [...prescriptions].sort(
            (a, b) => new Date(b.date || 0) - new Date(a.date || 0)
        );
        const latestRx = sortedPresc[0] || null;
        const meds = latestRx?.medicines || [];
        const bills = patient.bills || [];
        const sortedBills = [...bills].sort(
            (a, b) => new Date(b.date || 0) - new Date(a.date || 0)
        );
        const latestBill = sortedBills[0] || null;
        const dept =
            patient.doctorSpeciality ||
            patient.doctorSpecialization ||
            patient.department ||
            '—';
        return { latestRx, meds, latestBill, dept };
    }, [patient]);

    const labRequestMatchesPatient = (req, p) => {
        if (!p?.id || !req) return false;
        const pid = String(p.id);
        const altPid = String(p.patientId || p.patientID || '');
        const rid = String(req.patientId || '');
        if (rid && (rid === pid || (altPid && rid === altPid))) return true;
        const a = String(req.patientName || '').trim().toLowerCase();
        const b = String(p.name || '').trim().toLowerCase();
        return Boolean(a && b && a === b);
    };

    /** Final PDFs on completed lab orders (reads disk overrides so submit shows without navigation). */
    const labOrderMedicalReports = useMemo(() => {
        if (!patient?.id) return [];
        const list = Array.isArray(requestsToday) ? requestsToday : [];
        const out = [];
        const seen = new Set();
        list.forEach((raw) => {
            const req = mergeLabRequestWithLocalOverrides(raw);
            if (!labRequestMatchesPatient(req, patient)) return;
            const st = String(req.status || req.workflowStatus || '').toLowerCase().replace(/\s+/g, '_');
            if (st !== 'completed' && st !== 'done') return;
            const uploads = normalizeUploadedReports(req);
            const last = uploads.at(-1) || req.uploadedReport;
            if (!last?.id || seen.has(last.id)) return;
            seen.add(last.id);
            out.push({
                ...last,
                linkedLabRequestId: last.linkedLabRequestId || req.id
            });
        });
        return out;
    }, [patient, requestsToday]);

    const visibleMedicalReports = useMemo(() => {
        const fromPatient = Array.isArray(patient?.reports) ? patient.reports : [];
        const fromLab = Array.isArray(reportsByPatient?.[patient?.id])
            ? reportsByPatient[patient.id]
                .filter((row) => row?.status === 'completed' && row?.report)
                .map((row) => row.report)
            : [];
        const seen = new Set();
        const merged = [...fromLab, ...labOrderMedicalReports, ...fromPatient].filter((rep) => {
            const key = rep?.id || rep?.linkedLabRequestId || rep?.name;
            if (!key || seen.has(key)) return false;
            seen.add(key);
            return true;
        });
        return merged;
    }, [patient?.id, patient?.reports, reportsByPatient, labOrderMedicalReports]);

    const handleReplaceMedicalReport = async (report, file) => {
        if (!patient?.id || !report || !file) return;
        if (report.linkedLabRequestId) {
            await replaceRequestReport({
                requestId: report.linkedLabRequestId,
                patientId: patient.id,
                testName: report.name || 'Lab report',
                file,
                notes: report.remarks || '',
                replaceReportId: report.id
            });
            return;
        }
        const preview = await readReportFilePreview(file);
        updateReportInPatient(patient.id, report.id, {
            name: file.name,
            fileName: file.name,
            size: file?.size ? `${(file.size / 1024 / 1024).toFixed(1)} MB` : report.size,
            preview: preview || report.preview,
            updatedAt: new Date().toISOString()
        });
    };

    const handleDeleteMedicalReport = async (report) => {
        if (!patient?.id || !report) return;
        // Always remove local report row immediately for responsive UX.
        removeReportFromPatient(patient.id, report.id);
        notifyDeleted('Medical report');
        if (report.linkedLabRequestId) {
            try {
                await removeRequestReport({
                    requestId: report.linkedLabRequestId,
                    patientId: patient.id,
                    reportId: report.id
                });
            } catch {
                // local delete already done; keep UI consistent in offline mode
            }
        }
    };

    const handleDownloadPatientPdf = async () => {
        if (!patient?.id) return;
        setPdfBusy(true);
        try {
            const base = `Medoho-Patient-${patient.id}-${(patient.name || 'record').replace(/\s+/g, '-')}`;
            await exportPatientRecordPdf({ fileBase: base.slice(0, 120) });
            if (patient.appointmentStatus !== 'Completed') {
                updatePatient(patient.id, { appointmentStatus: 'Completed' });
                setPatient((p) => (p ? { ...p, appointmentStatus: 'Completed' } : p));
            }
        } catch (e) {
            console.error(e);
            const message = e instanceof Error ? e.message : 'Unknown PDF error';
            window.alert(`Could not create PDF: ${message}. Use Print and choose Save as PDF instead.`);
        } finally {
            setPdfBusy(false);
        }
    };

    if (!patient) return <div className="min-h-screen bg-[#F8FAFC] flex items-center justify-center font-bold text-slate-500">Loading profile...</div>;

    const sections = [

        { id: 'pres', label: 'Prescription', icon: <ClipboardList size={22} />, color: 'bg-emerald-50 text-emerald-600 border-emerald-100' },
        { id: 'reports', label: 'Reports', icon: <FileSearch size={22} />, color: 'bg-amber-50 text-amber-600 border-amber-100' },
        { id: 'followup', label: 'Follow-up', icon: <Calendar size={22} />, color: 'bg-rose-50 text-rose-600 border-rose-100' },
        { id: 'referral', label: 'Referral', icon: <Share2 size={22} />, color: 'bg-blue-50 text-blue-600 border-blue-100' },
        { id: 'bill', label: 'Bill', icon: <ReceiptText size={22} />, color: 'bg-indigo-50 text-indigo-600 border-indigo-100' },

    ];

    const toggleSection = (sectionId) => {
        setActiveSection(activeSection === sectionId ? null : sectionId);
    };

    return (
        <div className="min-h-screen bg-[#F8FAFC] print:bg-white">

            {/* Header - Hidden on print */}
            <header className="h-14 sm:h-16 bg-white border-b border-[#E2E8F0] px-3 sm:px-4 lg:px-6 flex items-center justify-between sticky top-0 z-40 print:hidden">
                <div className="flex items-center gap-4">
                    <button onClick={() => navigate('/patients')} className="text-[#64748B] hover:text-brand-start transition-colors">
                        <ArrowLeft size={18} />
                    </button>
                    <div className="h-5 w-[1px] bg-slate-200"></div>
                    <h1 className="text-base sm:text-lg font-black text-[#1E293B] tracking-tight">Clinical Dashboard</h1>
                </div>
                <div className="flex items-center gap-2">
                    {isEditingProfile ? (
                        <>
                            <button
                                onClick={() => {
                                    updatePatient(patient.id, tempPatient);
                                    setPatient(tempPatient);
                                    setIsEditingProfile(false);
                                }}
                                className="bg-emerald-500 hover:bg-emerald-600 text-white py-2 px-4 rounded-xl font-bold text-xs tracking-wide transition-all flex items-center gap-2 shadow-lg shadow-emerald-500/20"
                            >
                                <Check size={14} /> Save
                            </button>
                            <button
                                onClick={() => setIsEditingProfile(false)}
                                className="bg-slate-100 hover:bg-slate-200 text-slate-700 py-2 px-4 rounded-xl font-bold text-xs tracking-wide transition-all"
                            >
                                <X size={14} /> Cancel
                            </button>
                        </>
                    ) : (
                        <button
                            onClick={() => {
                                setTempPatient(patient);
                                setIsEditingProfile(true);
                            }}
                            className="bg-slate-100 hover:bg-slate-200 text-slate-700 py-2 px-4 rounded-xl font-bold text-xs tracking-wide transition-all flex items-center gap-2"
                        >
                            <Edit size={14} /> Edit
                        </button>
                    )}
                    {!isEditingProfile && (
                        <>
                            <button
                                type="button"
                                disabled={pdfBusy}
                                onClick={handleDownloadPatientPdf}
                                title="Save and print 3-page PDF (patient, prescription, billing)"
                                className="inline-flex items-center gap-2 bg-brand-gradient text-white py-2 px-4 sm:px-5 rounded-xl font-black text-xs uppercase tracking-wide shadow-lg shadow-brand-start/20 hover:scale-[1.02] active:scale-95 transition-all disabled:opacity-60 disabled:pointer-events-none"
                            >
                                {pdfBusy ? (
                                    <Loader2 size={15} className="animate-spin" strokeWidth={2.25} />
                                ) : (
                                    <Download size={15} strokeWidth={2.25} />
                                )}
                                Save & Print
                            </button>
                        </>
                    )}
                </div>
            </header>

            <div className="max-w-[1240px] mx-auto py-2 sm:py-3 md:py-4 px-2 sm:px-3 md:px-4 space-y-3 sm:space-y-4">
                {/* UNIVERSAL PROFILE CONTAINER - Consolidates all profile info into 3 child divs */}
                <div className={`bg-white rounded-[28px] sm:rounded-[32px] lg:rounded-[40px] border ${isEditingProfile ? 'border-brand-start ring-4 sm:ring-6 lg:ring-8 ring-brand-start/5' : 'border-[#E2E8F0] shadow-sm'} p-3 sm:p-5 md:p-6 lg:p-8 transition-all duration-500`}>
                    <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 sm:gap-6 md:gap-8 lg:gap-10">

                        {/* COLUMN 1: Identity & Case Narrative (4/12) */}
                        <div className="lg:col-span-4 flex flex-col gap-2 sm:gap-3">
                            <div className="flex items-center gap-3 sm:gap-4 md:gap-6">
                                <div className="w-14 h-14 sm:w-16 sm:h-16 md:w-20 md:h-20 shrink-0 rounded-2xl sm:rounded-[28px] md:rounded-[36px] bg-brand-start/10 text-brand-start flex items-center justify-center font-black text-2xl sm:text-3xl md:text-4xl border-2 sm:border-4 border-white ring-1 ring-brand-start/5 shadow-sm">
                                    {(isEditingProfile ? tempPatient.name : patient.name).substring(0, 2).toUpperCase()}
                                </div>
                                <div className="space-y-1">
                                    {isEditingProfile ? (
                                        <input
                                            value={tempPatient.name}
                                            onChange={(e) => setTempPatient({ ...tempPatient, name: e.target.value })}
                                            className="text-2xl font-black text-[#1E293B] bg-slate-50 border border-slate-100 rounded-xl px-4 py-2 outline-none w-full mb-1"
                                        />
                                    ) : (
                                        <h2 className="text-xl sm:text-2xl md:text-3xl font-black text-[#1E293B] tracking-tight leading-none">{patient.name}</h2>
                                    )}
                                    <div className="flex items-center gap-2">
                                        <span className="bg-slate-100 text-slate-500 text-[10px] font-black px-2 py-0.5 rounded-md tracking-widest uppercase">Patient ID: {patient.id}</span>
                                        <span className={`px-2 py-0.5 rounded-md text-[10px] font-black tracking-widest uppercase ${patient.gender === 'Female' ? 'bg-rose-50 text-rose-500' : 'bg-brand-start/10 text-brand-start'}`}>{patient.gender}</span>
                                    </div>
                                </div>
                            </div>

                            <div className="bg-slate-50/50 rounded-2xl sm:rounded-3xl p-3 sm:p-4 md:p-5 border border-slate-100 space-y-2.5 sm:space-y-3">
                                <div>
                                    <p className="text-[15px] font-black text-brand-start/80 uppercase tracking-widest mb-1.5 flex items-center gap-2"><MapPin size={12} /> Residential Address</p>
                                    {isEditingProfile ? (
                                        <input value={tempPatient.address} onChange={(e) => setTempPatient({ ...tempPatient, address: e.target.value })} className="w-full bg-white border border-slate-200 rounded-lg p-2 text-sm font-bold" />
                                    ) : (
                                        <p className="text-xs font-bold text-slate-800 uppercase leading-snug">{patient.address || 'Address not listed'}</p>
                                    )}
                                </div>
                                <div className="pt-3 border-t border-slate-100">
                                    <p className="text-[15px] font-black text-brand-start/80 uppercase tracking-widest mb-1.5 flex items-center gap-2"><ClipboardList size={12} />Symptoms</p>
                                    {isEditingProfile ? (
                                        <textarea value={tempPatient.symptoms} onChange={(e) => setTempPatient({ ...tempPatient, symptoms: e.target.value })} className="w-full bg-white border border-slate-200 rounded-lg p-2 text-sm font-bold h-20 resize-none" />
                                    ) : (
                                        <p className="text-sm font-medium text-slate-800 leading-relaxed">
                                            {patient.symptoms?.trim() ? patient.symptoms : 'Not provided.'}
                                        </p>
                                    )}
                                </div>
                            </div>
                        </div>

                        {/* COLUMN 2: Clinical & Contact Tray (4/12) */}
                        <div className="lg:col-span-4 border-l border-slate-100 pl-0 lg:pl-6 xl:pl-10 flex flex-col gap-4 sm:gap-5 md:gap-6">
                            <div className="grid grid-cols-2 gap-x-4 sm:gap-x-5 md:gap-x-6 gap-y-4 sm:gap-y-5">
                                <div className="space-y-1">
                                    <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Age Record</p>
                                    <p className="text-xl font-black text-slate-800">{patient.age} Years</p>
                                </div>
                                <div className="space-y-1 text-right">
                                    <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest">
                                        {appointmentDateFromNav ? 'Appointment Date' : 'Joined On'}
                                    </p>
                                    <p className="text-sm font-black text-slate-600">
                                        {appointmentDateFromNav || patient.joinDate}
                                    </p>
                                </div>
                                <div className="col-span-2 pt-2 border-t border-slate-50 space-y-4">
                                    <div className="flex items-center justify-between group">
                                        <div className="space-y-0.5">
                                            <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Primary Contact</p>
                                            <p className="text-base font-black text-slate-800">{patient.phone}</p>
                                        </div>
                                        <div className="w-10 h-10 rounded-xl bg-slate-50 text-slate-400 flex items-center justify-center group-hover:bg-brand-start group-hover:text-white transition-all cursor-pointer shadow-sm">
                                            <Phone size={18} />
                                        </div>
                                    </div>
                                    <div className="flex items-center justify-between group">
                                        <div className="space-y-0.5">
                                            <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Email Identity</p>
                                            <p className="text-base font-black text-slate-800 truncate max-w-[180px]">{patient.email || 'N/A'}</p>
                                        </div>
                                        <div className="w-10 h-10 rounded-xl bg-slate-50 text-slate-400 flex items-center justify-center group-hover:bg-brand-start group-hover:text-white transition-all cursor-pointer shadow-sm">
                                            <Mail size={18} />
                                        </div>
                                    </div>
                                    <div className="pt-4 border-t border-slate-100">
                                        <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-1.5">Doctor Specialization</p>
                                        <div className="bg-brand-start/5 border border-brand-start/10 rounded-xl px-4 py-2 flex items-center justify-between gap-3">
                                            <span className="text-sm font-black text-brand-start uppercase tracking-tight">
                                                {patient.doctorSpeciality || patient.doctorSpecialization || patient.department || 'Not assigned'}
                                            </span>
                                            <Stethoscope size={16} className="text-brand-start/40 shrink-0" />
                                        </div>
                                    </div>
                                </div>
                            </div>
                        </div>

                        {/* COLUMN 3: Vital Analytics (4/12) — md: 4-in-a-row when tray is full-width; lg+: 2×2 in narrow sidebar */}
                        <div className="lg:col-span-4 border-l border-slate-100 pl-0 lg:pl-6 xl:pl-10 min-w-0">
                            <div className="mb-3 sm:mb-4 rounded-xl border border-slate-200 bg-slate-50/70 px-3 py-2 flex items-center justify-between">
                                <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Priority</p>
                                <span
                                    className={`inline-flex items-center px-3 py-1 rounded-full text-[11px] font-black uppercase tracking-wider border ${
                                        String(patient.priority || patient.appointmentPriority || 'Normal').trim().toLowerCase() === 'emergency'
                                            ? 'bg-rose-50 text-rose-700 border-rose-200'
                                            : String(patient.priority || patient.appointmentPriority || 'Normal').trim().toLowerCase() === 'urgent'
                                            ? 'bg-amber-50 text-amber-700 border-amber-200'
                                            : 'bg-emerald-50 text-emerald-700 border-emerald-200'
                                    }`}
                                >
                                    {String(patient.priority || patient.appointmentPriority || 'Normal').trim()}
                                </span>
                            </div>
                            <h3 className="text-[11px] font-black text-slate-700 uppercase tracking-[0.2em] mb-4">Real-time Vitals</h3>
                            <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-2 gap-2.5 sm:gap-3 min-w-0">
                                <VitalInput icon={<HeartPulse size={22} />} label="BP" val={isEditingProfile ? (tempPatient.vitals?.bp || tempPatient.bp) : (patient.vitals?.bp || patient.bp)} unit="mmHg" isEdit={isEditingProfile} onChange={(v) => setTempPatient({ ...tempPatient, vitals: { ...(tempPatient.vitals || {}), bp: v } })} color="rose" />
                                <VitalInput icon={<TestTube size={22} />} label="Sugar" val={isEditingProfile ? (tempPatient.vitals?.sugar || tempPatient.sugar) : (patient.vitals?.sugar || patient.sugar)} unit="mg/dL" isEdit={isEditingProfile} onChange={(v) => setTempPatient({ ...tempPatient, vitals: { ...(tempPatient.vitals || {}), sugar: v } })} color="blue" />
                                <VitalInput icon={<Thermometer size={22} />} label="Temp" val={isEditingProfile ? (tempPatient.vitals?.fever || tempPatient.fever) : (patient.vitals?.fever || patient.fever)} unit="°F" isEdit={isEditingProfile} onChange={(v) => setTempPatient({ ...tempPatient, vitals: { ...(tempPatient.vitals || {}), fever: v } })} color="amber" />
                                <VitalInput icon={<Weight size={22} />} label="Weight" val={isEditingProfile ? (tempPatient.vitals?.weight || tempPatient.weight) : (patient.vitals?.weight || patient.weight)} unit="kg" isEdit={isEditingProfile} onChange={(v) => setTempPatient({ ...tempPatient, vitals: { ...(tempPatient.vitals || {}), weight: v } })} color="emerald" />
                            </div>
                        </div>
                    </div>
                </div>

                {/* CLINICAL ACTION TABS */}
                <div className="bg-white rounded-[32px] border border-[#E2E8F0] shadow-sm p-2 md:p-3 flex flex-nowrap items-stretch gap-2 md:gap-3 overflow-x-auto no-scrollbar w-full">
                    {sections.map((section) => (
                        <button
                            key={section.id}
                            onClick={() => setActiveSection(section.id)}
                            className={`shrink-0 sm:shrink sm:flex-1 sm:basis-0 sm:min-w-0 min-w-[112px] flex flex-col items-center justify-center gap-1.5 sm:gap-2 py-2 sm:py-2.5 md:py-3 rounded-[22px] sm:rounded-[24px] md:rounded-[28px] transition-all duration-300 border-2 ${activeSection === section.id ? 'bg-brand-gradient border-[#1a6b8a] shadow-xl shadow-brand-start/20 scale-[1.02]' : 'bg-white border-[#F1F5F9] hover:bg-slate-50 hover:border-slate-200'}`}
                        >
                            <div className={`w-12 h-12 rounded-2xl flex items-center justify-center shadow-inner ${activeSection === section.id ? 'bg-white/10 text-white' : section.color}`}>
                                {section.icon}
                            </div>
                            <div className="text-center">
                                <span className={`block text-[15px] font-black uppercase tracking-widest ${activeSection === section.id ? 'text-white' : 'text-slate-900'}`}>
                                    {section.label}
                                </span>
                                <span className={`text-[9px] font-black uppercase tracking-wider opacity-60 ${activeSection === section.id ? 'text-white' : 'text-slate-400'}`}>
                                    {section.id === 'pres' && `${(patient.prescriptions || []).length} Records`}
                                    {section.id === 'reports' && `${visibleMedicalReports.length} Documents`}
                                    {section.id === 'followup' && (
                                        (patient.followUps || []).length > 0
                                            ? `Next: ${new Date(patient.followUps[0].date).toLocaleDateString('en-GB', { day: 'numeric', month: 'short' })}`
                                            : 'No Schedule'
                                    )}
                                    {section.id === 'referral' && `${(patient.referrals || []).length} Sent`}
                                    {section.id === 'bill' && `${(patient.bills || []).length} Invoices`}
                                </span>
                            </div>
                        </button>
                    ))}
                </div>

                {/* ACTIVE CONTENT AREA */}
                {activeSection && (
                    <div className="bg-white rounded-[24px] sm:rounded-[28px] md:rounded-[32px] border border-[#E2E8F0] shadow-xl p-3 sm:p-5 md:p-6 lg:p-8 animate-in fade-in slide-in-from-bottom-4 duration-500">
                        {activeSection === 'pres' && (
                            <div className="space-y-6">
                                <div className="flex items-center justify-between mb-3 pb-3 border-b border-slate-100">
                                    <h4 className="text-xs font-extrabold text-slate-700 uppercase tracking-[0.12em]">Prescription History</h4>
                                    <button
                                        onClick={() => {
                                            setEditingPrescription(null);
                                            setShowAddPrescriptionModal(true);
                                        }}
                                        className="bg-brand-gradient text-white flex items-center gap-2 px-5 py-2.5 rounded-xl font-extrabold text-[11px] uppercase tracking-[0.12em] shadow-lg shadow-brand-start/20 hover:scale-[1.02] transition-all"
                                    >
                                        <Plus size={16} /> New Prescription
                                    </button>
                                </div>
                                <div className={`space-y-6 ${(patient.prescriptions || []).length > 5 ? 'max-h-[700px] overflow-y-auto pr-2 custom-scrollbar' : ''}`}>
                                    {(!patient.prescriptions || patient.prescriptions.length === 0) ? (
                                        <div className="text-center py-20 border-2 border-dashed border-slate-100 rounded-[32px] text-slate-300 font-bold italic">
                                            No prescription history found.
                                        </div>
                                    ) : (
                                        <div className="space-y-4">
                                            {[...patient.prescriptions]
                                                .sort((a, b) => new Date(b.date) - new Date(a.date))
                                                .slice(0, showAllPrescriptions ? patient.prescriptions.length : 3)
                                                .map((pres, i) => (
                                                    <div key={pres.id || i} className="bg-slate-50/50 border border-slate-100 rounded-[20px] p-5 flex items-center justify-between hover:border-slate-200 transition-colors">
                                                        <div className="flex items-center gap-10">
                                                            <div className="w-28 pl-2">
                                                                <p className="text-[9px] font-black text-[#64748B] uppercase tracking-widest mb-1.5">DATE</p>
                                                                <p className="font-black text-[#1E293B] text-[13px]">{new Date(pres.date).toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' })}</p>
                                                            </div>
                                                            <div className="w-px h-10 bg-slate-200"></div>
                                                            <div>
                                                                <p className="text-[9px] font-black text-[#64748B] uppercase tracking-widest mb-1.5">PRESCRIBED BY</p>
                                                                <p className="font-black text-[#1E293B] text-[13px]">{formatAttendingDoctorName(pres?.doctorName, patient?.doctorName)}</p>
                                                            </div>
                                                        </div>
                                                        <button
                                                            type="button"
                                                            onClick={() => setViewingPrescription(pres)}
                                                            className="bg-white border-2 border-slate-100 text-[#1a6b8a] font-black text-[11px] uppercase tracking-widest px-6 sm:px-8 py-2.5 rounded-xl hover:border-[#1a6b8a] hover:shadow-md transition-all active:scale-95 shrink-0"
                                                        >
                                                            VIEW
                                                        </button>
                                                    </div>
                                                ))}
                                            {patient.prescriptions.length > 3 && !showAllPrescriptions && (
                                                <button
                                                    onClick={() => setShowAllPrescriptions(true)}
                                                    className="w-full py-4 mt-2 border-2 border-dashed border-slate-200 rounded-2xl text-[10px] font-black text-[#64748B] uppercase tracking-[0.15em] hover:border-brand-start hover:text-brand-start hover:bg-brand-50/50 transition-all"
                                                >
                                                    View {patient.prescriptions.length - 3} More Session{patient.prescriptions.length - 3 > 1 ? 's' : ''}
                                                </button>
                                            )}
                                        </div>
                                    )}
                                </div>
                            </div>
                        )}
                        {activeSection === 'reports' && (
                            <div className="space-y-6">
                                <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between mb-3 pb-3 border-b border-slate-100">
                                    <h4 className="text-xs font-extrabold text-slate-700 uppercase tracking-[0.12em] shrink-0">Medical History Reports</h4>
                                    <div className="flex flex-wrap items-center justify-end gap-2">
                                        <button
                                            type="button"
                                            onClick={() => setShowLabRequestsPanel((open) => !open)}
                                            aria-expanded={showLabRequestsPanel}
                                            className={`flex items-center gap-2 px-5 py-2.5 rounded-xl font-extrabold text-[11px] uppercase tracking-[0.12em] border shadow-sm hover:scale-[1.02] transition-all ${
                                                showLabRequestsPanel
                                                    ? 'bg-slate-50 border-[#CBD5E1] text-[#1E293B] hover:border-[#94A3B8] hover:text-[#0F172A]'
                                                    : 'bg-white border-[#E2E8F0] text-[#64748B] hover:text-[#1E293B] hover:border-[#CBD5E1]'
                                            }`}
                                        >
                                            <ClipboardList size={16} className="shrink-0" />
                                            {showLabRequestsPanel ? 'Close requests' : 'Request report'}
                                        </button>
                                        <button
                                            type="button"
                                            onClick={() => setShowAddReportModal(true)}
                                            className="bg-brand-gradient text-white flex items-center gap-2 px-5 py-2.5 rounded-xl font-extrabold text-[11px] uppercase tracking-[0.12em] shadow-lg shadow-brand-start/20 hover:scale-[1.02] transition-all"
                                        >
                                            <Plus size={16} /> New Report
                                        </button>
                                    </div>
                                </div>
                                {showLabRequestsPanel && (
                                    <div className="rounded-[24px] border border-slate-100 bg-slate-50/40 p-4 sm:p-5">
                                        <p className="text-[10px] font-black text-slate-500 uppercase tracking-[0.14em] mb-3">Lab requests for this visit</p>
                                        <AppointmentReportsSection
                                            appointment={{
                                                appointmentRowId: `PT-APPT-${patient?.id || 'unknown'}`,
                                                patientId: patient?.id || '',
                                                id: patient?.id || '',
                                                name: patient?.name || 'Unknown Patient',
                                                age: patient?.age,
                                                gender: patient?.gender,
                                                department: patient?.department || patient?.doctorSpeciality || 'General Medicine'
                                            }}
                                            requestFormOpen={showLabRequestsPanel}
                                            onRequestFormOpenChange={setShowLabRequestsPanel}
                                        />
                                    </div>
                                )}
                                <div className={`space-y-4 ${visibleMedicalReports.length > 5 ? 'max-h-[700px] overflow-y-auto pr-2 custom-scrollbar' : ''}`}>
                                    {visibleMedicalReports.length === 0 ? (
                                        <div className="text-center py-20 border-2 border-dashed border-slate-100 rounded-[32px] text-slate-300 font-bold italic">
                                            No diagnostic reports uploaded yet.
                                        </div>
                                    ) : (
                                        <div className="space-y-4">
                                            {[...visibleMedicalReports]
                                                .sort((a, b) => new Date(b.date) - new Date(a.date))
                                                .slice(0, showAllReports ? visibleMedicalReports.length : 3)
                                                .map((report) => (
                                                    <ReportCard
                                                        key={report.id}
                                                        report={report}
                                                        onView={() => setViewingReport(report)}
                                                        onReplace={handleReplaceMedicalReport}
                                                        onDelete={handleDeleteMedicalReport}
                                                    />
                                                ))}

                                            {visibleMedicalReports.length > 3 && !showAllReports && (
                                                <button
                                                    onClick={() => setShowAllReports(true)}
                                                    className="w-full py-4 mt-2 border-2 border-dashed border-slate-200 rounded-2xl text-[10px] font-black text-[#64748B] uppercase tracking-[0.15em] hover:border-brand-start hover:text-brand-start hover:bg-brand-50/50 transition-all"
                                                >
                                                    View {visibleMedicalReports.length - 3} More Report{visibleMedicalReports.length - 3 > 1 ? 's' : ''}
                                                </button>
                                            )}
                                        </div>
                                    )}
                                </div>
                            </div>
                        )}
                        {activeSection === 'bill' && (
                            <div className="space-y-6">
                                <div className="flex items-center justify-between mb-3 pb-3 border-b border-slate-100">
                                    <h4 className="text-xs font-extrabold text-slate-700 uppercase tracking-[0.12em]">Patient Ledger & Invoices</h4>
                                    <button
                                        onClick={() => setShowAddBillModal(true)}
                                        className="bg-brand-gradient text-white flex items-center gap-2 px-5 py-2.5 rounded-xl font-extrabold text-[11px] uppercase tracking-[0.12em] shadow-lg shadow-brand-start/20 hover:scale-[1.02] transition-all"
                                    >
                                        <Plus size={16} /> New Bill
                                    </button>
                                </div>
                                <div className="space-y-6">
                                    {(!patient.bills || patient.bills.length === 0) ? (
                                        <div className="text-center py-20 border-2 border-dashed border-slate-100 rounded-[32px] text-slate-300 font-bold italic">
                                            No billing history found.
                                        </div>
                                    ) : (
                                        <div className="space-y-4">
                                            {[...patient.bills]
                                                .sort((a, b) => new Date(b.date) - new Date(a.date))
                                                .slice(0, showAllBills ? patient.bills.length : 3)
                                                .map((bill) => (
                                                    <BillCard key={bill.id} bill={bill} onView={() => setViewingBill(bill)} />
                                                ))}

                                            {patient.bills.length > 3 && !showAllBills && (
                                                <button
                                                    onClick={() => setShowAllBills(true)}
                                                    className="w-full py-4 mt-2 border-2 border-dashed border-slate-200 rounded-2xl text-[10px] font-black text-[#64748B] uppercase tracking-[0.15em] hover:border-brand-start hover:text-brand-start hover:bg-brand-50/50 transition-all"
                                                >
                                                    View {patient.bills.length - 3} More Invoice{patient.bills.length - 3 > 1 ? 's' : ''}
                                                </button>
                                            )}
                                        </div>
                                    )}
                                </div>
                            </div>
                        )}
                        {activeSection === 'referral' && (
                            <div className="space-y-6">
                                <div className="flex items-center justify-between mb-3 pb-3 border-b border-slate-100">
                                    <h4 className="text-xs font-extrabold text-slate-700 uppercase tracking-[0.12em]">Referrals</h4>
                                    <button
                                        onClick={() => setShowAddReferralModal(true)}
                                        className="bg-brand-gradient text-white flex items-center gap-2 px-5 py-2.5 rounded-xl font-extrabold text-[11px] uppercase tracking-[0.12em] shadow-lg shadow-brand-start/20 hover:scale-[1.02] transition-all"
                                    >
                                        <Plus size={16} /> New Referral
                                    </button>
                                </div>
                                <div className="space-y-6">
                                    {(!patient.referrals || patient.referrals.length === 0) ? (
                                        <div className="text-center py-20 border-2 border-dashed border-slate-100 rounded-[32px] text-slate-300 font-bold italic">
                                            No external referrals recorded.
                                        </div>
                                    ) : (
                                        <div className="space-y-4">
                                            {[...patient.referrals]
                                                .sort((a, b) => new Date(b.date) - new Date(a.date))
                                                .slice(0, showAllReferrals ? patient.referrals.length : 3)
                                                .map((ref) => (
                                                    <ReferralCard key={ref.id} referral={ref} patientName={patient.name} onView={() => setViewingReferral(ref)} />
                                                ))}

                                            {patient.referrals.length > 3 && !showAllReferrals && (
                                                <button
                                                    onClick={() => setShowAllReferrals(true)}
                                                    className="w-full py-4 mt-2 border-2 border-dashed border-slate-200 rounded-2xl text-[10px] font-black text-[#64748B] uppercase tracking-[0.15em] hover:border-brand-start hover:text-brand-start hover:bg-brand-50/50 transition-all"
                                                >
                                                    View {patient.referrals.length - 3} More Referral{patient.referrals.length - 3 > 1 ? 's' : ''}
                                                </button>
                                            )}
                                        </div>
                                    )}
                                </div>
                            </div>
                        )}
                        {activeSection === 'followup' && (
                            <div className="space-y-6">
                                <div className="flex items-center justify-between mb-3 pb-3 border-b border-slate-100">
                                    <h4 className="text-xs font-extrabold text-slate-700 uppercase tracking-[0.12em]">Follow-up History</h4>
                                    <button
                                        onClick={() => setShowAddFollowUpModal(true)}
                                        className="bg-brand-gradient text-white flex items-center gap-2 px-5 py-2.5 rounded-xl font-extrabold text-[11px] uppercase tracking-[0.12em] shadow-lg shadow-brand-start/20 hover:scale-[1.02] transition-all"
                                    >
                                        <Plus size={16} /> Record Follow-up
                                    </button>
                                </div>
                                <div className="space-y-6">
                                    {(!patient.followUps || patient.followUps.length === 0) ? (
                                        <div className="text-center py-20 border-2 border-dashed border-slate-100 rounded-[32px] text-slate-300 font-bold italic">
                                            No clinical follow-ups recorded.
                                        </div>
                                    ) : (
                                        <div className="space-y-4">
                                            {[...patient.followUps]
                                                .sort((a, b) => new Date(b.date) - new Date(a.date))
                                                .slice(0, showAllFollowUps ? patient.followUps.length : 3)
                                                .map((fu) => (
                                                    <FollowUpCard key={fu.id} followup={fu} onView={() => setViewingFollowUp(fu)} />
                                                ))}

                                            {patient.followUps.length > 3 && !showAllFollowUps && (
                                                <button
                                                    onClick={() => setShowAllFollowUps(true)}
                                                    className="w-full py-4 mt-2 border-2 border-dashed border-slate-200 rounded-2xl text-[10px] font-black text-[#64748B] uppercase tracking-[0.15em] hover:border-brand-start hover:text-brand-start hover:bg-brand-50/50 transition-all"
                                                >
                                                    View {patient.followUps.length - 3} More Scheduled{patient.followUps.length - 3 > 1 ? 's' : ''}
                                                </button>
                                            )}
                                        </div>
                                    )}
                                </div>
                            </div>
                        )}
                    </div>
                )}
            </div>

            {/* FULL REPORT MODAL (Digital Review) */}
            {showFullReport && (
                <div className="fixed inset-0 z-[100] bg-slate-900/40 backdrop-blur-md flex items-center justify-center p-4 md:p-8 animate-in fade-in duration-300">
                    <div className="bg-white w-full max-w-[1000px] h-full max-h-[90vh] rounded-[48px] shadow-2xl flex flex-col overflow-hidden animate-in zoom-in-95 slide-in-from-bottom-10 duration-500">
                        <div className="h-24 bg-slate-50 border-b border-slate-100 px-10 flex items-center justify-between shrink-0">
                            <div className="flex items-center gap-4">
                                <div className="w-12 h-12 bg-slate-900 rounded-2xl flex items-center justify-center text-white">
                                    <FileText size={20} />
                                </div>
                                <div>
                                    <h4 className="text-xl font-black text-slate-900 tracking-tight">Complete Health Record</h4>
                                    <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest italic">{patient.name} • {patient.id}</p>
                                </div>
                            </div>
                            <div className="flex items-center gap-4">
                                <button onClick={() => window.print()} className="bg-white border border-slate-200 px-6 py-2.5 rounded-xl font-black text-[10px] uppercase tracking-widest hover:border-brand-start transition-all">Print PDF</button>
                                <button onClick={() => setShowFullReport(false)} className="w-12 h-12 rounded-full bg-white border border-slate-200 flex items-center justify-center text-slate-400 hover:bg-rose-50 hover:text-rose-500 transition-all">
                                    <X size={24} />
                                </button>
                            </div>
                        </div>
                        <div className="flex-grow overflow-y-auto p-12 space-y-12">
                            <div className="grid grid-cols-1 md:grid-cols-3 gap-8 text-slate-600">
                                <div className="md:col-span-1 space-y-8">
                                    <div className="space-y-4">
                                        <h5 className="text-[10px] font-black text-slate-300 uppercase tracking-widest">Digital Profile Identity</h5>
                                        <div className="space-y-3">
                                            <p className="text-xs font-bold text-slate-500">Gender: <span className="text-slate-900 font-black">{patient.gender}</span></p>
                                            <p className="text-xs font-bold text-slate-500">Age: <span className="text-slate-900 font-black">{patient.age}Y</span></p>
                                            <p className="text-xs font-bold text-slate-500">Phone: <span className="text-slate-900 font-black">{patient.phone}</span></p>
                                            <p className="text-xs font-bold text-slate-500">Email: <span className="text-slate-900 font-black">{patient.email || 'N/A'}</span></p>
                                        </div>
                                    </div>
                                    <div className="space-y-4 pt-4 border-t border-slate-50">
                                        <h5 className="text-[10px] font-black text-slate-300 uppercase tracking-widest">Clinical Anthropometrics</h5>
                                        <div className="space-y-3">
                                            <p className="text-xs font-bold text-slate-500">Weight: <span className="text-slate-900 font-black">{(patient.vitals?.weight || patient.weight) || '---'} kg</span></p>
                                            <p className="text-xs font-bold text-slate-500">Height: <span className="text-slate-900 font-black">{(patient.vitals?.height || patient.height) || '---'} cm</span></p>
                                            <p className="text-xs font-bold text-slate-500">BP: <span className="text-slate-900 font-black">{(patient.vitals?.bp || patient.bp) || '---'} mmHg</span></p>
                                            <p className="text-xs font-bold text-slate-500">Sugar: <span className="text-slate-900 font-black">{(patient.vitals?.sugar || patient.sugar) || '---'} mg/dL</span></p>
                                            <p className="text-xs font-bold text-slate-500">Temp: <span className="text-slate-900 font-black">{(patient.vitals?.fever || patient.fever) || '---'} °F</span></p>
                                        </div>
                                    </div>
                                </div>
                                <div className="md:col-span-2 space-y-10">
                                    <div className="space-y-6">
                                        <h5 className="text-[10px] font-black text-slate-300 uppercase tracking-widest italic underline decoration-brand-start decoration-2 underline-offset-8 mb-6">Patient Clinical Context & Narrative</h5>
                                        <div className="bg-slate-50 p-6 rounded-3xl border border-slate-100 mb-6">
                                            <p className="text-xs font-black text-slate-400 uppercase tracking-widest mb-3">Chief Complaints / History</p>
                                            <p className="text-sm font-medium text-slate-800 leading-relaxed">
                                                {patient.symptoms?.trim() ? patient.symptoms : 'Not provided.'}
                                            </p>
                                        </div>
                                        <div className="bg-slate-50 p-6 rounded-3xl border border-slate-100">
                                            <p className="text-xs font-black text-slate-400 uppercase tracking-widest mb-3">Residential Address</p>
                                            <p className="text-sm font-black text-slate-900 uppercase leading-relaxed">{patient.address || 'Address not listed'}</p>
                                        </div>
                                    </div>
                                </div>
                            </div>
                        </div>
                    </div>
                </div>
            )}

            {/* PRINT / PDF — 3 pages: summary · prescription · billing (teal invoice style) */}
            <div id="printable-report" className="hidden print:block font-sans text-black text-[13px] leading-relaxed bg-[#F8FAFC]">
                <style>{printStyles}</style>

                {/* —— PAGE 1: Doctor & patient —— */}
                <div className="print-record-page-1 space-y-5" data-pdf-page="1">
                    <PrintableRecordHeader
                        letterhead={letterhead}
                        patient={patient}
                        dept={printSnapshot.dept}
                        pageIndex={1}
                        ribbonTitle="Page 1 · Doctor & patient details"
                    />
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        <div className="rounded-[24px] border border-slate-200 bg-white p-5 shadow-sm print-avoid-break">
                            <p className="text-[9px] font-black uppercase tracking-widest text-[#94A3B8] mb-3">Patient information</p>
                            <div className="space-y-2.5">
                                {[
                                    ['Full name', patient.name],
                                    ['Patient ID', patient.id],
                                    ['Age', patient.age != null ? `${patient.age} yrs` : '—'],
                                    ['Gender', patient.gender || '—'],
                                    ['Phone', patient.phone || '—'],
                                    ['Email', patient.email || '—'],
                                    ['Address', patient.address || '—']
                                ].map(([k, v]) => (
                                    <div key={k} className="flex justify-between gap-3 border-b border-slate-100 pb-2 last:border-0 last:pb-0">
                                        <span className="text-[10px] font-bold text-[#94A3B8] shrink-0">{k}</span>
                                        <span className="text-[11px] font-black text-[#1E293B] text-right">{v}</span>
                                    </div>
                                ))}
                            </div>
                        </div>
                        <div className="rounded-[24px] border border-slate-200 bg-white p-5 shadow-sm print-avoid-break">
                            <p className="text-[9px] font-black uppercase tracking-widest text-[#94A3B8] mb-3">Clinical & doctor</p>
                            <div className="space-y-2.5">
                                {[
                                    ['Attending doctor', patient.doctorName || '—'],
                                    ['Department', printSnapshot.dept],
                                    ['Registered on', formatDisplayDate(patient.joinDate)],
                                    ['Report date', formatDisplayDate(new Date())]
                                ].map(([k, v]) => (
                                    <div key={k} className="flex justify-between gap-3 border-b border-slate-100 pb-2 last:border-0 last:pb-0">
                                        <span className="text-[10px] font-bold text-[#94A3B8] shrink-0">{k}</span>
                                        <span className="text-[11px] font-black text-[#1E293B] text-right">{v}</span>
                                    </div>
                                ))}
                            </div>
                            {letterhead.regNo ? (
                                <p className="text-[9px] font-bold text-[#94A3B8] mt-4">Reg. ID: {letterhead.regNo}</p>
                            ) : null}
                        </div>
                    </div>
                    <div className="rounded-[24px] border border-slate-200 bg-white p-5 shadow-sm print-avoid-break">
                        <p className="text-[9px] font-black uppercase tracking-widest text-[#94A3B8] mb-2">Chief complaint / history</p>
                        <p className="text-sm font-black italic text-[#0f172a] leading-relaxed border-l-4 border-[#2ca6ac] pl-3">
                            {patient.symptoms || 'No chief complaint recorded.'}
                        </p>
                    </div>
                    <div className="rounded-[24px] border border-slate-200 bg-white p-5 shadow-sm print-avoid-break overflow-hidden">
                        <p className="text-[9px] font-black uppercase tracking-widest text-[#94A3B8] mb-3">Vitals & anthropometrics</p>
                        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                            {[
                                { l: 'BP', v: (patient.vitals?.bp || patient.bp) || '—', u: 'mmHg' },
                                { l: 'Sugar', v: (patient.vitals?.sugar || patient.sugar) || '—', u: 'mg/dL' },
                                { l: 'Temp', v: (patient.vitals?.fever || patient.fever) || '—', u: '°F' },
                                { l: 'Weight', v: (patient.vitals?.weight || patient.weight) || '—', u: 'kg' }
                            ].map((row, i) => (
                                <div key={i} className="rounded-2xl border border-slate-100 bg-[#F8FAFC] p-3 text-center">
                                    <p className="text-[8px] font-black uppercase tracking-widest text-[#94A3B8]">{row.l}</p>
                                    <p className="text-lg font-black text-[#1E293B] mt-1">
                                        {row.v} <span className="text-[10px] font-bold text-[#94A3B8]">{row.u}</span>
                                    </p>
                                </div>
                            ))}
                        </div>
                    </div>
                    <PrintableRecordFooter pageIndex={1} />
                </div>

                {/* —— PAGE 2: Prescription —— */}
                <div className="print-record-page-2 space-y-5" data-pdf-page="2">
                    <PrintableRecordHeader
                        letterhead={letterhead}
                        patient={patient}
                        dept={printSnapshot.dept}
                        pageIndex={2}
                        ribbonTitle="Page 2 · Prescription"
                    />
                    <div className="rounded-[28px] border border-slate-200 bg-white shadow-sm overflow-hidden print-avoid-break">
                        <div className="bg-gradient-to-r from-[#1f6e96] to-[#2ca6ac] px-4 py-3 text-white">
                            <h3 className="text-[12px] font-black uppercase tracking-wide">Latest prescription</h3>
                            {printSnapshot.latestRx?.date ? (
                                <p className="text-[10px] font-bold text-white/90 mt-1">
                                    Dated {printSnapshot.latestRx.date} · {formatAttendingDoctorName(printSnapshot.latestRx?.doctorName, patient?.doctorName)}
                                </p>
                            ) : (
                                <p className="text-[10px] text-white/75 mt-1 italic">No dated prescription on file.</p>
                            )}
                        </div>
                        <div className="p-4">
                            {printSnapshot.meds.length > 0 ? (
                                <table className="w-full text-left border-collapse rounded-xl overflow-hidden">
                                    <thead>
                                        <tr className="bg-[#d9f0f2] text-[#155e75]">
                                            <th className="py-2.5 px-2 text-[8px] font-black uppercase">#</th>
                                            <th className="py-2.5 px-2 text-[8px] font-black uppercase">Medicine</th>
                                            <th className="py-2.5 px-2 text-[8px] font-black uppercase">Dosage</th>
                                            <th className="py-2.5 px-2 text-[8px] font-black uppercase">Qty</th>
                                            <th className="py-2.5 px-2 text-[8px] font-black uppercase">Frequency</th>
                                            <th className="py-2.5 px-2 text-[8px] font-black uppercase">Duration</th>
                                            <th className="py-2.5 px-2 text-[8px] font-black uppercase">Instructions</th>
                                        </tr>
                                    </thead>
                                    <tbody>
                                        {printSnapshot.meds.map((m, i) => (
                                            <tr key={i} className={i % 2 === 0 ? 'bg-white' : 'bg-slate-50/80'}>
                                                <td className="py-2.5 px-2 text-[10px] font-bold text-[#94A3B8]">{i + 1}</td>
                                                <td className="py-2.5 px-2 text-[10px] font-black">{m.name || '—'}</td>
                                                <td className="py-2.5 px-2 text-[10px]">{m.dosage || '—'}</td>
                                                <td className="py-2.5 px-2 text-[10px]">{m.quantity ?? '—'}</td>
                                                <td className="py-2.5 px-2 text-[10px]">{m.frequency || '—'}</td>
                                                <td className="py-2.5 px-2 text-[10px]">{m.duration || '—'}</td>
                                                <td className="py-2.5 px-2 text-[10px] text-slate-600">{m.instructions || '—'}</td>
                                            </tr>
                                        ))}
                                    </tbody>
                                </table>
                            ) : (
                                <p className="text-xs text-slate-500 italic py-4 text-center">No medicines in the latest prescription.</p>
                            )}
                            {printSnapshot.latestRx?.notes ? (
                                <div className="mt-4 rounded-2xl border border-[#2ca6ac]/35 bg-[#2ca6ac]/10 p-4">
                                    <p className="text-[9px] font-black uppercase text-[#155e75] mb-1">Physician notes</p>
                                    <p className="text-xs text-[#1E293B] leading-relaxed">{printSnapshot.latestRx.notes}</p>
                                </div>
                            ) : null}
                        </div>
                    </div>
                    <PrintableRecordFooter pageIndex={2} />
                </div>

                {/* —— PAGE 3: Billing —— */}
                <div className="print-record-page-3 space-y-5" data-pdf-page="3">
                    <PrintableRecordHeader
                        letterhead={letterhead}
                        patient={patient}
                        dept={printSnapshot.dept}
                        pageIndex={3}
                        ribbonTitle="Page 3 · Billing & payment"
                    />
                    {printSnapshot.latestBill ? (
                        <>
                            <div className="rounded-[18px] border border-slate-200 bg-white p-4 shadow-sm print-avoid-break">
                                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                                    <div className="rounded-xl border border-[#1f8ea1]/25 bg-[#f4f8fb] px-4 py-3">
                                        <p className="text-[9px] uppercase tracking-widest text-[#64748B]">Invoice</p>
                                        <p className="text-[18px] font-black text-[#0f172a] mt-1">{printSnapshot.latestBill.id || '—'}</p>
                                    </div>
                                    <div className="rounded-xl border border-[#1f8ea1]/25 bg-[#f4f8fb] px-4 py-3">
                                        <p className="text-[9px] uppercase tracking-widest text-[#64748B]">Invoice date</p>
                                        <p className="text-[18px] font-black text-[#0f172a] mt-1">{formatDisplayDate(printSnapshot.latestBill.date)}</p>
                                    </div>
                                </div>
                            </div>

                            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 print-avoid-break">
                                <div className="rounded-[18px] border border-slate-200 bg-white p-4 shadow-sm">
                                    <p className="text-[9px] font-black uppercase tracking-widest text-[#94A3B8] mb-3">Patient information</p>
                                    <div className="space-y-2">
                                        {[
                                            ['Name', patient.name || '—'],
                                            ['Patient ID', patient.id || '—'],
                                            ['Age', patient.age != null ? `${patient.age} yrs` : '—'],
                                            ['Gender', patient.gender || '—'],
                                            ['Phone', patient.phone || '—']
                                        ].map(([label, value]) => (
                                            <div key={label} className="flex justify-between gap-2 text-[11px] border-b border-slate-100 pb-1.5 last:border-0 last:pb-0">
                                                <span className="text-[#64748B]">{label}</span>
                                                <span className="text-[#0F172A]">{value}</span>
                                            </div>
                                        ))}
                                    </div>
                                </div>

                                <div className="rounded-[18px] border border-slate-200 bg-white p-4 shadow-sm">
                                    <p className="text-[9px] font-black uppercase tracking-widest text-[#94A3B8] mb-3">Billing summary</p>
                                    <div className="space-y-2 text-[11px]">
                                        <div className="flex justify-between">
                                            <span className="text-[#64748B]">Invoice No.</span>
                                            <span>{printSnapshot.latestBill.id || '—'}</span>
                                        </div>
                                        <div className="flex justify-between">
                                            <span className="text-[#64748B]">Issue date</span>
                                            <span>{formatDisplayDate(printSnapshot.latestBill.date)}</span>
                                        </div>
                                        <div className="flex justify-between">
                                            <span className="text-[#64748B]">Status</span>
                                            <span className="text-[#14803b]">{printSnapshot.latestBill.status || 'Paid'}</span>
                                        </div>
                                        <div className="flex justify-between">
                                            <span className="text-[#64748B]">Payment via</span>
                                            <span>{printSnapshot.latestBill.paymentMode || '—'}</span>
                                        </div>
                                        <div className="mt-3 pt-2 border-t border-slate-200 flex justify-between items-center">
                                            <span className="text-[13px] font-black">Total</span>
                                            <span className="text-[24px] font-black text-[#155e75]">
                                                ₹{Number(printSnapshot.latestBill.total || 0).toLocaleString('en-IN')}
                                            </span>
                                        </div>
                                    </div>
                                </div>
                            </div>

                            <div className="rounded-[20px] border border-slate-200 bg-white shadow-sm overflow-hidden print-avoid-break">
                                <div className="px-4 py-3 text-[11px] font-black uppercase tracking-widest text-[#64748B] bg-[#f8fafc]">
                                    Fee breakdown
                                </div>
                                <table className="w-full text-left border-collapse">
                                    <thead>
                                        <tr className="bg-gradient-to-r from-[#1f6e96] to-[#2ca6ac] text-white">
                                            <th className="py-2.5 px-4 text-[9px] font-black uppercase">#</th>
                                            <th className="py-2.5 px-4 text-[9px] font-black uppercase">Fee type</th>
                                            <th className="py-2.5 px-4 text-[9px] font-black uppercase">Description</th>
                                            <th className="py-2.5 px-4 text-[9px] font-black uppercase text-right">Amount</th>
                                        </tr>
                                    </thead>
                                    <tbody>
                                        {(printSnapshot.latestBill.items || []).map((line, i) => (
                                            <tr key={i} className={i % 2 === 0 ? 'bg-white' : 'bg-slate-50/70'}>
                                                <td className="py-2.5 px-4 text-[11px]">{i + 1}</td>
                                                <td className="py-2.5 px-4 text-[11px]">{line.type || 'Other Charges'}</td>
                                                <td className="py-2.5 px-4 text-[11px]">{line.desc || line.description || '—'}</td>
                                                <td className="py-2.5 px-4 text-[11px] text-right">
                                                    ₹{Number(line.price || line.amount || 0).toLocaleString('en-IN')}
                                                </td>
                                            </tr>
                                        ))}
                                    </tbody>
                                </table>
                                <div className="flex justify-between items-center px-4 py-3 bg-gradient-to-r from-[#1f6e96] to-[#2ca6ac] text-white">
                                    <span className="text-[12px] font-black uppercase tracking-widest">Total amount</span>
                                    <span className="text-[22px] font-black">
                                        ₹{Number(printSnapshot.latestBill.total || 0).toLocaleString('en-IN')}
                                    </span>
                                </div>
                            </div>

                            <div className="rounded-[16px] border border-[#bfe9d7] bg-[#edf9f1] px-5 py-4 print-avoid-break flex items-center justify-between">
                                <div>
                                    <p className="text-[10px] uppercase tracking-widest text-[#15803d] font-black">Payment mode</p>
                                    <p className="text-[24px] font-black text-[#0f172a] mt-1">{printSnapshot.latestBill.paymentMode || 'Cash'}</p>
                                    <p className="text-[10px] text-[#15803d]">Payment received via {printSnapshot.latestBill.paymentMode || 'Cash'}</p>
                                </div>
                                <div className="text-right">
                                    <p className="text-[10px] text-[#64748B]">Amount paid</p>
                                    <p className="text-[36px] leading-none font-black text-[#16a34a]">
                                        ₹{Number(printSnapshot.latestBill.total || 0).toLocaleString('en-IN')}
                                    </p>
                                </div>
                            </div>
                        </>
                    ) : (
                        <div className="rounded-[20px] border border-slate-200 bg-white p-10 text-center text-slate-500 italic">
                            No bill on file for this patient.
                        </div>
                    )}
                    <PrintableRecordFooter pageIndex={3} />
                </div>
            </div>
            <PrescriptionDetailsModal
                prescription={viewingPrescription}
                attendingDoctorName={patient?.doctorName}
                onClose={() => setViewingPrescription(null)}
                onEdit={(pres) => {
                    setViewingPrescription(null);
                    setEditingPrescription(pres);
                    setShowAddPrescriptionModal(true);
                }}
            />
            <BillDetailsModal
                bill={viewingBill}
                patient={patient}
                onClose={() => setViewingBill(null)}
            />

            <AddPrescriptionModal
                isOpen={showAddPrescriptionModal}
                initialPrescription={editingPrescription}
                attendingDoctorName={patient?.doctorName ?? ''}
                onClose={() => {
                    setShowAddPrescriptionModal(false);
                    setEditingPrescription(null);
                }}
                onSave={(newPres, meta) => {
                    if (meta?.mode === 'edit' && newPres?.id) {
                        const updatedPrescriptions = (patient.prescriptions || []).map((p) =>
                            p.id === newPres.id ? newPres : p
                        );
                        const updatedPatient = { ...patient, prescriptions: updatedPrescriptions };
                        setPatient(updatedPatient);
                        updatePatient(patient.id, { prescriptions: updatedPrescriptions });
                        addPrescriptionFromPatientProfile(updatedPatient, newPres);
                        return;
                    }
                    const updatedPrescriptions = [newPres, ...(patient.prescriptions || [])];
                    const updatedPatient = { ...patient, prescriptions: updatedPrescriptions };
                    setPatient(updatedPatient);
                    updatePatient(patient.id, { prescriptions: updatedPrescriptions });
                    addPrescriptionFromPatientProfile(updatedPatient, newPres);
                    const followUpIdToComplete = resolveFollowUpIdForCompletion();
                    if (followUpIdToComplete) {
                        updateFollowUp(followUpIdToComplete, { status: 'Completed' });
                    }
                }}
            />
            <AddReportModal
                isOpen={showAddReportModal}
                onClose={() => setShowAddReportModal(false)}
                defaultPatientId={patient?.id}
                onSave={(newReports, targetPatientId) => {
                    const pid = targetPatientId || patient?.id;
                    if (!pid) return;
                    const list = Array.isArray(newReports) ? newReports : [newReports];
                    const existing = getPatientById(pid);
                    if (!existing) return;
                    const updatedReports = [...list, ...(existing.reports || [])];
                    updatePatient(pid, { reports: updatedReports });
                    const next = getPatientById(pid);
                    if (next && patient?.id === pid) setPatient(next);
                }}
            />
            <AddFollowUpModal
                isOpen={showAddFollowUpModal}
                onClose={() => setShowAddFollowUpModal(false)}
                patientName={patient.name}
                onSave={(newFU) => {
                    const followUpWithStatus = { ...newFU, status: newFU?.status || 'Scheduled' };
                    const updatedFU = [followUpWithStatus, ...(patient.followUps || [])];
                    const updatedPatient = { ...patient, followUps: updatedFU };
                    setPatient(updatedPatient);
                    updatePatient(patient.id, { followUps: updatedFU });
                }}
            />
            <AddReferralModal
                isOpen={showAddReferralModal}
                onClose={() => setShowAddReferralModal(false)}
                currentPatientName={patient.name}
                currentReferringDoctor={patient.doctorName || ''}
                onSave={(newRef) => {
                    const updatedRef = [newRef, ...(patient.referrals || [])];
                    const updatedPatient = { ...patient, referrals: updatedRef };
                    setPatient(updatedPatient);
                    updatePatient(patient.id, { referrals: updatedRef });
                    const pushed = createReferralFromPatientProfile(updatedPatient, newRef);
                    if (!pushed) {
                        // Fallback: ensure central referrals feed always receives this record.
                        createReferral({
                            id: `PREF__${updatedPatient.id}__${newRef.id || Date.now()}`,
                            from: (newRef.referringDoctor || updatedPatient.doctorName || '').trim() || '—',
                            fromSpec: updatedPatient.doctorSpeciality || updatedPatient.department || 'General Medicine',
                            fav: 'av-blue',
                            to: (newRef.doctorName || '').trim() || '—',
                            toSpec: newRef.specialization || 'Specialist',
                            tav: 'av-teal',
                            patient: updatedPatient.name || newRef.patientName || 'Patient',
                            patMeta: `${updatedPatient.gender ? updatedPatient.gender[0] : ''}${updatedPatient.age ? ` • ${updatedPatient.age} yrs` : ''}`.trim(),
                            pav: 'av-green',
                            reason: newRef.reason || 'Referral requested',
                            status: newRef.status || 'PENDING',
                            date: newRef.date
                        });
                    }
                }}
            />
            <AddBillModal
                isOpen={showAddBillModal}
                onClose={() => setShowAddBillModal(false)}
                patient={patient}
                onSave={(newBill) => {
                    const updatedBills = [newBill, ...(patient.bills || [])];
                    const updatedPatient = { ...patient, bills: updatedBills };
                    setPatient(updatedPatient);
                    updatePatient(patient.id, { bills: updatedBills });
                    addInvoice(patientBillToInvoice(updatedPatient, newBill));
                }}
            />

            <ReportDetailsModal
                report={viewingReport}
                onClose={() => setViewingReport(null)}
            />
            <FollowUpDetailsModal
                followUp={viewingFollowUp}
                onClose={() => setViewingFollowUp(null)}
            />
            <ReferralDetailsModal
                referral={viewingReferral}
                patientName={patient.name}
                patientId={patient.id}
                onClose={() => setViewingReferral(null)}
            />
        </div>
    );
};

const formatFrequency = (freq) => {
    const f = freq.toLowerCase();
    if (f.includes('once')) return '1-0-0';
    if (f.includes('twice')) return '1-0-1';
    if (f.includes('thrice')) return '1-1-1';
    return freq;
};

const PrescriptionDetailsModal = ({ prescription, onClose, onEdit, attendingDoctorName = '' }) => {
    if (!prescription) return null;
    return (
        <div className="fixed inset-0 z-[200] bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-4">
            <div className="bg-white w-full max-w-[450px] rounded-[32px] shadow-2xl flex flex-col overflow-hidden animate-in zoom-in-95 duration-300">
                <div className="bg-[#2ab5b5] p-6 text-white relative flex justify-between items-start gap-3">
                    <div className="flex flex-col gap-1.5 pt-1 min-w-0">
                        <div className="flex items-center gap-2 font-black text-lg tracking-tight">
                            <FileText size={18} />
                            Prescription Details
                        </div>
                        <p className="text-[9px] uppercase tracking-[0.15em] font-black text-emerald-50">
                            {new Date(prescription.date).toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' })} • {formatAttendingDoctorName(prescription?.doctorName, attendingDoctorName)}
                        </p>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                        {onEdit && (
                            <button
                                type="button"
                                title="Edit prescription"
                                onClick={() => onEdit(prescription)}
                                className="w-9 h-9 rounded-full bg-white/20 flex items-center justify-center hover:bg-white/35 transition-colors text-white"
                            >
                                <Edit size={16} />
                            </button>
                        )}
                        <button type="button" onClick={onClose} className="w-8 h-8 rounded-full bg-white/20 flex items-center justify-center hover:bg-white/30 transition-colors">
                            <X size={14} />
                        </button>
                    </div>
                </div>

                <div className="p-6">
                    <p className="text-[10px] font-black text-[#1a6b8a] uppercase tracking-widest mb-4 pl-1">MEDICINES & SCHEDULE</p>
                    <div className="space-y-3 max-h-[400px] overflow-y-auto pr-2 custom-scrollbar">
                        {(prescription.medicines || []).map((med, i) => (
                            <div key={i} className="border border-slate-100 rounded-2xl p-4 flex items-center justify-between shadow-sm gap-3">
                                <div className="min-w-0">
                                    <h4 className="font-black text-[13px] text-[#1E293B]">
                                        {med.name} {med.dosage && <span className="font-bold text-slate-500 text-xs">{med.dosage}</span>}
                                    </h4>
                                    <div className="flex flex-wrap items-center gap-2 sm:gap-3 mt-1.5 text-[9px] uppercase font-black tracking-widest">
                                        {(med.quantity != null && med.quantity !== '') && (
                                            <span className="bg-brand-start/10 text-brand-start px-2 py-0.5 rounded border border-brand-start/20">Qty ×{med.quantity}</span>
                                        )}
                                        <span className="bg-slate-100 text-slate-500 px-2 py-0.5 rounded">{formatFrequency(med.frequency)}</span>
                                        <span className="text-slate-400">{med.duration}</span>
                                    </div>
                                </div>
                                <div className="text-[10px] font-black text-[#2ab5b5] uppercase tracking-widest text-right whitespace-nowrap pl-4">
                                    {med.instructions}
                                </div>
                            </div>
                        ))}
                    </div>
                    {prescription.notes && (
                        <div className="mt-4 p-4 bg-amber-50 rounded-2xl border border-amber-100">
                            <p className="text-[10px] font-black text-amber-600 uppercase tracking-widest mb-1">Notes / Instructions</p>
                            <p className="text-xs font-bold text-amber-800 italic">{prescription.notes}</p>
                        </div>
                    )}
                </div>

                <div className="p-6 pt-2 space-y-2">
                    {onEdit && (
                        <button
                            type="button"
                            onClick={() => onEdit(prescription)}
                            className="w-full py-3.5 rounded-2xl bg-brand-gradient text-white font-black text-[11px] uppercase tracking-widest shadow-lg shadow-brand-start/25 hover:opacity-95 transition-all active:scale-[0.99] flex items-center justify-center gap-2"
                        >
                            <Edit size={16} />
                            Edit prescription
                        </button>
                    )}
                    <button type="button" onClick={onClose} className="w-full py-4 rounded-2xl border-2 border-slate-100 font-black text-[#1E293B] text-[11px] uppercase tracking-widest hover:bg-slate-50 transition-colors shadow-sm active:scale-95">
                        Close
                    </button>
                </div>
            </div>
        </div>
    );
};

const AddPrescriptionModal = ({ isOpen, onClose, onSave, initialPrescription, attendingDoctorName = '' }) => {
    const [medicines, setMedicines] = useState([]);
    const [notes, setNotes] = useState('');
    const [activeEditId, setActiveEditId] = useState(null);
    const [suggestions, setSuggestions] = useState([]);

    useEffect(() => {
        if (!isOpen) return;
        setActiveEditId(null);
        setSuggestions([]);
        if (initialPrescription) {
            setNotes(initialPrescription.notes || '');
            const meds = initialPrescription.medicines || [];
            setMedicines(
                meds.map((m, i) => ({
                    ...m,
                    id: m.id ?? `med-${initialPrescription.id}-${i}`,
                    quantity: m.quantity != null && m.quantity !== '' ? String(m.quantity) : ''
                }))
            );
        } else {
            setNotes('');
            setMedicines([]);
        }
    }, [isOpen, initialPrescription]);

    const addMedicine = (name = '') => {
        setMedicines([...medicines, {
            id: Date.now(),
            name,
            dosage: '',
            quantity: '',
            frequency: 'Twice a day',
            duration: '5 Days',
            instructions: 'After food'
        }]);
    };

    const updateMedicine = (id, field, value) => {
        setMedicines(medicines.map(m => m.id === id ? { ...m, [field]: value } : m));
    };

    const removeMedicine = (id) => {
        setMedicines(medicines.filter(m => m.id !== id));
    };

    const handleSave = () => {
        if (medicines.length === 0) return alert('Add at least one medicine');
        if (initialPrescription?.id) {
            onSave(
                {
                    ...initialPrescription,
                    medicines,
                    notes
                },
                { mode: 'edit' }
            );
        } else {
            onSave(
                {
                    id: `PS-${Date.now()}`,
                    date: new Date().toISOString().split('T')[0],
                    doctorName: (attendingDoctorName || '').trim(),
                    medicines,
                    notes
                },
                { mode: 'create' }
            );
        }
        onClose();
    };

    if (!isOpen) return null;

    return (
        <div className="fixed inset-0 z-[200] bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-4">
            <div className="bg-white w-full max-w-[800px] rounded-[40px] shadow-2xl flex flex-col overflow-hidden animate-in zoom-in-95 duration-300">
                <div className="p-8 border-b border-slate-100 flex items-center justify-between bg-slate-50/50">
                    <div className="flex items-center gap-4">
                        <div className="w-12 h-12 bg-brand-gradient text-white rounded-2xl flex items-center justify-center">
                            {initialPrescription ? <Edit size={22} /> : <Plus size={24} />}
                        </div>
                        <h3 className="text-xl font-black text-slate-900">
                            {initialPrescription ? 'Edit Prescription' : 'Add New Prescription'}
                        </h3>
                    </div>
                    <button onClick={onClose} className="p-2 text-slate-400 hover:text-rose-500 transition-colors">
                        <X size={24} />
                    </button>
                </div>

                <div className="p-8 overflow-y-auto max-h-[70vh] space-y-10">
                    <div className="space-y-6">
                        <div className="flex items-center justify-between">
                            <h4 className="text-[11px] font-black text-slate-400 uppercase tracking-widest">Medicines</h4>
                        </div>

                        <div className="space-y-4 font-bold">
                            {medicines.length === 0 ? (
                                <button onClick={() => addMedicine()} className="w-full py-8 border-2 border-dashed border-slate-100 rounded-[28px] text-slate-300 font-bold hover:border-brand-start hover:text-brand-start transition-all">
                                    + Add First Medicine
                                </button>
                            ) : (
                                medicines.map((med, idx) => (
                                    <div key={med.id} className="bg-slate-50 border border-slate-200 rounded-2xl p-3 mb-3 flex flex-col md:flex-row md:items-end gap-3 transition-all hover:border-slate-300 shadow-sm group">
                                        <div className="grid grid-cols-1 md:grid-cols-12 gap-x-3 gap-y-4 flex-grow">
                                            <div className="md:col-span-3 space-y-1.5 relative">
                                                <label className="text-[9px] font-black text-slate-400 uppercase tracking-widest pl-1">Medicine Name</label>
                                                <input
                                                    value={med.name}
                                                    onChange={(e) => {
                                                        const val = e.target.value;
                                                        updateMedicine(med.id, 'name', val);
                                                        setActiveEditId(med.id);
                                                        if (val.length > 1) {
                                                            setSuggestions(MEDICINES_LIST.filter(m => m.toLowerCase().includes(val.toLowerCase())));
                                                        } else {
                                                            setSuggestions([]);
                                                        }
                                                    }}
                                                    placeholder="e.g. Amoxicillin"
                                                    className="w-full bg-white border border-slate-200 rounded-xl px-4 py-2.5 text-xs font-bold outline-none focus:border-brand-start shadow-sm"
                                                />
                                                {activeEditId === med.id && suggestions.length > 0 && (
                                                    <div className="absolute top-full left-0 right-0 z-[250] bg-white border border-slate-200 rounded-xl mt-1 shadow-2xl overflow-hidden max-h-40 overflow-y-auto w-full">
                                                        {suggestions.map(s => (
                                                            <button
                                                                key={s}
                                                                onClick={() => {
                                                                    updateMedicine(med.id, 'name', s);
                                                                    setSuggestions([]);
                                                                    setActiveEditId(null);
                                                                }}
                                                                className="w-full text-left px-4 py-2 text-xs font-bold hover:bg-slate-50 border-b border-slate-50 last:border-0"
                                                            >
                                                                {s}
                                                            </button>
                                                        ))}
                                                    </div>
                                                )}
                                            </div>
                                            <div className="md:col-span-2 space-y-1.5">
                                                <label className="text-[9px] font-black text-slate-400 uppercase tracking-widest pl-1">Dosage</label>
                                                <input value={med.dosage} onChange={(e) => updateMedicine(med.id, 'dosage', e.target.value)} placeholder="e.g. 500mg" className="w-full bg-white border border-slate-200 rounded-xl px-4 py-2.5 text-xs font-bold outline-none focus:border-brand-start shadow-sm" />
                                            </div>
                                            <div className="md:col-span-1 space-y-1 min-w-0">
                                                <label className="text-[9px] font-black text-slate-400 uppercase tracking-widest pl-1">Qty</label>
                                                <input
                                                    type="number"
                                                    min={1}
                                                    value={med.quantity ?? ''}
                                                    onChange={(e) =>
                                                        updateMedicine(
                                                            med.id,
                                                            'quantity',
                                                            e.target.value === ''
                                                                ? ''
                                                                : String(Math.max(1, parseInt(e.target.value, 10) || 1))
                                                        )
                                                    }
                                                    className="w-full min-w-0 bg-white border border-slate-200 rounded-lg px-1.5 py-1.5 text-[11px] leading-none font-bold tabular-nums outline-none focus:border-brand-start shadow-sm text-center h-8 [appearance:textfield] [&::-webkit-outer-spin-button]:appearance-none [&::-webkit-inner-spin-button]:appearance-none"
                                                />
                                            </div>
                                            <div className="md:col-span-2 space-y-1.5">
                                                <label className="text-[9px] font-black text-slate-400 uppercase tracking-widest pl-1">Frequency</label>
                                                <select value={med.frequency} onChange={(e) => updateMedicine(med.id, 'frequency', e.target.value)} className="w-full bg-white border border-slate-200 rounded-xl px-4 py-2.5 text-[11px] font-bold outline-none focus:border-brand-start cursor-pointer shadow-sm">
                                                    <option>Once a day</option><option>Twice a day</option><option>Thrice a day</option>
                                                </select>
                                            </div>
                                            <div className="md:col-span-2 space-y-1.5 min-w-0">
                                                <label className="text-[9px] font-black text-slate-400 uppercase tracking-widest pl-1">Duration</label>
                                                <input value={med.duration} onChange={(e) => updateMedicine(med.id, 'duration', e.target.value)} placeholder="5 Days" className="w-full bg-white border border-slate-200 rounded-xl px-3 py-2.5 text-xs font-bold outline-none focus:border-brand-start shadow-sm" />
                                            </div>
                                            <div className="md:col-span-2 space-y-1.5">
                                                <label className="text-[9px] font-black text-slate-400 uppercase tracking-widest pl-1">Instructions</label>
                                                <select value={med.instructions} onChange={(e) => updateMedicine(med.id, 'instructions', e.target.value)} className="w-full bg-white border border-slate-200 rounded-xl px-4 py-2.5 text-[11px] font-bold outline-none focus:border-brand-start cursor-pointer shadow-sm">
                                                    <option>After food</option><option>Before food</option>
                                                </select>
                                            </div>
                                        </div>
                                        <button
                                            onClick={() => removeMedicine(med.id)}
                                            className="w-full md:w-10 h-10 shrink-0 md:mb-[2px] flex items-center justify-center rounded-xl bg-white border border-slate-200 text-slate-400 hover:text-rose-500 hover:border-rose-200 hover:bg-rose-50 transition-all opacity-100 md:opacity-50 md:group-hover:opacity-100"
                                        >
                                            <X size={16} />
                                        </button>
                                    </div>
                                ))
                            )}
                            {medicines.length > 0 && (
                                <button onClick={() => addMedicine()} className="flex items-center gap-2 text-[11px] font-black text-brand-start uppercase tracking-widest mt-2 hover:underline">
                                    <Plus size={14} /> Add Another Medicine
                                </button>
                            )}
                        </div>
                    </div>

                    <div className="grid grid-cols-1 gap-8">
                        <div className="space-y-4">
                            <label className="text-[11px] font-black text-slate-400 uppercase tracking-widest">Notes / Advice</label>
                            <textarea value={notes} onChange={(e) => setNotes(e.target.value)} rows={3} className="w-full bg-slate-50 border border-slate-200 rounded-2xl p-4 text-sm font-bold text-slate-700 resize-none" placeholder="Enter clinical notes..." />
                        </div>
                    </div>
                </div>

                <div className="p-8 border-t border-slate-100 flex items-center justify-end gap-4 bg-slate-50/50">
                    <button onClick={onClose} className="px-8 py-3 text-slate-500 font-black text-[11px] uppercase tracking-widest">Cancel</button>
                    <button onClick={handleSave} className="bg-brand-gradient text-white px-10 py-3 rounded-2xl font-black text-[11px] uppercase tracking-widest shadow-xl shadow-brand-start/20 hover:scale-105 transition-all">
                        {initialPrescription ? 'Update Prescription' : 'Save Prescription'}
                    </button>
                </div>
            </div>
        </div>
    );
};

// --- HELPER COMPONENTS ---

const VitalInput = ({ label, val, unit, isEdit, onChange, color, icon }) => {
    const colorTheme = {
        rose: {
            iconWrap: 'text-rose-500',
            inputFocus: 'focus:border-rose-300'
        },
        blue: {
            iconWrap: 'text-blue-500',
            inputFocus: 'focus:border-blue-300'
        },
        amber: {
            iconWrap: 'text-amber-500',
            inputFocus: 'focus:border-amber-300'
        },
        emerald: {
            iconWrap: 'text-emerald-500',
            inputFocus: 'focus:border-emerald-300'
        },
        brand: {
            iconWrap: 'text-slate-400 group-hover:text-slate-900',
            inputFocus: 'focus:border-brand-start'
        }
    };

    const t = colorTheme[color] || colorTheme.brand;

    return (
        <div
            className={`min-w-0 border-2 rounded-2xl sm:rounded-3xl p-3 sm:p-4 md:p-5 flex flex-col gap-1 sm:gap-1.5 transition-all shadow-sm group ${isEdit ? 'border-brand-start bg-brand-start/5' : 'bg-white border-slate-200 hover:border-slate-300'}`}
        >
            <div className="flex items-center justify-between gap-2 mb-0.5 sm:mb-1 min-w-0">
                <p className="text-[9px] font-black text-slate-400 uppercase tracking-[0.15em] truncate">{label}</p>
                <div className={`${t.iconWrap} shrink-0 [&_svg]:w-[18px] [&_svg]:h-[18px] sm:[&_svg]:w-[22px] sm:[&_svg]:h-[22px] transition-colors`}>{icon}</div>
            </div>
            <div className="flex flex-col gap-0.5 min-w-0 items-start">
                {isEdit ? (
                    <input
                        value={val || ''}
                        onChange={(e) => onChange(e.target.value)}
                        className={`w-full min-w-0 bg-white border-2 border-slate-200 rounded-xl px-2.5 sm:px-3 py-1.5 sm:py-2 text-sm sm:text-base font-black text-slate-900 outline-none shadow-inner ${t.inputFocus}`}
                    />
                ) : (
                    <span className="text-xl sm:text-2xl lg:text-[1.6rem] font-black tracking-tighter text-slate-950 leading-none break-words max-w-full">
                        {val || '---'}
                    </span>
                )}
                <span className="text-[10px] font-black uppercase tracking-tighter text-slate-500">
                    {unit}
                </span>
            </div>
        </div>
    );
};

const VitalMini = ({ label, value, icon, sub, isEditing, onChange }) => (
    <div className={`bg-white rounded-[24px] p-5 border ${isEditing ? 'border-brand-start bg-brand-start/5' : 'border-[#E2E8F0]'} shadow-sm flex flex-col gap-1 group transition-all`}>
        <div className="flex items-center justify-between mb-2">
            <div className={`w-8 h-8 rounded-xl flex items-center justify-center transition-all ${isEditing ? 'bg-brand-start text-white' : 'bg-slate-50 text-slate-400 group-hover:bg-brand-start group-hover:text-white'}`}>
                {icon}
            </div>
            <span className="text-[10px] font-black text-slate-300 uppercase tracking-widest">{sub}</span>
        </div>
        <p className="text-[10px] font-black uppercase tracking-[0.1em] text-[#94A3B8]">{label}</p>
        {isEditing ? (
            <input
                value={value || ''}
                onChange={(e) => onChange(e.target.value)}
                className="text-lg font-black text-slate-900 bg-white border border-slate-100 rounded-lg px-2 py-1 outline-none w-full shadow-inner"
            />
        ) : (
            <p className="text-lg font-black text-[#1E293B] tracking-tight">{value || '---'}</p>
        )}
    </div>
);

const ExpandableSection = ({ id, label, icon, color, isOpen, onToggle, children }) => (
    <div className={`bg-white rounded-[24px] border ${isOpen ? 'border-brand-start shadow-xl shadow-brand-start/5' : 'border-[#E2E8F0]'} overflow-hidden transition-all duration-300`}>
        <button
            onClick={onToggle}
            className={`w-full flex items-center justify-between p-6 px-8 transition-colors ${isOpen ? 'bg-slate-50/50' : 'hover:bg-slate-50'}`}
        >
            <div className="flex items-center gap-5">
                <div className={`w-12 h-12 rounded-2xl ${color} flex items-center justify-center shadow-inner`}>
                    {icon}
                </div>
                <h3 className="text-base font-black text-[#1E293B] tracking-tight">{label}</h3>
            </div>
            <div className={`text-slate-400 transition-transform duration-300 ${isOpen ? 'rotate-180' : ''}`}>
                <ChevronDown size={24} />
            </div>
        </button>
        {isOpen && (
            <div className="p-8 border-t border-slate-100 animate-in fade-in zoom-in-95 duration-200">
                {children}
            </div>
        )}
    </div>
);

// --- FORMS ---

const PrescriptionForm = ({ data, onUpdate }) => {
    const [search, setSearch] = useState('');
    const [matches, setMatches] = useState([]);
    const [activeEditId, setActiveEditId] = useState(null);

    useEffect(() => {
        if (search.length > 1) {
            setMatches(MEDICINES_LIST.filter(m => m.toLowerCase().includes(search.toLowerCase())));
        } else {
            setMatches([]);
        }
    }, [search]);

    const addMed = (name = '') => {
        const nuovo = [...data, {
            id: Date.now(),
            name: name,
            dosage: '',
            quantity: '1',
            frequency: 'Twice a day',
            duration: '',
            instructions: 'After food'
        }];
        onUpdate(nuovo);
        setSearch('');
        setMatches([]);
    };

    const updateMed = (id, field, val) => {
        onUpdate(data.map(m => m.id === id ? { ...m, [field]: val } : m));
    };

    const removeMed = (id) => {
        onUpdate(data.filter(m => m.id !== id));
    };

    return (
        <div className="space-y-8">
            {/* Med Search / Add Section */}
            <div className="flex items-center justify-between border-b border-slate-50 pb-4">
                <h4 className="text-[11px] font-black text-brand-start uppercase tracking-widest italic">Medication List</h4>
                <button
                    onClick={() => addMed()}
                    className="flex items-center gap-2 bg-brand-start/5 text-brand-start px-4 py-2 rounded-xl font-black text-[10px] uppercase tracking-widest hover:bg-brand-start hover:text-white transition-all shadow-sm"
                >
                    <Plus size={14} /> Add Medicine
                </button>
            </div>

            <div className="space-y-4">
                {data.length === 0 ? (
                    <div className="text-center py-10 border-2 border-dashed border-slate-100 rounded-[32px] text-slate-300 font-bold text-sm italic">
                        No medications added. Click "Add Medicine" or search above.
                    </div>
                ) : (
                    data.map((med, index) => (
                        <div key={med.id} className="bg-slate-50 border border-slate-200 rounded-[28px] p-6 space-y-5 hover:bg-white hover:border-brand-start/30 transition-all shadow-sm group">
                            <div className="flex items-center justify-between">
                                <span className="w-8 h-8 rounded-full bg-brand-start/10 text-brand-start flex items-center justify-center font-black text-xs border border-brand-start/10">0{index + 1}</span>
                                <button onClick={() => removeMed(med.id)} className="p-2 text-slate-300 hover:text-rose-500 transition-colors"><Trash2 size={18} /></button>
                            </div>

                            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
                                {/* Medicine Name with Autocomplete */}
                                <div className="space-y-2 lg:col-span-2 relative">
                                    <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest pl-1">Medicine Name *</label>
                                    <input
                                        value={med.name}
                                        onChange={(e) => {
                                            updateMed(med.id, 'name', e.target.value);
                                            setSearch(e.target.value);
                                            setActiveEditId(med.id);
                                        }}
                                        placeholder="Search or type medicine name..."
                                        className="w-full bg-white border border-slate-200 rounded-xl py-3 px-4 text-[13px] font-bold text-[#1E293B] outline-none focus:border-brand-start transition-all"
                                    />
                                    {activeEditId === med.id && matches.length > 0 && (
                                        <div className="absolute top-full left-0 right-0 z-50 bg-white border border-slate-200 rounded-xl mt-1 shadow-2xl overflow-hidden max-h-[160px] overflow-y-auto">
                                            {matches.map((m) => (
                                                <button
                                                    key={m}
                                                    onClick={() => {
                                                        updateMed(med.id, 'name', m);
                                                        setMatches([]);
                                                        setActiveEditId(null);
                                                    }}
                                                    className="w-full text-left p-3 text-xs font-bold text-slate-600 hover:bg-brand-start/5 hover:text-brand-start border-b border-slate-50 last:border-0"
                                                >
                                                    {m}
                                                </button>
                                            ))}
                                        </div>
                                    )}
                                </div>

                                {/* Dosage */}
                                <div className="space-y-2">
                                    <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest pl-1">Dosage</label>
                                    <input
                                        value={med.dosage}
                                        onChange={(e) => updateMed(med.id, 'dosage', e.target.value)}
                                        placeholder="e.g. 1 Tablet / 5ml"
                                        className="w-full bg-white border border-slate-200 rounded-xl py-3 px-4 text-[13px] font-bold text-[#1E293B] outline-none focus:border-brand-start transition-all"
                                    />
                                </div>

                                {/* Quantity (e.g. strips / tablets prescribed) */}
                                <div className="space-y-2">
                                    <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest pl-1">Quantity</label>
                                    <input
                                        type="number"
                                        min={1}
                                        value={med.quantity ?? '1'}
                                        onChange={(e) => updateMed(med.id, 'quantity', e.target.value === '' ? '1' : String(Math.max(1, parseInt(e.target.value, 10) || 1)))}
                                        className="w-full bg-white border border-slate-200 rounded-xl py-3 px-4 text-[13px] font-bold text-[#1E293B] outline-none focus:border-brand-start transition-all text-center"
                                    />
                                </div>

                                {/* Frequency */}
                                <div className="space-y-2">
                                    <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest pl-1">Frequency</label>
                                    <select
                                        value={med.frequency}
                                        onChange={(e) => updateMed(med.id, 'frequency', e.target.value)}
                                        className="w-full bg-white border border-slate-200 rounded-xl py-3 px-4 text-[13px] font-bold text-[#1E293B] outline-none focus:border-brand-start transition-all appearance-none"
                                    >
                                        <option>Once a day</option>
                                        <option>Twice a day</option>
                                        <option>Thrice a day</option>
                                        <option>Morning only</option>
                                        <option>Night only</option>
                                        <option>Every 4 hours</option>
                                    </select>
                                </div>

                                {/* Duration */}
                                <div className="space-y-2">
                                    <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest pl-1">Duration</label>
                                    <input
                                        value={med.duration}
                                        onChange={(e) => updateMed(med.id, 'duration', e.target.value)}
                                        placeholder="e.g. 5 Days / 1 Week"
                                        className="w-full bg-white border border-slate-200 rounded-xl py-3 px-4 text-[13px] font-bold text-[#1E293B] outline-none focus:border-brand-start transition-all"
                                    />
                                </div>

                                {/* Instructions */}
                                <div className="space-y-2">
                                    <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest pl-1">Instructions</label>
                                    <select
                                        value={med.instructions}
                                        onChange={(e) => updateMed(med.id, 'instructions', e.target.value)}
                                        className="w-full bg-white border border-slate-200 rounded-xl py-3 px-4 text-[13px] font-bold text-[#1E293B] outline-none focus:border-brand-start transition-all appearance-none"
                                    >
                                        <option>After food</option>
                                        <option>Before food</option>
                                        <option>With food</option>
                                        <option>Empty stomach</option>
                                    </select>
                                </div>
                            </div>
                        </div>
                    ))
                )}
            </div>

            {/* Additional Details Section */}
            <div className="pt-6 border-t border-slate-100 flex flex-col gap-6">
                <h4 className="text-[11px] font-black text-slate-400 uppercase tracking-widest">Additional Details</h4>
                <div className="space-y-3">
                    <label className="text-[10px] font-black text-slate-500 uppercase tracking-widest block">Notes / Advice</label>
                    <textarea
                        rows={4}
                        placeholder="Provide summary advice or dietary instructions for the patient..."
                        className="w-full bg-[#F8FAFC] border border-[#E2E8F0] rounded-2xl p-6 text-sm font-bold text-[#1E293B] outline-none placeholder:text-slate-300 resize-none font-medium italic shadow-inner"
                    />
                </div>
            </div>
        </div>
    );
};

const ReportCard = ({ report, onView, onReplace, onDelete }) => {
    const fileInputRef = useRef(null);
    const onPickReplace = () => fileInputRef.current?.click();
    const onFileSelected = (e) => {
        const file = e.target.files?.[0];
        if (!file || !onReplace) return;
        onReplace(report, file);
        e.target.value = '';
    };
    return (
        <div className="bg-slate-50/50 border border-slate-100 rounded-[20px] p-5 flex items-center justify-between hover:border-slate-200 transition-colors">
            <div className="flex items-center gap-10">
                <div className="w-28 pl-2">
                    <p className="text-[9px] font-black text-[#64748B] uppercase tracking-widest mb-1.5">DATE</p>
                    <p className="font-black text-[#1E293B] text-[13px]">{new Date(report.date).toLocaleDateString('en-GB')}</p>
                </div>
                <div className="w-px h-10 bg-slate-200"></div>
                <div>
                    <p className="text-[9px] font-black text-[#64748B] uppercase tracking-widest mb-1.5">DOCUMENT NAME</p>
                    <p className="font-black text-[#1E293B] text-[13px]">{report.name}</p>
                </div>
            </div>
            <div className="flex items-center gap-2">
                <button
                    onClick={onView}
                    className="bg-white border-2 border-slate-100 text-[#1a6b8a] font-black text-[11px] uppercase tracking-widest px-5 py-2.5 rounded-xl hover:border-[#1a6b8a] hover:shadow-md transition-all active:scale-95"
                >
                    VIEW
                </button>
                <button
                    type="button"
                    onClick={() => onDelete?.(report)}
                    className="bg-rose-50 border-2 border-rose-100 text-rose-700 font-black text-[10px] uppercase tracking-widest px-4 py-2.5 rounded-xl hover:border-rose-200 transition-all"
                >
                    Delete
                </button>
                <input ref={fileInputRef} type="file" className="hidden" onChange={onFileSelected} />
            </div>
        </div>
    );
};

const ReportDetailsModal = ({ report, onClose }) => {
    const [showFullImage, setShowFullImage] = useState(false);
    const lab = useLabReportDocumentModel(report);
    const {
        preview,
        pdfIframeSrc,
        mergedLabOrder,
        parameterSectionsForExport,
        labReportOrg,
        labReportPrimaryDoctor,
        showPdfViewer,
        showImageViewer,
        showStructuredLab,
        showAnyMedia,
        canDownloadReport,
        downloadBusy,
        downloadReport
    } = lab;

    if (!report) return null;
    const modalWide = showPdfViewer || showStructuredLab;

    return (
        <div className="fixed inset-0 z-[200] bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-2 sm:p-4 md:p-6 min-h-0">
            <div
                role="dialog"
                aria-modal="true"
                aria-labelledby="report-details-title"
                className={`bg-white w-full rounded-2xl sm:rounded-[28px] shadow-2xl flex flex-col overflow-hidden animate-in zoom-in-95 duration-300 max-h-[min(95dvh,100vh-1rem)] ${
                    modalWide
                        ? 'max-w-[min(90rem,calc(100vw-1rem))]'
                        : 'max-w-[min(28rem,calc(100vw-1rem))]'
                }`}
            >
                <div className="bg-[#2ab5b5] p-4 sm:p-6 text-white relative flex justify-between items-start gap-3 shrink-0">
                    <div className="flex items-center gap-2 font-black text-base sm:text-lg tracking-tight pt-1 min-w-0">
                        <FileSearch size={18} className="shrink-0" />
                        <span className="truncate">Report Details</span>
                    </div>
                    <button type="button" onClick={onClose} className="w-8 h-8 rounded-full bg-white/20 flex items-center justify-center hover:bg-white/30 transition-colors shrink-0">
                        <X size={14} />
                    </button>
                    <div className="absolute top-[52px] sm:top-[60px] left-4 sm:left-6 right-12 sm:right-16">
                        <p className="text-[9px] uppercase tracking-[0.15em] font-black text-emerald-50 truncate">
                            {report.date} • VID RECORDS
                        </p>
                    </div>
                </div>

                <div className="flex-1 min-h-0 overflow-y-auto overscroll-contain p-3 sm:p-5 md:p-8 pt-5 sm:pt-8">
                    <div
                        className={`bg-[#F8FAFC] border border-[#E2E8F0] rounded-2xl sm:rounded-[24px] p-3 sm:p-5 md:p-8 flex flex-col shadow-inner mb-4 sm:mb-6 min-w-0 w-full ${showStructuredLab ? 'items-stretch text-left' : 'items-center justify-center text-center'}`}
                    >
                        {showPdfViewer ? (
                            <div className="w-full min-h-[min(320px,45dvh)] h-[clamp(260px,52dvh,72vh)] sm:min-h-[380px] sm:h-[clamp(320px,58dvh,640px)] rounded-lg sm:rounded-xl bg-slate-100 mb-3 sm:mb-4 overflow-hidden border-2 border-white shadow-sm">
                                <iframe
                                    title={report.name}
                                    src={pdfIframeSrc || preview}
                                    className="w-full h-full border-0 bg-white"
                                />
                            </div>
                        ) : showImageViewer ? (
                            <div
                                onClick={() => preview && setShowFullImage(true)}
                                className={`w-full h-48 rounded-xl bg-slate-100 mb-4 overflow-hidden border-2 border-white shadow-sm flex items-center justify-center relative ${preview ? 'cursor-zoom-in group/img' : ''}`}
                            >
                                {preview ? (
                                    <>
                                        <img
                                            src={preview}
                                            alt={report.name}
                                            className="w-full h-full object-contain transition-transform duration-500 group-hover/img:scale-105"
                                        />
                                        <div className="absolute inset-0 bg-black/0 group-hover/img:bg-black/10 transition-colors flex items-center justify-center opacity-0 group-hover/img:opacity-100">
                                            <div className="bg-white/90 p-2 rounded-lg text-slate-900 shadow-xl">
                                                <ExternalLink size={16} />
                                            </div>
                                        </div>
                                    </>
                                ) : (
                                    <div className="text-slate-400 font-bold italic text-xs flex flex-col items-center gap-2">
                                        <Camera size={24} />
                                        <span>Image Preview<br />{report.name}</span>
                                    </div>
                                )}
                            </div>
                        ) : !showStructuredLab ? (
                            <div className="w-16 h-16 bg-white rounded-2xl flex items-center justify-center border border-slate-100 shadow-sm text-[#2ab5b5] mb-4 shrink-0">
                                <FileSearch size={28} />
                            </div>
                        ) : null}

                        {showStructuredLab && mergedLabOrder ? (
                            <div className="w-full overflow-x-auto mb-4 -mx-1 px-1 sm:mx-0 sm:px-0">
                                <GeneratedLabReportPreview
                                    order={mergedLabOrder}
                                    sections={parameterSectionsForExport}
                                    organization={labReportOrg}
                                    primaryDoctor={labReportPrimaryDoctor}
                                    reportNote={mergedLabOrder.reportNote}
                                />
                            </div>
                        ) : null}

                        {!showAnyMedia && !showStructuredLab ? (
                            <p className="text-sm font-semibold text-slate-500 max-w-md mb-3">
                                File preview is not available (offline storage limit). Use Download if the PDF was
                                saved, or open this order in Lab and re-save the report.
                            </p>
                        ) : null}

                        <h4 id="report-details-title" className="font-black text-[#1E293B] text-sm sm:text-[15px] mb-1 break-words max-w-full px-1">
                            {report.name}
                        </h4>
                        <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest">• {report.size}</p>
                    </div>

                    <div className="mb-4 sm:mb-6 shrink-0">
                        <p className="text-[9px] font-black text-[#64748B] uppercase tracking-widest mb-2 pl-1">RADIOLOGIST / LAB REMARKS</p>
                        <div className="bg-slate-50 rounded-xl sm:rounded-2xl p-4 sm:p-5 border border-slate-100">
                            <p className="text-xs font-bold text-slate-600 leading-relaxed whitespace-pre-wrap">
                                {String(report.remarks || '').trim()
                                    ? report.remarks
                                    : 'No specific remarks provided for this report.'}
                            </p>
                        </div>
                    </div>

                    <button
                        type="button"
                        onClick={() => downloadReport()}
                        disabled={!canDownloadReport || downloadBusy}
                        className="w-full py-3.5 sm:py-4 rounded-xl sm:rounded-2xl bg-[#2ab5b5] font-black text-white text-[10px] sm:text-[11px] uppercase tracking-widest shadow-lg shadow-[#2ab5b5]/30 hover:scale-[1.01] sm:hover:scale-[1.02] active:scale-95 transition-all mb-3 disabled:opacity-40 disabled:pointer-events-none shrink-0"
                    >
                        {downloadBusy ? 'PREPARING PDF…' : 'DOWNLOAD HIGH-RES REPORT'}
                    </button>

                    <button type="button" onClick={onClose} className="w-full py-3.5 sm:py-4 rounded-xl sm:rounded-2xl border-2 border-slate-100 font-black text-[#1E293B] text-[10px] sm:text-[11px] uppercase tracking-widest hover:bg-slate-50 transition-colors shadow-sm active:scale-95 shrink-0">
                        CLOSE DETAILS
                    </button>
                </div>
            </div>

            {/* FULL SIZE IMAGE LIGHTBOX */}
            {showFullImage && preview && showImageViewer && (
                <div className="fixed inset-0 z-[300] bg-slate-950/90 backdrop-blur-xl flex flex-col items-center justify-center animate-in fade-in duration-300">
                    <div className="absolute top-6 right-6 flex items-center gap-4">
                        <button
                            onClick={(e) => {
                                e.stopPropagation();
                                const link = document.createElement('a');
                                link.href = preview;
                                link.download = report.fileName || report.name;
                                link.click();
                            }}
                            className="bg-white/10 hover:bg-white/20 text-white p-3 rounded-full transition-colors flex items-center gap-2 text-[10px] font-black uppercase tracking-widest px-6"
                        >
                            <Download size={16} /> Download
                        </button>
                        <button
                            onClick={(e) => { e.stopPropagation(); setShowFullImage(false); }}
                            className="bg-white/10 hover:bg-rose-500 text-white p-3 rounded-full transition-colors"
                        >
                            <X size={24} />
                        </button>
                    </div>
                    <div className="w-full h-full p-10 flex items-center justify-center" onClick={() => setShowFullImage(false)}>
                        <img
                            src={preview}
                            alt={report.name}
                            className="max-w-full max-h-[85vh] object-contain animate-in zoom-in-95 duration-500 shadow-2xl rounded-lg"
                        />
                    </div>
                    <div className="absolute bottom-10 left-1/2 -translate-x-1/2 bg-black/40 backdrop-blur-md px-8 py-3 rounded-full border border-white/10">
                        <p className="text-white font-black text-[12px] uppercase tracking-widest">{report.name}</p>
                    </div>
                </div>
            )}
        </div>
    );
};

const REPORT_TYPE_OPTIONS = ['Laboratory', 'Radiology', 'Cardiology', 'Pathology', 'Other'];

const AddReportModal = ({ isOpen, onClose, onSave, defaultPatientId }) => {
    const fileInputRef = useRef(null);
    const [isDragging, setIsDragging] = useState(false);
    const [selectedPatientId, setSelectedPatientId] = useState(defaultPatientId || '');
    const [reportTitle, setReportTitle] = useState('');
    const [reportType, setReportType] = useState('Laboratory');
    const [reportDate, setReportDate] = useState(() => new Date().toISOString().split('T')[0]);
    const [files, setFiles] = useState([]);
    const [saving, setSaving] = useState(false);
    const patientsList = useMemo(() => getPatientList() || [], [isOpen]);

    useEffect(() => {
        if (!isOpen) return;
        setSelectedPatientId(defaultPatientId || '');
        setReportTitle('');
        setReportType('Laboratory');
        setReportDate(new Date().toISOString().split('T')[0]);
        setFiles([]);
        setIsDragging(false);
    }, [isOpen, defaultPatientId]);

    if (!isOpen) return null;

    const pushFiles = (incoming) => {
        if (!incoming?.length) return;
        const next = Array.from(incoming);
        if (next.length) setFiles((prev) => [...prev, ...next]);
    };

    const handleInputChange = (e) => {
        pushFiles(e.target.files);
        e.target.value = '';
    };

    const handleDrop = (e) => {
        e.preventDefault();
        setIsDragging(false);
        pushFiles(e.dataTransfer.files);
    };

    const removeFileAt = (index) => {
        setFiles((prev) => prev.filter((_, i) => i !== index));
    };

    const handleSave = async () => {
        if (!selectedPatientId) {
            window.alert('Select a patient.');
            return;
        }
        if (files.length === 0) {
            window.alert('Add at least one file.');
            return;
        }
        setSaving(true);
        try {
            const baseTitle = reportTitle.trim();
            const out = [];
            for (let i = 0; i < files.length; i += 1) {
                const file = files[i];
                const persistedPreview = await readReportFilePreview(file);
                const displayName =
                    baseTitle && files.length > 1
                        ? `${baseTitle} (${i + 1})`
                        : baseTitle || file.name;
                out.push({
                    id: `REP-${Date.now()}-${i}-${Math.random().toString(36).slice(2, 7)}`,
                    name: displayName,
                    fileName: file.name,
                    size: `${(file.size / 1024 / 1024).toFixed(1)} MB`,
                    type: reportType,
                    date: reportDate,
                    preview: persistedPreview || URL.createObjectURL(file)
                });
            }
            onSave(out, selectedPatientId);
            onClose();
        } finally {
            setSaving(false);
        }
    };

    return (
        <div className="fixed inset-0 z-[200] bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-3 sm:p-4">
            <div className="bg-white w-full max-w-lg rounded-[28px] shadow-2xl overflow-hidden flex flex-col max-h-[92vh] animate-in zoom-in-95 duration-300">
                <div className="bg-gradient-to-r from-[#2BB5B5] to-[#1E6B85] text-white px-5 sm:px-6 py-5 flex items-start justify-between gap-3 rounded-t-[28px]">
                    <div className="flex items-start gap-3 min-w-0">
                        <div className="w-11 h-11 rounded-2xl bg-white/20 flex items-center justify-center shrink-0">
                            <UserPlus className="w-6 h-6 text-white" />
                        </div>
                        <div>
                            <h3 className="text-lg sm:text-xl font-black tracking-tight">Upload new report</h3>
                            <p className="text-[10px] font-black uppercase tracking-[0.2em] text-white/85 mt-1">Add report & images</p>
                        </div>
                    </div>
                    <button
                        type="button"
                        onClick={onClose}
                        className="w-9 h-9 rounded-full bg-white/20 flex items-center justify-center hover:bg-white/30 transition-colors shrink-0"
                        aria-label="Close"
                    >
                        <X className="w-5 h-5 text-white" />
                    </button>
                </div>

                <div className="p-5 sm:p-6 space-y-5 overflow-y-auto min-h-0">
                    <div className="space-y-1.5">
                        <label className="text-[10px] font-black text-slate-500 uppercase tracking-widest">Patient</label>
                        <div className="relative">
                            <select
                                value={selectedPatientId}
                                onChange={(e) => setSelectedPatientId(e.target.value)}
                                className="w-full appearance-none bg-[#F8FAFC] border border-[#E2E8F0] rounded-2xl py-3.5 pl-4 pr-10 text-sm font-bold text-[#1E293B] outline-none focus:border-[#2BB5B5] focus:ring-1 focus:ring-[#2BB5B5]/30"
                            >
                                <option value="">Select patient</option>
                                {patientsList.map((p) => (
                                    <option key={p.id} value={p.id}>
                                        {p.name} ({p.id})
                                    </option>
                                ))}
                            </select>
                            <ChevronDown className="absolute right-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400 pointer-events-none" />
                        </div>
                    </div>

                    <div className="space-y-1.5">
                        <label className="text-[10px] font-black text-slate-500 uppercase tracking-widest">Report name</label>
                        <input
                            type="text"
                            value={reportTitle}
                            onChange={(e) => setReportTitle(e.target.value)}
                            placeholder="e.g. Chest X-Ray follow-up"
                            className="w-full bg-[#F8FAFC] border border-[#E2E8F0] rounded-2xl py-3.5 px-4 text-sm font-bold text-[#1E293B] outline-none focus:border-[#2BB5B5] focus:ring-1 focus:ring-[#2BB5B5]/30 placeholder:font-medium placeholder:text-slate-400"
                        />
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                        <div className="space-y-1.5">
                            <label className="text-[10px] font-black text-slate-500 uppercase tracking-widest">Type</label>
                            <div className="relative">
                                <select
                                    value={reportType}
                                    onChange={(e) => setReportType(e.target.value)}
                                    className="w-full appearance-none bg-[#F8FAFC] border border-[#E2E8F0] rounded-2xl py-3.5 pl-4 pr-10 text-sm font-bold text-[#1E293B] outline-none focus:border-[#2BB5B5] focus:ring-1 focus:ring-[#2BB5B5]/30"
                                >
                                    {REPORT_TYPE_OPTIONS.map((t) => (
                                        <option key={t} value={t}>
                                            {t}
                                        </option>
                                    ))}
                                </select>
                                <ChevronDown className="absolute right-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400 pointer-events-none" />
                            </div>
                        </div>
                        <div className="space-y-1.5">
                            <label className="text-[10px] font-black text-slate-500 uppercase tracking-widest">Date</label>
                            <div className="relative">
                                <input
                                    type="date"
                                    value={reportDate}
                                    onChange={(e) => setReportDate(e.target.value)}
                                    className="w-full bg-[#F8FAFC] border border-[#E2E8F0] rounded-2xl py-3.5 pl-4 pr-4 text-sm font-bold text-[#1E293B] outline-none focus:border-[#2BB5B5] [color-scheme:light]"
                                />
                            </div>
                        </div>
                    </div>

                    <div className="space-y-2">
                        <label className="text-[10px] font-black text-slate-500 uppercase tracking-widest">Images</label>
                        <div
                            onDragOver={(e) => {
                                e.preventDefault();
                                setIsDragging(true);
                            }}
                            onDragLeave={() => setIsDragging(false)}
                            onDrop={handleDrop}
                            role="button"
                            tabIndex={0}
                            onKeyDown={(e) => {
                                if (e.key === 'Enter' || e.key === ' ') fileInputRef.current?.click();
                            }}
                            onClick={() => fileInputRef.current?.click()}
                            className={`border-2 border-dashed rounded-2xl py-8 px-4 text-center transition-all cursor-pointer ${
                                isDragging
                                    ? 'border-[#2BB5B5] bg-[#2BB5B5]/5'
                                    : 'border-sky-200/90 bg-sky-50/40 hover:border-[#2BB5B5]/50 hover:bg-sky-50/70'
                            }`}
                        >
                            <div className="w-12 h-12 rounded-2xl bg-white border border-sky-100 flex items-center justify-center mx-auto mb-3 text-[#2BB5B5] shadow-sm">
                                <Upload className="w-6 h-6" />
                            </div>
                            <p className="text-sm font-black text-[#0f766e]">Choose images</p>
                            <p className="text-[11px] font-bold text-slate-500 mt-1">PNG, JPG, WebP, PDF — multiple files allowed</p>
                            <input
                                ref={fileInputRef}
                                type="file"
                                multiple
                                accept="image/png,image/jpeg,image/jpg,image/webp,application/pdf"
                                onChange={handleInputChange}
                                className="hidden"
                            />
                        </div>
                        {files.length > 0 && (
                            <ul className="space-y-2">
                                {files.map((f, idx) => (
                                    <li
                                        key={`${f.name}-${idx}`}
                                        className="flex items-center justify-between gap-2 text-xs font-bold text-slate-700 bg-slate-50 border border-slate-100 rounded-xl px-3 py-2"
                                    >
                                        <span className="truncate">{f.name}</span>
                                        <span className="text-slate-400 shrink-0">{(f.size / 1024 / 1024).toFixed(1)} MB</span>
                                        <button
                                            type="button"
                                            onClick={(e) => {
                                                e.stopPropagation();
                                                removeFileAt(idx);
                                            }}
                                            className="text-rose-500 hover:text-rose-600 shrink-0 p-1"
                                            aria-label="Remove file"
                                        >
                                            <X size={14} />
                                        </button>
                                    </li>
                                ))}
                            </ul>
                        )}
                    </div>
                </div>

                <div className="p-5 sm:p-6 pt-0 flex flex-col sm:flex-row gap-3 border-t border-slate-100 bg-white">
                    <button
                        type="button"
                        onClick={onClose}
                        className="flex-1 py-3.5 rounded-2xl border-2 border-slate-200 text-slate-700 font-black text-xs uppercase tracking-widest hover:bg-slate-50 transition-colors"
                    >
                        Cancel
                    </button>
                    <button
                        type="button"
                        onClick={handleSave}
                        disabled={saving}
                        className="flex-1 py-3.5 rounded-2xl bg-gradient-to-r from-[#2BB5B5] to-[#1E6B85] text-white font-black text-xs uppercase tracking-widest shadow-lg shadow-[#1E6B85]/20 hover:opacity-95 transition-opacity disabled:opacity-50"
                    >
                        {saving ? 'Saving…' : 'Save report'}
                    </button>
                </div>
            </div>
        </div>
    );
};

const ReferralCard = ({ referral, patientName, onView }) => (
    <div className="bg-white border border-slate-100 rounded-[28px] p-4 sm:p-5 hover:shadow-md transition-all group overflow-hidden relative">
        <div className="flex items-center justify-between gap-4">
            <div className="flex items-start gap-3 sm:gap-4 min-w-0">
                <div className="w-12 h-12 bg-blue-50 rounded-xl flex items-center justify-center text-blue-600 border border-blue-100 shadow-inner shrink-0">
                    <Share2 size={20} />
                </div>
                <div className="min-w-0">
                    <p className="text-[9px] font-black uppercase tracking-[0.14em] text-blue-500 mb-1">Referral</p>
                    <h3 className="font-black text-slate-900 text-sm sm:text-base truncate max-w-[260px] sm:max-w-[360px]">
                        {referral.id || 'Referral'} · {patientName}
                    </h3>
                    <p className="text-[10px] font-black text-slate-400 uppercase tracking-wider mt-1">
                        {referral.date ? new Date(referral.date).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' }) : '-'}
                    </p>
                </div>
            </div>

            {onView && (
                <button
                    type="button"
                    onClick={() => onView(referral)}
                    className="bg-white border-2 border-slate-100 text-[#1a6b8a] font-black text-[11px] uppercase tracking-widest px-5 py-2.5 rounded-xl hover:border-[#1a6b8a] hover:shadow-md transition-all active:scale-95 shrink-0"
                >
                    View
                </button>
            )}
        </div>
    </div>
);

const AddReferralModal = ({ isOpen, onClose, onSave, currentPatientName, currentReferringDoctor }) => {
    const [formData, setFormData] = useState({
        patientName: currentPatientName || '',
        referringDoctor: currentReferringDoctor || '',
        doctorName: '',
        specialization: '',
        reason: '',
        date: new Date().toISOString().split('T')[0]
    });

    const [doctorInput, setDoctorInput] = useState('');
    const [referringDoctorInput, setReferringDoctorInput] = useState(currentReferringDoctor || '');
    const [patientInput, setPatientInput] = useState(currentPatientName || '');

    const [doctorSuggestions, setDoctorSuggestions] = useState([]);
    const [referringDoctorSuggestions, setReferringDoctorSuggestions] = useState([]);
    const [patientSuggestions, setPatientSuggestions] = useState([]);
    const [referringDoctorMenuOpen, setReferringDoctorMenuOpen] = useState(false);
    const [doctorMenuOpen, setDoctorMenuOpen] = useState(false);

    useEffect(() => {
        if (!isOpen) return;
        setFormData({
            patientName: currentPatientName || '',
            referringDoctor: currentReferringDoctor || '',
            doctorName: '',
            specialization: '',
            reason: '',
            date: new Date().toISOString().split('T')[0]
        });
        setPatientInput(currentPatientName || '');
        setReferringDoctorInput(currentReferringDoctor || '');
        setDoctorInput('');
        setDoctorSuggestions([]);
        setReferringDoctorSuggestions([]);
        setPatientSuggestions([]);
        setReferringDoctorMenuOpen(false);
        setDoctorMenuOpen(false);
    }, [isOpen, currentPatientName, currentReferringDoctor]);

    const DOCTORS_DATA = [
        { name: 'Dr. Sarah Wilson', spec: 'Neurologist' },
        { name: 'Dr. Michael Chen', spec: 'Endocrinologist' },
        { name: 'Dr. Rajesh Shah', spec: 'Cardiologist' },
        { name: 'Dr. Priya Mehta', spec: 'Dermatologist' },
        { name: 'Dr. Amit Patel', spec: 'Oncologist' }
    ];

    const PATIENTS_DATA = getPatientList().map(p => ({ name: p.name, id: p.id }));

    if (!isOpen) return null;

    const fieldClass =
        'w-full bg-white border-2 border-[#E2E8F0] rounded-2xl px-6 py-3.5 text-sm font-bold text-[#1E293B] outline-none focus:border-[#1a6b8a] focus:ring-2 focus:ring-[#1a6b8a]/20 focus:bg-white transition-all shadow-sm placeholder:text-slate-400';
    const labelClass = 'text-xs font-black text-[#1a6b8a] uppercase tracking-wider ml-1';

    return (
        <div className="fixed inset-0 z-[200] bg-[#0f1729]/50 backdrop-blur-md flex items-center justify-center p-3 sm:p-4">
            <div className="bg-white w-full max-w-[550px] max-h-[90vh] min-h-0 rounded-[40px] shadow-2xl shadow-[#1a6b8a]/12 border border-[#1a6b8a]/10 flex flex-col overflow-hidden animate-in zoom-in-95 duration-300 ring-1 ring-[#1a6b8a]/5">
                <div className="p-6 sm:p-8 flex items-center justify-between bg-gradient-to-r from-[#1a6b8a] to-[#2ab5b5] text-white shrink-0">
                    <div className="flex items-center gap-4 min-w-0">
                        <div className="w-12 h-12 bg-white/20 text-white rounded-2xl flex items-center justify-center border border-white/25 shadow-inner shrink-0">
                            <Share2 size={24} />
                        </div>
                        <div>
                            <h3 className="text-lg sm:text-xl font-black text-white tracking-tight">Create Clinical Referral</h3>
                            <p className="text-[10px] font-black text-white/90 uppercase tracking-[0.2em] mt-1">Advanced Outreach Module</p>
                        </div>
                    </div>
                    <button type="button" onClick={onClose} className="p-2 rounded-full text-white/90 hover:text-white hover:bg-white/20 transition-colors shrink-0" aria-label="Close">
                        <X size={22} />
                    </button>
                </div>

                <div className="flex flex-1 min-h-0 flex-col overflow-hidden bg-[#F8FAFC]">
                <div className="flex-1 min-h-0 overflow-y-auto custom-scrollbar p-6 sm:p-8 space-y-6 pb-4">
                    {/* Patient Autocomplete */}
                    <div className="space-y-2 relative z-[220]">
                        <label className={labelClass}>Select Patient</label>
                        <div className="relative">
                            <input
                                value={patientInput}
                                onChange={e => {
                                    const val = e.target.value;
                                    setPatientInput(val);
                                    if (val.length > 0) {
                                        setPatientSuggestions(PATIENTS_DATA.filter(p => p.name.toLowerCase().includes(val.toLowerCase())));
                                    } else setPatientSuggestions([]);
                                }}
                                className={fieldClass}
                                placeholder="Type patient name..."
                            />
                            {patientSuggestions.length > 0 && (
                                <div className="absolute top-[calc(100%+8px)] left-0 right-0 z-[300] bg-white border-2 border-[#1a6b8a]/15 rounded-[24px] shadow-xl shadow-[#1a6b8a]/10 overflow-hidden animate-in fade-in slide-in-from-top-2 duration-200">
                                    <div className="max-h-48 overflow-y-auto custom-scrollbar">
                                        {patientSuggestions.map(p => (
                                            <button
                                                key={p.id}
                                                onClick={() => {
                                                    setPatientInput(p.name);
                                                    setFormData({ ...formData, patientName: p.name });
                                                    setPatientSuggestions([]);
                                                }}
                                                className="w-full text-left px-6 py-4 text-xs font-bold hover:bg-[#E0F7F6]/50 transition-colors border-b border-slate-100/80 flex items-center justify-between group"
                                            >
                                                <span className="font-black text-[#1E293B] group-hover:text-[#1a6b8a] transition-colors">{p.name}</span>
                                                <span className="text-[9px] text-[#1a6b8a] bg-[#E0F7F6] px-2.5 py-1 rounded-lg uppercase tracking-wider font-black border border-[#1a6b8a]/10">{p.id}</span>
                                            </button>
                                        ))}
                                    </div>
                                </div>
                            )}
                        </div>
                    </div>

                    {/* Referring Doctor — search / pick from list (same data as before) */}
                    <div className="space-y-2 relative z-[215]">
                        <label className={labelClass}>Referring Doctor</label>
                        <div className="relative">
                            <input
                                value={referringDoctorInput}
                                onChange={e => {
                                    const val = e.target.value;
                                    setReferringDoctorInput(val);
                                    setFormData((prev) => ({ ...prev, referringDoctor: val.trim() }));
                                    const q = val.trim().toLowerCase();
                                    if (q.length > 0) {
                                        setReferringDoctorSuggestions(
                                            DOCTORS_DATA.filter(
                                                (d) =>
                                                    d.name.toLowerCase().includes(q) ||
                                                    d.spec.toLowerCase().includes(q)
                                            )
                                        );
                                    } else {
                                        setReferringDoctorSuggestions([...DOCTORS_DATA]);
                                    }
                                }}
                                onFocus={() => {
                                    setReferringDoctorMenuOpen(true);
                                    const q = referringDoctorInput.trim().toLowerCase();
                                    setReferringDoctorSuggestions(
                                        q.length > 0
                                            ? DOCTORS_DATA.filter(
                                                  (d) =>
                                                      d.name.toLowerCase().includes(q) ||
                                                      d.spec.toLowerCase().includes(q)
                                              )
                                            : [...DOCTORS_DATA]
                                    );
                                }}
                                onBlur={() => {
                                    window.setTimeout(() => {
                                        setReferringDoctorMenuOpen(false);
                                    }, 180);
                                }}
                                className={fieldClass}
                                placeholder="Search referring doctor..."
                            />
                            {referringDoctorMenuOpen && referringDoctorSuggestions.length > 0 && (
                                <div className="absolute top-[calc(100%+8px)] left-0 right-0 z-[300] bg-white border-2 border-[#1a6b8a]/15 rounded-[24px] shadow-xl shadow-[#1a6b8a]/10 overflow-hidden animate-in fade-in slide-in-from-top-2 duration-200">
                                    <div className="max-h-52 overflow-y-auto custom-scrollbar">
                                        {referringDoctorSuggestions.map((d) => (
                                            <button
                                                type="button"
                                                key={d.name}
                                                onMouseDown={(e) => e.preventDefault()}
                                                onClick={() => {
                                                    setReferringDoctorInput(d.name);
                                                    setFormData((prev) => ({ ...prev, referringDoctor: d.name }));
                                                    setReferringDoctorSuggestions([]);
                                                    setReferringDoctorMenuOpen(false);
                                                }}
                                                className="w-full text-left px-6 py-4 text-xs font-bold hover:bg-[#E0F7F6]/50 transition-colors border-b border-slate-100/80 flex items-center justify-between group"
                                            >
                                                <span className="font-black text-[#1E293B] group-hover:text-[#1a6b8a] transition-colors">{d.name}</span>
                                                <span className="text-[9px] text-[#1a6b8a] bg-[#E0F7F6] px-2.5 py-1 rounded-lg uppercase tracking-wider font-black border border-[#1a6b8a]/10">{d.spec}</span>
                                            </button>
                                        ))}
                                    </div>
                                </div>
                            )}
                        </div>
                    </div>

                    {/* Referred to — type custom specialist OR pick from dropdown */}
                    <div className="space-y-2 relative z-[210]">
                        <label className={labelClass}>Referred to (Specialist)</label>
                        <div className="relative">
                            <input
                                value={doctorInput}
                                onChange={e => {
                                    const val = e.target.value;
                                    setDoctorInput(val);
                                    const match = DOCTORS_DATA.find(
                                        (d) => d.name.toLowerCase() === val.trim().toLowerCase()
                                    );
                                    setFormData((prev) => ({
                                        ...prev,
                                        doctorName: val.trim(),
                                        specialization: match ? match.spec : ''
                                    }));
                                    const q = val.trim().toLowerCase();
                                    if (q.length > 0) {
                                        setDoctorSuggestions(
                                            DOCTORS_DATA.filter(
                                                (d) =>
                                                    d.name.toLowerCase().includes(q) ||
                                                    d.spec.toLowerCase().includes(q)
                                            )
                                        );
                                    } else {
                                        setDoctorSuggestions([...DOCTORS_DATA]);
                                    }
                                }}
                                onFocus={() => {
                                    setDoctorMenuOpen(true);
                                    const q = doctorInput.trim().toLowerCase();
                                    setDoctorSuggestions(
                                        q.length > 0
                                            ? DOCTORS_DATA.filter(
                                                  (d) =>
                                                      d.name.toLowerCase().includes(q) ||
                                                      d.spec.toLowerCase().includes(q)
                                              )
                                            : [...DOCTORS_DATA]
                                    );
                                }}
                                onBlur={() => {
                                    window.setTimeout(() => {
                                        setDoctorMenuOpen(false);
                                    }, 180);
                                }}
                                className={fieldClass}
                                placeholder="Search or type specialist / doctor..."
                            />
                            {doctorMenuOpen && doctorSuggestions.length > 0 && (
                                <div className="absolute top-[calc(100%+8px)] left-0 right-0 z-[300] bg-white border-2 border-[#1a6b8a]/15 rounded-[24px] shadow-xl shadow-[#1a6b8a]/10 overflow-hidden animate-in fade-in slide-in-from-top-2 duration-200">
                                    <div className="max-h-52 overflow-y-auto custom-scrollbar">
                                        {doctorSuggestions.map((d) => (
                                            <button
                                                type="button"
                                                key={d.name}
                                                onMouseDown={(e) => e.preventDefault()}
                                                onClick={() => {
                                                    setDoctorInput(d.name);
                                                    setFormData((prev) => ({
                                                        ...prev,
                                                        doctorName: d.name,
                                                        specialization: d.spec
                                                    }));
                                                    setDoctorSuggestions([]);
                                                    setDoctorMenuOpen(false);
                                                }}
                                                className="w-full text-left px-6 py-4 text-xs font-bold hover:bg-[#E0F7F6]/50 transition-colors border-b border-slate-100/80 flex items-center justify-between group"
                                            >
                                                <span className="font-black text-[#1E293B] group-hover:text-[#1a6b8a] transition-colors">{d.name}</span>
                                                <span className="text-[9px] text-[#1a6b8a] bg-[#E0F7F6] px-2.5 py-1 rounded-lg uppercase tracking-wider font-black border border-[#1a6b8a]/10">{d.spec}</span>
                                            </button>
                                        ))}
                                    </div>
                                </div>
                            )}
                        </div>
                    </div>

                    <div className="space-y-3">
                        <label className={labelClass}>Reason for Referral</label>
                        <textarea
                            rows={3}
                            value={formData.reason}
                            onChange={e => setFormData({ ...formData, reason: e.target.value })}
                            className="w-full bg-white border-2 border-[#E2E8F0] rounded-2xl p-5 sm:p-6 text-sm font-medium text-[#1E293B] outline-none focus:border-[#1a6b8a] focus:ring-2 focus:ring-[#1a6b8a]/20 focus:bg-white transition-all shadow-sm resize-none placeholder:text-slate-400"
                            placeholder="Explain the clinical necessity..."
                        />
                    </div>
                </div>

                {/* Outside scroll: native date picker is not clipped by overflow; layout stable on large / full-screen viewports */}
                <div className="flex-shrink-0 px-6 sm:px-8 pb-5 pt-3 border-t border-[#1a6b8a]/10 bg-gradient-to-r from-[#E8F5F3]/50 via-white to-[#E0F7F6]/30">
                    <div className="space-y-2 max-w-full min-w-0">
                        <label className={labelClass}>Referral Date</label>
                        <input
                            type="date"
                            value={formData.date}
                            onChange={(e) => setFormData({ ...formData, date: e.target.value })}
                            className="w-full max-w-full min-h-[52px] box-border bg-white border-2 border-[#E2E8F0] rounded-2xl px-4 sm:px-6 py-3 text-sm font-bold text-[#1E293B] [color-scheme:light] outline-none focus:border-[#1a6b8a] focus:ring-2 focus:ring-[#1a6b8a]/20 transition-all shadow-sm [&::-webkit-calendar-picker-indicator]:cursor-pointer [&::-webkit-calendar-picker-indicator]:opacity-70 hover:[&::-webkit-calendar-picker-indicator]:opacity-100"
                        />
                    </div>
                </div>
                </div>

                <div className="px-6 sm:px-8 py-6 border-t border-[#1a6b8a]/12 flex flex-col-reverse sm:flex-row items-stretch sm:items-center sm:justify-end gap-3 shrink-0 bg-gradient-to-r from-[#E8F5F3]/90 via-[#F0FAFA] to-[#E0F7F6]/70">
                    <button
                        type="button"
                        onClick={onClose}
                        className="px-8 py-3.5 rounded-2xl border-2 border-slate-300/90 bg-white/90 text-[#0f172a] font-black text-sm uppercase tracking-[0.12em] shadow-sm hover:border-[#1a6b8a]/45 hover:bg-[#E0F7F6]/60 hover:text-[#0a0f1a] active:scale-[0.99] transition-all"
                    >
                        Cancel
                    </button>
                    <button
                        type="button"
                        onClick={() => {
                            const referring = (referringDoctorInput || formData.referringDoctor || '').trim();
                            const specialist = (doctorInput || formData.doctorName || '').trim();
                            if (!formData.patientName || !referring || !specialist) return;
                            onSave({
                                ...formData,
                                referringDoctor: referring,
                                doctorName: specialist,
                                id: `REF-${Date.now()}`
                            });
                            onClose();
                        }}
                        disabled={
                            !formData.patientName ||
                            !(referringDoctorInput || formData.referringDoctor || '').trim() ||
                            !(doctorInput || formData.doctorName || '').trim()
                        }
                        className="btn-brand disabled:opacity-45 disabled:pointer-events-none disabled:shadow-none text-white px-10 py-3.5 rounded-2xl font-black text-sm uppercase tracking-widest shadow-xl shadow-[#1a6b8a]/25 hover:scale-[1.02] active:scale-[0.98] transition-all"
                    >
                        Issue Referral
                    </button>
                </div>
            </div>
        </div>
    );
};

const BillCard = ({ bill, onView }) => (
    <div className="bg-white border border-slate-100 rounded-[32px] p-8 space-y-6 hover:shadow-lg transition-all group overflow-hidden relative">
        <div className="flex items-center justify-between">
            <div className="flex items-center gap-4">
                <div className="w-14 h-14 bg-emerald-50 rounded-2xl flex items-center justify-center border border-emerald-100 text-emerald-600 shadow-sm">
                    <ReceiptText size={24} />
                </div>
                <div>
                    <h4 className="font-black text-slate-900 text-lg leading-tight">{bill.title || 'Clinical Invoice'}</h4>
                    <div className="flex items-center gap-2 mt-1">
                        <span className="text-[9px] font-black text-slate-400 bg-slate-100 px-2.5 py-1 rounded-lg uppercase tracking-widest">#{bill.id}</span>
                        <span className={`text-[9px] font-black uppercase tracking-widest px-2.5 py-1 rounded-lg ${bill.status === 'Paid' ? 'bg-emerald-100 text-emerald-600' : 'bg-rose-100 text-rose-600'}`}>
                            {bill.status}
                        </span>
                    </div>
                    {bill.doctorName && (
                        <p className="text-[10px] font-bold text-slate-500 mt-1">{bill.doctorName}</p>
                    )}
                    {bill.paymentMode === 'Split' && Array.isArray(bill.splitPayments) && bill.splitPayments.length > 0 ? (
                        <p className="text-[10px] font-black text-[#2ab5b5] uppercase tracking-wider mt-1">
                            Split: {bill.splitPayments.map((s) => `${s.mode} ₹${Number(s.amount).toFixed(0)}`).join(' · ')}
                        </p>
                    ) : bill.paymentMode ? (
                        <p className="text-[10px] font-bold text-slate-400 mt-1 uppercase tracking-wider">Paid via {bill.paymentMode}</p>
                    ) : null}
                </div>
            </div>
            <div className="text-right">
                <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest">{new Date(bill.date).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' })}</p>
                <p className="text-xl font-black text-slate-900 mt-1">₹{bill.total.toFixed(2)}</p>
                <button
                    type="button"
                    onClick={onView}
                    className="mt-3 bg-white border-2 border-slate-100 text-[#1a6b8a] font-black text-[11px] uppercase tracking-widest px-6 py-2.5 rounded-xl hover:border-[#1a6b8a] hover:shadow-md transition-all active:scale-95"
                >
                    View
                </button>
            </div>
        </div>
    </div>
);

const BillDetailsModal = ({ bill, patient, onClose }) => {
    if (!bill) return null;
    const items = Array.isArray(bill.items) ? bill.items : [];
    const totalAmount = (parseFloat(bill.total) || 0).toFixed(2);
    const invoiceDate = bill.date
        ? new Date(bill.date).toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' })
        : '—';
    const status = bill.status || 'Paid';
    const paymentMode = bill.paymentMode || 'Cash';

    const patientName = (bill.patientName || patient?.name || '').trim() || '—';
    const patientId = (bill.patientId || patient?.id || '').trim() || '—';
    const ageRaw = bill.patientAge != null && bill.patientAge !== '' ? bill.patientAge : patient?.age;
    const patientAgeLabel =
        ageRaw !== undefined && ageRaw !== null && ageRaw !== '' ? `${ageRaw} yrs` : '—';
    const patientGender = (bill.patientGender || patient?.gender || '').trim() || '—';
    const patientPhone = (bill.patientPhone || patient?.phone || '').trim() || '—';
    const departmentLabel = (bill.department || patient?.department || '').trim() || 'General Medicine';

    return (
        <div className="fixed inset-0 z-[220] bg-slate-900/65 backdrop-blur-sm flex items-center justify-center p-3 sm:p-4">
            <div className="bg-[#f4f7fb] w-full max-w-3xl max-h-[90vh] rounded-[28px] shadow-2xl overflow-hidden flex flex-col">
                <div className="bg-gradient-to-r from-[#1f6e96] to-[#2ca6ac] text-white px-6 py-5 flex items-start justify-between">
                    <div>
                        <p className="text-4xl font-black leading-none">Medoho</p>
                        <p className="text-xs font-black mt-2">{bill.hospitalName || 'Medoho Health Clinic'}</p>
                        <p className="text-[10px] text-white/80 mt-1">{bill.hospitalAddress || 'Sector 12, Ahmedabad'}</p>
                        <p className="text-[10px] text-white/80 mt-1">{bill.phone || '—'}</p>
                    </div>
                    <div className="text-right">
                        <p className="text-5xl font-black leading-none">INVOICE</p>
                        <p className="text-sm font-black mt-2">{bill.id || '—'}</p>
                        <span className="inline-flex mt-2 rounded-full bg-[#ddf7e5] px-3 py-1 text-[11px] font-black uppercase text-[#15803d]">
                            {status}
                        </span>
                    </div>
                </div>

                <div className="px-6 py-4 bg-white/80 border-b border-slate-200 flex items-center justify-between">
                    <div>
                        <p className="text-[9px] text-slate-400 uppercase tracking-widest font-black">Invoice date</p>
                        <p className="text-sm text-slate-900 font-black mt-1">{invoiceDate}</p>
                    </div>
                    <div>
                        <p className="text-[9px] text-slate-400 uppercase tracking-widest font-black">Attending doctor</p>
                        <p className="text-sm text-slate-900 font-black mt-1">{formatAttendingDoctorName(bill?.doctorName, patient?.doctorName)}</p>
                    </div>
                    <div>
                        <p className="text-[9px] text-slate-400 uppercase tracking-widest font-black">Department</p>
                        <p className="text-sm text-slate-900 font-black mt-1">{departmentLabel}</p>
                    </div>
                    <button onClick={onClose} className="w-9 h-9 rounded-full bg-slate-100 hover:bg-slate-200 flex items-center justify-center text-slate-600">
                        <X size={18} />
                    </button>
                </div>

                <div className="p-6 overflow-y-auto space-y-4">
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        <div className="rounded-[18px] border border-slate-200 bg-white p-4">
                            <p className="text-[10px] font-black uppercase tracking-widest text-[#94A3B8] mb-3">Patient information</p>
                            <div className="space-y-2 text-[12px]">
                                <div className="flex justify-between"><span className="text-slate-500">Name</span><span className="font-black text-right pl-2">{patientName}</span></div>
                                <div className="flex justify-between"><span className="text-slate-500">Patient ID</span><span className="font-black text-right pl-2">{patientId}</span></div>
                                <div className="flex justify-between"><span className="text-slate-500">Age</span><span className="font-black text-right pl-2">{patientAgeLabel}</span></div>
                                <div className="flex justify-between"><span className="text-slate-500">Gender</span><span className="font-black text-right pl-2">{patientGender}</span></div>
                                <div className="flex justify-between"><span className="text-slate-500">Phone</span><span className="font-black text-right pl-2">{patientPhone}</span></div>
                            </div>
                        </div>
                        <div className="rounded-[18px] border border-slate-200 bg-white p-4">
                            <p className="text-[10px] font-black uppercase tracking-widest text-[#94A3B8] mb-3">Billing summary</p>
                            <div className="space-y-2 text-[12px]">
                                <div className="flex justify-between"><span className="text-slate-500">Invoice no.</span><span className="font-black">{bill.id || '—'}</span></div>
                                <div className="flex justify-between"><span className="text-slate-500">Issue date</span><span className="font-black">{invoiceDate}</span></div>
                                <div className="flex justify-between"><span className="text-slate-500">Status</span><span className="font-black text-[#15803d]">{status}</span></div>
                                <div className="flex justify-between"><span className="text-slate-500">Payment via</span><span className="font-black">{paymentMode}</span></div>
                                <div className="mt-3 pt-3 border-t border-slate-200 flex justify-between items-center">
                                    <span className="text-lg font-black">Total</span>
                                    <span className="text-3xl font-black text-[#1a6b8a]">₹{totalAmount}</span>
                                </div>
                            </div>
                        </div>
                    </div>

                    <div className="rounded-[18px] border border-slate-200 bg-white overflow-hidden">
                        <p className="px-4 py-3 text-[11px] uppercase tracking-widest font-black text-slate-500 bg-slate-50">Fee breakdown</p>
                        <table className="w-full text-left border-collapse">
                            <thead>
                                <tr className="bg-gradient-to-r from-[#1f6e96] to-[#2ca6ac] text-white">
                                    <th className="px-4 py-2.5 text-[10px] font-black uppercase">#</th>
                                    <th className="px-4 py-2.5 text-[10px] font-black uppercase">Fee type</th>
                                    <th className="px-4 py-2.5 text-[10px] font-black uppercase">Description</th>
                                    <th className="px-4 py-2.5 text-[10px] font-black uppercase text-right">Amount</th>
                                </tr>
                            </thead>
                            <tbody>
                                {items.length === 0 ? (
                                    <tr>
                                        <td colSpan={4} className="px-4 py-6 text-center text-sm text-slate-400">No line items.</td>
                                    </tr>
                                ) : (
                                    items.map((item, idx) => (
                                        <tr key={idx} className={idx % 2 === 0 ? 'bg-white' : 'bg-slate-50/70'}>
                                            <td className="px-4 py-2.5 text-sm font-bold">{idx + 1}</td>
                                            <td className="px-4 py-2.5 text-sm font-bold">{item.type || 'Other Charges'}</td>
                                            <td className="px-4 py-2.5 text-sm text-slate-700">{item.desc || '—'}</td>
                                            <td className="px-4 py-2.5 text-sm font-black text-right">₹{(parseFloat(item.price) || 0).toFixed(2)}</td>
                                        </tr>
                                    ))
                                )}
                            </tbody>
                        </table>
                        <div className="px-4 py-3 bg-gradient-to-r from-[#1f6e96] to-[#2ca6ac] text-white flex justify-between items-center">
                            <span className="text-sm uppercase tracking-widest font-black">Total amount</span>
                            <span className="text-2xl font-black">₹{totalAmount}</span>
                        </div>
                    </div>

                    <div className="space-y-4">
                        <div
                            className={`rounded-[16px] border border-[#bfe9d7] px-5 py-5 flex items-center justify-between gap-4 ${
                                paymentMode === 'Split' ? 'bg-gradient-to-r from-[#edf9f1] to-[#e5f4ef]' : 'bg-[#edf9f1]'
                            }`}
                        >
                            <div className="flex items-start gap-3 min-w-0">
                                {paymentMode === 'Split' && (
                                    <div className="w-11 h-11 rounded-2xl bg-amber-100 flex items-center justify-center shrink-0 shadow-inner">
                                        <Zap className="w-5 h-5 text-amber-500" />
                                    </div>
                                )}
                                <div>
                                    <p className="text-[10px] uppercase tracking-widest text-[#0d9488] font-black">Payment mode</p>
                                    <p className="text-2xl font-black text-[#0f172a] mt-0.5">
                                        {paymentMode === 'Split' ? 'Split payment' : paymentMode}
                                    </p>
                                    <p className="text-[10px] text-[#15803d] mt-0.5">
                                        Payment received via {paymentMode === 'Split' ? 'split payment' : paymentMode}
                                    </p>
                                </div>
                            </div>
                            <div className="text-right shrink-0">
                                <p className="text-[10px] text-slate-500">Amount paid</p>
                                <p className="text-3xl sm:text-4xl leading-none font-black text-[#16a34a]">₹{totalAmount}</p>
                            </div>
                        </div>

                        {paymentMode === 'Split' && Array.isArray(bill.splitPayments) && bill.splitPayments.length > 0 && (
                            <div className="rounded-[18px] border-2 border-sky-100 bg-[#f0f7fb] p-5 sm:p-6">
                                <p className="text-[11px] font-black text-[#1e5f8a] uppercase tracking-widest mb-4">Split payment breakdown</p>
                                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                                    {bill.splitPayments.map((s, idx) => {
                                        const modeLabel = s?.mode || 'Payment';
                                        const m = String(modeLabel).toLowerCase();
                                        const iconWrap =
                                            m.includes('cash') ? (
                                                <div className="w-10 h-10 rounded-xl bg-emerald-50 flex items-center justify-center border border-emerald-100/80">
                                                    <Banknote className="w-5 h-5 text-emerald-600" />
                                                </div>
                                            ) : m.includes('upi') || m.includes('online') ? (
                                                <div className="w-10 h-10 rounded-xl bg-violet-50 flex items-center justify-center border border-violet-100/80">
                                                    <Smartphone className="w-5 h-5 text-violet-600" />
                                                </div>
                                            ) : m.includes('card') ? (
                                                <div className="w-10 h-10 rounded-xl bg-slate-100 flex items-center justify-center border border-slate-200/80">
                                                    <CreditCard className="w-5 h-5 text-slate-600" />
                                                </div>
                                            ) : (
                                                <div className="w-10 h-10 rounded-xl bg-slate-100 flex items-center justify-center border border-slate-200/80">
                                                    <Wallet className="w-5 h-5 text-slate-600" />
                                                </div>
                                            );
                                        return (
                                            <div
                                                key={`${modeLabel}-${idx}`}
                                                className="bg-white rounded-2xl border border-slate-100/90 p-4 flex items-center gap-4 shadow-sm"
                                            >
                                                {iconWrap}
                                                <div>
                                                    <p className="text-sm font-bold text-slate-500">{modeLabel}</p>
                                                    <p className="text-xl font-black text-slate-900">₹{Number(s?.amount || 0).toFixed(2)}</p>
                                                </div>
                                            </div>
                                        );
                                    })}
                                </div>
                            </div>
                        )}
                    </div>
                </div>

                <div className="px-6 py-4 border-t border-slate-200 flex items-end justify-between bg-white">
                    <p className="text-[10px] text-slate-500 font-bold">
                        Note: This is a computer-generated invoice and does not require a physical signature.
                    </p>
                    <div className="text-right">
                        <p className="text-[9px] uppercase tracking-widest text-slate-400 font-black">Powered by</p>
                        <p className="text-xl text-[#1a6b8a] font-black leading-none mt-1">Medoho</p>
                    </div>
                </div>
            </div>
        </div>
    );
};

const buildInvoiceDefaults = (p) => {
    const doc = [p?.doctorName, p?.attendingDoctor, p?.primaryDoctor]
        .map((x) => (x != null ? String(x).trim() : ''))
        .find(Boolean) || '';

    let hospitalAddress = '';
    let clinicPhone = '';
    try {
        const org = getOrganizationProfile();
        const hp = readHospitalProfileLocal();
        hospitalAddress =
            (hp?.address && String(hp.address).trim()) ||
            (org?.address && String(org.address).trim()) ||
            [org?.addressLine, org?.area, org?.city, org?.state, org?.pincode].filter(Boolean).join(', ') ||
            '';
        clinicPhone =
            (hp?.phone && String(hp.phone).trim()) ||
            (org?.contactNumber && String(org.contactNumber).trim()) ||
            (Array.isArray(org?.phones) && org.phones[0] ? String(org.phones[0]).trim() : '') ||
            '';
    } catch {
        /* ignore */
    }
    if (!hospitalAddress) {
        hospitalAddress = 'Add clinic address in Organization / Hospital profile';
    }
    if (!clinicPhone) clinicPhone = '—';

    return {
        doctorName: doc,
        hospitalName: (p && (p.hospitalName || p.clinicName)) || 'Medoho Health Clinic',
        hospitalAddress,
        phone: clinicPhone,
        patientName: (p && p.name) || '',
        patientPhone: (p && p.phone) || '',
        patientEmail: (p && p.email) || '',
        patientAddress: (p && p.address) || '',
        patientAge: p && p.age !== undefined && p.age !== null ? String(p.age) : '',
        patientGender: (p && p.gender) || 'Male',
        items: [{ type: 'Consultation Fees', desc: 'General Consultation', price: '500' }],
        paymentMode: 'Cash',
        splitFirstAmount: '',
        splitFirstMode: 'Cash',
        splitSecondMode: 'UPI'
    };
};

const AddBillModal = ({ isOpen, onClose, onSave, patient }) => {
    const [invoiceData, setInvoiceData] = useState(() => buildInvoiceDefaults(patient));

    useEffect(() => {
        if (isOpen && patient) {
            setInvoiceData(buildInvoiceDefaults(patient));
        }
    }, [isOpen, patient?.id]);

    const total = invoiceData.items.reduce((sum, item) => sum + (parseFloat(item.price) || 0), 0);

    const splitFirstNum = parseFloat(invoiceData.splitFirstAmount) || 0;
    const splitSecondNum = Math.round((total - splitFirstNum) * 100) / 100;
    const splitValid =
        invoiceData.paymentMode !== 'Split' ||
        (total > 0 && splitFirstNum > 0 && splitSecondNum > 0 && Math.abs(splitFirstNum + splitSecondNum - total) < 0.02);

    const FEE_TYPES = ['Consultation Fees', 'Lab Test', 'Procedure', 'Pharmacy', 'Other'];
    const SPLIT_MODE_OPTIONS = ['Cash', 'Card', 'UPI'];
    const PAYMENT_MODES = [
        { id: 'Cash', icon: <Wallet size={20} />, label: 'Cash' },
        { id: 'Card', icon: <CreditCard size={20} />, label: 'Card' },
        { id: 'UPI', icon: <Smartphone size={20} />, label: 'UPI' },
        { id: 'Split', icon: <LayoutGrid size={20} />, label: 'Split' }
    ];

    if (!isOpen) return null;

    return (
        <div className="fixed inset-0 z-[200] bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-4">
            <div className="bg-white w-full max-w-[700px] max-h-[92vh] rounded-[48px] shadow-2xl flex flex-col overflow-hidden animate-in zoom-in-95 duration-300">
                {/* MODAL HEADER */}
                <div className="p-8 pb-10 border-b border-slate-100 bg-[#2ab5b5] text-white relative flex justify-between items-start">
                    <div>
                        <h3 className="text-2xl font-black tracking-tight">Invoice details</h3>
                        <p className="text-[11px] font-black uppercase tracking-widest text-[#e2f9f9] mt-1">New patient invoice</p>
                    </div>
                    <div className="flex items-center gap-4">
                        <div className="flex gap-1.5 pt-2">
                            <div className="w-2.5 h-2.5 rounded-full bg-white opacity-40"></div>
                            <div className="w-2.5 h-2.5 rounded-full bg-white"></div>
                        </div>
                        <button onClick={onClose} className="w-10 h-10 rounded-full bg-white/20 flex items-center justify-center hover:bg-white/30 transition-colors shrink-0">
                            <X size={20} />
                        </button>
                    </div>
                </div>

                <div className="p-8 space-y-8 overflow-y-auto custom-scrollbar flex-1 bg-white">
                    {/* CLINIC / DOCTOR SECTION */}
                    <div className="bg-white border border-slate-100 rounded-[32px] p-8 shadow-sm space-y-6">
                        <div className="flex items-center gap-3 mb-2">
                            <div className="w-10 h-10 bg-slate-50 rounded-xl flex items-center justify-center text-[#2ab5b5] border border-slate-100 shadow-sm">
                                <Building2 size={20} />
                            </div>
                            <h4 className="font-black text-slate-800 text-[13px] uppercase tracking-widest">Hospital / Doctor details</h4>
                        </div>

                        <div className="grid grid-cols-2 gap-5">
                            <div className="space-y-2">
                                <label className="text-[9px] font-black text-slate-400 uppercase tracking-widest ml-1">Doctor Name</label>
                                <input value={invoiceData.doctorName} onChange={e => setInvoiceData({ ...invoiceData, doctorName: e.target.value })} className="w-full bg-[#FAFBFF] border-2 border-[#F1F3F9] rounded-2xl px-5 py-3.5 text-xs font-black text-slate-700 outline-none focus:border-[#2ab5b5] transition-all" />
                            </div>
                            <div className="space-y-2">
                                <label className="text-[9px] font-black text-slate-400 uppercase tracking-widest ml-1">Hospital Name</label>
                                <input value={invoiceData.hospitalName} onChange={e => setInvoiceData({ ...invoiceData, hospitalName: e.target.value })} className="w-full bg-[#FAFBFF] border-2 border-[#F1F3F9] rounded-2xl px-5 py-3.5 text-xs font-black text-slate-700 outline-none focus:border-[#2ab5b5] transition-all" />
                            </div>
                        </div>
                        <div className="rounded-[24px] border-2 border-[#F1F3F9] bg-[#FAFBFF]/60 p-5">
                            <div className="flex flex-col sm:flex-row gap-4 sm:gap-5 sm:items-end">
                                <div className="space-y-2 flex-1 min-w-0">
                                    <label className="text-[9px] font-black text-slate-400 uppercase tracking-widest ml-1">Clinic / hospital address</label>
                                    <input
                                        value={invoiceData.hospitalAddress}
                                        onChange={(e) => setInvoiceData({ ...invoiceData, hospitalAddress: e.target.value })}
                                        className="w-full bg-white border-2 border-[#F1F3F9] rounded-2xl px-5 py-3.5 text-xs font-black text-slate-700 outline-none focus:border-[#2ab5b5] transition-all"
                                        placeholder="Facility address (from profile or edit here)"
                                    />
                                </div>
                                <div className="space-y-2 w-full sm:w-[220px] shrink-0">
                                    <label className="text-[9px] font-black text-slate-400 uppercase tracking-widest ml-1">Clinic phone</label>
                                    <input
                                        value={invoiceData.phone}
                                        onChange={(e) => setInvoiceData({ ...invoiceData, phone: e.target.value })}
                                        className="w-full bg-white border-2 border-[#F1F3F9] rounded-2xl px-5 py-3.5 text-xs font-black text-slate-700 outline-none focus:border-[#2ab5b5] transition-all"
                                        placeholder="Hospital reception / billing contact"
                                    />
                                </div>
                            </div>
                        </div>
                    </div>

                    {/* PATIENT SECTION */}
                    <div className="bg-white border border-slate-100 rounded-[32px] p-8 shadow-sm space-y-6">
                        <div className="flex items-center gap-3 mb-2">
                            <div className="w-10 h-10 bg-slate-50 rounded-xl flex items-center justify-center text-[#2ab5b5] border border-slate-100 shadow-sm">
                                <User size={20} />
                            </div>
                            <h4 className="font-black text-slate-800 text-[13px] uppercase tracking-widest">Patient details</h4>
                        </div>

                        <div className="space-y-2">
                            <label className="text-[9px] font-black text-slate-400 uppercase tracking-widest ml-1">Full Name *</label>
                            <input value={invoiceData.patientName} onChange={e => setInvoiceData({ ...invoiceData, patientName: e.target.value })} className="w-full bg-[#FAFBFF] border-2 border-[#F1F3F9] rounded-2xl px-5 py-3.5 text-xs font-black text-slate-700 outline-none focus:border-[#2ab5b5] transition-all" placeholder="Patient full name" />
                        </div>

                        <div className="grid grid-cols-2 gap-5">
                            <div className="space-y-2">
                                <label className="text-[9px] font-black text-slate-400 uppercase tracking-widest ml-1">Phone *</label>
                                <input value={invoiceData.patientPhone} onChange={e => setInvoiceData({ ...invoiceData, patientPhone: e.target.value })} className="w-full bg-[#FAFBFF] border-2 border-[#F1F3F9] rounded-2xl px-5 py-3.5 text-xs font-black text-slate-700 outline-none focus:border-[#2ab5b5] transition-all" placeholder="+91 XXXXXXXXXX" />
                            </div>
                            <div className="space-y-2">
                                <label className="text-[9px] font-black text-slate-400 uppercase tracking-widest ml-1">Email</label>
                                <input value={invoiceData.patientEmail} onChange={e => setInvoiceData({ ...invoiceData, patientEmail: e.target.value })} className="w-full bg-[#FAFBFF] border-2 border-[#F1F3F9] rounded-2xl px-5 py-3.5 text-xs font-black text-slate-700 outline-none focus:border-[#2ab5b5] transition-all" placeholder="email@example.com" />
                            </div>
                        </div>

                        <div className="grid grid-cols-2 gap-5">
                            <div className="space-y-2">
                                <label className="text-[9px] font-black text-slate-400 uppercase tracking-widest ml-1">Age</label>
                                <input value={invoiceData.patientAge} onChange={e => setInvoiceData({ ...invoiceData, patientAge: e.target.value })} className="w-full bg-[#FAFBFF] border-2 border-[#F1F3F9] rounded-2xl px-5 py-3.5 text-xs font-black text-slate-700 outline-none focus:border-[#2ab5b5] transition-all" placeholder="Age in years" />
                            </div>
                            <div className="space-y-2">
                                <label className="text-[9px] font-black text-slate-400 uppercase tracking-widest ml-1">Gender</label>
                                <select
                                    value={invoiceData.patientGender}
                                    onChange={e => setInvoiceData({ ...invoiceData, patientGender: e.target.value })}
                                    className="w-full bg-[#FAFBFF] border-2 border-[#F1F3F9] rounded-2xl px-5 py-3.5 text-xs font-black text-slate-700 outline-none focus:border-[#2ab5b5] transition-all appearance-none"
                                >
                                    <option value="Male">Male</option>
                                    <option value="Female">Female</option>
                                    <option value="Other">Other</option>
                                </select>
                            </div>
                        </div>

                        <div className="space-y-2">
                            <label className="text-[9px] font-black text-slate-400 uppercase tracking-widest ml-1">Residential address</label>
                            <input
                                value={invoiceData.patientAddress}
                                onChange={(e) => setInvoiceData({ ...invoiceData, patientAddress: e.target.value })}
                                className="w-full bg-[#FAFBFF] border-2 border-[#F1F3F9] rounded-2xl px-5 py-3.5 text-xs font-black text-slate-700 outline-none focus:border-[#2ab5b5] transition-all"
                                placeholder="Patient address (from profile)"
                            />
                        </div>
                    </div>

                    {/* FEE DETAILS SECTION */}
                    <div className="bg-white border border-slate-100 rounded-[32px] p-8 shadow-sm space-y-6">
                        <div className="flex items-center justify-between mb-2">
                            <div className="flex items-center gap-3">
                                <div className="w-10 h-10 bg-slate-50 rounded-xl flex items-center justify-center text-[#2ab5b5] border border-slate-100 shadow-sm">
                                    <ReceiptText size={20} />
                                </div>
                                <h4 className="font-black text-slate-800 text-[13px] uppercase tracking-widest">Fee details</h4>
                            </div>
                            <button
                                onClick={() => setInvoiceData({ ...invoiceData, items: [...invoiceData.items, { type: 'Consultation Fees', desc: '', price: '' }] })}
                                className="flex items-center gap-2 text-[10px] font-black text-[#2ab5b5] uppercase tracking-widest bg-emerald-50 px-4 py-2 rounded-xl hover:bg-emerald-100 transition-colors"
                            >
                                <Plus size={14} /> Add fee
                            </button>
                        </div>

                        <div className="grid grid-cols-12 gap-4 px-2 mb-2">
                            <div className="col-span-4 text-[9px] font-black text-slate-400 uppercase tracking-widest">Fee Type</div>
                            <div className="col-span-4 text-[9px] font-black text-slate-400 uppercase tracking-widest">Description</div>
                            <div className="col-span-3 text-[9px] font-black text-slate-400 uppercase tracking-widest">Amount (₹)</div>
                        </div>

                        <div className="space-y-3">
                            {invoiceData.items.map((item, idx) => (
                                <div key={idx} className="grid grid-cols-12 gap-3 items-center group">
                                    <div className="col-span-4">
                                        <select
                                            value={item.type}
                                            onChange={e => {
                                                const newItems = [...invoiceData.items];
                                                newItems[idx].type = e.target.value;
                                                setInvoiceData({ ...invoiceData, items: newItems });
                                            }}
                                            className="w-full bg-slate-50 border-2 border-slate-100 rounded-xl px-4 py-3 text-xs font-black text-slate-700 outline-none focus:border-[#2ab5b5] appearance-none"
                                        >
                                            {FEE_TYPES.map(type => <option key={type} value={type}>{type}</option>)}
                                        </select>
                                    </div>
                                    <div className="col-span-4">
                                        <input
                                            value={item.desc}
                                            onChange={e => {
                                                const newItems = [...invoiceData.items];
                                                newItems[idx].desc = e.target.value;
                                                setInvoiceData({ ...invoiceData, items: newItems });
                                            }}
                                            className="w-full bg-slate-50 border-2 border-slate-100 rounded-xl px-4 py-3 text-xs font-bold text-slate-700 outline-none focus:border-[#2ab5b5]"
                                            placeholder="Description..."
                                        />
                                    </div>
                                    <div className="col-span-3">
                                        <input
                                            type="number"
                                            value={item.price}
                                            onChange={e => {
                                                const newItems = [...invoiceData.items];
                                                newItems[idx].price = e.target.value;
                                                setInvoiceData({ ...invoiceData, items: newItems });
                                            }}
                                            className="w-full bg-slate-50 border-2 border-slate-100 rounded-xl px-4 py-3 text-xs font-black text-slate-700 outline-none focus:border-[#2ab5b5] text-right"
                                            placeholder="0"
                                        />
                                    </div>
                                    <div className="col-span-1 flex justify-center">
                                        <button
                                            onClick={() => setInvoiceData({ ...invoiceData, items: invoiceData.items.filter((_, i) => i !== idx) })}
                                            className="text-slate-300 hover:text-rose-500 transition-colors"
                                        >
                                            <Trash2 size={16} />
                                        </button>
                                    </div>
                                </div>
                            ))}
                        </div>

                        {/* PAYMENT MODE GRID */}
                        <div className="pt-6 border-t border-slate-100 space-y-4">
                            <h4 className="text-[10px] font-black text-slate-400 uppercase tracking-widest pl-1">Payment Mode</h4>
                            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 sm:gap-4">
                                {PAYMENT_MODES.map((mode) => (
                                    <button
                                        key={mode.id}
                                        type="button"
                                        onClick={() => {
                                            setInvoiceData((prev) => {
                                                if (mode.id === 'Split') {
                                                    const t = prev.items.reduce(
                                                        (s, it) => s + (parseFloat(it.price) || 0),
                                                        0
                                                    );
                                                    const half = t > 0 ? (t / 2).toFixed(2) : '';
                                                    return {
                                                        ...prev,
                                                        paymentMode: 'Split',
                                                        splitFirstAmount: half
                                                    };
                                                }
                                                return { ...prev, paymentMode: mode.id };
                                            });
                                        }}
                                        className={`flex flex-col items-center justify-center p-3 sm:p-4 rounded-2xl border-2 transition-all gap-2 ${invoiceData.paymentMode === mode.id ? 'border-[#2ab5b5] bg-[#2ab5b5]/5 text-[#2ab5b5]' : 'border-slate-100 bg-white text-slate-400 hover:border-slate-200'}`}
                                    >
                                        <div className={`w-10 h-10 rounded-xl flex items-center justify-center ${invoiceData.paymentMode === mode.id ? 'bg-[#2ab5b5] text-white' : 'bg-slate-50 text-slate-400'}`}>
                                            {mode.icon}
                                        </div>
                                        <span className="text-[10px] font-black uppercase tracking-wider">{mode.label}</span>
                                    </button>
                                ))}
                            </div>
                            {invoiceData.paymentMode === 'Split' && (
                                <div className="rounded-2xl border border-[#2ab5b5]/30 bg-[#2ab5b5]/5 p-5 space-y-4">
                                    <p className="text-[10px] font-black text-slate-600 uppercase tracking-widest">
                                        Split total ₹{total.toFixed(2)} — part 2 updates automatically
                                    </p>
                                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                                        <div className="space-y-2">
                                            <label className="text-[9px] font-black text-slate-400 uppercase tracking-widest ml-0.5">Part 1 amount (₹)</label>
                                            <input
                                                type="number"
                                                min="0"
                                                step="0.01"
                                                value={invoiceData.splitFirstAmount}
                                                onChange={(e) =>
                                                    setInvoiceData({
                                                        ...invoiceData,
                                                        splitFirstAmount: e.target.value
                                                    })
                                                }
                                                className="w-full bg-white border-2 border-slate-100 rounded-xl px-4 py-3 text-xs font-black text-slate-800 outline-none focus:border-[#2ab5b5]"
                                            />
                                            <label className="text-[9px] font-black text-slate-400 uppercase tracking-widest ml-0.5">Via</label>
                                            <select
                                                value={invoiceData.splitFirstMode}
                                                onChange={(e) =>
                                                    setInvoiceData({
                                                        ...invoiceData,
                                                        splitFirstMode: e.target.value
                                                    })
                                                }
                                                className="w-full bg-white border-2 border-slate-100 rounded-xl px-4 py-3 text-xs font-black text-slate-700 outline-none focus:border-[#2ab5b5]"
                                            >
                                                {SPLIT_MODE_OPTIONS.map((m) => (
                                                    <option key={m} value={m}>
                                                        {m}
                                                    </option>
                                                ))}
                                            </select>
                                        </div>
                                        <div className="space-y-2">
                                            <label className="text-[9px] font-black text-slate-400 uppercase tracking-widest ml-0.5">Part 2 (₹)</label>
                                            <input
                                                readOnly
                                                value={splitSecondNum >= 0 ? splitSecondNum.toFixed(2) : '0.00'}
                                                className="w-full bg-slate-100 border-2 border-slate-100 rounded-xl px-4 py-3 text-xs font-black text-slate-600"
                                            />
                                            <label className="text-[9px] font-black text-slate-400 uppercase tracking-widest ml-0.5">Via</label>
                                            <select
                                                value={invoiceData.splitSecondMode}
                                                onChange={(e) =>
                                                    setInvoiceData({
                                                        ...invoiceData,
                                                        splitSecondMode: e.target.value
                                                    })
                                                }
                                                className="w-full bg-white border-2 border-slate-100 rounded-xl px-4 py-3 text-xs font-black text-slate-700 outline-none focus:border-[#2ab5b5]"
                                            >
                                                {SPLIT_MODE_OPTIONS.map((m) => (
                                                    <option key={m} value={m}>
                                                        {m}
                                                    </option>
                                                ))}
                                            </select>
                                        </div>
                                    </div>
                                    {!splitValid && total > 0 && (
                                        <p className="text-xs font-bold text-rose-600">
                                            Set part 1 so both amounts are greater than zero and add up to ₹
                                            {total.toFixed(2)}.
                                        </p>
                                    )}
                                </div>
                            )}
                        </div>

                        {/* TOTAL AMOUNT BANNER */}
                        <div className="bg-[#2ab5b5] p-6 rounded-[28px] flex items-center justify-between text-white shadow-lg shadow-[#2ab5b5]/20 animate-in slide-in-from-bottom-2">
                            <span className="text-sm font-black uppercase tracking-[0.2em]">Total amount</span>
                            <span className="text-2xl font-black">₹{total.toLocaleString()}</span>
                        </div>
                    </div>

                    <div className="text-center py-4">
                        <p className="text-[10px] font-black text-slate-300 uppercase tracking-[0.2em]">Powered by Medoho</p>
                    </div>
                </div>

                <div className="p-8 border-t border-slate-100 flex items-center justify-end gap-6 bg-slate-50/50">
                    <button onClick={onClose} className="text-slate-500 font-black text-[11px] uppercase tracking-widest hover:text-slate-700">Back</button>
                    <button
                        type="button"
                        onClick={() => {
                            if (total === 0) return;
                            if (invoiceData.paymentMode === 'Split' && !splitValid) {
                                window.alert(
                                    'Split payment: enter part 1 so part 1 + part 2 equals the invoice total and both are greater than zero.'
                                );
                                return;
                            }
                            const splitPayments =
                                invoiceData.paymentMode === 'Split'
                                    ? [
                                        { mode: invoiceData.splitFirstMode, amount: splitFirstNum },
                                        { mode: invoiceData.splitSecondMode, amount: splitSecondNum }
                                    ]
                                    : undefined;
                            onSave({
                                id: `INV-${Date.now().toString().slice(-6)}`,
                                title: invoiceData.items[0]?.desc || 'Clinical Invoice',
                                date: new Date().toISOString(),
                                total,
                                items: invoiceData.items.map((i) => ({
                                    desc: `${i.type}: ${i.desc}`,
                                    price: i.price
                                })),
                                status: 'Paid',
                                paymentMode: invoiceData.paymentMode,
                                doctorName: invoiceData.doctorName,
                                hospitalName: invoiceData.hospitalName,
                                address: invoiceData.hospitalAddress,
                                hospitalAddress: invoiceData.hospitalAddress,
                                patientAddress: invoiceData.patientAddress,
                                phone: invoiceData.phone,
                                ...(splitPayments ? { splitPayments } : {})
                            });
                            onClose();
                        }}
                        disabled={invoiceData.paymentMode === 'Split' && !splitValid}
                        className="bg-[#2ab5b5] disabled:opacity-50 disabled:pointer-events-none text-white px-10 py-5 rounded-[24px] font-black text-[12px] uppercase tracking-widest shadow-xl shadow-[#2ab5b5]/30 hover:scale-105 active:scale-95 transition-all flex items-center gap-3"
                    >
                        <Check size={18} /> Generate Invoice
                    </button>
                </div>
            </div>
        </div>
    );
};

const FollowUpCard = ({ followup, onView }) => (
    <div className="bg-slate-50 border border-slate-100 rounded-[32px] p-4 sm:p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4 group hover:border-indigo-100 hover:bg-white hover:shadow-lg hover:shadow-indigo-500/5 transition-all duration-300">
        <div className="flex items-center gap-4 sm:gap-6 min-w-0">
            <div className="w-14 h-14 sm:w-16 sm:h-16 bg-white rounded-2xl flex items-center justify-center border border-slate-100 shadow-sm text-indigo-600 shrink-0 group-hover:scale-110 transition-transform">
                {followup.type === 'Video Consultation' ? <Video size={24} /> : <User size={24} />}
            </div>
            <div className="min-w-0">
                <h4 className="font-black text-slate-900 text-sm sm:text-base truncate">{followup.reason || 'Regular Follow-up'}</h4>
                <div className="flex flex-wrap items-center gap-2 sm:gap-3 mt-1.5 font-bold tracking-tight">
                    <span className="flex items-center gap-1.5 text-xs text-indigo-600">
                        <Calendar size={14} />
                        {new Date(followup.date).toLocaleDateString('en-GB', { day: 'numeric', month: 'short' })}
                    </span>
                    <span className="text-slate-200 hidden sm:inline">|</span>
                    <span className="flex items-center gap-1.5 text-xs text-slate-500">
                        <Clock size={14} /> {followup.time}
                    </span>
                    <span className="text-slate-200 hidden sm:inline">|</span>
                    <span className="text-[10px] text-slate-400 uppercase tracking-widest bg-slate-100 px-2 py-0.5 rounded-md">{followup.type}</span>
                </div>
            </div>
        </div>
        {onView && (
            <button
                type="button"
                onClick={() => onView(followup)}
                className="bg-white border-2 border-slate-100 text-[#1a6b8a] font-black text-[11px] uppercase tracking-widest px-6 sm:px-8 py-2.5 rounded-xl hover:border-[#1a6b8a] hover:shadow-md transition-all active:scale-95 shrink-0 self-end sm:self-auto"
            >
                VIEW
            </button>
        )}
    </div>
);

const FollowUpDetailsModal = ({ followUp, onClose }) => {
    if (!followUp) return null;
    return (
        <div className="fixed inset-0 z-[200] bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-4">
            <div className="bg-white w-full max-w-[440px] rounded-[32px] shadow-2xl flex flex-col overflow-hidden animate-in zoom-in-95 duration-300">
                <div className="bg-indigo-600 p-6 text-white flex justify-between items-start gap-3">
                    <div className="min-w-0">
                        <div className="flex items-center gap-2 font-black text-lg tracking-tight">
                            <Calendar size={20} />
                            Follow-up details
                        </div>
                        <p className="text-xs sm:text-sm uppercase tracking-[0.12em] font-black text-indigo-100 mt-1.5 leading-snug">
                            {new Date(followUp.date).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' })} · {followUp.time}
                        </p>
                    </div>
                    <button type="button" onClick={onClose} className="w-8 h-8 rounded-full bg-white/20 flex items-center justify-center hover:bg-white/30 shrink-0">
                        <X size={14} />
                    </button>
                </div>
                <div className="p-6 space-y-5">
                    <div>
                        <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-1">Consultation type</p>
                        <p className="text-sm font-black text-slate-800">{followUp.type || '—'}</p>
                    </div>
                    <div>
                        <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-1">Reason / notes</p>
                        <p className="text-sm font-bold text-slate-700 leading-relaxed">{followUp.reason || 'Regular follow-up'}</p>
                    </div>
                </div>
                <div className="p-6 pt-0">
                    <button
                        type="button"
                        onClick={onClose}
                        className="w-full py-4 rounded-2xl border-2 border-slate-100 font-black text-[#1E293B] text-[11px] uppercase tracking-widest hover:bg-slate-50 transition-colors"
                    >
                        Close
                    </button>
                </div>
            </div>
        </div>
    );
};

const ReferralDetailsModal = ({ referral, patientName, patientId, onClose }) => {
    if (!referral) return null;
    return (
        <div className="fixed inset-0 z-[200] bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-4">
            <div className="relative w-full max-w-3xl max-h-[92vh] overflow-hidden rounded-[28px] shadow-2xl border border-[#E2E8F0] flex flex-col bg-white">
                <div className="bg-gradient-to-r from-[#2ab5b5] to-[#1a6b8a] px-6 py-5 flex items-start justify-between gap-4 shrink-0">
                    <div className="min-w-0">
                        <p className="text-[10px] font-black uppercase tracking-[0.2em] text-cyan-100">Referral Preview</p>
                        <h3 className="text-white text-xl font-black leading-tight mt-1">
                            {referral.id || 'Referral Details'}
                        </h3>
                        <p className="text-cyan-100 text-xs font-bold mt-1.5">
                            {patientName || referral.patientName || '-'} · ID: {patientId || '-'}
                        </p>
                        <p className="mt-2 inline-flex max-w-full items-center rounded-lg bg-white/15 px-2.5 py-1 text-[10px] font-black text-cyan-50">
                            <span className="truncate">
                                {referral.referringDoctor || '-'} {'->'} {patientName || referral.patientName || '-'} {'->'} {referral.doctorName || '-'}
                            </span>
                        </p>
                    </div>
                    <button
                        type="button"
                        onClick={onClose}
                        className="h-9 w-9 rounded-xl bg-white/15 text-white hover:bg-white/25 flex items-center justify-center"
                        aria-label="Close referral preview"
                    >
                        <X size={18} />
                    </button>
                </div>

                <div className="p-5 sm:p-6 overflow-y-auto space-y-4">
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        <div className="rounded-2xl border border-[#E2E8F0] bg-[#F8FAFC] p-4">
                            <p className="text-[10px] font-black uppercase tracking-widest text-[#94A3B8] mb-1.5">Referral Date</p>
                            <p className="text-sm font-black text-[#1E293B]">
                                {referral.date ? new Date(referral.date).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' }) : '-'}
                            </p>
                        </div>
                        <div className="rounded-2xl border border-[#E2E8F0] bg-[#F8FAFC] p-4">
                            <p className="text-[10px] font-black uppercase tracking-widest text-[#94A3B8] mb-1.5">Specialization</p>
                            <p className="text-sm font-black text-[#1E293B]">{referral.specialization || '-'}</p>
                        </div>
                    </div>

                    <div className="rounded-2xl border border-[#E2E8F0] bg-[#F8FAFC] p-4">
                        <p className="text-[10px] font-black uppercase tracking-widest text-[#94A3B8] mb-1.5">From / To</p>
                        <p className="text-sm font-bold text-[#1E293B] leading-relaxed">
                            {referral.referringDoctor || '-'} {'->'} {referral.doctorName || '-'}
                        </p>
                    </div>

                    <div className="rounded-2xl border border-[#E2E8F0] bg-[#F8FAFC] p-4">
                        <p className="text-[10px] font-black uppercase tracking-widest text-[#94A3B8] mb-1.5">Referral Reason</p>
                        <p className="text-sm font-medium text-[#334155] leading-relaxed">{referral.reason || 'No reason provided.'}</p>
                    </div>
                </div>
            </div>
        </div>
    );
};

const AddFollowUpModal = ({ isOpen, onClose, onSave, patientName }) => {
    const timeSlots = Array.from({ length: 24 * 4 }, (_, i) => {
        const hour = String(Math.floor(i / 4)).padStart(2, '0');
        const minute = String((i % 4) * 15).padStart(2, '0');
        return `${hour}:${minute}`;
    });
    const now = new Date();
    const roundedMinutes = Math.floor(now.getMinutes() / 15) * 15;
    const defaultTime = `${String(now.getHours()).padStart(2, '0')}:${String(roundedMinutes).padStart(2, '0')}`;

    const [formData, setFormData] = useState({
        date: new Date().toISOString().split('T')[0],
        time: defaultTime,
        type: 'In Person',
        reason: ''
    });

    if (!isOpen) return null;

    return (
        <div className="fixed inset-0 z-[200] bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-4">
            <div className="bg-white w-full max-w-[500px] rounded-[48px] shadow-2xl flex flex-col overflow-hidden animate-in zoom-in-95 duration-300">
                <div className="p-8 border-b border-slate-100 flex items-center justify-between bg-slate-50/50">
                    <div className="flex items-center gap-4">
                        <div className="w-12 h-12 bg-indigo-600 text-white rounded-2xl flex items-center justify-center">
                            <Calendar size={24} />
                        </div>
                        <div>
                            <h3 className="text-xl font-black text-slate-900">Schedule Follow-up</h3>
                            <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest">{patientName} • New Appointment</p>
                        </div>
                    </div>
                    <button onClick={onClose} className="p-2 text-slate-400 hover:text-rose-500 transition-colors">
                        <X size={24} />
                    </button>
                </div>

                <div className="p-10 space-y-8">
                    <div className="grid grid-cols-2 gap-4">
                        <div className="space-y-2">
                            <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Schedule Date</label>
                            <input type="date" value={formData.date} onChange={e => setFormData({ ...formData, date: e.target.value })} className="w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-3 text-sm font-bold outline-none focus:border-indigo-500" />
                        </div>
                        <div className="space-y-2">
                            <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Time</label>
                            <select
                                value={formData.time}
                                onChange={e => setFormData({ ...formData, time: e.target.value })}
                                className="w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-3 text-sm font-bold outline-none focus:border-indigo-500"
                            >
                                {timeSlots.map((slot) => (
                                    <option key={slot} value={slot}>
                                        {slot}
                                    </option>
                                ))}
                            </select>
                        </div>
                    </div>

                    <div className="space-y-3">
                        <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Consultation Mode</label>
                        <div className="flex p-1.5 bg-slate-100 rounded-2xl gap-2">
                            {['In Person', 'Video Consultation'].map((type) => (
                                <button
                                    key={type}
                                    onClick={() => setFormData({ ...formData, type })}
                                    className={`flex-1 py-3.5 rounded-xl text-[11px] font-black uppercase tracking-widest transition-all duration-300 ${formData.type === type ? 'bg-white text-indigo-600 shadow-sm' : 'text-slate-400 hover:text-slate-600'}`}
                                >
                                    {type}
                                </button>
                            ))}
                        </div>
                    </div>

                    <div className="space-y-2">
                        <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Reason for Follow-up</label>
                        <textarea
                            rows={3}
                            value={formData.reason}
                            onChange={e => setFormData({ ...formData, reason: e.target.value })}
                            className="w-full bg-slate-50 border border-slate-200 rounded-2xl p-4 text-sm font-medium outline-none focus:border-indigo-500 resize-none"
                            placeholder="Enter follow-up reason or notes..."
                        />
                    </div>
                </div>

                <div className="p-8 border-t border-slate-100 flex items-center justify-end gap-3 bg-slate-50/50">
                    <button onClick={onClose} className="px-6 py-3 text-slate-500 font-bold text-[11px] uppercase tracking-widest">Cancel</button>
                    <button
                        onClick={() => {
                            onSave({ ...formData, id: `SCH-${Date.now()}`, status: 'Scheduled' });
                            onClose();
                        }}
                        className="bg-indigo-600 text-white px-8 py-3 rounded-2xl font-black text-[11px] uppercase tracking-widest shadow-xl shadow-indigo-600/20 hover:scale-[1.02] active:scale-95 transition-all"
                    >
                        Schedule Follow-up
                    </button>
                </div>
            </div>
        </div>
    );
};

const FollowUpForm = ({ data, onUpdate }) => {
    return (
        <div className="space-y-8">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                <div className="space-y-3">
                    <label className="text-[11px] font-black text-slate-400 uppercase tracking-widest mb-1.5 block">Next Visit Date</label>
                    <input
                        type="date"
                        value={data?.date || ''}
                        onChange={(e) => onUpdate({ ...data, date: e.target.value })}
                        className="w-full bg-[#F8FAFC] border border-[#E2E8F0] rounded-2xl py-4 px-6 text-sm font-bold text-[#1E293B] outline-none"
                    />
                </div>
                <div className="space-y-3">
                    <label className="text-[11px] font-black text-slate-400 uppercase tracking-widest mb-1.5 block">Session Mode</label>
                    <div className="flex gap-4">
                        <button className="flex-1 bg-white border-2 border-slate-100 rounded-2xl py-3 font-black text-[10px] uppercase tracking-widest text-slate-400 hover:border-brand-start hover:text-brand-start transition-all">Physical</button>
                        <button className="flex-1 bg-white border-2 border-slate-100 rounded-2xl py-3 font-black text-[10px] uppercase tracking-widest text-slate-400 hover:border-brand-start hover:text-brand-start transition-all">Tele-Consult</button>
                    </div>
                </div>
            </div>
            <div className="space-y-6">
                <div className="space-y-3">
                    <label className="text-[11px] font-black text-slate-400 uppercase tracking-widest mb-1.5 block">Reason for Next Follow-up</label>
                    <input
                        placeholder="E.g. Review lab results, post-op check, routine monitoring..."
                        value={data?.reason || ''}
                        onChange={(e) => onUpdate({ ...data, reason: e.target.value })}
                        className="w-full bg-[#F8FAFC] border border-[#E2E8F0] rounded-2xl py-4 px-6 text-sm font-bold text-[#1E293B] outline-none"
                    />
                </div>
                <div className="space-y-3">
                    <label className="text-[11px] font-black text-slate-400 uppercase tracking-widest mb-1.5 block">Special Instructions / Advice</label>
                    <textarea
                        rows={4}
                        value={data?.advice || ''}
                        onChange={(e) => onUpdate({ ...data, advice: e.target.value })}
                        placeholder="E.g. Fasting required for blood work, continue current meds..."
                        className="w-full bg-[#F8FAFC] border border-[#E2E8F0] rounded-2xl p-6 text-sm font-bold text-[#1E293B] outline-none placeholder:text-slate-300 shadow-inner resize-none font-medium italic"
                    />
                </div>
            </div>
        </div>
    );
};

export default PatientProfilePage;
