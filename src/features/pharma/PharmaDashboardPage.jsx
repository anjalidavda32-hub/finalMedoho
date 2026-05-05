import React, { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Wallet,
  ShoppingCart,
  ReceiptText,
  TrendingUp,
  AlertTriangle,
  PackageX,
  Clock3,
  Ban,
  Zap,
  ArrowRight,
  Pill,
  FileText,
  AlertCircle,
  Tag,
  Boxes,
} from 'lucide-react';
import { getInvoices } from '../billing/mockBillingStore';
import {
  consumablesStoreEvents,
  getConsumablePurchases,
  getConsumableUsage,
  getConsumables,
} from './mockConsumablesStore';
import { classifyMedicineAlert, getMedicines, getPurchases, getSales } from './mockPharmaStore';

/** Sum consumable charges on an invoice (billItems or fees). */
const invoiceConsumableTotal = (inv) => {
  const fromBillItems = (inv.billItems || []).filter(
    (x) => String(x.type || '').toLowerCase() === 'consumable'
  );
  if (fromBillItems.length) {
    return fromBillItems.reduce((sum, x) => sum + Number(x.total || 0), 0);
  }
  return (inv.fees || [])
    .filter(
      (f) =>
        String(f.type || '').toLowerCase() === 'consumable' ||
        String(f.t || '').toLowerCase() === 'consumable'
    )
    .reduce((sum, f) => sum + Number(f.total || f.a || 0), 0);
};

const inr = (n) =>
  new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 0
  }).format(Number.isFinite(Number(n)) ? Number(n) : 0);

const PharmaDashboardPage = () => {
  const navigate = useNavigate();
  const [medicines, setMedicines] = useState([]);
  const [sales, setSales] = useState([]);
  const [purchases, setPurchases] = useState([]);
  const [dashVersion, setDashVersion] = useState(0);

  useEffect(() => {
    const refresh = () => {
      setMedicines(getMedicines());
      setSales(getSales());
      setPurchases(getPurchases());
      setDashVersion((v) => v + 1);
    };
    refresh();
    window.addEventListener('medoho-pharma-store-changed', refresh);
    window.addEventListener(consumablesStoreEvents.changed, refresh);
    window.addEventListener('medoho:invoices:changed', refresh);
    return () => {
      window.removeEventListener('medoho-pharma-store-changed', refresh);
      window.removeEventListener(consumablesStoreEvents.changed, refresh);
      window.removeEventListener('medoho:invoices:changed', refresh);
    };
  }, []);

  const { topCards, stockCards } = useMemo(() => {
    const consumables = getConsumables();
    const consumablePurchases = getConsumablePurchases();
    const consumableUsage = getConsumableUsage();
    const invoices = getInvoices();

    const medUnits = medicines.reduce((sum, m) => sum + Number(m.availableStock ?? m.stock ?? 0), 0);
    const medSkus = medicines.length;
    const inventoryValueMed = medicines.reduce(
      (sum, m) => sum + Number(m.availableStock ?? m.stock ?? 0) * Number(m.purchasePrice ?? 0),
      0
    );
    const medicineSellingValue = medicines.reduce(
      (sum, m) =>
        sum +
        Number(m.availableStock ?? m.stock ?? 0) * Number(m.sellingPrice ?? m.price ?? 0),
      0
    );

    const consUnits = consumables.reduce((sum, c) => sum + Number(c.stock ?? 0), 0);
    const consSkus = consumables.length;
    const consInvCost = consumables.reduce(
      (sum, c) => sum + Number(c.stock ?? 0) * Number(c.purchasePrice ?? 0),
      0
    );
    const consShelfMRP = consumables.reduce(
      (sum, c) => sum + Number(c.stock ?? 0) * Number(c.price ?? c.sellingPrice ?? 0),
      0
    );
    const consSoldFromUse = consumableUsage.reduce((sum, u) => sum + Number(u.total ?? 0), 0);

    let consumableBilledTotal = 0;
    let invoicesWithConsumables = 0;
    (invoices || []).forEach((inv) => {
      const t = invoiceConsumableTotal(inv);
      if (t > 0) {
        consumableBilledTotal += t;
        invoicesWithConsumables += 1;
      }
    });

    const inventoryValueTotal = inventoryValueMed + consInvCost;

    const medSalesAmt = sales.reduce((sum, s) => sum + Number(s.totalAmount ?? 0), 0);
    const totalSalesAmt = medSalesAmt + consumableBilledTotal;

    const medPurchAmt = purchases.reduce((sum, p) => sum + Number(p.totalAmount ?? 0), 0);
    const consPurchAmt = consumablePurchases.reduce((sum, p) => sum + Number(p.totalAmount ?? 0), 0);
    const totalPurchAmt = medPurchAmt + consPurchAmt;
    const supplierCount = new Set(
      [...purchases, ...consumablePurchases]
        .map((p) => String(p.supplier ?? '').trim())
        .filter(Boolean)
    ).size;

    const projectedProfitMed = medicines.reduce((sum, m) => {
      const stock = Number(m.availableStock ?? m.stock ?? 0);
      const margin = Number(m.sellingPrice ?? m.price ?? 0) - Number(m.purchasePrice ?? 0);
      return sum + stock * margin;
    }, 0);
    const projectedProfitCons = consumables.reduce((sum, c) => {
      const stock = Number(c.stock ?? 0);
      const sell = Number(c.price ?? c.sellingPrice ?? 0);
      const buy = Number(c.purchasePrice ?? 0);
      return sum + stock * (sell - buy);
    }, 0);
    const projectedProfitTotal = projectedProfitMed + projectedProfitCons;

    const lowStock = medicines.filter((m) => classifyMedicineAlert(m) === 'low-stock').length;
    const outOfStock = medicines.filter((m) => classifyMedicineAlert(m) === 'out-of-stock').length;
    const expiringSoon = medicines.filter((m) => classifyMedicineAlert(m) === 'expiring-soon').length;
    const expired = medicines.filter((m) => classifyMedicineAlert(m) === 'expired').length;

    const topCardsComputed = [
      {
        title: 'Total sales',
        value: inr(totalSalesAmt),
        sub: `Medicine ${inr(medSalesAmt)} (${sales.length} POS) · Consumable ${inr(consumableBilledTotal)} (${invoicesWithConsumables} bills)`,
        Icon: ShoppingCart,
      },
      {
        title: 'Purchases',
        value: inr(totalPurchAmt),
        sub: `Medicine ${inr(medPurchAmt)} · Consumable ${inr(consPurchAmt)} · ${supplierCount} supplier${supplierCount !== 1 ? 's' : ''}`,
        Icon: ReceiptText,
      },
      {
        title: 'Inventory (cost)',
        value: inr(inventoryValueTotal),
        sub: `Med ${medUnits} u · ${medSkus} SKU — ${inr(inventoryValueMed)} · Cons ${inr(consInvCost)} (× purchase)`,
        Icon: Wallet,
      },
      {
        title: 'Retail stock value',
        value: inr(medicineSellingValue),
        subLines: [
          `On shelf @ purchase ${inr(inventoryValueMed)} · @ selling (MRP) ${inr(medicineSellingValue)}`,
          `Sold so far @ selling ${inr(medSalesAmt)} · ${sales.length} POS bill${sales.length !== 1 ? 's' : ''}`,
        ],
        Icon: Tag,
      },
      {
        title: 'Consumable on-hand',
        value: String(consUnits),
        subLines: [
          `On shelf @ purchase ${inr(consInvCost)} · @ selling (MRP) ${inr(consShelfMRP)}`,
          `Sold so far use ${inr(consSoldFromUse)} · billed ${inr(consumableBilledTotal)}`,
        ],
        Icon: Boxes,
      },
      {
        title: 'Projected profit',
        value: inr(projectedProfitTotal),
        sub: `Medicine margin ${inr(projectedProfitMed)} · Consumable margin ${inr(projectedProfitCons)}`,
        Icon: TrendingUp,
      },
    ];

    const stockCardsComputed = [
      {
        title: 'Low Stock',
        value: String(lowStock),
        sub: 'Below minimum level',
        Icon: AlertTriangle,
        iconBg: 'bg-amber-100 text-amber-700',
        cardBorder: 'border-amber-200/90 bg-gradient-to-br from-amber-50/90 to-white',
        alertFilter: 'low-stock',
      },
      {
        title: 'Out of Stock',
        value: String(outOfStock),
        sub: 'Reorder urgently',
        Icon: PackageX,
        iconBg: 'bg-rose-100 text-rose-700',
        cardBorder: 'border-rose-200/90 bg-gradient-to-br from-rose-50/90 to-white',
        alertFilter: 'out-of-stock',
      },
      {
        title: 'Expiring soon',
        value: String(expiringSoon),
        sub: 'Within 30 days',
        Icon: Clock3,
        iconBg: 'bg-orange-100 text-orange-700',
        cardBorder: 'border-orange-200/90 bg-gradient-to-br from-orange-50/90 to-white',
        alertFilter: 'expiring-soon',
      },
      {
        title: 'Expired',
        value: String(expired),
        sub: 'Remove from shelves',
        Icon: Ban,
        iconBg: 'bg-red-100 text-red-700',
        cardBorder: 'border-red-200/90 bg-gradient-to-br from-red-50/90 to-white',
        alertFilter: 'expired',
      },
    ];

    return {
      topCards: topCardsComputed,
      stockCards: stockCardsComputed,
    };
  }, [medicines, purchases, sales, dashVersion]);

  return (
    <div className="relative flex min-h-full w-full flex-col overflow-hidden bg-gradient-to-b from-slate-100/90 via-[#F8FAFC] to-[#E8F0FA]/50">
      <div
        className="pointer-events-none absolute inset-0 opacity-[0.35]"
        style={{
          backgroundImage: `radial-gradient(circle at 20% 0%, rgba(22, 66, 100, 0.12), transparent 45%),
            radial-gradient(circle at 85% 15%, rgba(59, 130, 246, 0.08), transparent 40%)`,
        }}
      />
      <div className="relative mx-auto flex w-full max-w-[1500px] flex-1 flex-col gap-5 px-4 pb-10 pt-6 sm:px-5 md:gap-6 md:px-6 md:pb-12 md:pt-7 lg:px-8">
        <header className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
          <h1 className="bg-gradient-to-r from-[#0F172A] via-[#1e3a5f] to-brand-start bg-clip-text text-2xl font-black tracking-tight text-transparent md:text-[2rem] md:leading-tight">
            Pharmacy control room
          </h1>
        </header>

        <div className="grid grid-cols-1 gap-5 md:grid-cols-2 md:items-stretch md:gap-6">
          <section className="relative flex flex-col overflow-hidden rounded-2xl border border-slate-200/80 bg-gradient-to-br from-white via-white to-[#f0f7ff] p-4 shadow-[0_12px_48px_-20px_rgba(22,66,100,0.22)] ring-1 ring-brand-start/[0.08] md:p-5">
            <div className="pointer-events-none absolute -right-16 top-0 h-40 w-40 rounded-full bg-brand-start/[0.07] blur-3xl" />
            <div className="pointer-events-none absolute inset-x-0 top-0 h-1 bg-gradient-to-r from-transparent via-brand-start/60 to-transparent" />
            <h2 className="relative mb-3 flex items-center gap-2.5 text-sm font-black uppercase tracking-[0.12em] text-slate-800 md:text-base">
              <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-amber-400 to-orange-500 text-white shadow-lg shadow-amber-500/30">
                <Zap size={18} className="shrink-0" aria-hidden />
              </span>
              Quick actions
            </h2>
            <div className="relative flex flex-1 flex-col gap-2.5">
              {[
                { to: '/pharma/medicines', label: 'Medicines', Icon: Pill },
                { to: '/pharma/pos', label: 'POS', Icon: ShoppingCart },
                { to: '/pharma/purchases', label: 'Purchases', Icon: FileText },
                { to: '/pharma/alerts', label: 'Alerts', Icon: AlertCircle },
              ].map(({ to, label, Icon }) => (
                <button
                  key={to}
                  type="button"
                  onClick={() => navigate(to)}
                  className="group flex w-full items-center justify-between gap-3 rounded-xl border border-slate-200/70 bg-white/80 px-3 py-3.5 text-left text-sm font-bold text-slate-800 shadow-sm backdrop-blur-sm transition-all duration-200 hover:-translate-y-0.5 hover:border-brand-start/35 hover:bg-white hover:shadow-md hover:shadow-brand-start/15 md:text-base md:py-4"
                >
                  <span className="flex min-w-0 items-center gap-3">
                    <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-brand-gradient text-white shadow-md shadow-brand-start/35 ring-2 ring-white transition-transform duration-200 group-hover:scale-105 md:h-11 md:w-11">
                      <Icon size={20} strokeWidth={2.25} />
                    </span>
                    <span className="truncate transition-colors group-hover:text-brand-start">{label}</span>
                  </span>
                  <ArrowRight
                    size={22}
                    className="shrink-0 text-slate-400 transition-all duration-200 group-hover:translate-x-0.5 group-hover:text-brand-start"
                    aria-hidden
                  />
                </button>
              ))}
            </div>
          </section>

          <section className="relative flex flex-col overflow-hidden rounded-2xl border border-slate-200/80 bg-gradient-to-br from-white via-[#fffdfb] to-[#fff5f0] p-4 shadow-[0_12px_48px_-20px_rgba(180,83,9,0.12)] ring-1 ring-amber-900/[0.06] md:p-5">
            <div className="pointer-events-none absolute -left-12 bottom-0 h-36 w-36 rounded-full bg-orange-400/10 blur-3xl" />
            <div className="pointer-events-none absolute inset-x-0 top-0 h-1 bg-gradient-to-r from-transparent via-amber-500/50 to-transparent" />
            <div className="relative mb-3 flex flex-wrap items-center justify-between gap-2">
              <h2 className="text-sm font-black text-[#0F172A] md:text-base">Stock health</h2>
              <button
                type="button"
                onClick={() => navigate('/pharma/alerts')}
                className="rounded-xl bg-brand-gradient px-4 py-2 text-sm font-black text-white shadow-md shadow-brand-start/25 transition hover:opacity-95 hover:shadow-lg md:text-base"
              >
                All alerts
              </button>
            </div>
            <div className="relative grid flex-1 grid-cols-2 gap-2.5 sm:gap-3">
              {stockCards.map((card) => (
                <button
                  key={card.title}
                  type="button"
                  onClick={() => navigate(`/pharma/alerts?filter=${encodeURIComponent(card.alertFilter)}`)}
                  className={`group flex min-h-[120px] flex-col rounded-xl border-2 p-3 text-left shadow-md transition-all duration-200 hover:-translate-y-0.5 hover:shadow-lg focus:outline-none focus-visible:ring-2 focus-visible:ring-brand-start/40 sm:min-h-[128px] sm:p-3.5 md:min-h-0 ${card.cardBorder}`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <p className="min-w-0 text-[11px] font-black uppercase leading-tight tracking-wide text-slate-700 sm:text-xs md:text-sm">
                      {card.title}
                    </p>
                    <div
                      className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-lg shadow-inner transition-transform duration-200 group-hover:scale-110 sm:h-10 sm:w-10 ${card.iconBg}`}
                    >
                      <card.Icon size={20} strokeWidth={2.25} />
                    </div>
                  </div>
                  <p className="mt-2 bg-gradient-to-br from-[#0F172A] to-slate-600 bg-clip-text text-3xl font-black tabular-nums text-transparent sm:text-4xl md:text-[2.75rem]">
                    {card.value}
                  </p>
                  <p className="mt-2 line-clamp-2 text-xs font-bold leading-snug text-slate-600 sm:text-sm">{card.sub}</p>
                </button>
              ))}
            </div>
          </section>
        </div>

        <section className="relative overflow-hidden rounded-2xl border border-[#E2E8F0] bg-white/90 p-4 shadow-[0_8px_40px_-16px_rgba(15,23,42,0.12)] backdrop-blur-sm ring-1 ring-slate-900/[0.04] sm:p-5">
          <div className="pointer-events-none absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-brand-start/40 to-transparent" />
          <div className="mb-3 flex items-baseline justify-between gap-2 px-0.5">
            <h2 className="text-base font-black text-[#0F172A] md:text-lg">Overview</h2>
            <span className="rounded-md bg-slate-100 px-2 py-0.5 text-xs font-black uppercase tracking-wider text-slate-600">
              6 metrics
            </span>
          </div>
          <div className="grid grid-cols-2 gap-3 sm:gap-3.5 lg:grid-cols-3">
            {topCards.map((card) => (
              <div
                key={card.title}
                className="group relative flex min-h-0 flex-col overflow-hidden rounded-xl border border-slate-200/90 bg-gradient-to-b from-white to-slate-50/80 p-3.5 shadow-sm transition-all duration-200 hover:-translate-y-0.5 hover:border-brand-start/25 hover:shadow-lg hover:shadow-brand-start/10 sm:p-4"
              >
                <div className="absolute inset-x-0 top-0 h-0.5 scale-x-75 bg-gradient-to-r from-transparent via-brand-start to-transparent opacity-0 transition-opacity duration-200 group-hover:scale-x-100 group-hover:opacity-100" />
                <div className="flex items-start justify-between gap-2">
                  <p className="min-w-0 text-[10px] font-black uppercase leading-tight tracking-wide text-slate-500 sm:text-[11px]">
                    {card.title}
                  </p>
                  <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-brand-start/10 to-brand-end/5 text-brand-start ring-1 ring-brand-start/15 transition-transform duration-200 group-hover:scale-105">
                    <card.Icon size={17} strokeWidth={2.25} />
                  </div>
                </div>
                <p className="mt-2.5 break-words bg-gradient-to-r from-[#0F172A] to-slate-700 bg-clip-text text-lg font-black leading-none tabular-nums text-transparent sm:text-xl">
                  {card.value}
                </p>
                {Array.isArray(card.subLines) && card.subLines.length > 0 ? (
                  <div className="mt-2 space-y-1.5 text-[11px] font-semibold leading-snug text-slate-500 sm:text-xs">
                    {card.subLines.map((line, idx) => (
                      <p key={idx} className="line-clamp-3 border-l-2 border-brand-start/25 pl-2">
                        {line}
                      </p>
                    ))}
                  </div>
                ) : (
                  <p className="mt-2 line-clamp-3 text-[11px] font-semibold leading-snug text-slate-500 sm:text-xs">{card.sub ?? ''}</p>
                )}
              </div>
            ))}
          </div>
        </section>
      </div>
    </div>
  );
};

export default PharmaDashboardPage;
