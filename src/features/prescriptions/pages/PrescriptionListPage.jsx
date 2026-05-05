import React, { useState, useEffect, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import {
    Search, FileText, Download, Eye,
    User, Calendar, Pill,
    ClipboardList, X, CheckCircle2, AlertTriangle, Ban
} from 'lucide-react';
import ExcelJS from 'exceljs';

import { getPrescriptionList, updatePrescription } from '../mockPrescriptionStore';
import { isDateInExportRange, exportRangeLabel } from '../../../utils/exportDateRange';
import { downloadPrescriptionPdf } from '../../../utils/prescriptionPdf';
import { formatDateDisplay } from '../../../utils/dateDisplay';
import { getInventoryMetaByName } from '../../pharma/mockInventoryStore';
import { getMedicines } from '../../pharma/mockPharmaStore';
import { getPatientById } from '../../patients/mockPatientStore';

function resolvePrescriptionDepartment(rx) {
    const direct = rx?.department != null ? String(rx.department).trim() : '';
    if (direct) return direct;
    const p = rx?.patientId ? getPatientById(rx.patientId) : null;
    if (!p) return '';
    const fromPatient = [p.department, p.dept, p.doctorSpeciality, p.doctorSpecialization]
        .map((v) => (v != null ? String(v).trim() : ''))
        .find(Boolean);
    return fromPatient || '';
}

function prescriptionMatchesQuery(rx, raw) {
    const q = raw.trim().toLowerCase();
    if (!q) return true;
    const parts = [
        rx.id,
        rx.patientId,
        rx.patientName,
        rx.doctorName,
        rx.department,
        rx.diagnosis,
        rx.advice,
        rx.date,
        rx.followUpDate,
        ...(rx.tests || []),
        ...(rx.medicines || []).flatMap((m) =>
            [m.name, m.dose, m.duration, m.instruction].filter(Boolean)
        )
    ]
        .filter(Boolean)
        .join(' ')
        .toLowerCase();
    return parts.includes(q);
}

const getStatusBadgeClass = (status) => {
    const s = String(status || 'Pending');
    if (s === 'Completed') return 'bg-emerald-100 text-emerald-800 border-emerald-200';
    if (s === 'Partially Completed') return 'bg-amber-100 text-amber-800 border-amber-200';
    if (s === 'Rejected') return 'bg-rose-100 text-rose-800 border-rose-200';
    return 'bg-slate-100 text-slate-700 border-slate-200';
};

function getRequiredQuantity(medicine) {
    const explicit = Number(medicine?.requiredQty || 0);
    if (explicit > 0) return explicit;
    const dose = String(medicine?.dose || '');
    const nums = dose.match(/\d+/g)?.map(Number).filter((n) => Number.isFinite(n)) || [];
    if (nums.length === 0) return 1;
    const sum = nums.reduce((a, b) => a + b, 0);
    return sum > 0 ? sum : 1;
}

function getPrescribedCourseQuantity(medicine) {
    const explicit = Number(medicine?.requiredQty || medicine?.quantity || medicine?.qty || 0);
    if (explicit > 0) return explicit;

    const durationText = String(medicine?.duration || '');
    const daysMatch = durationText.match(/(\d+)/);
    const days = daysMatch ? Number(daysMatch[1]) : 0;

    const doseText = String(medicine?.dose || '').trim().toLowerCase();
    const scheduleNums = doseText.match(/\d+/g)?.map(Number).filter((n) => Number.isFinite(n)) || [];
    if (days > 0 && scheduleNums.length > 0) {
        const perDay = scheduleNums.reduce((a, b) => a + b, 0);
        if (perDay > 0) return perDay * days;
    }

    if (days > 0 && /(twice|2\s*times|bd|b\.d)/i.test(doseText)) return 2 * days;
    if (days > 0 && /(thrice|3\s*times|tds|t\.d\.s)/i.test(doseText)) return 3 * days;
    if (days > 0 && /(once|od|o\.d|daily)/i.test(doseText)) return days;

    return getRequiredQuantity(medicine);
}

const PrescriptionPreviewModal = ({
    rx,
    onClose,
    getAvailability,
    onFullDispense,
    onOpenPartial,
    onOpenReject,
}) => {
    if (!rx) return null;
    const meds = rx.medicines || [];
    const allAvailable = meds.length > 0 && meds.every((m, idx) => getAvailability(m, idx).available >= getAvailability(m, idx).required);
    const anyAvailable = meds.some((m, idx) => getAvailability(m, idx).available > 0);

    return (
        <div className="fixed inset-0 z-[200] bg-slate-900/50 backdrop-blur-[2px] flex items-center justify-center p-3 sm:p-6">
            <div
                className="bg-white w-full max-w-2xl max-h-[92vh] rounded-2xl shadow-2xl shadow-slate-900/10 flex flex-col overflow-hidden border border-slate-200/80 animate-in zoom-in-95 duration-200"
                role="dialog"
                aria-modal="true"
                aria-labelledby="rx-preview-title"
            >
                <div className="bg-[#1a9499] text-white px-4 sm:px-6 py-4 sm:py-5 shrink-0 relative pr-11 sm:pr-12">
                    <button
                        type="button"
                        onClick={onClose}
                        className="absolute top-4 right-4 w-9 h-9 rounded-lg bg-white/15 flex items-center justify-center hover:bg-white/25 transition-colors"
                        aria-label="Close"
                    >
                        <X size={18} />
                    </button>
                    <div className="flex flex-col sm:flex-row sm:justify-between sm:items-start gap-4 sm:gap-3">
                        <div>
                            <h3 className="text-2xl sm:text-3xl font-black tracking-tight">Medoho</h3>
                            <p className="text-sm font-bold text-white/90 mt-2">Medoho Health Clinic</p>
                            <p className="text-xs text-white/65 mt-1">123 Wellness Avenue</p>
                            <p className="text-xs text-white/65">+91 1800-000-000</p>
                        </div>
                        <div className="text-left sm:text-right sm:pl-4 flex flex-col gap-2 sm:items-end">
                            <div>
                                <h2 id="rx-preview-title" className="text-2xl font-black tracking-tight">
                                    PRESCRIPTION
                                </h2>
                                <p className="text-sm font-bold text-white/85 mt-1 tabular-nums">{rx.id}</p>
                            </div>
                            <span
                                className={`inline-flex items-center px-2.5 py-1 rounded-md border text-[11px] font-black uppercase tracking-wider w-fit ${getStatusBadgeClass(rx.status)}`}
                            >
                                Status: {rx.status || 'Pending'}
                            </span>
                        </div>
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 sm:gap-3 mt-5 pt-4 border-t border-white/20">
                        <div>
                            <p className="text-[10px] font-black uppercase tracking-widest text-white/60">Prescription date</p>
                            <p className="font-bold text-sm mt-1.5">{formatDateDisplay(rx.date) || '—'}</p>
                        </div>
                        <div>
                            <p className="text-[10px] font-black uppercase tracking-widest text-white/60">Attending doctor</p>
                            <p className="font-bold text-sm mt-1.5">{(rx.doctorName || '').trim() || '—'}</p>
                        </div>
                        <div className="min-w-0">
                            <p className="text-[10px] font-black uppercase tracking-widest text-white/60">Department</p>
                            <p className="font-bold text-sm mt-1.5">
                                {resolvePrescriptionDepartment(rx) || '—'}
                            </p>
                        </div>
                    </div>
                </div>

                <div className="p-5 sm:p-6 overflow-y-auto space-y-5 flex-1 min-h-0">
                    <div className="flex items-center flex-wrap gap-x-3 gap-y-1 text-sm font-bold text-[#64748B]">
                        <span className="inline-flex items-center gap-2">
                            <User size={16} className="text-[#1a9499]" />
                            {rx.patientName || '—'}
                            {rx.patientId && <span className="text-[#94A3B8] font-bold">· {rx.patientId}</span>}
                        </span>
                    </div>

                    <div>
                        <p className="text-[10px] font-black text-[#94A3B8] uppercase tracking-widest mb-2">Diagnosis</p>
                        <p className="text-sm font-bold text-[#1E293B] leading-relaxed">{rx.diagnosis || '—'}</p>
                    </div>

                    <div>
                        <p className="text-[10px] font-black text-[#94A3B8] uppercase tracking-widest mb-3 flex items-center gap-2">
                            <Pill size={14} /> Medicines
                        </p>
                        <div className="space-y-2">
                            {(rx.medicines || []).length === 0 ? (
                                <p className="text-sm text-slate-400 italic">No medicines listed.</p>
                            ) : (
                                (rx.medicines || []).map((m, idx) => {
                                    const info = getAvailability(m, idx);
                                    const prescribedQtyRaw = Number(getPrescribedCourseQuantity(m) || 0);
                                    const prescribedQty = prescribedQtyRaw > 0 ? prescribedQtyRaw : '—';
                                    const rowTone =
                                        info.available === 0
                                            ? 'bg-rose-50 border-rose-100'
                                            : info.available < info.required
                                                ? 'bg-amber-50 border-amber-100'
                                                : 'bg-emerald-50 border-emerald-100';
                                    const stockTag =
                                        info.available === 0
                                            ? 'Out of Stock'
                                            : info.available < info.required
                                                ? 'Low Stock'
                                                : 'Available';
                                    const stockClass =
                                        info.available === 0
                                            ? 'text-rose-700'
                                            : info.available < info.required
                                                ? 'text-amber-700'
                                                : 'text-emerald-700';
                                    return (
                                    <div
                                        key={`${rx.id}-med-${idx}`}
                                        className={`${rowTone} border rounded-xl p-2.5 sm:p-3 text-left`}
                                    >
                                        <div className="mb-2 min-w-0">
                                            <p className="font-black text-[#1E293B] text-xs leading-snug break-words">
                                                <span className="text-[#64748B] font-bold tabular-nums">{idx + 1}.</span>{' '}
                                                {m.name || '—'}
                                            </p>
                                            <div className="mt-1.5 flex flex-wrap items-center justify-end gap-1.5">
                                                <div className="inline-flex min-w-0 max-w-full items-center gap-1.5 rounded-md border border-white/80 bg-white/70 px-2 py-1">
                                                    <span className="shrink-0 text-[8px] font-black uppercase tracking-wide text-[#94A3B8]">
                                                        Instruction
                                                    </span>
                                                    <span className="min-w-0 truncate text-[11px] font-semibold text-[#64748B] sm:max-w-[220px]">
                                                        {m.instruction && String(m.instruction).trim() ? m.instruction : '—'}
                                                    </span>
                                                </div>
                                                <span className={`inline-flex shrink-0 items-center px-1.5 py-0.5 rounded border text-[9px] font-black uppercase tracking-wide ${stockClass.replace('text-', 'border-').replace('700', '200')} ${stockClass.replace('700', '800')} bg-white/80`}>
                                                    {stockTag}
                                                </span>
                                            </div>
                                        </div>

                                        <div className="grid grid-cols-2 sm:grid-cols-5 gap-1.5 text-[10px]">
                                            <div className="bg-white/70 rounded-md border border-white/80 px-1.5 py-1">
                                                <p className="text-[#94A3B8] font-black uppercase text-[8px] tracking-wide mb-px">Dose</p>
                                                <p className="font-bold text-[#475569] leading-tight">{m.dose || '—'}</p>
                                            </div>
                                            <div className="bg-white/70 rounded-md border border-white/80 px-1.5 py-1">
                                                <p className="text-[#94A3B8] font-black uppercase text-[8px] tracking-wide mb-px">Duration</p>
                                                <p className="font-bold text-[#475569] leading-tight">{m.duration || '—'}</p>
                                            </div>
                                            <div className="bg-white/70 rounded-md border border-white/80 px-1.5 py-1">
                                                <p className="text-[#94A3B8] font-black uppercase text-[8px] tracking-wide mb-px">Qty</p>
                                                <p className="font-bold text-[#475569] leading-tight tabular-nums">{prescribedQty}</p>
                                            </div>
                                            <div className="bg-white/70 rounded-md border border-white/80 px-1.5 py-1">
                                                <p className="text-[#94A3B8] font-black uppercase text-[8px] tracking-wide mb-px">Available</p>
                                                <p className="font-bold text-[#475569] leading-tight tabular-nums">{info.available}</p>
                                            </div>
                                            <div className="bg-white/70 rounded-md border border-white/80 px-1.5 py-1 col-span-2 sm:col-span-1">
                                                <p className="text-[#94A3B8] font-black uppercase text-[8px] tracking-wide mb-px">Rack</p>
                                                <p className="font-bold text-[#475569] leading-tight">{info.rack || '—'}</p>
                                            </div>
                                        </div>
                                    </div>
                                );
                                })
                            )}
                        </div>
                    </div>

                    {(rx.tests || []).filter(Boolean).length > 0 && (
                        <div>
                            <p className="text-[10px] font-black text-[#94A3B8] uppercase tracking-widest mb-2">Tests</p>
                            <p className="text-sm font-bold text-[#1E293B]">
                                {(rx.tests || []).filter(Boolean).join(', ')}
                            </p>
                        </div>
                    )}

                    <div className="bg-amber-50/80 border border-amber-100 rounded-2xl p-4">
                        <p className="text-[10px] font-black text-amber-800/80 uppercase tracking-widest mb-2">
                            Doctor notes / Advice
                        </p>
                        <p className="text-sm font-medium text-[#78350f] leading-relaxed whitespace-pre-wrap">
                            {rx.advice && String(rx.advice).trim() ? rx.advice : '—'}
                        </p>
                    </div>

                    {rx.followUpDate && (
                        <div className="flex items-center gap-2 text-xs font-bold text-[#64748B]">
                            <Calendar size={14} />
                            Follow-up: {formatDateDisplay(rx.followUpDate) || rx.followUpDate}
                        </div>
                    )}
                </div>

                <div className="p-3 sm:p-4 border-t border-slate-200/80 flex flex-col gap-2.5 bg-gradient-to-b from-slate-50 to-white shrink-0">
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                        <button
                            type="button"
                            disabled={!allAvailable}
                            onClick={() => onFullDispense(rx)}
                            className="py-2.5 px-2.5 rounded-xl font-black text-[10px] uppercase tracking-wider bg-emerald-600 text-white shadow-sm shadow-emerald-700/20 hover:bg-emerald-700 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                        >
                            Dispense & Bill
                        </button>
                        <button
                            type="button"
                            disabled={!anyAvailable}
                            onClick={() => onOpenPartial(rx)}
                            className="py-2.5 px-2.5 rounded-xl font-black text-[10px] uppercase tracking-wider bg-amber-500 text-white shadow-sm shadow-amber-700/20 hover:bg-amber-600 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                        >
                            Partial Dispense
                        </button>
                        <button
                            type="button"
                            onClick={() => onOpenReject(rx)}
                            className="py-2.5 px-2.5 rounded-xl font-black text-[10px] uppercase tracking-wider bg-rose-600 text-white shadow-sm shadow-rose-700/20 hover:bg-rose-700 transition-colors"
                        >
                            Reject Prescription
                        </button>
                    </div>
                    <div className="flex gap-2">
                    <button
                        type="button"
                        onClick={() => downloadPrescriptionPdf(rx)}
                        className="flex-1 py-2.5 px-2.5 bg-[#1a9499] text-white rounded-xl font-black text-[10px] uppercase tracking-wider flex items-center justify-center gap-1.5 shadow-sm shadow-cyan-800/20 hover:bg-[#167f84] transition-colors"
                    >
                        <Download size={14} /> Download
                    </button>
                    <button
                        type="button"
                        onClick={onClose}
                        className="flex-1 py-2.5 px-2.5 border border-slate-300 text-[#1E293B] bg-white rounded-xl font-black text-[10px] uppercase tracking-wider hover:bg-slate-50 transition-colors"
                    >
                        Close
                    </button>
                    </div>
                </div>
            </div>
        </div>
    );
};

const PrescriptionListPage = () => {
    const navigate = useNavigate();
    const [prescriptions, setPrescriptions] = useState([]);
    const [, setInventoryVersion] = useState(0);
    const [searchTerm, setSearchTerm] = useState('');
    const [previewRx, setPreviewRx] = useState(null);
    const [downloadPeriod, setDownloadPeriod] = useState('1m');
    const [downloadFrom, setDownloadFrom] = useState('');
    const [downloadTo, setDownloadTo] = useState('');
    const [showDownloadModal, setShowDownloadModal] = useState(false);
    const [partialRx, setPartialRx] = useState(null);
    const [partialMap, setPartialMap] = useState({});
    const [rejectRx, setRejectRx] = useState(null);
    const [rejectReason, setRejectReason] = useState('Out of stock');
    const [rejectOther, setRejectOther] = useState('');

    useEffect(() => {
        const load = () => setPrescriptions(getPrescriptionList());
        load();
        const onChanged = () => load();
        const onStorage = (e) => {
            if (e.key === 'medoho_mock_prescriptions') load();
        };
        window.addEventListener('medoho-prescriptions-changed', onChanged);
        window.addEventListener('storage', onStorage);
        return () => {
            window.removeEventListener('medoho-prescriptions-changed', onChanged);
            window.removeEventListener('storage', onStorage);
        };
    }, []);

    useEffect(() => {
        const bumpInventory = () => setInventoryVersion((v) => v + 1);
        const onStorage = (e) => {
            if (e.key === 'medoho_pharma_inventory' || e.key === 'medoho_pharma_store') bumpInventory();
        };
        window.addEventListener('medoho-inventory-changed', bumpInventory);
        window.addEventListener('medoho-pharma-store-changed', bumpInventory);
        window.addEventListener('storage', onStorage);
        return () => {
            window.removeEventListener('medoho-inventory-changed', bumpInventory);
            window.removeEventListener('medoho-pharma-store-changed', bumpInventory);
            window.removeEventListener('storage', onStorage);
        };
    }, []);

    const filteredPrescriptions = useMemo(
        () => prescriptions.filter((rx) => prescriptionMatchesQuery(rx, searchTerm)),
        [prescriptions, searchTerm]
    );

    const getAvailability = (medicine) => {
        const required = getPrescribedCourseQuantity(medicine);
        const med = getMedicines().find(
            (x) => String(x.name || '').trim().toLowerCase() === String(medicine?.name || '').trim().toLowerCase()
        );
        if (med) {
            return {
                required,
                available: Number(med.availableStock || 0),
                rack: String(med.rack || ''),
            };
        }
        const meta = getInventoryMetaByName(medicine?.name);
        return { required, available: meta.stock, rack: meta.rack };
    };

    const refreshPreviewPrescription = (prescriptionId) => {
        const latest = getPrescriptionList().find((p) => p.id === prescriptionId) || null;
        setPreviewRx(latest);
    };

    const handleFullDispense = (rx) => {
        const catalog = getMedicines();
        const items = (rx.medicines || []).map((m) => {
            const required = getAvailability(m).required;
            const db = catalog.find(
                (x) => String(x.name || '').trim().toLowerCase() === String(m.name || '').trim().toLowerCase()
            );
            return {
                name: m.name,
                qty: required,
                price: db ? Number(db.sellingPrice) : 0,
                medicineId: db?.id ?? null,
                type: 'medicine',
            };
        });
        const canProceed = items.every((it) => {
            const db = catalog.find(
                (x) => String(x.name || '').trim().toLowerCase() === String(it.name || '').trim().toLowerCase()
            );
            return db && Number(db.availableStock || 0) >= Number(it.qty || 0);
        });
        if (!canProceed) {
            alert('Cannot full dispense. Some medicines are out of stock, below required quantity, or missing from the pharmacy catalog.');
            return;
        }
        navigate('/pharma/pos', {
            state: {
                mode: 'full',
                prescriptionId: rx.id,
                patientId: rx.patientId || '',
                patientName: rx.patientName,
                patientPhone: rx.patientPhone || (getPatientById(rx.patientId || '')?.phone || ''),
                doctorName: rx.doctorName,
                department: resolvePrescriptionDepartment(rx) || rx.department || '',
                items,
            },
        });
    };

    const openPartialDispense = (rx) => {
        const base = {};
        (rx.medicines || []).forEach((m, idx) => {
            const info = getAvailability(m);
            const suggested = Math.min(info.required, info.available);
            base[idx] = {
                selected: suggested > 0,
                qty: suggested
            };
        });
        setPartialMap(base);
        setPartialRx(rx);
    };

    const confirmPartialDispense = () => {
        if (!partialRx) return;
        const catalog = getMedicines();
        const selectedItems = (partialRx.medicines || [])
            .map((m, idx) => ({ m, idx, state: partialMap[idx] }))
            .filter((x) => x.state?.selected && Number(x.state.qty || 0) > 0)
            .map((x) => {
                const qty = Number(x.state.qty || 0);
                const db = catalog.find(
                    (row) => String(row.name || '').trim().toLowerCase() === String(x.m.name || '').trim().toLowerCase()
                );
                return {
                    name: x.m.name,
                    qty,
                    price: db ? Number(db.sellingPrice) : 0,
                    medicineId: db?.id ?? null,
                    type: 'medicine',
                };
            });

        if (selectedItems.length === 0) {
            alert('Please select at least one medicine to dispense.');
            return;
        }
        const canProceed = selectedItems.every((it) => {
            const db = catalog.find(
                (x) => String(x.name || '').trim().toLowerCase() === String(it.name || '').trim().toLowerCase()
            );
            return db && Number(db.availableStock || 0) >= Number(it.qty || 0);
        });
        if (!canProceed) {
            alert('Selected quantities exceed available stock for one or more medicines.');
            return;
        }
        setPartialRx(null);
        navigate('/pharma/pos', {
            state: {
                mode: 'partial',
                prescriptionId: partialRx.id,
                patientId: partialRx.patientId || '',
                patientName: partialRx.patientName,
                patientPhone: partialRx.patientPhone || (getPatientById(partialRx.patientId || '')?.phone || ''),
                doctorName: partialRx.doctorName,
                department: resolvePrescriptionDepartment(partialRx) || partialRx.department || '',
                items: selectedItems,
            },
        });
    };

    const openRejectPrescription = (rx) => {
        setRejectReason('Out of stock');
        setRejectOther('');
        setRejectRx(rx);
    };

    const confirmRejectPrescription = () => {
        if (!rejectRx) return;
        const reason = rejectReason === 'Other' ? (rejectOther.trim() || 'Other') : rejectReason;
        updatePrescription(rejectRx.id, {
            status: 'Rejected',
            rejectedAt: new Date().toISOString(),
            rejectionReason: reason
        });
        refreshPreviewPrescription(rejectRx.id);
        setRejectRx(null);
    };

    const exportToExcel = async () => {
        const workbook = new ExcelJS.Workbook();
        const worksheet = workbook.addWorksheet('Prescriptions');

        worksheet.columns = [
            { header: 'Rx ID', key: 'id', width: 14 },
            { header: 'Date', key: 'date', width: 14 },
            { header: 'Patient ID', key: 'patientId', width: 14 },
            { header: 'Patient Name', key: 'patientName', width: 24 },
            { header: 'Doctor Name', key: 'doctorName', width: 24 },
            { header: 'Diagnosis', key: 'diagnosis', width: 40 },
            { header: 'Medicines', key: 'medicines', width: 60 },
            { header: 'Tests', key: 'tests', width: 30 },
            { header: 'Doctor Notes / Advice', key: 'advice', width: 50 },
            { header: 'Follow-up Date', key: 'followUpDate', width: 16 }
        ];

        const rows = filteredPrescriptions
            .filter((rx) => {
                const preset =
                    downloadPeriod === 'custom'
                        ? { value: 'custom', from: downloadFrom, to: downloadTo }
                        : downloadPeriod;
                return isDateInExportRange(rx.date, preset);
            })
            .map((rx) => {
                const medicines = (rx.medicines || [])
                    .map((m, i) =>
                        `${i + 1}. ${m.name || '—'} | Dose: ${m.dose || '—'} | Duration: ${m.duration || '—'} | Instruction: ${m.instruction || '—'}`
                    )
                    .join('\n');
                const tests = (rx.tests || []).filter(Boolean).join(', ');
                return {
                    id: rx.id || '',
                    date: formatDateDisplay(rx.date) || '',
                    patientId: rx.patientId || '',
                    patientName: rx.patientName || '',
                    doctorName: rx.doctorName || '',
                    diagnosis: rx.diagnosis || '',
                    medicines: medicines || '—',
                    tests: tests || '—',
                    advice: rx.advice || '—',
                    followUpDate: formatDateDisplay(rx.followUpDate) || '—'
                };
            });

        rows.forEach((r) => worksheet.addRow(r));
        worksheet.getRow(1).font = { bold: true };
        worksheet.getRow(1).alignment = { vertical: 'middle', horizontal: 'center' };
        worksheet.eachRow((row, rowNumber) => {
            if (rowNumber === 1) return;
            row.alignment = { vertical: 'top', wrapText: true };
        });

        const buffer = await workbook.xlsx.writeBuffer();
        const blob = new Blob([buffer], {
            type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'
        });
        const url = window.URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        const presetLabel =
            downloadPeriod === 'custom'
                ? `Custom_${downloadFrom}_to_${downloadTo}`
                : exportRangeLabel(downloadPeriod);
        a.download = `Medoho_Prescriptions_${presetLabel}_${new Date().toISOString().split('T')[0]}.xlsx`;
        a.click();
        window.URL.revokeObjectURL(url);
        setShowDownloadModal(false);
    };

    return (
        <div className="w-full min-h-[calc(100dvh-5rem)] flex flex-col bg-gradient-to-br from-slate-100 via-[#ecfdf5]/40 to-slate-100/90">
            {/* Full-width toolbar — aligns with AdminLayout header gutters (px-4 md:px-8) */}
            <div className="w-full shrink-0 border-b border-slate-200/90 bg-white/95 backdrop-blur-sm shadow-sm shadow-slate-200/30">
                <div className="w-full px-4 md:px-8 py-4 md:py-5">
                    <div className="flex flex-col xl:flex-row xl:items-center xl:justify-between gap-4 xl:gap-6">
                        <div className="min-w-0 flex-1">
                            <div className="flex flex-wrap items-center gap-2 mb-1.5">
                                <span className="px-2.5 py-0.5 bg-teal-500/12 text-teal-800 rounded-md text-[10px] font-black uppercase tracking-widest">
                                    Clinical
                                </span>
                                <span className="text-xs font-bold text-slate-400 tabular-nums">
                                    {filteredPrescriptions.length} / {prescriptions.length}
                                </span>
                            </div>
                            <h1 className="text-xl sm:text-2xl md:text-3xl font-black text-slate-900 tracking-tight">
                                Digital Prescriptions
                            </h1>
                        </div>
                        <div className="relative w-full xl:w-[min(100%,420px)] xl:shrink-0 group">
                            <Search
                                className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400 group-focus-within:text-teal-600 transition-colors pointer-events-none"
                                size={17}
                            />
                            <input
                                type="search"
                                placeholder="Search patient, Rx ID, doctor, diagnosis, medicine, notes…"
                                value={searchTerm}
                                onChange={(e) => setSearchTerm(e.target.value)}
                                className="w-full bg-slate-50 border border-slate-200 rounded-xl py-2.5 sm:py-3 pl-11 pr-4 text-sm font-medium text-slate-800 placeholder:text-slate-400 outline-none focus:bg-white focus:border-teal-500/45 focus:ring-2 focus:ring-teal-500/15 transition-all"
                            />
                        </div>
                        <button
                            type="button"
                            onClick={() => setShowDownloadModal(true)}
                            className="w-full xl:w-auto bg-white border-2 border-[#E2E8F0] text-[#64748B] hover:text-[#1E293B] hover:border-[#CBD5E1] py-3.5 px-6 rounded-2xl font-black text-sm tracking-wide flex items-center justify-center gap-2 hover:scale-[1.02] transition-all shadow-sm"
                        >
                            <Download size={14} /> Download Excel
                        </button>
                    </div>
                </div>
            </div>

            {/* List — same horizontal padding as app shell, no max-width cap */}
            <div className="w-full flex-1 px-4 md:px-8 py-4 md:py-5 pb-8 md:pb-10">
                <div className="w-full max-w-none space-y-2.5 md:space-y-3">
                    {filteredPrescriptions.length === 0 ? (
                        <div className="text-center py-14 sm:py-20 w-full rounded-2xl md:rounded-[28px] bg-white/80 border border-dashed border-slate-300/80">
                            <ClipboardList className="mx-auto text-slate-200 mb-3" size={36} />
                            <p className="font-bold text-slate-500 text-sm">
                                {prescriptions.length === 0
                                    ? 'No prescriptions yet.'
                                    : 'No prescriptions match your search.'}
                            </p>
                        </div>
                    ) : (
                        filteredPrescriptions.map((rx) => (
                            <div
                                key={rx.id}
                                className="group/row w-full rounded-2xl md:rounded-[28px] bg-white border border-slate-200/90 shadow-sm hover:shadow-md hover:border-teal-400/35 transition-all duration-200 overflow-hidden"
                            >
                                <div className="flex w-full border-l-[3px] border-l-teal-500">
                                    <div className="grid grid-cols-1 lg:grid-cols-12 gap-3 md:gap-4 lg:gap-5 p-2 w-full min-w-0 items-center">
                                        {/* Patient + Rx */}
                                        <div className="lg:col-span-3 flex gap-3 min-w-0">
                                            <div className="w-11 h-11 rounded-xl bg-gradient-to-br from-brand-start/20 to-brand-end/10 text-brand-start flex items-center justify-center shrink-0 ring-1 ring-brand-start/20">
                                                <Pill size={20} strokeWidth={2.25} />
                                            </div>
                                            <div className="min-w-0">
                                                <p className="text-[10px] font-black text-brand-start uppercase tracking-wider">
                                                    {rx.id}
                                                </p>
                                                <span className={`inline-flex mt-1 items-center px-2 py-0.5 rounded-md border text-[9px] font-black uppercase tracking-wider ${getStatusBadgeClass(rx.status)}`}>
                                                    {rx.status || 'Pending'}
                                                </span>
                                                <h3 className="text-base sm:text-lg font-black text-slate-900 truncate leading-tight">
                                                    {rx.patientName}
                                                </h3>
                                                {rx.patientId && (
                                                    <p className="text-[11px] font-bold text-slate-400 mt-0.5 truncate">
                                                        {rx.patientId}
                                                    </p>
                                                )}
                                            </div>
                                        </div>

                                        {/* Diagnosis — uses middle space */}
                                        <div className="lg:col-span-3 min-w-0">
                                            <p className="text-[9px] font-black text-slate-400 uppercase tracking-widest mb-1">
                                                Diagnosis
                                            </p>
                                            <p className="text-sm font-semibold text-slate-700 line-clamp-2 leading-snug">
                                                {rx.diagnosis || '—'}
                                            </p>
                                        </div>

                                        {/* Date */}
                                        <div className="lg:col-span-2">
                                            <p className="text-[9px] font-black text-slate-400 uppercase tracking-widest mb-1">
                                                Date
                                            </p>
                                            <span className="inline-flex items-center gap-1.5 text-sm font-bold text-slate-700">
                                                <Calendar size={14} className="text-brand-start shrink-0" />
                                                {formatDateDisplay(rx.date) || '—'}
                                            </span>
                                        </div>

                                        {/* Doctor */}
                                        <div className="lg:col-span-2 min-w-0">
                                            <p className="text-[9px] font-black text-slate-400 uppercase tracking-widest mb-1">
                                                Doctor
                                            </p>
                                            <span className="inline-flex items-center gap-1.5 text-sm font-bold text-slate-700 truncate max-w-full">
                                                <User size={14} className="text-brand-start shrink-0" />
                                                <span className="truncate">{rx.doctorName || '—'}</span>
                                            </span>
                                        </div>

                                        {/* Actions */}
                                        <div className="lg:col-span-2 flex flex-row sm:flex-row lg:flex-col gap-2 justify-stretch sm:justify-end lg:justify-start lg:justify-self-end lg:items-end shrink-0 min-w-0">
                                            <button
                                                type="button"
                                                onClick={() => setPreviewRx(rx)}
                                                className="flex-1 lg:flex-none lg:w-[132px] py-2 px-3 rounded-lg text-[9px] font-bold uppercase tracking-wide text-white bg-brand-gradient shadow-sm shadow-brand-start/20 flex items-center justify-center gap-1.5 hover:scale-[1.02] transition-all"
                                            >
                                                <Eye size={14} /> Preview
                                            </button>
                                        </div>
                                    </div>
                                </div>
                            </div>
                        ))
                    )}
                </div>
            </div>

            <PrescriptionPreviewModal
                rx={previewRx}
                onClose={() => setPreviewRx(null)}
                getAvailability={getAvailability}
                onFullDispense={handleFullDispense}
                onOpenPartial={openPartialDispense}
                onOpenReject={openRejectPrescription}
            />

            {partialRx && (
                <div className="fixed inset-0 z-[230] bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-4">
                    <div className="bg-white w-full max-w-[560px] rounded-2xl border border-slate-200 overflow-hidden">
                        <div className="p-5 border-b border-slate-200 flex items-center justify-between">
                            <h3 className="text-lg font-black text-[#0F172A]">Partial Dispense</h3>
                            <button onClick={() => setPartialRx(null)} className="p-1.5 rounded-lg hover:bg-slate-100">
                                <X size={16} />
                            </button>
                        </div>
                        <div className="p-5 space-y-3 max-h-[60vh] overflow-y-auto">
                            {(partialRx.medicines || []).map((m, idx) => {
                                const info = getAvailability(m);
                                const state = partialMap[idx] || { selected: false, qty: 0 };
                                return (
                                    <div key={`${partialRx.id}-${idx}`} className="p-3 rounded-xl border border-slate-200">
                                        <div className="flex items-center justify-between gap-3">
                                            <label className="inline-flex items-center gap-2 text-sm font-bold text-slate-700">
                                                <input
                                                    type="checkbox"
                                                    checked={!!state.selected}
                                                    onChange={(e) =>
                                                        setPartialMap((prev) => ({
                                                            ...prev,
                                                            [idx]: { ...state, selected: e.target.checked }
                                                        }))
                                                    }
                                                />
                                                {m.name}
                                            </label>
                                            <span className="text-xs font-bold text-slate-500">Avail: {info.available}</span>
                                        </div>
                                        <div className="mt-2">
                                            <input
                                                type="number"
                                                min={0}
                                                max={info.available}
                                                value={state.qty}
                                                onChange={(e) =>
                                                    setPartialMap((prev) => ({
                                                        ...prev,
                                                        [idx]: { ...state, qty: Number(e.target.value || 0) }
                                                    }))
                                                }
                                                className="w-28 border border-slate-200 rounded-lg px-3 py-1.5 text-sm font-bold"
                                            />
                                        </div>
                                    </div>
                                );
                            })}
                        </div>
                        <div className="p-4 border-t border-slate-200 flex gap-2">
                            <button onClick={() => setPartialRx(null)} className="flex-1 py-2.5 border border-slate-200 rounded-xl font-bold">Cancel</button>
                            <button onClick={confirmPartialDispense} className="flex-1 py-2.5 rounded-xl bg-amber-500 text-white font-bold">Confirm Partial</button>
                        </div>
                    </div>
                </div>
            )}

            {rejectRx && (
                <div className="fixed inset-0 z-[230] bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-4">
                    <div className="bg-white w-full max-w-[460px] rounded-2xl border border-slate-200 overflow-hidden">
                        <div className="p-5 border-b border-slate-200 flex items-center justify-between">
                            <h3 className="text-lg font-black text-[#0F172A]">Reject Prescription</h3>
                            <button onClick={() => setRejectRx(null)} className="p-1.5 rounded-lg hover:bg-slate-100">
                                <X size={16} />
                            </button>
                        </div>
                        <div className="p-5 space-y-3">
                            {['Out of stock', 'Not available', 'Other'].map((opt) => (
                                <label key={opt} className="flex items-center gap-2 text-sm font-bold text-slate-700">
                                    <input
                                        type="radio"
                                        name="reject-reason"
                                        checked={rejectReason === opt}
                                        onChange={() => setRejectReason(opt)}
                                    />
                                    {opt}
                                </label>
                            ))}
                            {rejectReason === 'Other' && (
                                <textarea
                                    value={rejectOther}
                                    onChange={(e) => setRejectOther(e.target.value)}
                                    className="w-full border border-slate-200 rounded-xl p-3 text-sm font-medium"
                                    placeholder="Enter rejection reason"
                                />
                            )}
                        </div>
                        <div className="p-4 border-t border-slate-200 flex gap-2">
                            <button onClick={() => setRejectRx(null)} className="flex-1 py-2.5 border border-slate-200 rounded-xl font-bold">Cancel</button>
                            <button onClick={confirmRejectPrescription} className="flex-1 py-2.5 rounded-xl bg-rose-600 text-white font-bold">Reject</button>
                        </div>
                    </div>
                </div>
            )}
            {showDownloadModal && (
                <div className="fixed inset-0 z-[220] bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-4">
                    <div className="bg-white w-full max-w-[420px] rounded-[28px] shadow-2xl overflow-hidden">
                        <div className="bg-brand-gradient text-white p-5 flex items-center justify-between">
                            <div>
                                <p className="text-sm font-black">Export Prescriptions</p>
                                <p className="text-[10px] uppercase tracking-widest text-emerald-100">Select period</p>
                            </div>
                            <button onClick={() => setShowDownloadModal(false)} className="p-1.5 rounded-lg bg-white/15 hover:bg-white/25 transition-colors">
                                <X size={16} />
                            </button>
                        </div>
                        <div className="p-6 space-y-4">
                            <select
                                value={downloadPeriod}
                                onChange={(e) => setDownloadPeriod(e.target.value)}
                                className="w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-3 text-sm font-bold text-slate-700 outline-none focus:border-teal-500"
                            >
                                <option value="all">All Time</option>
                                <option value="1w">Weekly (7 days)</option>
                                <option value="1m">Monthly (30 days)</option>
                                <option value="1y">Yearly (365 days)</option>
                                <option value="custom">Custom Date Range</option>
                            </select>
                            {downloadPeriod === 'custom' && (
                                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                                    <input
                                        type="date"
                                        value={downloadFrom}
                                        onChange={(e) => setDownloadFrom(e.target.value)}
                                        className="w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-3 text-sm font-bold text-slate-700 outline-none focus:border-teal-500"
                                    />
                                    <input
                                        type="date"
                                        value={downloadTo}
                                        onChange={(e) => setDownloadTo(e.target.value)}
                                        className="w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-3 text-sm font-bold text-slate-700 outline-none focus:border-teal-500"
                                    />
                                </div>
                            )}
                            <button
                                type="button"
                                onClick={exportToExcel}
                                disabled={downloadPeriod === 'custom' && (!downloadFrom || !downloadTo || downloadFrom > downloadTo)}
                                className="w-full bg-white border-2 border-[#E2E8F0] text-[#64748B] hover:text-[#1E293B] hover:border-[#CBD5E1] py-3.5 px-6 rounded-2xl font-black text-sm tracking-wide flex items-center justify-center gap-2 hover:scale-[1.02] transition-all shadow-sm disabled:opacity-50 disabled:cursor-not-allowed disabled:hover:scale-100"
                            >
                                <Download size={14} /> Download Excel
                            </button>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
};

export default PrescriptionListPage;
