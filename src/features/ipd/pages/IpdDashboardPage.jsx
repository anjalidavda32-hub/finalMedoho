import React, { useEffect, useRef, useState } from 'react';
import Chart from 'chart.js/auto';
import { useNavigate } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';
import { getIpdAnalytics, getActiveAdmissions } from '../mockIpdStore';
import IpdKpiCards from '../components/IpdKpiCards';
import { formatIpdDate } from '../ipdUtils';

export default function IpdDashboardPage() {
  const navigate = useNavigate();
  const [analytics, setAnalytics] = useState(getIpdAnalytics());
  const [active, setActive] = useState(getActiveAdmissions());
  const lineRef = useRef(null);
  const lineChart = useRef(null);

  useEffect(() => {
    const refresh = () => {
      setAnalytics(getIpdAnalytics());
      setActive(getActiveAdmissions());
    };
    refresh();
    window.addEventListener('medoho-ipd-changed', refresh);
    return () => window.removeEventListener('medoho-ipd-changed', refresh);
  }, []);

  useEffect(() => {
    if (!lineRef.current) return undefined;
    lineChart.current?.destroy();
    lineChart.current = new Chart(lineRef.current, {
      type: 'line',
      data: {
        labels: analytics.last7Admissions.map((d) => d.label),
        datasets: [{
          label: 'Admissions',
          data: analytics.last7Admissions.map((d) => d.count),
          borderColor: '#137367',
          backgroundColor: 'rgba(19,115,103,0.1)',
          tension: 0.35,
          fill: true,
          pointRadius: 4,
        }],
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        plugins: { legend: { display: false } },
        scales: {
          y: { beginAtZero: true, ticks: { stepSize: 1 } },
        },
      },
    });
    return () => lineChart.current?.destroy();
  }, [analytics]);

  return (
    <div>
      <div className="mb-6">
        <h2 className="text-2xl font-black text-slate-800">IPD Dashboard</h2>
        <p className="text-sm text-slate-500 mt-1">Overview of inpatient operations</p>
      </div>

      <IpdKpiCards analytics={analytics} />

      <div className="grid lg:grid-cols-2 gap-4 mb-6">
        <div className="bg-white rounded-2xl border border-slate-200 p-5">
          <h3 className="text-sm font-black text-slate-800 mb-4">Admissions — Last 7 days</h3>
          <div className="h-48">
            <canvas ref={lineRef} />
          </div>
        </div>
        <div className="bg-white rounded-2xl border border-slate-200 p-5">
          <h3 className="text-sm font-black text-slate-800 mb-4">Currently Admitted</h3>
          <div className="space-y-2">
            {active.slice(0, 5).map((a) => (
              <button
                key={a.id}
                type="button"
                onClick={() => navigate(`/ipd/admissions/${a.id}`)}
                className="w-full flex items-center justify-between p-3 rounded-xl border border-slate-100 hover:bg-slate-50 text-left"
              >
                <div>
                  <p className="text-sm font-bold text-slate-800">{a.patientName}</p>
                  <p className="text-xs text-slate-500">{a.department} · {a.bedLabel}</p>
                </div>
                <span className="text-xs text-slate-400">{formatIpdDate(a.admittedAt)}</span>
              </button>
            ))}
            {!active.length && <p className="text-sm text-slate-400">No active admissions</p>}
          </div>
        </div>
      </div>

      <div className="grid sm:grid-cols-3 gap-3">
        {[
          { label: 'New Admission', path: '/ipd/admissions' },
          { label: 'Bed Management', path: '/ipd/beds' },
          { label: 'View Reports', path: '/ipd/reports' },
        ].map((item) => (
          <button
            key={item.path}
            type="button"
            onClick={() => navigate(item.path)}
            className="flex items-center justify-between bg-white border border-slate-200 rounded-xl px-4 py-3 text-sm font-bold text-brand-start hover:bg-brand-start/5"
          >
            {item.label}
            <ArrowRight size={16} />
          </button>
        ))}
      </div>
    </div>
  );
}
