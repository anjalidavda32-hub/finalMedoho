import React, { useState, useEffect, useMemo } from 'react';
import {
  IndianRupee,
  ShoppingCart,
  Receipt,
  TrendingUp,
  FileSpreadsheet,
  Download,
  X,
  ChevronDown,
  Calendar,
} from 'lucide-react';
import { deriveInventoryStatus, getMedicines, getSales, getPurchases } from './mockPharmaStore';
import ExcelJS from 'exceljs';
import { toast } from '../../components/Toast';
import { getListTimeRangeBounds, isDateInListTimeRange } from '../../utils/listTimeRange';
import { parseRecordDate } from '../../utils/exportDateRange';

function startOfDay(d) {
  const x = new Date(d);
  x.setHours(0, 0, 0, 0);
  return x;
}

function endOfDay(d) {
  const x = new Date(d);
  x.setHours(23, 59, 59, 999);
  return x;
}

function dashboardBounds(preset) {
  return getListTimeRangeBounds(preset, '', '');
}

function buildTrendSeries(filteredSales, filteredPurchases, preset) {
  const explicit = dashboardBounds(preset);
  let rangeStart;
  let rangeEnd;
  if (explicit) {
    rangeStart = new Date(explicit.start);
    rangeEnd = new Date(explicit.end);
  } else {
    let minT = Infinity;
    let maxT = -Infinity;
    const consider = (row) => {
      const d = parseRecordDate(row?.date);
      if (!d) return;
      const t = d.getTime();
      if (t < minT) minT = t;
      if (t > maxT) maxT = t;
    };
    filteredSales.forEach(consider);
    filteredPurchases.forEach(consider);
    if (!Number.isFinite(minT)) {
      const t = new Date();
      rangeStart = startOfDay(t);
      rangeEnd = endOfDay(t);
    } else {
      rangeStart = startOfDay(new Date(minT));
      rangeEnd = endOfDay(new Date(maxT));
    }
  }

  const dayMs = 86400000;
  const totalDays = Math.max(1, Math.floor((rangeEnd - rangeStart) / dayMs) + 1);
  const useWeekly = totalDays > 31;

  const salesByKey = new Map();
  const purchasesByKey = new Map();

  const dayKey = (d) => {
    const x = new Date(d);
    return `${x.getFullYear()}-${String(x.getMonth() + 1).padStart(2, '0')}-${String(x.getDate()).padStart(2, '0')}`;
  };

  const mondayKey = (d) => {
    const x = startOfDay(d);
    const dow = x.getDay();
    const toMon = dow === 0 ? -6 : 1 - dow;
    x.setDate(x.getDate() + toMon);
    return dayKey(x);
  };

  filteredSales.forEach((s) => {
    const d = parseRecordDate(s.date);
    if (!d || d < rangeStart || d > rangeEnd) return;
    const key = useWeekly ? mondayKey(d) : dayKey(d);
    salesByKey.set(key, (salesByKey.get(key) || 0) + Number(s.totalAmount || 0));
  });
  filteredPurchases.forEach((p) => {
    const d = parseRecordDate(p.date);
    if (!d || d < rangeStart || d > rangeEnd) return;
    const key = useWeekly ? mondayKey(d) : dayKey(d);
    purchasesByKey.set(key, (purchasesByKey.get(key) || 0) + Number(p.totalAmount || 0));
  });

  const keys = new Set([...salesByKey.keys(), ...purchasesByKey.keys()]);

  if (!useWeekly) {
    const walk = new Date(startOfDay(rangeStart));
    const end = startOfDay(rangeEnd);
    while (walk <= end) {
      keys.add(dayKey(walk));
      walk.setDate(walk.getDate() + 1);
    }
  } else {
    let walk = new Date(startOfDay(rangeStart));
    const dow = walk.getDay();
    const toMon = dow === 0 ? -6 : 1 - dow;
    walk.setDate(walk.getDate() + toMon);
    const end = startOfDay(rangeEnd);
    while (walk <= end) {
      keys.add(dayKey(walk));
      walk.setDate(walk.getDate() + 7);
    }
  }

  const sortedKeys = [...keys].sort();
  const labelFmt = (keyStr) => {
    const [y, m, day] = keyStr.split('-').map(Number);
    const dt = new Date(y, m - 1, day);
    return dt.toLocaleDateString('en-IN', { day: 'numeric', month: 'short' });
  };

  const points = sortedKeys.map((key) => ({
    date: labelFmt(key),
    purchases: purchasesByKey.get(key) || 0,
    sales: salesByKey.get(key) || 0,
  }));

  if (points.length === 0) {
    return { points: [{ date: '—', purchases: 0, sales: 0 }], useWeekly };
  }
  return { points, useWeekly };
}

function trendTitle(preset, useWeekly) {
  const grain = useWeekly ? 'weekly buckets' : 'daily';
  if (preset === 'week') return `Purchase vs Sales — this week (${grain})`;
  if (preset === 'month') return `Purchase vs Sales — this month (${grain})`;
  return `Purchase vs Sales — this year (${grain})`;
}

const PharmaReportsPage = () => {
  const [medicines, setMedicines] = useState([]);
  const [sales, setSales] = useState([]);
  const [purchases, setPurchases] = useState([]);
  const [rangeModal, setRangeModal] = useState({
    open: false,
    reportTitle: '',
    mode: 'week',
    from: '',
    to: '',
  });
  const periodOptions = [
    { id: 'week', label: 'Past 7 Days' },
    { id: 'month', label: 'Past 30 Days' },
    { id: 'year', label: 'Past 1 Year' },
    { id: 'custom', label: 'Customize Date Range' },
  ];

  const [dashboardPreset, setDashboardPreset] = useState('month');

  const loadData = () => {
    setMedicines(getMedicines());
    setSales(getSales());
    setPurchases(getPurchases());
  };

  useEffect(() => {
    loadData();
    const handleStoreChange = () => loadData();
    window.addEventListener('medoho-pharma-store-changed', handleStoreChange);
    return () => window.removeEventListener('medoho-pharma-store-changed', handleStoreChange);
  }, []);

  const filteredSales = useMemo(
    () => sales.filter((s) => isDateInListTimeRange(s.date, dashboardPreset, '', '')),
    [sales, dashboardPreset]
  );

  const filteredPurchases = useMemo(
    () => purchases.filter((p) => isDateInListTimeRange(p.date, dashboardPreset, '', '')),
    [purchases, dashboardPreset]
  );

  const kpis = useMemo(() => {
    const inventoryValue = medicines.reduce(
      (sum, med) => sum + Number(med.availableStock || 0) * Number(med.purchasePrice || 0),
      0
    );
    const totalSales = filteredSales.reduce((sum, sale) => sum + Number(sale.totalAmount || 0), 0);
    const totalPurchases = filteredPurchases.reduce((sum, po) => sum + Number(po.totalAmount || 0), 0);
    const profit = totalSales - totalPurchases;

    return { inventoryValue, totalSales, totalPurchases, profit };
  }, [medicines, filteredSales, filteredPurchases]);

  const topMedicinesData = useMemo(() => {
    const counts = new Map();
    filteredSales.forEach((s) => {
      (s.items || []).forEach((item) => {
        const name = item.name || '—';
        const qty = Number(item.qty || item.quantity || 0);
        counts.set(name, (counts.get(name) || 0) + qty);
      });
    });
    return [...counts.entries()]
      .sort((a, b) => b[1] - a[1])
      .slice(0, 5)
      .map(([name, sales]) => ({ name, sales }));
  }, [filteredSales]);

  const trendChart = useMemo(
    () => buildTrendSeries(filteredSales, filteredPurchases, dashboardPreset),
    [filteredSales, filteredPurchases, dashboardPreset]
  );

  const trendData = trendChart.points;
  const chartMax = useMemo(() => {
    let m = 0;
    trendData.forEach((d) => {
      m = Math.max(m, d.purchases, d.sales);
    });
    return m > 0 ? m : 1;
  }, [trendData]);

  const inSelectedRange = (dateValue, fromDate, toDate) => {
    if (!fromDate && !toDate) return true;
    const t = new Date(dateValue).getTime();
    if (!Number.isFinite(t)) return false;
    if (fromDate) {
      const from = new Date(fromDate);
      from.setHours(0, 0, 0, 0);
      if (t < from.getTime()) return false;
    }
    if (toDate) {
      const to = new Date(toDate);
      to.setHours(23, 59, 59, 999);
      if (t > to.getTime()) return false;
    }
    return true;
  };

  const downloadWorkbook = async (workbook, fileName) => {
    const buffer = await workbook.xlsx.writeBuffer();
    const blob = new Blob([buffer], {
      type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = fileName;
    a.click();
    URL.revokeObjectURL(url);
  };

  const exportMedicinesExcel = async () => {
    const wb = new ExcelJS.Workbook();
    const ws = wb.addWorksheet('Medicines');
    ws.columns = [
      { header: 'Medicine Name', key: 'name', width: 28 },
      { header: 'SKU', key: 'sku', width: 16 },
      { header: 'Category', key: 'category', width: 16 },
      { header: 'Brand', key: 'brand', width: 24 },
      { header: 'Available Stock', key: 'availableStock', width: 16 },
      { header: 'Min Stock', key: 'minStock', width: 12 },
      { header: 'Reorder Qty', key: 'reorderQty', width: 12 },
      { header: 'Purchase Price', key: 'purchasePrice', width: 14 },
      { header: 'Selling Price', key: 'sellingPrice', width: 14 },
      { header: 'Rack', key: 'rack', width: 14 },
      { header: 'Expiry', key: 'expiry', width: 14 },
      { header: 'Status', key: 'status', width: 12 },
    ];

    medicines.forEach((m) => {
      const stock = Number(m.availableStock ?? m.stock ?? 0);
      const min = Number(m.minStock ?? 0);
      const reorderQty = Math.max(0, min - stock);
      const inventoryStatus = deriveInventoryStatus(m);
      ws.addRow({
        name: m.name || '—',
        sku: m.sku || '—',
        category: m.category || '—',
        brand: m.brand || '—',
        availableStock: stock,
        minStock: min,
        reorderQty,
        purchasePrice: Number(m.purchasePrice || 0),
        sellingPrice: Number(m.sellingPrice ?? m.price ?? 0),
        rack: m.rack || '—',
        expiry: m.expiry || '—',
        status: inventoryStatus,
      });
    });

    ws.getRow(1).font = { bold: true };
    await downloadWorkbook(wb, `medicines-report-${new Date().toISOString().slice(0, 10)}.xlsx`);
    toast.success('Medicines Excel downloaded.');
  };

  const exportSalesExcel = async ({ fromDate, toDate }) => {
    const filteredSales = sales.filter((s) => inSelectedRange(s.date, fromDate, toDate));
    if (!filteredSales.length) {
      toast.error('No sales data in selected date range.');
      return;
    }

    const wb = new ExcelJS.Workbook();
    const summary = wb.addWorksheet('Sales Summary');
    summary.columns = [
      { header: 'Invoice No', key: 'id', width: 16 },
      { header: 'Date', key: 'date', width: 14 },
      { header: 'Patient Name', key: 'patientName', width: 24 },
      { header: 'Phone', key: 'patientPhone', width: 16 },
      { header: 'Payment Method', key: 'paymentMethod', width: 16 },
      { header: 'Total Items', key: 'totalItems', width: 12 },
      { header: 'Total Amount', key: 'totalAmount', width: 14 },
    ];
    filteredSales.forEach((s) => summary.addRow({
      id: s.id || '—',
      date: s.date || '—',
      patientName: s.patientName || '—',
      patientPhone: s.patientPhone || '—',
      paymentMethod: s.paymentMethod || '—',
      totalItems: Number(s.totalItems || (s.items || []).length || 0),
      totalAmount: Number(s.totalAmount || 0),
    }));
    summary.getRow(1).font = { bold: true };

    const itemsSheet = wb.addWorksheet('Sales Items');
    itemsSheet.columns = [
      { header: 'Invoice No', key: 'invoiceNo', width: 16 },
      { header: 'Date', key: 'date', width: 14 },
      { header: 'Medicine Name', key: 'medicine', width: 28 },
      { header: 'Qty', key: 'qty', width: 10 },
      { header: 'Unit Price', key: 'price', width: 12 },
      { header: 'Line Total', key: 'lineTotal', width: 12 },
    ];
    filteredSales.forEach((s) => {
      (s.items || []).forEach((item) => {
        const qty = Number(item.qty || item.quantity || 0);
        const unitPrice = Number(item.sellingPrice ?? item.price ?? 0);
        itemsSheet.addRow({
          invoiceNo: s.id || '—',
          date: s.date || '—',
          medicine: item.name || '—',
          qty,
          price: unitPrice,
          lineTotal: qty * unitPrice,
        });
      });
    });
    itemsSheet.getRow(1).font = { bold: true };

    await downloadWorkbook(wb, `sales-report-${new Date().toISOString().slice(0, 10)}.xlsx`);
    toast.success('Sales Excel downloaded.');
  };

  const exportPurchasesExcel = async ({ fromDate, toDate }) => {
    const filteredPurchases = purchases.filter((p) => inSelectedRange(p.date, fromDate, toDate));
    if (!filteredPurchases.length) {
      toast.error('No purchase data in selected date range.');
      return;
    }

    const wb = new ExcelJS.Workbook();
    const formSheet = wb.addWorksheet('Purchase Form Data');
    formSheet.columns = [
      { header: 'PO No', key: 'poNo', width: 14 },
      { header: 'Invoice Number', key: 'invoiceNo', width: 18 },
      { header: 'Supplier Name', key: 'supplier', width: 28 },
      { header: 'Purchase Date', key: 'date', width: 16 },
      { header: 'Medicine Name', key: 'name', width: 30 },
      { header: 'Brand', key: 'brand', width: 24 },
      { header: 'Batch No', key: 'batchNo', width: 16 },
      { header: 'Expiry Date', key: 'expiryDate', width: 16 },
      { header: 'Quantity', key: 'quantity', width: 12 },
      { header: 'Purchase Price', key: 'purchasePrice', width: 14 },
      { header: 'Selling Price', key: 'sellingPrice', width: 14 },
      { header: 'Line Amount', key: 'lineAmount', width: 14 },
    ];
    filteredPurchases.forEach((p) => {
      (p.items || []).forEach((item) => {
        const qty = Number(item.quantity ?? item.qty ?? 0);
        const purchasePrice = Number(item.purchasePrice || 0);
        const sellingPrice = Number(item.sellingPrice ?? item.price ?? 0);
        formSheet.addRow({
          poNo: p.id || '—',
          invoiceNo: p.invoiceNo || '—',
          supplier: p.supplier || '—',
          date: p.date || '—',
          name: item.name || '—',
          brand: item.brand || '—',
          batchNo: item.batchNo || '—',
          expiryDate: item.expiryDate || item.expiry || '—',
          quantity: qty,
          purchasePrice,
          sellingPrice,
          lineAmount: qty * purchasePrice,
        });
      });
    });
    formSheet.getRow(1).font = { bold: true };

    const summary = wb.addWorksheet('Purchase Summary');
    summary.columns = [
      { header: 'PO No', key: 'id', width: 14 },
      { header: 'Invoice No', key: 'invoiceNo', width: 16 },
      { header: 'Date', key: 'date', width: 14 },
      { header: 'Supplier', key: 'supplier', width: 28 },
      { header: 'Total Medicines', key: 'totalItems', width: 14 },
      { header: 'Total Quantity', key: 'totalQty', width: 14 },
      { header: 'Total Amount', key: 'totalAmount', width: 14 },
      { header: 'Unique Brands', key: 'uniqueBrands', width: 14 },
      { header: 'First Expiry', key: 'firstExpiry', width: 14 },
      { header: 'Last Expiry', key: 'lastExpiry', width: 14 },
      { header: 'Remarks', key: 'remarks', width: 24 },
    ];
    filteredPurchases.forEach((p) => {
      const items = p.items || [];
      const totalQty = Number(p.totalQuantity || items.reduce((sum, it) => sum + Number(it.quantity ?? it.qty ?? 0), 0));
      const brands = new Set(items.map((it) => String(it.brand || '').trim()).filter(Boolean));
      const expiries = items
        .map((it) => it.expiryDate || it.expiry || '')
        .filter(Boolean)
        .sort((a, b) => new Date(a).getTime() - new Date(b).getTime());
      summary.addRow({
        id: p.id || '—',
        invoiceNo: p.invoiceNo || '—',
        date: p.date || '—',
        supplier: p.supplier || '—',
        totalItems: Number(p.totalItems || items.length),
        totalQty,
        totalAmount: Number(p.totalAmount || 0),
        uniqueBrands: brands.size,
        firstExpiry: expiries[0] || '—',
        lastExpiry: expiries[expiries.length - 1] || '—',
        remarks: p.remarks || p.note || '—',
      });
    });
    summary.getRow(1).font = { bold: true };

    const details = wb.addWorksheet('Purchase Items');
    details.columns = [
      { header: 'PO No', key: 'id', width: 14 },
      { header: 'Invoice No', key: 'invoiceNo', width: 16 },
      { header: 'Date', key: 'date', width: 14 },
      { header: 'Supplier', key: 'supplier', width: 24 },
      { header: 'Medicine ID', key: 'medicineId', width: 12 },
      { header: 'Medicine Name', key: 'name', width: 28 },
      { header: 'Brand', key: 'brand', width: 22 },
      { header: 'Batch No', key: 'batchNo', width: 14 },
      { header: 'Expiry', key: 'expiry', width: 14 },
      { header: 'Qty', key: 'qty', width: 10 },
      { header: 'Purchase Price', key: 'purchasePrice', width: 14 },
      { header: 'Selling Price', key: 'sellingPrice', width: 14 },
      { header: 'Unit Margin', key: 'unitMargin', width: 12 },
      { header: 'Line Amount', key: 'lineAmount', width: 14 },
      { header: 'Line MRP Value', key: 'lineMrpValue', width: 14 },
      { header: 'Line Margin', key: 'lineMargin', width: 14 },
    ];
    filteredPurchases.forEach((p) => {
      (p.items || []).forEach((item) => {
        const qty = Number(item.quantity ?? item.qty ?? 0);
        const purchasePrice = Number(item.purchasePrice || 0);
        const sellingPrice = Number(item.sellingPrice || 0);
        details.addRow({
          id: p.id || '—',
          invoiceNo: p.invoiceNo || '—',
          date: p.date || '—',
          supplier: p.supplier || '—',
          medicineId: item.medicineId || '—',
          name: item.name || '—',
          brand: item.brand || '—',
          batchNo: item.batchNo || '—',
          expiry: item.expiryDate || item.expiry || '—',
          qty,
          purchasePrice,
          sellingPrice,
          unitMargin: sellingPrice - purchasePrice,
          lineAmount: qty * purchasePrice,
          lineMrpValue: qty * sellingPrice,
          lineMargin: qty * (sellingPrice - purchasePrice),
        });
      });
    });
    details.getRow(1).font = { bold: true };

    // Raw dump sheet: keeps every PO field (A to Z) including dynamic/custom keys.
    const allTopLevelKeys = Array.from(
      new Set(filteredPurchases.flatMap((p) => Object.keys(p || {})))
    );
    const raw = wb.addWorksheet('Purchase Raw');
    raw.columns = [
      ...allTopLevelKeys.map((k) => ({ header: k, key: k, width: Math.max(16, String(k).length + 4) })),
      { header: 'itemsJson', key: 'itemsJson', width: 64 },
    ];
    filteredPurchases.forEach((p) => {
      const row = {};
      allTopLevelKeys.forEach((k) => {
        if (k === 'items' || k === 'invoiceAttachmentData' || k === 'invoiceAttachmentName') return;
        const v = p?.[k];
        row[k] =
          v == null
            ? '—'
            : typeof v === 'object'
              ? JSON.stringify(v)
              : String(v);
      });
      row.itemsJson = JSON.stringify(p.items || []);
      raw.addRow(row);
    });
    raw.getRow(1).font = { bold: true };

    await downloadWorkbook(wb, `purchase-report-${new Date().toISOString().slice(0, 10)}.xlsx`);
    toast.success('Purchases Excel downloaded.');
  };

  const handleExcelDownload = (reportTitle) => {
    setRangeModal({
      open: true,
      reportTitle,
      mode: 'week',
      from: '',
      to: '',
    });
  };

  const getRangeDates = ({ mode, from, to }) => {
    const today = new Date();
    today.setHours(23, 59, 59, 999);
    const start = new Date(today);
    if (mode === 'week') {
      start.setDate(today.getDate() - 6);
      start.setHours(0, 0, 0, 0);
      return { fromDate: start.toISOString().slice(0, 10), toDate: today.toISOString().slice(0, 10) };
    }
    if (mode === 'month') {
      start.setMonth(today.getMonth() - 1);
      start.setHours(0, 0, 0, 0);
      return { fromDate: start.toISOString().slice(0, 10), toDate: today.toISOString().slice(0, 10) };
    }
    if (mode === 'year') {
      start.setFullYear(today.getFullYear() - 1);
      start.setHours(0, 0, 0, 0);
      return { fromDate: start.toISOString().slice(0, 10), toDate: today.toISOString().slice(0, 10) };
    }
    return { fromDate: from || '', toDate: to || '' };
  };

  const handleConfirmExcelDownload = async () => {
    if (rangeModal.mode === 'custom') {
      if (!rangeModal.from || !rangeModal.to) {
        toast.error('Select both From and To dates for custom range.');
        return;
      }
      if (new Date(rangeModal.from).getTime() > new Date(rangeModal.to).getTime()) {
        toast.error('From date cannot be after To date.');
        return;
      }
    }

    const range = getRangeDates(rangeModal);
    try {
      if (rangeModal.reportTitle === 'Medicines') {
        await exportMedicinesExcel();
      } else if (rangeModal.reportTitle === 'Sales Report') {
        await exportSalesExcel(range);
      } else {
        await exportPurchasesExcel(range);
      }
      setRangeModal((prev) => ({ ...prev, open: false }));
    } catch {
      toast.error('Failed to download Excel report.');
    }
  };

  const getPath = (dataKey) => {
    const maxVal = chartMax;
    const width = 800;
    const height = 300;
    const n = trendData.length;
    if (n === 0) return '';
    const points = trendData.map((d, i) => {
      const x = n > 1 ? (i / (n - 1)) * width : width / 2;
      const y = height - (d[dataKey] / maxVal) * height;
      return `${x},${y}`;
    });
    return `M ${points.join(' L ')}`;
  };

  const yAxisTicks = useMemo(() => {
    const m = chartMax;
    return [m, (m * 3) / 4, m / 2, m / 4, 0].map((v) =>
      v >= 1000 ? `${(v / 1000).toFixed(v % 1000 === 0 ? 0 : 1)}k` : String(Math.round(v))
    );
  }, [chartMax]);

  return (
    <div className="bg-[#F8FAFC] min-h-full p-4 md:p-6 lg:p-7 relative">
      <div className="max-w-[1500px] mx-auto space-y-6">
        <div className="flex w-full max-w-[min(100%,480px)] flex-wrap items-center gap-x-3 gap-y-2 rounded-2xl border-2 border-[#E2E8F0] bg-white px-6 py-3.5 shadow-sm transition-all hover:scale-[1.02] hover:border-[#CBD5E1] sm:flex-nowrap">
          <Calendar className="shrink-0 text-[#94A3B8]" size={18} aria-hidden />
          <span className="shrink-0 text-[10px] font-black uppercase tracking-wider text-[#64748B]">Time range</span>
          <div className="relative min-w-[10rem] flex-1 sm:min-w-[12rem] sm:flex-initial">
            <select
              aria-label="Report time range"
              value={dashboardPreset}
              onChange={(e) => setDashboardPreset(e.target.value)}
              className="w-full cursor-pointer appearance-none bg-transparent py-0.5 pl-1 pr-10 text-sm font-black tracking-wide text-[#64748B] outline-none transition-colors hover:text-[#1E293B] focus-visible:text-[#1E293B] focus-visible:ring-2 focus-visible:ring-[#1a6b8a]/10 focus-visible:ring-offset-2 focus-visible:ring-offset-white rounded-lg"
            >
              <option value="week">Week</option>
              <option value="month">Month</option>
              <option value="year">Year</option>
            </select>
            <ChevronDown
              className="pointer-events-none absolute right-0 top-1/2 -translate-y-1/2 text-[#94A3B8]"
              size={18}
              strokeWidth={2.5}
              aria-hidden
            />
          </div>
        </div>

        {/* Top KPI Cards */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
          <div className="bg-white rounded-2xl p-5 shadow-sm border border-slate-200 flex items-center justify-between">
            <div>
              <p className="text-[10px] font-bold tracking-[0.18em] uppercase text-[#45A4A7] mb-1">Inventory Value</p>
              <h3 className="text-2xl font-black text-slate-900">₹{kpis.inventoryValue.toLocaleString(undefined, {minimumFractionDigits: 2, maximumFractionDigits: 2})}</h3>
            </div>
            <div className="w-10 h-10 rounded-xl bg-[#164264] flex items-center justify-center shadow-sm">
              <IndianRupee className="text-white" size={20} />
            </div>
          </div>
          <div className="bg-white rounded-2xl p-5 shadow-sm border border-slate-200 flex items-center justify-between">
            <div>
              <p className="text-[10px] font-bold tracking-[0.18em] uppercase text-[#45A4A7] mb-1">Total Sales</p>
              <h3 className="text-2xl font-black text-slate-900">₹{kpis.totalSales.toLocaleString(undefined, {minimumFractionDigits: 2, maximumFractionDigits: 2})}</h3>
            </div>
            <div className="w-10 h-10 rounded-xl bg-[#45A4A7] flex items-center justify-center shadow-sm">
              <ShoppingCart className="text-white" size={20} />
            </div>
          </div>
          <div className="bg-white rounded-2xl p-5 shadow-sm border border-slate-200 flex items-center justify-between">
            <div>
              <p className="text-[10px] font-bold tracking-[0.18em] uppercase text-[#45A4A7] mb-1">Purchases</p>
              <h3 className="text-2xl font-black text-slate-900">₹{kpis.totalPurchases.toLocaleString(undefined, {minimumFractionDigits: 2, maximumFractionDigits: 2})}</h3>
            </div>
            <div className="w-10 h-10 rounded-xl bg-[#64748B] flex items-center justify-center shadow-sm">
              <Receipt className="text-white" size={20} />
            </div>
          </div>
          <div className="bg-white rounded-2xl p-5 shadow-sm border border-slate-200 flex items-center justify-between">
            <div>
              <p className="text-[10px] font-bold tracking-[0.18em] uppercase text-[#45A4A7] mb-1">Profit</p>
              <h3 className={`text-2xl font-black ${kpis.profit >= 0 ? 'text-emerald-600' : 'text-rose-600'}`}>
                ₹{Math.abs(kpis.profit).toLocaleString(undefined, {minimumFractionDigits: 2, maximumFractionDigits: 2})}
                {kpis.profit < 0 && <span className="text-sm font-medium ml-1">(Loss)</span>}
              </h3>
            </div>
            <div className="w-10 h-10 rounded-xl bg-brand-gradient flex items-center justify-center shadow-sm">
              <TrendingUp className="text-white" size={20} />
            </div>
          </div>
        </div>

        {/* Trend Line Chart (Custom SVG) */}
        <div className="bg-white border border-[#E2E8F0] rounded-2xl p-6 shadow-sm">
          <p className="text-[10px] font-bold tracking-[0.18em] uppercase text-[#45A4A7] mb-1">Trend</p>
          <h2 className="text-lg font-black text-[#0F172A] tracking-tight mb-6">
            {trendTitle(dashboardPreset, trendChart.useWeekly)}
          </h2>
          <div className="h-[300px] w-full relative pt-2">
            {/* Grid Y-Axis Labels */}
            <div className="absolute left-0 top-0 bottom-0 flex flex-col justify-between text-[10px] font-bold text-slate-400">
              {yAxisTicks.map((t, i) => (
                <span key={`y-${i}`}>{t}</span>
              ))}
            </div>
            <div className="ml-10 h-full relative border-l border-b border-slate-100">
              <svg viewBox="0 0 800 300" className="w-full h-full overflow-visible">
                {/* Grid Lines */}
                {[0, 75, 150, 225].map(y => (
                   <line key={y} x1="0" y1={y} x2="800" y2={y} stroke="#F1F5F9" strokeWidth="1" />
                ))}
                
                {/* Lines */}
                <path d={getPath('purchases')} fill="none" stroke="#164264" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
                <path d={getPath('sales')} fill="none" stroke="#45A4A7" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
                
                {/* Dots for active points */}
                {trendData.map((d, i) => {
                  const n = trendData.length;
                  const x = n > 1 ? (i / (n - 1)) * 800 : 400;
                  return (
                    <g key={i}>
                      <circle
                        cx={x}
                        cy={300 - (d.purchases / chartMax) * 300}
                        r="4"
                        fill="white"
                        stroke="#164264"
                        strokeWidth="2"
                      />
                      <circle
                        cx={x}
                        cy={300 - (d.sales / chartMax) * 300}
                        r="4"
                        fill="white"
                        stroke="#45A4A7"
                        strokeWidth="2"
                      />
                    </g>
                  );
                })}
              </svg>
              {/* X-Axis Labels */}
              <div className="absolute left-0 right-0 -bottom-8 flex justify-between px-2 text-[10px] font-bold text-slate-400">
                {trendData.map(d => <span key={d.date}>{d.date}</span>)}
              </div>
            </div>
            
            {/* Legend */}
            <div className="mt-12 flex justify-center gap-6">
              <div className="flex items-center gap-2">
                <div className="w-3 h-3 rounded-full bg-[#164264]" />
                <span className="text-xs font-bold text-slate-600">Purchases</span>
              </div>
              <div className="flex items-center gap-2">
                <div className="w-3 h-3 rounded-full bg-[#45A4A7]" />
                <span className="text-xs font-bold text-slate-600">Sales</span>
              </div>
            </div>
          </div>
        </div>

        {/* Bottom Section: Top Medicines & Downloads */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 pt-8">
          
          {/* Top Selling Medicines (Custom Horizontal Bars) */}
          <div className="bg-white border border-[#E2E8F0] rounded-2xl p-6 shadow-sm">
            <h2 className="text-lg font-black text-[#0F172A] tracking-tight mb-6">Top Selling Medicines</h2>
            <div className="space-y-6">
              {topMedicinesData.map((med) => (
                <div key={med.name}>
                  <div className="flex justify-between items-center mb-1.5">
                    <span className="text-[11px] font-bold text-slate-600">{med.name}</span>
                    <span className="text-[11px] font-black text-[#164264]">{med.sales} units</span>
                  </div>
                  <div className="w-full bg-slate-100 h-2.5 rounded-full overflow-hidden">
                    <div 
                      className="bg-gradient-to-r from-[#164264] to-[#45A4A7] h-full rounded-full" 
                      style={{ width: `${(med.sales / Math.max(...topMedicinesData.map(m => m.sales), 1)) * 100}%` }}
                    />
                  </div>
                </div>
              ))}
              {topMedicinesData.length === 0 && (
                <div className="text-center text-sm font-medium text-slate-400 py-4">No sales data available.</div>
              )}
            </div>
          </div>

          {/* Downloads Section */}
          <div className="bg-white border border-[#E2E8F0] rounded-2xl p-6 shadow-sm flex flex-col">
            <h2 className="text-lg font-black text-[#0F172A] tracking-tight mb-6">Downloads</h2>
            <div className="flex-1 space-y-4">
              {[
                { title: 'Medicines' },
                { title: 'Sales Report' },
                { title: 'Purchases Report' },
              ].map((report, idx) => (
                <div key={idx} className="flex items-center justify-between p-4 rounded-xl bg-slate-50 border border-slate-100 hover:border-brand-start/30 transition-colors group">
                  <span className="text-sm font-bold text-slate-800">{report.title}</span>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => handleExcelDownload(report.title)}
                      className="flex items-center gap-1.5 px-3 py-1.5 bg-white border border-slate-200 rounded-lg hover:bg-slate-50 transition-colors shadow-sm text-xs font-bold text-slate-600"
                    >
                      <FileSpreadsheet size={14} className="text-green-600" /> Excel
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>

        </div>

      </div>

      {rangeModal.open && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <button
            type="button"
            aria-label="Close range modal"
            onClick={() => setRangeModal((prev) => ({ ...prev, open: false }))}
            className="absolute inset-0 bg-slate-900/45 backdrop-blur-sm"
          />
          <div className="relative z-10 w-full max-w-[520px] overflow-hidden rounded-[30px] border border-slate-200/90 bg-white shadow-[0_28px_70px_-20px_rgba(15,23,42,0.4)]">
            <div className="flex items-start justify-between bg-gradient-to-r from-[#0D4A71] to-[#2A9AA6] px-6 pb-6 pt-5 text-white">
              <div>
                <p className="flex items-center gap-2 text-[26px] font-black leading-none">
                  <Download size={22} />
                  Download {rangeModal.reportTitle}
                </p>
                <p className="mt-2 text-xs font-black uppercase tracking-[0.15em] text-white/85">Select Export Timeframe</p>
              </div>
              <button
                type="button"
                aria-label="Close range modal"
                onClick={() => setRangeModal((prev) => ({ ...prev, open: false }))}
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
                    value={rangeModal.mode}
                    onChange={(e) => setRangeModal((prev) => ({ ...prev, mode: e.target.value }))}
                    className="w-full cursor-pointer appearance-none rounded-2xl border border-slate-200 bg-white px-4 py-3 text-base font-black text-slate-700 shadow-sm outline-none transition-all focus:border-[#0D4A71] focus:ring-2 focus:ring-[#0D4A71]/15"
                  >
                    {periodOptions.map((opt) => (
                      <option key={opt.id} value={opt.id}>{opt.label}</option>
                    ))}
                  </select>
                  <ChevronDown className="pointer-events-none absolute right-4 top-1/2 -translate-y-1/2 text-slate-400" size={18} />
                </div>
              </label>

              {rangeModal.mode === 'custom' && (
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <label className="text-xs font-black uppercase tracking-wide text-slate-500">
                    From
                    <input
                      type="date"
                      value={rangeModal.from}
                      onChange={(e) => setRangeModal((prev) => ({ ...prev, from: e.target.value }))}
                      className="mt-1.5 w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-xs font-bold text-slate-700 outline-none focus:border-[#0D4A71] focus:ring-1 focus:ring-[#0D4A71]/20"
                    />
                  </label>
                  <label className="text-xs font-black uppercase tracking-wide text-slate-500">
                    To
                    <input
                      type="date"
                      value={rangeModal.to}
                      onChange={(e) => setRangeModal((prev) => ({ ...prev, to: e.target.value }))}
                      className="mt-1.5 w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-xs font-bold text-slate-700 outline-none focus:border-[#0D4A71] focus:ring-1 focus:ring-[#0D4A71]/20"
                    />
                  </label>
                </div>
              )}

              <div className="flex items-center justify-end gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => setRangeModal((prev) => ({ ...prev, open: false }))}
                  className="rounded-xl border border-slate-200 px-4 py-2.5 text-sm font-black text-slate-600 hover:bg-slate-50"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={handleConfirmExcelDownload}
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

export default PharmaReportsPage;
