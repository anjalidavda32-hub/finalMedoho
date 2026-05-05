import { useMemo } from 'react';
import { getPatientList } from '../patients/mockPatientStore';
import { useLabReports, normalizeUploadedReports } from './LabReportsContext';
import { toIsoDateForLabInvoice, buildLabGroupedInvoiceId } from './labInvoiceId';

const statusCycle = ['requested', 'accepted', 'sample_collected', 'processing', 'completed'];

function hashToIndex(value, mod) {
  const s = String(value || '');
  let h = 0;
  for (let i = 0; i < s.length; i += 1) h = (h * 31 + s.charCodeAt(i)) >>> 0;
  return h % mod;
}

function priorityToLower(priority) {
  const p = String(priority || 'Normal').toLowerCase();
  if (p === 'urgent' || p === 'routine' || p === 'normal') return p;
  return 'normal';
}

/** ordered + deduped names from request + individual lab line items */
function mergeOrderTestNames(requestedTests, labTests) {
  const out = [];
  const seen = new Set();
  const push = (v) => {
    const s = String(v || '').trim();
    if (!s || seen.has(s)) return;
    seen.add(s);
    out.push(s);
  };
  (Array.isArray(requestedTests) ? requestedTests : []).forEach(push);
  (Array.isArray(labTests) ? labTests : []).forEach((t) => push(t?.testName || t?.name));
  return out;
}

export function useLabDerivedData() {
  const { requestsToday } = useLabReports();

  return useMemo(() => {
    const toLabel = (status) => String(status || 'requested')
      .split('_')
      .map((s) => s.charAt(0).toUpperCase() + s.slice(1))
      .join(' ');

    const mapStatus = (item) => {
      if (item.workflowStatus) return String(item.workflowStatus).toLowerCase();
      if (item.status === 'Done') return 'completed';
      if (item.status === 'Pending') return 'requested';
      if (item.status && statusCycle.includes(item.status)) return item.status;
      const idx = hashToIndex(item.id, statusCycle.length);
      return statusCycle[idx];
    };

    const patientById = new Map((getPatientList() || []).map((p) => [p.id, p]));

    const mappedRows = requestsToday.map((item) => {
      const status = mapStatus(item);
      const uploadsForOrder = normalizeUploadedReports(item);
      const patient = item.patientId ? patientById.get(item.patientId) : null;
      const age =
        item.age != null && String(item.age).trim() !== ''
          ? item.age
          : patient?.age != null
            ? patient.age
            : null;
      const gender =
        item.gender != null && String(item.gender).trim() !== ''
          ? item.gender
          : patient?.gender != null
            ? patient.gender
            : null;
      return {
        id: item.id,
        appointmentId: item.appointmentId || item.appointmentRowId || '',
        patientName: item.patientName,
        patientId: item.patientId,
        age,
        gender,
        doctorName: item.doctorName || 'Dr. Arjun Sharma',
        tests: mergeOrderTestNames(item.requestedTests, item.labTests),
        priority: priorityToLower(item.priority),
        status,
        statusLabel: toLabel(status),
        sentAt: item.sentAt,
        createdAt: item.createdAt || null,
        updatedAt: item.updatedAt || null,
        /** Pass-through if API sends; used with billing invoice bucket */
        date: item.date || item.orderDate || null,
        note: item.note || '',
        resultParameters: Array.isArray(item.resultParameters) ? item.resultParameters : [],
        resultParameterSections: Array.isArray(item.resultParameterSections) ? item.resultParameterSections : [],
        reportNote: item.reportNote || '',
        reportGeneratedAt: item.reportGeneratedAt || null,
        isCritical: Boolean(item.isCritical),
        labTests: Array.isArray(item.labTests) ? item.labTests : [],
        uploadedReport: item.uploadedReport || uploadsForOrder.at(-1) || null,
        uploadedReports: uploadsForOrder,
        completedAt: item.completedAt || null
      };
    });

    /** Match Lab Billing auto-invoice ids (patient + bucket date). */
    const invoiceNumberByPidDateKey = new Map();
    mappedRows.forEach((o, idx) => {
      const pid = String(o.patientId || o.patientName || `UNK-${idx}`);
      const dt = toIsoDateForLabInvoice(o.date || o.createdAt || o.sentAt);
      const key = `${pid}__${dt}`;
      if (!invoiceNumberByPidDateKey.has(key)) {
        invoiceNumberByPidDateKey.set(key, buildLabGroupedInvoiceId(key, dt));
      }
    });

    const orders = mappedRows.map((o, idx) => {
      const pid = String(o.patientId || o.patientName || `UNK-${idx}`);
      const dt = toIsoDateForLabInvoice(o.date || o.createdAt || o.sentAt);
      const key = `${pid}__${dt}`;
      return {
        ...o,
        invoiceNumber: invoiceNumberByPidDateKey.get(key) || null
      };
    });

    const counts = {
      requested: 0,
      accepted: 0,
      sampleCollected: 0,
      processing: 0,
      reportReady: 0,
      reviewed: 0
    };

    orders.forEach((o) => {
      if (o.status === 'requested') counts.requested += 1;
      if (o.status === 'accepted') counts.accepted += 1;
      if (o.status === 'sample_collected') counts.sampleCollected += 1;
      if (o.status === 'processing') counts.processing += 1;
      if (o.status === 'completed') counts.reportReady += 1;
    });

    const today = new Date();
    const weekCounts = Array.from({ length: 7 }).map((_, idx) => {
      const d = new Date(today);
      d.setDate(today.getDate() - (6 - idx));
      const key = d.toISOString().slice(0, 10);
      const label = d.toLocaleDateString('en-US', { weekday: 'short' });
      const value = orders.filter((o) => String(o.sentAt || '').slice(0, 10) === key).length;
      return { label, value };
    });

    const completed24h = orders.filter((o) => {
      const t = o.completedAt ? new Date(o.completedAt).getTime() : 0;
      if (!t) return false;
      return Date.now() - t <= 24 * 60 * 60 * 1000;
    }).length;

    const tatHoursList = orders
      .filter((o) => o.completedAt && o.sentAt)
      .map((o) => {
        const start = new Date(o.sentAt).getTime();
        const end = new Date(o.completedAt).getTime();
        const diffMs = end - start;
        return diffMs > 0 ? diffMs / (1000 * 60 * 60) : null;
      })
      .filter((v) => Number.isFinite(v));
    const avgTatHours = tatHoursList.length > 0
      ? tatHoursList.reduce((a, b) => a + b, 0) / tatHoursList.length
      : 0;

    const mostOrderedTests = {};
    orders.forEach((o) => {
      o.tests.forEach((t) => {
        mostOrderedTests[t] = (mostOrderedTests[t] || 0) + 1;
      });
    });

    const topTests = Object.entries(mostOrderedTests)
      .map(([name, count]) => ({ name, count }))
      .sort((a, b) => b.count - a.count)
      .slice(0, 6);

    return { orders, counts, weekCounts, topTests, completed24h, avgTatHours };
  }, [requestsToday]);
}
