import React, { useEffect, useRef, useState } from 'react';
import Chart from 'chart.js/auto';
import { Printer } from 'lucide-react';
import { getIpdAnalytics } from '../mockIpdStore';
import IpdKpiCards from '../components/IpdKpiCards';

const TEAL = '#137367';
const BLUE = '#3b82f6';

export default function IpdReportsPage() {
  const [analytics, setAnalytics] = useState(getIpdAnalytics());
  const lineRef = useRef(null);
  const pieRef = useRef(null);
  const barRef = useRef(null);
  const charts = useRef({});

  useEffect(() => {
    const refresh = () => setAnalytics(getIpdAnalytics());
    refresh();
    window.addEventListener('medoho-ipd-changed', refresh);
    return () => window.removeEventListener('medoho-ipd-changed', refresh);
  }, []);

  useEffect(() => {
    Object.values(charts.current).forEach((c) => c?.destroy());
    charts.current = {};

    if (lineRef.current) {
      charts.current.line = new Chart(lineRef.current, {
        type: 'line',
        data: {
          labels: analytics.last7Admissions.map((d) => d.label),
          datasets: [{
            data: analytics.last7Admissions.map((d) => d.count),
            borderColor: TEAL,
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
          scales: { y: { beginAtZero: true, ticks: { stepSize: 1 } } },
        },
      });
    }

    if (pieRef.current && analytics.deptWise.length) {
      charts.current.pie = new Chart(pieRef.current, {
        type: 'pie',
        data: {
          labels: analytics.deptWise.map((d) => d.name),
          datasets: [{
            data: analytics.deptWise.map((d) => d.count),
            backgroundColor: [TEAL, BLUE, '#f59e0b', '#8b5cf6'],
          }],
        },
        options: {
          responsive: true,
          maintainAspectRatio: false,
          plugins: { legend: { position: 'bottom' } },
        },
      });
    }

    if (barRef.current && analytics.activeDeptWise.length) {
      charts.current.bar = new Chart(barRef.current, {
        type: 'bar',
        data: {
          labels: analytics.activeDeptWise.map((d) => d.name),
          datasets: [{
            data: analytics.activeDeptWise.map((d) => d.count),
            backgroundColor: TEAL,
            borderRadius: 6,
          }],
        },
        options: {
          responsive: true,
          maintainAspectRatio: false,
          plugins: { legend: { display: false } },
          scales: { y: { beginAtZero: true, ticks: { stepSize: 1 } } },
        },
      });
    }

    return () => Object.values(charts.current).forEach((c) => c?.destroy());
  }, [analytics]);

  return (
    <div>
      <div className="flex flex-wrap items-start justify-between gap-4 mb-6">
        <div>
          <h2 className="text-2xl font-black text-slate-800">Reports & Analytics</h2>
          <p className="text-sm text-slate-500 mt-1">Hospital performance insights at a glance</p>
        </div>
        <button
          type="button"
          onClick={() => window.print()}
          className="flex items-center gap-2 px-4 py-2 rounded-xl border border-slate-200 bg-white text-sm font-bold text-slate-700 hover:bg-slate-50"
        >
          <Printer size={16} /> Export / Print
        </button>
      </div>

      <IpdKpiCards analytics={analytics} />

      <div className="grid lg:grid-cols-2 gap-4 mb-4">
        <div className="bg-white rounded-2xl border border-slate-200 p-5">
          <h3 className="text-sm font-black text-slate-800 mb-1">Admissions — Last 7 days</h3>
          <div className="h-52">
            <canvas ref={lineRef} />
          </div>
        </div>
        <div className="bg-white rounded-2xl border border-slate-200 p-5">
          <h3 className="text-sm font-black text-slate-800 mb-1">Department-wise Admissions</h3>
          <div className="h-52">
            <canvas ref={pieRef} />
          </div>
        </div>
      </div>

      <div className="bg-white rounded-2xl border border-slate-200 p-5">
        <h3 className="text-sm font-black text-slate-800 mb-1">Department Patient Count</h3>
        <div className="h-56">
          <canvas ref={barRef} />
        </div>
      </div>
    </div>
  );
}
