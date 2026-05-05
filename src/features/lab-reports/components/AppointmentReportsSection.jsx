import React, { useEffect, useMemo, useState } from 'react';
import { Check } from 'lucide-react';
import { useLabReports } from '../LabReportsContext';
import { getLabCatalogEventName, getLabRequestTestOptions } from '../testCatalogStore';

const reportStatusClassMap = {
  completed: 'bg-brand-end/20 text-brand-start border-brand-end/35',
  processing: 'bg-brand-end/10 text-brand-start border-brand-start/15',
  sample_collected: 'bg-brand-end/15 text-brand-start border-brand-end/30',
  accepted: 'bg-brand-start/10 text-brand-start border-brand-start/20',
  requested: 'bg-amber-50 text-amber-800 border-amber-200'
};

const priorityClassMap = {
  Urgent: 'bg-rose-50 text-rose-700 border-rose-200',
  Normal: 'bg-brand-end/15 text-brand-start border-brand-start/20',
  Routine: 'bg-slate-50 text-slate-700 border-slate-200'
};
const displayReportStatus = (status) => String(status || 'requested')
  .split('_')
  .map((v) => v.charAt(0).toUpperCase() + v.slice(1))
  .join(' ');

export default function AppointmentReportsSection({ appointment, requestFormOpen, onRequestFormOpenChange }) {
  const { reportsByPatient, fetchPatientReports, createRequest } = useLabReports();
  const [internalShowForm, setInternalShowForm] = useState(false);
  const controlled = typeof onRequestFormOpenChange === 'function';
  const showForm = controlled ? Boolean(requestFormOpen) : internalShowForm;
  const setShowForm = (next) => {
    if (controlled) {
      const value = typeof next === 'function' ? next(Boolean(requestFormOpen)) : Boolean(next);
      onRequestFormOpenChange(value);
    } else {
      setInternalShowForm(next);
    }
  };
  const [selectedTests, setSelectedTests] = useState([]);
  const [customTest, setCustomTest] = useState('');
  const [priority, setPriority] = useState('Normal');
  const [note, setNote] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState(false);
  const [allTests, setAllTests] = useState(() => getLabRequestTestOptions());
  const [fieldErrors, setFieldErrors] = useState({ tests: '', custom: '' });

  const patientId = appointment.patientId || appointment.id;
  const reports = reportsByPatient[patientId] || [];

  const apptKey = useMemo(
    () => String(appointment.appointmentRowId ?? appointment.appointmentId ?? appointment.id ?? '').trim(),
    [appointment.appointmentRowId, appointment.appointmentId, appointment.id]
  );

  const patientHasAnchoredReports = useMemo(
    () =>
      reports.some((r) => {
        const a = String(r?.appointmentRowId ?? r?.appointmentId ?? '').trim();
        return a.length > 0;
      }),
    [reports]
  );

  const appointmentReports = useMemo(() => {
    if (!apptKey.length) return reports;
    const scoped = reports.filter(
      (r) => String(r?.appointmentRowId ?? r?.appointmentId ?? '').trim() === apptKey
    );
    if (!patientHasAnchoredReports && scoped.length === 0 && reports.length > 0) return reports;
    return scoped;
  }, [reports, apptKey, patientHasAnchoredReports]);

  const { committedTestNames, committedSet } = useMemo(() => {
    const seen = new Set();
    const names = [];
    reports.forEach((r) => {
      const rowAppt = String(r?.appointmentRowId ?? r?.appointmentId ?? '').trim();
      if (!r?.testName) return;
      if (apptKey && rowAppt !== apptKey) return;
      const t = String(r.testName).trim();
      if (!t.length || seen.has(t)) return;
      seen.add(t);
      names.push(t);
    });
    return { committedTestNames: names, committedSet: seen };
  }, [reports, apptKey]);

  const availableTests = useMemo(() => {
    const dept = String(appointment.department || '').toLowerCase();
    if (dept.includes('diab')) return ['Blood Sugar (FBS / PPBS)', 'HbA1c', 'Lipid Profile', ...allTests];
    if (dept.includes('thy')) return ['Thyroid (TSH, T3, T4)', ...allTests];
    return allTests;
  }, [appointment.department, allTests]);

  const choiceOrder = useMemo(() => {
    const seen = new Set();
    const out = [];
    committedTestNames.forEach((t) => {
      if (!seen.has(t)) {
        seen.add(t);
        out.push(t);
      }
    });
    availableTests.forEach((t) => {
      if (!seen.has(t)) {
        seen.add(t);
        out.push(t);
      }
    });
    return out;
  }, [committedTestNames, availableTests]);

  useEffect(() => {
    const syncTests = () => setAllTests(getLabRequestTestOptions());
    window.addEventListener(getLabCatalogEventName(), syncTests);
    return () => window.removeEventListener(getLabCatalogEventName(), syncTests);
  }, []);

  useEffect(() => {
    fetchPatientReports(patientId).catch(() => undefined);
  }, [fetchPatientReports, patientId]);

  useEffect(() => {
    if (!showForm || !patientId) return;
    fetchPatientReports(patientId).catch(() => undefined);
  }, [showForm, patientId, fetchPatientReports]);

  const onToggleForm = () => {
    setShowForm((prev) => !prev);
    setError('');
  };

  const toggleTest = (testName) => {
    setSelectedTests((prev) => {
      if (prev.includes(testName)) return prev.filter((v) => v !== testName);
      return [...prev, testName];
    });
  };

  const onSubmit = async (e) => {
    e.preventDefault();
    const nextErrors = { tests: '', custom: '' };
    const customTrim = customTest.trim();
    const newSelections = selectedTests.filter((t) => !committedSet.has(t));
    const customAdds =
      customTrim.length >= 3 && !committedSet.has(customTrim) ? [customTrim] : [];

    if (customTrim.length > 0 && customTrim.length < 3) {
      nextErrors.custom = 'Custom test name must be at least 3 characters.';
      setFieldErrors(nextErrors);
      return;
    }
    if (customTrim.length >= 3 && committedSet.has(customTrim)) {
      nextErrors.custom = 'This custom test is already requested for this visit.';
      setFieldErrors(nextErrors);
      return;
    }

    const finalTests = Array.from(new Set([...newSelections, ...customAdds]));
    if (finalTests.length === 0) {
      nextErrors.tests = committedSet.size
        ? 'Choose a test that is not already requested, or add a new custom name.'
        : 'Select at least one test';
      setFieldErrors(nextErrors);
      return;
    }
    setFieldErrors({ tests: '', custom: '' });
    setLoading(true);
    setError('');
    try {
      await createRequest({
        appointmentRowId: appointment.appointmentRowId || appointment.id,
        patient: appointment,
        requestedTests: finalTests,
        priority,
        note
      });
      setSuccess(true);
      setSelectedTests([]);
      setCustomTest('');
      setPriority('Normal');
      setNote('');
      window.setTimeout(() => {
        setShowForm(false);
        setSuccess(false);
      }, 700);
    } catch (err) {
      setError(err.message || 'Failed to send request');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="mt-4 rounded-xl border border-slate-200 bg-slate-50/70 p-3 sm:p-4">
      <div className={`flex items-center mb-3 ${controlled ? '' : 'justify-between'}`}>
        <p className="text-xs font-black uppercase tracking-widest text-slate-600">Reports</p>
        {!controlled && (
          <button
            type="button"
            onClick={onToggleForm}
            className="text-xs font-black px-3 py-1.5 rounded-lg border border-blue-200 text-blue-700 bg-blue-50 hover:bg-blue-100 transition-colors"
          >
            + Request new report
          </button>
        )}
      </div>

      <div className="space-y-2">
        {appointmentReports.length === 0 ? (
          <p className="text-sm text-slate-500">No reports yet for this appointment.</p>
        ) : (
          appointmentReports.map((rep) => (
              <div
                key={rep.id}
                className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-slate-200 bg-white px-3 py-2"
              >
                <p className="text-sm font-semibold text-slate-700">{rep.testName}</p>
                <div className="flex items-center gap-2 shrink-0">
                  <span
                    className={`px-2 py-0.5 rounded-full text-[10px] font-black border ${reportStatusClassMap[rep.status] || reportStatusClassMap.requested}`}
                  >
                    {displayReportStatus(rep.status)}
                  </span>
                </div>
              </div>
            ))
        )}
      </div>

      {showForm && (
        <form onSubmit={onSubmit} className="mt-4 space-y-3 border-t border-slate-200 pt-4">
          <div>
            <p className="text-xs font-black text-slate-600 uppercase tracking-widest mb-2">Test Types</p>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              {choiceOrder.map((test) => {
                const committed = committedSet.has(test);
                return (
                  <label
                    key={test}
                    className={`flex items-center gap-2 text-sm font-semibold ${committed ? 'text-brand-start' : 'text-slate-700'}`}
                  >
                    {committed ? (
                      <span
                        className="inline-flex h-4 w-4 shrink-0 items-center justify-center rounded border border-brand-start bg-brand-start/10 text-brand-start"
                        aria-label="Already requested"
                        title="Already requested"
                      >
                        <Check size={11} strokeWidth={3} />
                      </span>
                    ) : (
                      <input
                        type="checkbox"
                        checked={selectedTests.includes(test)}
                        onChange={() => toggleTest(test)}
                      />
                    )}
                    {test}
                  </label>
                );
              })}
            </div>
            {fieldErrors.tests && <p className="text-xs font-bold text-rose-600 mt-1">{fieldErrors.tests}</p>}
            <input
              value={customTest}
              onChange={(e) => setCustomTest(e.target.value)}
              placeholder="Custom test name"
              className="mt-2 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm"
            />
            {fieldErrors.custom && <p className="text-xs font-bold text-rose-600 mt-1">{fieldErrors.custom}</p>}
          </div>

          <div>
            <p className="text-xs font-black text-slate-600 uppercase tracking-widest mb-2">Priority</p>
            <div className="flex items-center gap-2">
              {['Urgent', 'Normal', 'Routine'].map((p) => (
                <button
                  key={p}
                  type="button"
                  onClick={() => setPriority(p)}
                  className={`px-3 py-1 rounded-full text-xs font-black border ${priority === p ? priorityClassMap[p] : 'bg-white border-slate-200 text-slate-600'}`}
                >
                  {p}
                </button>
              ))}
            </div>
          </div>

          <div>
            <textarea
              rows={3}
              value={note}
              onChange={(e) => setNote(e.target.value)}
              placeholder="Special instructions for the lab..."
              className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm"
            />
          </div>

          {error && <p className="text-xs font-bold text-rose-600">{error}</p>}
          {success && <p className="text-xs font-bold text-brand-start">Sent!</p>}

          <button
            type="submit"
            disabled={loading}
            className="px-4 py-2 rounded-lg bg-blue-600 text-white text-xs font-black uppercase tracking-widest disabled:opacity-50"
          >
            {loading ? 'Sending...' : 'Send to lab'}
          </button>
        </form>
      )}
    </div>
  );
}
