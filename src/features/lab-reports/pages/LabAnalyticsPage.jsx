import React from 'react';
import { useLabDerivedData } from '../useLabDerivedData';

export default function LabAnalyticsPage() {
  const { orders, counts, weekCounts, topTests, avgTatHours } = useLabDerivedData();
  const max = Math.max(1, ...weekCounts.map((w) => w.value));
  const lastUpdated = new Date().toLocaleString();

  return (
    <div className="space-y-4">
      <p className="text-[11px] font-black text-brand-start uppercase tracking-[0.16em]">Analytics</p>
      <h1 className="text-4xl font-black text-slate-900 tracking-tight">Lab Analytics</h1>
      <p className="text-sm text-slate-600 font-semibold">Operational performance at a glance.</p>
      <p className="text-xs text-slate-400 font-semibold">Last updated: {lastUpdated}</p>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        {[
          ['Total Orders', orders.length],
          ['Completed', counts.reportReady],
          ['Avg TAT', `${Math.round(avgTatHours)}h`],
          ['Critical (Open)', orders.filter((o) => o.priority === 'urgent').length]
        ].map(([label, value]) => (
          <div key={label} className="bg-white rounded-xl border border-slate-200 p-4">
            <p className="text-[10px] uppercase tracking-widest font-black text-slate-500">{label}</p>
            <p className="text-4xl font-black mt-1">{value}</p>
          </div>
        ))}
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-2 gap-4">
        <div className="bg-white rounded-xl border border-slate-200 p-4">
          <h3 className="text-lg font-black text-slate-900">Weekly order volume</h3>
          <p className="text-xs text-slate-500 mb-3">Last 7 days</p>
          {orders.length === 0 ? (
            <div className="h-52 flex items-center justify-center text-sm text-slate-400">No orders yet to display trend.</div>
          ) : (
          <div className="h-52 flex items-end gap-3">
            {weekCounts.map((w) => (
              <div key={w.label} className="flex-1 text-center" title={`${w.label}: ${w.value} orders`}>
                <div className="w-full bg-brand-start rounded-t-md" style={{ height: `${(w.value / max) * 160}px` }} />
                <p className="mt-2 text-xs text-slate-500 font-bold">{w.label}</p>
              </div>
            ))}
          </div>
          )}
        </div>
        <div className="bg-white rounded-xl border border-slate-200 p-4">
          <h3 className="text-lg font-black text-slate-900">Status distribution</h3>
          <p className="text-xs text-slate-500 mb-3">Orders by workflow stage</p>
          <div className="space-y-2">
            {[
              ['Requested', counts.requested],
              ['Accepted', counts.accepted],
              ['Sample Collected', counts.sampleCollected],
              ['Processing', counts.processing],
              ['Completed', counts.reportReady],
              ['Reviewed', counts.reviewed]
            ].map(([k, v]) => (
              <div key={k} className="flex items-center justify-between text-sm" title={`${k}: ${v}`}>
                <span className="font-semibold text-slate-700">{k}</span>
                <span className="font-black text-slate-900">{v}</span>
              </div>
            ))}
          </div>
        </div>
      </div>

      <div className="bg-white rounded-xl border border-slate-200 p-4">
        <h3 className="text-lg font-black text-slate-900">Most ordered tests</h3>
        <p className="text-xs text-slate-500 mb-3">All-time</p>
        {topTests.length === 0 ? (
          <p className="text-sm text-slate-400">No test order data available yet.</p>
        ) : (
        <div className="space-y-2">
          {topTests.map((t) => (
            <div key={t.name}>
              <div className="flex justify-between text-sm"><span className="text-slate-700">{t.name}</span><span className="font-black">{t.count}</span></div>
              <div className="h-2 bg-slate-100 rounded mt-1"><div className="h-2 bg-brand-start rounded" style={{ width: `${Math.min(100, t.count * 20)}%` }} /></div>
            </div>
          ))}
        </div>
        )}
      </div>
    </div>
  );
}
