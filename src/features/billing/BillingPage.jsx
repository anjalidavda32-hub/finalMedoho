import React, { useState, useEffect, useMemo } from 'react';
import { Plus, Download, FileText, ChevronRight, X, User, ArrowRight, Building, CheckCircle2, UserPlus, CreditCard, Smartphone, Banknote, HelpCircle, Activity, SplitSquareHorizontal, FileDigit, Trash2, Search, Eye, Calendar, Filter } from 'lucide-react';
import { PATIENTS, FEE_PRESETS, getInvoices, addInvoice, updateInvoiceStatus, subscribeInvoices } from './mockBillingStore';
import ExcelJS from 'exceljs';
import { isDateInExportRange, exportRangeLabel } from '../../utils/exportDateRange';
import ReportExportModal from '../reports/components/ReportExportModal';
import { matchesMultiWordQuery } from '../../utils/textSearch';

const inr = (n) => '₹' + Math.round(n).toLocaleString('en-IN');
const initials = (s) => s.trim().split(' ').map(w => w[0]).slice(0, 2).join('').toUpperCase();
/** YYYY-MM-DD for list UI when `date` is full ISO string */
const displayInvoiceDate = (d) => {
    if (d == null || d === '') return '—';
    const s = String(d);
    const m = s.match(/^(\d{4}-\d{2}-\d{2})/);
    return m ? m[1] : s;
};

const BillingPage = () => {
    const [invoices, setInvoices] = useState([]);
    
    // Toast
    const [toastMsg, setToastMsg] = useState('');
    const [exportPickerOpen, setExportPickerOpen] = useState(false);
    const [listDateFilter, setListDateFilter] = useState('');
    const [invoiceListSearch, setInvoiceListSearch] = useState('');
    const [paymentFilter, setPaymentFilter] = useState('all'); // all | paid | pending

    // Preview
    const [previewHtml, setPreviewHtml] = useState(null);
    const [previewInv, setPreviewInv] = useState(null);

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

    const showToast = (msg) => {
        setToastMsg(msg);
        setTimeout(() => setToastMsg(''), 3000);
    };

    const markAsPaid = (id) => {
        updateInvoiceStatus(id, 'paid');
        setInvoices(getInvoices());
        showToast(`Invoice ${id} marked as paid!`);
    };

    const exportToExcel = async (exportTimeRange) => {
        const rows = invoices.filter((inv) => isDateInExportRange(inv.date, exportTimeRange));
        if (rows.length === 0) {
            showToast('No invoices in the selected time range.');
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
        
        showToast('Invoices exported successfully!');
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

    const selectPatient = (id) => {
        setSelPt(PATIENTS.find(p => p.id === id));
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
            fees: fees.map(f => ({ t: f.t, d: f.d, a: f.a })),
            payMode: finalMode,
            payLabel: finalLabel,
            paySplits: finalSplits
        };

        addInvoice(newInv);
        setInvoices(getInvoices());
        closeModal();
        showToast('Invoice INV-' + num + ' generated!');
    };

    const openPreview = (invId) => {
        const inv = invoices.find(i => i.id === invId);
        if (!inv) return;

        const sC = inv.status === 'paid' ? '#16a34a' : '#d97706';
        const sBg = inv.status === 'paid' ? '#f0fdf4' : '#fffbeb';
        const sBd = inv.status === 'paid' ? '#dcfce7' : '#fde68a';
        
        const pm = inv.payMode || 'cash';
        const pmLabel = inv.payLabel || (pm === 'cash' ? 'Cash' : pm === 'card' ? 'Card / Debit / Credit' : pm === 'upi' ? 'UPI / Online' : 'Split Payment');
        const pmIcon = pm === 'cash' ? '💵' : pm === 'card' ? '💳' : pm === 'upi' ? '📱' : '⚡';
        const pmC = pm === 'cash' ? '#16a34a' : pm === 'card' ? '#6366f1' : pm === 'upi' ? '#f59e0b' : '#1a6b8a';
        const pmBg = pm === 'cash' ? '#f0fdf4' : pm === 'card' ? '#eef2ff' : pm === 'upi' ? '#fffbeb' : '#e0f7f6';
        const pmBd = pm === 'cash' ? '#dcfce7' : pm === 'card' ? '#c7d2fe' : pm === 'upi' ? '#fde68a' : '#b2e8e8';

        const feeRows = inv.fees.map((f, i) => `
            <tr style="background:${i % 2 === 0 ? '#F8FAFC' : '#fff'}">
                <td style="padding:11px 16px;font-size:13px;color:#1E293B;font-weight:600">${i + 1}</td>
                <td style="padding:11px 16px;font-size:13px;color:#1E293B;font-weight:700">${f.t}</td>
                <td style="padding:11px 16px;font-size:13px;color:#64748B">${f.d || '—'}</td>
                <td style="padding:11px 16px;font-size:13px;color:#1E293B;font-weight:900;text-align:right">${inr(f.a)}</td>
            </tr>
        `).join('');

        let splitHtml = '';
        if (pm === 'split' && inv.paySplits) {
            const s = inv.paySplits;
            const cards = [
                s.cash > 0 ? `<div style="flex:1;text-align:center;padding:12px 8px;background:#fff;border-radius:10px;border:1px solid #E2E8F0"><div style="font-size:22px;margin-bottom:4px">💵</div><div style="font-size:11px;color:#64748B;font-weight:600;margin-bottom:3px">Cash</div><div style="font-size:14px;font-weight:900;color:#1E293B">${inr(s.cash)}</div></div>` : '',
                s.upi > 0 ? `<div style="flex:1;text-align:center;padding:12px 8px;background:#fff;border-radius:10px;border:1px solid #E2E8F0"><div style="font-size:22px;margin-bottom:4px">📱</div><div style="font-size:11px;color:#64748B;font-weight:600;margin-bottom:3px">UPI</div><div style="font-size:14px;font-weight:900;color:#1E293B">${inr(s.upi)}</div></div>` : '',
                s.card > 0 ? `<div style="flex:1;text-align:center;padding:12px 8px;background:#fff;border-radius:10px;border:1px solid #E2E8F0"><div style="font-size:22px;margin-bottom:4px">💳</div><div style="font-size:11px;color:#64748B;font-weight:600;margin-bottom:3px">Card</div><div style="font-size:14px;font-weight:900;color:#1E293B">${inr(s.card)}</div></div>` : ''
            ].filter(Boolean).join('');
            
            if (cards) {
                splitHtml = `<div style="margin-top:14px;padding:16px 20px;background:#f0f9ff;border:1px solid #bae6fd;border-radius:12px"><div style="font-size:10px;font-weight:900;text-transform:uppercase;letter-spacing:.12em;color:#0284c7;margin-bottom:12px">Split Payment Breakdown</div><div style="display:flex;gap:12px">${cards}</div></div>`;
            }
        }

        const html = `<!DOCTYPE html><html><head><meta charset="UTF-8"><title>Invoice ${inv.id} – ${inv.name}</title>
<style>*{box-sizing:border-box;margin:0;padding:0}body{font-family:'Inter',system-ui,Arial,sans-serif;background:#fff;color:#1E293B;-webkit-print-color-adjust:exact;print-color-adjust:exact}@page{size:A4;margin:0}.page{width:210mm;min-height:297mm;display:flex;flex-direction:column}.hdr{background:linear-gradient(135deg,#1a6b8a,#2ab5b5);padding:36px 48px 30px;color:#fff}.hdr-top{display:flex;justify-content:space-between;align-items:flex-start;margin-bottom:26px}.brand{font-size:30px;font-weight:900;letter-spacing:-1px}.brand span{opacity:.75}.inv-label{text-align:right}.inv-label h1{font-size:26px;font-weight:900;color:#fff}.inv-label .num{font-size:14px;font-weight:700;color:rgba(255,255,255,.7);margin-top:4px}.hdr-meta{display:flex;gap:44px}.mg label{font-size:10px;font-weight:700;text-transform:uppercase;letter-spacing:.12em;color:rgba(255,255,255,.6);display:block;margin-bottom:3px}.mg p{font-size:13px;font-weight:700;color:#fff}.pill{display:inline-block;padding:4px 13px;border-radius:999px;font-size:11px;font-weight:900;text-transform:uppercase;letter-spacing:.06em}.body{padding:34px 48px;flex:1}.ig{display:grid;grid-template-columns:1fr 1fr;gap:22px;margin-bottom:28px}.ib{background:#F8FAFC;border:1px solid #E2E8F0;border-radius:14px;padding:18px 20px}.ibt{display:flex;align-items:center;gap:7px;margin-bottom:13px}.ibt .dot{width:8px;height:8px;border-radius:50%;background:linear-gradient(135deg,#1a6b8a,#2ab5b5)}.ibt span{font-size:10px;font-weight:900;text-transform:uppercase;letter-spacing:.12em;color:#94A3B8}.ir{display:flex;justify-content:space-between;margin-bottom:7px}.ir:last-child{margin-bottom:0}.ir .l{font-size:11px;font-weight:600;color:#94A3B8;width:90px;flex-shrink:0}.ir .v{font-size:12px;font-weight:700;color:#1E293B;text-align:right;flex:1}.st{font-size:12px;font-weight:900;text-transform:uppercase;letter-spacing:.1em;color:#94A3B8;margin-bottom:12px}table{width:100%;border-collapse:collapse;border-radius:12px;overflow:hidden;border:1px solid #E2E8F0}thead tr{background:linear-gradient(135deg,#1a6b8a,#2ab5b5)}thead th{padding:12px 16px;text-align:left;font-size:10px;font-weight:900;text-transform:uppercase;letter-spacing:.1em;color:rgba(255,255,255,.9)}thead th:last-child{text-align:right}tfoot td{padding:13px 16px;font-size:13px;font-weight:900;background:linear-gradient(135deg,#1a6b8a,#2ab5b5);color:#fff;text-align:right}tfoot td:first-child{text-align:left;font-weight:700;color:rgba(255,255,255,.85)}.pm-box{margin-top:18px;padding:16px 20px;border-radius:14px;display:flex;align-items:center;justify-content:space-between}.ftr{padding:20px 48px 26px;border-top:1px solid #E2E8F0;margin-top:auto}.ftr-inner{display:flex;align-items:center;justify-content:space-between}.note{font-size:11px;color:#94A3B8;max-width:340px;line-height:1.65}.pw{text-align:right}.pw-lbl{font-size:9px;font-weight:700;text-transform:uppercase;letter-spacing:.14em;color:#94A3B8;margin-bottom:3px}.pw-brand{font-size:17px;font-weight:900;letter-spacing:-0.4px;color:#1E293B}.pw-brand span{background:linear-gradient(135deg,#1a6b8a,#2ab5b5);-webkit-background-clip:text;-webkit-text-fill-color:transparent}.pw-tag{font-size:10px;color:#94A3B8;margin-top:2px}</style></head>
<body><div class="page">
<div class="hdr">
  <div class="hdr-top">
    <div>
      <div class="brand">Med<span>oho</span></div>
      <div style="font-size:12px;font-weight:600;color:rgba(255,255,255,.65);margin-top:5px">${inv.hospName}</div>
      <div style="font-size:11px;color:rgba(255,255,255,.5);margin-top:2px">${inv.hospAddr}</div>
      <div style="font-size:11px;color:rgba(255,255,255,.5);margin-top:2px">${inv.hospPhone}</div>
    </div>
    <div class="inv-label">
      <h1>INVOICE</h1><div class="num">${inv.id}</div>
      <div style="margin-top:10px"><span class="pill" style="background:${sBg};color:${sC};border:1.5px solid ${sBd}">${inv.status.toUpperCase()}</span></div>
    </div>
  </div>
  <div class="hdr-meta">
    <div class="mg"><label>Invoice Date</label><p>${inv.date}</p></div>
    <div class="mg"><label>Attending Doctor</label><p>${inv.docName}</p></div>
    <div class="mg"><label>Department</label><p>${inv.dept}</p></div>
  </div>
</div>
<div class="body">
  <div class="ig">
    <div class="ib">
      <div class="ibt"><div class="dot"></div><span>Patient Information</span></div>
      <div class="ir"><span class="l">Name</span><span class="v">${inv.name}</span></div>
      <div class="ir"><span class="l">Patient ID</span><span class="v">${inv.patientId}</span></div>
      <div class="ir"><span class="l">Age</span><span class="v">${inv.patientAge} yrs</span></div>
      <div class="ir"><span class="l">Gender</span><span class="v">${inv.patientGender}</span></div>
      <div class="ir"><span class="l">Phone</span><span class="v">${inv.patientPhone}</span></div>
    </div>
    <div class="ib">
      <div class="ibt"><div class="dot"></div><span>Billing Summary</span></div>
      <div class="ir"><span class="l">Invoice No.</span><span class="v">${inv.id}</span></div>
      <div class="ir"><span class="l">Issue Date</span><span class="v">${inv.date}</span></div>
      <div class="ir"><span class="l">Status</span><span class="v"><span class="pill" style="padding:2px 10px;font-size:10px;background:${sBg};color:${sC};border:1px solid ${sBd}">${inv.status}</span></span></div>
      <div class="ir"><span class="l">Payment via</span><span class="v"><span class="pill" style="padding:2px 10px;font-size:10px;background:${pmBg};color:${pmC};border:1px solid ${pmBd}">${pmIcon} ${pmLabel}</span></span></div>
      <div class="ir" style="margin-top:10px;padding-top:10px;border-top:1px solid #E2E8F0"><span class="l" style="font-weight:900;color:#1E293B;font-size:13px">Total</span><span class="v" style="font-size:16px;font-weight:900;color:#1a6b8a">${inr(inv.amount)}</span></div>
    </div>
  </div>
  <div class="st">Fee Breakdown</div>
  <table><thead><tr><th style="width:40px">#</th><th>Fee Type</th><th>Description</th><th style="text-align:right">Amount</th></tr></thead><tbody>${feeRows}</tbody><tfoot><tr><td colspan="3">Total Amount</td><td>${inr(inv.amount)}</td></tr></tfoot></table>
  <div class="pm-box" style="background:${pmBg};border:1.5px solid ${pmBd}">
    <div style="display:flex;align-items:center;gap:14px">
      <div style="font-size:28px">${pmIcon}</div>
      <div>
        <div style="font-size:10px;font-weight:900;text-transform:uppercase;letter-spacing:.12em;color:${pmC};margin-bottom:5px">Payment Mode</div>
        <div style="font-size:15px;font-weight:900;color:#1E293B">${pmLabel}</div>
        <div style="font-size:11px;font-weight:600;color:#64748B;margin-top:2px">Payment received via ${pmLabel}</div>
      </div>
    </div>
    <div style="text-align:right">
      <div style="font-size:10px;font-weight:600;color:#94A3B8;margin-bottom:3px">Amount Paid</div>
      <div style="font-size:22px;font-weight:900;color:${pmC}">${inr(inv.amount)}</div>
    </div>
  </div>
  ${splitHtml}
</div>
<div class="ftr">
  <div class="ftr-inner">
    <div class="note"><b>Note</b>This is a computer-generated invoice and does not require a physical signature. For queries, contact ${inv.hospPhone}.</div>
    <div class="pw">
      <div class="pw-lbl">Powered by</div>
      <div class="pw-brand">Med<span>oho</span></div>
      <div class="pw-tag">Healthcare Management Platform</div>
    </div>
  </div>
</div>
</div></body></html>`;

        setPreviewHtml(html);
        setPreviewInv(inv);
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
        ? PATIENTS.filter((p) =>
              matchesMultiWordQuery(`${p.name} ${p.id} ${p.phone ?? ''} ${p.dept ?? ''}`, ptSearch)
          )
        : PATIENTS;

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

            {/* Toast */}
            {toastMsg && (
                <div className="fixed bottom-4 left-4 right-4 z-[200] flex items-center justify-center gap-2.5 rounded-2xl border-2 border-white bg-[#10b981] px-5 py-3 text-[13px] font-medium text-white shadow-[0_8px_24px_rgba(16,185,129,0.3)] animate-fade-in-up sm:left-auto sm:right-6 sm:justify-start">
                    <CheckCircle2 size={16} strokeWidth={2.5} />
                    <span>{toastMsg}</span>
                </div>
            )}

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
                        filteredInvoices.map((inv, idx) => (
                            <div
                                key={inv.id}
                                className={`flex flex-col gap-3 p-4 transition-colors hover:bg-[#F8FAFC] sm:flex-row sm:items-center sm:gap-3 sm:px-5 md:px-6 lg:px-7 sm:py-[18px] ${
                                    idx !== filteredInvoices.length - 1 ? 'border-b border-[#F1F5F9]' : ''
                                }`}
                            >
                                <div className="min-w-0 flex-1">
                                    <div className="truncate text-[14px] font-bold text-[#1E293B]">
                                        {inv.name || '—'}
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
                                <div className="flex min-w-0 flex-wrap items-center gap-2 sm:ml-auto sm:w-auto sm:flex-nowrap sm:justify-end sm:gap-2.5 md:gap-3">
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
                                            <CheckCircle2 size={14} /> <span className="hidden sm:inline">Mark Paid</span><span className="sm:hidden">Paid</span>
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
                        ))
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
                                <Download size={15} strokeWidth={2.5} /> Download PDF
                            </button>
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
