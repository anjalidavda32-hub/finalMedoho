import React, { useMemo, useState } from 'react';
import { AlertTriangle, ClipboardCheck, CheckCheck, Siren, Clock3, TrendingUp } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { useLabDerivedData } from '../useLabDerivedData';
import LabTestsListDropdown from '../components/LabTestsListDropdown';

export default function LabDashboardPage() {
  const navigate = useNavigate();
  const { orders, counts, weekCounts, avgTatHours } = useLabDerivedData();
  const [period, setPeriod] = useState('weekly'); // weekly | monthly | yearly

  const parseOrderTime = (o) => {
    const raw = o.sentAt || o.createdAt || o.completedAt || o.updatedAt;
    const d = raw ? new Date(raw) : null;
    return d && !Number.isNaN(d.getTime()) ? d : null;
  };

  const periodData = useMemo(() => {
    const now = new Date();
    const scoped = orders.filter((o) => {
      const d = parseOrderTime(o);
      if (!d) return period === 'yearly'; // keep unknown dates in yearly only
      if (period === 'weekly') {
        const diff = (now - d) / (1000 * 60 * 60 * 24);
        return diff >= 0 && diff <= 6.99;
      }
      if (period === 'monthly') {
        return d.getFullYear() === now.getFullYear() && d.getMonth() === now.getMonth();
      }
      return d.getFullYear() === now.getFullYear();
    });

    const scopedCounts = {
      requested: 0,
      accepted: 0,
      reportReady: 0
    };
    scoped.forEach((o) => {
      if (o.status === 'requested') scopedCounts.requested += 1;
      if (o.status === 'accepted') scopedCounts.accepted += 1;
      if (o.status === 'completed') scopedCounts.reportReady += 1;
    });

    if (period === 'weekly') {
      return {
        orders: scoped,
        counts: scopedCounts,
        bars: weekCounts,
        trendTitle: 'Orders this week',
        trendSubtitle: 'Daily volume trend'
      };
    }

    if (period === 'monthly') {
      const labels = ['W1', 'W2', 'W3', 'W4', 'W5'];
      const values = [0, 0, 0, 0, 0];
      scoped.forEach((o) => {
        const d = parseOrderTime(o);
        if (!d) return;
        const idx = Math.min(4, Math.floor((d.getDate() - 1) / 7));
        values[idx] += 1;
      });
      return {
        orders: scoped,
        counts: scopedCounts,
        bars: labels.map((label, i) => ({ label, value: values[i] })),
        trendTitle: 'Orders this month',
        trendSubtitle: 'Weekly volume trend'
      };
    }

    const labels = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
    const values = Array.from({ length: 12 }, () => 0);
    scoped.forEach((o) => {
      const d = parseOrderTime(o);
      if (!d) return;
      values[d.getMonth()] += 1;
    });
    return {
      orders: scoped,
      counts: scopedCounts,
      bars: labels.map((label, i) => ({ label, value: values[i] })),
      trendTitle: 'Orders this year',
      trendSubtitle: 'Monthly volume trend'
    };
  }, [orders, period, weekCounts]);

  const openCritical = periodData.orders.filter((o) => o.isCritical).length;
  const recent = periodData.orders.slice(0, 6);
  const maxWeek = Math.max(1, ...periodData.bars.map((w) => w.value));
  const reportReadyInPeriod = periodData.counts.reportReady;
  const avgTatInPeriod = useMemo(() => {
    const rows = periodData.orders
      .filter((o) => o.completedAt && o.sentAt)
      .map((o) => {
        const start = new Date(o.sentAt).getTime();
        const end = new Date(o.completedAt).getTime();
        const diffMs = end - start;
        return diffMs > 0 ? diffMs / (1000 * 60 * 60) : null;
      })
      .filter((v) => Number.isFinite(v));
    if (!rows.length) return 0;
    return rows.reduce((a, b) => a + b, 0) / rows.length;
  }, [periodData.orders]);

  const statCards = [
    { label: 'Requested', value: periodData.counts.requested, icon: ClipboardCheck, iconBg: 'bg-amber-50 text-amber-600' },
    { label: 'Accepted', value: periodData.counts.accepted, icon: CheckCheck, iconBg: 'bg-brand-start/12 text-brand-start' },
    { label: 'Completed', value: periodData.counts.reportReady, icon: ClipboardCheck, iconBg: 'bg-brand-end/20 text-brand-start' },
    { label: 'Critical (Open)', value: openCritical, icon: Siren, iconBg: 'bg-rose-50 text-rose-600' }
  ];

  return (
    <div className="space-y-5 max-w-[1280px]">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <h1 className="text-[44px] leading-[1.02] font-black text-slate-900 tracking-tight">Hello, Dr.</h1>
        </div>
        <div className="inline-flex self-start rounded-2xl border border-[#E2E8F0] bg-white p-1 shadow-sm">
          {[
            ['weekly', 'Weekly'],
            ['monthly', 'Monthly'],
            ['yearly', 'Yearly']
          ].map(([id, label]) => (
            <button
              key={id}
              type="button"
              onClick={() => setPeriod(id)}
              className={`px-4 py-1.5 rounded-xl text-xs font-black transition-all ${period === id ? 'btn-brand text-white shadow-lg shadow-brand-start/25 border-0' : 'text-[#64748B] hover:bg-slate-50 hover:text-brand-start'}`}
            >
              {label}
            </button>
          ))}
        </div>
      </div>

      <div className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 flex items-center justify-between gap-3">
        <div className="flex items-start gap-3">
          <AlertTriangle size={18} className="text-rose-600 mt-0.5" />
          <div>
            <p className="text-sm font-black text-rose-700">{openCritical} unacknowledged critical alerts</p>
            <p className="text-sm text-rose-500 font-semibold">Critical alerts are raised when any lab test is marked critical.</p>
          </div>
        </div>
        <button
          onClick={() => {
            const target = periodData.orders.find((o) => o.isCritical) || periodData.orders[0];
            if (target?.id) navigate(`/lab/orders/${target.id}`);
          }}
          className="px-4 py-2 rounded-lg bg-rose-600 text-white text-xs font-black"
        >
          Review Now
        </button>
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        {statCards.map((card) => (
          <div key={card.label} className="bg-white rounded-xl border border-slate-200 p-4 min-h-[98px]">
            <div className="flex items-start justify-between">
              <p className="text-[10px] uppercase tracking-widest font-black text-slate-500">{card.label}</p>
              <div className={`w-8 h-8 rounded-lg flex items-center justify-center ${card.iconBg}`}>
                <card.icon size={15} />
              </div>
            </div>
            <p className="text-[42px] leading-none font-black text-slate-900 mt-2">{card.value}</p>
          </div>
        ))}
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-[minmax(0,1fr)_360px] gap-4">
        <div className="bg-white rounded-xl border border-slate-200">
          <div className="px-4 py-3 border-b border-slate-100 flex items-center justify-between">
            <div>
              <h3 className="text-[28px] leading-none font-black text-slate-900">Recent orders</h3>
                <p className="text-sm text-slate-500 font-semibold mt-1">Latest activity ({period})</p>
            </div>
            <button onClick={() => navigate('/lab/incoming-requests')} className="text-sm font-black text-brand-start hover:opacity-90 transition-opacity">See all →</button>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full min-w-[760px]">
              <thead>
                <tr className="text-left">
                  <th className="px-4 py-2 text-[10px] font-black text-slate-500 uppercase">Patient</th>
                  <th className="px-4 py-2 text-[10px] font-black text-slate-500 uppercase">Tests</th>
                  <th className="px-4 py-2 text-[10px] font-black text-slate-500 uppercase">Status</th>
                  <th className="px-4 py-2 text-[10px] font-black text-slate-500 uppercase">Action</th>
                </tr>
              </thead>
              <tbody>
                {recent.map((r) => (
                  <tr key={r.id} className="border-t border-slate-100">
                    <td className="px-4 py-2.5 align-top">
                      <p className="text-sm font-black text-slate-900 leading-snug">
                        {r.patientName}
                        <span className="font-semibold text-slate-600"> · Patient ID </span>
                        <span className="font-bold text-slate-800">{r.patientId || '—'}</span>
                      </p>
                      <p className="text-[11px] text-slate-600 mt-1 font-mono font-bold text-slate-800 leading-snug break-all">
                        {r.invoiceNumber || '—'}
                      </p>
                    </td>
                    <td className="px-4 py-2.5 align-top">
                      <LabTestsListDropdown tests={r.tests} />
                    </td>
                    <td className="px-4 py-2.5 text-sm">
                      <span className="px-2 py-0.5 rounded-full border border-amber-200 bg-amber-50 text-amber-700 font-bold">
                        {r.statusLabel}
                      </span>
                    </td>
                    <td className="px-4 py-2.5">
                      <button onClick={() => navigate(`/lab/orders/${r.id}`)} className="text-sm font-bold text-brand-start hover:opacity-90 transition-opacity">Open →</button>
                    </td>
                  </tr>
                ))}
                {recent.length === 0 && (
                  <tr>
                    <td colSpan={4} className="px-4 py-6 text-center text-sm text-slate-400 font-semibold">No orders in selected period.</td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>

        <div className="space-y-4">
          <div className="bg-white rounded-xl border border-slate-200 p-4">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-[28px] leading-none font-black text-slate-900">Turnaround time</h3>
              </div>
              <div className="w-8 h-8 rounded-lg bg-brand-end/20 text-brand-start flex items-center justify-center">
                <Clock3 size={15} />
              </div>
            </div>
            <p className="text-[56px] leading-none font-black text-slate-900 mt-4">{Math.round(avgTatInPeriod || avgTatHours)}<span className="text-2xl ml-1">h</span></p>
            <p className="text-sm text-slate-500 font-semibold mt-2">{reportReadyInPeriod} reports completed in {period}</p>
          </div>

          <div className="bg-white rounded-xl border border-slate-200 p-4">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-[28px] leading-none font-black text-slate-900">{periodData.trendTitle}</h3>
                <p className="text-sm text-slate-500 font-semibold mt-1">{periodData.trendSubtitle}</p>
              </div>
              <TrendingUp size={16} className="text-slate-400" />
            </div>
            <div className="h-[150px] mt-5 flex items-end gap-2">
              {periodData.bars.map((w) => (
                <div key={w.label} className="flex-1 min-w-0">
                  <div className="w-full rounded-t-md bg-brand-start/90" style={{ height: `${Math.max(4, (w.value / maxWeek) * 110)}px` }} />
                  <p className="text-[11px] text-slate-400 font-bold text-center mt-1">{w.label}</p>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
