import React, { useMemo, useState } from 'react';
import { useLabReports } from '../LabReportsContext';
import LabTestsListDropdown from './LabTestsListDropdown';

const statusClassMap = {
  requested: 'bg-amber-50 text-amber-700 border-amber-200',
  accepted: 'bg-brand-start/10 text-brand-start border-brand-start/20',
  sample_collected: 'bg-brand-end/15 text-brand-start border-brand-end/30',
  processing: 'bg-brand-end/10 text-brand-start border-brand-start/15',
  completed: 'bg-brand-end/20 text-brand-start border-brand-end/35'
};

const priorityClassMap = {
  Urgent: 'bg-rose-50 text-rose-700 border-rose-200',
  Normal: 'bg-brand-end/15 text-brand-start border-brand-start/20',
  Routine: 'bg-slate-50 text-slate-700 border-slate-200'
};

const formatSentTime = (value) => {
  if (!value) return '--';
  return new Date(value).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
};

function normalizeStatus(status) {
  const s = String(status || 'requested');
  if (s === 'Pending') return 'requested';
  if (s === 'Done') return 'completed';
  if (s === 'Rejected') return 'processing';
  return s;
}

const displayStatus = (status) =>
  normalizeStatus(status)
    .split('_')
    .map((v) => v.charAt(0).toUpperCase() + v.slice(1))
    .join(' ');

export default function LabReportsModule({
  title = 'Lab Reports',
  compact = false,
  patientId = '',
  hideCompleted = false,
  initialVisibleCount = 0,
  allowToggleCompleted = false
}) {
  const { requestsToday, pendingCount, recentRequestIds } = useLabReports();
  const [showAll, setShowAll] = useState(false);
  const [showCompleted, setShowCompleted] = useState(false);
  const filtered = patientId
    ? requestsToday.filter((item) => String(item.patientId) === String(patientId))
    : requestsToday;
  const hideCompletedEffective = hideCompleted && !showCompleted;
  const statusFiltered = hideCompletedEffective
    ? filtered.filter((item) => normalizeStatus(item.status) !== 'completed')
    : filtered;
  const completedCount = filtered.filter((item) => normalizeStatus(item.status) === 'completed').length;
  const visible = useMemo(() => {
    if (!initialVisibleCount || showAll) return statusFiltered;
    return statusFiltered.slice(0, initialVisibleCount);
  }, [statusFiltered, initialVisibleCount, showAll]);
  const remainingCount = Math.max(0, statusFiltered.length - visible.length);
  const filteredPendingCount = patientId
    ? statusFiltered.filter((item) => normalizeStatus(item.status) === 'requested').length
    : pendingCount;

  return (
    <div className="bg-white border border-[#E2E8F0] rounded-2xl shadow-sm">
      <div className="px-4 py-3 border-b border-[#E2E8F0] flex items-center justify-between">
        <h3 className="text-sm font-black text-[#1E293B]">{title}</h3>
        <div className="flex items-center gap-2">
          {allowToggleCompleted && completedCount > 0 && (
            <button
              type="button"
              onClick={() => setShowCompleted((v) => !v)}
              className={`px-2.5 py-1 rounded-full text-[10px] font-black uppercase tracking-widest border ${
                hideCompletedEffective ? 'bg-slate-50 text-slate-600 border-slate-200' : 'bg-brand-end/15 text-brand-start border-brand-start/25'
              }`}
            >
              {hideCompletedEffective ? 'Show completed' : 'Hide completed'}
            </button>
          )}
          <span className="px-2.5 py-1 rounded-full text-[10px] font-black uppercase tracking-widest bg-brand-start/10 text-brand-start border border-brand-start/20">
            {filteredPendingCount} pending
          </span>
        </div>
      </div>
      <div className={compact ? 'max-h-[420px] overflow-y-auto' : 'max-h-[560px] overflow-y-auto'}>
        {statusFiltered.length === 0 ? (
          <p className="px-4 py-8 text-sm text-slate-500 text-center">No lab requests sent today.</p>
        ) : (
          <div className="p-3 space-y-2.5">
            {visible.map((item) => (
              <div
                key={item.id}
                className={`rounded-xl border p-3 transition-all ${
                  recentRequestIds.includes(item.id)
                    ? 'border-brand-start/40 bg-brand-start/[0.06]'
                    : 'border-slate-200 bg-slate-50/50'
                }`}
              >
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <p className="text-sm font-black text-[#1E293B]">
                      {item.patientName} <span className="text-[#64748B] font-bold">({item.age || '--'}/{item.gender || '--'})</span>
                    </p>
                    <div className="mt-0.5">
                      <LabTestsListDropdown
                        tests={item.requestedTests || item.tests || []}
                        singleClassName="text-xs font-semibold text-[#64748B]"
                        compact
                      />
                    </div>
                  </div>
                  <p className="text-[11px] font-bold text-slate-500">{formatSentTime(item.sentAt)}</p>
                </div>
                <div className="mt-2 flex items-center gap-2">
                  {(() => {
                    const ns = normalizeStatus(item.status);
                    return (
                      <span className={`px-2 py-0.5 rounded-full text-[10px] font-black border ${statusClassMap[ns] || statusClassMap.requested}`}>
                        {displayStatus(ns)}
                      </span>
                    );
                  })()}
                  <span className={`px-2 py-0.5 rounded-full text-[10px] font-black border ${priorityClassMap[item.priority] || priorityClassMap.Normal}`}>
                    {item.priority}
                  </span>
                </div>
              </div>
            ))}
            {remainingCount > 0 && (
              <button
                type="button"
                onClick={() => setShowAll(true)}
                className="w-full py-3 mt-1 border-2 border-dashed border-slate-200 rounded-xl text-[10px] font-black text-[#64748B] uppercase tracking-[0.15em] hover:border-brand-start hover:text-brand-start hover:bg-brand-start/5 transition-all"
              >
                View {remainingCount} more report{remainingCount > 1 ? 's' : ''}
              </button>
            )}
            {showAll && initialVisibleCount > 0 && statusFiltered.length > initialVisibleCount && (
              <button
                type="button"
                onClick={() => setShowAll(false)}
                className="w-full py-3 mt-1 border border-slate-200 rounded-xl text-[10px] font-black text-slate-500 uppercase tracking-[0.15em] hover:bg-slate-50 transition-all"
              >
                Show less
              </button>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
