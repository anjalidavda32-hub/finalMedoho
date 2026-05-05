import React, { useState, useEffect, useMemo } from 'react';
import { Plus, Download, FileText, ChevronRight, ChevronDown, X, User, ArrowRight, Building, CheckCircle2, UserPlus, CreditCard, Smartphone, Banknote, HelpCircle, Activity, SplitSquareHorizontal, FileDigit, Trash2, Search, Eye, Calendar, Filter } from 'lucide-react';
import { PATIENTS, FEE_PRESETS, getInvoices, addInvoice, updateInvoiceStatus, subscribeInvoices } from './mockBillingStore';
import { patientBillToInvoice } from './patientBillToInvoice';
import { getPatientList } from '../patients/mockPatientStore';
import { buildInvoicePreviewHtml, getReportLineItems } from './invoicePreviewHtml';
import { getPrescriptionList } from '../prescriptions/mockPrescriptionStore';
import ExcelJS from 'exceljs';
import { isDateInExportRange, exportRangeLabel } from '../../utils/exportDateRange';
import ReportExportModal from '../reports/components/ReportExportModal';
import { matchesMultiWordQuery } from '../../utils/textSearch';
import { useToast } from '../../context/ToastContext.jsx';

const inr = (n) => '₹' + Math.round(n).toLocaleString('en-IN');
const initials = (s) => s.trim().split(' ').map(w => w[0]).slice(0, 2).join('').toUpperCase();
/** YYYY-MM-DD for list UI when `date` is full ISO string */
const displayInvoiceDate = (d) => {
    if (d == null || d === '') return '—';
    const s = String(d);
    const m = s.match(/^(\d{4}-\d{2}-\d{2})/);
    return m ? m[1] : s;
};

const prescriptionToInvoice = (rx) => {
    const medicines = Array.isArray(rx?.medicines) ? rx.medicines : [];
    const tests = Array.isArray(rx?.tests) ? rx.tests.filter(Boolean) : [];
    const medicineFee = medicines.length * 150;
    const testFee = tests.length * 200;
    const consultationFee = 300;
    const total = consultationFee + medicineFee + testFee;

    const fees = [
        { t: 'Consultation Fees', d: 'Prescription consultation', a: consultationFee },
        ...(medicines.length ? [{ t: 'Medicine Charges', d: `${medicines.length} prescribed medicine(s)`, a: medicineFee }] : []),
        ...(tests.length ? [{ t: 'Lab Test Fees', d: tests.join(', '), a: testFee }] : [])
    ];

    return {
        id: `PRX-${rx?.id || Date.now()}`,
        name: rx?.patientName || 'Patient',
        date: rx?.date || new Date().toISOString().split('T')[0],
        amount: total,
        status: 'pending',
        docName: rx?.doctorName || 'Doctor',
        hospName: 'Medoho Health Clinic',
        hospAddr: '—',
        hospPhone: '—',
        patientId: rx?.patientId || '—',
        patientAge: '—',
        patientGender: '—',
        patientPhone: '—',
        dept: rx?.department || 'General',
        fees,
        payMode: 'cash',
        payLabel: 'Cash',
        paySplits: null,
        fromPrescriptionModule: true
    };
};

const BillingPage = () => {
    const toastApi = useToast();
    const [invoices, setInvoices] = useState([]);
    const [patientDirBump, setPatientDirBump] = useState(0);
    const [exportPickerOpen, setExportPickerOpen] = useState(false);
    const [listDateFilter, setListDateFilter] = useState('');
    const [invoiceListSearch, setInvoiceListSearch] = useState('');
    const [paymentFilter, setPaymentFilter] = useState('all'); // all | paid | pending
    const [expandedInvoiceIds, setExpandedInvoiceIds] = useState({});

    // Preview
    const [previewHtml, setPreviewHtml] = useState(null);
    const [previewInv, setPreviewInv] = useState(null);
    const [reportPreview, setReportPreview] = useState(null);

    // Modal state
    const [isModalOpen, setIsModalOpen] = useState(false);
    const [step, setStep] = useState(0); // 0: Search, 1: Form
    
    // Patient Selection
    const [ptSearch, setPtSearch] = useState('');
    const [selPt, setSelPt] = useState(null);
    const [isNew, setIsNew] = useState(false);

    // Form inputs
    const [hospForm, setHospForm] = useState({ docName: 'Dr. Ramesh Patel', hospName: 'Medoho Health Clinic', hospAddr: 'Sector 12, Gandhinagar, Gujarat 382012', hospPhone: '+91 9876500000' });
    const [newPtForm, setNewPtForm] = useState({ name: '', phone: '', email: '', age: '', gender: 'Male' });
    
    // Fee inputs
    const [fees, setFees] = useState([]);
    const [fid, setFid] = useState(10);
    
    // Payment inputs
    const [payMode, setPayMode] = useState('cash'); // cash, card, upi, split
    const [splits, setSplits] = useState({ cash: '', upi: '', card: '' });

    useEffect(() => {
        setInvoices(getInvoices());
        return subscribeInvoices((next) => setInvoices(next));
    }, []);

    useEffect(() => {
        const syncPrescriptionBills = () => {
            const existingIds = new Set(getInvoices().map((inv) => inv.id));
            const rxList = getPrescriptionList();
            rxList.forEach((rx) => {
                const mapped = prescriptionToInvoice(rx);
                if (!existingIds.has(mapped.id)) {
                    addInvoice(mapped);
                    existingIds.add(mapped.id);
                }
            });
        };

        syncPrescriptionBills();
        window.addEventListener('medoho-prescriptions-changed', syncPrescriptionBills);
        window.addEventListener('storage', syncPrescriptionBills);
        return () => {
            window.removeEventListener('medoho-prescriptions-changed', syncPrescriptionBills);
            window.removeEventListener('storage', syncPrescriptionBills);
        };
    }, []);

    useEffect(() => {
        const bump = () => setPatientDirBump((n) => n + 1);
        window.addEventListener('medoho-patients-changed', bump);
        return () => window.removeEventListener('medoho-patients-changed', bump);
    }, []);

    useEffect(() => {
        const syncPatientProfileBills = () => {
            const existingIds = new Set(getInvoices().map((inv) => inv.id));
            getPatientList().forEach((p) => {
                (p.bills || []).forEach((bill) => {
                    const bid = bill?.id;
                    if (!bid || existingIds.has(bid)) return;
                    addInvoice(patientBillToInvoice(p, bill));
                    existingIds.add(bid);
                });
            });
            setInvoices(getInvoices());
        };

        syncPatientProfileBills();
        window.addEventListener('medoho-patients-changed', syncPatientProfileBills);
        window.addEventListener('storage', syncPatientProfileBills);
        return () => {
            window.removeEventListener('medoho-patients-changed', syncPatientProfileBills);
            window.removeEventListener('storage', syncPatientProfileBills);
        };
    }, []);

    const markAsPaid = (id) => {
        updateInvoiceStatus(id, 'paid');
        setInvoices(getInvoices());
        toastApi.success(`Invoice ${id} marked as paid!`);
    };

    const exportToExcel = async (exportTimeRange) => {
        const rows = invoices.filter((inv) => isDateInExportRange(inv.date, exportTimeRange));
        if (rows.length === 0) {
            toastApi.alert('No invoices in the selected time range.');
            return;
        }

        const workbook = new ExcelJS.Workbook();
        const worksheet = workbook.addWorksheet('Invoices');

        worksheet.columns = [
            { header: 'Invoice No', key: 'id', width: 15 },
            { header: 'Date', key: 'date', width: 15 },
            { header: 'Patient Name', key: 'name', width: 25 },
            { header: 'Patient ID', key: 'patientId', width: 15 },
            { header: 'Amount', key: 'amount', width: 15 },
            { header: 'Status', key: 'status', width: 15 },
            { header: 'Payment Mode', key: 'payLabel', width: 20 },
            { header: 'Doctor', key: 'docName', width: 25 }
        ];

        worksheet.addRows(rows.map(inv => ({
            ...inv,
            status: inv.status.toUpperCase()
        })));
        
        // Formatting header
        worksheet.getRow(1).font = { bold: true };

        const buffer = await workbook.xlsx.writeBuffer();
        const blob = new Blob([buffer], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' });
        const url = window.URL.createObjectURL(blob);
        const anchor = document.createElement('a');
        anchor.href = url;
        anchor.download = `Invoices_${exportRangeLabel(exportTimeRange)}_${new Date().toISOString().split('T')[0]}.xlsx`;
        anchor.click();
        window.URL.revokeObjectURL(url);
        
        toastApi.success('Invoices exported successfully!');
    };

    const openModal = () => {
        setStep(0);
        setSelPt(null);
        setIsNew(false);
        setPtSearch('');
        setIsModalOpen(true);
    };

    const closeModal = () => {
        setIsModalOpen(false);
    };

    const billingDirectoryPatients = useMemo(() => {
        const map = new Map();
        PATIENTS.forEach((p) => {
            map.set(p.id, p);
        });
        getPatientList().forEach((p) => {
            if (!p?.id) return;
            map.set(p.id, {
                id: p.id,
                name: p.name,
                age: p.age,
                gender: p.gender,
                phone: p.phone ?? '',
                dept: p.dept || p.department || 'General Medicine'
            });
        });
        return [...map.values()];
    }, [patientDirBump]);

    const selectPatient = (id) => {
        setSelPt(billingDirectoryPatients.find((p) => p.id === id));
        setIsNew(false);
        goToStep1();
    };

    const startNewPatient = () => {
        setSelPt(null);
        setIsNew(true);
        goToStep1();
    };

    const goToStep1 = () => {
        setStep(1);
        setFees([{ id: fid, t: 'Consultation Fees', d: 'General Consultation', a: 500 }]);
        setFid(prev => prev + 1);
        setPayMode('cash');
        setSplits({ cash: '', upi: '', card: '' });
    };

    // Fee handlers
    const addFee = () => {
        setFees([...fees, { id: fid, t: 'Other Charges', d: '', a: 0 }]);
        setFid(prev => prev + 1);
    };

    const delFee = (id) => {
        if (fees.length === 1) return;
        setFees(fees.filter(f => f.id !== id));
    };

    const updateFee = (id, field, value) => {
        setFees(fees.map(f => {
            if (f.id === id) {
                const updated = { ...f, [field]: value };
                if (field === 't') {
                    const preset = FEE_PRESETS.find(p => p.t === value);
                    if (preset) updated.a = preset.a;
                }
                if (field === 'a') updated.a = Number(value) || 0;
                return updated;
            }
            return f;
        }));
    };

    const totalAmount = fees.reduce((sum, f) => sum + Number(f.a || 0), 0);

    // Split logic
    const calcSplitBalance = () => {
        const c = Number(splits.cash) || 0;
        const u = Number(splits.upi) || 0;
        const k = Number(splits.card) || 0;
        return totalAmount - (c + u + k);
    };

    const handleSplitChange = (field, value) => {
        setSplits({ ...splits, [field]: value });
    };

    const generateInvoice = () => {
        const name = isNew ? (newPtForm.name || 'New Patient') : (selPt?.name || '');
        if (!name.trim()) return;

        const num = String(invoices.length + 1).padStart(4, '0');
        
        let finalMode = payMode;
        let finalLabel = { cash: 'Cash', card: 'Card / Debit / Credit', upi: 'UPI / Online', split: 'Split Payment' }[payMode];
        let finalSplits = null;
        
        if (payMode === 'split') {
            finalSplits = {
                cash: Number(splits.cash) || 0,
                upi: Number(splits.upi) || 0,
                card: Number(splits.card) || 0
            };
        }

        const feeRows = fees.map(f => ({ t: f.t, d: f.d, a: f.a }));
        const reportLineItems = feeRows
            .filter(f => f.t === 'Lab Test Fees' || f.t === 'X-Ray / Imaging Fees')
            .map(f => ({
                name: (f.d && String(f.d).trim()) ? String(f.d).trim() : f.t,
                fee: Number(f.a) || 0
            }));

        const newInv = {
            id: 'INV-' + num,
            name,
            date: new Date().toISOString().split('T')[0],
            amount: totalAmount,
            status: 'pending',
            docName: hospForm.docName,
            hospName: hospForm.hospName,
            hospAddr: hospForm.hospAddr,
            hospPhone: hospForm.hospPhone,
            patientId: selPt?.id || 'NEW',
            patientAge: selPt?.age || (newPtForm.age || '—'),
            patientGender: selPt?.gender || (newPtForm.gender || '—'),
            patientPhone: selPt?.phone || (newPtForm.phone || '—'),
            dept: selPt?.dept || 'General',
            fees: feeRows,
            ...(reportLineItems.length ? { reportLineItems } : {}),
            payMode: finalMode,
            payLabel: finalLabel,
            paySplits: finalSplits
        };

        addInvoice(newInv);
        setInvoices(getInvoices());
        closeModal();
        toastApi.success(`Invoice INV-${num} generated!`);
    };

    const openPreview = (invId) => {
        const inv = invoices.find(i => i.id === invId);
        if (!inv) return;
        setPreviewHtml(buildInvoicePreviewHtml(inv));
        setPreviewInv(inv);
    };

    const openReportPreview = (inv, report) => {
        setReportPreview({
            invoiceId: inv?.id,
            patientName: inv?.name || 'Patient',
            reportName: report?.name || 'Report'
        });
    };

    const downloadCurrentInvoice = () => {
        if (!previewHtml || !previewInv) return;
        const blob = new Blob([previewHtml], {type: 'text/html'});
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `${previewInv.id}_${previewInv.name.replace(/\s+/g, '_')}.html`;
        a.click();
        URL.revokeObjectURL(url);
    };

    const ptFiltered = ptSearch
        ? billingDirectoryPatients.filter((p) =>
              matchesMultiWordQuery(`${p.name} ${p.id} ${p.phone ?? ''} ${p.dept ?? ''}`, ptSearch)
          )
        : billingDirectoryPatients;

    const filteredInvoices = useMemo(() => {
        return invoices.filter((inv) => {
            const dateOk = !listDateFilter || inv.date === listDateFilter;
            const searchHay = `${inv.name} ${inv.id} ${inv.patientId ?? ''}`;
            const searchOk =
                !String(invoiceListSearch).trim() || matchesMultiWordQuery(searchHay, invoiceListSearch);
            const payOk =
                paymentFilter === 'all' ||
                (paymentFilter === 'paid' && inv.status === 'paid') ||
                (paymentFilter === 'pending' && inv.status === 'pending');
            return dateOk && searchOk && payOk;
        });
    }, [invoices, listDateFilter, invoiceListSearch, paymentFilter]);

    const splitBal = calcSplitBalance();

    return (
        <div className="min-h-full w-full min-w-0 max-w-[100vw] overflow-x-hidden bg-[#F8FAFC] px-3 py-4 sm:px-4 sm:py-5 md:px-6 md:py-6 lg:px-8 pb-6 relative">
            <div className="mx-auto w-full min-w-0 max-w-[1440px]">
            <ReportExportModal
                open={exportPickerOpen}
                onClose={() => setExportPickerOpen(false)}
                onConfirm={({ preset }) => void exportToExcel(preset)}
            />

            <div className="mb-6 flex w-full min-w-0 flex-col items-stretch justify-between gap-4 pb-1 sm:mb-8 md:flex-row md:items-end">
                <div className="min-w-0">
                    <h2 className="text-2xl font-bold tracking-tight text-[#1E293B] sm:text-[26px]">Billing</h2>
                </div>
                <div className="flex w-full min-w-0 flex-wrap items-stretch gap-2.5 sm:w-auto sm:justify-end md:shrink-0">
                    <button 
                        type="button"
                        onClick={() => setExportPickerOpen(true)}
                        className="min-w-0 flex-1 rounded-xl border border-[#E2E8F0] bg-white py-2.5 px-4 text-sm font-bold text-[#64748B] shadow-sm flex items-center justify-center gap-2 transition-all hover:border-[#CBD5E1] hover:text-[#1E293B] sm:min-w-[150px] sm:flex-none"
                    >
                        <Download size={17} strokeWidth={2} className="shrink-0 opacity-80" /> <span className="hidden sm:inline">Download Excel</span><span className="sm:hidden">Export</span>
                    </button>
                    <button 
                        onClick={openModal}
                        className="min-w-0 flex-1 rounded-xl bg-gradient-to-br from-[#1a6b8a] to-[#2ab5b5] py-2.5 px-4 text-sm font-semibold text-white shadow-md flex items-center justify-center gap-2 transition-all hover:opacity-[0.97] sm:flex-none sm:px-6"
                    >
                        <Plus size={17} strokeWidth={2} className="shrink-0" /> <span className="truncate">Generate Invoice</span>
                    </button>
                </div>
            </div>

            <div className="mb-6 grid w-full min-w-0 grid-cols-1 gap-3 sm:gap-4 md:grid-cols-2 md:mb-7">
                <div className="flex items-center gap-4 rounded-2xl border border-[#E2E8F0] bg-white p-4 sm:p-5 shadow-sm">
                    <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[#10b981]">
                        <Banknote size={22} color="#fff" strokeWidth={2} />
                    </div>
                    <div className="min-w-0">
                        <div className="text-sm font-bold text-[#64748B]">Total Revenue</div>
                        <div className="text-xl font-bold tabular-nums tracking-tight text-[#1E293B] sm:text-[22px]">
                            {inr(invoices.filter(i=>i.status==='paid').reduce((s,i)=>s+i.amount,0))}
                        </div>
                    </div>
                </div>
                <div className="flex items-center gap-4 rounded-2xl border border-[#E2E8F0] bg-white p-4 sm:p-5 shadow-sm">
                    <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[#f59e0b]">
                        <FileDigit size={22} color="#fff" strokeWidth={2} />
                    </div>
                    <div className="min-w-0">
                        <div className="text-sm font-bold text-[#64748B]">Pending Payments</div>
                        <div className="text-xl font-bold tabular-nums tracking-tight text-[#1E293B] sm:text-[22px]">
                            {inr(invoices.filter(i=>i.status==='pending').reduce((s,i)=>s+i.amount,0))}
                        </div>
                    </div>
                </div>
            </div>

            <div className="mb-6 w-full min-w-0 overflow-hidden rounded-2xl border border-[#E2E8F0] bg-white shadow-sm">
                <div className="border-b border-[#E2E8F0] p-4 sm:p-5">
                    <div className="mb-4 flex min-w-0 flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
                        <h3 className="text-[15px] font-semibold text-[#1E293B] sm:text-base">Recent Invoices</h3>
                        <span className="inline-flex w-fit items-center rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] px-2.5 py-0.5 text-[11px] font-medium text-[#64748B]">
                            {filteredInvoices.length === invoices.length
                                ? `${invoices.length} total`
                                : `${filteredInvoices.length} shown · ${invoices.length} total`}
                        </span>
                    </div>
                    <div className="flex w-full min-w-0 flex-col gap-2.5 lg:flex-row lg:items-stretch lg:gap-3">
                        <div className="relative min-w-0 flex-1 lg:min-w-[200px]">
                            <Search size={15} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-[#94A3B8]" strokeWidth={2} />
                            <input
                                type="text"
                                value={invoiceListSearch}
                                onChange={(e) => setInvoiceListSearch(e.target.value)}
                                placeholder="Search name or invoice no…"
                                className="h-10 w-full rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] py-0 pl-9 pr-3 text-sm font-normal text-[#1E293B] placeholder:text-[#94A3B8] outline-none transition-colors focus:border-[#1a6b8a]/40 focus:bg-white focus:ring-1 focus:ring-[#1a6b8a]/10"
                            />
                        </div>
                        <div className="flex min-w-0 flex-col gap-2 sm:flex-row sm:items-stretch sm:gap-2.5 lg:w-auto lg:shrink-0 lg:gap-3">
                            <div className="flex h-10 min-w-0 flex-1 items-center gap-2 rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] px-2.5 sm:min-w-[200px] lg:min-w-0 lg:flex-initial lg:w-[220px]">
                                <Calendar size={15} className="shrink-0 text-[#1a6b8a]/90" strokeWidth={2} />
                                <input
                                    type="date"
                                    value={listDateFilter}
                                    onChange={(e) => setListDateFilter(e.target.value)}
                                    className="min-w-0 flex-1 cursor-pointer border-none bg-transparent p-0 text-sm font-medium text-[#1E293B] outline-none"
                                    aria-label="Filter by invoice date"
                                />
                                {listDateFilter && (
                                    <button
                                        type="button"
                                        onClick={() => setListDateFilter('')}
                                        className="shrink-0 rounded p-1 text-[#94A3B8] transition-colors hover:bg-slate-200/60 hover:text-[#1a6b8a]"
                                        aria-label="Clear date filter"
                                    >
                                        <X size={14} strokeWidth={2} />
                                    </button>
                                )}
                            </div>
                            <div className="relative min-w-0 flex-1 sm:min-w-[200px] lg:w-[220px] lg:shrink-0">
                                <Filter size={14} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-[#94A3B8]" strokeWidth={2} />
                                <select
                                    value={paymentFilter}
                                    onChange={(e) => setPaymentFilter(e.target.value)}
                                    className="h-10 w-full cursor-pointer appearance-none rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] py-0 pl-9 pr-3 text-left text-sm font-medium text-[#1E293B] outline-none transition-colors focus:border-[#1a6b8a]/40"
                                    aria-label="Filter by payment status"
                                >
                                    <option value="all">All payments</option>
                                    <option value="paid">Paid only</option>
                                    <option value="pending">Unpaid only</option>
                                </select>
                            </div>
                        </div>
                    </div>
                </div>
                
                <div className="min-w-0">
                    {!invoices.length ? (
                        <div className="py-14 text-center text-[#94A3B8]">
                            <FileText size={40} className="mx-auto mb-3.5 opacity-40" strokeWidth={1.5} />
                            <p className="text-[14px] font-medium text-[#64748B]">No invoices yet</p>
                            <span className="mt-1 block text-[12px] font-normal text-[#94A3B8]">Generate your first invoice</span>
                        </div>
                    ) : !filteredInvoices.length ? (
                        <div className="py-14 text-center text-[#94A3B8] px-6">
                            <FileText size={40} className="mx-auto mb-3.5 opacity-40" strokeWidth={1.5} />
                            <p className="text-[14px] font-medium text-[#64748B]">No invoices match your filters</p>
                            <span className="mt-2 block text-[12px] font-normal text-[#94A3B8]">Try another date, name, or payment status</span>
                        </div>
                    ) : (
                        <>
                            <div className="hidden sm:grid sm:grid-cols-[minmax(0,1fr)_100px_minmax(120px,auto)] sm:items-center sm:gap-3 border-b border-[#E2E8F0] bg-[#F8FAFC] px-5 py-2.5 text-[10px] font-black uppercase tracking-widest text-[#64748B] md:px-6 lg:px-7">
                                <span>Patient / invoice</span>
                                <span className="text-center">Items</span>
                                <span className="text-right pr-2">Amount &amp; actions</span>
                            </div>
                            {filteredInvoices.map((inv, idx) => {
                                const reports = getReportLineItems(inv);
                                const reportCount = reports.length;
                                const expanded = !!expandedInvoiceIds[inv.id];
                                return (
                                    <div key={inv.id} className="border-b border-[#F1F5F9] last:border-b-0">
                                        <div
                                            className={`flex flex-col gap-3 p-4 transition-colors hover:bg-[#F8FAFC] sm:grid sm:grid-cols-[minmax(0,1fr)_100px_minmax(120px,auto)] sm:items-center sm:gap-3 sm:px-5 md:px-6 lg:px-7 sm:py-[18px]`}
                                        >
                                            <div className="min-w-0 flex-1">
                                                <div className="flex min-w-0 flex-wrap items-center gap-2">
                                                    <span className="truncate text-[14px] font-bold text-[#1E293B]">
                                                        {inv.name || '—'}
                                                    </span>
                                                    {inv.fromLabModule && (
                                                        <span className="shrink-0 rounded-md border border-teal-200 bg-teal-50 px-1.5 py-0.5 text-[9px] font-black uppercase tracking-wider text-teal-800">
                                                            Lab
                                                        </span>
                                                    )}
                                                </div>
                                                <div className="mt-1 text-sm font-medium leading-snug text-[#64748B] sm:truncate">
                                                    {inv.id}
                                                    {' '}
                                                    · {displayInvoiceDate(inv.date)} ·
                                                    {inv.payMode === 'cash'
                                                        ? ' 💵'
                                                        : inv.payMode === 'card'
                                                          ? ' 💳'
                                                          : inv.payMode === 'upi'
                                                            ? ' 📱'
                                                            : ' ⚡'}{' '}
                                                    {inv.payLabel || 'Cash'}
                                                </div>
                                            </div>
                                            <div className="flex items-center justify-start sm:justify-center">
                                                {reportCount > 0 ? (
                                                    <button
                                                        type="button"
                                                        onClick={() =>
                                                            setExpandedInvoiceIds((m) => ({
                                                                ...m,
                                                                [inv.id]: !m[inv.id]
                                                            }))
                                                        }
                                                        title={`${reportCount} reports — click to ${expanded ? 'hide' : 'show'} list; use View for full bill`}
                                                        className="inline-flex h-10 min-w-[2.75rem] items-center justify-center gap-1 rounded-xl border border-[#E2E8F0] bg-white px-2.5 text-[#1a6b8a] shadow-sm transition-colors hover:border-[#1a6b8a]/40 hover:bg-[#f0f9fb]"
                                                        aria-expanded={expanded}
                                                        aria-label={`${reportCount} reports, expand list`}
                                                    >
                                                        <span className="text-[16px] font-black tabular-nums leading-none">{reportCount}</span>
                                                        <ChevronDown
                                                            size={15}
                                                            strokeWidth={2.5}
                                                            className={`shrink-0 text-[#94A3B8] transition-transform ${expanded ? 'rotate-180' : ''}`}
                                                        />
                                                    </button>
                                                ) : (
                                                    <span className="text-center text-[12px] font-semibold text-[#94A3B8]">—</span>
                                                )}
                                            </div>
                                            <div className="flex min-w-0 flex-wrap items-center gap-2 sm:justify-end sm:gap-2.5 md:gap-3">
                                                <span className="shrink-0 text-[15px] font-semibold tabular-nums text-[#1E293B] sm:mr-1 md:mr-2">
                                                    {inr(inv.amount)}
                                                </span>
                                                <span
                                                    className={`shrink-0 rounded-full border px-2.5 py-0.5 text-[10px] font-medium uppercase tracking-wide ${
                                                        inv.status === 'paid'
                                                            ? 'bg-[#f0fdf4] text-[#16a34a] border-[#dcfce7]'
                                                            : 'bg-[#fffbeb] text-[#d97706] border-[#fde68a]'
                                                    }`}
                                                >
                                                    {inv.status}
                                                </span>
                                                {inv.status === 'pending' && (
                                                    <button
                                                        type="button"
                                                        onClick={() => markAsPaid(inv.id)}
                                                        className="flex shrink-0 items-center gap-1.5 rounded-lg border border-[#E2E8F0] bg-white px-2.5 py-1.5 text-[12px] font-medium text-[#64748B] transition-colors hover:border-[#10b981] hover:bg-[#f0fdf4] hover:text-[#059669]"
                                                    >
                                                        <CheckCircle2 size={14} />{' '}
                                                        <span className="hidden sm:inline">Mark Paid</span>
                                                        <span className="sm:hidden">Paid</span>
                                                    </button>
                                                )}
                                                <button
                                                    type="button"
                                                    onClick={() => openPreview(inv.id)}
                                                    className="flex shrink-0 items-center gap-1.5 rounded-lg border border-[#E2E8F0] bg-white px-2.5 py-1.5 text-[12px] font-medium text-[#64748B] transition-colors hover:border-[#1a6b8a] hover:bg-[#f0f9fb] hover:text-[#1a6b8a]"
                                                >
                                                    <Eye size={14} /> View
                                                </button>
                                            </div>
                                        </div>
                                        {expanded && reportCount > 0 && (
                                            <div className="border-t border-[#F1F5F9] bg-[#F8FAFC]/90 px-4 py-3 sm:px-7">
                                                <p className="mb-2 text-[10px] font-black uppercase tracking-widest text-[#64748B]">
                                                    Reports on this bill
                                                </p>
                                                <ul className="grid gap-1.5 sm:grid-cols-2">
                                                    {reports.map((r, ri) => (
                                                        <li
                                                            key={`${inv.id}-r-${ri}`}
                                                            className="flex items-center justify-between gap-3 rounded-lg border border-[#E2E8F0] bg-white px-3 py-2 text-[13px]"
                                                        >
                                                            <span className="min-w-0 truncate font-semibold text-[#1E293B]">{r.name}</span>
                                                            <button
                                                                type="button"
                                                                onClick={() => openReportPreview(inv, r)}
                                                                className="shrink-0 rounded-md border border-[#E2E8F0] bg-white px-2.5 py-1 text-[11px] font-bold text-[#1a6b8a] hover:bg-[#f0f9fb] hover:border-[#1a6b8a]/40"
                                                            >
                                                                View
                                                            </button>
                                                        </li>
                                                    ))}
                                                </ul>
                                            </div>
                                        )}
                                    </div>
                                );
                            })}
                        </>
                    )}
                </div>
            </div>



            {/* PREVIEW MODAL */}
            {previewHtml && (
                <div className="fixed inset-0 z-[250] flex items-center justify-center bg-slate-900/40 p-3 sm:p-5">
                    <div className="flex h-[min(90dvh,100svh)] w-full min-h-0 max-h-[100dvh] max-w-[800px] flex-col overflow-hidden rounded-[20px] bg-white shadow-[0_24px_48px_-12px_rgba(0,0,0,0.18)] animate-fade-in-up sm:rounded-[24px]">
                        <div className="p-4 px-6 flex items-center justify-between shrink-0 bg-gradient-to-br from-[#1a6b8a] to-[#2ab5b5] rounded-t-[24px]">
                            <div>
                                <h2 className="text-white text-[16px] font-black tracking-[-0.3px]">Invoice Preview</h2>
                                <p className="text-white/70 text-[12px] font-medium mt-0.5">{previewInv?.id} • {previewInv?.name}</p>
                            </div>
                            <button onClick={() => { setPreviewHtml(null); setPreviewInv(null); }} className="w-8 h-8 rounded-lg bg-white/10 border-none text-white flex items-center justify-center transition-colors hover:bg-white/20">
                                <X size={16} strokeWidth={2.5} />
                            </button>
                        </div>
                        <div className="flex-1 overflow-hidden p-0 bg-[#F8FAFC] flex items-center justify-center relative shadow-inner">
                            <iframe 
                                srcDoc={previewHtml} 
                                className="w-full h-full border-none shadow-[0_8px_30px_rgba(0,0,0,0.12)] max-w-[210mm] mx-auto bg-white my-4 outline outline-1 outline-[#E2E8F0]" 
                                title="Invoice Preview"
                            />
                        </div>
                        <div className="p-4 px-6 border-t border-[#E2E8F0] bg-white rounded-b-[24px] flex items-center justify-end gap-3 shrink-0">
                            <button onClick={() => { setPreviewHtml(null); setPreviewInv(null); }} className="px-5 py-2.5 rounded-[12px] text-[13px] font-bold text-[#64748B] border border-transparent hover:bg-[#F8FAFC] hover:border-[#E2E8F0] transition-colors">Close</button>
                            <button onClick={downloadCurrentInvoice} className="flex items-center gap-2 bg-gradient-to-br from-[#1a6b8a] to-[#2ab5b5] text-white border-none py-2.5 px-6 rounded-[12px] text-[13px] font-bold shadow-sm transition-transform hover:-translate-y-px">
                                <Download size={15} strokeWidth={2.5} /> Download bill
                            </button>
                        </div>
                    </div>
                </div>
            )}

            {reportPreview && (
                <div className="fixed inset-0 z-[260] flex items-center justify-center bg-slate-900/45 p-3 sm:p-5">
                    <div className="w-full max-w-[560px] overflow-hidden rounded-2xl bg-white shadow-2xl">
                        <div className="flex items-center justify-between bg-gradient-to-br from-[#1a6b8a] to-[#2ab5b5] px-5 py-4 text-white">
                            <div>
                                <h3 className="text-[16px] font-black">Report View</h3>
                                <p className="text-[12px] font-medium text-white/80">{reportPreview.invoiceId} • {reportPreview.patientName}</p>
                            </div>
                            <button type="button" onClick={() => setReportPreview(null)} className="rounded-lg bg-white/10 p-1.5 hover:bg-white/20">
                                <X size={16} />
                            </button>
                        </div>
                        <div className="space-y-3 p-5">
                            <div className="rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] p-4">
                                <p className="text-[11px] font-black uppercase tracking-wider text-[#64748B]">Report name</p>
                                <p className="mt-1 text-[16px] font-bold text-[#1E293B]">{reportPreview.reportName}</p>
                            </div>
                            <div className="rounded-xl border border-[#E2E8F0] bg-white p-4">
                                <p className="text-sm font-semibold text-[#475569]">Show report upload</p>
                                <p className="mt-1 text-[12px] text-[#64748B]">This is report preview panel, not invoice preview.</p>
                            </div>
                            <div className="flex justify-end">
                                <button type="button" onClick={() => setReportPreview(null)} className="rounded-lg border border-[#E2E8F0] px-4 py-2 text-[12px] font-bold text-[#1E293B] hover:bg-[#F8FAFC]">
                                    Close
                                </button>
                            </div>
                        </div>
                    </div>
                </div>
            )}

            {/* MODAL */}
            {isModalOpen && (
                <div className="fixed inset-0 z-[100] flex items-center justify-center bg-slate-900/45 p-3 sm:p-5">
                    <div className="flex max-h-[min(90dvh,100svh)] w-full max-w-[620px] min-h-0 flex-col overflow-hidden rounded-[20px] bg-white sm:rounded-[24px]">
                        
                        <div className="p-[22px] px-[28px] flex items-start justify-between shrink-0 bg-gradient-to-br from-[#1a6b8a] to-[#2ab5b5]">
                            <div>
                                <h2 className="text-white text-[18px] font-black tracking-[-0.3px]">{step === 0 ? 'Generate Invoice' : 'Invoice details'}</h2>
                                <p className="text-white/70 text-[12px] font-medium mt-1">{step === 0 ? 'Search or select a patient to continue' : (isNew ? 'New patient invoice' : selPt?.name)}</p>
                            </div>
                            <div className="flex items-center gap-2.5">
                                <div className="flex gap-1.5">
                                    <div className={`w-[7px] h-[7px] rounded-full transition-colors ${step === 0 ? 'bg-white' : 'bg-white/35'}`}></div>
                                    <div className={`w-[7px] h-[7px] rounded-full transition-colors ${step === 1 ? 'bg-white' : 'bg-white/35'}`}></div>
                                </div>
                                <button onClick={closeModal} className="w-8 h-8 rounded-lg bg-white/10 border-none text-white flex items-center justify-center transition-colors hover:bg-white/20">
                                    <X size={16} strokeWidth={2.5} />
                                </button>
                            </div>
                        </div>

                        {step === 0 && (
                            <div className="flex-1 overflow-y-auto p-6 px-7 flex flex-col gap-4">
                                <div className="relative">
                                    <Search size={16} className="absolute left-4 top-1/2 -translate-y-1/2 text-[#94A3B8]" />
                                    <input value={ptSearch} onChange={(e) => setPtSearch(e.target.value)} placeholder="Search by name, patient ID or phone..." className="w-full bg-[#F8FAFC] border border-[#E2E8F0] rounded-[14px] py-3 pl-11 pr-4 text-[13px] font-semibold text-[#1E293B] outline-none transition-all focus:bg-white focus:border-[#1a6b8a]/30 focus:ring-4 focus:ring-[#1a6b8a]/10" />
                                </div>
                                <div className="flex flex-col gap-1.5 max-h-[300px] overflow-y-auto custom-scrollbar">
                                    {!ptFiltered.length ? (
                                        <div className="text-center py-7 text-[#94A3B8] text-[13px] font-semibold">No patients found</div>
                                    ) : (
                                        ptFiltered.map(p => (
                                            <div key={p.id} onClick={() => selectPatient(p.id)} className="flex items-center gap-3 p-3 px-4 bg-[#F8FAFC] border border-[#E2E8F0] rounded-[14px] cursor-pointer transition-all hover:border-[#1a6b8a]/35 hover:bg-[#1a6b8a]/5">
                                                <div className="w-10 h-10 rounded-full bg-[#1a6b8a]/10 text-[#1a6b8a] text-[12px] font-black flex items-center justify-center shrink-0 uppercase">{initials(p.name)}</div>
                                                <div className="flex-1">
                                                    <div className="text-[13px] font-black text-[#1E293B]">{p.name}</div>
                                                    <div className="text-[11px] font-semibold text-[#94A3B8] mt-0.5">{p.id} &nbsp;·&nbsp; {p.age} yrs &nbsp;·&nbsp; {p.gender} &nbsp;·&nbsp; {p.dept}</div>
                                                </div>
                                                <ChevronRight size={16} className="text-[#94A3B8] ml-auto" />
                                            </div>
                                        ))
                                    )}
                                </div>
                                <div className="flex items-center gap-3 my-1">
                                    <div className="flex-1 h-px bg-[#E2E8F0]"></div>
                                    <div className="text-[11px] font-bold text-[#94A3B8] uppercase tracking-[0.08em]">or</div>
                                    <div className="flex-1 h-px bg-[#E2E8F0]"></div>
                                </div>
                                <button onClick={startNewPatient} className="w-full p-3.5 border-[1.5px] border-dashed border-[#1a6b8a]/30 rounded-[14px] bg-transparent text-[#1a6b8a] text-[13px] font-black flex items-center justify-center gap-2 cursor-pointer transition-all hover:border-[#1a6b8a] hover:bg-[#1a6b8a]/5">
                                    <UserPlus size={16} strokeWidth={2.5} /> Add new patient &amp; generate invoice
                                </button>
                            </div>
                        )}

                        {step === 1 && (
                            <div className="flex-1 overflow-y-auto p-6 px-7 flex flex-col gap-4 custom-scrollbar">
                                {/* Hosp details */}
                                <div className="bg-[#F8FAFC] border border-[#E2E8F0] rounded-2xl p-[18px] px-5">
                                    <div className="flex items-center gap-2.5 mb-4">
                                        <div className="w-[30px] h-[30px] rounded-[10px] bg-[#1a6b8a]/10 flex items-center justify-center shrink-0"><Building size={15} className="text-[#1a6b8a]"/></div>
                                        <div className="text-[13px] font-black text-[#1E293B]">Hospital / Doctor details</div>
                                    </div>
                                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                                        <div><label className="block text-[9px] font-black text-[#94A3B8] uppercase tracking-[0.14em] mb-1.5">Doctor name</label><input value={hospForm.docName} onChange={e=>setHospForm({...hospForm, docName: e.target.value})} className="w-full bg-white border border-[#E2E8F0] rounded-[10px] p-2.5 px-3 text-[12px] font-bold text-[#1E293B] outline-none focus:border-[#1a6b8a]/40 focus:ring-[3px] focus:ring-[#1a6b8a]/5 transition-colors"/></div>
                                        <div><label className="block text-[9px] font-black text-[#94A3B8] uppercase tracking-[0.14em] mb-1.5">Hospital name</label><input value={hospForm.hospName} onChange={e=>setHospForm({...hospForm, hospName: e.target.value})} className="w-full bg-white border border-[#E2E8F0] rounded-[10px] p-2.5 px-3 text-[12px] font-bold text-[#1E293B] outline-none focus:border-[#1a6b8a]/40 focus:ring-[3px] focus:ring-[#1a6b8a]/5 transition-colors"/></div>
                                        <div className="col-span-1 sm:col-span-2"><label className="block text-[9px] font-black text-[#94A3B8] uppercase tracking-[0.14em] mb-1.5">Address</label><input value={hospForm.hospAddr} onChange={e=>setHospForm({...hospForm, hospAddr: e.target.value})} className="w-full bg-white border border-[#E2E8F0] rounded-[10px] p-2.5 px-3 text-[12px] font-bold text-[#1E293B] outline-none focus:border-[#1a6b8a]/40 focus:ring-[3px] focus:ring-[#1a6b8a]/5 transition-colors"/></div>
                                        <div><label className="block text-[9px] font-black text-[#94A3B8] uppercase tracking-[0.14em] mb-1.5">Phone</label><input value={hospForm.hospPhone} onChange={e=>setHospForm({...hospForm, hospPhone: e.target.value})} className="w-full bg-white border border-[#E2E8F0] rounded-[10px] p-2.5 px-3 text-[12px] font-bold text-[#1E293B] outline-none focus:border-[#1a6b8a]/40 focus:ring-[3px] focus:ring-[#1a6b8a]/5 transition-colors"/></div>
                                    </div>
                                </div>
                                
                                {/* Patient Form */}
                                <div className="bg-[#F8FAFC] border border-[#E2E8F0] rounded-2xl p-[18px] px-5">
                                    <div className="flex items-center gap-2.5 mb-4">
                                        <div className="w-[30px] h-[30px] rounded-[10px] bg-[#1a6b8a]/10 flex items-center justify-center shrink-0"><User size={15} className="text-[#1a6b8a]"/></div>
                                        <div className="text-[13px] font-black text-[#1E293B]">Patient details</div>
                                    </div>
                                    {!isNew && selPt ? (
                                        <div className="flex items-center gap-3 bg-white border border-[#E2E8F0] rounded-xl p-3 px-4">
                                            <div className="w-[42px] h-[42px] rounded-full bg-[#1a6b8a]/10 text-[#1a6b8a] font-black text-[13px] flex items-center justify-center text-center uppercase">{initials(selPt.name)}</div>
                                            <div>
                                                <div className="text-[13px] font-black text-[#1E293B]">{selPt.name}</div>
                                                <div className="text-[11px] font-semibold text-[#94A3B8] mt-1">{selPt.id} &nbsp;·&nbsp; {selPt.age} yrs &nbsp;·&nbsp; {selPt.gender} &nbsp;·&nbsp; {selPt.phone}</div>
                                            </div>
                                        </div>
                                    ) : (
                                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                                            <div className="col-span-1 sm:col-span-2"><label className="block text-[9px] font-black text-[#94A3B8] uppercase tracking-[0.14em] mb-1.5">Full name *</label><input value={newPtForm.name} onChange={e=>setNewPtForm({...newPtForm, name: e.target.value})} placeholder="Patient full name" className="w-full bg-white border border-[#E2E8F0] rounded-[10px] p-2.5 px-3 text-[12px] font-bold text-[#1E293B] outline-none focus:border-[#1a6b8a]/40 focus:ring-[3px] focus:ring-[#1a6b8a]/5 transition-colors"/></div>
                                            <div><label className="block text-[9px] font-black text-[#94A3B8] uppercase tracking-[0.14em] mb-1.5">Phone *</label><input value={newPtForm.phone} onChange={e=>setNewPtForm({...newPtForm, phone: e.target.value})} placeholder="+91 XXXXXXXXXX" className="w-full bg-white border border-[#E2E8F0] rounded-[10px] p-2.5 px-3 text-[12px] font-bold text-[#1E293B] outline-none focus:border-[#1a6b8a]/40 focus:ring-[3px] focus:ring-[#1a6b8a]/5 transition-colors"/></div>
                                            <div><label className="block text-[9px] font-black text-[#94A3B8] uppercase tracking-[0.14em] mb-1.5">Email</label><input value={newPtForm.email} onChange={e=>setNewPtForm({...newPtForm, email: e.target.value})} placeholder="email@example.com" className="w-full bg-white border border-[#E2E8F0] rounded-[10px] p-2.5 px-3 text-[12px] font-bold text-[#1E293B] outline-none focus:border-[#1a6b8a]/40 focus:ring-[3px] focus:ring-[#1a6b8a]/5 transition-colors"/></div>
                                            <div><label className="block text-[9px] font-black text-[#94A3B8] uppercase tracking-[0.14em] mb-1.5">Age</label><input value={newPtForm.age} onChange={e=>setNewPtForm({...newPtForm, age: e.target.value})} type="number" placeholder="Age in years" className="w-full bg-white border border-[#E2E8F0] rounded-[10px] p-2.5 px-3 text-[12px] font-bold text-[#1E293B] outline-none focus:border-[#1a6b8a]/40 focus:ring-[3px] focus:ring-[#1a6b8a]/5 transition-colors"/></div>
                                            <div><label className="block text-[9px] font-black text-[#94A3B8] uppercase tracking-[0.14em] mb-1.5">Gender</label><select value={newPtForm.gender} onChange={e=>setNewPtForm({...newPtForm, gender: e.target.value})} className="w-full bg-white border border-[#E2E8F0] rounded-[10px] p-2.5 px-3 text-[12px] font-bold text-[#1E293B] outline-none focus:border-[#1a6b8a]/40 focus:ring-[3px] focus:ring-[#1a6b8a]/5 transition-colors"><option>Male</option><option>Female</option><option>Other</option></select></div>
                                        </div>
                                    )}
                                </div>

                                {/* Fees */}
                                <div className="bg-[#F8FAFC] border border-[#E2E8F0] rounded-2xl p-[18px] px-5">
                                    <div className="flex items-center justify-between mb-4">
                                        <div className="flex items-center gap-2.5">
                                            <div className="w-[30px] h-[30px] rounded-[10px] bg-[#1a6b8a]/10 flex items-center justify-center shrink-0"><Banknote size={15} className="text-[#1a6b8a]"/></div>
                                            <div className="text-[13px] font-black text-[#1E293B]">Fee details</div>
                                        </div>
                                        <button onClick={addFee} className="flex items-center gap-[5px] bg-transparent text-[#1a6b8a] text-[12px] font-black outline-none border-none py-1.5 hover:opacity-80 transition-opacity">
                                            <Plus size={14} strokeWidth={2.5} /> Add fee
                                        </button>
                                    </div>
                                    <div className="grid grid-cols-[3fr_3fr_2fr_32px] gap-2 px-1.5 mb-2 text-[9px] font-black text-[#94A3B8] uppercase tracking-[0.12em]">
                                        <div>Fee type</div><div>Description</div><div className="text-right">Amount (₹)</div><div></div>
                                    </div>
                                    <div className="flex flex-col gap-1.5">
                                        {fees.map(f => (
                                            <div key={f.id} className="grid grid-cols-[3fr_3fr_2fr_32px] gap-2 items-center bg-white border border-[#E2E8F0] rounded-[10px] p-2.5 px-3">
                                                <select value={f.t} onChange={e => updateFee(f.id, 't', e.target.value)} className="bg-transparent border-none outline-none text-[12px] font-bold text-[#1E293B] w-full">
                                                    {FEE_PRESETS.map(p => <option key={p.t} value={p.t}>{p.t}</option>)}
                                                </select>
                                                <input value={f.d} onChange={e => updateFee(f.id, 'd', e.target.value)} placeholder="Description (optional)" className="bg-transparent border-none outline-none text-[12px] font-bold text-[#1E293B] w-full" />
                                                <input type="number" value={f.a} onChange={e => updateFee(f.id, 'a', e.target.value)} className="bg-transparent border-none outline-none text-[12px] font-black text-[#1E293B] w-full text-right" min="0" />
                                                <button onClick={() => delFee(f.id)} disabled={fees.length === 1} className="w-7 h-7 rounded-lg bg-transparent text-[#94A3B8] flex items-center justify-center border-none transition-colors hover:bg-[#fef2f2] hover:text-[#ef4444] disabled:opacity-50 disabled:hover:bg-transparent disabled:hover:text-[#94A3B8]">
                                                    <Trash2 size={13} />
                                                </button>
                                            </div>
                                        ))}
                                    </div>

                                    {/* Payment Mode */}
                                    <div className="mt-3.5 pt-3.5 border-t-[1.5px] border-dashed border-[#E2E8F0]">
                                        <div className="text-[9px] font-black text-[#94A3B8] uppercase tracking-[0.14em] mb-2.5">Payment Mode</div>
                                        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                                            {[ 
                                                { id: 'cash', icon: '💵', label: 'Cash' },
                                                { id: 'card', icon: '💳', label: 'Card' },
                                                { id: 'upi', icon: '📱', label: 'UPI' },
                                                { id: 'split', icon: '⚡', label: 'Split' } 
                                            ].map(pm => (
                                                <button key={pm.id} onClick={() => setPayMode(pm.id)} className={`flex flex-col items-center gap-[5px] p-2.5 py-[11px] rounded-[12px] border-[1.5px] transition-all bg-white font-inter ${payMode === pm.id ? 'border-[#1a6b8a] bg-[#1a6b8a]/[0.07] ring-[3px] ring-[#1a6b8a]/10' : 'border-[#E2E8F0] hover:border-[#1a6b8a] hover:bg-[#1a6b8a]/5'}`}>
                                                    <div className={`w-[34px] h-[34px] rounded-[10px] flex items-center justify-center text-[17px] transition-colors ${payMode === pm.id ? 'bg-[#1a6b8a]/[0.12]' : 'bg-[#F1F5F9]'}`}>{pm.icon}</div>
                                                    <div className={`text-[11px] font-extrabold ${payMode === pm.id ? 'text-[#1a6b8a]' : 'text-[#64748B]'}`}>{pm.label}</div>
                                                </button>
                                            ))}
                                        </div>
                                        
                                        {payMode === 'split' && (
                                            <div className="flex flex-col gap-1.5 mt-2.5">
                                                <div className="flex items-center justify-between gap-2.5 bg-white border border-[#E2E8F0] rounded-[10px] p-2 px-3">
                                                    <label className="text-[12px] font-bold text-[#64748B]">💵 Cash</label>
                                                    <input type="number" value={splits.cash} onChange={e=>handleSplitChange('cash',e.target.value)} placeholder="₹0" min="0" className="w-[80px] sm:w-[110px] bg-[#F8FAFC] border border-[#E2E8F0] rounded-lg p-1.5 px-2.5 text-[12px] font-bold text-[#1E293B] text-right outline-none focus:border-[#1a6b8a]" />
                                                </div>
                                                <div className="flex items-center justify-between gap-2.5 bg-white border border-[#E2E8F0] rounded-[10px] p-2 px-3">
                                                    <label className="text-[12px] font-bold text-[#64748B]">📱 UPI</label>
                                                    <input type="number" value={splits.upi} onChange={e=>handleSplitChange('upi',e.target.value)} placeholder="₹0" min="0" className="w-[80px] sm:w-[110px] bg-[#F8FAFC] border border-[#E2E8F0] rounded-lg p-1.5 px-2.5 text-[12px] font-bold text-[#1E293B] text-right outline-none focus:border-[#1a6b8a]" />
                                                </div>
                                                <div className="flex items-center justify-between gap-2.5 bg-white border border-[#E2E8F0] rounded-[10px] p-2 px-3">
                                                    <label className="text-[12px] font-bold text-[#64748B]">💳 Card</label>
                                                    <input type="number" value={splits.card} onChange={e=>handleSplitChange('card',e.target.value)} placeholder="₹0" min="0" className="w-[80px] sm:w-[110px] bg-[#F8FAFC] border border-[#E2E8F0] rounded-lg p-1.5 px-2.5 text-[12px] font-bold text-[#1E293B] text-right outline-none focus:border-[#1a6b8a]" />
                                                </div>
                                                <div className="text-[11px] font-bold text-right pr-1 mt-1 min-h-[18px]">
                                                    {splitBal === 0 ? <span className="text-[#16a34a]">✅ Fully settled</span> : splitBal > 0 ? <span className="text-[#d97706]">Balance remaining: {inr(splitBal)}</span> : <span className="text-[#ef4444]">⚠️ Exceeds total by {inr(Math.abs(splitBal))}</span>}
                                                </div>
                                            </div>
                                        )}
                                    </div>
                                    
                                    <div className="flex items-center justify-between bg-gradient-to-br from-[#1a6b8a] to-[#2ab5b5] rounded-[14px] p-3.5 px-5 mt-3">
                                        <span className="text-white text-[13px] font-bold">Total amount</span>
                                        <span className="text-white text-[20px] font-black tracking-[-0.3px]">{inr(totalAmount)}</span>
                                    </div>
                                </div>
                                
                                <div className="text-center text-[11px] text-[#94A3B8] font-medium mt-1">Powered by <b className="font-black text-[#1a6b8a]">Medoho</b></div>
                            </div>
                        )}

                        {/* Footer */}
                        <div className="flex items-center justify-between border-t border-[#E2E8F0] bg-white p-4 px-7 shrink-0">
                            <div className="text-[12px] text-[#64748B] font-medium">{step === 0 ? 'Select a patient to continue' : ''}</div>
                            <div className="flex items-center gap-2.5">
                                <button onClick={step === 1 ? () => setStep(0) : closeModal} className="bg-transparent border-none outline-none px-4 py-2 text-[13px] font-bold text-[#64748B] hover:bg-[#F8FAFC] hover:text-[#1E293B] rounded-[10px] transition-colors">{step === 1 ? 'Back' : 'Cancel'}</button>
                                {step === 1 && (
                                    <button onClick={generateInvoice} className="flex items-center gap-2 bg-gradient-to-br from-[#1a6b8a] to-[#2ab5b5] text-white border-none py-[10px] px-[22px] rounded-[12px] text-[13px] font-bold shadow-sm transition-transform hover:-translate-y-px">
                                        <CheckCircle2 size={15} strokeWidth={2.5} /> Generate Invoice
                                    </button>
                                )}
                            </div>
                        </div>

                    </div>
                </div>
            )}
            </div>
        </div>
    );
};

export default BillingPage;
