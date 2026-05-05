import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { notifyAdded } from '../../utils/appToast';
import { LAB_API_BASE_URL, LAB_WS_URL } from './labReportConstants';
import { buildGeneratedLabReportPdfBlob } from './downloadGeneratedLabReportPdf';
import { getOrganizationProfile } from '../kyc/mockKycStore';
import {
  addReportToPatient,
  getPatientList,
  labReportForPatientStore,
  readReportFilePreview,
  removeReportFromPatient
} from '../patients/mockPatientStore';
import { buildLabReportPdfSectionBlocks } from './reportParameterPresets';

const LabReportsContext = createContext(null);
const REQUEST_OVERRIDES_KEY = 'medoho_lab_request_overrides';
const LOCAL_REQUESTS_KEY = 'medoho_lab_requests_today';
const LOCAL_REPORTS_KEY = 'medoho_lab_reports_by_patient';

const todayYmd = () => new Date().toISOString().slice(0, 10);

function readOverrides() {
  try {
    const raw = localStorage.getItem(REQUEST_OVERRIDES_KEY);
    const parsed = raw ? JSON.parse(raw) : {};
    return parsed && typeof parsed === 'object' ? parsed : {};
  } catch {
    return {};
  }
}

/** Merge API/in-memory lab request with latest client overrides (uploads, generated PDF, parameters). */
export function mergeLabRequestWithLocalOverrides(row) {
  if (!row || typeof row !== 'object' || !row.id) return row;
  const ov = readOverrides()[row.id] || {};
  return { ...row, ...ov };
}

function stripRequestOverridePreviews(overrides) {
  if (!overrides || typeof overrides !== 'object') return overrides;
  const out = { ...overrides };
  Object.keys(out).forEach((id) => {
    const p = out[id];
    if (!p || typeof p !== 'object') return;
    let next = { ...p };
    if (Array.isArray(next.uploadedReports)) {
      next = {
        ...next,
        uploadedReports: next.uploadedReports.map((r) => {
          if (!r || typeof r !== 'object') return r;
          const { preview, ...rest } = r;
          return rest;
        })
      };
    }
    if (next.uploadedReport && typeof next.uploadedReport === 'object') {
      const { preview, ...ur } = next.uploadedReport;
      next = { ...next, uploadedReport: ur };
    }
    out[id] = next;
  });
  return out;
}

function writeOverrides(next) {
  try {
    localStorage.setItem(REQUEST_OVERRIDES_KEY, JSON.stringify(next));
  } catch (e) {
    if (e?.name !== 'QuotaExceededError' && e?.code !== 22) return;
    try {
      localStorage.setItem(REQUEST_OVERRIDES_KEY, JSON.stringify(stripRequestOverridePreviews(next)));
    } catch {
      // no-op
    }
  }
}

function readJsonStorage(key, fallbackValue) {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return fallbackValue;
    const parsed = JSON.parse(raw);
    return parsed ?? fallbackValue;
  } catch {
    return fallbackValue;
  }
}

function writeJsonStorage(key, value) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // no-op
  }
}

function makeLocalId(prefix) {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return `${prefix}_${crypto.randomUUID()}`;
  }
  return `${prefix}_${Date.now()}_${Math.random().toString(16).slice(2)}`;
}

/** Ensure each lab report row is tied to an appointment when the UI needs per-appointment ticks. */
function attachAppointmentToReports(reportsArr, appointmentRowId) {
  const appt = appointmentRowId != null && appointmentRowId !== '' ? String(appointmentRowId) : '';
  if (!Array.isArray(reportsArr)) return [];
  return reportsArr.map((r) => {
    if (!r || typeof r !== 'object') return r;
    const existing = r.appointmentRowId ?? r.appointmentId;
    const resolved = existing != null && String(existing) !== '' ? String(existing) : appt;
    return {
      ...r,
      appointmentRowId: r.appointmentRowId ?? resolved,
      appointmentId: r.appointmentId ?? r.appointmentRowId ?? resolved
    };
  });
}

async function patchLabTestWithTimeout(testId, payload) {
  const controller = new AbortController();
  const timeoutId = window.setTimeout(() => controller.abort(), 1200);
  try {
    await fetch(`${LAB_API_BASE_URL}/api/lab-tests/${encodeURIComponent(testId)}/status`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
      signal: controller.signal
    });
  } catch {
    // no-op: local state remains source of truth in offline/slow mode
  } finally {
    window.clearTimeout(timeoutId);
  }
}

function applyOverride(base, override) {
  if (!override) return base;
  return { ...base, ...override };
}

/** All reports attached to a lab request (singular legacy + plural). */
export function normalizeUploadedReports(row) {
  if (!row || typeof row !== 'object') return [];
  const fromArray = Array.isArray(row.uploadedReports) ? row.uploadedReports : [];
  const single = row.uploadedReport ? [row.uploadedReport] : [];
  const merged = [...fromArray];
  const ids = new Set(fromArray.map((r) => r?.id).filter(Boolean));
  single.forEach((r) => {
    if (!r) return;
    if (r.id && ids.has(r.id)) return;
    merged.push(r);
    if (r.id) ids.add(r.id);
  });
  return merged;
}

/** Dedupe by id; first occurrence wins (keeps stable order). */
function unionReportRowsById(...lists) {
  const seen = new Set();
  const out = [];
  lists.flat().forEach((r) => {
    if (!r?.id) return;
    if (seen.has(r.id)) return;
    seen.add(r.id);
    out.push(r);
  });
  return out;
}

/** API refresh often drops client-only `uploadedReports` — keep uploads from the previous in-memory row. */
function mergeFetchedRequestWithPrevious(serverRow, previousRow) {
  if (!previousRow) return serverRow;
  const prevUploads = normalizeUploadedReports(previousRow);
  if (prevUploads.length === 0) return serverRow;
  const nextUploads = normalizeUploadedReports(serverRow);
  const mergedList = unionReportRowsById(prevUploads, nextUploads);
  const uploadedReport = mergedList[mergedList.length - 1] || serverRow.uploadedReport;
  return {
    ...serverRow,
    uploadedReports: mergedList,
    uploadedReport
  };
}

function newLabReportId() {
  return typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function'
    ? `REP-LAB-${crypto.randomUUID()}`
    : `REP-LAB-${Date.now()}_${Math.random().toString(16).slice(2)}`;
}

function mapRequestForUi(row) {
  return {
    id: row.id,
    appointmentId: row.appointmentId || row.appointmentRowId,
    appointmentRowId: row.appointmentRowId || row.appointmentId,
    patientId: row.patientId,
    patientName: row.patientName,
    age: row.age,
    gender: row.gender,
    requestedTests: Array.isArray(row.requestedTests) ? row.requestedTests : [],
    doctorName: row.doctorName || 'Dr. Demo',
    priority: row.priority || 'Normal',
    status: row.status || 'Pending',
    workflowStatus: row.workflowStatus || null,
    isCritical: Boolean(row.isCritical),
    labTests: Array.isArray(row.labTests) ? row.labTests : [],
    note: row.note || '',
    resultParameters: Array.isArray(row.resultParameters) ? row.resultParameters : [],
    resultParameterSections: Array.isArray(row.resultParameterSections) ? row.resultParameterSections : [],
    reportNote: row.reportNote || '',
    reportGeneratedAt: row.reportGeneratedAt || null,
    sentAt: row.sentAt,
    uploadedReport: row.uploadedReport || null,
    uploadedReports: normalizeUploadedReports(row)
  };
}

/**
 * Patient store strips PDF `preview` to save space. Rebuild a data URL from the lab order
 * (overrides + merged in-memory row, or persisted `medoho_lab_requests_today` entry).
 */
export function resolveLabReportPdfPreview(linkedLabRequestId, requestsTodayList) {
  const lid = linkedLabRequestId != null ? String(linkedLabRequestId).trim() : '';
  if (!lid) return null;

  const extractPreview = (blob) => {
    if (!blob || typeof blob !== 'object') return null;
    const uploads = normalizeUploadedReports(blob);
    const last = uploads.at(-1) || blob.uploadedReport;
    const p = last?.preview;
    return typeof p === 'string' && p.length > 0 ? p : null;
  };

  const fromOv = extractPreview(readOverrides()[lid]);
  if (fromOv) return fromOv;

  const list = Array.isArray(requestsTodayList) ? requestsTodayList : [];
  const live = list.find((r) => r?.id === lid);
  if (live) {
    const p = extractPreview(mergeLabRequestWithLocalOverrides(live));
    if (p) return p;
  }

  const stored = readJsonStorage(LOCAL_REQUESTS_KEY, []);
  const row = Array.isArray(stored) ? stored.find((r) => r?.id === lid) : null;
  if (row) {
    const p = extractPreview(mergeLabRequestWithLocalOverrides(row));
    if (p) return p;
  }

  return null;
}

/** Full merged lab request row (parameters, notes) for UI — same lookup chain as PDF preview. */
export function resolveMergedLabRequest(requestId, requestsTodayList) {
  const lid = requestId != null ? String(requestId).trim() : '';
  if (!lid) return null;

  const list = Array.isArray(requestsTodayList) ? requestsTodayList : [];
  let row = list.find((r) => r?.id === lid);
  if (!row) {
    const stored = readJsonStorage(LOCAL_REQUESTS_KEY, []);
    row = Array.isArray(stored) ? stored.find((r) => r?.id === lid) : null;
  }
  if (!row) {
    const ov = readOverrides()[lid];
    if (ov && typeof ov === 'object') {
      row = { id: lid, ...ov };
    }
  }
  if (!row) return null;
  return mergeLabRequestWithLocalOverrides(row);
}

export function LabReportsProvider({ children }) {
  const [requestsToday, setRequestsToday] = useState(() => {
    const stored = readJsonStorage(LOCAL_REQUESTS_KEY, []);
    return Array.isArray(stored) ? stored : [];
  });
  const [reportsByPatient, setReportsByPatient] = useState(() => {
    const stored = readJsonStorage(LOCAL_REPORTS_KEY, {});
    return stored && typeof stored === 'object' ? stored : {};
  });
  const [recentRequestIds, setRecentRequestIds] = useState([]);
  const [requestOverrides, setRequestOverrides] = useState(() => readOverrides());

  const doctorId = 'doctor-1';
  const doctorName = 'Dr. Demo';

  const fetchTodayRequests = useCallback(async () => {
    try {
      const res = await fetch(`${LAB_API_BASE_URL}/api/lab-requests?doctorId=${encodeURIComponent(doctorId)}`);
      const data = await res.json();
      const overridesFresh = readOverrides();
      const rows = Array.isArray(data?.items)
        ? data.items.map((row) =>
            applyOverride(mapRequestForUi(row), overridesFresh[row.id] || requestOverrides[row.id])
          )
        : [];
      setRequestsToday((prev) => {
        const prevById = new Map((Array.isArray(prev) ? prev : []).map((r) => [r.id, r]));
        const apiIds = new Set(rows.map((r) => r.id));
        const onlyLocal = (Array.isArray(prev) ? prev : []).filter((r) => r?.id && !apiIds.has(r.id));
        const merged = rows.map((fresh) => {
          const old = prevById.get(fresh.id);
          return mergeFetchedRequestWithPrevious(fresh, old);
        });
        return [...onlyLocal, ...merged];
      });
    } catch {
      const localRows = readJsonStorage(LOCAL_REQUESTS_KEY, []);
      setRequestsToday(Array.isArray(localRows) ? localRows : []);
    }
  }, [requestOverrides]);

  const fetchPatientReports = useCallback(async (patientId) => {
    if (!patientId) return [];
    let items = [];
    try {
      const res = await fetch(`${LAB_API_BASE_URL}/api/patients/${encodeURIComponent(patientId)}/reports`);
      const data = await res.json();
      items = Array.isArray(data?.items) ? data.items : [];
    } catch {
      const localReports = readJsonStorage(LOCAL_REPORTS_KEY, {});
      const stored = localReports?.[patientId];
      items = Array.isArray(stored) ? stored : [];
    }

    // Merge: backend items may not contain the uploaded `report` object.
    // Preserve existing `report` when backend says the test is completed.
    setReportsByPatient((prev) => {
      const existingList = Array.isArray(prev?.[patientId]) ? prev?.[patientId] : [];
      const existingById = new Map(existingList.map((r) => [r?.id, r]));

      const merged = (Array.isArray(items) ? items : []).map((it) => {
        const ex = existingById.get(it?.id);
        const backendStatus = normalizeMaybeStatus(it?.status);
        if (ex?.report && backendStatus === 'completed') {
          return { ...it, report: it?.report || ex.report };
        }
        if (backendStatus !== 'completed') {
          // If backend reverted status, drop local report to keep UI consistent.
          return { ...it, report: null };
        }
        return it;
      });

      // Keep any previously-known completed reports not returned by backend.
      const mergedById = new Set(merged.map((m) => m?.id));
      existingList.forEach((ex) => {
        const exStatus = normalizeMaybeStatus(ex?.status);
        if (ex?.report && exStatus === 'completed' && !mergedById.has(ex?.id)) {
          merged.push(ex);
        }
      });

      return { ...prev, [patientId]: merged };
    });
    return items;
  }, []);

  function normalizeMaybeStatus(status) {
    const s = String(status || 'requested').trim();
    if (s === 'Pending') return 'requested';
    if (s === 'Done' || s === 'Completed') return 'completed';
    if (s === 'Rejected') return 'processing';
    return s;
  }

  function isCompletedLabStatus(st) {
    const s = String(st || '')
      .trim()
      .toLowerCase()
      .replace(/\s+/g, '_');
    return s === 'completed' || s === 'done';
  }

  function priorityRank(p) {
    const x = String(p || 'Normal').toLowerCase();
    if (x === 'urgent') return 3;
    if (x === 'normal') return 2;
    if (x === 'routine') return 1;
    return 2;
  }

  function mergeTestNameListsPreserveOrder(existingList, newList) {
    const seen = new Set();
    const out = [];
    const push = (t) => {
      const s = String(t || '').trim();
      if (!s || seen.has(s)) return;
      seen.add(s);
      out.push(s);
    };
    (Array.isArray(existingList) ? existingList : []).forEach(push);
    (Array.isArray(newList) ? newList : []).forEach(push);
    return out;
  }

  const persistOverride = useCallback((requestId, patch) => {
    setRequestOverrides((prev) => {
      const next = {
        ...prev,
        [requestId]: {
          ...(prev[requestId] || {}),
          ...patch
        }
      };
      writeOverrides(next);
      return next;
    });
    setRequestsToday((prev) => prev.map((row) => (row.id === requestId ? { ...row, ...patch } : row)));
  }, []);

  const createRequest = useCallback(async ({ appointmentRowId, patient, requestedTests, priority, note }) => {
    const patientId = patient.patientId || patient.id || '';
    const mergeTarget =
      patientId &&
      requestsToday.find((row) => {
        const merged = mergeLabRequestWithLocalOverrides(row);
        if (String(merged.patientId || '') !== String(patientId)) return false;
        return !isCompletedLabStatus(merged.status || merged.workflowStatus);
      });

    if (mergeTarget && patientId) {
      const base = mergeLabRequestWithLocalOverrides(mergeTarget);
      const existingNames = new Set();
      (Array.isArray(base.requestedTests) ? base.requestedTests : []).forEach((t) =>
        existingNames.add(String(t).trim())
      );
      (Array.isArray(base.labTests) ? base.labTests : []).forEach((t) => {
        const n = t?.testName || t?.name;
        if (n) existingNames.add(String(n).trim());
      });
      const newSelections = (Array.isArray(requestedTests) ? requestedTests : [])
        .map((t) => String(t).trim())
        .filter((t) => t.length && !existingNames.has(t));
      if (newSelections.length === 0) {
        throw new Error(
          "These tests are already on this patient's open lab order. Open that order in the lab to enter results."
        );
      }
      const sentAt = new Date().toISOString();
      const apptKeep = String(base.appointmentRowId || base.appointmentId || appointmentRowId || '').trim();
      const statusLine = String(base.status || 'requested').toLowerCase();
      const newLabRows = newSelections.map((testName) => ({
        id: makeLocalId('report'),
        patientId,
        labRequestId: base.id,
        testName,
        status: statusLine,
        createdAt: sentAt,
        updatedAt: sentAt,
        appointmentRowId: apptKeep,
        appointmentId: apptKeep,
        isCritical: false
      }));
      const mergedRequestedTests = mergeTestNameListsPreserveOrder(base.requestedTests, newSelections);
      const mergedLabTests = [
        ...(Array.isArray(base.labTests) ? base.labTests : []),
        ...newLabRows.map((r) => ({
          ...r,
          status: statusLine,
          isCritical: false
        }))
      ];
      const nextPriority =
        priorityRank(priority) > priorityRank(base.priority) ? priority || base.priority : base.priority || priority;
      const noteParts = [String(base.note || '').trim(), String(note || '').trim()].filter(Boolean);
      const mergedNote = noteParts.join('\n---\n');

      persistOverride(base.id, {
        requestedTests: mergedRequestedTests,
        labTests: mergedLabTests,
        note: mergedNote,
        priority: nextPriority || 'Normal'
      });

      const patientReportRows = attachAppointmentToReports(newLabRows, apptKeep);
      setReportsByPatient((prev) => ({
        ...prev,
        [patientId]: [...patientReportRows, ...(prev[patientId] || [])]
      }));
      setRecentRequestIds((prev) => [base.id, ...prev.filter((id) => id !== base.id)]);
      window.setTimeout(() => {
        setRecentRequestIds((prev) => prev.filter((id) => id !== base.id));
      }, 3000);
      notifyAdded("Tests added to patient's lab order");
      return {
        request: {
          ...mapRequestForUi(base),
          requestedTests: mergedRequestedTests,
          labTests: mergedLabTests,
          note: mergedNote,
          priority: nextPriority || 'Normal'
        },
        reports: patientReportRows
      };
    }

    let data = null;
    try {
      const res = await fetch(`${LAB_API_BASE_URL}/api/lab-requests`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          appointmentRowId,
          appointmentId: appointmentRowId,
          patientId: patient.patientId || patient.id,
          patientName: patient.name,
          age: Number(patient.age),
          gender: patient.gender,
          doctorId,
          doctorName,
          requestedTests,
          priority,
          note
        })
      });
      data = await res.json();
      if (!res.ok) {
        throw new Error(data?.message || 'Failed to send request');
      }
    } catch {
      const sentAt = new Date().toISOString();
      const requestId = makeLocalId('labreq');
      const safeAge = Number(patient.age);
      const apptStr = appointmentRowId != null && appointmentRowId !== '' ? String(appointmentRowId) : '';
      const reports = requestedTests.map((testName) => ({
        id: makeLocalId('report'),
        patientId,
        labRequestId: requestId,
        testName,
        status: 'requested',
        createdAt: sentAt,
        updatedAt: sentAt,
        appointmentRowId: apptStr,
        appointmentId: apptStr
      }));
      data = {
        request: {
          id: requestId,
          appointmentId: appointmentRowId,
          appointmentRowId,
          patientId,
          patientName: patient.name || 'Unknown Patient',
          age: Number.isFinite(safeAge) ? safeAge : null,
          gender: patient.gender || null,
          doctorId,
          doctorName,
          requestedTests,
          priority: priority || 'Normal',
          note: note || '',
          status: 'requested',
          isCritical: false,
          labTests: reports.map((r) => ({
            ...r,
            status: 'requested',
            isCritical: false
          })),
          sentAt,
          createdAt: sentAt
        },
        reports
      };
    }

    const apptKey = appointmentRowId != null && appointmentRowId !== '' ? String(appointmentRowId) : '';
    let mergedReports = Array.isArray(data.reports) ? [...data.reports] : [];
    if (mergedReports.length === 0 && Array.isArray(data.request?.labTests)) {
      mergedReports = [...data.request.labTests];
    }
    mergedReports = attachAppointmentToReports(mergedReports, apptKey);
    const dataOut = { ...data, reports: mergedReports };

    setRequestsToday((prev) => [applyOverride(mapRequestForUi(dataOut.request), requestOverrides[dataOut.request.id]), ...prev]);
    if (patientId) {
      setReportsByPatient((prev) => ({
        ...prev,
        [patientId]: [...mergedReports, ...(prev[patientId] || [])]
      }));
    }
    setRecentRequestIds((prev) => [dataOut.request.id, ...prev]);
    window.setTimeout(() => {
      setRecentRequestIds((prev) => prev.filter((id) => id !== dataOut.request.id));
    }, 3000);
    notifyAdded('Lab test request');
    return dataOut;
  }, [requestOverrides, requestsToday, persistOverride]);

  const resolveLabTargetPatientId = useCallback((requestId, patientIdGuess) => {
    const snapshot = requestsToday.find((r) => r.id === requestId);
    const patientRows = getPatientList();
    if (patientIdGuess && patientRows.some((p) => p.id === patientIdGuess)) {
      return patientIdGuess;
    }
    if (snapshot?.patientName) {
      const byName = patientRows.find(
        (p) =>
          String(p.name || '').trim().toLowerCase() === String(snapshot.patientName || '').trim().toLowerCase()
      );
      if (byName?.id) return byName.id;
    }
    return patientIdGuess || '';
  }, [requestsToday]);

  const syncLabsRowsReportLink = useCallback((requestId, targetPatientId, reportForAggregateRow, markTestRowsCompleted = false) => {
    if (!targetPatientId) return;
    const ov = readOverrides()[requestId] || {};
    const orderStatus = String(ov.workflowStatus || ov.status || 'requested')
      .toLowerCase()
      .replace(/\s+/g, '_');
    const hasFile = Boolean(reportForAggregateRow);
    setReportsByPatient((prev) => {
      const list = Array.isArray(prev[targetPatientId]) ? prev[targetPatientId] : [];
      const nextList = list.map((row) => {
        if (row?.labRequestId === requestId || row?.requestGroupId === requestId) {
          const prevRowStatus = String(row.status || 'requested').toLowerCase();
          let nextStatus = prevRowStatus;
          if (!hasFile) {
            nextStatus = orderStatus;
          } else if (markTestRowsCompleted) {
            nextStatus = 'completed';
          } else if (prevRowStatus === 'completed') {
            nextStatus = 'completed';
          } else {
            nextStatus = orderStatus || 'accepted';
          }
          return {
            ...row,
            status: nextStatus,
            report: reportForAggregateRow || null,
            updatedAt: new Date().toISOString()
          };
        }
        return row;
      });
      return { ...prev, [targetPatientId]: nextList };
    });
  }, []);

  const updateRequestWorkflow = useCallback(
    async (requestId, workflowStatus) => {
      const normalized = String(workflowStatus || '').trim().toLowerCase().replace(/\s+/g, '_');
      const target = requestsToday.find((row) => row.id === requestId);
      const tests = Array.isArray(target?.labTests) ? target.labTests : [];
      const diskPatch = readOverrides()[requestId] || {};
      const merged = { ...(target || {}), ...diskPatch };
      const uploads = normalizeUploadedReports(merged);
      let lastReport = uploads.at(-1) || merged.uploadedReport || null;
      let addedSyntheticPdf = false;

      if (normalized === 'completed' && !lastReport) {
        const pdfBlocks = buildLabReportPdfSectionBlocks(merged);
        if (pdfBlocks.length > 0) {
          try {
            const organization = getOrganizationProfile();
            const orderForPdf = {
              ...merged,
              tests: merged.requestedTests || merged.tests || []
            };
            const blob = await buildGeneratedLabReportPdfBlob({
              order: orderForPdf,
              sections: pdfBlocks,
              reportNote: String(merged.reportNote || ''),
              organization
            });
            if (blob) {
              const preview = await new Promise((resolve, reject) => {
                const fr = new FileReader();
                fr.onload = () => resolve(fr.result);
                fr.onerror = reject;
                fr.readAsDataURL(blob);
              });
              const uploadedAt = merged.reportGeneratedAt || new Date().toISOString();
              const testName =
                (Array.isArray(merged.requestedTests) ? merged.requestedTests : merged.tests || [])
                  .filter(Boolean)
                  .join(', ') || 'Lab report';
              lastReport = {
                id: newLabReportId(),
                name: `Lab Report — ${testName}`.slice(0, 140),
                type: 'Laboratory',
                status: 'Completed',
                date: uploadedAt.split('T')[0],
                size: `${Math.max(blob.size / (1024 * 1024), 0.01).toFixed(2)} MB`,
                preview,
                fileName: `Lab_Report_${String(merged.patientName || 'patient')
                  .replace(/\s+/g, '_')
                  .replace(/[^\w\-]/g, '')
                  .slice(0, 40)}.pdf`,
                remarks: String(merged.reportNote || ''),
                linkedLabRequestId: requestId,
                uploadedAt
              };
              addedSyntheticPdf = true;
            }
          } catch {
            // completion proceeds without synthetic file if PDF build fails
          }
        }
      }

      const completedStamp =
        normalized === 'completed'
          ? lastReport?.uploadedAt ||
            uploads.at(-1)?.uploadedAt ||
            merged?.uploadedReport?.uploadedAt ||
            new Date().toISOString()
          : null;

      const patch = {
        workflowStatus: normalized,
        status: normalized,
        ...(completedStamp ? { completedAt: completedStamp } : {})
      };
      if (addedSyntheticPdf && lastReport) {
        patch.uploadedReports = [...uploads, lastReport];
        patch.uploadedReport = lastReport;
      }
      persistOverride(requestId, patch);

      const targetPid = resolveLabTargetPatientId(requestId, merged?.patientId || target?.patientId);
      if (targetPid) {
        setReportsByPatient((prev) => {
          const list = Array.isArray(prev[targetPid]) ? prev[targetPid] : [];
          const nextList = list.map((row) => {
            if (row?.labRequestId !== requestId && row?.requestGroupId !== requestId) return row;
            const base = {
              ...row,
              status: normalized,
              updatedAt: new Date().toISOString()
            };
            if (normalized === 'completed' && lastReport) {
              return { ...base, report: lastReport };
            }
            return base;
          });
          return { ...prev, [targetPid]: nextList };
        });
      }

      if (tests.length > 0) {
        Promise.allSettled(tests.map((test) => patchLabTestWithTimeout(test.id, { status: normalized })));
      }
      if (normalized === 'completed' && targetPid && lastReport && addedSyntheticPdf) {
        addReportToPatient(targetPid, labReportForPatientStore(lastReport));
        window.dispatchEvent(new CustomEvent('medoho-patients-changed'));
      }
    },
    [persistOverride, requestsToday, resolveLabTargetPatientId, setReportsByPatient]
  );

  const updateRequestCritical = useCallback(async (requestId, isCritical) => {
    const target = requestsToday.find((row) => row.id === requestId);
    const tests = Array.isArray(target?.labTests) ? target.labTests : [];
    if (tests.length > 0) {
      Promise.allSettled(
        tests.map((test) =>
          patchLabTestWithTimeout(test.id, {
            status: String(test.status || target?.status || 'requested').toLowerCase(),
            isCritical: Boolean(isCritical)
          })
        )
      );
    }
    persistOverride(requestId, { isCritical: Boolean(isCritical) });
  }, [persistOverride, requestsToday]);

  const saveRequestDraft = useCallback(async (requestId, note) => {
    const target = requestsToday.find((row) => row.id === requestId);
    const safeNote = String(note || '');
    const tests = Array.isArray(target?.labTests) ? target.labTests : [];
    persistOverride(requestId, { note: safeNote });
    if (tests.length > 0) {
      Promise.allSettled(
        tests.map((test) =>
          patchLabTestWithTimeout(test.id, {
            status: String(test.status || target?.status || 'requested').toLowerCase()
          })
        )
      );
    }
  }, [persistOverride, requestsToday]);

  const saveRequestReportData = useCallback((requestId, patch) => {
    const normalizedPatch = {
      ...(Array.isArray(patch?.resultParameters) ? { resultParameters: patch.resultParameters } : {}),
      ...(Array.isArray(patch?.resultParameterSections) ? { resultParameterSections: patch.resultParameterSections } : {}),
      ...(typeof patch?.reportNote === 'string' ? { reportNote: patch.reportNote } : {}),
      ...(typeof patch?.reportGeneratedAt === 'string' || patch?.reportGeneratedAt === null
        ? { reportGeneratedAt: patch.reportGeneratedAt }
        : {})
    };
    persistOverride(requestId, normalizedPatch);
  }, [persistOverride]);

  const persistCompletedLabTests = useCallback(async (requestId, statusNormalized) => {
    try {
      const targetOrder = requestsToday.find((r) => r.id === requestId);
      const tests = Array.isArray(targetOrder?.labTests) ? targetOrder.labTests : [];
      if (tests.length === 0) return;
      await Promise.allSettled(
        tests.map((t) =>
          patchLabTestWithTimeout(t.id, {
            status: statusNormalized,
            isCritical: Boolean(t?.isCritical)
          })
        )
      );
    } catch {
      // ignore
    }
  }, [requestsToday]);

  const uploadRequestReport = useCallback(
    async ({ requestId, patientId, testName, file, notes, files: filesMaybe }) => {
      const files =
        Array.isArray(filesMaybe) && filesMaybe.length > 0 ? filesMaybe.filter(Boolean) : file ? [file] : [];
      if (files.length === 0) return null;

      const targetOrder = requestsToday.find((r) => r.id === requestId);
      const diskPatch = readOverrides()[requestId] || {};
      const prevReports = unionReportRowsById(
        normalizeUploadedReports(targetOrder),
        normalizeUploadedReports({
          uploadedReports: diskPatch.uploadedReports,
          uploadedReport: diskPatch.uploadedReport
        })
      );
      const safeNotes = String(notes ?? '');
      const added = [];
      const targetPid = resolveLabTargetPatientId(requestId, patientId);

      for (let i = 0; i < files.length; i += 1) {
        const f = files[i];
        const preview = await readReportFilePreview(f);
        const uploadedAt = new Date().toISOString();
        const report = {
          id: newLabReportId(),
          name: f?.name || `${testName} Report`,
          type: 'Laboratory',
          status: 'Completed',
          date: uploadedAt.split('T')[0],
          size: f?.size ? `${(f.size / 1024 / 1024).toFixed(1)} MB` : '—',
          preview,
          fileName: f?.name || `${testName} Report`,
          remarks: safeNotes,
          linkedLabRequestId: requestId,
          uploadedAt
        };
        added.push(report);
        if (targetPid) addReportToPatient(targetPid, labReportForPatientStore(report));
      }

      const uploadedReports = [...prevReports, ...added];
      const uploadedReport = uploadedReports[uploadedReports.length - 1] || null;
      syncLabsRowsReportLink(requestId, targetPid, uploadedReport, false);

      persistOverride(requestId, {
        uploadedReports,
        uploadedReport
      });
      window.dispatchEvent(new CustomEvent('medoho-patients-changed'));
      return added.length === 1 ? added[0] : added;
    },
    [persistOverride, requestsToday, resolveLabTargetPatientId, syncLabsRowsReportLink]
  );

  const replaceRequestReport = useCallback(
    async ({
      requestId,
      patientId,
      testName,
      file,
      notes,
      replaceReportId
    }) => {
      if (!file) {
        throw new Error('replaceRequestReport requires a file');
      }

      const targetPid = resolveLabTargetPatientId(requestId, patientId);
      const targetOrder = requestsToday.find((r) => r.id === requestId);
      const diskPatch = readOverrides()[requestId] || {};
      const prevReports = unionReportRowsById(
        normalizeUploadedReports(targetOrder),
        normalizeUploadedReports({
          uploadedReports: diskPatch.uploadedReports,
          uploadedReport: diskPatch.uploadedReport
        })
      );

      let nextReports;
      if (replaceReportId) {
        if (targetPid) removeReportFromPatient(targetPid, replaceReportId);
        const preview = await readReportFilePreview(file);
        const uploadedAt = new Date().toISOString();
        const updated = {
          id: replaceReportId,
          name: file?.name || `${testName} Report`,
          type: 'Laboratory',
          status: 'Completed',
          date: uploadedAt.split('T')[0],
          size: file?.size ? `${(file.size / 1024 / 1024).toFixed(1)} MB` : '—',
          preview,
          fileName: file?.name || `${testName} Report`,
          remarks: String(notes ?? ''),
          linkedLabRequestId: requestId,
          uploadedAt
        };
        nextReports = prevReports.map((r) => (r?.id === replaceReportId ? updated : r));
        if (!prevReports.some((r) => r?.id === replaceReportId)) {
          nextReports = [...prevReports, updated];
        }
        if (targetPid) addReportToPatient(targetPid, labReportForPatientStore(updated));
      } else {
        prevReports.forEach((r) => {
          if (targetPid && r?.id) removeReportFromPatient(targetPid, r.id);
        });
        const preview = await readReportFilePreview(file);
        const uploadedAt = new Date().toISOString();
        const report = {
          id: newLabReportId(),
          name: file?.name || `${testName} Report`,
          type: 'Laboratory',
          status: 'Completed',
          date: uploadedAt.split('T')[0],
          size: file?.size ? `${(file.size / 1024 / 1024).toFixed(1)} MB` : '—',
          preview,
          fileName: file?.name || `${testName} Report`,
          remarks: String(notes ?? ''),
          linkedLabRequestId: requestId,
          uploadedAt
        };
        nextReports = [report];
        if (targetPid) addReportToPatient(targetPid, labReportForPatientStore(report));
      }

      const uploadedReport = nextReports[nextReports.length - 1] || null;
      syncLabsRowsReportLink(requestId, targetPid, uploadedReport, false);

      persistOverride(requestId, {
        uploadedReports: nextReports,
        uploadedReport
      });
      window.dispatchEvent(new CustomEvent('medoho-patients-changed'));
      return uploadedReport;
    },
    [persistOverride, requestsToday, resolveLabTargetPatientId, syncLabsRowsReportLink]
  );

  const removeRequestReport = useCallback(
    async ({ requestId, patientId, reportId }) => {
      const targetPid = resolveLabTargetPatientId(requestId, patientId);
      const target = requestsToday.find((r) => r.id === requestId);
      const diskPatchRm = readOverrides()[requestId] || {};
      const prevReports = unionReportRowsById(
        normalizeUploadedReports(target),
        normalizeUploadedReports({
          uploadedReports: diskPatchRm.uploadedReports,
          uploadedReport: diskPatchRm.uploadedReport
        })
      );

      const clearAllUploadedForRequest = async () => {
        prevReports.forEach((r) => {
          if (targetPid && r?.id) removeReportFromPatient(targetPid, r.id);
        });
        syncLabsRowsReportLink(requestId, targetPid, null, false);
        persistOverride(requestId, {
          uploadedReports: [],
          uploadedReport: null,
          status: 'processing',
          workflowStatus: 'processing',
          completedAt: null
        });
        try {
          await persistCompletedLabTests(requestId, 'processing');
        } catch {
          // ignore
        }
      };

      if (reportId) {
        const filtered = prevReports.filter((r) => r?.id !== reportId);
        if (targetPid) removeReportFromPatient(targetPid, reportId);
        const uploadedReport = filtered[filtered.length - 1] || null;
        if (filtered.length === 0) {
          await clearAllUploadedForRequest();
        } else {
          persistOverride(requestId, {
            uploadedReports: filtered,
            uploadedReport
          });
          syncLabsRowsReportLink(requestId, targetPid, uploadedReport, false);
        }
      } else {
        await clearAllUploadedForRequest();
      }

      window.dispatchEvent(new CustomEvent('medoho-patients-changed'));
    },
    [persistOverride, persistCompletedLabTests, requestsToday, resolveLabTargetPatientId, syncLabsRowsReportLink]
  );

  useEffect(() => {
    fetchTodayRequests().catch(() => undefined);
  }, [fetchTodayRequests]);

  useEffect(() => {
    writeJsonStorage(LOCAL_REQUESTS_KEY, requestsToday);
  }, [requestsToday]);

  useEffect(() => {
    writeJsonStorage(LOCAL_REPORTS_KEY, reportsByPatient);
  }, [reportsByPatient]);

  useEffect(() => {
    const ws = new WebSocket(LAB_WS_URL);
    ws.onmessage = (event) => {
      try {
        const parsed = JSON.parse(event.data);
        if (parsed?.type === 'lab:test:updated') {
          const test = parsed?.payload?.test;
          if (test?.patientId) {
            setReportsByPatient((prev) => {
              const list = Array.isArray(prev[test.patientId]) ? prev[test.patientId] : [];
              if (!Array.isArray(list) || list.length === 0) return prev;
              const nextList = list.map((row) => {
                if (row?.id !== test.id) return row;
                return {
                  ...row,
                  status: test.status,
                  isCritical: Boolean(test.isCritical),
                  // Keep local report object if we already have it
                  report: row?.report ?? test?.report ?? row?.report ?? null
                };
              });
              return { ...prev, [test.patientId]: nextList };
            });
          }
          if (test?.requestGroupId) {
            setRequestsToday((prev) => prev.map((row) => {
              if (row.id !== test.requestGroupId) return row;
              const existing = Array.isArray(row.labTests) ? row.labTests : [];
              const nextTests = existing.map((t) => (t.id === test.id ? test : t));
              const hasCompleted = nextTests.some((t) => t.status === 'completed');
              return {
                ...row,
                labTests: nextTests,
                status: test.status || row.status,
                isCritical: nextTests.some((t) => Boolean(t.isCritical)),
                completedAt: hasCompleted ? (test.updatedAt || row.completedAt) : row.completedAt
              };
            }));
          }
          return;
        }
        if (parsed?.type !== 'lab:request:new') return;
        const request = applyOverride(mapRequestForUi(parsed.payload.request), requestOverrides[parsed.payload.request?.id]);
        const reports = Array.isArray(parsed.payload.reports) ? parsed.payload.reports : [];
        const sameDay = String(request.sentAt || '').startsWith(todayYmd());
        if (sameDay) {
          setRequestsToday((prev) => {
            if (prev.some((r) => r.id === request.id)) return prev;
            return [request, ...prev];
          });
          setRecentRequestIds((prev) => [request.id, ...prev]);
          window.setTimeout(() => {
            setRecentRequestIds((prev) => prev.filter((id) => id !== request.id));
          }, 3000);
        }
        if (request.patientId && reports.length > 0) {
          setReportsByPatient((prev) => ({
            ...prev,
            [request.patientId]: [...reports, ...(prev[request.patientId] || [])]
          }));
        }
      } catch {
        // no-op
      }
    };
    return () => ws.close();
  }, [requestOverrides]);

  const pendingCount = useMemo(
    () => requestsToday.filter((row) => row.status === 'requested').length,
    [requestsToday]
  );

  const value = useMemo(() => ({
    requestsToday,
    pendingCount,
    recentRequestIds,
    reportsByPatient,
    fetchPatientReports,
    fetchTodayRequests,
    createRequest,
    updateRequestWorkflow,
    updateRequestCritical,
    saveRequestDraft,
    saveRequestReportData,
    uploadRequestReport,
    replaceRequestReport,
    removeRequestReport
  }), [requestsToday, pendingCount, recentRequestIds, reportsByPatient, fetchPatientReports, fetchTodayRequests, createRequest, updateRequestWorkflow, updateRequestCritical, saveRequestDraft, saveRequestReportData, uploadRequestReport, replaceRequestReport, removeRequestReport]);

  return <LabReportsContext.Provider value={value}>{children}</LabReportsContext.Provider>;
}

export function useLabReports() {
  const ctx = useContext(LabReportsContext);
  if (!ctx) {
    throw new Error('useLabReports must be used inside LabReportsProvider');
  }
  return ctx;
}
