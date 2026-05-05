import React, { useMemo, useState, useEffect } from 'react';
import {
  Plus,
  X,
  Search,
  ChevronRight,
  ChevronDown,
  CheckCircle2,
  Building,
  User,
  Banknote,
  Eye,
  Download
} from 'lucide-react';
import { useLabDerivedData } from '../useLabDerivedData';
import { getPatientList } from '../../patients/mockPatientStore';
import {
  addInvoice,
  getInvoices,
  subscribeInvoices,
  updateInvoiceStatus,
  LAB_MANUAL_BILLS_KEY
} from '../../billing/mockBillingStore';
import { buildInvoicePreviewHtml } from '../../billing/invoicePreviewHtml';
import { toIsoDateForLabInvoice, buildLabGroupedInvoiceId } from '../labInvoiceId';

function readManualBills() {
  try {
    const raw = localStorage.getItem(LAB_MANUAL_BILLS_KEY);
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function writeManualBills(list) {
  localStorage.setItem(LAB_MANUAL_BILLS_KEY, JSON.stringify(list));
}

const formatInr = (value) =>
  new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 0 }).format(Number(value || 0));

const initials = (s) =>
  s
    .trim()
    .split(/\s+/)
    .map((w) => w[0])
    .slice(0, 2)
    .join('')
    .toUpperCase();

const payOptions = [
  { id: 'cash', label: 'Cash', icon: '💵' },
  { id: 'card', label: 'Card', icon: '💳' },
  { id: 'upi', label: 'UPI', icon: '📱' },
  { id: 'split', label: 'Split', icon: '⚡' }
];

const LAB_TEST_FEE_EACH = 350;

const normalizeName = (v) => String(v || '').trim().toLowerCase();

const extractOrderTests = (order) => {
  if (Array.isArray(order?.tests) && order.tests.length) {
    return order.tests.filter(Boolean);
  }
  if (Array.isArray(order?.labTests) && order.labTests.length) {
    return order.labTests.map((t) => t?.testName || t?.name).filter(Boolean);
  }
  return [];
};

/** Map a lab list row + hospital form into the same invoice shape as clinic Billing (for preview / main store). */
function labRowToClinicInvoiceShape(inv, hospForm, patientList) {
  const tests = String(inv.items || '')
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean);
  const n = tests.length || 1;
  const each = tests.length ? Math.round((Number(inv.amount) || 0) / n) : Number(inv.amount) || LAB_TEST_FEE_EACH;
  const reportLineItems = tests.length
    ? tests.map((name) => ({ name, fee: each }))
    : [{ name: 'Lab services', fee: Number(inv.amount) || 0 }];

  const pt = inv.patientId
    ? patientList.find((p) => String(p.id) === String(inv.patientId))
    : patientList.find((p) => (p.name || '').trim() === (inv.patient || '').trim());

  const billDate = inv.date || new Date().toISOString().split('T')[0];

  return {
    id: inv.id,
    name: inv.patient || pt?.name || 'Patient',
    date: billDate,
    amount: Number(inv.amount) || 0,
    status: inv.status === 'paid' ? 'paid' : 'pending',
    docName: hospForm.docName,
    hospName: hospForm.hospName,
    hospAddr: hospForm.hospAddr,
    hospPhone: hospForm.hospPhone,
    patientId: inv.patientId || pt?.id || '—',
    patientAge: pt?.age ?? '—',
    patientGender: pt?.gender ?? '—',
    patientPhone: pt?.phone ?? '—',
    dept: pt?.department || pt?.dept || pt?.doctorSpeciality || 'General Medicine',
    fees: [],
    reportLineItems,
    payMode: inv.payMode || 'cash',
    payLabel: inv.payLabel || 'Cash',
    paySplits: inv.paySplits || null,
    fromLabModule: true
  };
}

export default function LabBillingPage() {
  const { orders } = useLabDerivedData();
  const [manualBills, setManualBills] = useState(() => readManualBills());
  const [previewHtml, setPreviewHtml] = useState(null);
  const [previewShape, setPreviewShape] = useState(null);
  const [expandedInvoiceIds, setExpandedInvoiceIds] = useState({});
  const [reportPreview, setReportPreview] = useState(null);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [step, setStep] = useState(0); // 0: Select patient, 1: Generate invoice details
  const [ptSearch, setPtSearch] = useState('');
  const [selPt, setSelPt] = useState(null);
  const [fieldErrors, setFieldErrors] = useState({});

  const [hospForm, setHospForm] = useState({
    docName: 'Dr. Ramesh Patel',
    hospName: 'Medoho Health Clinic',
    hospAddr: 'Sector 12, Gandhinagar, Gujarat 382012',
    hospPhone: '+91 9876500000'
  });

  const [payMode, setPayMode] = useState('cash'); // cash | card | upi | split
  const [splits, setSplits] = useState({ cash: '', upi: '', card: '' });

  const ptList = useMemo(() => getPatientList(), []);

  const autoInvoices = useMemo(() => {
    const grouped = new Map();
    orders.forEach((o, idx) => {
      const pid = String(o?.patientId || o?.patientName || `UNK-${idx}`);
      const dt = toIsoDateForLabInvoice(o?.date || o?.createdAt || o?.orderDate || o.sentAt);
      const key = `${pid}__${dt}`;
      const tests = extractOrderTests(o);
      if (!grouped.has(key)) {
        grouped.set(key, {
          id: buildLabGroupedInvoiceId(key, dt),
          patient: o?.patientName || 'Patient',
          patientId: o?.patientId,
          tests: [],
          status: 'pending',
          date: dt,
          payMode: 'cash',
          payLabel: 'Cash',
          paySplits: null
        });
      }
      const cur = grouped.get(key);
      cur.tests.push(...tests);
    });

    return Array.from(grouped.values()).map((r) => ({
      id: r.id,
      patient: r.patient,
      patientId: r.patientId,
      items: r.tests.join(', '),
      reportLineItems: r.tests.map((name) => ({ name })),
      amount: r.tests.length * LAB_TEST_FEE_EACH,
      status: r.status,
      date: r.date,
      payMode: r.payMode,
      payLabel: r.payLabel,
      paySplits: r.paySplits
    }));
  }, [orders]);

  const [clinicInvoices, setClinicInvoices] = useState(() => getInvoices());

  useEffect(() => {
    return subscribeInvoices((next) => setClinicInvoices(next));
  }, []);

  useEffect(() => {
    const onLabManualChanged = () => setManualBills(readManualBills());
    window.addEventListener('medoho:lab-manual-bills:changed', onLabManualChanged);
    return () => window.removeEventListener('medoho:lab-manual-bills:changed', onLabManualChanged);
  }, []);

  const baseRows = useMemo(() => [...manualBills, ...autoInvoices], [manualBills, autoInvoices]);

  /** Clinic Billing is source of truth for payment status once a row is synced there. */
  const invoices = useMemo(() => {
    return baseRows.map((row) => {
      const c = clinicInvoices.find((i) => i.id === row.id);
      if (!c) return row;
      return {
        ...row,
        status: c.status,
        amount: Number(c.amount) || row.amount
      };
    });
  }, [baseRows, clinicInvoices]);

  useEffect(() => {
    const existing = new Set(getInvoices().map((i) => i.id));
    baseRows.forEach((row) => {
      if (existing.has(row.id)) return;
      addInvoice(labRowToClinicInvoiceShape(row, hospForm, ptList));
      existing.add(row.id);
    });
  }, [baseRows, hospForm, ptList]);

  const total = invoices.reduce((a, b) => a + b.amount, 0);
  const collected = invoices.filter((i) => i.status === 'paid').reduce((a, b) => a + b.amount, 0);
  const outstanding = total - collected;

  const markPaid = (invoiceId) => {
    updateInvoiceStatus(invoiceId, 'paid');
  };

  const closeModal = () => {
    setIsModalOpen(false);
    setStep(0);
    setPtSearch('');
    setSelPt(null);
    setFieldErrors({});
    setPayMode('cash');
    setSplits({ cash: '', upi: '', card: '' });
  };

  const openModal = () => {
    setStep(0);
    setSelPt(null);
    setPtSearch('');
    setFieldErrors({});
    setPayMode('cash');
    setSplits({ cash: '', upi: '', card: '' });
    setIsModalOpen(true);
  };

  const ptFiltered = useMemo(() => {
    const q = ptSearch.trim().toLowerCase();
    if (!q) return ptList;
    return ptList.filter((p) => {
      const hay = `${p.name} ${p.id} ${p.phone ?? ''}`.toLowerCase();
      return hay.includes(q);
    });
  }, [ptList, ptSearch]);

  const selectedPatientOrders = useMemo(() => {
    if (!selPt?.id) return [];
    return orders.filter((o) => {
      const byId = String(o?.patientId || '') === String(selPt.id);
      const byName = normalizeName(o?.patientName) === normalizeName(selPt.name);
      return byId || byName;
    });
  }, [orders, selPt?.id, selPt?.name]);

  const invoiceItems = useMemo(
    () => selectedPatientOrders.flatMap((o) => extractOrderTests(o)).filter(Boolean),
    [selectedPatientOrders]
  );
  const invoiceAmount = invoiceItems.length * LAB_TEST_FEE_EACH;

  const generateInvoice = () => {
    const nextErrors = {};
    if (!selPt?.id) nextErrors.patient = 'Select patient';
    if (!invoiceItems.length) nextErrors.items = 'No lab tests found for this patient';
    if (Object.keys(nextErrors).length > 0) {
      setFieldErrors(nextErrors);
      return;
    }

    const seq = getInvoices().length + manualBills.length + 1;
    const invId = `INV-${String(seq).padStart(4, '0')}`;

    const payLabel =
      payMode === 'cash'
        ? 'Cash'
        : payMode === 'card'
          ? 'Card'
          : payMode === 'upi'
            ? 'UPI / Online'
            : 'Split Payment';

    const paySplits =
      payMode === 'split'
        ? {
          cash: Number(splits.cash) || 0,
          upi: Number(splits.upi) || 0,
          card: Number(splits.card) || 0
        }
        : null;

    const billDate = new Date().toISOString().split('T')[0];
    const newInv = {
      id: invId,
      patient: selPt.name,
      patientId: selPt.id,
      items: invoiceItems.join(', '),
      amount: invoiceAmount,
      status: 'pending',
      date: billDate,
      payMode,
      payLabel,
      paySplits
    };

    const next = [newInv, ...manualBills];
    setManualBills(next);
    writeManualBills(next);

    addInvoice(labRowToClinicInvoiceShape(newInv, hospForm, ptList));

    closeModal();
  };

  const openLabPreview = (row) => {
    const shape = labRowToClinicInvoiceShape(row, hospForm, ptList);
    setPreviewShape(shape);
    setPreviewHtml(buildInvoicePreviewHtml(shape));
  };

  const downloadLabPreview = () => {
    if (!previewHtml || !previewShape) return;
    const blob = new Blob([previewHtml], { type: 'text/html' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${previewShape.id}_${String(previewShape.name || 'patient').replace(/\s+/g, '_')}.html`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const getRowReports = (inv) => {
    if (Array.isArray(inv?.reportLineItems) && inv.reportLineItems.length) {
      return inv.reportLineItems.map((r) => String(r?.name || '').trim()).filter(Boolean);
    }
    return String(inv?.items || '')
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);
  };

  return (
    <div className="space-y-4 w-full">
      <div className="flex flex-col md:flex-row md:items-start items-stretch md:justify-between gap-4">
        <div>
          <p className="text-[11px] font-black text-brand-start uppercase tracking-[0.16em]">Billing</p>
          <h1 className="text-4xl font-black text-slate-900 tracking-tight">Lab Billing</h1>
          <p className="text-sm text-slate-600 font-semibold">Generate invoices from lab orders.</p>
        </div>
        <button
          type="button"
          onClick={openModal}
          className="shrink-0 px-4 py-2 rounded-xl btn-brand text-white font-black text-sm flex items-center gap-2 shadow-md shadow-brand-start/25 hover:brightness-110 active:scale-[0.98] transition-all justify-center"
        >
          <Plus size={16} /> Generate Invoice
        </button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
        {[['Total Billed', total], ['Collected', collected], ['Outstanding', outstanding]].map(([label, value]) => (
          <div key={label} className="bg-white rounded-xl border border-slate-200 p-4">
            <p className="text-[10px] uppercase tracking-widest font-black text-slate-500">{label}</p>
            <p className="text-4xl font-black mt-1">{formatInr(value)}</p>
          </div>
        ))}
      </div>

      <div className="bg-white rounded-xl border border-slate-200 overflow-x-auto">
        <table className="w-full min-w-[820px] sm:min-w-[900px]">
          <thead>
            <tr className="border-b border-slate-100">
              {['Patient', 'Invoice', 'Items', 'Amount', 'Status', 'Bill'].map((h) => (
                <th key={h} className="px-4 py-3 text-left text-[10px] uppercase tracking-widest text-slate-500 font-black">
                  {h}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {invoices.map((inv) => {
              const reports = getRowReports(inv);
              const itemCount = reports.length;
              const expanded = !!expandedInvoiceIds[inv.id];
              return (
                <React.Fragment key={inv.id}>
                <tr className="border-b border-slate-100 last:border-b-0">
                  <td className="px-4 py-3 align-top">
                    <p className="text-sm font-black text-slate-900 leading-snug">{inv.patient}</p>
                    <p className="text-[11px] text-slate-600 mt-1 leading-snug">
                      <span className="font-black uppercase tracking-wider text-slate-400 text-[9px]">Patient ID</span>{' '}
                      <span className="font-mono font-bold text-slate-800">{inv.patientId || '—'}</span>
                    </p>
                  </td>
                  <td className="px-4 py-3 align-top">
                    <p className="text-sm font-mono font-bold text-slate-900 break-all">{inv.id}</p>
                  </td>
                  <td className="px-4 py-3 text-sm">
                    {itemCount > 0 ? (
                      <button
                        type="button"
                        onClick={() =>
                          setExpandedInvoiceIds((m) => ({
                            ...m,
                            [inv.id]: !m[inv.id]
                          }))
                        }
                        className="inline-flex h-9 min-w-[2.25rem] items-center justify-center gap-1 rounded-xl border border-slate-200 bg-slate-50 px-2.5 text-sm font-black text-slate-800 hover:border-brand-start/40 hover:bg-brand-start/5"
                        title={`${itemCount} reports`}
                        aria-expanded={expanded}
                      >
                        {itemCount}
                        <ChevronDown size={14} className={`transition-transform ${expanded ? 'rotate-180' : ''}`} />
                      </button>
                    ) : (
                      <span className="inline-flex h-9 min-w-[2.25rem] items-center justify-center rounded-xl border border-slate-200 bg-slate-50 px-2.5 text-sm font-black text-slate-400">
                        —
                      </span>
                    )}
                  </td>
                  <td className="px-4 py-3 text-sm font-black">{formatInr(inv.amount)}</td>
                  <td className="px-4 py-3 text-sm">
                    <div className="flex flex-wrap items-center gap-2">
                      <span
                        className={`px-2 py-0.5 rounded-full text-[11px] font-black ${inv.status === 'paid' ? 'bg-brand-end/20 text-brand-start border border-brand-end/30' : 'bg-amber-50 text-amber-700 border border-amber-200'}`}
                      >
                        {inv.status}
                      </span>
                      {inv.status !== 'paid' && (
                        <button type="button" onClick={() => markPaid(inv.id)} className="text-[11px] font-black text-brand-start hover:underline">
                          Mark paid
                        </button>
                      )}
                    </div>
                  </td>
                  <td className="px-4 py-3 text-sm">
                    <button
                      type="button"
                      onClick={() => openLabPreview(inv)}
                      className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-[11px] font-bold text-slate-600 shadow-sm transition-colors hover:border-brand-start hover:bg-brand-start/5 hover:text-brand-start"
                    >
                      <Eye size={14} /> View
                    </button>
                  </td>
                </tr>
                {expanded && reports.length > 0 && (
                  <tr>
                    <td colSpan={6} className="px-4 py-3 bg-[#F8FAFC] border-b border-slate-100">
                      <div className="rounded-xl border border-[#E2E8F0] bg-white p-3">
                        <p className="mb-2 text-[10px] font-black uppercase tracking-widest text-[#64748B]">Reports on this bill</p>
                        <ul className="grid gap-1.5 sm:grid-cols-2">
                          {reports.map((name, ri) => (
                            <li key={`${inv.id}-r-${ri}`} className="flex items-center justify-between gap-3 rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] px-3 py-2 text-[13px]">
                              <span className="min-w-0 truncate font-semibold text-[#1E293B]">{name}</span>
                              <button
                                type="button"
                                onClick={() => setReportPreview({ invoiceId: inv.id, patientName: inv.patient, reportName: name })}
                                className="shrink-0 rounded-md border border-[#E2E8F0] bg-white px-2.5 py-1 text-[11px] font-bold text-brand-start hover:bg-brand-start/5 hover:border-brand-start/40"
                              >
                                View
                              </button>
                            </li>
                          ))}
                        </ul>
                      </div>
                    </td>
                  </tr>
                )}
                </React.Fragment>
              );
            })}
          </tbody>
        </table>
      </div>

      {previewHtml && (
        <div className="fixed inset-0 z-[200] flex items-center justify-center bg-slate-900/40 p-3 sm:p-5">
          <div className="flex h-[min(90dvh,100svh)] w-full min-h-0 max-h-[100dvh] max-w-[800px] flex-col overflow-hidden rounded-[20px] bg-white shadow-[0_24px_48px_-12px_rgba(0,0,0,0.18)] sm:rounded-[24px]">
            <div className="flex shrink-0 items-center justify-between rounded-t-[20px] bg-brand-gradient p-4 px-6 sm:rounded-t-[24px]">
              <div>
                <h2 className="text-[16px] font-black tracking-[-0.3px] text-white">Invoice preview</h2>
                <p className="mt-0.5 text-[12px] font-medium text-white/70">
                  {previewShape?.id} • {previewShape?.name}
                </p>
              </div>
              <button
                type="button"
                onClick={() => {
                  setPreviewHtml(null);
                  setPreviewShape(null);
                }}
                className="flex h-8 w-8 items-center justify-center rounded-lg border-none bg-white/10 text-white transition-colors hover:bg-white/20"
              >
                <X size={16} strokeWidth={2.5} />
              </button>
            </div>
            <div className="relative flex flex-1 items-center justify-center overflow-hidden bg-[#F8FAFC] p-0 shadow-inner">
              <iframe title="Lab invoice preview" srcDoc={previewHtml} className="mx-auto my-4 h-full w-full max-w-[210mm] border-none bg-white shadow-[0_8px_30px_rgba(0,0,0,0.12)] outline outline-1 outline-[#E2E8F0]" />
            </div>
            <div className="flex shrink-0 items-center justify-end gap-3 rounded-b-[20px] border-t border-[#E2E8F0] bg-white p-4 px-6 sm:rounded-b-[24px]">
              <button
                type="button"
                onClick={() => {
                  setPreviewHtml(null);
                  setPreviewShape(null);
                }}
                className="rounded-[12px] border border-transparent px-5 py-2.5 text-[13px] font-bold text-[#64748B] transition-colors hover:border-[#E2E8F0] hover:bg-[#F8FAFC]"
              >
                Close
              </button>
              <button
                type="button"
                onClick={downloadLabPreview}
                className="flex items-center gap-2 rounded-[12px] border-none bg-brand-gradient py-2.5 px-6 text-[13px] font-bold text-white shadow-sm transition-transform hover:-translate-y-px"
              >
                <Download size={15} strokeWidth={2.5} /> Download bill
              </button>
            </div>
          </div>
        </div>
      )}

      {reportPreview && (
        <div className="fixed inset-0 z-[210] flex items-center justify-center bg-slate-900/45 p-3 sm:p-5">
          <div className="w-full max-w-[560px] overflow-hidden rounded-2xl bg-white shadow-2xl">
            <div className="flex items-center justify-between bg-brand-gradient px-5 py-4 text-white">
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

      {isModalOpen && (
        <div className="fixed inset-0 z-[120] bg-slate-900/50 flex items-center justify-center p-3 sm:p-5">
          <div className="flex max-h-[min(90dvh,100svh)] w-full max-w-[620px] min-h-0 flex-col overflow-hidden rounded-[20px] bg-white sm:rounded-[24px]">
            <div className="p-[22px] px-[28px] flex items-start justify-between shrink-0 bg-brand-gradient">
              <div>
                <h2 className="text-white text-[18px] font-black tracking-[-0.3px]">
                  {step === 0 ? 'Generate Invoice' : 'Invoice details'}
                </h2>
                <p className="text-white/70 text-[12px] font-medium mt-1">
                  {step === 0 ? 'Search or select a patient to continue' : selPt?.name || 'Selected patient'}
                </p>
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
                  <input
                    value={ptSearch}
                    onChange={(e) => setPtSearch(e.target.value)}
                    placeholder="Search by name, patient ID or phone..."
                    className="w-full bg-[#F8FAFC] border border-[#E2E8F0] rounded-[14px] py-3 pl-11 pr-4 text-[13px] font-semibold text-[#1E293B] outline-none transition-all focus:bg-white focus:border-brand-start/30 focus:ring-4 focus:ring-brand-start/10"
                  />
                </div>
                <div className="flex flex-col gap-1.5 max-h-[260px] overflow-y-auto custom-scrollbar">
                  {!ptFiltered.length ? (
                    <div className="text-center py-7 text-[#94A3B8] text-[13px] font-semibold">No patients found</div>
                  ) : (
                    ptFiltered.map((p) => (
                      <div
                        key={p.id}
                        onClick={() => {
                          setSelPt(p);
                          setStep(1);
                        }}
                        className="flex items-center gap-3 p-3 px-4 bg-[#F8FAFC] border border-[#E2E8F0] rounded-[14px] cursor-pointer transition-all hover:border-brand-start/35 hover:bg-brand-start/5"
                      >
                        <div className="w-10 h-10 rounded-full bg-brand-start/10 text-brand-start text-[12px] font-black flex items-center justify-center shrink-0 uppercase">
                          {initials(p.name)}
                        </div>
                        <div className="flex-1">
                          <div className="text-[13px] font-black text-[#1E293B]">{p.name}</div>
                          <div className="text-[11px] font-semibold text-[#94A3B8] mt-0.5">
                            {p.id} &nbsp;·&nbsp; {p.age} yrs &nbsp;·&nbsp; {p.gender} &nbsp;·&nbsp; {p.department || p.doctorSpeciality || 'General Medicine'}
                          </div>
                        </div>
                        <ChevronRight size={16} className="text-[#94A3B8] ml-auto" />
                      </div>
                    ))
                  )}
                </div>
                {fieldErrors.patient && <p className="text-xs font-bold text-rose-600">{fieldErrors.patient}</p>}
              </div>
            )}

            {step === 1 && selPt && (
              <div className="flex-1 overflow-y-auto p-6 px-7 flex flex-col gap-4 custom-scrollbar">
                <div className="bg-[#F8FAFC] border border-[#E2E8F0] rounded-2xl p-4 sm:p-[18px] px-4 sm:px-5">
                  <div className="flex items-center gap-2.5 mb-4">
                    <div className="w-[30px] h-[30px] rounded-[10px] bg-brand-start/10 flex items-center justify-center shrink-0">
                      <Building size={15} className="text-brand-start" />
                    </div>
                    <div className="text-[13px] font-black text-[#1E293B]">Hospital / Doctor details</div>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block text-[9px] font-black text-[#94A3B8] uppercase tracking-[0.14em] mb-1.5">Doctor name</label>
                      <input
                        value={hospForm.docName}
                        onChange={(e) => setHospForm((prev) => ({ ...prev, docName: e.target.value }))}
                        className="w-full bg-white border border-[#E2E8F0] rounded-[10px] p-2.5 px-3 text-[12px] font-bold text-[#1E293B] outline-none focus:border-brand-start/40 focus:ring-[3px] focus:ring-brand-start/5 transition-colors"
                      />
                    </div>
                    <div>
                      <label className="block text-[9px] font-black text-[#94A3B8] uppercase tracking-[0.14em] mb-1.5">Hospital name</label>
                      <input
                        value={hospForm.hospName}
                        onChange={(e) => setHospForm((prev) => ({ ...prev, hospName: e.target.value }))}
                        className="w-full bg-white border border-[#E2E8F0] rounded-[10px] p-2.5 px-3 text-[12px] font-bold text-[#1E293B] outline-none focus:border-brand-start/40 focus:ring-[3px] focus:ring-brand-start/5 transition-colors"
                      />
                    </div>
                    <div className="sm:col-span-2">
                      <label className="block text-[9px] font-black text-[#94A3B8] uppercase tracking-[0.14em] mb-1.5">Address</label>
                      <input
                        value={hospForm.hospAddr}
                        onChange={(e) => setHospForm((prev) => ({ ...prev, hospAddr: e.target.value }))}
                        className="w-full bg-white border border-[#E2E8F0] rounded-[10px] p-2.5 px-3 text-[12px] font-bold text-[#1E293B] outline-none focus:border-brand-start/40 focus:ring-[3px] focus:ring-brand-start/5 transition-colors"
                      />
                    </div>
                    <div className="sm:col-span-2">
                      <label className="block text-[9px] font-black text-[#94A3B8] uppercase tracking-[0.14em] mb-1.5">Phone</label>
                      <input
                        value={hospForm.hospPhone}
                        onChange={(e) => setHospForm((prev) => ({ ...prev, hospPhone: e.target.value }))}
                        className="w-full bg-white border border-[#E2E8F0] rounded-[10px] p-2.5 px-3 text-[12px] font-bold text-[#1E293B] outline-none focus:border-brand-start/40 focus:ring-[3px] focus:ring-brand-start/5 transition-colors"
                      />
                    </div>
                  </div>
                </div>

                <div className="bg-[#F8FAFC] border border-[#E2E8F0] rounded-2xl p-4 sm:p-[18px] px-4 sm:px-5">
                  <div className="flex items-center gap-2.5 mb-4">
                    <div className="w-[30px] h-[30px] rounded-[10px] bg-brand-start/10 flex items-center justify-center shrink-0">
                      <User size={15} className="text-brand-start" />
                    </div>
                    <div className="text-[13px] font-black text-[#1E293B]">Patient & lab tests</div>
                  </div>
                  <div className="flex items-center gap-3 bg-white border border-[#E2E8F0] rounded-xl p-3 px-4">
                    <div className="w-[42px] h-[42px] rounded-full bg-brand-start/10 text-brand-start font-black text-[13px] flex items-center justify-center text-center uppercase">
                      {initials(selPt.name)}
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="text-[13px] font-black text-[#1E293B] truncate">{selPt.name}</div>
                      <div className="text-[11px] font-semibold text-[#94A3B8] mt-1 truncate">
                        {selPt.id} &nbsp;·&nbsp; {selPt.age} yrs &nbsp;·&nbsp; {selPt.gender} &nbsp;·&nbsp; {selPt.phone}
                      </div>
                      <div className="text-[11px] font-bold text-[#64748B] mt-2">
                        Tests: <span className="font-black text-[#1E293B]">{invoiceItems.join(', ') || '—'}</span>
                      </div>
                    </div>
                  </div>
                  {fieldErrors.items && <p className="text-xs font-bold text-rose-600 mt-2">{fieldErrors.items}</p>}
                </div>

                <div className="bg-[#F8FAFC] border border-[#E2E8F0] rounded-2xl p-4 sm:p-[18px] px-4 sm:px-5">
                  <div className="flex items-center justify-between gap-3 mb-3">
                    <div className="flex items-center gap-2.5">
                      <div className="w-[30px] h-[30px] rounded-[10px] bg-brand-start/10 flex items-center justify-center shrink-0">
                        <Banknote size={15} className="text-brand-start" />
                      </div>
                      <div className="text-[13px] font-black text-[#1E293B]">Payment Mode</div>
                    </div>
                    <div className="text-[13px] font-black text-[#1E293B]">{formatInr(invoiceAmount)}</div>
                  </div>
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                    {payOptions.map((pm) => (
                      <button
                        key={pm.id}
                        type="button"
                        onClick={() => setPayMode(pm.id)}
                        className={`flex flex-col items-center gap-[5px] p-2.5 py-[11px] rounded-[12px] border-[1.5px] transition-all bg-white ${payMode === pm.id ? 'border-brand-start bg-brand-start/[0.07] ring-[3px] ring-brand-start/10' : 'border-[#E2E8F0] hover:border-brand-start hover:bg-brand-start/5'}`}
                      >
                        <div className={`w-[34px] h-[34px] rounded-[10px] flex items-center justify-center text-[17px] transition-colors ${payMode === pm.id ? 'bg-brand-start/[0.12]' : 'bg-[#F1F5F9]'}`}>
                          {pm.icon}
                        </div>
                        <div className={`text-[11px] font-extrabold ${payMode === pm.id ? 'text-brand-start' : 'text-[#64748B]'}`}>{pm.label}</div>
                      </button>
                    ))}
                  </div>
                </div>

              </div>
            )}

            <div className="flex items-center justify-between border-t border-[#E2E8F0] bg-white p-4 px-7 shrink-0">
              <div className="text-[12px] text-[#64748B] font-medium">{step === 0 ? 'Select a patient to continue' : ''}</div>
              <div className="flex items-center gap-2.5">
                <button
                  type="button"
                  onClick={step === 1 ? () => setStep(0) : closeModal}
                  className="bg-transparent border-none outline-none px-4 py-2 text-[13px] font-bold text-[#64748B] hover:bg-[#F8FAFC] hover:text-[#1E293B] rounded-[10px] transition-colors"
                >
                  {step === 1 ? 'Back' : 'Cancel'}
                </button>
                {step === 1 && (
                  <button
                    type="button"
                    onClick={generateInvoice}
                    className="flex items-center gap-2 bg-brand-gradient text-white border-none py-[10px] px-5 sm:px-[22px] rounded-[12px] text-[13px] font-bold shadow-sm transition-transform hover:-translate-y-px"
                  >
                    <CheckCircle2 size={15} strokeWidth={2.5} /> Generate Invoice
                  </button>
                )}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
