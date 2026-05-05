import React, { useState, useMemo, useEffect, useCallback } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import {
  AlertTriangle,
  PackageX,
  Clock,
  ShieldAlert,
  Search,
  ChevronDown,
  Filter,
  ArrowRight,
  CheckCircle2,
  Package,
} from 'lucide-react';
import { getMedicines, classifyMedicineAlert } from './mockPharmaStore';

const VALID_URL_FILTERS = ['low-stock', 'out-of-stock', 'expiring-soon', 'expired'];

function readInitialFilterFromSearch() {
  if (typeof window === 'undefined') return 'all';
  const f = new URLSearchParams(window.location.search).get('filter');
  return f && VALID_URL_FILTERS.includes(f) ? f : 'all';
}

/** One row per medicine with the highest-priority alert only (drops off list when issue is resolved). */
function buildAlertRows(medicines) {
  const rows = [];
  for (const med of medicines) {
    const type = classifyMedicineAlert(med);
    if (!type) continue;

    const stock = Number(med.availableStock ?? med.stock ?? 0);
    const min = Number(med.minStock ?? 0);
    const severity = type === 'expiring-soon' ? 'warning' : 'critical';

    rows.push({
      id: med.id,
      name: med.name,
      category: med.category || '—',
      sku: med.sku || '—',
      stock,
      threshold: min,
      exp: med.expiry || '',
      type,
      severity,
    });
  }
  return rows;
}

const PharmaAlertsPage = () => {
  const [searchParams, setSearchParams] = useSearchParams();
  const [medicines, setMedicines] = useState([]);

  const loadData = useCallback(() => {
    setMedicines(getMedicines() || []);
  }, []);

  useEffect(() => {
    loadData();
    const onChange = () => loadData();
    window.addEventListener('medoho-pharma-store-changed', onChange);
    return () => window.removeEventListener('medoho-pharma-store-changed', onChange);
  }, [loadData]);

  const alertRows = useMemo(() => buildAlertRows(medicines), [medicines]);

  const [activeFilter, setActiveFilter] = useState(readInitialFilterFromSearch);

  useEffect(() => {
    const f = searchParams.get('filter');
    if (f && VALID_URL_FILTERS.includes(f)) setActiveFilter(f);
    else setActiveFilter('all');
  }, [searchParams]);
  const [searchTerm, setSearchTerm] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('All Categories');
  const [sortBy, setSortBy] = useState('name');

  const categoryOptions = useMemo(() => {
    const s = new Set();
    medicines.forEach((m) => {
      if (m.category) s.add(m.category);
    });
    return ['All Categories', ...Array.from(s).sort((a, b) => a.localeCompare(b))];
  }, [medicines]);

  const stats = useMemo(() => {
    return {
      lowStock: alertRows.filter((i) => i.type === 'low-stock').length,
      outOfStock: alertRows.filter((i) => i.type === 'out-of-stock').length,
      expiringSoon: alertRows.filter((i) => i.type === 'expiring-soon').length,
      expired: alertRows.filter((i) => i.type === 'expired').length,
    };
  }, [alertRows]);

  const filteredItems = useMemo(() => {
    let items = alertRows;

    if (activeFilter !== 'all') {
      items = items.filter((i) => i.type === activeFilter);
    }

    if (searchTerm.trim()) {
      const q = searchTerm.trim().toLowerCase();
      items = items.filter(
        (i) =>
          i.name.toLowerCase().includes(q) ||
          String(i.sku).toLowerCase().includes(q)
      );
    }

    if (categoryFilter !== 'All Categories') {
      items = items.filter((i) => i.category === categoryFilter);
    }

    return [...items].sort((a, b) => {
      if (sortBy === 'expiry') {
        const da = a.exp ? new Date(a.exp).getTime() : 0;
        const db = b.exp ? new Date(b.exp).getTime() : 0;
        return da - db;
      }
      if (sortBy === 'stock') return a.stock - b.stock;
      return a.name.localeCompare(b.name);
    });
  }, [alertRows, activeFilter, searchTerm, categoryFilter, sortBy]);

  const getStatusBadge = (item) => {
    const label =
      item.type === 'out-of-stock'
        ? 'Out of stock'
        : item.type === 'low-stock'
          ? 'Low stock'
          : item.type === 'expiring-soon'
            ? 'Expiring soon'
            : 'Expired';

    const critical = item.severity === 'critical';
    if (critical) {
      return (
        <span className="inline-flex items-center gap-1.5 rounded-full border border-red-100 bg-red-50 px-3 py-1 text-[10px] font-black uppercase text-red-600">
          <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-red-600" />
          {label}
        </span>
      );
    }
    return (
      <span className="inline-flex items-center gap-1.5 rounded-full border border-amber-100 bg-amber-50 px-3 py-1 text-[10px] font-black uppercase text-amber-700">
        <span className="h-1.5 w-1.5 rounded-full bg-amber-500" />
        {label}
      </span>
    );
  };

  const summaryCards = [
    {
      id: 'low-stock',
      title: 'Low stock',
      count: stats.lowStock,
      desc: 'At or below minimum level',
      icon: AlertTriangle,
      color: 'text-amber-600',
      bg: 'bg-amber-50',
      border: 'border-amber-100',
      hover: 'hover:border-amber-300',
    },
    {
      id: 'out-of-stock',
      title: 'Out of stock',
      count: stats.outOfStock,
      desc: 'No units available',
      icon: PackageX,
      color: 'text-red-600',
      bg: 'bg-red-50',
      border: 'border-red-100',
      hover: 'hover:border-red-300',
    },
    {
      id: 'expiring-soon',
      title: 'Expiring soon',
      count: stats.expiringSoon,
      desc: 'Within the next 30 days',
      icon: Clock,
      color: 'text-amber-600',
      bg: 'bg-amber-50',
      border: 'border-amber-100',
      hover: 'hover:border-amber-300',
    },
    {
      id: 'expired',
      title: 'Expired',
      count: stats.expired,
      desc: 'Past expiry date',
      icon: ShieldAlert,
      color: 'text-rose-700',
      bg: 'bg-rose-50',
      border: 'border-rose-200',
      hover: 'hover:border-rose-400',
    },
  ];

  return (
    <div className="flex min-h-full w-full flex-col bg-[#F8FAFC] px-4 pb-10 pt-6 sm:px-6 md:px-8 lg:px-10 lg:pb-12 lg:pt-8">
      <div className="mx-auto flex w-full max-w-[1600px] flex-1 flex-col gap-8 lg:gap-10">
        <header className="shrink-0 border-b border-slate-200/70 pb-6 lg:pb-7">
          <h1 className="text-3xl font-black tracking-tight text-[#0F172A] sm:text-4xl">
            Alerts Center
          </h1>
        </header>

        <section
          className="shrink-0 grid grid-cols-1 gap-4 sm:grid-cols-2 sm:gap-5 lg:grid-cols-4 lg:gap-6"
          aria-label="Alert summary"
        >
          {summaryCards.map((card) => (
            <button
              key={card.id}
              type="button"
              onClick={() => {
                const next = activeFilter === card.id ? 'all' : card.id;
                setActiveFilter(next);
                setSearchParams(
                  (prev) => {
                    const q = new URLSearchParams(prev);
                    if (next === 'all') q.delete('filter');
                    else q.set('filter', next);
                    return q;
                  },
                  { replace: true }
                );
              }}
              className={`group relative flex h-full min-h-[148px] flex-col items-start overflow-hidden rounded-3xl border p-5 text-left transition-all duration-300 sm:p-6 ${
                activeFilter === card.id
                  ? `${card.bg} ${card.border.replace('100', '400')} shadow-lg ring-2 ring-slate-900/5 -translate-y-0.5`
                  : `bg-white ${card.border} shadow-sm hover:shadow-md ${card.hover}`
              }`}
            >
              <div
                className={`mb-3 rounded-2xl p-3 sm:mb-4 ${card.bg} transition-transform group-hover:scale-105`}
              >
                <card.icon size={24} className={card.color} />
              </div>
              <h3 className="mb-1 text-[11px] font-black uppercase tracking-widest text-slate-400">
                {card.title}
              </h3>
              <div className="mt-auto flex w-full items-baseline gap-2">
                <span className={`text-3xl font-black tabular-nums ${card.color}`}>{card.count}</span>
                <span className="text-xs font-bold text-slate-400">items</span>
              </div>
              <p className="mt-2 text-[10px] font-bold leading-snug text-slate-400">{card.desc}</p>
            </button>
          ))}
        </section>

        <section
          className="flex w-full flex-col rounded-3xl border border-slate-200/90 bg-white shadow-[0_4px_32px_-8px_rgba(15,23,42,0.1)]"
          aria-label="Alert list"
        >
          {/* Toolbar: filters + sort on separate rows (mobile) / one row (desktop) */}
          <div className="shrink-0 border-b border-slate-100 bg-gradient-to-b from-slate-50 to-slate-50/60 px-4 py-4 sm:px-6">
            <div className="flex w-full flex-col items-stretch gap-4 lg:flex-row lg:items-end lg:justify-between lg:gap-6">
              <div className="grid w-full min-w-0 grid-cols-1 gap-3 sm:grid-cols-2 lg:max-w-none lg:flex-1 lg:grid-cols-[minmax(360px,1fr)_minmax(220px,280px)]">
                <div className="relative min-w-0 sm:col-span-2 lg:col-span-1">
                  <label className="sr-only">Search</label>
                  <Search
                    className="pointer-events-none absolute left-3.5 top-1/2 z-10 -translate-y-1/2 text-slate-400 sm:left-4"
                    size={18}
                  />
                  <input
                    type="text"
                    placeholder="Search name or SKU…"
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                    className="w-full rounded-2xl border border-slate-200 bg-white py-2.5 pl-11 pr-4 text-sm font-bold text-[#1E293B] shadow-sm transition-all focus:border-[#164264] focus:outline-none focus:ring-2 focus:ring-[#164264]/10 sm:py-3 sm:pl-12"
                  />
                </div>
                <div className="relative min-w-0 sm:col-span-2 lg:col-span-1">
                  <label className="sr-only">Category</label>
                  <select
                    value={categoryFilter}
                    onChange={(e) => setCategoryFilter(e.target.value)}
                    className="h-full w-full min-h-[44px] cursor-pointer appearance-none rounded-2xl border border-slate-200 bg-white py-2.5 pl-10 pr-10 text-sm font-bold text-slate-700 shadow-sm focus:outline-none focus:ring-2 focus:ring-[#164264]/10 sm:py-3"
                  >
                    {categoryOptions.map((c) => (
                      <option key={c} value={c}>
                        {c}
                      </option>
                    ))}
                  </select>
                  <Filter
                    className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400"
                    size={16}
                  />
                  <ChevronDown
                    className="pointer-events-none absolute right-3.5 top-1/2 -translate-y-1/2 text-slate-400"
                    size={16}
                  />
                </div>
              </div>

              <div className="flex w-full flex-wrap items-center justify-start gap-2 border-t border-slate-200/80 pt-3 sm:gap-2.5 lg:w-auto lg:min-w-[330px] lg:justify-end lg:border-t-0 lg:pt-0">
                <span className="mb-0.5 w-full text-[10px] font-black uppercase tracking-widest text-slate-400 lg:mb-0 lg:mr-2 lg:w-auto">
                  Sort by
                </span>
                <button
                  type="button"
                  onClick={() => setSortBy('expiry')}
                  className={`rounded-xl px-3.5 py-2 text-[11px] font-black transition-all sm:px-4 sm:py-2.5 ${
                    sortBy === 'expiry'
                      ? 'bg-[#164264] text-white shadow-sm'
                      : 'border border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
                  }`}
                >
                  Expiry
                </button>
                <button
                  type="button"
                  onClick={() => setSortBy('stock')}
                  className={`rounded-xl px-3.5 py-2 text-[11px] font-black transition-all sm:px-4 sm:py-2.5 ${
                    sortBy === 'stock'
                      ? 'bg-[#164264] text-white shadow-sm'
                      : 'border border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
                  }`}
                >
                  Stock
                </button>
                <button
                  type="button"
                  onClick={() => setSortBy('name')}
                  className={`rounded-xl px-3.5 py-2 text-[11px] font-black transition-all sm:px-4 sm:py-2.5 ${
                    sortBy === 'name'
                      ? 'bg-[#164264] text-white shadow-sm'
                      : 'border border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
                  }`}
                >
                  Name
                </button>
              </div>
            </div>
          </div>

          <div className="min-w-0 overflow-x-auto">
            {filteredItems.length > 0 ? (
              <table className="w-full min-w-[1040px] border-collapse text-center">
                <thead>
                  <tr className="border-b border-slate-100 bg-slate-50/90">
                    <th className="px-4 py-4 text-center text-sm font-black uppercase tracking-wide text-slate-500 sm:px-6 sm:py-4 lg:pl-8">
                      Medicine
                    </th>
                    <th className="px-3 py-4 text-center text-sm font-black uppercase tracking-wide text-slate-500 sm:px-5 lg:pr-6">
                      Category
                    </th>
                    <th className="min-w-[152px] border-l border-slate-200/80 px-5 py-4 text-center text-sm font-black uppercase tracking-wide text-slate-500 sm:min-w-[168px] sm:px-8 sm:py-4">
                      Stock / Min
                    </th>
                    <th className="min-w-[128px] border-l border-slate-200/80 px-5 py-4 text-center text-sm font-black uppercase tracking-wide text-slate-500 sm:min-w-[144px] sm:px-8 sm:py-4">
                      Expiry
                    </th>
                    <th className="min-w-[168px] border-l border-slate-200/80 px-5 py-4 text-center text-sm font-black uppercase tracking-wide text-slate-500 sm:min-w-[180px] sm:px-8 sm:py-4">
                      Alert
                    </th>
                    <th className="min-w-[128px] border-l border-slate-200/80 px-5 py-4 text-center text-sm font-black uppercase tracking-wide text-slate-500 sm:px-6 sm:py-4 lg:pr-8">
                      Open
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {filteredItems.map((item) => (
                    <tr
                      key={item.id}
                      className="group align-middle transition-colors hover:bg-slate-50/60"
                    >
                      <td className="max-w-[280px] px-4 py-4 text-center sm:px-6 sm:py-5 lg:pl-8">
                        <div className="flex min-w-0 items-center justify-center gap-3">
                          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-slate-100 text-slate-400">
                            <Package size={20} />
                          </div>
                          <div className="min-w-0 text-center">
                            <p className="truncate text-sm font-black text-[#1E293B] transition-colors group-hover:text-[#164264]">
                              {item.name}
                            </p>
                            <p className="text-[10px] font-bold uppercase tracking-tight text-slate-400">
                              {item.sku}
                            </p>
                          </div>
                        </div>
                      </td>
                      <td className="px-3 py-4 text-center align-middle sm:px-5 sm:py-5 lg:pr-6">
                        <span className="line-clamp-2 text-xs font-bold text-slate-600">{item.category}</span>
                      </td>
                      <td className="border-l border-slate-100 px-5 py-4 text-center align-middle sm:px-8 sm:py-5">
                        <div className="inline-flex flex-col items-center gap-0.5">
                          <span
                            className={`text-sm font-black tabular-nums ${
                              item.severity === 'critical' ? 'text-red-600' : 'text-[#1E293B]'
                            }`}
                          >
                            {item.stock} units
                          </span>
                          <span className="text-[10px] font-bold text-slate-400">
                            Min: {item.threshold}
                          </span>
                        </div>
                      </td>
                      <td className="border-l border-slate-100 px-5 py-4 text-center align-middle sm:px-8 sm:py-5">
                        <div className="flex flex-col items-center gap-0.5">
                          <span className="whitespace-nowrap text-xs font-bold text-[#1E293B]">
                            {item.exp
                              ? new Date(item.exp).toLocaleDateString('en-IN', {
                                  day: '2-digit',
                                  month: 'short',
                                  year: 'numeric',
                                })
                              : '—'}
                          </span>
                          {item.type === 'expired' && (
                            <span className="text-[9px] font-black uppercase text-red-500">
                              Past date
                            </span>
                          )}
                        </div>
                      </td>
                      <td className="border-l border-slate-100 px-5 py-4 align-middle sm:px-8 sm:py-5">
                        {getStatusBadge(item)}
                      </td>
                      <td className="border-l border-slate-100 px-5 py-4 text-center align-middle sm:px-6 sm:py-5 lg:pr-8">
                        <Link
                          to="/pharma/medicines"
                          className="inline-flex items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-3 py-2 text-[11px] font-black text-[#164264] shadow-sm transition-all hover:border-[#164264]/30 hover:bg-slate-50"
                        >
                          Medicines
                          <ArrowRight size={14} />
                        </Link>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            ) : (
              <div className="flex flex-col items-center justify-center px-6 py-24 text-center">
                <div className="mb-6 flex h-20 w-20 items-center justify-center rounded-full bg-emerald-50">
                  <CheckCircle2 size={40} className="text-emerald-500" />
                </div>
                <h3 className="mb-2 text-2xl font-black text-[#0F172A]">No alerts right now</h3>
                <p className="max-w-sm font-medium text-slate-500">
                  Nothing matches this filter, or all items are within stock and expiry limits.
                </p>
                <button
                  type="button"
                  onClick={() => {
                    setActiveFilter('all');
                    setSearchTerm('');
                    setCategoryFilter('All Categories');
                    setSearchParams((prev) => {
                      const q = new URLSearchParams(prev);
                      q.delete('filter');
                      return q;
                    }, { replace: true });
                  }}
                  className="mt-8 rounded-2xl border border-slate-200 bg-white px-6 py-3 text-sm font-black text-[#164264] shadow-sm transition-all hover:bg-slate-50"
                >
                  Reset filters
                </button>
              </div>
            )}
          </div>

          <div className="shrink-0 border-t border-slate-100 bg-slate-50/40 px-4 py-3.5 text-center sm:px-6">
            <p className="text-[10px] font-bold uppercase tracking-widest text-slate-400">
              Showing {filteredItems.length} of {alertRows.length} alert
              {alertRows.length === 1 ? '' : 's'} · Live data
            </p>
          </div>
        </section>
      </div>
    </div>
  );
};

export default PharmaAlertsPage;
