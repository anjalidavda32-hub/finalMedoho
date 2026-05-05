import React from 'react';
import { ReceiptText } from 'lucide-react';
import { getReportLineItems } from './invoicePreviewHtml';

const toBillDate = (d) => {
    if (!d) return new Date();
    // Handle `YYYY-MM-DD` consistently across browsers.
    if (typeof d === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(d)) return new Date(`${d}T00:00:00`);
    return new Date(d);
};

const formatSplit = (inv) => {
    if (inv?.payMode !== 'split' || !inv?.paySplits) return [];
    const s = inv.paySplits;
    return [
        { mode: 'CASH', amount: Number(s.cash) || 0 },
        { mode: 'UPI', amount: Number(s.upi) || 0 },
        { mode: 'CARD', amount: Number(s.card) || 0 }
    ].filter((x) => x.amount > 0);
};

const invoiceToBill = (inv) => {
    const reports = getReportLineItems(inv);
    const title =
        (reports[0]?.name ? String(reports[0].name) : null) ||
        (inv?.fees?.[0]?.d ? String(inv.fees[0].d) : null) ||
        (inv?.fees?.[0]?.t ? String(inv.fees[0].t) : null) ||
        'Clinical Invoice';

    const nonReportFees = (inv?.fees || []).filter(
        (f) => f.t !== 'Lab Test Fees' && f.t !== 'X-Ray / Imaging Fees'
    );
    const feeItems = nonReportFees.map((f) => ({
        desc: f?.t ? `${f.t}${f.d ? `: ${f.d}` : ''}` : (f?.d || '—'),
        price: Number(f?.a) || 0
    }));

    const reportItems = reports.map((r) => ({
        desc: `Report: ${r.name}`,
        price: Number(r.fee) || 0
    }));

    const allFeeItems = (inv?.fees || []).map((f) => ({
        desc: f?.t ? `${f.t}${f.d ? `: ${f.d}` : ''}` : (f?.d || '—'),
        price: Number(f?.a) || 0
    }));

    return {
        title,
        id: inv?.id,
        reportCount: reports.length,
        status: inv?.status === 'paid' ? 'Paid' : 'Unpaid',
        doctorName: inv?.docName,
        paymentMode: inv?.payMode ? String(inv.payMode).toUpperCase() : '',
        splitPayments: formatSplit(inv),
        date: inv?.date,
        total: Number(inv?.amount) || 0,
        items: reportItems.length ? [...reportItems, ...feeItems] : allFeeItems
    };
};

const BillCard = ({ invoice }) => {
    const bill = invoiceToBill(invoice);

    return (
        <div className="bg-white border border-slate-100 rounded-[32px] p-8 space-y-6 hover:shadow-lg transition-all group overflow-hidden relative">
            <div className="flex items-center justify-between">
                <div className="flex items-center gap-4">
                    <div className="w-14 h-14 bg-emerald-50 rounded-2xl flex items-center justify-center border border-emerald-100 text-emerald-600 shadow-sm">
                        <ReceiptText size={24} />
                    </div>
                    <div>
                        <h4 className="font-black text-slate-900 text-lg leading-tight">
                            {bill.title || 'Clinical Invoice'}
                        </h4>
                        <div className="flex flex-wrap items-center gap-2 mt-1">
                            <span className="text-[9px] font-black text-slate-400 bg-slate-100 px-2.5 py-1 rounded-lg uppercase tracking-widest">
                                #{bill.id}
                            </span>
                            {bill.reportCount > 0 && (
                                <span className="text-[9px] font-black text-[#1a6b8a] bg-[#e0f7f6] px-2.5 py-1 rounded-lg uppercase tracking-widest">
                                    {bill.reportCount} report{bill.reportCount === 1 ? '' : 's'}
                                </span>
                            )}
                            <span
                                className={`text-[9px] font-black uppercase tracking-widest px-2.5 py-1 rounded-lg ${
                                    bill.status === 'Paid'
                                        ? 'bg-emerald-100 text-emerald-600'
                                        : 'bg-rose-100 text-rose-600'
                                }`}
                            >
                                {bill.status}
                            </span>
                        </div>
                        {bill.doctorName && (
                            <p className="text-[10px] font-bold text-slate-500 mt-1">{bill.doctorName}</p>
                        )}
                        {bill.paymentMode === 'SPLIT' &&
                        Array.isArray(bill.splitPayments) &&
                        bill.splitPayments.length > 0 ? (
                            <p className="text-[10px] font-black text-[#2ab5b5] uppercase tracking-wider mt-1">
                                Split:{' '}
                                {bill.splitPayments
                                    .map((s) => `${s.mode} ₹${Number(s.amount).toFixed(0)}`)
                                    .join(' · ')}
                            </p>
                        ) : bill.paymentMode ? (
                            <p className="text-[10px] font-bold text-slate-400 mt-1 uppercase tracking-wider">
                                Paid via {bill.paymentMode}
                            </p>
                        ) : null}
                    </div>
                </div>
                <div className="text-right">
                    <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest">
                        {toBillDate(bill.date).toLocaleDateString('en-GB', {
                            day: 'numeric',
                            month: 'short',
                            year: 'numeric'
                        })}
                    </p>
                    <p className="text-xl font-black text-slate-900 mt-1">₹{bill.total.toFixed(2)}</p>
                </div>
            </div>

            <div className="bg-slate-50 p-6 rounded-[28px] space-y-3">
                {(bill.items || []).map((item, idx) => (
                    <div key={idx} className="flex justify-between items-center text-xs font-bold">
                        <span className="text-slate-500">{item.desc}</span>
                        <span className="text-slate-900 tracking-tight">
                            ₹{(parseFloat(item.price) || 0).toFixed(2)}
                        </span>
                    </div>
                ))}
            </div>
        </div>
    );
};

export default BillCard;

