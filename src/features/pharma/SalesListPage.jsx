import React, { useEffect, useState } from 'react';
import ExcelJS from 'exceljs';
import { Search, Eye, FileText, X, Download, ChevronDown } from 'lucide-react';
import { getSales } from './mockPharmaStore';
import { toast } from '../../components/Toast';

const SalesListPage = () => {
  const [sales, setSales] = useState([]);
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedSale, setSelectedSale] = useState(null);
  const [exportModal, setExportModal] = useState({
    open: false,
    mode: 'month',
    from: '',
    to: '',
  });

  function loadData() {
    setSales(getSales());
  }

  useEffect(() => {
    loadData();
    const handleStoreChange = () => loadData();
    window.addEventListener('medoho-pharma-store-changed', handleStoreChange);
    return () => window.removeEventListener('medoho-pharma-store-changed', handleStoreChange);
  }, []);

  const filteredSales = sales.filter(s => 
    s.id.toLowerCase().includes(searchTerm.toLowerCase()) || 
    (s.patientName || '').toLowerCase().includes(searchTerm.toLowerCase())
  );

  const money = (value) => `₹${Number(value || 0).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
  const splitParts = selectedSale?.paySplits
    ? [
        Number(selectedSale.paySplits.cash || 0) > 0 ? `Cash ${money(selectedSale.paySplits.cash)}` : '',
        Number(selectedSale.paySplits.card || 0) > 0 ? `Card ${money(selectedSale.paySplits.card)}` : '',
        Number(selectedSale.paySplits.upi || 0) > 0 ? `UPI ${money(selectedSale.paySplits.upi)}` : '',
      ].filter(Boolean)
    : [];
  const selectedTaxAmount = Number(
    selectedSale?.taxAmount ??
    Math.max(
      0,
      Number(selectedSale?.totalAmount || 0) -
      (Number(selectedSale?.subtotal || 0) - Number(selectedSale?.discountAmount || 0))
    )
  );
  const selectedTaxPercent = Number(
    selectedSale?.taxPercent ??
    (
      Number(selectedSale?.subtotal || 0) - Number(selectedSale?.discountAmount || 0)
    ) > 0
      ? (selectedTaxAmount * 100) / (Number(selectedSale?.subtotal || 0) - Number(selectedSale?.discountAmount || 0))
      : 0
  );

  const getRangeDates = ({ mode, from, to }) => {
    const today = new Date();
    today.setHours(23, 59, 59, 999);
    const start = new Date(today);
    if (mode === 'week') {
      start.setDate(today.getDate() - 6);
      start.setHours(0, 0, 0, 0);
      return { fromDate: start, toDate: today };
    }
    if (mode === 'month') {
      start.setMonth(today.getMonth() - 1);
      start.setHours(0, 0, 0, 0);
      return { fromDate: start, toDate: today };
    }
    if (mode === 'year') {
      start.setFullYear(today.getFullYear() - 1);
      start.setHours(0, 0, 0, 0);
      return { fromDate: start, toDate: today };
    }
    const f = from ? new Date(from) : null;
    const t = to ? new Date(to) : null;
    if (f) f.setHours(0, 0, 0, 0);
    if (t) t.setHours(23, 59, 59, 999);
    return { fromDate: f, toDate: t };
  };

  const inRange = (value, fromDate, toDate) => {
    const t = new Date(value).getTime();
    if (!Number.isFinite(t)) return false;
    if (fromDate && t < fromDate.getTime()) return false;
    if (toDate && t > toDate.getTime()) return false;
    return true;
  };

  const downloadSalesExcel = async () => {
    if (exportModal.mode === 'custom') {
      if (!exportModal.from || !exportModal.to) {
        toast.error('Please select both From and To dates.');
        return;
      }
      if (new Date(exportModal.from).getTime() > new Date(exportModal.to).getTime()) {
        toast.error('From date cannot be after To date.');
        return;
      }
    }
    const { fromDate, toDate } = getRangeDates(exportModal);
    const rows = sales.filter((s) => inRange(s.date, fromDate, toDate));
    if (!rows.length) {
      toast.error('No sales found in selected range.');
      return;
    }

    const wb = new ExcelJS.Workbook();
    const summary = wb.addWorksheet('Sales Summary');
    summary.columns = [
      { header: 'Invoice No', key: 'id', width: 16 },
      { header: 'Date', key: 'date', width: 14 },
      { header: 'Patient Name', key: 'patientName', width: 22 },
      { header: 'Phone', key: 'patientPhone', width: 16 },
      { header: 'Address', key: 'patientAddress', width: 28 },
      { header: 'Payment Method', key: 'paymentMethod', width: 20 },
      { header: 'Split Cash', key: 'splitCash', width: 12 },
      { header: 'Split Card', key: 'splitCard', width: 12 },
      { header: 'Split UPI', key: 'splitUpi', width: 12 },
      { header: 'Subtotal', key: 'subtotal', width: 12 },
      { header: 'Discount %', key: 'discountPercent', width: 12 },
      { header: 'Discount Amount', key: 'discountAmount', width: 14 },
      { header: 'GST %', key: 'taxPercent', width: 10 },
      { header: 'GST Amount', key: 'taxAmount', width: 12 },
      { header: 'Total Amount', key: 'totalAmount', width: 14 },
      { header: 'Total Items', key: 'totalItems', width: 12 },
    ];
    rows.forEach((s) => {
      summary.addRow({
        id: s.id || '—',
        date: s.date || '—',
        patientName: s.patientName || 'Walk-in',
        patientPhone: s.patientPhone || '—',
        patientAddress: s.patientAddress || '—',
        paymentMethod: s.paymentMethod || s.payLabel || 'Cash',
        splitCash: Number(s.paySplits?.cash || 0),
        splitCard: Number(s.paySplits?.card || 0),
        splitUpi: Number(s.paySplits?.upi || 0),
        subtotal: Number(s.subtotal || 0),
        discountPercent: Number(s.discountPercent || 0),
        discountAmount: Number(s.discountAmount || 0),
        taxPercent: Number(s.taxPercent || 0),
        taxAmount: Number(s.taxAmount || 0),
        totalAmount: Number(s.totalAmount || 0),
        totalItems: Number(s.totalItems || (s.items || []).length || 0),
      });
    });
    summary.getRow(1).font = { bold: true };

    const items = wb.addWorksheet('Sales Items');
    items.columns = [
      { header: 'Invoice No', key: 'invoice', width: 16 },
      { header: 'Date', key: 'date', width: 14 },
      { header: 'Patient Name', key: 'patientName', width: 22 },
      { header: 'Medicine Name', key: 'name', width: 28 },
      { header: 'Qty', key: 'qty', width: 10 },
      { header: 'Unit Price', key: 'unitPrice', width: 12 },
      { header: 'Line Total', key: 'lineTotal', width: 12 },
      { header: 'GST %', key: 'gstPercent', width: 10 },
      { header: 'Payment Mode', key: 'paymentMethod', width: 20 },
    ];
    rows.forEach((s) => {
      (s.items || []).forEach((it) => {
        const qty = Number(it.qty ?? it.quantity ?? 0);
        const unitPrice = Number(it.sellingPrice ?? it.price ?? 0);
        items.addRow({
          invoice: s.id || '—',
          date: s.date || '—',
          patientName: s.patientName || 'Walk-in',
          name: it.name || '—',
          qty,
          unitPrice,
          lineTotal: Number(it.total ?? qty * unitPrice),
          gstPercent: Number(s.taxPercent || 0),
          paymentMethod: s.paymentMethod || s.payLabel || 'Cash',
        });
      });
    });
    items.getRow(1).font = { bold: true };

    const buffer = await wb.xlsx.writeBuffer();
    const blob = new Blob([buffer], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `sales-history-${new Date().toISOString().slice(0, 10)}.xlsx`;
    a.click();
    URL.revokeObjectURL(url);
    setExportModal((p) => ({ ...p, open: false }));
    toast.success('Sales Excel downloaded.');
  };

  return (
    <div className="bg-[#F8FAFC] min-h-full p-4 md:p-6 lg:p-7 relative">
      <div className="max-w-[1500px] mx-auto">
        
        {/* Header Section */}
        <div className="mb-6 flex items-start justify-between gap-4 flex-col sm:flex-row">
          <div>
            <h1 className="text-3xl md:text-[34px] leading-tight font-black text-[#0F172A] tracking-tight">Sales History</h1>
          </div>
          <button
            type="button"
            onClick={() => setExportModal({ open: true, mode: 'month', from: '', to: '' })}
            className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-[#0D4A71] to-[#2A9AA6] px-4 py-2.5 text-sm font-black text-white shadow-sm hover:opacity-95"
          >
            <Download size={16} />
            Download Excel
          </button>
        </div>

        {/* Toolbar */}
        <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-4 mb-6">
          <div className="relative flex-1 max-w-md">
            <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 text-[#94A3B8]" size={18} />
            <input
              type="text"
              placeholder="Search by invoice number or patient..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full pl-10 pr-4 py-2.5 bg-white border border-[#E2E8F0] rounded-xl text-sm font-bold text-[#0F172A] placeholder-[#94A3B8] focus:outline-none focus:ring-2 focus:ring-brand-start/20 focus:border-brand-start transition-all"
            />
          </div>
        </div>

        {/* Sales Table */}
        <div className="bg-white rounded-2xl border border-[#E2E8F0] shadow-sm overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[800px] border-collapse text-center">
              <thead>
                <tr className="border-b border-[#E2E8F0] bg-slate-50/50">
                  <th className="px-5 py-4 text-[10px] font-bold uppercase tracking-[0.15em] text-[#64748B]">Invoice No</th>
                  <th className="px-5 py-4 text-[10px] font-bold uppercase tracking-[0.15em] text-[#64748B]">Patient</th>
                  <th className="px-5 py-4 text-[10px] font-bold uppercase tracking-[0.15em] text-[#64748B]">Date</th>
                  <th className="px-5 py-4 text-[10px] font-bold uppercase tracking-[0.15em] text-[#64748B]">Total Items</th>
                  <th className="px-5 py-4 text-[10px] font-bold uppercase tracking-[0.15em] text-[#64748B]">Payment</th>
                  <th className="px-5 py-4 text-[10px] font-bold uppercase tracking-[0.15em] text-[#64748B]">Total Amount</th>
                  <th className="px-5 py-4 text-[10px] font-bold uppercase tracking-[0.15em] text-[#64748B]">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E2E8F0]">
                {filteredSales.length > 0 ? (
                  filteredSales.map((sale) => (
                    <tr key={sale.id} className="hover:bg-slate-50/50 transition-colors">
                      <td className="px-5 py-4 align-middle">
                        <span className="inline-flex items-center justify-center gap-1.5 px-2.5 py-1 rounded-md text-[11px] font-bold bg-[#F1F5F9] text-[#475569] border border-[#E2E8F0]">
                          <FileText size={12} />
                          {sale.id}
                        </span>
                      </td>
                      <td className="px-5 py-4 align-middle">
                        <div className="mx-auto max-w-[260px] text-[13px] font-bold text-[#0F172A]">{sale.patientName || 'Walk-in'}</div>
                        <div className="mx-auto max-w-[260px] text-[11px] font-medium text-[#64748B]">{sale.patientPhone || '—'}</div>
                        <div className="mx-auto max-w-[260px] text-[11px] font-medium text-[#64748B]">{sale.patientAddress || '—'}</div>
                      </td>
                      <td className="px-5 py-4 align-middle text-[13px] font-bold text-[#0F172A]">
                        {new Date(sale.date).toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' })}
                      </td>
                      <td className="px-5 py-4 align-middle text-[13px] font-bold text-[#64748B]">
                        {sale.totalItems} items
                      </td>
                      <td className="px-5 py-4 align-middle text-[13px] font-bold text-[#64748B]">
                        <div>{sale.paymentMethod || sale.payLabel || 'Cash'}</div>
                        {sale.payMode === 'split' && sale.paySplits && (
                          <div className="mt-0.5 text-[10px] font-black text-[#0f766e]">
                            {[
                              Number(sale.paySplits.cash || 0) > 0 ? `C ${Number(sale.paySplits.cash)}` : '',
                              Number(sale.paySplits.card || 0) > 0 ? `Card ${Number(sale.paySplits.card)}` : '',
                              Number(sale.paySplits.upi || 0) > 0 ? `UPI ${Number(sale.paySplits.upi)}` : '',
                            ].filter(Boolean).join(' · ')}
                          </div>
                        )}
                      </td>
                      <td className="px-5 py-4 align-middle text-[13px] font-black tabular-nums text-[#164264]">
                        ₹{Number(sale.totalAmount || 0).toLocaleString(undefined, { minimumFractionDigits: 2 })}
                      </td>
                      <td className="px-5 py-4 align-middle">
                        <div className="flex justify-center">
                          <button
                            type="button"
                            onClick={() => setSelectedSale(sale)}
                            className="p-1.5 text-slate-400 hover:text-brand-start hover:bg-slate-100 rounded-lg transition-colors inline-flex"
                            title="View Details"
                          >
                            <Eye size={18} />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))
                ) : (
                  <tr>
                    <td colSpan="7" className="px-5 py-12 text-center text-slate-500 font-medium text-sm">
                      No sales found.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>

      </div>

      {/* View Sale Modal */}
      {selectedSale && (
        <>
          <div 
            className="fixed inset-0 bg-slate-900/40 backdrop-blur-[2px] z-[70]"
            onClick={() => setSelectedSale(null)}
          />
          <div className="fixed inset-y-0 right-0 w-full md:w-[600px] bg-white shadow-2xl border-l border-slate-200 z-[80] transform transition-transform flex flex-col">
            <div className="p-6 border-b border-slate-200 flex items-center justify-between shrink-0">
              <div>
                <p className="text-[10px] font-bold uppercase tracking-widest text-[#94A3B8]">
                  Sale Details
                </p>
                <h2 className="text-xl font-black text-[#0F172A] mt-1 flex items-center gap-2">
                  <FileText size={20} className="text-brand-start" /> {selectedSale.id}
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setSelectedSale(null)}
                className="p-2 rounded-xl text-slate-400 hover:bg-slate-50 hover:text-rose-600 transition-colors"
              >
                <X size={20} />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto p-6 space-y-6">
              
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="p-4 bg-slate-50 rounded-xl border border-slate-100 sm:col-span-2">
                  <span className="text-[10px] font-bold uppercase tracking-widest text-[#64748B] block mb-1">Sold To</span>
                  <span className="text-sm font-black text-[#0F172A]">
                    {selectedSale.patientName || 'Walk-in'}
                  </span>
                  <p className="text-xs font-bold text-[#64748B] mt-1">
                    Phone: {selectedSale.patientPhone || '—'}
                  </p>
                  <p className="text-xs font-bold text-[#64748B] mt-1">
                    Address: {selectedSale.patientAddress || '—'}
                  </p>
                </div>
                <div className="p-4 bg-slate-50 rounded-xl border border-slate-100">
                  <span className="text-[10px] font-bold uppercase tracking-widest text-[#64748B] block mb-1">Date & Time</span>
                  <span className="text-sm font-black text-[#0F172A]">
                    {new Date(selectedSale.date).toLocaleString('en-GB')}
                  </span>
                </div>
                <div className="p-4 bg-slate-50 rounded-xl border border-slate-100">
                  <span className="text-[10px] font-bold uppercase tracking-widest text-[#64748B] block mb-1">Payment Method</span>
                  <span className="text-sm font-black text-[#0F172A]">
                    {selectedSale.paymentMethod || selectedSale.payLabel || 'Cash'}
                  </span>
                  {selectedSale.payMode === 'split' && splitParts.length > 0 && (
                    <div className="mt-2 space-y-1">
                      <p className="text-[10px] font-black uppercase tracking-widest text-[#0f766e]">Split Breakdown</p>
                      {splitParts.map((line) => (
                        <p key={line} className="text-[11px] font-bold text-[#0f766e]">{line}</p>
                      ))}
                    </div>
                  )}
                </div>
              </div>

              <div>
                <h3 className="text-sm font-black text-[#0F172A] mb-3">Items Sold</h3>
                <div className="border border-slate-200 rounded-xl overflow-hidden">
                  <table className="w-full text-left">
                    <thead>
                      <tr className="bg-slate-50 border-b border-slate-200">
                        <th className="px-4 py-2.5 text-[10px] font-bold uppercase tracking-widest text-[#64748B]">Item</th>
                        <th className="px-4 py-2.5 text-[10px] font-bold uppercase tracking-widest text-[#64748B]">Qty</th>
                        <th className="px-4 py-2.5 text-[10px] font-bold uppercase tracking-widest text-[#64748B]">Price</th>
                        <th className="px-4 py-2.5 text-[10px] font-bold uppercase tracking-widest text-[#64748B] text-right">Total</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {selectedSale.items?.map((item, idx) => {
                        const qty = Number(item.qty ?? item.quantity ?? 0);
                        const unitPrice = Number(item.sellingPrice ?? item.price ?? 0);
                        const lineTotal = Number(item.total ?? (qty * unitPrice));
                        return (
                          <tr key={idx}>
                            <td className="px-4 py-3 text-sm font-bold text-[#0F172A]">{item.name}</td>
                            <td className="px-4 py-3 text-sm font-medium text-[#64748B]">{qty}</td>
                            <td className="px-4 py-3 text-sm font-medium text-[#64748B]">{money(unitPrice)}</td>
                            <td className="px-4 py-3 text-sm font-black text-[#164264] text-right">
                              {money(lineTotal)}
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                    <tfoot>
                      {(selectedTaxAmount > 0 || selectedTaxPercent > 0) && (
                        <tr className="bg-amber-50/40 font-bold">
                          <td colSpan={3} className="px-4 py-2.5 text-right text-xs text-[#7C5E10]">
                            GST {selectedTaxPercent.toFixed(1)}%
                          </td>
                          <td className="px-4 py-2.5 text-right text-xs font-black text-[#7C5E10]">
                            {money(selectedTaxAmount)}
                          </td>
                        </tr>
                      )}
                      <tr className="bg-slate-50 font-black">
                        <td colSpan={3} className="px-4 py-3 text-right text-sm text-[#0F172A]">Total Amount</td>
                        <td className="px-4 py-3 text-right text-brand-start">
                          {money(selectedSale.totalAmount)}
                        </td>
                      </tr>
                    </tfoot>
                  </table>
                </div>
              </div>

            </div>

            <div className="p-5 border-t border-slate-200 bg-white flex gap-3 z-20 shadow-[0_-4px_6px_-1px_rgba(0,0,0,0.05)]">
              <button 
                onClick={() => setSelectedSale(null)}
                className="flex-1 py-3 bg-white border border-slate-300 text-slate-700 font-bold rounded-xl hover:bg-slate-50 transition-colors shadow-sm"
              >
                Close
              </button>
            </div>
          </div>
        </>
      )}

      {exportModal.open && (
        <div className="fixed inset-0 z-[120] flex items-center justify-center p-4">
          <button
            type="button"
            onClick={() => setExportModal((p) => ({ ...p, open: false }))}
            className="absolute inset-0 bg-slate-900/45 backdrop-blur-sm"
          />
          <div className="relative z-10 w-full max-w-[520px] overflow-hidden rounded-[30px] border border-slate-200/90 bg-white shadow-[0_28px_70px_-20px_rgba(15,23,42,0.4)]">
            <div className="flex items-start justify-between bg-gradient-to-r from-[#0D4A71] to-[#2A9AA6] px-6 pb-6 pt-5 text-white">
              <div>
                <p className="flex items-center gap-2 text-[26px] font-black leading-none">
                  <Download size={22} />
                  Download Sales
                </p>
                <p className="mt-2 text-xs font-black uppercase tracking-[0.15em] text-white/85">Select Export Timeframe</p>
              </div>
              <button
                type="button"
                onClick={() => setExportModal((p) => ({ ...p, open: false }))}
                className="rounded-full bg-white/20 p-2 text-white transition-colors hover:bg-white/30"
              >
                <X size={18} />
              </button>
            </div>

            <div className="space-y-4 p-6 pt-5">
              <label className="block text-[11px] font-black uppercase tracking-[0.16em] text-slate-500">
                Target Period
                <div className="relative mt-2">
                  <select
                    value={exportModal.mode}
                    onChange={(e) => setExportModal((p) => ({ ...p, mode: e.target.value }))}
                    className="w-full cursor-pointer appearance-none rounded-2xl border border-slate-200 bg-white px-4 py-3 text-base font-black text-slate-700 shadow-sm outline-none transition-all focus:border-[#0D4A71] focus:ring-2 focus:ring-[#0D4A71]/15"
                  >
                    <option value="week">Past 7 Days</option>
                    <option value="month">Past 30 Days</option>
                    <option value="year">Past 1 Year</option>
                    <option value="custom">Customize Date Range</option>
                  </select>
                  <ChevronDown className="pointer-events-none absolute right-4 top-1/2 -translate-y-1/2 text-slate-400" size={18} />
                </div>
              </label>

              {exportModal.mode === 'custom' && (
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <label className="text-xs font-black uppercase tracking-wide text-slate-500">
                    From
                    <input
                      type="date"
                      value={exportModal.from}
                      onChange={(e) => setExportModal((p) => ({ ...p, from: e.target.value }))}
                      className="mt-1.5 w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-xs font-bold text-slate-700 outline-none focus:border-[#0D4A71] focus:ring-1 focus:ring-[#0D4A71]/20"
                    />
                  </label>
                  <label className="text-xs font-black uppercase tracking-wide text-slate-500">
                    To
                    <input
                      type="date"
                      value={exportModal.to}
                      onChange={(e) => setExportModal((p) => ({ ...p, to: e.target.value }))}
                      className="mt-1.5 w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-xs font-bold text-slate-700 outline-none focus:border-[#0D4A71] focus:ring-1 focus:ring-[#0D4A71]/20"
                    />
                  </label>
                </div>
              )}

              <div className="flex items-center justify-end gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => setExportModal((p) => ({ ...p, open: false }))}
                  className="rounded-xl border border-slate-200 px-4 py-2.5 text-sm font-black text-slate-600 hover:bg-slate-50"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={downloadSalesExcel}
                  className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-[#0D4A71] to-[#2A9AA6] px-5 py-2.5 text-sm font-black text-white shadow-sm hover:opacity-95"
                >
                  <Download size={15} />
                  Download Excel
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

    </div>
  );
};

export default SalesListPage;
