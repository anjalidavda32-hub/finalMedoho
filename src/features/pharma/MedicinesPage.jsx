import React, { useEffect, useMemo, useState } from 'react';
import {
  Search,
  ChevronDown,
  MoreHorizontal,
  ArrowUpDown,
  X,
  Activity,
  Calendar,
  Plus,
  Package,
  Pill,
  AlertCircle
} from 'lucide-react';
import { toast } from '../../components/Toast';
import { getMedicines, getPurchases, saveMedicine, deriveInventoryStatus } from './mockPharmaStore';

/** Predefined category options; any other stored string is treated as custom ("Other"). */
const STANDARD_CATEGORIES = [
  'Antibiotic',
  'Cardiac',
  'Analgesic',
  'Antihistamine',
  'Diabetes',
  'Gastro',
];

const MedicinesPage = () => {
  const [medicines, setMedicines] = useState([]);
  
  const loadData = () => {
    setMedicines(getMedicines());
  };

  useEffect(() => {
    loadData();
    const handleStoreChange = () => loadData();
    window.addEventListener('medoho-pharma-store-changed', handleStoreChange);
    return () => window.removeEventListener('medoho-pharma-store-changed', handleStoreChange);
  }, []);

  const [searchTerm, setSearchTerm] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('all');
  const [selectedMedicine, setSelectedMedicine] = useState(null);
  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const [isUpdateOpen, setIsUpdateOpen] = useState(false);
  const [updateForm, setUpdateForm] = useState({ newStock: 0 });
  const [createForm, setCreateForm] = useState({
    name: '',
    brand: '',
    sku: '',
    category: 'Antibiotic',
    stock: 0,
    minStock: 0,
    price: 0,
    expiry: '',
    rack: '',
    status: 'In Stock',
  });

  const categoryOptions = useMemo(() => {
    const s = new Set();
    medicines.forEach((m) => {
      const c = String(m.category || '').trim();
      if (c) s.add(c);
    });
    return Array.from(s).sort((a, b) => a.localeCompare(b));
  }, [medicines]);

  const filteredMedicines = useMemo(() => {
    let list =
      categoryFilter === 'all'
        ? medicines
        : medicines.filter((m) => String(m.category || '').trim() === categoryFilter);
    const q = searchTerm.trim().toLowerCase();
    if (!q) return list;
    return list.filter((m) => {
      const hay = [
        m.name,
        m.brand,
        m.sku,
        m.category,
        m.rack,
        m.expiry,
        deriveInventoryStatus(m),
      ]
        .filter(Boolean)
        .join(' ')
        .toLowerCase();
      return hay.includes(q);
    });
  }, [medicines, searchTerm, categoryFilter]);

  const purchasedMedicineSuggestions = useMemo(() => {
    const names = new Set();
    (getPurchases() || []).forEach((po) => {
      (po.items || []).forEach((it) => {
        const n = String(it?.name || '').trim();
        if (n) names.add(n);
      });
    });
    return Array.from(names);
  }, [medicines]);

  const applyPurchasedMedicineDetails = (name) => {
    const n = String(name || '').trim();
    if (!n) {
      setCreateForm((p) => ({ ...p, name: '' }));
      return;
    }

    const existingMedicine = medicines.find(
      (m) => String(m?.name || '').trim().toLowerCase() === n.toLowerCase()
    );
    const latestPurchaseItem = (getPurchases() || [])
      .flatMap((po) => po.items || [])
      .find((it) => String(it?.name || '').trim().toLowerCase() === n.toLowerCase());

    setCreateForm((p) => {
      const stockFromPurchase = Number(latestPurchaseItem?.quantity ?? latestPurchaseItem?.qty ?? 0);
      const stock = existingMedicine
        ? Number(existingMedicine.availableStock ?? existingMedicine.stock ?? 0)
        : stockFromPurchase;
      return {
        ...p,
        name: n,
        brand: latestPurchaseItem?.brand || existingMedicine?.brand || p.brand || '',
        sku: existingMedicine?.sku || p.sku || '',
        category: existingMedicine?.category || p.category || 'Other',
        stock: Number.isFinite(stock) ? stock : 0,
        minStock: existingMedicine?.minStock ?? p.minStock ?? 0,
        price: Number(
          latestPurchaseItem?.sellingPrice ??
          existingMedicine?.sellingPrice ??
          existingMedicine?.price ??
          p.price ??
          0
        ),
        expiry: latestPurchaseItem?.expiryDate || existingMedicine?.expiry || p.expiry || '',
        // Rack intentionally left for pharmacist to fill if not known.
        rack: existingMedicine?.rack || p.rack || '',
        status: (Number.isFinite(stock) ? stock : 0) > 0 ? 'In Stock' : 'Out'
      };
    });
  };



  const handleCreateMedicine = () => {
    if (!createForm.name.trim()) {
      toast.error('Please enter medicine name');
      return;
    }
    const newMed = {
      ...createForm,
      stock: Number(createForm.stock || 0),
      minStock: Number(createForm.minStock || 0),
      price: Number(createForm.price || 0),
    };
    saveMedicine(newMed);
    setIsCreateOpen(false);
    toast.success(`${createForm.name} added successfully`);

    setCreateForm({
      name: '',
      brand: '',
      sku: '',
      category: 'Antibiotic',
      stock: 0,
      minStock: 0,
      price: 0,
      expiry: '',
      rack: '',
      status: 'In Stock',
    });
  };

  const openUpdateInventory = () => {
    if (!selectedMedicine) return;
    const sell = Number(
      selectedMedicine.sellingPrice ?? selectedMedicine.price ?? 0
    );
    const stockN = Number(
      selectedMedicine.availableStock ?? selectedMedicine.stock ?? 0
    );
    const normalized = {
      ...selectedMedicine,
      stock: stockN,
      availableStock: stockN,
      minStock: Number(selectedMedicine.minStock || 0),
      price: sell,
      sellingPrice: sell,
      purchasePrice: Number(selectedMedicine.purchasePrice ?? 0),
      status: deriveInventoryStatus({
        ...selectedMedicine,
        availableStock: stockN,
        stock: stockN,
        minStock: Number(selectedMedicine.minStock || 0),
      }),
    };
    saveMedicine(normalized);
    setSelectedMedicine(null);
    toast.success('Medicine updated successfully');
  };

  const handleSaveUpdate = () => {
    if (!selectedMedicine) return;
    const nextStock = Number(updateForm.newStock || 0);
    const updated = { ...selectedMedicine, availableStock: nextStock, stock: nextStock };
    saveMedicine(updated);
    setIsUpdateOpen(false);
    setSelectedMedicine(null);
    toast.success('Medicine stock updated');
  };






  const handleSelectedMedicineFieldChange = (field, value) => {
    const normalizeFieldValue = (name, raw) => {
      if (
        name === 'stock' ||
        name === 'minStock' ||
        name === 'price' ||
        name === 'purchasePrice' ||
        name === 'sellingPrice' ||
        name === 'availableStock'
      ) {
        if (raw === '') return 0;
        const n = Number(raw);
        return Number.isFinite(n) ? n : 0;
      }
      return raw;
    };
    setSelectedMedicine((prev) => {
      if (!prev) return prev;
      let next = { ...prev };
      if (field === 'sellingPrice') {
        const n = normalizeFieldValue('sellingPrice', value);
        next.sellingPrice = n;
        next.price = n;
      } else if (field === 'price') {
        const n = normalizeFieldValue('price', value);
        next.price = n;
        next.sellingPrice = n;
      } else {
        const normalizedValue = normalizeFieldValue(field, value);
        next = { ...next, [field]: normalizedValue };
      }
      if (field === 'availableStock') {
        next.stock = next.availableStock;
      }
      if (field === 'stock') {
        next.availableStock = next.stock;
      }
      if (field === 'availableStock' || field === 'stock' || field === 'minStock') {
        next.status = deriveInventoryStatus(next);
      }
      setMedicines((items) => items.map((m) => (m.id === next.id ? { ...m, ...next } : m)));
      return next;
    });
  };

  const handleExpiryInputChange = (value) => {
    setCreateForm((p) => ({ ...p, expiry: value || '' }));
  };

  const getStatusBadge = (status) => {
    switch (status) {
      case 'In Stock':
        return <span className="inline-flex items-center px-2.5 py-1 rounded-md text-[11px] font-bold bg-[#D1FAE5] text-[#065F46] border border-[#A7F3D0]">In Stock</span>;
      case 'Low':
        return <span className="inline-flex items-center px-2.5 py-1 rounded-md text-[11px] font-bold bg-[#FEF3C7] text-[#92400E] border border-[#FDE68A]">Low stock</span>;
      case 'Out':
        return <span className="inline-flex items-center px-2.5 py-1 rounded-md text-[11px] font-bold bg-[#FEE2E2] text-[#B91C1C] border border-[#FECACA]">Out of stock</span>;
      default:
        return <span>{status}</span>;
    }
  };

  return (
    <div className="flex min-h-full w-full flex-col bg-[#F8FAFC]">
      <div className="mx-auto flex w-full max-w-[1500px] flex-1 flex-col gap-5 px-4 pb-10 pt-6 sm:px-6 md:px-8 md:pb-12 md:pt-7 lg:px-10 lg:pt-8">
        <header className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <h1 className="min-w-0 text-3xl font-black leading-tight tracking-tight text-[#0F172A] md:text-[34px]">
            Medicines
          </h1>
          <button
            type="button"
            onClick={() => setIsCreateOpen(true)}
            className="inline-flex shrink-0 items-center justify-center gap-2 rounded-2xl bg-brand-gradient px-5 py-3 text-sm font-black text-white shadow-md shadow-brand-start/20 transition hover:opacity-95 focus:outline-none focus-visible:ring-2 focus-visible:ring-brand-start/40 sm:py-2.5"
          >
            <Plus size={18} strokeWidth={2.5} />
            Add medicine
          </button>
        </header>

        <section className="flex min-w-0 flex-col rounded-2xl border border-[#E2E8F0] bg-white shadow-[0_4px_24px_-12px_rgba(15,23,42,0.12)]">
          <div className="flex flex-col gap-4 border-b border-[#E2E8F0] bg-white p-4 sm:p-5 lg:flex-row lg:items-center lg:justify-between lg:gap-6">
            <div className="relative min-w-0 flex-1 lg:max-w-xl">
              <div className="pointer-events-none absolute inset-y-0 left-0 flex items-center pl-3.5">
                <Search className="h-4 w-4 text-slate-400" />
              </div>
              <input
                type="text"
                placeholder="Search by name, SKU, brand, status…"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="block w-full rounded-xl border border-slate-200 bg-white py-2.5 pl-10 pr-3 text-sm font-medium text-[#0F172A] shadow-sm placeholder:text-slate-400 focus:border-brand-start focus:outline-none focus:ring-2 focus:ring-brand-start/15"
              />
            </div>
            <div className="flex w-full flex-col gap-3 sm:flex-row sm:items-center sm:gap-4 lg:w-auto lg:shrink-0">
              <div className="relative min-w-0 sm:w-[220px] lg:w-[240px]">
                <select
                  value={categoryFilter}
                  onChange={(e) => setCategoryFilter(e.target.value)}
                  className="block w-full cursor-pointer appearance-none rounded-xl border border-slate-200 bg-white py-2.5 pl-3 pr-10 text-sm font-bold text-slate-700 shadow-sm focus:border-brand-start focus:outline-none focus:ring-2 focus:ring-brand-start/15"
                >
                  <option value="all">All categories</option>
                  {categoryOptions.map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </select>
                <div className="pointer-events-none absolute inset-y-0 right-0 flex items-center pr-3">
                  <ChevronDown className="h-4 w-4 text-slate-400" />
                </div>
              </div>
              <p className="text-center text-sm font-bold tabular-nums text-slate-600 sm:text-left">
                <span className="text-brand-start">{filteredMedicines.length}</span>
                <span className="ml-1 font-semibold text-slate-500">
                  {filteredMedicines.length === 1 ? 'item' : 'items'}
                </span>
              </p>
            </div>
          </div>

          <div className="min-w-0 overflow-x-auto">
            <table className="w-full min-w-[1040px] border-collapse">
            <thead className="sticky top-0 z-10 bg-[#F8FAFC] shadow-[0_1px_0_#E2E8F0]">
              <tr className="border-b border-[#E2E8F0]">
                <th className="px-5 py-3 text-left text-[10px] font-bold text-[#64748B] uppercase tracking-[0.1em] whitespace-nowrap group cursor-pointer">
                  <div className="flex items-center gap-1.5">
                    NAME <ArrowUpDown size={12} className="opacity-40 group-hover:opacity-100" />
                  </div>
                </th>
                <th className="px-5 py-3 text-center text-[10px] font-bold text-[#64748B] uppercase tracking-[0.1em] whitespace-nowrap group cursor-pointer">
                  <div className="flex items-center justify-center gap-1.5">
                    SKU <ArrowUpDown size={12} className="opacity-40 group-hover:opacity-100" />
                  </div>
                </th>
                <th className="px-5 py-3 text-left text-[10px] font-bold text-[#64748B] uppercase tracking-[0.1em] whitespace-nowrap group cursor-pointer">
                  <div className="flex items-center gap-1.5">
                    CATEGORY <ArrowUpDown size={12} className="opacity-40 group-hover:opacity-100" />
                  </div>
                </th>
                <th className="px-5 py-3 text-center text-[10px] font-bold text-[#64748B] uppercase tracking-[0.1em] whitespace-nowrap group cursor-pointer">
                  <div className="flex items-center justify-center gap-1.5">
                    AVAILABLE STOCK <ArrowUpDown size={12} className="opacity-40 group-hover:opacity-100" />
                  </div>
                </th>
                <th className="px-5 py-3 text-center text-[10px] font-bold text-[#64748B] uppercase tracking-[0.1em] whitespace-nowrap group cursor-pointer">
                  <div className="flex items-center justify-center gap-1.5">
                    PRICE <ArrowUpDown size={12} className="opacity-40 group-hover:opacity-100" />
                  </div>
                </th>
                <th className="px-5 py-3 text-center text-[10px] font-bold text-[#64748B] uppercase tracking-[0.1em] whitespace-nowrap group cursor-pointer">
                  <div className="flex items-center justify-center gap-1.5">
                    EXPIRY <ArrowUpDown size={12} className="opacity-40 group-hover:opacity-100" />
                  </div>
                </th>
                <th className="px-5 py-3 text-center text-[10px] font-bold text-[#64748B] uppercase tracking-[0.1em] whitespace-nowrap group cursor-pointer">
                  <div className="flex items-center justify-center gap-1.5">
                    RACK <ArrowUpDown size={12} className="opacity-40 group-hover:opacity-100" />
                  </div>
                </th>
                <th className="px-5 py-3 text-center text-[10px] font-bold text-[#64748B] uppercase tracking-[0.1em] whitespace-nowrap">
                  STATUS
                </th>
                <th className="px-5 py-3 text-center text-[10px] font-bold text-[#64748B] uppercase tracking-[0.1em] whitespace-nowrap">
                  ACTIONS
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E2E8F0]">
              {filteredMedicines.length === 0 ? (
                <tr>
                  <td
                    colSpan={9}
                    className="px-5 py-16 text-center text-sm font-semibold text-slate-500"
                  >
                    No medicines match your search or category.
                  </td>
                </tr>
              ) : (
              filteredMedicines.map((med) => (
                <tr key={med.id} className="hover:bg-[#F8FAFC] transition-colors group">
                  <td className="px-5 py-3.5 whitespace-nowrap align-middle">
                    <div>
                      <div className="text-[13px] font-bold text-[#1E293B]">{med.name}</div>
                      <div className="text-[11px] font-medium text-[#64748B] mt-0.5">{med.brand}</div>
                    </div>
                  </td>
                  <td className="px-5 py-3.5 text-center whitespace-nowrap align-middle">
                    <span className="inline-block text-[12px] font-medium text-[#475569] font-mono bg-slate-100 px-2 py-1 rounded-md">{med.sku}</span>
                  </td>
                  <td className="px-5 py-3.5 whitespace-nowrap align-middle">
                    <span className="text-[13px] font-medium text-[#475569]">{med.category}</span>
                  </td>
                  <td className="px-5 py-3.5 text-center whitespace-nowrap align-middle">
                    <div className="flex flex-wrap items-center justify-center gap-x-1 gap-y-0.5 text-[13px]">
                      <span className="font-black text-[#1E293B] text-[15px] tabular-nums">{med.availableStock || med.stock}</span>
                      <span className="text-[#94A3B8] font-medium text-xs whitespace-nowrap">/ {med.minStock} min</span>
                    </div>
                  </td>
                  <td className="px-5 py-3.5 text-center whitespace-nowrap align-middle">
                    <span className="text-[13px] font-bold tabular-nums text-[#1E293B]">
                      ₹{Number(med.price ?? med.sellingPrice ?? 0).toFixed(2)}
                    </span>
                  </td>
                  <td className="px-5 py-3.5 text-center whitespace-nowrap align-middle">
                    <span className="text-[13px] font-medium text-[#475569]">{med.expiry}</span>
                  </td>
                  <td className="px-5 py-3.5 text-center whitespace-nowrap align-middle">
                    <span className="text-[12px] font-medium text-[#475569] uppercase tracking-wider">{med.rack}</span>
                  </td>
                  <td className="px-5 py-3.5 text-center whitespace-nowrap align-middle">
                    <div className="flex justify-center">{getStatusBadge(deriveInventoryStatus(med))}</div>
                  </td>
                  <td className="px-5 py-3.5 text-center whitespace-nowrap align-middle">
                    <button
                      type="button"
                      onClick={() => setSelectedMedicine(med)}
                      className="inline-flex items-center justify-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-200 text-slate-700 hover:text-brand-start hover:border-brand-start/30 hover:bg-slate-50 transition-colors text-[11px] font-bold"
                      aria-label="Action"
                      title="Action"
                    >
                      <MoreHorizontal size={14} />
                    </button>
                  </td>
                </tr>
              ))
              )}
            </tbody>
          </table>
          </div>

          <div className="flex flex-col gap-3 border-t border-[#E2E8F0] bg-[#F8FAFC]/80 px-4 py-3.5 sm:flex-row sm:items-center sm:justify-between sm:px-5">
            <p className="text-center text-[12px] font-semibold text-[#64748B] sm:text-left">
              Showing{' '}
              <span className="font-bold text-slate-700">
                {filteredMedicines.length === 0 ? 0 : filteredMedicines.length}
              </span>{' '}
              of <span className="font-bold text-slate-700">{medicines.length}</span> medicines
              {searchTerm.trim() || categoryFilter !== 'all' ? (
                <span className="font-medium text-slate-400"> (filtered)</span>
              ) : null}
            </p>
            <p className="text-center text-[10px] font-bold uppercase tracking-widest text-slate-400 sm:text-right">
              Scroll horizontally on small screens
            </p>
          </div>
        </section>

      </div>

      {/* Create Medicine Modal */}
        {isCreateOpen && (
          <>
            <div
              className="fixed inset-0 bg-slate-900/40 backdrop-blur-[2px] z-50"
              onClick={() => setIsCreateOpen(false)}
            />
            <div className="fixed inset-0 z-[60] flex items-center justify-center p-4">
              <div className="w-full max-w-2xl bg-white shadow-2xl border border-slate-200 rounded-2xl overflow-hidden">
                <div className="p-6 border-b border-slate-200 flex items-center justify-between">
                  <div>
                    <p className="text-[10px] font-bold uppercase tracking-widest text-[#94A3B8]">Add New Medicine</p>
                    <h2 className="text-2xl font-black text-[#0F172A] mt-1">Create</h2>
                  </div>
                  <button
                    type="button"
                    onClick={() => setIsCreateOpen(false)}
                    className="p-2 rounded-xl text-slate-400 hover:bg-slate-50 hover:text-rose-600 transition-colors"
                  >
                    <X size={20} />
                  </button>
                </div>

                <div className="p-6 overflow-y-auto max-h-[calc(100vh-160px)]">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <label className="block">
                      <span className="text-[12px] font-bold uppercase tracking-widest text-brand-start">Name</span>
                      <input
                        list="purchase-medicine-options"
                        value={createForm.name}
                        onChange={(e) => applyPurchasedMedicineDetails(e.target.value)}
                        placeholder="Search medicine from purchases"
                        className="mt-1 w-full bg-white border border-slate-200 rounded-xl px-4 py-2.5 outline-none text-[14px] font-bold text-[#0F172A] focus:border-brand-start focus:ring-1 focus:ring-brand-start/20"
                      />
                      <datalist id="purchase-medicine-options">
                        {purchasedMedicineSuggestions.map((name) => (
                          <option key={name} value={name} />
                        ))}
                      </datalist>
                    </label>

                    <label className="block">
                      <span className="text-[12px] font-bold uppercase tracking-widest text-brand-start">Brand</span>
                      <input
                        value={createForm.brand}
                        onChange={(e) => setCreateForm((p) => ({ ...p, brand: e.target.value }))}
                        className="mt-1 w-full bg-white border border-slate-200 rounded-xl px-4 py-2.5 outline-none text-[14px] font-bold text-[#0F172A] focus:border-brand-start focus:ring-1 focus:ring-brand-start/20"
                      />
                    </label>

                    <label className="block sm:col-span-2">
                      <span className="text-[12px] font-bold uppercase tracking-widest text-brand-start">SKU</span>
                      <input
                        value={createForm.sku}
                        onChange={(e) => setCreateForm((p) => ({ ...p, sku: e.target.value }))}
                        className="mt-1 w-full bg-white border border-slate-200 rounded-xl px-4 py-2.5 outline-none text-[14px] font-bold text-[#0F172A] focus:border-brand-start focus:ring-1 focus:ring-brand-start/20"
                      />
                    </label>

                    <label className="block">
                      <span className="text-[12px] font-bold uppercase tracking-widest text-brand-start">Category</span>
                      <select
                        value={createForm.category}
                        onChange={(e) => setCreateForm((p) => ({ ...p, category: e.target.value }))}
                        className="mt-1 w-full bg-white border border-slate-200 rounded-xl px-4 py-2.5 outline-none text-[14px] font-bold text-[#0F172A] focus:border-brand-start focus:ring-1 focus:ring-brand-start/20"
                      >
                        <option>Antibiotic</option>
                        <option>Cardiac</option>
                        <option>Analgesic</option>
                        <option>Antihistamine</option>
                        <option>Diabetes</option>
                        <option>Gastro</option>
                        <option>Other</option>
                      </select>
                    </label>

                    <label className="block">
                      <span className="text-[12px] font-bold uppercase tracking-widest text-brand-start">Status</span>
                      <select
                        value={createForm.status}
                        onChange={(e) => setCreateForm((p) => ({ ...p, status: e.target.value }))}
                        className="mt-1 w-full bg-white border border-slate-200 rounded-xl px-4 py-2.5 outline-none text-[14px] font-bold text-[#0F172A] focus:border-brand-start focus:ring-1 focus:ring-brand-start/20"
                      >
                        <option>In Stock</option>
                        <option>Low</option>
                        <option>Out</option>
                      </select>
                    </label>

                    <label className="block">
                      <span className="text-[12px] font-bold uppercase tracking-widest text-brand-start">Stock</span>
                      <input
                        type="number"
                        value={createForm.stock}
                        onChange={(e) => setCreateForm((p) => ({ ...p, stock: e.target.value }))}
                        className="mt-1 w-full bg-white border border-slate-200 rounded-xl px-4 py-2.5 outline-none text-[14px] font-bold text-[#0F172A] focus:border-brand-start focus:ring-1 focus:ring-brand-start/20"
                      />
                    </label>

                    <label className="block">
                      <span className="text-[10px] font-bold uppercase tracking-widest text-[#94A3B8]">Min Stock</span>
                      <input
                        type="number"
                        value={createForm.minStock}
                        onChange={(e) => setCreateForm((p) => ({ ...p, minStock: e.target.value }))}
                        className="mt-1 w-full bg-white border border-slate-200 rounded-xl px-4 py-2.5 outline-none text-sm font-bold focus:border-brand-start focus:ring-1 focus:ring-brand-start/20"
                      />
                    </label>

                    <label className="block">
                      <span className="text-[10px] font-bold uppercase tracking-widest text-[#94A3B8]">Price</span>
                      <input
                        type="number"
                        value={createForm.price}
                        onChange={(e) => setCreateForm((p) => ({ ...p, price: e.target.value }))}
                        className="mt-1 w-full bg-white border border-slate-200 rounded-xl px-4 py-2.5 outline-none text-sm font-bold focus:border-brand-start focus:ring-1 focus:ring-brand-start/20"
                      />
                    </label>

                    <label className="block">
                      <span className="text-[10px] font-bold uppercase tracking-widest text-[#94A3B8]">Rack</span>
                      <input
                        value={createForm.rack}
                        onChange={(e) => setCreateForm((p) => ({ ...p, rack: e.target.value }))}
                        className="mt-1 w-full bg-white border border-slate-200 rounded-xl px-4 py-2.5 outline-none text-sm font-bold focus:border-brand-start focus:ring-1 focus:ring-brand-start/20"
                      />
                    </label>

                    <label htmlFor="medicine-expiry" className="block sm:col-span-2 cursor-pointer">
                      <span className="text-[10px] font-bold uppercase tracking-widest text-[#94A3B8]">Expiry</span>
                      <input
                        id="medicine-expiry"
                        type="date"
                        value={createForm.expiry || ''}
                        onChange={(e) => handleExpiryInputChange(e.target.value)}
                        onInput={(e) => handleExpiryInputChange(e.currentTarget.value)}
                        onBlur={(e) => handleExpiryInputChange(e.target.value)}
                        className="mt-1 w-full bg-white border border-slate-200 rounded-xl px-4 py-2.5 outline-none text-sm font-bold focus:border-brand-start focus:ring-1 focus:ring-brand-start/20"
                      />
                    </label>
                  </div>

                  <div className="mt-6 flex items-center gap-3">
                    <button
                      type="button"
                      onClick={() => setIsCreateOpen(false)}
                      className="flex-1 py-3 bg-white border border-slate-200 text-slate-700 font-bold rounded-xl hover:bg-slate-50 transition-colors"
                    >
                      Cancel
                    </button>
                    <button
                      type="button"
                      onClick={handleCreateMedicine}
                      className="flex-[2] py-3 bg-brand-gradient text-white font-bold rounded-xl hover:opacity-95 transition-opacity shadow-md"
                    >
                      Add Medicine
                    </button>
                  </div>
                </div>
              </div>
            </div>
          </>
        )}

      {/* Slide-Over Details Panel */}
      {selectedMedicine && !isUpdateOpen && (
        <>
          <div 
            className="fixed inset-0 bg-slate-900/40 backdrop-blur-sm z-40 transition-opacity"
            onClick={() => setSelectedMedicine(null)}
          />
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
            <div className="flex min-h-0 w-full max-w-2xl max-h-[90vh] flex-col overflow-hidden rounded-2xl border border-slate-200 bg-slate-50 shadow-2xl">
            
            {/* Premium Header */}
            <div className="relative shrink-0 bg-brand-gradient px-5 sm:px-6 pt-6 pb-6 flex flex-col gap-0">
              <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_80%_60%_at_100%_-20%,rgba(255,255,255,0.18),transparent_55%)]" aria-hidden />
              <button 
                onClick={() => setSelectedMedicine(null)}
                className="absolute top-3.5 right-3 z-10 p-2 text-white/85 hover:bg-white/15 hover:text-white rounded-xl transition-colors"
                aria-label="Close"
              >
                <X size={20} />
              </button>
              
              <div className="relative flex flex-row flex-nowrap items-center gap-3 sm:gap-4 pr-10 sm:pr-12">
                <div className="flex shrink-0 flex-col items-center gap-1.5">
                  <div className="relative">
                    <div className="absolute -inset-0.5 rounded-2xl bg-white/25 blur-[2px] opacity-70" aria-hidden />
                    <div className="relative flex h-12 w-12 sm:h-14 sm:w-14 items-center justify-center rounded-2xl border border-white/35 bg-white/20 shadow-[inset_0_1px_0_rgba(255,255,255,0.35)] backdrop-blur-md">
                      <Pill className="text-white drop-shadow-sm" size={24} strokeWidth={1.75} />
                    </div>
                  </div>
                  <p className="text-center text-[8px] sm:text-[9px] font-bold uppercase tracking-[0.12em] text-white/50 leading-none whitespace-nowrap">
                    Inventory item
                  </p>
                </div>

                <div className="min-w-0 flex-1 rounded-xl border border-white/20 bg-black/10 px-2.5 py-2 sm:px-3 sm:py-2.5 shadow-[inset_0_1px_0_rgba(255,255,255,0.1)] backdrop-blur-[2px]">
                  <label className="mb-1 block text-[9px] font-bold uppercase tracking-[0.12em] text-white/60 sm:text-[10px]">
                    Medicine name
                  </label>
                  <input
                    value={selectedMedicine.name}
                    onChange={(e) => handleSelectedMedicineFieldChange('name', e.target.value)}
                    className="w-full rounded-lg border border-white/25 bg-white/15 px-2.5 py-2 text-sm font-black text-white shadow-sm outline-none ring-white/0 transition placeholder:text-white/45 focus:border-white/45 focus:bg-white/20 focus:ring-2 focus:ring-white/25 sm:rounded-xl sm:px-3 sm:py-2 sm:text-base"
                    placeholder="e.g. Amoxicillin 250mg"
                  />
                </div>

                <div className="min-w-0 flex-1 rounded-xl border border-white/20 bg-black/10 px-2.5 py-2 sm:px-3 sm:py-2.5 shadow-[inset_0_1px_0_rgba(255,255,255,0.1)] backdrop-blur-[2px]">
                  <label className="mb-1 block text-[9px] font-bold uppercase tracking-[0.12em] text-white/60 sm:text-[10px]">
                    Brand / manufacturer
                  </label>
                  <input
                    value={selectedMedicine.brand}
                    onChange={(e) => handleSelectedMedicineFieldChange('brand', e.target.value)}
                    className="w-full rounded-lg border border-white/20 bg-white/10 px-2.5 py-2 text-xs font-semibold text-white/95 shadow-sm outline-none transition placeholder:text-white/40 focus:border-white/35 focus:bg-white/15 focus:ring-2 focus:ring-white/20 sm:rounded-xl sm:px-3 sm:py-2 sm:text-sm"
                    placeholder="Company or label"
                  />
                </div>
              </div>

              <div className="mt-4 shrink-0 border-t border-white/20 pt-4">
                <p className="mb-1 text-[10px] font-black uppercase tracking-[0.2em] text-white/55">
                  Stock status
                </p>
                <p className="mb-2.5 text-[10px] font-medium leading-snug text-white/45">
                  Uses available stock vs min. stock (fields below). Changes when you edit those values.
                </p>
                <div className="flex flex-wrap items-center gap-2 rounded-2xl border border-white/25 bg-black/10 px-3 py-2.5 shadow-inner">
                  {getStatusBadge(deriveInventoryStatus(selectedMedicine))}
                </div>
              </div>
            </div>

            {/* Panel Body */}
            <div
              key={selectedMedicine.id}
              className="min-h-0 flex-1 overflow-y-auto overscroll-contain p-6 pt-5"
            >
              
              {/* Quick Stats Grid */}
              <div className="mb-6 grid grid-cols-2 gap-3 sm:grid-cols-4 sm:gap-3">
                <div className="flex min-h-0 min-w-0 flex-col items-center justify-center rounded-xl border border-slate-100 bg-white p-3 text-center shadow-md">
                  <span className="mb-1 text-[10px] font-bold uppercase tracking-wider text-slate-400">Stock</span>
                  <input
                    type="number"
                    inputMode="decimal"
                    value={selectedMedicine.availableStock ?? selectedMedicine.stock ?? 0}
                    onChange={(e) => handleSelectedMedicineFieldChange('availableStock', e.target.value)}
                    className="w-full min-w-0 text-center text-xl font-black text-slate-900 border border-slate-200 rounded-md px-2 py-1 outline-none"
                  />
                </div>
                <div className="flex min-h-0 min-w-0 flex-col items-center justify-center rounded-xl border border-slate-100 bg-white p-3 text-center shadow-md">
                  <span className="mb-1 text-[10px] font-bold uppercase tracking-wider text-slate-400">Sell (MRP)</span>
                  <input
                    type="number"
                    inputMode="decimal"
                    value={selectedMedicine.sellingPrice ?? selectedMedicine.price ?? 0}
                    onChange={(e) => handleSelectedMedicineFieldChange('sellingPrice', e.target.value)}
                    className="w-full min-w-0 text-center text-xl font-black text-slate-900 border border-slate-200 rounded-md px-2 py-1 outline-none"
                  />
                </div>
                <div className="flex min-h-0 min-w-0 flex-col items-center justify-center rounded-xl border border-slate-100 bg-white p-3 text-center shadow-md">
                  <span className="mb-1 text-[10px] font-bold uppercase tracking-wider text-slate-400">Purchase</span>
                  <input
                    type="number"
                    inputMode="decimal"
                    value={selectedMedicine.purchasePrice ?? 0}
                    onChange={(e) => handleSelectedMedicineFieldChange('purchasePrice', e.target.value)}
                    className="w-full min-w-0 text-center text-xl font-black text-slate-900 border border-slate-200 rounded-md px-2 py-1 outline-none"
                  />
                </div>
                <div className="flex min-h-0 min-w-0 flex-col items-center justify-center rounded-xl border border-slate-100 bg-white p-3 text-center shadow-md">
                  <span className="mb-1 text-[10px] font-bold uppercase tracking-wider text-slate-400">Min stock</span>
                  <input
                    type="number"
                    inputMode="decimal"
                    value={selectedMedicine.minStock ?? 0}
                    onChange={(e) => handleSelectedMedicineFieldChange('minStock', e.target.value)}
                    className="w-full min-w-0 text-center text-xl font-black text-slate-900 border border-slate-200 rounded-md px-2 py-1 outline-none"
                  />
                </div>
              </div>

              <div className="relative z-10 mb-6 grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div className="bg-white rounded-xl p-3 shadow-md border border-slate-100">
                  <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-1 block">Rack</span>
                  <input
                    value={selectedMedicine.rack ?? ''}
                    onChange={(e) => handleSelectedMedicineFieldChange('rack', e.target.value)}
                    className="w-full text-center sm:text-left text-lg font-black text-slate-900 border border-slate-200 rounded-md px-2 py-1.5 outline-none"
                  />
                </div>
                <div className="bg-white rounded-xl p-3 shadow-md border border-slate-100">
                  <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-1 block">Expiry</span>
                  <input
                    type="date"
                    value={
                      typeof selectedMedicine.expiry === 'string' && selectedMedicine.expiry.length >= 10
                        ? selectedMedicine.expiry.slice(0, 10)
                        : selectedMedicine.expiry || ''
                    }
                    onChange={(e) => handleSelectedMedicineFieldChange('expiry', e.target.value)}
                    className="w-full text-center sm:text-left text-lg font-black text-slate-900 border border-slate-200 rounded-md px-2 py-1.5 outline-none"
                  />
                </div>
              </div>

              <div className="space-y-4">
                {/* Inventory Details Card */}
                <div className="bg-white rounded-2xl p-5 shadow-sm border border-slate-100 transition-all hover:shadow-md">
                  <h3 className="text-xs font-bold text-brand-start uppercase tracking-wider mb-4 flex items-center gap-2">
                    <Package size={14} /> Inventory Information
                  </h3>
                  
                  <div className="space-y-4">
                    <label className="block">
                      <span className="text-sm font-medium text-slate-500">SKU code</span>
                      <input
                        value={selectedMedicine.sku ?? ''}
                        onChange={(e) => handleSelectedMedicineFieldChange('sku', e.target.value)}
                        className="mt-1 w-full text-sm font-mono font-bold text-slate-900 bg-slate-50 border border-slate-200 rounded-lg px-3 py-2 outline-none focus:border-brand-start focus:ring-1 focus:ring-brand-start/20"
                        placeholder="e.g. MDH-XXX"
                      />
                    </label>
                    <div className="h-px bg-slate-100 w-full"></div>
                    <label className="block">
                      <span className="text-sm font-medium text-slate-500">Category</span>
                      <select
                        value={
                          STANDARD_CATEGORIES.includes(String(selectedMedicine.category || '').trim())
                            ? selectedMedicine.category
                            : 'Other'
                        }
                        onChange={(e) => {
                          const v = e.target.value;
                          if (v === 'Other') {
                            handleSelectedMedicineFieldChange('category', '');
                          } else {
                            handleSelectedMedicineFieldChange('category', v);
                          }
                        }}
                        className="mt-1 w-full rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-sm font-bold text-slate-900 outline-none focus:border-brand-start focus:ring-1 focus:ring-brand-start/20"
                      >
                        {STANDARD_CATEGORIES.map((c) => (
                          <option key={c} value={c}>
                            {c}
                          </option>
                        ))}
                        <option value="Other">Other (custom)</option>
                      </select>
                      {!STANDARD_CATEGORIES.includes(String(selectedMedicine.category || '').trim()) && (
                        <input
                          type="text"
                          value={selectedMedicine.category || ''}
                          onChange={(e) =>
                            handleSelectedMedicineFieldChange('category', e.target.value)
                          }
                          placeholder="Type category name (e.g. Dermatology, OTC…)"
                          className="mt-2 w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm font-bold text-slate-900 outline-none placeholder:font-medium placeholder:text-slate-400 focus:border-brand-start focus:ring-1 focus:ring-brand-start/20"
                        />
                      )}
                    </label>
                    <div className="h-px bg-slate-100 w-full"></div>
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-sm font-medium text-slate-500 shrink-0">Expiry</span>
                      <span
                        className={`text-xs font-bold flex items-center gap-1 ${selectedMedicine.expiry && new Date(selectedMedicine.expiry) < new Date(new Date().setMonth(new Date().getMonth() + 6)) ? 'text-amber-600' : 'text-slate-500'}`}
                      >
                        <Calendar size={14} />
                        {selectedMedicine.expiry
                          ? new Date(selectedMedicine.expiry).toLocaleDateString('en-IN', {
                              day: '2-digit',
                              month: 'short',
                              year: 'numeric',
                            })
                          : 'Set above'}
                      </span>
                    </div>
                  </div>
                </div>

                {/* Stock Alert Card */}
                <div className="bg-white rounded-2xl p-5 shadow-sm border border-slate-100 transition-all hover:shadow-md">
                  <h3 className="text-xs font-bold text-brand-start uppercase tracking-wider mb-4 flex items-center gap-2">
                    <Activity size={14} /> Stock Monitoring
                  </h3>
                  
                  <div className="flex items-end justify-between mb-2">
                    <div>
                      <span className="text-sm font-medium text-slate-500 block mb-1">Current Availability</span>
                      <span className="text-2xl font-black text-slate-900">{selectedMedicine.availableStock || selectedMedicine.stock} <span className="text-sm text-slate-400 font-medium">units</span></span>
                    </div>
                    <div className="text-right">
                      <span className="text-xs font-bold text-slate-400 uppercase tracking-wider block mb-1">Min. Alert</span>
                      <span className="text-sm font-bold text-amber-600">{selectedMedicine.minStock} units</span>
                    </div>
                  </div>
                  
                  {/* Visual Stock Bar */}
                  <div className="w-full bg-slate-100 rounded-full h-2.5 mt-4 overflow-hidden flex">
                    {(selectedMedicine.availableStock || selectedMedicine.stock) > 0 ? (
                      <div 
                        className={`h-2.5 rounded-full ${(selectedMedicine.availableStock || selectedMedicine.stock) <= selectedMedicine.minStock ? 'bg-amber-500' : 'bg-brand-end'}`} 
                        style={{ width: `${Math.min(100, ((selectedMedicine.availableStock || selectedMedicine.stock) / (selectedMedicine.minStock * 3)) * 100)}%` }}
                      ></div>
                    ) : (
                      <div className="h-2.5 rounded-full bg-red-500 w-full"></div>
                    )}
                  </div>
                  {(selectedMedicine.availableStock || selectedMedicine.stock) <= selectedMedicine.minStock && (selectedMedicine.availableStock || selectedMedicine.stock) > 0 && (
                    <p className="text-xs text-amber-600 font-medium mt-3 flex items-center gap-1.5 bg-amber-50 p-2 rounded-lg border border-amber-100">
                      <AlertCircle size={14} /> Stock is running low. Reorder soon.
                    </p>
                  )}
                  {(selectedMedicine.availableStock || selectedMedicine.stock) === 0 && (
                    <p className="text-xs text-red-600 font-medium mt-3 flex items-center gap-1.5 bg-red-50 p-2 rounded-lg border border-red-100">
                      <AlertCircle size={14} /> Out of stock. Immediate reorder required.
                    </p>
                  )}
                </div>
              </div>
            </div>

            {/* Panel Footer */}
            <div className="p-5 border-t border-slate-200 bg-white flex gap-3 z-20 shadow-[0_-4px_6px_-1px_rgba(0,0,0,0.05)]">
              <button 
                onClick={() => setSelectedMedicine(null)}
                className="flex-1 py-3 bg-white border border-slate-300 text-slate-700 font-bold rounded-xl hover:bg-slate-50 transition-colors shadow-sm"
              >
                Dismiss
              </button>
              <button
                onClick={openUpdateInventory}
                className="flex-[2] py-3 bg-brand-gradient text-white font-bold rounded-xl hover:opacity-90 transition-opacity shadow-md flex items-center justify-center gap-2"
              >
                Save Changes
              </button>
            </div>
            </div>
          </div>
        </>
      )}

      {/* Quick Update Inventory Modal */}
      {isUpdateOpen && (
        <>
          <div
            className="fixed inset-0 bg-slate-900/40 backdrop-blur-[2px] z-[70]"
            onClick={() => setIsUpdateOpen(false)}
          />
          <div className="fixed inset-0 z-[80] flex items-center justify-center p-4">
            <div className="w-full max-w-md bg-white shadow-2xl border border-slate-200 rounded-2xl overflow-hidden">
              <div className="p-6 border-b border-slate-200 flex items-center justify-between">
                <div>
                  <p className="text-[10px] font-bold uppercase tracking-widest text-[#94A3B8]">
                    Update
                  </p>
                  <h2 className="text-xl font-black text-[#0F172A] mt-1">Inventory Stock</h2>
                </div>
                <button
                  type="button"
                  onClick={() => setIsUpdateOpen(false)}
                  className="p-2 rounded-xl text-slate-400 hover:bg-slate-50 hover:text-rose-600 transition-colors"
                >
                  <X size={20} />
                </button>
              </div>

              <div className="p-6 space-y-4">
                <label className="block">
                  <span className="text-[12px] font-bold uppercase tracking-widest text-brand-start">
                    New Stock Quantity
                  </span>
                  <input
                    type="number"
                    value={updateForm.newStock}
                    onChange={(e) => setUpdateForm({ newStock: e.target.value })}
                    className="mt-1 w-full bg-white border border-slate-200 rounded-xl px-4 py-2.5 outline-none text-[14px] font-bold text-[#0F172A] focus:border-brand-start focus:ring-1 focus:ring-brand-start/20"
                  />
                </label>

                <div className="flex items-center gap-3 pt-2">
                  <button
                    type="button"
                    onClick={() => setIsUpdateOpen(false)}
                    className="flex-1 py-3 bg-white border border-slate-200 text-slate-700 font-bold rounded-xl hover:bg-slate-50 transition-colors"
                  >
                    Cancel
                  </button>
                  <button
                    type="button"
                    onClick={handleSaveUpdate}
                    className="flex-[2] py-3 bg-brand-gradient text-white font-bold rounded-xl hover:opacity-95 transition-opacity shadow-md"
                  >
                    Save
                  </button>
                </div>
              </div>
            </div>
          </div>
        </>
      )}
    </div>
  );
};

export default MedicinesPage;
