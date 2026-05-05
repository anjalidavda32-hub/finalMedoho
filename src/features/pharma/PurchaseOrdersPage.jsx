import React, { useState, useEffect, useCallback, useRef, useMemo } from 'react';
import ExcelJS from 'exceljs';
import { Plus, Search, FileText, X, Check, Package, Trash2, Calendar, Pencil, Paperclip, Eye, Download, ChevronDown } from 'lucide-react';
import { toast } from '../../components/Toast';
import {
  getPurchases,
  addPurchase,
  updatePurchase,
  deletePurchase,
  getMedicines,
} from './mockPharmaStore.js';
import {
  getConsumablePurchases,
  addConsumablePurchase,
  deleteConsumablePurchase,
  getConsumables,
} from './mockConsumablesStore.js';

/** Build a blob: URL from a data URL (reliable for preview; revoke when closing). */
function dataUrlToBlobUrl(dataUrl) {
  if (!dataUrl || typeof dataUrl !== 'string' || !dataUrl.startsWith('data:')) return null;
  const commaIdx = dataUrl.indexOf(',');
  if (commaIdx === -1) return null;
  const meta = dataUrl.slice(0, commaIdx);
  const body = dataUrl.slice(commaIdx + 1);
  const mimeMatch = meta.match(/^data:([^;,]+)/);
  const mime = mimeMatch ? mimeMatch[1] : 'application/octet-stream';
  const isBase64 = /;base64\s*$/i.test(meta);

  try {
    let blob;
    if (isBase64) {
      const binary = atob(body);
      const bytes = new Uint8Array(binary.length);
      for (let i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i);
      blob = new Blob([bytes], { type: mime });
    } else {
      blob = new Blob([decodeURIComponent(body)], { type: mime });
    }
    return { url: URL.createObjectURL(blob), mime };
  } catch {
    return null;
  }
}

const createEmptyPurchaseLine = () => ({
  id: `${Date.now()}-${Math.random().toString(36).slice(2, 9)}`,
  medicineId: '',
  name: '',
  brand: '',
  rack: '',
  batchNo: '',
  expiryDate: '',
  quantity: 1,
  purchasePrice: '',
  sellingPrice: '',
});

const PurchaseOrdersPage = () => {
  const [purchases, setPurchases] = useState([]);
  const [poTab, setPoTab] = useState('medicine');
  const [consumablePurchases, setConsumablePurchases] = useState([]);
  const [consumablesList, setConsumablesList] = useState([]);
  const [isConsumablePurchaseFlow, setIsConsumablePurchaseFlow] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [medicinesList, setMedicinesList] = useState([]);
  const [editingPurchaseId, setEditingPurchaseId] = useState(null);
  /** { po, tab: 'medicines' | 'invoice', invoiceBlob: { url, mime, title } | null } */
  const [purchaseViewModal, setPurchaseViewModal] = useState(null);

  // Form State
  const [supplier, setSupplier] = useState('');
  const [invoiceNo, setInvoiceNo] = useState('');
  const [purchaseDate, setPurchaseDate] = useState(new Date().toISOString().split('T')[0]);
  const [purchaseItems, setPurchaseItems] = useState([]);
  const [invoiceAttachmentName, setInvoiceAttachmentName] = useState('');
  const [invoiceAttachmentData, setInvoiceAttachmentData] = useState('');
  const [exportModal, setExportModal] = useState({
    open: false,
    mode: 'all',
    from: '',
    to: '',
  });

  const closePurchaseViewModal = useCallback(() => {
    setPurchaseViewModal((prev) => {
      if (prev?.invoiceBlob?.url) URL.revokeObjectURL(prev.invoiceBlob.url);
      return null;
    });
  }, []);

  const openPurchaseViewModal = useCallback((po) => {
    setPurchaseViewModal((existing) => {
      if (existing?.invoiceBlob?.url) URL.revokeObjectURL(existing.invoiceBlob.url);
      let invoiceBlob = null;
      if (po?.invoiceAttachmentData) {
        const parsed = dataUrlToBlobUrl(po.invoiceAttachmentData);
        if (parsed) {
          invoiceBlob = {
            url: parsed.url,
            mime: parsed.mime,
            title: po.invoiceAttachmentName || po.invoiceNo || po.id || 'Invoice',
          };
        }
      }
      return { po, tab: 'medicines', invoiceBlob };
    });
  }, []);

  useEffect(() => {
    if (!purchaseViewModal) return;
    const onKeyDown = (e) => {
      if (e.key === 'Escape') closePurchaseViewModal();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [purchaseViewModal, closePurchaseViewModal]);

  const purchaseViewModalRef = useRef(purchaseViewModal);
  purchaseViewModalRef.current = purchaseViewModal;
  useEffect(
    () => () => {
      const b = purchaseViewModalRef.current?.invoiceBlob;
      if (b?.url) URL.revokeObjectURL(b.url);
    },
    []
  );

  const loadData = () => {
    setPurchases(getPurchases());
    setMedicinesList(getMedicines());
    setConsumablePurchases(getConsumablePurchases());
    setConsumablesList(getConsumables());
  };

  const filteredConsumablePurchases = consumablePurchases.filter((p) =>
    p.supplier.toLowerCase().includes(searchTerm.toLowerCase()) ||
    p.id.toLowerCase().includes(searchTerm.toLowerCase()) ||
    String(p.invoiceNo || '').toLowerCase().includes(searchTerm.toLowerCase())
  );

  const isConsumableViewPo = (po) => po?.kind === 'consumable' || String(po?.id || '').startsWith('CPO-');

  useEffect(() => {
    loadData();
    const handleStoreChange = () => loadData();
    window.addEventListener('medoho-pharma-store-changed', handleStoreChange);
    return () => window.removeEventListener('medoho-pharma-store-changed', handleStoreChange);
  }, []);

  const filteredPurchases = purchases.filter(p => 
    p.supplier.toLowerCase().includes(searchTerm.toLowerCase()) || 
    p.id.toLowerCase().includes(searchTerm.toLowerCase()) ||
    String(p.invoiceNo || '').toLowerCase().includes(searchTerm.toLowerCase())
  );

  const getRangeDates = ({ mode, from, to }) => {
    if (mode === 'all') {
      return { fromDate: null, toDate: null };
    }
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

  const handleExportPurchasesExcel = async () => {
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
    const sourceList = poTab === 'consumable' ? consumablePurchases : purchases;
    const rows = sourceList.filter((p) => inRange(p.date, fromDate, toDate));
    if (!rows.length) {
      toast.error('No purchases found in selected range. Try "All records" for older POs.');
      return;
    }

    const isConsumableExport = poTab === 'consumable';
    const wb = new ExcelJS.Workbook();

    const lineSheetName = isConsumableExport ? 'Consumable lines' : 'Medicine lines';
    const formSheet = wb.addWorksheet(lineSheetName);

    const invoiceFile = (p) => p.invoiceAttachmentName || '—';

    const enrichConsumableLine = (item) => {
      const cid = Number(item.consumableId ?? item.medicineId ?? 0);
      const cat = cid > 0 ? consumablesList.find((c) => Number(c.id) === cid) : null;
      return {
        consumableId: cid > 0 ? cid : '—',
        sku: item.sku || cat?.sku || '—',
        category: item.category || cat?.category || '—',
      };
    };

    if (isConsumableExport) {
      formSheet.columns = [
        { header: 'PO No', key: 'poNo', width: 14 },
        { header: 'Invoice Number', key: 'invoiceNo', width: 18 },
        { header: 'Supplier Name', key: 'supplier', width: 28 },
        { header: 'Purchase Date', key: 'date', width: 14 },
        { header: 'Consumable ID', key: 'consumableId', width: 14 },
        { header: 'Consumable Name', key: 'name', width: 30 },
        { header: 'Brand', key: 'brand', width: 24 },
        { header: 'SKU', key: 'sku', width: 14 },
        { header: 'Category', key: 'category', width: 16 },
        { header: 'Rack', key: 'rack', width: 12 },
        { header: 'Batch No', key: 'batchNo', width: 14 },
        { header: 'Expiry Date', key: 'expiryDate', width: 14 },
        { header: 'Quantity', key: 'quantity', width: 12 },
        { header: 'Purchase Price', key: 'purchasePrice', width: 14 },
        { header: 'Selling Price', key: 'sellingPrice', width: 14 },
        { header: 'Line Amount', key: 'lineAmount', width: 14 },
        { header: 'Invoice file', key: 'invoiceFile', width: 28 },
      ];
      rows.forEach((p) => {
        (p.items || []).forEach((item) => {
          const qty = Number(item.quantity ?? item.qty ?? 0);
          const purchasePrice = Number(item.purchasePrice || 0);
          const sellingPrice = Number(item.sellingPrice ?? item.price ?? 0);
          const ex = enrichConsumableLine(item);
          formSheet.addRow({
            poNo: p.id || '—',
            invoiceNo: p.invoiceNo || '—',
            supplier: p.supplier || '—',
            date: p.date || '—',
            consumableId: ex.consumableId,
            name: item.name || '—',
            brand: item.brand || '—',
            sku: ex.sku,
            category: ex.category,
            rack: item.rack || '—',
            batchNo: item.batchNo || '—',
            expiryDate: item.expiryDate || item.expiry || '—',
            quantity: qty,
            purchasePrice,
            sellingPrice,
            lineAmount: qty * purchasePrice,
            invoiceFile: invoiceFile(p),
          });
        });
      });
    } else {
      formSheet.columns = [
        { header: 'PO No', key: 'poNo', width: 14 },
        { header: 'Invoice Number', key: 'invoiceNo', width: 18 },
        { header: 'Supplier Name', key: 'supplier', width: 28 },
        { header: 'Purchase Date', key: 'date', width: 14 },
        { header: 'Medicine ID', key: 'medicineId', width: 12 },
        { header: 'Medicine Name', key: 'name', width: 30 },
        { header: 'Brand', key: 'brand', width: 24 },
        { header: 'Batch No', key: 'batchNo', width: 14 },
        { header: 'Expiry Date', key: 'expiryDate', width: 14 },
        { header: 'Quantity', key: 'quantity', width: 12 },
        { header: 'Purchase Price', key: 'purchasePrice', width: 14 },
        { header: 'Selling Price', key: 'sellingPrice', width: 14 },
        { header: 'Line Amount', key: 'lineAmount', width: 14 },
        { header: 'Invoice file', key: 'invoiceFile', width: 28 },
      ];
      rows.forEach((p) => {
        (p.items || []).forEach((item) => {
          const qty = Number(item.quantity ?? item.qty ?? 0);
          const purchasePrice = Number(item.purchasePrice || 0);
          const sellingPrice = Number(item.sellingPrice ?? item.price ?? 0);
          formSheet.addRow({
            poNo: p.id || '—',
            invoiceNo: p.invoiceNo || '—',
            supplier: p.supplier || '—',
            date: p.date || '—',
            medicineId: item.medicineId != null && item.medicineId !== '' ? item.medicineId : '—',
            name: item.name || '—',
            brand: item.brand || '—',
            batchNo: item.batchNo || '—',
            expiryDate: item.expiryDate || item.expiry || '—',
            quantity: qty,
            purchasePrice,
            sellingPrice,
            lineAmount: qty * purchasePrice,
            invoiceFile: invoiceFile(p),
          });
        });
      });
    }
    formSheet.getRow(1).font = { bold: true };

    const summary = wb.addWorksheet(isConsumableExport ? 'Consumable summary' : 'Medicine summary');
    summary.columns = [
      { header: 'PO No', key: 'id', width: 14 },
      { header: 'Invoice No', key: 'invoiceNo', width: 16 },
      { header: 'Date', key: 'date', width: 14 },
      { header: 'Supplier', key: 'supplier', width: 28 },
      { header: isConsumableExport ? 'Total items' : 'Total Medicines', key: 'totalItems', width: 14 },
      { header: 'Total Quantity', key: 'totalQty', width: 14 },
      { header: 'Total Amount', key: 'totalAmount', width: 14 },
      { header: 'Invoice file', key: 'invoiceFile', width: 28 },
    ];
    rows.forEach((p) => {
      const items = p.items || [];
      const totalQty = Number(p.totalQuantity || items.reduce((sum, it) => sum + Number(it.quantity ?? it.qty ?? 0), 0));
      const computedAmount = items.reduce(
        (sum, it) => sum + Number(it.quantity ?? it.qty ?? 0) * Number(it.purchasePrice || 0),
        0
      );
      summary.addRow({
        id: p.id || '—',
        invoiceNo: p.invoiceNo || '—',
        date: p.date || '—',
        supplier: p.supplier || '—',
        totalItems: Number(p.totalItems || items.length),
        totalQty,
        totalAmount: Number(p.totalAmount ?? computedAmount ?? 0),
        invoiceFile: invoiceFile(p),
      });
    });
    summary.getRow(1).font = { bold: true };

    const raw = wb.addWorksheet(isConsumableExport ? 'Consumable raw' : 'Medicine raw');
    const keys = Array.from(new Set(rows.flatMap((p) => Object.keys(p || {}))));
    raw.columns = [
      ...keys.map((k) => ({ header: k, key: k, width: Math.max(16, String(k).length + 4) })),
      { header: 'itemsJson', key: 'itemsJson', width: 64 },
    ];
    rows.forEach((p) => {
      const row = {};
      keys.forEach((k) => {
        if (k === 'items' || k === 'invoiceAttachmentData' || k === 'invoiceAttachmentName') return;
        const v = p?.[k];
        row[k] = v == null ? '—' : typeof v === 'object' ? JSON.stringify(v) : String(v);
      });
      row.itemsJson = JSON.stringify(p.items || []);
      raw.addRow(row);
    });
    raw.getRow(1).font = { bold: true };

    const buffer = await wb.xlsx.writeBuffer();
    const blob = new Blob([buffer], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${poTab === 'consumable' ? 'consumable' : 'medicine'}-purchase-report-${new Date().toISOString().slice(0, 10)}.xlsx`;
    a.click();
    URL.revokeObjectURL(url);
    setExportModal((p) => ({ ...p, open: false }));
    toast.success('Purchases Excel downloaded.');
  };

  const handleAddRow = () => {
    setPurchaseItems([...purchaseItems, createEmptyPurchaseLine()]);
  };

  const handleRemoveRow = (id) => {
    if (purchaseItems.length <= 1) {
      setPurchaseItems([createEmptyPurchaseLine()]);
      return;
    }
    setPurchaseItems(purchaseItems.filter((item) => item.id !== id));
  };

  const handleItemChange = (id, field, value) => {
    setPurchaseItems(purchaseItems.map(item => {
      if (item.id === id) {
        const updated = { ...item, [field]: value };
        if (field === 'name') {
          if (isConsumablePurchaseFlow) {
            const c = consumablesList.find((x) => x.name === value);
            if (c) {
              updated.medicineId = c.id;
              updated.brand = c.brand || '';
              updated.rack = c.rack || '';
              updated.sellingPrice = c.price != null && c.price !== '' ? c.price : '';
              updated.purchasePrice = '';
            } else {
              updated.medicineId = '';
            }
          } else {
            const med = medicinesList.find((m) => m.name === value);
            if (med) {
              updated.purchasePrice = med.purchasePrice != null && med.purchasePrice !== '' ? med.purchasePrice : '';
              updated.sellingPrice =
                med.sellingPrice != null && med.sellingPrice !== ''
                  ? med.sellingPrice
                  : med.price != null && med.price !== ''
                    ? med.price
                    : '';
              updated.medicineId = med.id;
              updated.brand = med.brand || '';
            } else {
              updated.medicineId = '';
            }
          }
        }
        return updated;
      }
      return item;
    }));
  };

  const handleSavePurchase = () => {
    if (!supplier.trim() || !invoiceNo.trim()) {
      toast.error('Supplier and Invoice Number are required.');
      return;
    }
    if (purchaseItems.length === 0) {
      toast.error(`Add at least one ${isConsumablePurchaseFlow ? 'consumable' : 'medicine'} line to the purchase order.`);
      return;
    }
    
    const invalidItems = purchaseItems.some(item => !item.name.trim() || Number(item.quantity) <= 0);
    if (invalidItems) {
      toast.error(`Each line needs a ${isConsumablePurchaseFlow ? 'consumable' : 'medicine'} name and quantity greater than 0.`);
      return;
    }

    try {
      if (isConsumablePurchaseFlow) {
        if (editingPurchaseId) {
          toast.error('Editing consumable purchases is not supported yet.');
          return;
        }
        addConsumablePurchase({
          supplier,
          invoiceNo,
          date: purchaseDate,
          invoiceAttachmentName,
          invoiceAttachmentData,
          items: purchaseItems.map((item) => ({
            consumableId: Number(item.medicineId || 0),
            medicineId: Number(item.medicineId || 0),
            name: item.name,
            brand: item.brand || '',
            rack: item.rack || '',
            batchNo: item.batchNo || '',
            expiryDate: item.expiryDate || '',
            quantity: Number(item.quantity),
            purchasePrice: Number(item.purchasePrice) || 0,
            sellingPrice: Number(item.sellingPrice) || 0,
          })),
        });
        toast.success('Consumable purchase saved and inventory updated.');
        setIsAddModalOpen(false);
        resetForm();
        return;
      }

      const payload = {
        supplier,
        invoiceNo,
        date: purchaseDate,
        invoiceAttachmentName,
        invoiceAttachmentData,
        items: purchaseItems.map(item => ({
          medicineId: Number(item.medicineId || 0),
          name: item.name,
          brand: item.brand || '',
          batchNo: item.batchNo || '',
          expiryDate: item.expiryDate || '',
          quantity: Number(item.quantity),
          purchasePrice: Number(item.purchasePrice) || 0,
          sellingPrice: Number(item.sellingPrice) || 0
        }))
      };
      if (editingPurchaseId) {
        updatePurchase(editingPurchaseId, payload);
        toast.success('Purchase order updated and inventory adjusted successfully!');
      } else {
        addPurchase(payload);
        toast.success('Purchase order saved and inventory updated successfully!');
      }
      
      setIsAddModalOpen(false);
      resetForm();
    } catch {
      toast.error('Failed to save purchase order.');
    }
  };

  const resetForm = () => {
    setEditingPurchaseId(null);
    setIsConsumablePurchaseFlow(false);
    setSupplier('');
    setInvoiceNo('');
    setPurchaseDate(new Date().toISOString().split('T')[0]);
    setPurchaseItems([]);
    setInvoiceAttachmentName('');
    setInvoiceAttachmentData('');
  };

  const closeAddModal = () => {
    setIsAddModalOpen(false);
    resetForm();
  };

  const handleInvoiceUpload = (event) => {
    const file = event.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      setInvoiceAttachmentName(file.name);
      setInvoiceAttachmentData(typeof reader.result === 'string' ? reader.result : '');
    };
    reader.onerror = () => toast.error('Failed to read invoice file.');
    reader.readAsDataURL(file);
  };

  const getPurchaseItemList = (po) => po?.items || [];

  const medicinePoTotals = useMemo(() => {
    let medicineLines = 0;
    let qtySum = 0;
    filteredPurchases.forEach((po) => {
      const items = po?.items || [];
      medicineLines += Number(po.totalItems ?? items.length ?? 0);
      qtySum += Number(
        po.totalQuantity ??
          items.reduce((s, i) => s + Number(i.quantity ?? i.qty ?? 0), 0)
      );
    });
    return { orders: filteredPurchases.length, medicineLines, qtySum };
  }, [filteredPurchases]);

  const consumablePoTotals = useMemo(() => {
    let itemLines = 0;
    let qtySum = 0;
    filteredConsumablePurchases.forEach((po) => {
      const items = po?.items || [];
      itemLines += Number(po.totalItems ?? items.length ?? 0);
      qtySum += Number(
        po.totalQuantity ??
          items.reduce((s, i) => s + Number(i.quantity ?? i.qty ?? 0), 0)
      );
    });
    return { orders: filteredConsumablePurchases.length, itemLines, qtySum };
  }, [filteredConsumablePurchases]);

  const fmtInr = (v) => {
    const n = Number(v);
    return `₹${Number.isFinite(n) ? n.toFixed(2) : '0.00'}`;
  };

  const openEditPurchase = (po) => {
    setIsConsumablePurchaseFlow(false);
    setEditingPurchaseId(po.id);
    setSupplier(po.supplier || '');
    setInvoiceNo(po.invoiceNo || po.id || '');
    setPurchaseDate(po.date || new Date().toISOString().split('T')[0]);
    const mappedItems = getPurchaseItemList(po).map((it, idx) => ({
      id: Date.now() + idx,
      medicineId: it.medicineId || it.consumableId || '',
      name: it.name || '',
      brand: it.brand || '',
      rack: it.rack || '',
      batchNo: it.batchNo || '',
      expiryDate: it.expiryDate || it.expiry || '',
      quantity: Number(it.quantity ?? it.qty ?? 0),
      purchasePrice: it.purchasePrice === 0 || it.purchasePrice === '0' ? '' : (it.purchasePrice ?? ''),
      sellingPrice: it.sellingPrice === 0 || it.sellingPrice === '0' ? '' : (it.sellingPrice ?? ''),
    }));
    setPurchaseItems(mappedItems.length ? mappedItems : [createEmptyPurchaseLine()]);
    setInvoiceAttachmentName(po.invoiceAttachmentName || '');
    setInvoiceAttachmentData(po.invoiceAttachmentData || '');
    setIsAddModalOpen(true);
  };

  const handleDeletePurchase = (po) => {
    const ok = window.confirm(`Delete purchase ${po.invoiceNo || po.id}? Inventory quantities will be reversed.`);
    if (!ok) return;
    const done = deletePurchase(po.id);
    if (done) {
      toast.success('Purchase deleted and inventory adjusted.');
      if (purchaseViewModal?.po?.id === po.id) closePurchaseViewModal();
    } else {
      toast.error('Failed to delete purchase.');
    }
  };

  const handleDeleteConsumablePurchase = (po) => {
    const ok = window.confirm(
      `Delete consumable purchase ${po.invoiceNo || po.id}? The PO record will be removed; stock is not automatically reversed.`
    );
    if (!ok) return;
    const done = deleteConsumablePurchase(po.id);
    if (done) {
      toast.success('Consumable purchase removed.');
      loadData();
      if (purchaseViewModal?.po?.id === po.id) closePurchaseViewModal();
    } else {
      toast.error('Failed to delete purchase.');
    }
  };

  return (
    <div className="bg-[#F8FAFC] min-h-screen p-6 lg:p-10">
      <div className="max-w-7xl mx-auto">
        
        {/* Header */}
        <div className="mb-10 flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div className="min-w-0">
            <h1 className="text-4xl font-black text-[#0F172A] tracking-tight">Purchase Orders</h1>
          </div>
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setExportModal({ open: true, mode: 'all', from: '', to: '' })}
              className="inline-flex items-center gap-2 rounded-2xl border border-slate-200 bg-white px-4 py-3 text-sm font-black text-[#164264] shadow-sm hover:bg-slate-50"
            >
              <Download size={16} />
              Download Excel
            </button>
            <button 
              type="button"
              onClick={() => {
                resetForm();
                setIsConsumablePurchaseFlow(poTab === 'consumable');
                setPurchaseItems([createEmptyPurchaseLine()]);
                setIsAddModalOpen(true);
              }}
              className="flex items-center gap-2 px-6 py-3 bg-[#164264] text-white rounded-2xl text-sm font-bold shadow-sm hover:bg-[#0F2D44] transition-all"
            >
              <Plus size={18} />
              Add New Purchase
            </button>
          </div>
        </div>

        <div className="mb-6 flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => setPoTab('medicine')}
            className={`rounded-2xl px-5 py-2.5 text-xs font-black uppercase tracking-wider transition-all ${
              poTab === 'medicine'
                ? 'bg-[#164264] text-white shadow-md'
                : 'bg-white border border-slate-200 text-slate-600 hover:bg-slate-50'
            }`}
          >
            Medicine
          </button>
          <button
            type="button"
            onClick={() => setPoTab('consumable')}
            className={`rounded-2xl px-5 py-2.5 text-xs font-black uppercase tracking-wider transition-all ${
              poTab === 'consumable'
                ? 'bg-[#164264] text-white shadow-md'
                : 'bg-white border border-slate-200 text-slate-600 hover:bg-slate-50'
            }`}
          >
            Consumable
          </button>
        </div>

        {/* Filters */}
        <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-sm mb-6 flex items-center">
          <div className="relative flex-1 max-w-md">
            <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400" size={18} />
            <input 
              type="text" 
              placeholder="Search by supplier or invoice no..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full pl-12 pr-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm font-bold text-[#1E293B] focus:outline-none focus:ring-2 focus:ring-[#164264]/10 focus:border-[#164264] transition-all"
            />
          </div>
        </div>

        {/* Purchases List — Medicine */}
        {poTab === 'medicine' && (
        <div className="bg-white rounded-3xl border border-slate-200 shadow-sm overflow-hidden">
          {medicinePoTotals.orders > 0 && (
            <div className="flex flex-wrap items-center gap-x-6 gap-y-2 border-b border-slate-100 bg-teal-50/50 px-6 py-3 text-xs font-bold text-slate-800 sm:text-sm">
              <span>
                <span className="font-black text-[#164264]">{medicinePoTotals.orders}</span> purchase order
                {medicinePoTotals.orders !== 1 ? 's' : ''}
              </span>
              <span>
                Total <span className="font-black text-[#164264]">{medicinePoTotals.medicineLines}</span> medicine line
                {medicinePoTotals.medicineLines !== 1 ? 's' : ''}
              </span>
              <span>
                Total quantity <span className="font-black text-emerald-700">{medicinePoTotals.qtySum}</span> units
              </span>
            </div>
          )}
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-slate-50/50 border-b border-slate-100">
                  <th className="px-6 py-4 text-[10px] font-black text-slate-400 uppercase tracking-widest">Invoice No</th>
                  <th className="px-6 py-4 text-[10px] font-black text-slate-400 uppercase tracking-widest">Supplier</th>
                  <th className="px-6 py-4 text-[10px] font-black text-slate-400 uppercase tracking-widest text-center">Total Medicines</th>
                  <th className="px-6 py-4 text-[10px] font-black text-slate-400 uppercase tracking-widest text-center">Total Quantity</th>
                  <th className="px-6 py-4 text-center text-[10px] font-black text-slate-400 uppercase tracking-widest">Date</th>
                  <th className="px-6 py-4 text-[10px] font-black text-slate-400 uppercase tracking-widest text-center">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredPurchases.length > 0 ? (
                  filteredPurchases.map((po) => (
                    <tr key={po.id} className="hover:bg-slate-50 transition-colors">
                      <td className="px-6 py-5">
                        <div className="flex items-center gap-3 min-w-0">
                          <div className="w-10 h-10 shrink-0 rounded-xl bg-[#164264]/5 flex items-center justify-center text-[#164264]">
                            <FileText size={18} />
                          </div>
                          <span className="text-sm font-black text-[#1E293B] truncate">{po.invoiceNo || po.id}</span>
                        </div>
                      </td>
                      <td className="px-6 py-5">
                        <span className="text-sm font-bold text-slate-600">{po.supplier}</span>
                      </td>
                      <td className="px-6 py-5 text-center">
                        <span className="inline-flex items-center justify-center px-2.5 py-1 rounded-lg bg-slate-100 text-xs font-black text-slate-600">
                          {po.totalItems || getPurchaseItemList(po).length}
                        </span>
                      </td>
                      <td className="px-6 py-5 text-center">
                        <span className="inline-flex items-center justify-center px-2.5 py-1 rounded-lg bg-emerald-50 text-xs font-black text-emerald-700">
                          {po.totalQuantity || getPurchaseItemList(po).reduce((sum, i) => sum + Number(i.quantity ?? i.qty ?? 0), 0)}
                        </span>
                      </td>
                      <td className="px-6 py-5 text-center">
                        <div className="flex items-center justify-center gap-2 text-sm font-bold text-slate-500">
                          <Calendar size={14} className="shrink-0" aria-hidden />
                          {new Date(po.date).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' })}
                        </div>
                      </td>
                      <td className="px-6 py-5">
                        <div className="flex items-center justify-center gap-2 flex-wrap">
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              e.preventDefault();
                              openPurchaseViewModal(po);
                            }}
                            aria-label="View purchase details and invoice"
                            title="View medicines and invoice"
                            className="inline-flex items-center justify-center gap-1 px-2.5 py-2 rounded-lg border text-xs font-black border-[#164264]/30 text-[#164264] bg-[#164264]/5 hover:bg-[#164264]/10"
                          >
                            <Eye size={14} aria-hidden />
                            View
                          </button>
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              openEditPurchase(po);
                            }}
                            aria-label="Edit purchase"
                            title="Edit purchase"
                            className="inline-flex items-center justify-center p-2 rounded-lg border border-slate-200 text-slate-700 hover:bg-slate-50"
                          >
                            <Pencil size={14} />
                          </button>
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              handleDeletePurchase(po);
                            }}
                            aria-label="Delete purchase"
                            title="Delete purchase"
                            className="inline-flex items-center justify-center p-2 rounded-lg border border-rose-200 text-rose-700 hover:bg-rose-50"
                          >
                            <Trash2 size={14} />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))
                ) : (
                  <tr>
                    <td colSpan="6" className="px-6 py-12 text-center text-slate-400 font-medium">
                      No purchase orders found.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
        )}

        {/* Consumable purchase orders */}
        {poTab === 'consumable' && (
        <div className="bg-white rounded-3xl border border-slate-200 shadow-sm overflow-hidden">
          {consumablePoTotals.orders > 0 && (
            <div className="flex flex-wrap items-center gap-x-6 gap-y-2 border-b border-slate-100 bg-teal-50/50 px-6 py-3 text-xs font-bold text-slate-800 sm:text-sm">
              <span>
                <span className="font-black text-teal-800">{consumablePoTotals.orders}</span> consumable PO
                {consumablePoTotals.orders !== 1 ? 's' : ''}
              </span>
              <span>
                Total <span className="font-black text-teal-800">{consumablePoTotals.itemLines}</span> consumable line
                {consumablePoTotals.itemLines !== 1 ? 's' : ''}
              </span>
              <span>
                Total quantity <span className="font-black text-emerald-700">{consumablePoTotals.qtySum}</span> units
              </span>
            </div>
          )}
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-slate-50/50 border-b border-slate-100">
                  <th className="px-6 py-4 text-[10px] font-black text-slate-400 uppercase tracking-widest">Invoice No</th>
                  <th className="px-6 py-4 text-[10px] font-black text-slate-400 uppercase tracking-widest">Supplier</th>
                  <th className="px-6 py-4 text-[10px] font-black text-slate-400 uppercase tracking-widest text-center">Total items</th>
                  <th className="px-6 py-4 text-[10px] font-black text-slate-400 uppercase tracking-widest text-center">Total Quantity</th>
                  <th className="px-6 py-4 text-center text-[10px] font-black text-slate-400 uppercase tracking-widest">Date</th>
                  <th className="px-6 py-4 text-[10px] font-black text-slate-400 uppercase tracking-widest text-center">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredConsumablePurchases.length > 0 ? (
                  filteredConsumablePurchases.map((po) => (
                    <tr key={po.id} className="hover:bg-slate-50 transition-colors">
                      <td className="px-6 py-5">
                        <div className="flex items-center gap-3 min-w-0">
                          <div className="w-10 h-10 shrink-0 rounded-xl bg-teal-500/10 flex items-center justify-center text-teal-700">
                            <Package size={18} />
                          </div>
                          <span className="text-sm font-black text-[#1E293B] truncate">{po.invoiceNo || po.id}</span>
                        </div>
                      </td>
                      <td className="px-6 py-5">
                        <span className="text-sm font-bold text-slate-600">{po.supplier}</span>
                      </td>
                      <td className="px-6 py-5 text-center">
                        <span className="inline-flex items-center justify-center px-2.5 py-1 rounded-lg bg-slate-100 text-xs font-black text-slate-600">
                          {po.totalItems || getPurchaseItemList(po).length}
                        </span>
                      </td>
                      <td className="px-6 py-5 text-center">
                        <span className="inline-flex items-center justify-center px-2.5 py-1 rounded-lg bg-emerald-50 text-xs font-black text-emerald-700">
                          {po.totalQuantity || getPurchaseItemList(po).reduce((sum, i) => sum + Number(i.quantity ?? i.qty ?? 0), 0)}
                        </span>
                      </td>
                      <td className="px-6 py-5 text-center">
                        <div className="flex items-center justify-center gap-2 text-sm font-bold text-slate-500">
                          <Calendar size={14} className="shrink-0" aria-hidden />
                          {new Date(po.date).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' })}
                        </div>
                      </td>
                      <td className="px-6 py-5">
                        <div className="flex items-center justify-center gap-2 flex-wrap">
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              e.preventDefault();
                              openPurchaseViewModal(po);
                            }}
                            aria-label="View consumable purchase"
                            className="inline-flex items-center justify-center gap-1 px-2.5 py-2 rounded-lg border text-xs font-black border-[#164264]/30 text-[#164264] bg-[#164264]/5 hover:bg-[#164264]/10"
                          >
                            <Eye size={14} aria-hidden />
                            View
                          </button>
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              handleDeleteConsumablePurchase(po);
                            }}
                            aria-label="Delete consumable purchase"
                            className="inline-flex items-center justify-center p-2 rounded-lg border border-rose-200 text-rose-700 hover:bg-rose-50"
                          >
                            <Trash2 size={14} />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))
                ) : (
                  <tr>
                    <td colSpan="6" className="px-6 py-12 text-center text-slate-400 font-medium">
                      No consumable purchase orders yet.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
        )}

      </div>

      {/* Add Purchase Modal */}
      {isAddModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-6">
          <div className="absolute inset-0 bg-slate-900/40 backdrop-blur-sm" onClick={closeAddModal}></div>
          <div className="relative w-full max-w-5xl bg-white rounded-[32px] shadow-2xl flex flex-col max-h-[90vh] overflow-hidden">
            
            {/* Modal Header */}
            <div className="px-8 py-6 border-b border-slate-100 flex items-center justify-between bg-slate-50/50">
              <div className="flex items-center gap-4">
                <div className="w-12 h-12 rounded-2xl bg-[#164264] flex items-center justify-center text-white shadow-md">
                  <Package size={24} />
                </div>
                <div>
                  <h2 className="text-2xl font-black text-[#0F172A] tracking-tight">
                    {editingPurchaseId
                      ? 'Edit purchase'
                      : isConsumablePurchaseFlow
                        ? 'Add consumable purchase'
                        : 'Add medicine purchase'}
                  </h2>
                </div>
              </div>
              <button type="button" onClick={closeAddModal} className="p-2 text-slate-400 hover:bg-slate-100 hover:text-slate-600 rounded-xl transition-all">
                <X size={24} />
              </button>
            </div>

            {/* Modal Body */}
            <div className="flex-1 overflow-y-auto p-8">
              {!editingPurchaseId && (
                <div className="mb-8 flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      setIsConsumablePurchaseFlow(false);
                      setPurchaseItems([createEmptyPurchaseLine()]);
                    }}
                    className={`rounded-2xl px-5 py-2.5 text-xs font-black uppercase tracking-wider transition-all ${
                      !isConsumablePurchaseFlow
                        ? 'bg-[#164264] text-white shadow-md'
                        : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                    }`}
                  >
                    Medicine
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setIsConsumablePurchaseFlow(true);
                      setPurchaseItems([createEmptyPurchaseLine()]);
                    }}
                    className={`rounded-2xl px-5 py-2.5 text-xs font-black uppercase tracking-wider transition-all ${
                      isConsumablePurchaseFlow
                        ? 'bg-[#164264] text-white shadow-md'
                        : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                    }`}
                  >
                    Consumable
                  </button>
                </div>
              )}
              
              {/* Top Details Form */}
              <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
                <div>
                  <label className="block text-[11px] font-black uppercase tracking-widest text-slate-400 mb-2">Supplier Name *</label>
                  <input 
                    type="text" 
                    value={supplier}
                    onChange={(e) => setSupplier(e.target.value)}
                    placeholder="e.g. PharmaCorp"
                    className="w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-xl text-sm font-bold text-[#1E293B] focus:ring-2 focus:ring-[#164264]/10 focus:border-[#164264] outline-none transition-all"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-black uppercase tracking-widest text-slate-400 mb-2">Invoice Number *</label>
                  <input 
                    type="text" 
                    value={invoiceNo}
                    onChange={(e) => setInvoiceNo(e.target.value)}
                    placeholder="INV-XXXX"
                    className="w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-xl text-sm font-bold text-[#1E293B] focus:ring-2 focus:ring-[#164264]/10 focus:border-[#164264] outline-none transition-all"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-black uppercase tracking-widest text-slate-400 mb-2">Purchase Date</label>
                  <input 
                    type="date" 
                    value={purchaseDate}
                    onChange={(e) => setPurchaseDate(e.target.value)}
                    className="w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-xl text-sm font-bold text-[#1E293B] focus:ring-2 focus:ring-[#164264]/10 focus:border-[#164264] outline-none transition-all"
                  />
                </div>
              </div>

              <div className="mb-8">
                <label className="block text-[11px] font-black uppercase tracking-widest text-slate-400 mb-2">
                  Invoice Upload
                </label>
                <div className="flex flex-col sm:flex-row sm:items-center gap-3">
                  <label className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl border border-slate-200 bg-white text-sm font-bold text-[#164264] cursor-pointer hover:bg-slate-50 transition-colors">
                    <Paperclip size={14} />
                    {invoiceAttachmentName ? 'Change invoice file' : 'Upload invoice file'}
                    <input
                      type="file"
                      accept=".pdf,.jpg,.jpeg,.png,.webp"
                      onChange={handleInvoiceUpload}
                      className="hidden"
                    />
                  </label>
                  <span className="text-xs font-bold text-slate-500 break-all">
                    {invoiceAttachmentName || 'No invoice file selected'}
                  </span>
                </div>
              </div>

              <div className="h-px bg-slate-100 w-full mb-8"></div>

              {/* Medicine Table */}
              <div>
                <div className="flex items-center justify-between mb-4">
                  <h3 className="text-sm font-black uppercase tracking-widest text-[#164264]">Purchase Items</h3>
                  <button 
                    onClick={handleAddRow}
                    className="flex items-center gap-1.5 px-3 py-1.5 bg-slate-100 text-[#164264] rounded-lg text-xs font-black hover:bg-slate-200 transition-colors"
                  >
                    <Plus size={14} /> Add Row
                  </button>
                </div>
                
                <div className="bg-white border border-slate-200 rounded-2xl overflow-hidden">
                  <table className="w-full text-left border-collapse">
                    <thead className="bg-slate-50 border-b border-slate-200">
                      <tr>
                        <th className="px-4 py-3.5 text-sm font-black uppercase tracking-wide text-[#0F172A] w-[20%]">
                          {isConsumablePurchaseFlow ? 'Consumable name' : 'Medicine name'}
                        </th>
                        <th className="px-4 py-3.5 text-sm font-black uppercase tracking-wide text-[#0F172A] w-[15%]">Brand</th>
                        <th className="px-4 py-3.5 text-sm font-black uppercase tracking-wide text-[#0F172A] w-[12%]">Batch No</th>
                        <th className="px-4 py-3.5 text-sm font-black uppercase tracking-wide text-[#0F172A] w-[14%]">Expiry Date</th>
                        <th className="px-4 py-3.5 text-sm font-black uppercase tracking-wide text-[#0F172A] w-[10%]">Quantity</th>
                        <th className="px-4 py-3.5 text-sm font-black uppercase tracking-wide text-[#0F172A] w-[12%]">Purchase Price</th>
                        <th className="px-4 py-3.5 text-sm font-black uppercase tracking-wide text-[#0F172A] w-[12%]">Selling Price</th>
                        <th className="px-4 py-3.5 w-[5%]"></th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {purchaseItems.map((item) => (
                        <tr key={item.id} className="hover:bg-slate-50/50">
                          <td className="px-4 py-3">
                            <input
                              type="text"
                              list={isConsumablePurchaseFlow ? `consumable-options-${item.id}` : `medicine-options-${item.id}`}
                              value={item.name}
                              onChange={(e) => handleItemChange(item.id, 'name', e.target.value)}
                              placeholder={isConsumablePurchaseFlow ? 'Consumable' : 'Medicine'}
                              className="w-full bg-transparent text-sm font-bold text-[#1E293B] outline-none placeholder:font-medium placeholder:text-slate-300"
                            />
                            {!isConsumablePurchaseFlow && (
                            <datalist id={`medicine-options-${item.id}`}>
                              {medicinesList.map(m => (
                                <option key={m.id} value={m.name} />
                              ))}
                            </datalist>
                            )}
                            {isConsumablePurchaseFlow && (
                            <datalist id={`consumable-options-${item.id}`}>
                              {consumablesList.map((c) => (
                                <option key={c.id} value={c.name} />
                              ))}
                            </datalist>
                            )}
                          </td>
                          <td className="px-4 py-3">
                            <input
                              type="text"
                              value={item.brand}
                              onChange={(e) => handleItemChange(item.id, 'brand', e.target.value)}
                              placeholder="Brand"
                              className="w-full bg-transparent text-sm font-bold text-[#1E293B] outline-none placeholder:font-medium placeholder:text-slate-300"
                            />
                          </td>
                          <td className="px-4 py-3">
                            <input 
                              type="text" 
                              value={item.batchNo}
                              onChange={(e) => handleItemChange(item.id, 'batchNo', e.target.value)}
                              placeholder="Batch"
                              className="w-full bg-transparent text-sm font-bold text-[#1E293B] outline-none placeholder:font-medium placeholder:text-slate-300"
                            />
                          </td>
                          <td className="px-4 py-3">
                            <input 
                              type="date" 
                              value={item.expiryDate}
                              onChange={(e) => handleItemChange(item.id, 'expiryDate', e.target.value)}
                              className="w-full bg-transparent text-sm font-bold text-[#1E293B] outline-none"
                            />
                          </td>
                          <td className="px-4 py-3">
                            <input 
                              type="number" 
                              value={item.quantity}
                              onChange={(e) => handleItemChange(item.id, 'quantity', e.target.value)}
                              className="w-full bg-transparent text-sm font-bold text-[#1E293B] outline-none"
                              min="1"
                            />
                          </td>
                          <td className="px-4 py-3">
                            <div className="flex items-center">
                              <span className="text-sm font-bold text-slate-400 mr-1">₹</span>
                              <input 
                                type="number" 
                                value={item.purchasePrice}
                                onChange={(e) => handleItemChange(item.id, 'purchasePrice', e.target.value)}
                                className="w-full bg-transparent text-sm font-bold text-[#1E293B] outline-none"
                              />
                            </div>
                          </td>
                          <td className="px-4 py-3">
                            <div className="flex items-center">
                              <span className="text-sm font-bold text-slate-400 mr-1">₹</span>
                              <input 
                                type="number" 
                                value={item.sellingPrice}
                                onChange={(e) => handleItemChange(item.id, 'sellingPrice', e.target.value)}
                                className="w-full bg-transparent text-sm font-bold text-[#1E293B] outline-none"
                              />
                            </div>
                          </td>
                          <td className="px-4 py-3 text-center">
                            <button 
                              onClick={() => handleRemoveRow(item.id)}
                              className="p-1.5 text-slate-300 hover:text-rose-500 hover:bg-rose-50 rounded-lg transition-colors"
                            >
                              <Trash2 size={16} />
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                  {purchaseItems.length === 0 && (
                     <div className="p-8 text-center text-sm font-bold text-slate-400">
                       No items added. Click "Add Row" to start.
                     </div>
                  )}
                </div>
                
                {/* Total Summary inside Modal */}
                <div className="mt-4 flex justify-end">
                   <div className="bg-slate-50 p-4 rounded-xl border border-slate-200 min-w-[300px]">
                     <div className="flex justify-between items-center mb-2">
                       <span className="text-xs font-bold text-slate-500 uppercase">Total Items</span>
                       <span className="text-sm font-black text-[#1E293B]">{purchaseItems.length}</span>
                     </div>
                     <div className="flex justify-between items-center pt-2 border-t border-slate-200">
                       <span className="text-xs font-black text-[#164264] uppercase">Total Amount</span>
                       <span className="text-lg font-black text-emerald-600">
                         ₹{purchaseItems.reduce((sum, item) => sum + (Number(item.quantity) * (Number(item.purchasePrice) || 0)), 0).toFixed(2)}
                       </span>
                     </div>
                   </div>
                </div>

              </div>
            </div>

            {/* Modal Footer */}
            <div className="px-8 py-6 border-t border-slate-100 bg-white flex items-center justify-end gap-4">
              <button 
                type="button"
                onClick={closeAddModal}
                className="px-6 py-3 rounded-2xl text-sm font-bold text-slate-500 hover:bg-slate-50 border border-transparent hover:border-slate-200 transition-all"
              >
                Cancel
              </button>
              <button 
                onClick={handleSavePurchase}
                className="flex items-center gap-2 px-8 py-3 bg-[#45A4A7] hover:bg-[#368b8e] text-white rounded-2xl text-sm font-black shadow-lg shadow-[#45A4A7]/30 transition-all"
              >
                <Check size={18} /> {editingPurchaseId ? 'Update Purchase' : 'Save Purchase'}
              </button>
            </div>
          </div>
        </div>
      )}

      {exportModal.open && (
        <div className="fixed inset-0 z-[70] flex items-center justify-center p-4">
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
                  Download Purchases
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
                    <option value="all">All records (no date filter)</option>
                    <option value="week">Past 7 Days</option>
                    <option value="month">Past 30 Days</option>
                    <option value="year">Past 1 Year</option>
                    <option value="custom">Customize Date Range</option>
                  </select>
                  <ChevronDown className="pointer-events-none absolute right-4 top-1/2 -translate-y-1/2 text-slate-400" size={18} />
                </div>
              </label>

              <p className="rounded-xl border border-slate-100 bg-slate-50 px-4 py-3 text-xs font-semibold leading-relaxed text-slate-600">
                {poTab === 'consumable'
                  ? 'This file includes consumable purchase orders only. Open the Medicine tab to export medicine POs.'
                  : 'This file includes medicine purchase orders only. Open the Consumable tab to export consumable POs.'}
              </p>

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
                  onClick={handleExportPurchasesExcel}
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

      {/* Purchase view: line items + Invoice tab */}
      {purchaseViewModal && (
        <div
          className="fixed inset-0 z-[60] flex items-center justify-center p-3 sm:p-6"
          role="dialog"
          aria-modal="true"
          aria-labelledby="purchase-view-title"
        >
          <button
            type="button"
            className="absolute inset-0 bg-slate-900/70 backdrop-blur-sm"
            aria-label="Close"
            onClick={closePurchaseViewModal}
          />
          <div className="relative z-10 flex max-h-[92vh] w-full max-w-3xl flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xl">
            <div className="flex shrink-0 flex-col gap-3 border-b border-slate-100 bg-slate-50 px-4 py-3 sm:flex-row sm:items-center sm:justify-between sm:px-5">
              <div className="min-w-0 pr-8">
                <p id="purchase-view-title" className="text-sm font-black text-slate-800">
                  {purchaseViewModal.po.invoiceNo || purchaseViewModal.po.id} · {purchaseViewModal.po.supplier}
                </p>
                <p className="mt-0.5 text-[10px] font-bold uppercase tracking-widest text-slate-400">
                  Purchase view
                </p>
              </div>
              <button
                type="button"
                onClick={closePurchaseViewModal}
                aria-label="Close"
                className="absolute right-3 top-3 rounded-xl p-2 text-slate-500 hover:bg-slate-200/80 sm:static sm:p-2"
              >
                <X size={22} />
              </button>
            </div>

            <div className="flex shrink-0 gap-1 border-b border-slate-100 bg-white px-3 pt-2 sm:px-4">
              <button
                type="button"
                onClick={() =>
                  setPurchaseViewModal((p) => (p ? { ...p, tab: 'medicines' } : null))
                }
                className={`rounded-t-lg px-4 py-2.5 text-xs font-black uppercase tracking-wider transition-colors ${
                  purchaseViewModal.tab === 'medicines'
                    ? 'bg-[#164264] text-white'
                    : 'text-slate-500 hover:bg-slate-50'
                }`}
              >
                {isConsumableViewPo(purchaseViewModal.po) ? 'Consumables' : 'Medicines'}
              </button>
              <button
                type="button"
                onClick={() =>
                  setPurchaseViewModal((p) => (p ? { ...p, tab: 'invoice' } : null))
                }
                className={`rounded-t-lg px-4 py-2.5 text-xs font-black uppercase tracking-wider transition-colors ${
                  purchaseViewModal.tab === 'invoice'
                    ? 'bg-[#164264] text-white'
                    : 'text-slate-500 hover:bg-slate-50'
                }`}
              >
                Invoice
              </button>
            </div>

            <div className="min-h-0 flex-1 overflow-y-auto bg-white">
              {purchaseViewModal.tab === 'medicines' ? (
                <div className="overflow-x-auto p-3 sm:p-4">
                  <div className="mb-4 rounded-2xl border border-slate-200 bg-gradient-to-b from-slate-50/90 to-white px-4 py-4 shadow-sm sm:px-5">
                    <p className="mb-3 border-b border-slate-100 pb-2 text-[10px] font-black uppercase tracking-[0.2em] text-[#164264]">
                      Order summary
                    </p>
                    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 lg:gap-3">
                      <div className="min-w-0 rounded-xl border border-slate-100 bg-white px-3 py-2.5 shadow-[inset_0_1px_0_rgba(255,255,255,0.9)]">
                        <p className="text-[10px] font-black uppercase tracking-wider text-slate-400">Purchase date</p>
                        <p className="mt-1 flex items-center gap-1.5 text-sm font-black text-slate-900">
                          <Calendar size={14} className="shrink-0 text-[#164264]" aria-hidden />
                          <span>
                            {purchaseViewModal.po.date
                              ? new Date(purchaseViewModal.po.date).toLocaleDateString('en-IN', {
                                  day: '2-digit',
                                  month: 'short',
                                  year: 'numeric',
                                })
                              : '—'}
                          </span>
                        </p>
                      </div>
                      <div className="min-w-0 rounded-xl border border-slate-100 bg-white px-3 py-2.5">
                        <p className="text-[10px] font-black uppercase tracking-wider text-slate-400">Invoice no.</p>
                        <p className="mt-1 flex items-center gap-1.5 text-sm font-black text-slate-900">
                          <FileText size={14} className="shrink-0 text-[#164264]" aria-hidden />
                          <span className="truncate">
                            {purchaseViewModal.po.invoiceNo || purchaseViewModal.po.id || '—'}
                          </span>
                        </p>
                      </div>
                      <div className="min-w-0 rounded-xl border border-slate-100 bg-white px-3 py-2.5 sm:col-span-2 lg:col-span-1">
                        <p className="text-[10px] font-black uppercase tracking-wider text-slate-400">Supplier</p>
                        <p className="mt-1 text-sm font-bold leading-snug text-slate-800 break-words">
                          {purchaseViewModal.po.supplier || '—'}
                        </p>
                      </div>
                    </div>
                  </div>
                  <table className="w-full min-w-[1040px] text-left border-collapse">
                    <thead className="border-b border-slate-200 bg-slate-100/90">
                      <tr>
                        <th className="whitespace-nowrap px-3 py-2.5 text-[10px] font-black uppercase tracking-widest text-[#164264]">
                          {isConsumableViewPo(purchaseViewModal.po) ? 'Consumable' : 'Medicine'}
                        </th>
                        <th className="whitespace-nowrap px-3 py-2.5 text-[10px] font-black uppercase tracking-widest text-[#164264]">
                          Brand
                        </th>
                        {isConsumableViewPo(purchaseViewModal.po) && (
                          <th className="whitespace-nowrap px-3 py-2.5 text-[10px] font-black uppercase tracking-widest text-[#164264]">
                            Rack
                          </th>
                        )}
                        <th className="whitespace-nowrap px-3 py-2.5 text-[10px] font-black uppercase tracking-widest text-[#164264]">
                          Batch
                        </th>
                        <th className="whitespace-nowrap px-3 py-2.5 text-center text-[10px] font-black uppercase tracking-widest text-[#164264]">
                          Expiry
                        </th>
                        <th className="whitespace-nowrap px-3 py-2.5 text-center text-[10px] font-black uppercase tracking-widest text-[#164264]">
                          Qty
                        </th>
                        <th className="whitespace-nowrap px-3 py-2.5 text-right text-[10px] font-black uppercase tracking-widest text-[#164264]">
                          Purchase ₹ <span className="font-bold normal-case text-[9px] text-slate-600">(unit)</span>
                        </th>
                        <th className="whitespace-nowrap px-3 py-2.5 text-right text-[10px] font-black uppercase tracking-widest text-[#164264]">
                          Sell (MRP) ₹ <span className="font-bold normal-case text-[9px] text-slate-600">(unit)</span>
                        </th>
                        <th className="whitespace-nowrap px-3 py-2.5 text-right text-[10px] font-black uppercase tracking-widest text-[#164264]">
                          Line total
                        </th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {getPurchaseItemList(purchaseViewModal.po).map((it, idx) => {
                        const qty = Number(it.quantity ?? it.qty ?? 0);
                        const pPrice = Number(it.purchasePrice ?? 0);
                        const sPrice = Number(it.sellingPrice ?? 0);
                        const lineTotal = qty * pPrice;
                        return (
                          <tr key={`${purchaseViewModal.po.id}-modal-${idx}`} className="align-top">
                            <td className="max-w-[220px] px-3 py-3 text-sm font-black text-slate-800">
                              {it.name || '—'}
                            </td>
                            <td className="px-3 py-3 text-sm font-bold text-slate-600">{it.brand || '—'}</td>
                            {isConsumableViewPo(purchaseViewModal.po) && (
                              <td className="whitespace-nowrap px-3 py-3 text-sm font-bold text-slate-600">
                                {it.rack || '—'}
                              </td>
                            )}
                            <td className="whitespace-nowrap px-3 py-3 font-mono text-xs font-bold text-slate-600">
                              {it.batchNo || '—'}
                            </td>
                            <td className="whitespace-nowrap px-3 py-3 text-center text-sm font-bold text-slate-600">
                              {it.expiryDate || it.expiry || '—'}
                            </td>
                            <td className="whitespace-nowrap px-3 py-3 text-center text-sm font-black tabular-nums text-slate-800">
                              {qty}
                            </td>
                            <td className="whitespace-nowrap px-3 py-3 text-right text-sm font-bold tabular-nums text-slate-700">
                              {fmtInr(pPrice)}
                            </td>
                            <td className="whitespace-nowrap px-3 py-3 text-right text-sm font-bold tabular-nums text-slate-700">
                              {fmtInr(sPrice)}
                            </td>
                            <td className="whitespace-nowrap px-3 py-3 text-right text-sm font-black tabular-nums text-[#164264]">
                              {fmtInr(lineTotal)}
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              ) : purchaseViewModal.invoiceBlob ? (
                <div className="min-h-[280px] overflow-auto bg-slate-100 p-3 sm:p-4">
                  {purchaseViewModal.invoiceBlob.mime.startsWith('image/') ? (
                    <img
                      src={purchaseViewModal.invoiceBlob.url}
                      alt={purchaseViewModal.invoiceBlob.title}
                      className="mx-auto block max-h-[min(72vh,720px)] max-w-full object-contain"
                    />
                  ) : (
                    <iframe
                      title={purchaseViewModal.invoiceBlob.title}
                      src={purchaseViewModal.invoiceBlob.url}
                      className="h-[min(72vh,720px)] w-full rounded-lg border-0 bg-white"
                    />
                  )}
                  {purchaseViewModal.po.invoiceAttachmentData && (
                    <a
                      href={purchaseViewModal.po.invoiceAttachmentData}
                      download={
                        purchaseViewModal.po.invoiceAttachmentName ||
                        `${purchaseViewModal.po.id}-invoice`
                      }
                      className="mt-3 inline-flex items-center gap-1.5 text-xs font-bold text-[#164264] hover:underline"
                      onClick={(e) => e.stopPropagation()}
                    >
                      <Paperclip size={12} />
                      Download file
                    </a>
                  )}
                </div>
              ) : (
                <div className="flex flex-col items-center justify-center gap-2 px-6 py-16 text-center">
                  <Paperclip className="text-slate-300" size={40} />
                  <p className="text-sm font-bold text-slate-500">No invoice file uploaded</p>
                  <p className="max-w-xs text-xs text-slate-400">
                    Upload an invoice when creating or editing this purchase order.
                  </p>
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default PurchaseOrdersPage;
