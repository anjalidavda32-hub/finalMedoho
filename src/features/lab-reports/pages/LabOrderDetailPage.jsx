import React, { useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { ArrowLeft, Upload, Trash2, ExternalLink, Download, Plus, FileText, Printer } from 'lucide-react';
import { useLabDerivedData } from '../useLabDerivedData';
import { useLabReports } from '../LabReportsContext';
import { downloadGeneratedLabReportPdf } from '../downloadGeneratedLabReportPdf';
import {
  buildLabReportPdfSectionBlocks,
  computeParameterFlag,
  flattenResultParameterSections,
  formatReferenceRangeForRow,
  getPresetSectionsForOrderTests,
  hasMeaningfulParameterRows,
  hasMeaningfulParameterSections,
  mergeSavedSectionsWithOrderTests,
  normalizeLoadedParameterRow
} from '../reportParameterPresets';
import { getOrganizationProfile } from '../../kyc/mockKycStore';
import { getStaffList } from '../../staff/mockStaffStore';
import { useToast } from '../../../context/ToastContext.jsx';
import GeneratedLabReportPreview from '../components/GeneratedLabReportPreview';

const formatStatus = (status) => String(status || 'requested')
  .split('_')
  .map((v) => v.charAt(0).toUpperCase() + v.slice(1))
  .join(' ');

const EMPTY_PARAMETER_ROW = {
  id: '',
  parameter: '',
  result: '',
  unit: '',
  refMin: '',
  refMax: '',
  referenceRange: '',
  flag: ''
};

function createParameterSection(sectionLabel = 'Parameters') {
  return {
    sectionId:
      typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function'
        ? crypto.randomUUID()
        : `sec_${Date.now()}_${Math.random().toString(16).slice(2)}`,
    sectionLabel: String(sectionLabel || 'Parameters').trim() || 'Parameters',
    rows: []
  };
}

function flagClass(flag) {
  if (flag === 'HIGH') return 'text-red-600 font-black';
  if (flag === 'LOW') return 'text-blue-600 font-black';
  if (flag === 'NORMAL') return 'text-brand-end font-black';
  return 'text-slate-400 font-semibold';
}

export default function LabOrderDetailPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { orders } = useLabDerivedData();
  const {
    updateRequestWorkflow,
    updateRequestCritical,
    uploadRequestReport,
    removeRequestReport,
    saveRequestReportData
  } = useLabReports();
  const toastApi = useToast();
  const [notes, setNotes] = useState('');
  const [parameterSections, setParameterSections] = useState([]);
  const [reportNote, setReportNote] = useState('');
  const [uploading, setUploading] = useState(false);
  const [uploadError, setUploadError] = useState('');
  const [publishing, setPublishing] = useState(false);
  const uploadInputRef = useRef(null);
  const parameterInitialLoadRef = useRef({ orderId: null, applied: false });
  const generatedReportPrintRef = useRef(null);
  const [exportActionsUnlocked, setExportActionsUnlocked] = useState(false);

  const order = useMemo(() => orders.find((row) => row.id === id), [orders, id]);
  const organization = useMemo(() => getOrganizationProfile(), []);
  const primaryDoctor = useMemo(
    () => getStaffList().find((s) => String(s.role || '').toLowerCase() === 'doctor'),
    []
  );
  const uploadsList = useMemo(
    () =>
      Array.isArray(order?.uploadedReports) && order.uploadedReports.length > 0
        ? order.uploadedReports
        : order?.uploadedReport
          ? [order.uploadedReport]
          : [],
    [order?.uploadedReport, order?.uploadedReports]
  );
  const isFinalized = ['completed'].includes(order?.status);
  const hasUploadedReport = uploadsList.length > 0;
  const validParameterRows = useMemo(
    () =>
      flattenResultParameterSections(parameterSections).filter(
        (row) => String(row.parameter || '').trim() && String(row.result || '').trim()
      ),
    [parameterSections]
  );

  const parameterSectionsForExport = useMemo(
    () =>
      parameterSections.map((sec) => ({
        sectionLabel: sec.sectionLabel,
        rows: (sec.rows || [])
          .filter((row) => String(row.parameter || '').trim() && String(row.result || '').trim())
          .map((row) => ({
            ...row,
            referenceRange: formatReferenceRangeForRow(row),
            flag: computeParameterFlag(row) || row.flag || ''
          }))
      })),
    [parameterSections]
  );
  const hasGeneratedReport = validParameterRows.length > 0;
  const hasReportContent = hasUploadedReport || hasGeneratedReport;

  useEffect(() => {
    if (!order?.id) return;

    if (parameterInitialLoadRef.current.orderId !== order.id) {
      parameterInitialLoadRef.current = { orderId: order.id, applied: false };
    }

    const savedSections = Array.isArray(order.resultParameterSections) ? order.resultParameterSections : [];
    const flatSaved = Array.isArray(order.resultParameters) ? order.resultParameters : [];
    const sectionsHaveRows = savedSections.some((s) => Array.isArray(s.rows) && s.rows.length > 0);
    const hasMeaningfulSections = hasMeaningfulParameterSections(savedSections);
    const hasMeaningfulFlat = hasMeaningfulParameterRows(flatSaved);
    const presetSections = getPresetSectionsForOrderTests(order.tests || [], {
      age: order.age,
      gender: order.gender
    });

    if (sectionsHaveRows) {
      if (!hasMeaningfulSections) {
        if (presetSections.length) setParameterSections(presetSections);
        else setParameterSections([createParameterSection('Parameters')]);
      } else {
        const merged = mergeSavedSectionsWithOrderTests(order.tests || [], savedSections, {
          age: order.age,
          gender: order.gender
        });
        setParameterSections(merged);
      }
      parameterInitialLoadRef.current.applied = true;
    } else if (hasMeaningfulFlat) {
      const label = (order.tests || []).filter(Boolean).join(', ') || 'Lab results';
      setParameterSections([
        {
          sectionId: 'legacy',
          sectionLabel: label,
          rows: flatSaved.map((r) => normalizeLoadedParameterRow(r))
        }
      ]);
      parameterInitialLoadRef.current.applied = true;
    } else {
      const junkPlaceholderRows = flatSaved.length > 0 && !hasMeaningfulFlat;
      const shouldSeedFromPresetOrEmpty =
        junkPlaceholderRows || !parameterInitialLoadRef.current.applied;
      if (shouldSeedFromPresetOrEmpty) {
        if (presetSections.length) setParameterSections(presetSections);
        else setParameterSections([createParameterSection('Parameters')]);
      }
      parameterInitialLoadRef.current.applied = true;
    }

    setReportNote(order.reportNote || '');
    setNotes(order.note || '');
  }, [
    order?.id,
    order?.resultParameters,
    order?.resultParameterSections,
    order?.tests,
    order?.age,
    order?.gender,
    order?.reportNote,
    order?.note
  ]);

  useEffect(() => {
    setExportActionsUnlocked(false);
  }, [order?.id]);

  useEffect(() => {
    if (isFinalized && hasGeneratedReport) setExportActionsUnlocked(true);
  }, [isFinalized, hasGeneratedReport, order?.id]);

  useEffect(() => {
    if (!order?.id) return;
    const timeoutId = window.setTimeout(() => {
      saveRequestReportData(order.id, {
        resultParameterSections: parameterSections.map((s) => ({
          sectionId: s.sectionId,
          sectionLabel: s.sectionLabel,
          rows: s.rows
        })),
        resultParameters: flattenResultParameterSections(parameterSections),
        reportNote
      });
    }, 250);
    return () => window.clearTimeout(timeoutId);
  }, [order?.id, parameterSections, reportNote, saveRequestReportData]);

  const updateParameterCell = (sectionIndex, rowIndex, field, value) => {
    setParameterSections((prev) =>
      prev.map((sec, si) =>
        si !== sectionIndex
          ? sec
          : {
              ...sec,
              rows: sec.rows.map((row, ri) => (ri === rowIndex ? { ...row, [field]: value } : row))
            }
      )
    );
  };

  const addParameterRowToSection = (sectionIndex) => {
    setParameterSections((prev) =>
      prev.map((sec, si) =>
        si !== sectionIndex ? sec : { ...sec, rows: [...sec.rows, { ...EMPTY_PARAMETER_ROW }] }
      )
    );
  };

  const removeParameterRow = (sectionIndex, rowIndex) => {
    setParameterSections((prev) =>
      prev.map((sec, si) =>
        si !== sectionIndex ? sec : { ...sec, rows: sec.rows.filter((_, ri) => ri !== rowIndex) }
      )
    );
  };

  const handleWorkflow = async (nextStatus) => {
    if (!order) return;
    if (isFinalized) {
      toastApi.alert('This order is already finalized.');
      return;
    }
    try {
      await updateRequestWorkflow(order.id, nextStatus);
      toastApi.success(`Status updated to ${formatStatus(nextStatus)}.`);
    } catch {
      toastApi.alert('Could not update status. Please retry.');
    }
  };

  const handlePublish = async () => {
    if (!order) return;
    if (!hasReportContent) {
      const msg = 'Please add test parameters or upload report first, then submit.';
      setUploadError(msg);
      toastApi.alert(msg);
      return;
    }
    try {
      setPublishing(true);
      setUploadError('');
      if (hasGeneratedReport) {
        saveRequestReportData(order.id, {
          resultParameterSections: parameterSections.map((s) => ({
            sectionId: s.sectionId,
            sectionLabel: s.sectionLabel,
            rows: s.rows
          })),
          resultParameters: flattenResultParameterSections(parameterSections),
          reportNote,
          reportGeneratedAt: new Date().toISOString()
        });
      }
      await handleWorkflow('completed');
    } finally {
      setPublishing(false);
    }
  };

  const handleUpload = async (event) => {
    const files = Array.from(event.target.files || []).filter(Boolean);
    if (!files.length) return;
    setUploadError('');
    setUploading(true);
    try {
      await uploadRequestReport({
        requestId: order.id,
        patientId: order.patientId,
        testName: (Array.isArray(order.tests) ? order.tests : []).filter(Boolean).join(', ') || 'Lab report',
        notes,
        files
      });
      setUploadError('');
      toastApi.success(
        files.length > 1 ? `${files.length} reports saved to this order.` : 'Report saved to this order.'
      );
    } catch {
      toastApi.alert('Upload failed. Please try again.');
    } finally {
      setUploading(false);
      if (uploadInputRef.current) uploadInputRef.current.value = '';
    }
  };

  const handleRemoveReportById = async (reportId) => {
    try {
      await removeRequestReport({ requestId: order.id, patientId: order.patientId, reportId });
      toastApi.success('Report removed.');
    } catch {
      toastApi.alert('Remove failed. Please try again.');
    }
  };

  const handleRemoveAllReports = async () => {
    try {
      await removeRequestReport({ requestId: order.id, patientId: order.patientId });
      toastApi.success('All uploads cleared.');
    } catch {
      toastApi.alert('Remove failed. Please try again.');
    }
  };

  const handleDownloadFormattedPdf = () => {
    if (!hasGeneratedReport) {
      toastApi.alert('Please add parameter values first.');
      return;
    }
    const blocks = buildLabReportPdfSectionBlocks({
      resultParameterSections: parameterSections,
      resultParameters: flattenResultParameterSections(parameterSections),
      tests: order.tests,
      requestedTests: order.requestedTests
    });
    downloadGeneratedLabReportPdf({
      order,
      sections: blocks,
      reportNote,
      organization
    });
    toastApi.success('Report download started.');
  };

  const handlePrintFormattedReport = () => {
    if (!hasGeneratedReport) {
      toastApi.alert('Generate the report first.');
      return;
    }
    const node = generatedReportPrintRef.current;
    if (!node) return;
    const w = window.open('', '_blank');
    if (!w) {
      toastApi.alert('Allow pop-ups to print.');
      return;
    }
    w.document.write(
      `<!DOCTYPE html><html><head><title>Lab report</title><style>
        body{font-family:system-ui,-apple-system,sans-serif;padding:16px;color:#1e293b;}
        table{border-collapse:collapse;width:100%;font-size:11px;}
        th,td{border:1px solid #cbd5e1;padding:6px;text-align:left;}
        img{max-width:120px;max-height:48px;object-fit:contain;}
      </style></head><body>${node.innerHTML}</body></html>`
    );
    w.document.close();
    w.focus();
    w.print();
    w.close();
  };

  if (!order) {
    return <div className="text-sm font-semibold text-slate-500">Order not found.</div>;
  }

  return (
    <div className="max-w-[1280px] space-y-5">
      <button
        onClick={() => {
          if (window.history.length > 1) navigate(-1);
          else navigate('/lab/incoming-requests');
        }}
        className="text-sm font-semibold text-slate-500 flex items-center gap-2"
      >
        <ArrowLeft size={14} /> Back to orders
      </button>

      <div className="flex items-start justify-between gap-4">
        <div>
          <p className="text-[11px] font-black text-brand-start uppercase tracking-[0.16em]">Lab Order</p>
          <h1 className="text-4xl font-black text-slate-900 tracking-tight mt-1">{order.patientName}</h1>
          <p className="text-sm text-slate-600 font-semibold mt-1 leading-relaxed">
            <span className="text-slate-500 font-bold">Patient ID</span>{' '}
            <span className="text-slate-900 font-black">{order.patientId || '—'}</span>
            <span className="text-slate-300 mx-1.5">·</span>
            Ordered by {order.doctorName}
            <span className="text-slate-300 mx-1.5">·</span>
            Order {order.id.slice(-8)}
          </p>
          <p className="text-[11px] text-slate-600 font-semibold mt-1 font-mono font-bold text-slate-800">
            {order.invoiceNumber || '—'}
          </p>
        </div>
        <div className="flex gap-2">
          <span className="px-3 py-1 rounded-full border border-amber-200 bg-amber-50 text-amber-700 text-xs font-black">{order.statusLabel}</span>
          <span className="px-3 py-1 rounded-full border border-slate-200 bg-white text-slate-700 text-xs font-black">{order.priority}</span>
        </div>
      </div>

      <div className="bg-white rounded-xl border border-slate-200 p-4">
        <p className="text-[10px] font-black text-slate-500 uppercase tracking-widest mb-3">Lab workflow actions</p>
        <div className="flex flex-wrap gap-2">
          <button disabled={isFinalized} onClick={() => handleWorkflow('accepted')} className="px-4 py-2 rounded-lg btn-brand text-white text-sm font-black shadow-md shadow-brand-start/20 hover:brightness-110 disabled:opacity-40 disabled:hover:brightness-100 transition-all">Accept request</button>
          <button
            type="button"
            disabled={isFinalized}
            onClick={() => updateRequestCritical(order.id, !order.isCritical)}
            className={`px-4 py-2 rounded-lg border text-sm font-black disabled:opacity-40 ${order.isCritical ? 'border-rose-200 bg-rose-50 text-rose-700' : 'border-slate-200 bg-white text-slate-700'}`}
          >
            {order.isCritical ? 'Clear critical alert' : 'Mark critical'}
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-4">
        <div className="bg-white rounded-xl border border-slate-200 overflow-hidden">
          <div className="px-5 py-4 border-b border-slate-100">
            <h3 className="text-2xl font-black text-slate-900">Ordered tests</h3>
          </div>
          <div className="p-5 space-y-5">
            <div className="space-y-4">
              <div>
                <h4 className="text-xl font-black text-slate-900">{order.tests[0] || 'Ordered Test'}</h4>
                <p className="text-sm text-slate-500 font-semibold mt-1">
                  {order.id.slice(-8)}
                  {(order.tests || []).filter(Boolean).length > 0
                    ? ` · ${(order.tests || []).filter(Boolean).join(', ')}`
                    : ''}
                </p>
              </div>

              <div>
                <p className="text-[10px] uppercase tracking-widest text-slate-500 font-black mb-2">
                  Upload reports
                </p>
                <div
                  role="button"
                  tabIndex={isFinalized ? -1 : 0}
                  onKeyDown={(e) => {
                    if (isFinalized) return;
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault();
                      uploadInputRef.current?.click();
                    }
                  }}
                  onClick={() => {
                    if (!isFinalized) uploadInputRef.current?.click();
                  }}
                  className={`flex items-center justify-between gap-3 rounded-xl border border-dashed border-slate-300 bg-slate-50 px-4 py-3 ${
                    isFinalized ? 'cursor-not-allowed opacity-50' : 'cursor-pointer hover:bg-slate-100/80'
                  }`}
                >
                  <input
                    ref={uploadInputRef}
                    type="file"
                    multiple
                    className="sr-only"
                    disabled={isFinalized}
                    onChange={handleUpload}
                    aria-label="Choose lab report files"
                  />
                  <span className="text-sm font-semibold text-slate-600 truncate">
                    {uploadsList.length ? `${uploadsList.length} file(s) uploaded — click to add more` : 'Final lab reports (multiple files allowed)'}
                  </span>
                  <span className="pointer-events-none px-3 py-1.5 rounded-lg bg-white border border-slate-200 text-sm font-black text-slate-700 flex items-center gap-2 shrink-0">
                    <Upload size={14} /> {uploading ? 'Uploading...' : 'Choose files'}
                  </span>
                </div>
                {!isFinalized && (
                  <button
                    type="button"
                    onClick={() => uploadInputRef.current?.click()}
                    className="mt-2 text-sm font-black text-brand-start underline underline-offset-2"
                  >
                    + Add more files to this order
                  </button>
                )}
                {uploadError && <p className="text-xs font-bold text-rose-600 mt-1">{uploadError}</p>}
                {uploadsList.length > 0 && (
                  <ul className="mt-3 space-y-2">
                    {uploadsList.map((rep) => (
                      <li
                        key={rep.id || rep.fileName || rep.name}
                        className="flex flex-wrap items-center gap-2 rounded-lg border border-slate-100 bg-slate-50/80 px-3 py-2"
                      >
                        <span className="px-2 py-1 rounded-full bg-brand-end/15 border border-brand-end/30 text-brand-start text-xs font-black truncate max-w-[min(280px,100%)]">
                          {rep.name || rep.fileName || 'Report'}
                        </span>
                        {rep.preview && (
                          <>
                            <a
                              href={rep.preview}
                              target="_blank"
                              rel="noreferrer"
                              className="px-2 py-1 rounded-lg border border-slate-200 bg-white text-xs font-black text-slate-700 flex items-center gap-1"
                            >
                              <ExternalLink size={12} /> Preview
                            </a>
                            <a
                              href={rep.preview}
                              download={rep.fileName || rep.name}
                              className="px-2 py-1 rounded-lg border border-slate-200 bg-white text-xs font-black text-slate-700 flex items-center gap-1"
                            >
                              <Download size={12} /> Download
                            </a>
                          </>
                        )}
                        <button
                          type="button"
                          disabled={isFinalized}
                          onClick={() => rep?.id && handleRemoveReportById(rep.id)}
                          className="px-2 py-1 rounded-lg border border-rose-200 bg-rose-50 text-xs font-black text-rose-700 flex items-center gap-1 disabled:opacity-40 ml-auto sm:ml-0"
                        >
                          <Trash2 size={12} /> Remove
                        </button>
                      </li>
                    ))}
                  </ul>
                )}
                {uploadsList.length > 1 && !isFinalized && (
                  <button
                    type="button"
                    onClick={handleRemoveAllReports}
                    className="mt-2 text-xs font-bold text-rose-600 underline"
                  >
                    Clear all uploads
                  </button>
                )}
              </div>

              <div>
                <p className="text-[10px] uppercase tracking-widest text-slate-500 font-black shrink min-w-0 mb-3">
                  Test parameters — one table per ordered investigation (fill only tested values)
                </p>
                <div className="space-y-6">
                  {parameterSections.map((section, sectionIndex) => (
                    <div key={section.sectionId} className="space-y-2">
                      <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
                        <p className="text-sm font-black text-slate-800 truncate min-w-0">{section.sectionLabel}</p>
                        {!isFinalized && (
                          <button
                            type="button"
                            onClick={() => addParameterRowToSection(sectionIndex)}
                            className="shrink-0 self-start sm:self-auto px-3 py-2 rounded-lg border border-brand-start bg-brand-start/10 text-brand-start text-xs font-black inline-flex items-center gap-1.5 hover:bg-brand-start/15"
                          >
                            <Plus size={14} aria-hidden className="shrink-0" />
                            Add Parameter
                          </button>
                        )}
                      </div>
                      <div className="overflow-auto rounded-xl border border-slate-200">
                        <table className="min-w-full text-sm">
                          <thead className="bg-slate-50">
                            <tr className="text-left text-slate-600">
                              <th className="px-3 py-2 font-black">Parameter</th>
                              <th className="px-3 py-2 font-black">Result</th>
                              <th className="px-3 py-2 font-black">Unit</th>
                              <th className="px-3 py-2 font-black">Min</th>
                              <th className="px-3 py-2 font-black">Max</th>
                              <th className="px-3 py-2 font-black">Flag</th>
                              {!isFinalized && <th className="px-3 py-2 font-black w-12" aria-label="Delete row" />}
                            </tr>
                          </thead>
                          <tbody>
                            {(section.rows || []).length === 0 ? (
                              <tr className="border-t border-slate-100">
                                <td
                                  colSpan={isFinalized ? 6 : 7}
                                  className="px-3 py-6 text-center text-sm text-slate-600"
                                >
                                  {!isFinalized ? (
                                    <button
                                      type="button"
                                      onClick={() => addParameterRowToSection(sectionIndex)}
                                      className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg btn-brand text-white text-xs font-black shadow-md shadow-brand-start/20 hover:brightness-110 active:scale-[0.98] transition-all"
                                    >
                                      <Plus size={14} aria-hidden />
                                      Add Parameter
                                    </button>
                                  ) : (
                                    <span className="font-semibold">No parameters in this section.</span>
                                  )}
                                </td>
                              </tr>
                            ) : (
                              (section.rows || []).map((row, index) => {
                                const flag = computeParameterFlag(row);
                                return (
                                  <tr key={`${section.sectionId}-param-${index}`} className="border-t border-slate-100">
                                    <td className="px-2 py-2">
                                      <input
                                        value={row.parameter || ''}
                                        onChange={(e) =>
                                          updateParameterCell(sectionIndex, index, 'parameter', e.target.value)
                                        }
                                        disabled={isFinalized}
                                        placeholder="e.g. Hemoglobin"
                                        className="w-full min-w-[120px] rounded-lg border border-slate-200 px-2 py-1.5"
                                      />
                                    </td>
                                    <td className="px-2 py-2">
                                      <input
                                        value={row.result || ''}
                                        onChange={(e) =>
                                          updateParameterCell(sectionIndex, index, 'result', e.target.value)
                                        }
                                        disabled={isFinalized}
                                        placeholder="e.g. 13.2"
                                        className="w-full min-w-[72px] rounded-lg border border-slate-200 px-2 py-1.5"
                                      />
                                    </td>
                                    <td className="px-2 py-2">
                                      <input
                                        value={row.unit || ''}
                                        onChange={(e) =>
                                          updateParameterCell(sectionIndex, index, 'unit', e.target.value)
                                        }
                                        disabled={isFinalized}
                                        placeholder="g/dL"
                                        className="w-full min-w-[64px] rounded-lg border border-slate-200 px-2 py-1.5"
                                      />
                                    </td>
                                    <td className="px-2 py-2">
                                      <input
                                        value={row.refMin ?? ''}
                                        onChange={(e) =>
                                          updateParameterCell(sectionIndex, index, 'refMin', e.target.value)
                                        }
                                        disabled={isFinalized}
                                        placeholder="Min"
                                        className="w-full min-w-[56px] rounded-lg border border-slate-200 px-2 py-1.5"
                                      />
                                    </td>
                                    <td className="px-2 py-2">
                                      <input
                                        value={row.refMax ?? ''}
                                        onChange={(e) =>
                                          updateParameterCell(sectionIndex, index, 'refMax', e.target.value)
                                        }
                                        disabled={isFinalized}
                                        placeholder="Max"
                                        className="w-full min-w-[56px] rounded-lg border border-slate-200 px-2 py-1.5"
                                      />
                                    </td>
                                    <td className="px-2 py-2">
                                      <span className={`text-xs font-black tracking-wide ${flagClass(flag)}`}>
                                        {flag || '—'}
                                      </span>
                                    </td>
                                    {!isFinalized && (
                                      <td className="px-2 py-2 align-middle">
                                        <button
                                          type="button"
                                          onClick={() => removeParameterRow(sectionIndex, index)}
                                          className="p-2 rounded-lg border border-slate-200 text-slate-500 hover:bg-rose-50 hover:text-rose-600 hover:border-rose-200"
                                          aria-label="Delete parameter"
                                        >
                                          <Trash2 size={16} />
                                        </button>
                                      </td>
                                    )}
                                  </tr>
                                );
                              })
                            )}
                          </tbody>
                        </table>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              <div>
                <p className="text-[10px] uppercase tracking-widest text-slate-500 font-black mb-2">Notes</p>
                <textarea
                  rows={4}
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder="Clinical interpretation, comments..."
                  className="w-full rounded-xl border border-slate-200 p-3 text-sm"
                />
              </div>

              <div>
                <p className="text-[10px] uppercase tracking-widest text-slate-500 font-black mb-2">Report note</p>
                <textarea
                  rows={3}
                  value={reportNote}
                  onChange={(e) => setReportNote(e.target.value)}
                  placeholder="Interpretation or additional comments..."
                  className="w-full rounded-xl border border-slate-200 p-3 text-sm"
                  disabled={isFinalized}
                />
              </div>

              <div className="rounded-xl border border-slate-200 bg-white">
                <div className="px-4 py-3 border-b border-slate-100 flex items-center gap-2">
                  <FileText size={14} className="text-slate-600" />
                  <p className="text-xs font-black uppercase tracking-wider text-slate-600">Generated report preview</p>
                </div>
                <div className="p-4">
                  <GeneratedLabReportPreview
                    ref={generatedReportPrintRef}
                    order={order}
                    sections={parameterSectionsForExport}
                    organization={organization}
                    primaryDoctor={primaryDoctor}
                    reportNote={reportNote}
                  />

                  <div className="mt-4 pt-4 border-t border-slate-100">
                    <div className="rounded-xl border border-slate-200 bg-slate-50/90 p-4 space-y-0">
                      <button
                        type="button"
                        disabled={!hasGeneratedReport || isFinalized || exportActionsUnlocked}
                        onClick={() => setExportActionsUnlocked(true)}
                        className="w-full px-5 py-3 rounded-xl btn-brand text-white text-sm font-black shadow-md shadow-brand-start/25 hover:brightness-110 disabled:opacity-40 disabled:hover:brightness-100 transition-all"
                      >
                        Generate report
                      </button>
                      {exportActionsUnlocked && hasGeneratedReport ? (
                        <div className="mt-3 pt-3 border-t border-slate-200 space-y-2">
                          <button
                            type="button"
                            disabled={isFinalized}
                            onClick={handlePrintFormattedReport}
                            className="w-full px-4 py-2.5 rounded-xl border border-slate-200 bg-white text-sm font-black text-slate-700 disabled:opacity-40 inline-flex items-center justify-center gap-2 shadow-sm"
                          >
                            <Printer size={14} /> Print
                          </button>
                          <button
                            type="button"
                            disabled={isFinalized}
                            onClick={handleDownloadFormattedPdf}
                            className="w-full px-4 py-2.5 rounded-xl border border-slate-200 bg-white text-sm font-black text-slate-700 disabled:opacity-40 inline-flex items-center justify-center gap-2 shadow-sm"
                          >
                            <Download size={14} /> Download PDF
                          </button>
                        </div>
                      ) : null}
                    </div>
                  </div>
                </div>
              </div>

              <div className="mt-4">
                <button
                  type="button"
                  disabled={isFinalized || publishing}
                  onClick={handlePublish}
                  className="px-5 py-3 rounded-xl btn-brand text-white text-sm font-black shadow-lg shadow-brand-start/25 hover:brightness-110 disabled:opacity-40 disabled:hover:brightness-100 transition-all"
                >
                  {publishing ? 'Submitting...' : 'Submit'}
                </button>
              </div>
            </div>
          </div>
        </div>

      </div>
    </div>
  );
}
