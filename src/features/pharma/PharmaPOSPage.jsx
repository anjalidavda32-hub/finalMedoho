import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { useLocation } from 'react-router-dom';
import { ScanBarcode, ShoppingCart, CreditCard, Trash2 } from 'lucide-react';
import { toast } from '../../components/Toast';
import { addInvoice, getInvoices, PATIENTS } from '../billing/mockBillingStore';
import { getPatientById } from '../patients/mockPatientStore';
import { getMedicines, addSale } from './mockPharmaStore';
import { getConsumables, applyPosConsumableDeductions } from './mockConsumablesStore';
import { updatePrescription } from '../prescriptions/mockPrescriptionStore';

const newLineId = () => `L-${Date.now()}-${Math.random().toString(36).slice(2, 9)}`;

function normalizeIncomingLines(items, medicines, consumables) {
  if (!Array.isArray(items)) return [];
  return items.map((it, i) => {
    const type = it.type === 'consumable' ? 'consumable' : 'medicine';
    if (type === 'consumable') {
      const c = consumables.find(
        (x) => Number(x.id) === Number(it.consumableId) || String(x.name).toLowerCase() === String(it.name || '').toLowerCase()
      );
      return {
        lineId: newLineId(),
        name: c?.name || it.name,
        type: 'consumable',
        qty: Math.max(1, Number(it.qty) || 1),
        price: Number(it.price ?? c?.price ?? 0),
        consumableId: c?.id ?? it.consumableId,
        sku: c?.sku || '',
      };
    }
    const med =
      medicines.find((m) => m.id === it.medicineId) ||
      medicines.find((m) => String(m.name).toLowerCase() === String(it.name || '').toLowerCase());
    return {
      lineId: newLineId(),
      name: med?.name || it.name,
      type: 'medicine',
      qty: Math.max(1, Number(it.qty) || 1),
      price: Number(it.price ?? med?.sellingPrice ?? 0),
      medicineId: med?.id ?? it.medicineId ?? null,
    };
  });
}

const PharmaPOSPage = () => {
  const location = useLocation();
  const rxData = location.state || {};
  const [medicines, setMedicines] = useState(() => getMedicines());
  const [consumables, setConsumables] = useState(() => getConsumables());
  const [cartItems, setCartItems] = useState(() => {
    const items = location.state?.items;
    if (!Array.isArray(items) || !items.length) return [];
    return normalizeIncomingLines(items, getMedicines(), getConsumables());
  });
  const [patientName, setPatientName] = useState(rxData.patientName || 'Walk-in');
  const [patientId, setPatientId] = useState(String(rxData.patientId || '').trim());
  const [patientPhone, setPatientPhone] = useState(rxData.patientPhone || '');
  const [patientAddress, setPatientAddress] = useState('');
  const [searchQuery, setSearchQuery] = useState('');

  const refreshCatalog = useCallback(() => {
    setMedicines(getMedicines());
    setConsumables(getConsumables());
  }, []);

  useEffect(() => {
    refreshCatalog();
    const on = () => refreshCatalog();
    window.addEventListener('medoho-pharma-store-changed', on);
    return () => window.removeEventListener('medoho-pharma-store-changed', on);
  }, [refreshCatalog]);

  const rxPayloadKey = useMemo(() => {
    try {
      return JSON.stringify({
        pid: rxData.patientId,
        pname: rxData.patientName,
        pphone: rxData.patientPhone,
        items: rxData.items || [],
        pRx: rxData.prescriptionId,
        mode: rxData.mode,
      });
    } catch {
      return String(rxData.prescriptionId || '');
    }
  }, [rxData.patientId, rxData.patientName, rxData.patientPhone, rxData.items, rxData.prescriptionId, rxData.mode]);

  useEffect(() => {
    const meds = getMedicines();
    const cons = getConsumables();
    if (Array.isArray(rxData.items) && rxData.items.length > 0) {
      setCartItems(normalizeIncomingLines(rxData.items, meds, cons));
    } else if (!rxData.prescriptionId) {
      setCartItems([]);
    }
    setPatientName(rxData.patientName || 'Walk-in');
    setPatientId(String(rxData.patientId || '').trim());
    setPatientPhone(rxData.patientPhone || '');
  }, [rxPayloadKey, rxData.items, rxData.patientName, rxData.patientPhone, rxData.patientId, rxData.prescriptionId]);

  useEffect(() => {
    const p = rxData.patientId ? getPatientById(rxData.patientId) : patientId ? getPatientById(patientId) : null;
    if (!String(patientPhone || '').trim()) {
      const fallbackPhone = String(p?.phone || '').trim();
      if (fallbackPhone) setPatientPhone(fallbackPhone);
    }
    if (!String(patientAddress || '').trim()) {
      const fallbackAddress = [p?.address, p?.addr, p?.location, p?.city].map((v) => String(v || '').trim()).find(Boolean);
      if (fallbackAddress) setPatientAddress(fallbackAddress);
    }
  }, [patientPhone, patientAddress, rxData.patientId, patientId]);

  const [discountPercent, setDiscountPercent] = useState(0);
  const [taxPercent, setTaxPercent] = useState(12);
  const [payMode, setPayMode] = useState('cash');
  const [splits, setSplits] = useState({ cash: '', card: '', upi: '' });

  const subtotal = useMemo(
    () => cartItems.reduce((sum, item) => sum + (Number(item.qty || 0) * Number(item.price || 0)), 0),
    [cartItems]
  );
  const discountAmount = Math.max(0, (subtotal * Number(discountPercent || 0)) / 100);
  const taxAmount = Math.max(0, ((subtotal - discountAmount) * Number(taxPercent || 0)) / 100);
  const total = Math.max(0, subtotal - discountAmount + taxAmount);
  const splitPaid = (Number(splits.cash) || 0) + (Number(splits.card) || 0) + (Number(splits.upi) || 0);
  const splitBalance = total - splitPaid;

  const searchMedicines = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return [];
    return medicines.filter(
      (m) =>
        String(m.name || '').toLowerCase().includes(q) ||
        String(m.sku || '').toLowerCase().includes(q)
    ).slice(0, 12);
  }, [medicines, searchQuery]);

  const searchConsumables = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return [];
    return consumables.filter(
      (c) =>
        String(c.name || '').toLowerCase().includes(q) ||
        String(c.sku || '').toLowerCase().includes(q)
    ).slice(0, 12);
  }, [consumables, searchQuery]);

  const addMedicineToCart = (med) => {
    const stock = Number(med.availableStock || 0);
    if (stock <= 0) {
      toast.error(`${med.name} is out of stock.`);
      return;
    }
    setCartItems((prev) => {
      const idx = prev.findIndex((x) => x.type === 'medicine' && x.medicineId === med.id);
      if (idx >= 0) {
        const next = [...prev];
        const nq = Number(next[idx].qty || 0) + 1;
        if (nq > stock) {
          toast.error(`Cannot exceed available stock (${stock}) for ${med.name}.`);
          return prev;
        }
        next[idx] = { ...next[idx], qty: nq };
        return next;
      }
      return [
        ...prev,
        {
          lineId: newLineId(),
          name: med.name,
          type: 'medicine',
          qty: 1,
          price: Number(med.sellingPrice || 0),
          medicineId: med.id,
        },
      ];
    });
    setSearchQuery('');
    toast.success(`${med.name} added`);
  };

  const addConsumableToCart = (c) => {
    const stock = Number(c.stock || 0);
    if (stock <= 0) {
      toast.error(`${c.name} is out of stock.`);
      return;
    }
    setCartItems((prev) => {
      const idx = prev.findIndex((x) => x.type === 'consumable' && x.consumableId === c.id);
      if (idx >= 0) {
        const next = [...prev];
        const nq = Number(next[idx].qty || 0) + 1;
        if (nq > stock) {
          toast.error(`Cannot exceed available stock (${stock}) for ${c.name}.`);
          return prev;
        }
        next[idx] = { ...next[idx], qty: nq };
        return next;
      }
      return [
        ...prev,
        {
          lineId: newLineId(),
          name: c.name,
          type: 'consumable',
          qty: 1,
          price: Number(c.price || 0),
          consumableId: c.id,
          sku: c.sku || '',
        },
      ];
    });
    setSearchQuery('');
    toast.success(`${c.name} added`);
  };

  const updateLine = (lineId, patch) => {
    setCartItems((prev) => prev.map((row) => (row.lineId === lineId ? { ...row, ...patch } : row)));
  };

  const removeLine = (lineId) => {
    setCartItems((prev) => prev.filter((r) => r.lineId !== lineId));
  };

  const validateStockForCheckout = () => {
    const medCatalog = getMedicines();
    const conCatalog = getConsumables();
    for (const row of cartItems) {
      const qty = Number(row.qty || 0);
      const price = Number(row.price || 0);
      if (qty <= 0) return { ok: false, message: `Invalid quantity for ${row.name}.` };
      if (price < 0) return { ok: false, message: `Invalid price for ${row.name}.` };
      if (row.type === 'consumable') {
        const c = conCatalog.find((x) => Number(x.id) === Number(row.consumableId));
        if (!c) return { ok: false, message: `Consumable not found: ${row.name}` };
        if (qty > Number(c.stock || 0)) {
          return { ok: false, message: `Insufficient stock for ${row.name}. Available: ${c.stock}.` };
        }
      } else {
        const m = medCatalog.find((x) => x.id === row.medicineId || String(x.name).toLowerCase() === String(row.name).toLowerCase());
        if (!m) return { ok: false, message: `Medicine not in catalog: ${row.name}` };
        if (qty > Number(m.availableStock || 0)) {
          return { ok: false, message: `Insufficient stock for ${row.name}. Available: ${m.availableStock}.` };
        }
      }
    }
    return { ok: true };
  };

  const handleGenerateBill = () => {
    if (!cartItems.length) {
      toast.error('Cart is empty. Add items or load a prescription.');
      return;
    }
    if (payMode === 'split' && Math.abs(splitBalance) > 0.01) {
      toast.error(splitBalance > 0 ? 'Please complete split amount.' : 'Split exceeds total.');
      return;
    }

    const stockCheck = validateStockForCheckout();
    if (!stockCheck.ok) {
      toast.error(stockCheck.message);
      return;
    }

    const existing = getInvoices();
    const nextNumber = String(existing.length + 1).padStart(4, '0');
    const invoiceId = `INV-${nextNumber}`;
    const payLabel =
      payMode === 'cash' ? 'Cash' : payMode === 'card' ? 'Card / Debit / Credit' : payMode === 'upi' ? 'UPI / Online' : 'Split Payment';
    const paySplits =
      payMode === 'split'
        ? {
            cash: Number(splits.cash) || 0,
            card: Number(splits.card) || 0,
            upi: Number(splits.upi) || 0,
          }
        : null;

    const baseFeeRows = cartItems.map((item) => ({
      t: item.type === 'consumable' ? 'Consumable Charges' : 'Medicine Charges',
      d: `${item.name} (${item.type === 'consumable' ? 'Consumable' : 'Medicine'}) × ${item.qty} @ ₹${Number(item.price || 0).toFixed(2)}`,
      a: Number(item.qty || 0) * Number(item.price || 0),
    }));
    const discountFeeRow =
      Number(discountAmount || 0) > 0
        ? [{ t: `Discount (${Number(discountPercent || 0).toFixed(1)}%)`, d: 'POS discount', a: -Number(discountAmount || 0) }]
        : [];
    const gstFeeRow =
      Number(taxAmount || 0) > 0
        ? [{ t: `GST (${Number(taxPercent || 0).toFixed(1)}%)`, d: 'Applied on taxable value', a: Number(taxAmount || 0) }]
        : [];

    const resolvedPatientId = String(patientId || rxData.patientId || '').trim() || 'PT-NA';

    const invoice = {
      id: invoiceId,
      name: patientName || 'Walk-in',
      date: new Date().toISOString().split('T')[0],
      amount: Number(total.toFixed(2)),
      status: 'pending',
      docName: rxData.doctorName || '—',
      hospName: 'Medoho Health Clinic',
      hospAddr: 'Sector 12, Gandhinagar, Gujarat 382012',
      hospPhone: '+91 9876500000',
      patientId: resolvedPatientId,
      patientAge: '—',
      patientGender: '—',
      patientPhone: patientPhone || '—',
      dept: rxData.department || 'Pharmacy',
      subtotal: Number(subtotal || 0),
      discountPercent: Number(discountPercent || 0),
      discountAmount: Number(discountAmount || 0),
      taxPercent: Number(taxPercent || 0),
      taxAmount: Number(taxAmount || 0),
      fees: [...baseFeeRows, ...discountFeeRow, ...gstFeeRow],
      payMode,
      payLabel,
      paySplits,
      prescriptionId: rxData.prescriptionId || null,
      pharmaPosLineItems: cartItems.map((c) => ({
        name: c.name,
        type: c.type,
        qty: c.qty,
        price: c.price,
      })),
    };

    const medicineSaleLines = cartItems
      .filter((c) => c.type !== 'consumable')
      .map((item) => ({
        type: 'medicine',
        medicineId: item.medicineId,
        name: item.name,
        qty: item.qty,
        sellingPrice: item.price,
      }));
    const consumableSaleLines = cartItems
      .filter((c) => c.type === 'consumable')
      .map((item) => ({
        type: 'consumable',
        consumableId: item.consumableId,
        name: item.name,
        qty: item.qty,
        sellingPrice: item.price,
      }));

    const consumableLines = cartItems
      .filter((c) => c.type === 'consumable')
      .map((c) => ({ consumableId: c.consumableId, name: c.name, qty: c.qty }));
    /* Deduct consumable stock before medicine sale so we never leave medicines sold without consumables applied. */
    if (consumableLines.length) {
      const cres = applyPosConsumableDeductions(consumableLines, {
        patientId: resolvedPatientId,
        invoiceId,
      });
      if (!cres.ok) {
        toast.error(cres.message || 'Consumable stock update failed.');
        return;
      }
    }

    addSale({
      id: invoiceId,
      totalAmount: total,
      subtotal,
      discountPercent: Number(discountPercent || 0),
      discountAmount,
      taxPercent: Number(taxPercent || 0),
      taxAmount,
      payMode,
      payLabel,
      paySplits,
      patientName: patientName || 'Walk-in',
      patientPhone: patientPhone || '—',
      patientAddress: patientAddress || '—',
      paymentMethod: payLabel,
      items: [...medicineSaleLines, ...consumableSaleLines],
    });

    addInvoice({ ...invoice, unifiedPharmaPos: true });

    if (rxData.prescriptionId) {
      const medOnly = cartItems.filter((c) => c.type === 'medicine').map((c) => ({ name: c.name, qty: c.qty }));
      updatePrescription(rxData.prescriptionId, {
        status: rxData.mode === 'partial' ? 'Partially Completed' : 'Completed',
        ...(rxData.mode === 'partial'
          ? { partiallyCompletedAt: new Date().toISOString() }
          : { completedAt: new Date().toISOString() }),
        dispensedItems: medOnly,
        lastInvoiceId: invoice.id,
      });
    }

    toast.success(`Bill ${invoice.id} generated. Inventory updated.`);
    setCartItems([]);
    setSearchQuery('');
    setDiscountPercent(0);
    setTaxPercent(12);
    setPayMode('cash');
    setSplits({ cash: '', card: '', upi: '' });
    refreshCatalog();
  };

  return (
    <div className="bg-[#F8FAFC] min-h-full p-4 md:p-6 lg:p-7">
      <div className="max-w-[1500px] mx-auto">
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 lg:gap-8">
          <div className="lg:col-span-2 flex flex-col gap-6">
            <div>
              <p className="text-[10px] font-bold tracking-[0.18em] uppercase text-[#164264] mb-1">Billing</p>
              <h1 className="text-3xl md:text-[34px] leading-tight font-black text-[#0F172A] tracking-tight">Pharmacy POS</h1>
              {rxData.prescriptionId && (
                <p className="text-xs font-bold text-[#1a6b8a] mt-1.5">
                  Prescription: {rxData.prescriptionId} ({rxData.mode || 'full'}) — add consumables below; one invoice at checkout.
                </p>
              )}
            </div>

            <div className="bg-white border border-[#E2E8F0] rounded-2xl p-5 md:p-6 shadow-sm">
              <div className="space-y-4">
                <div className="relative w-full">
                  <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none">
                    <ScanBarcode className="h-5 w-5 text-slate-400" />
                  </div>
                  <input
                    type="text"
                    readOnly
                    placeholder="Barcode scan (hook to scanner in production)…"
                    className="block w-full pl-11 pr-4 py-3 text-[15px] font-medium border border-slate-200 rounded-xl leading-5 bg-slate-50 placeholder-slate-400 text-slate-500"
                  />
                </div>

                <div>
                  <label className="block text-[11px] font-black uppercase tracking-widest text-slate-500 mb-1.5">
                    Search medicines or consumables
                  </label>
                  <div className="relative w-full z-10">
                    <input
                      type="text"
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                      placeholder="Type name or SKU…"
                      className="block w-full px-4 py-3 text-[15px] font-medium border border-slate-200 rounded-xl leading-5 bg-white placeholder-slate-400 focus:outline-none focus:border-[#164264] focus:ring-1 focus:ring-[#164264] transition-colors shadow-sm"
                    />
                    {searchQuery.trim() && (
                      <div className="absolute top-full left-0 right-0 mt-2 bg-white border border-slate-200 rounded-xl shadow-lg max-h-72 overflow-y-auto z-20 divide-y divide-slate-100">
                        {searchMedicines.length > 0 && (
                          <div>
                            <p className="px-3 py-2 text-[10px] font-black uppercase tracking-widest text-slate-400 bg-slate-50">Medicines</p>
                            {searchMedicines.map((med) => (
                              <button
                                key={med.id}
                                type="button"
                                onClick={() => addMedicineToCart(med)}
                                className="w-full px-4 py-3 hover:bg-slate-50 flex justify-between items-center text-left border-b border-slate-50 last:border-0"
                              >
                                <div>
                                  <p className="text-sm font-bold text-[#1E293B]">{med.name}</p>
                                  <p className="text-xs text-slate-500">Stock: {med.availableStock}</p>
                                </div>
                                <span className="text-sm font-black text-[#164264]">₹{Number(med.sellingPrice).toFixed(2)}</span>
                              </button>
                            ))}
                          </div>
                        )}
                        {searchConsumables.length > 0 && (
                          <div>
                            <p className="px-3 py-2 text-[10px] font-black uppercase tracking-widest text-slate-400 bg-slate-50">Consumables</p>
                            {searchConsumables.map((c) => (
                              <button
                                key={c.id}
                                type="button"
                                onClick={() => addConsumableToCart(c)}
                                className="w-full px-4 py-3 hover:bg-slate-50 flex justify-between items-center text-left border-b border-slate-50 last:border-0"
                              >
                                <div>
                                  <p className="text-sm font-bold text-[#1E293B]">{c.name}</p>
                                  <p className="text-xs text-slate-500">Stock: {c.stock}</p>
                                </div>
                                <span className="text-sm font-black text-teal-700">₹{Number(c.price).toFixed(2)}</span>
                              </button>
                            ))}
                          </div>
                        )}
                        {searchMedicines.length === 0 && searchConsumables.length === 0 && (
                          <div className="p-4 text-sm text-slate-500 text-center">No matches</div>
                        )}
                      </div>
                    )}
                  </div>
                </div>
              </div>
            </div>

            <div className="bg-white border border-[#E2E8F0] rounded-2xl p-5 md:p-6 shadow-sm flex flex-col min-h-[320px]">
              <div className="flex items-center justify-between border-b border-slate-100 pb-4 mb-4">
                <div className="flex items-center gap-2 text-[#164264]">
                  <ShoppingCart size={20} />
                  <h2 className="text-lg font-bold">Cart</h2>
                </div>
                <span className="text-sm font-medium text-slate-500">{cartItems.length} lines</span>
              </div>

              {cartItems.length === 0 ? (
                <div className="flex-1 flex items-center justify-center">
                  <p className="text-sm font-medium text-slate-400 text-center px-4">
                    Cart is empty. Use &quot;Dispense &amp; Generate Bill&quot; from prescriptions, or search above to add medicines and consumables.
                  </p>
                </div>
              ) : (
                <div className="overflow-x-auto rounded-xl border border-slate-100">
                  <table className="w-full min-w-[640px] text-sm">
                    <thead>
                      <tr className="bg-slate-50 text-left text-[10px] font-black uppercase tracking-widest text-slate-500">
                        <th className="px-3 py-2">Item</th>
                        <th className="px-3 py-2 w-28">Type</th>
                        <th className="px-3 py-2 w-24">Qty</th>
                        <th className="px-3 py-2 w-28">Price</th>
                        <th className="px-3 py-2 w-28 text-right">Total</th>
                        <th className="px-2 py-2 w-12" />
                      </tr>
                    </thead>
                    <tbody>
                      {cartItems.map((row) => {
                        const lineTotal = Number(row.qty || 0) * Number(row.price || 0);
                        return (
                          <tr key={row.lineId} className="border-t border-slate-100">
                            <td className="px-3 py-2 font-bold text-slate-800">{row.name}</td>
                            <td className="px-3 py-2">
                              <span
                                className={`text-[10px] font-black uppercase px-2 py-0.5 rounded-full ${
                                  row.type === 'consumable' ? 'bg-teal-50 text-teal-800' : 'bg-blue-50 text-blue-800'
                                }`}
                              >
                                {row.type === 'consumable' ? 'Consumable' : 'Medicine'}
                              </span>
                            </td>
                            <td className="px-3 py-2">
                              <input
                                type="number"
                                min={1}
                                value={row.qty}
                                onChange={(e) => updateLine(row.lineId, { qty: Math.max(1, Number(e.target.value) || 1) })}
                                className="w-full px-2 py-1.5 border border-slate-200 rounded-lg font-bold text-slate-900"
                              />
                            </td>
                            <td className="px-3 py-2">
                              <input
                                type="number"
                                min={0}
                                step="0.01"
                                value={row.price}
                                onChange={(e) => updateLine(row.lineId, { price: Math.max(0, Number(e.target.value) || 0) })}
                                className="w-full px-2 py-1.5 border border-slate-200 rounded-lg font-bold text-slate-900"
                              />
                            </td>
                            <td className="px-3 py-2 text-right font-black text-slate-900">₹{lineTotal.toFixed(2)}</td>
                            <td className="px-2 py-2">
                              <button
                                type="button"
                                onClick={() => removeLine(row.lineId)}
                                className="p-2 rounded-lg text-rose-600 hover:bg-rose-50"
                                aria-label="Remove line"
                              >
                                <Trash2 size={16} />
                              </button>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          </div>

          <div className="lg:col-span-1 flex flex-col gap-6">
            <div className="bg-white border border-[#E2E8F0] rounded-2xl p-5 md:p-6 shadow-sm mt-0 lg:mt-[72px]">
              <h3 className="text-[10px] font-bold tracking-[0.18em] uppercase text-[#45A4A7] mb-5">Patient</h3>

              <div className="space-y-4">
                <div>
                  <label className="block text-[13px] font-bold text-slate-700 mb-1.5">Link patient (optional)</label>
                  <select
                    value={patientId}
                    onChange={(e) => {
                      const id = e.target.value;
                      setPatientId(id);
                      if (!id) return;
                      if (id === '__walkin__') {
                        setPatientName('Walk-in');
                        return;
                      }
                      const preset = PATIENTS.find((p) => p.id === id);
                      if (preset) {
                        setPatientName(preset.name);
                        setPatientPhone(preset.phone || '');
                      }
                      const p = getPatientById(id);
                      if (p) {
                        setPatientName(p.name || preset?.name || 'Walk-in');
                        setPatientPhone(p.phone || preset?.phone || '');
                      }
                    }}
                    className="block w-full px-3 py-2.5 text-sm font-medium border border-slate-200 rounded-lg bg-white text-slate-900"
                  >
                    <option value="">— Select —</option>
                    <option value="__walkin__">Walk-in (no ID)</option>
                    {PATIENTS.map((p) => (
                      <option key={p.id} value={p.id}>
                        {p.name} ({p.id})
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-[13px] font-bold text-slate-700 mb-1.5">Name</label>
                  <input
                    type="text"
                    value={patientName}
                    onChange={(e) => setPatientName(e.target.value)}
                    className="block w-full px-3.5 py-2.5 text-sm font-medium border border-slate-200 rounded-lg leading-5 bg-white text-slate-900 focus:outline-none focus:border-brand-start focus:ring-1 focus:ring-brand-start transition-colors"
                  />
                </div>
                <div>
                  <label className="block text-[13px] font-bold text-slate-700 mb-1.5">Phone</label>
                  <input
                    type="text"
                    value={patientPhone}
                    onChange={(e) => setPatientPhone(e.target.value)}
                    className="block w-full px-3.5 py-2.5 text-sm font-medium border border-slate-200 rounded-lg leading-5 bg-white text-slate-900 focus:outline-none focus:border-brand-start focus:ring-1 focus:ring-brand-start transition-colors"
                  />
                </div>
                <div>
                  <label className="block text-[13px] font-bold text-slate-700 mb-1.5">Address</label>
                  <input
                    type="text"
                    value={patientAddress}
                    onChange={(e) => setPatientAddress(e.target.value)}
                    className="block w-full px-3.5 py-2.5 text-sm font-medium border border-slate-200 rounded-lg leading-5 bg-white text-slate-900 focus:outline-none focus:border-brand-start focus:ring-1 focus:ring-brand-start transition-colors"
                  />
                </div>
              </div>
            </div>

            <div className="bg-white border border-[#E2E8F0] rounded-2xl p-5 md:p-6 shadow-sm">
              <h3 className="text-[10px] font-bold tracking-[0.18em] uppercase text-[#45A4A7] mb-5">Summary</h3>

              <div className="grid grid-cols-2 gap-4 mb-6">
                <div>
                  <label className="block text-[13px] font-bold text-slate-700 mb-1.5">Discount %</label>
                  <input
                    type="number"
                    value={discountPercent}
                    onChange={(e) => setDiscountPercent(Number(e.target.value || 0))}
                    className="block w-full px-3.5 py-2 text-sm font-medium border border-slate-200 rounded-lg leading-5 bg-white text-slate-900 focus:outline-none focus:border-brand-start focus:ring-1 focus:ring-brand-start transition-colors"
                  />
                </div>
                <div>
                  <label className="block text-[13px] font-bold text-slate-700 mb-1.5">GST %</label>
                  <input
                    type="number"
                    value={taxPercent}
                    onChange={(e) => setTaxPercent(Number(e.target.value || 0))}
                    className="block w-full px-3.5 py-2 text-sm font-medium border border-slate-200 rounded-lg leading-5 bg-white text-slate-900 focus:outline-none focus:border-brand-start focus:ring-1 focus:ring-brand-start transition-colors"
                  />
                </div>
              </div>

              <div className="mb-4">
                <label className="block text-[13px] font-bold text-slate-700 mb-2">Payment mode</label>
                <div className="grid grid-cols-2 gap-2">
                  {[
                    { id: 'cash', label: 'Cash' },
                    { id: 'card', label: 'Card' },
                    { id: 'upi', label: 'UPI' },
                    { id: 'split', label: 'Split' },
                  ].map((mode) => (
                    <button
                      key={mode.id}
                      type="button"
                      onClick={() => setPayMode(mode.id)}
                      className={`rounded-lg border px-3 py-2 text-[12px] font-bold transition-colors ${
                        payMode === mode.id
                          ? 'border-[#164264] bg-[#164264]/5 text-[#164264]'
                          : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
                      }`}
                    >
                      {mode.label}
                    </button>
                  ))}
                </div>
              </div>

              {payMode === 'split' && (
                <div className="mb-5 space-y-2">
                  <div className="grid grid-cols-3 gap-2">
                    <input
                      type="number"
                      placeholder="Cash"
                      value={splits.cash}
                      onChange={(e) => setSplits((p) => ({ ...p, cash: e.target.value }))}
                      className="block w-full px-2.5 py-2 text-sm font-medium border border-slate-200 rounded-lg bg-white text-slate-900 focus:outline-none focus:border-brand-start focus:ring-1 focus:ring-brand-start"
                    />
                    <input
                      type="number"
                      placeholder="Card"
                      value={splits.card}
                      onChange={(e) => setSplits((p) => ({ ...p, card: e.target.value }))}
                      className="block w-full px-2.5 py-2 text-sm font-medium border border-slate-200 rounded-lg bg-white text-slate-900 focus:outline-none focus:border-brand-start focus:ring-1 focus:ring-brand-start"
                    />
                    <input
                      type="number"
                      placeholder="UPI"
                      value={splits.upi}
                      onChange={(e) => setSplits((p) => ({ ...p, upi: e.target.value }))}
                      className="block w-full px-2.5 py-2 text-sm font-medium border border-slate-200 rounded-lg bg-white text-slate-900 focus:outline-none focus:border-brand-start focus:ring-1 focus:ring-brand-start"
                    />
                  </div>
                  <p
                    className={`text-xs font-bold text-right ${
                      Math.abs(splitBalance) <= 0.01 ? 'text-emerald-600' : splitBalance > 0 ? 'text-amber-600' : 'text-rose-600'
                    }`}
                  >
                    {Math.abs(splitBalance) <= 0.01
                      ? 'Split settled'
                      : splitBalance > 0
                        ? `Remaining ₹${splitBalance.toFixed(2)}`
                        : `Excess ₹${Math.abs(splitBalance).toFixed(2)}`}
                  </p>
                </div>
              )}

              <div className="space-y-3 mb-6">
                <div className="flex items-center justify-between">
                  <span className="text-sm font-medium text-slate-500">Subtotal</span>
                  <span className="text-sm font-bold text-slate-900">₹{subtotal.toFixed(2)}</span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-sm font-medium text-slate-500">Discount</span>
                  <span className="text-sm font-bold text-amber-600">
                    - ₹{discountAmount.toFixed(2)} ({Number(discountPercent || 0).toFixed(1)}%)
                  </span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-sm font-medium text-slate-500">Tax</span>
                  <span className="text-sm font-bold text-slate-900">₹{taxAmount.toFixed(2)}</span>
                </div>
              </div>

              <div className="bg-gradient-to-r from-[#45A4A7] to-[#368b8e] rounded-xl px-3.5 py-3 flex items-center justify-between mb-3 shadow-sm">
                <span className="text-base font-bold text-white">Total</span>
                <span className="text-2xl font-black text-white">₹{total.toFixed(2)}</span>
              </div>

              <button
                type="button"
                onClick={handleGenerateBill}
                className="w-full bg-[#164264] hover:bg-[#0d2a40] text-white font-bold rounded-xl py-3 flex items-center justify-center gap-2 transition-colors shadow-md"
              >
                <CreditCard size={18} />
                Generate bill
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default PharmaPOSPage;
