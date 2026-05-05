import React, { useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Search, ChevronDown, ArrowUpDown, Plus, X, FlaskConical, ReceiptText } from 'lucide-react';
import { toast } from '../../components/Toast';
import { getPatientList } from '../patients/mockPatientStore';
import { getInvoices, subscribeInvoices } from '../billing/mockBillingStore';
import {
  addConsumable,
  consumablesStoreEvents,
  getConsumables,
  postUseConsumable,
} from './mockConsumablesStore';

const USED_FOR_OPTIONS = ['Injection', 'Dressing', 'Procedure', 'General'];

const getStatusBadge = (status) => {
  if (status === 'Out') {
    return (
      <span className="inline-flex items-center rounded-md border border-[#FECACA] bg-[#FEE2E2] px-2.5 py-1 text-[11px] font-bold text-[#B91C1C]">
        Out of stock
      </span>
    );
  }
  if (status === 'Low') {
    return (
      <span className="inline-flex items-center rounded-md border border-[#FDE68A] bg-[#FEF3C7] px-2.5 py-1 text-[11px] font-bold text-[#92400E]">
        Low stock
      </span>
    );
  }
  return (
    <span className="inline-flex items-center rounded-md border border-[#A7F3D0] bg-[#D1FAE5] px-2.5 py-1 text-[11px] font-bold text-[#065F46]">
      In Stock
    </span>
  );
};

const emptyCreateForm = {
  name: '',
  brand: '',
  sku: '',
  category: 'Cotton',
  stock: 0,
  minStock: 0,
  price: 0,
  expiry: '',
  rack: '',
};

const ConsumablesPage = () => {
  const navigate = useNavigate();
  const [consumables, setConsumables] = useState([]);
  const [patients, setPatients] = useState([]);
  const [invoices, setInvoices] = useState([]);
  const [searchTerm, setSearchTerm] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('all');

  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const [createForm, setCreateForm] = useState(emptyCreateForm);

  const [billsModalOpen, setBillsModalOpen] = useState(false);
  const [useModalOpen, setUseModalOpen] = useState(false);
  const [patientQuery, setPatientQuery] = useState('');
  const [patientMenuOpen, setPatientMenuOpen] = useState(false);
  const patientBlurTimer = useRef(null);
  const [useForm, setUseForm] = useState({
    patientId: '',
    consumableId: '',
    quantity: 1,
    usedFor: 'General',
  });

  const loadData = () => {
    setConsumables(getConsumables());
    setPatients(getPatientList());
  };

  useEffect(() => {
    loadData();
    const onChange = () => loadData();
    window.addEventListener(consumablesStoreEvents.changed, onChange);
    return () => window.removeEventListener(consumablesStoreEvents.changed, onChange);
  }, []);

  useEffect(() => {
    setInvoices(getInvoices());
    return subscribeInvoices((next) => setInvoices(next));
  }, []);

  const categoryOptions = useMemo(() => {
    const s = new Set();
    consumables.forEach((c) => {
      const cat = String(c.category || '').trim();
      if (cat) s.add(cat);
    });
    return Array.from(s).sort((a, b) => a.localeCompare(b));
  }, [consumables]);

  const filteredConsumables = useMemo(() => {
    let list =
      categoryFilter === 'all'
        ? consumables
        : consumables.filter((c) => String(c.category || '').trim() === categoryFilter);
    const q = searchTerm.trim().toLowerCase();
    if (!q) return list;
    return list.filter((item) => {
      const hay = [item.name, item.brand, item.sku, item.category, item.rack, item.expiry, item.status]
        .filter(Boolean)
        .join(' ')
        .toLowerCase();
      return hay.includes(q);
    });
  }, [consumables, searchTerm, categoryFilter]);

  const selectedConsumable = useMemo(
    () => consumables.find((c) => Number(c.id) === Number(useForm.consumableId)),
    [consumables, useForm.consumableId]
  );

  const consumableBills = useMemo(() => {
    const feeTitleConsumable = (t) => {
      const s = String(t || '').toLowerCase();
      return s === 'consumable' || s === 'consumable charges';
    };

    const buildLines = (inv) => {
      const fromPos = (inv.pharmaPosLineItems || []).filter(
        (row) => String(row?.type || '').toLowerCase() === 'consumable'
      );
      if (fromPos.length) {
        return fromPos.map((line, idx) => ({
          _id: `pos-${inv.id}-${idx}`,
          item_name: line.name || 'Consumable',
          quantity: Number(line.qty || 0),
          price: Number(line.price || 0),
          total: Number(line.qty || 0) * Number(line.price || 0),
          type: 'consumable',
          used_for: '',
        }));
      }

      const fromBillItems = (inv.billItems || []).filter(
        (x) => String(x.type || '').toLowerCase() === 'consumable'
      );
      if (fromBillItems.length) return fromBillItems;

      const out = [];
      (inv.fees || []).forEach((f, idx) => {
        const t = String(f.t || '').toLowerCase();
        if (String(f.type || '').toLowerCase() === 'consumable' || feeTitleConsumable(f.t)) {
          const qty = Number(f.quantity || 0) || 1;
          const total = Number(f.total ?? f.a ?? 0);
          const price = Number(f.price || 0) || (qty ? total / qty : total);
          out.push({
            _id: `fee-${inv.id}-${idx}`,
            item_name: f.itemName || String(f.d || '').split('@')[0]?.trim() || f.d || 'Consumable',
            quantity: qty,
            price,
            total,
            type: 'consumable',
            used_for: '',
          });
          return;
        }
        /* mockConsumablesStore.addConsumableBillItem uses Procedure Fees + fromConsumableModule */
        if (inv.fromConsumableModule && t === 'procedure fees') {
          const total = Number(f.a || 0);
          out.push({
            _id: `fee-${inv.id}-${idx}`,
            item_name: String(f.d || 'Consumable').replace(/\s*\([^)]*\)\s*$/, '').trim() || String(f.d || 'Consumable'),
            quantity: 1,
            price: total,
            total,
            type: 'consumable',
            used_for: '',
          });
        }
      });
      return out;
    };

    return (invoices || [])
      .map((inv) => {
        const lines = buildLines(inv);
        if (!lines.length) return null;

        const consumableTotal = lines.reduce((sum, x) => sum + Number(x.total ?? 0), 0);
        return {
          ...inv,
          consumableLines: lines,
          consumableTotal,
          consumableItemsCount: lines.length,
        };
      })
      .filter(Boolean);
  }, [invoices]);

  const filteredPatientsForPick = useMemo(() => {
    const q = patientQuery.trim().toLowerCase();
    if (!q) return patients;
    return patients.filter((p) =>
      [p.name, p.id, p.phone]
        .filter(Boolean)
        .join(' ')
        .toLowerCase()
        .includes(q)
    );
  }, [patients, patientQuery]);

  useEffect(() => {
    if (!useModalOpen) {
      setPatientQuery('');
      setPatientMenuOpen(false);
      if (patientBlurTimer.current) {
        clearTimeout(patientBlurTimer.current);
        patientBlurTimer.current = null;
      }
    }
  }, [useModalOpen]);

  const openUseModal = (item) => {
    setPatientQuery('');
    setPatientMenuOpen(false);
    setUseForm({
      patientId: '',
      consumableId: String(item?.id || ''),
      quantity: 1,
      usedFor: 'General',
    });
    setUseModalOpen(true);
  };

  const handleCreateConsumable = () => {
    if (!createForm.name.trim()) {
      toast.error('Please enter consumable name.');
      return;
    }
    addConsumable(createForm);
    setCreateForm(emptyCreateForm);
    setIsCreateOpen(false);
    toast.success('Consumable created.');
  };

  const handleUseConsumable = () => {
    const qty = Number(useForm.quantity || 0);
    if (!useForm.patientId) {
      toast.error('Please select patient.');
      return;
    }
    if (!useForm.consumableId) {
      toast.error('Please select consumable.');
      return;
    }
    if (!Number.isFinite(qty) || qty <= 0) {
      toast.error('Quantity must be greater than 0.');
      return;
    }

    const patient = patients.find((p) => String(p.id) === String(useForm.patientId));
    const result = postUseConsumable({
      patient_id: useForm.patientId,
      patient_name: patient?.name || 'Walk-in',
      patient_phone: patient?.phone || '—',
      consumable_id: Number(useForm.consumableId),
      quantity: qty,
      used_for: useForm.usedFor || 'General',
    });

    if (!result.ok) {
      toast.error(result.message || 'Failed to use consumable.');
      return;
    }

    setUseModalOpen(false);
    toast.success('Consumable used and added to billing.');
  };

  const handleOpenBillInPOS = (bill) => {
    const posItems = (bill?.consumableLines || []).map((line) => ({
      name: line.item_name || 'Consumable',
      qty: Number(line.quantity || 0),
      price: Number(line.price || 0),
      sellingPrice: Number(line.price || 0),
    })).filter((x) => x.qty > 0);

    setBillsModalOpen(false);
    navigate('/pharma/pos', {
      state: {
        patientId: bill?.patientId || '',
        patientName: bill?.name || 'Walk-in',
        patientPhone: bill?.patientPhone || '',
        items: posItems,
        source: 'consumable-bill',
        invoiceId: bill?.id || '',
      },
    });
  };

  return (
    <div className="flex min-h-full w-full flex-col bg-[#F8FAFC]">
      <div className="mx-auto flex w-full max-w-[1500px] flex-1 flex-col gap-5 px-4 pb-10 pt-6 sm:px-6 md:px-8 md:pb-12 md:pt-7 lg:px-10 lg:pt-8">
        <header className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <h1 className="min-w-0 text-3xl font-black leading-tight tracking-tight text-[#0F172A] md:text-[34px]">
            Consumables &amp; Surgical
          </h1>
          <div className="flex shrink-0 flex-wrap items-center gap-2 sm:gap-3">
            <button
              type="button"
              onClick={() => setBillsModalOpen(true)}
              className="inline-flex items-center justify-center gap-2 rounded-2xl border-2 border-brand-start/30 bg-white px-4 py-3 text-sm font-black text-brand-start shadow-sm transition hover:border-brand-start hover:bg-brand-start/5 focus:outline-none focus-visible:ring-2 focus-visible:ring-brand-start/35 sm:py-2.5"
            >
              <ReceiptText size={18} strokeWidth={2.25} />
              Consumable bills
              {consumableBills.length > 0 ? (
                <span className="rounded-full bg-brand-start/15 px-2 py-0.5 text-xs tabular-nums">{consumableBills.length}</span>
              ) : null}
            </button>
            <button
              type="button"
              onClick={() => setIsCreateOpen(true)}
              className="inline-flex items-center justify-center gap-2 rounded-2xl bg-brand-gradient px-5 py-3 text-sm font-black text-white shadow-md shadow-brand-start/20 transition hover:opacity-95 focus:outline-none focus-visible:ring-2 focus-visible:ring-brand-start/40 sm:py-2.5"
            >
              <Plus size={18} strokeWidth={2.5} />
              Add consumable
            </button>
          </div>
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
                <span className="text-brand-start">{filteredConsumables.length}</span>
                <span className="ml-1 font-semibold text-slate-500">
                  {filteredConsumables.length === 1 ? 'item' : 'items'}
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
                {filteredConsumables.length === 0 ? (
                  <tr>
                    <td colSpan={9} className="px-5 py-16 text-center text-sm font-semibold text-slate-500">
                      No consumables match your search or category.
                    </td>
                  </tr>
                ) : (
                  filteredConsumables.map((item) => (
                    <tr key={item.id} className="group transition-colors hover:bg-[#F8FAFC]">
                      <td className="whitespace-nowrap px-5 py-3.5 align-middle">
                        <div>
                          <div className="text-[13px] font-bold text-[#1E293B]">{item.name}</div>
                          <div className="mt-0.5 text-[11px] font-medium text-[#64748B]">{item.brand || '—'}</div>
                        </div>
                      </td>
                      <td className="whitespace-nowrap px-5 py-3.5 text-center align-middle">
                        <span className="inline-block rounded-md bg-slate-100 px-2 py-1 font-mono text-[12px] font-medium text-[#475569]">
                          {item.sku || '—'}
                        </span>
                      </td>
                      <td className="whitespace-nowrap px-5 py-3.5 align-middle">
                        <span className="text-[13px] font-medium text-[#475569]">{item.category || '—'}</span>
                      </td>
                      <td className="whitespace-nowrap px-5 py-3.5 text-center align-middle">
                        <div className="flex flex-wrap items-center justify-center gap-x-1 gap-y-0.5 text-[13px]">
                          <span className="text-[15px] font-black tabular-nums text-[#1E293B]">
                            {item.availableStock ?? item.stock ?? 0}
                          </span>
                          <span className="whitespace-nowrap text-xs font-medium text-[#94A3B8]">
                            / {item.minStock ?? 0} min
                          </span>
                        </div>
                      </td>
                      <td className="whitespace-nowrap px-5 py-3.5 text-center align-middle">
                        <span className="text-[13px] font-bold tabular-nums text-[#1E293B]">
                          ₹{Number(item.price ?? item.sellingPrice ?? 0).toFixed(2)}
                        </span>
                      </td>
                      <td className="whitespace-nowrap px-5 py-3.5 text-center align-middle">
                        <span className="text-[13px] font-medium text-[#475569]">{item.expiry || '—'}</span>
                      </td>
                      <td className="whitespace-nowrap px-5 py-3.5 text-center align-middle">
                        <span className="text-[12px] font-medium uppercase tracking-wider text-[#475569]">
                          {item.rack || '—'}
                        </span>
                      </td>
                      <td className="whitespace-nowrap px-5 py-3.5 text-center align-middle">
                        <div className="flex justify-center">{getStatusBadge(item.status)}</div>
                      </td>
                      <td className="whitespace-nowrap px-5 py-3.5 text-center align-middle">
                        <button
                          type="button"
                          onClick={() => openUseModal(item)}
                          className="inline-flex items-center justify-center gap-1.5 rounded-lg border border-slate-200 px-3 py-1.5 text-[11px] font-bold text-slate-700 transition-colors hover:border-brand-start/30 hover:bg-slate-50 hover:text-brand-start"
                          title="Use consumable"
                        >
                          <FlaskConical size={14} />
                          Use
                        </button>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>

          <div className="border-t border-[#E2E8F0] bg-[#F8FAFC]/80 px-4 py-3.5 sm:px-5">
            <p className="text-center text-[12px] font-semibold text-[#64748B] sm:text-left">
              Showing{' '}
              <span className="font-bold text-slate-700">
                {filteredConsumables.length === 0 ? 0 : filteredConsumables.length}
              </span>{' '}
              of <span className="font-bold text-slate-700">{consumables.length}</span> consumables
              {searchTerm.trim() || categoryFilter !== 'all' ? (
                <span className="font-medium text-slate-400"> (filtered)</span>
              ) : null}
            </p>
          </div>
        </section>
      </div>

      {billsModalOpen && (
        <div className="fixed inset-0 z-[68] flex items-center justify-center p-4">
          <button
            type="button"
            onClick={() => setBillsModalOpen(false)}
            className="absolute inset-0 bg-slate-900/45 backdrop-blur-[2px]"
            aria-label="Close bills"
          />
          <div className="relative flex max-h-[min(640px,85vh)] w-full max-w-3xl flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xl">
            <div className="flex items-center justify-between border-b border-slate-200 px-5 py-4 sm:px-6">
              <div>
                <h2 className="text-lg font-black text-[#0F172A] sm:text-xl">All consumable bills</h2>
                <p className="text-xs font-semibold text-slate-500">
                  {consumableBills.length} invoice{consumableBills.length !== 1 ? 's' : ''} with consumable lines
                </p>
              </div>
              <button
                type="button"
                onClick={() => setBillsModalOpen(false)}
                className="rounded-xl p-2 text-slate-400 hover:bg-slate-100 hover:text-rose-600"
                aria-label="Close"
              >
                <X size={22} />
              </button>
            </div>
            <div className="min-h-0 flex-1 overflow-y-auto px-4 pb-5 pt-3 sm:px-6">
              {consumableBills.length === 0 ? (
                <p className="py-12 text-center text-sm font-semibold text-slate-400">No consumable bills yet.</p>
              ) : (
                <div className="overflow-x-auto rounded-xl border border-slate-200">
                  <table className="w-full min-w-[640px] text-left text-sm">
                    <thead>
                      <tr className="border-b border-slate-200 bg-slate-50">
                        <th className="px-3 py-2.5 text-[10px] font-black uppercase tracking-widest text-slate-500">Invoice</th>
                        <th className="px-3 py-2.5 text-[10px] font-black uppercase tracking-widest text-slate-500">Patient</th>
                        <th className="px-3 py-2.5 text-[10px] font-black uppercase tracking-widest text-slate-500">Date</th>
                        <th className="px-3 py-2.5 text-center text-[10px] font-black uppercase tracking-widest text-slate-500">Items</th>
                        <th className="px-3 py-2.5 text-[10px] font-black uppercase tracking-widest text-slate-500">Total</th>
                        <th className="px-3 py-2.5 text-[10px] font-black uppercase tracking-widest text-slate-500">Status</th>
                        <th className="px-3 py-2.5 text-right text-[10px] font-black uppercase tracking-widest text-slate-500">POS</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {consumableBills.map((b) => (
                        <tr key={b.id} className="hover:bg-slate-50/80">
                          <td className="px-3 py-2.5 text-xs font-black text-slate-800">{b.id}</td>
                          <td className="px-3 py-2.5 text-xs font-bold text-slate-700">{b.name || 'Walk-in'}</td>
                          <td className="px-3 py-2.5 text-xs font-bold text-slate-600">{b.date || '—'}</td>
                          <td className="px-3 py-2.5 text-center text-xs font-bold text-slate-700">{b.consumableItemsCount}</td>
                          <td className="px-3 py-2.5 text-xs font-black text-brand-start">
                            ₹{Number(b.consumableTotal || 0).toFixed(2)}
                          </td>
                          <td className="px-3 py-2.5 text-xs font-bold capitalize text-slate-600">{b.status || 'pending'}</td>
                          <td className="px-3 py-2.5 text-right">
                            <button
                              type="button"
                              onClick={() => handleOpenBillInPOS(b)}
                              className="rounded-lg border border-brand-start/25 bg-brand-start/5 px-3 py-1.5 text-[11px] font-black text-brand-start hover:bg-brand-start/10"
                            >
                              View bill → POS
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {isCreateOpen && (
        <div className="fixed inset-0 z-[60] flex items-center justify-center p-4">
          <button type="button" onClick={() => setIsCreateOpen(false)} className="absolute inset-0 bg-slate-900/40 backdrop-blur-[2px]" />
          <div className="relative w-full max-w-2xl rounded-2xl border border-slate-200 bg-white shadow-2xl">
            <div className="flex items-center justify-between border-b border-slate-200 p-6">
              <h2 className="text-xl font-black text-[#0F172A]">Add Consumable</h2>
              <button type="button" onClick={() => setIsCreateOpen(false)} className="rounded-xl p-2 text-slate-400 hover:bg-slate-50 hover:text-rose-600"><X size={20} /></button>
            </div>
            <div className="grid grid-cols-1 gap-4 p-6 sm:grid-cols-2">
              <input value={createForm.name} onChange={(e) => setCreateForm((p) => ({ ...p, name: e.target.value }))} placeholder="Name" className="rounded-xl border border-slate-200 px-4 py-2.5 text-sm font-bold outline-none sm:col-span-2" />
              <input value={createForm.brand} onChange={(e) => setCreateForm((p) => ({ ...p, brand: e.target.value }))} placeholder="Brand" className="rounded-xl border border-slate-200 px-4 py-2.5 text-sm font-bold outline-none" />
              <input value={createForm.sku} onChange={(e) => setCreateForm((p) => ({ ...p, sku: e.target.value }))} placeholder="SKU" className="rounded-xl border border-slate-200 px-4 py-2.5 text-sm font-bold outline-none" />
              <select value={createForm.category} onChange={(e) => setCreateForm((p) => ({ ...p, category: e.target.value }))} className="rounded-xl border border-slate-200 px-4 py-2.5 text-sm font-bold outline-none">
                <option>Cotton</option><option>Gloves</option><option>Syringe</option><option>Surgical</option><option>Other</option>
              </select>
              <input type="number" value={createForm.stock} onChange={(e) => setCreateForm((p) => ({ ...p, stock: e.target.value }))} placeholder="Stock" className="rounded-xl border border-slate-200 px-4 py-2.5 text-sm font-bold outline-none" />
              <input type="number" value={createForm.minStock} onChange={(e) => setCreateForm((p) => ({ ...p, minStock: e.target.value }))} placeholder="Min Stock" className="rounded-xl border border-slate-200 px-4 py-2.5 text-sm font-bold outline-none" />
              <input type="number" value={createForm.price} onChange={(e) => setCreateForm((p) => ({ ...p, price: e.target.value }))} placeholder="Selling Price" className="rounded-xl border border-slate-200 px-4 py-2.5 text-sm font-bold outline-none" />
              <input value={createForm.rack} onChange={(e) => setCreateForm((p) => ({ ...p, rack: e.target.value }))} placeholder="Rack" className="rounded-xl border border-slate-200 px-4 py-2.5 text-sm font-bold outline-none" />
              <input type="date" value={createForm.expiry} onChange={(e) => setCreateForm((p) => ({ ...p, expiry: e.target.value }))} className="rounded-xl border border-slate-200 px-4 py-2.5 text-sm font-bold outline-none" />
            </div>
            <div className="flex gap-3 border-t border-slate-200 p-6">
              <button type="button" onClick={() => setIsCreateOpen(false)} className="flex-1 rounded-xl border border-slate-200 py-3 font-bold text-slate-700 hover:bg-slate-50">Cancel</button>
              <button type="button" onClick={handleCreateConsumable} className="flex-[2] rounded-xl bg-brand-gradient py-3 font-bold text-white">Add Consumable</button>
            </div>
          </div>
        </div>
      )}

      {useModalOpen && (
        <div className="fixed inset-0 z-[70] flex items-center justify-center p-4">
          <button type="button" onClick={() => setUseModalOpen(false)} className="absolute inset-0 bg-slate-900/40 backdrop-blur-[2px]" />
          <div className="relative w-full max-w-xl rounded-2xl border border-slate-200 bg-white shadow-2xl">
            <div className="flex items-center justify-between border-b border-slate-200 p-6">
              <h2 className="text-xl font-black text-[#0F172A]">Use Consumable</h2>
              <button type="button" onClick={() => setUseModalOpen(false)} className="rounded-xl p-2 text-slate-400 hover:bg-slate-50 hover:text-rose-600"><X size={20} /></button>
            </div>
            <div className="space-y-4 p-6">
              <label className="block text-[12px] font-bold uppercase tracking-widest text-brand-start">Patient</label>
              <div className="relative">
                <div className="relative">
                  <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" aria-hidden />
                  <input
                    type="text"
                    role="combobox"
                    aria-expanded={patientMenuOpen}
                    aria-autocomplete="list"
                    value={patientQuery}
                    onChange={(e) => {
                      setPatientQuery(e.target.value);
                      setPatientMenuOpen(true);
                      setUseForm((p) => ({ ...p, patientId: '' }));
                    }}
                    onFocus={() => {
                      if (patientBlurTimer.current) {
                        clearTimeout(patientBlurTimer.current);
                        patientBlurTimer.current = null;
                      }
                      setPatientMenuOpen(true);
                    }}
                    onBlur={() => {
                      patientBlurTimer.current = window.setTimeout(() => setPatientMenuOpen(false), 180);
                    }}
                    placeholder="Search name, ID or phone…"
                    className="w-full rounded-xl border border-slate-200 py-2.5 pl-10 pr-10 text-sm font-bold text-[#0F172A] outline-none placeholder:font-semibold placeholder:text-slate-400 focus:border-brand-start focus:ring-2 focus:ring-brand-start/15"
                  />
                  <ChevronDown className="pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" aria-hidden />
                </div>
                {patientMenuOpen && (
                  <ul
                    className="absolute z-20 mt-1 max-h-52 w-full overflow-auto rounded-xl border border-slate-200 bg-white py-1 shadow-lg ring-1 ring-slate-900/5"
                    role="listbox"
                  >
                    {filteredPatientsForPick.length === 0 ? (
                      <li className="px-4 py-3 text-sm font-semibold text-slate-500">No patients match.</li>
                    ) : (
                      filteredPatientsForPick.map((p) => (
                        <li key={p.id} role="presentation">
                          <button
                            type="button"
                            role="option"
                            className="w-full px-4 py-2.5 text-left text-sm font-bold text-[#0F172A] hover:bg-slate-50"
                            onMouseDown={(e) => e.preventDefault()}
                            onClick={() => {
                              setUseForm((prev) => ({ ...prev, patientId: String(p.id) }));
                              setPatientQuery(`${p.name} (${p.id})`);
                              setPatientMenuOpen(false);
                            }}
                          >
                            {p.name}{' '}
                            <span className="font-semibold text-slate-500">({p.id})</span>
                          </button>
                        </li>
                      ))
                    )}
                  </ul>
                )}
              </div>

              <label className="block text-[12px] font-bold uppercase tracking-widest text-brand-start">Consumable</label>
              <select
                value={useForm.consumableId}
                onChange={(e) => setUseForm((p) => ({ ...p, consumableId: e.target.value }))}
                className="w-full rounded-xl border border-slate-200 px-4 py-2.5 text-sm font-bold outline-none"
              >
                <option value="">Select consumable...</option>
                {consumables.map((c) => <option key={c.id} value={c.id}>{c.name} (Stock: {c.stock})</option>)}
              </select>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label className="block text-[12px] font-bold uppercase tracking-widest text-brand-start">Quantity</label>
                  <input
                    type="number"
                    min="1"
                    value={useForm.quantity}
                    onChange={(e) => setUseForm((p) => ({ ...p, quantity: e.target.value }))}
                    className="mt-1 w-full rounded-xl border border-slate-200 px-4 py-2.5 text-sm font-bold outline-none"
                  />
                </div>
                <div>
                  <label className="block text-[12px] font-bold uppercase tracking-widest text-brand-start">Used For</label>
                  <select
                    value={useForm.usedFor}
                    onChange={(e) => setUseForm((p) => ({ ...p, usedFor: e.target.value }))}
                    className="mt-1 w-full rounded-xl border border-slate-200 px-4 py-2.5 text-sm font-bold outline-none"
                  >
                    {USED_FOR_OPTIONS.map((x) => <option key={x}>{x}</option>)}
                  </select>
                </div>
              </div>

              {selectedConsumable && (
                <div className="rounded-xl border border-slate-200 bg-slate-50 p-3">
                  <p className="text-xs font-bold text-slate-600">
                    Available stock: <span className="text-slate-900">{selectedConsumable.stock}</span> · Unit price: <span className="text-slate-900">₹{Number(selectedConsumable.price || 0).toFixed(2)}</span>
                  </p>
                  {Number(selectedConsumable.stock || 0) < Number(selectedConsumable.minStock || 0) && (
                    <p className="mt-1 text-[11px] font-bold text-amber-700">Low stock warning: below min stock threshold.</p>
                  )}
                </div>
              )}
            </div>
            <div className="flex gap-3 border-t border-slate-200 p-6">
              <button type="button" onClick={() => setUseModalOpen(false)} className="flex-1 rounded-xl border border-slate-200 py-3 font-bold text-slate-700 hover:bg-slate-50">Cancel</button>
              <button type="button" onClick={handleUseConsumable} className="flex-[2] rounded-xl bg-brand-gradient py-3 font-bold text-white">Add to Bill</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default ConsumablesPage;
