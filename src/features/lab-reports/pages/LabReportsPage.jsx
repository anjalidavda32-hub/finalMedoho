import React from 'react';
import LabReportsModule from '../components/LabReportsModule';

export default function LabReportsPage() {
  return (
    <div className="space-y-5 max-w-[1280px]">
      <div>
        <p className="text-[11px] font-black text-brand-start uppercase tracking-[0.16em]">Diagnostics</p>
        <h1 className="text-[40px] leading-[1.02] font-black text-slate-900 tracking-tight mt-1">Reports</h1>
        <p className="text-sm text-slate-600 font-semibold mt-1">Track reports across the lab lifecycle.</p>
      </div>

      <LabReportsModule
        title="Lab Test Reports"
        compact={false}
        hideCompleted={false}
        initialVisibleCount={8}
        allowToggleCompleted
      />
    </div>
  );
}

