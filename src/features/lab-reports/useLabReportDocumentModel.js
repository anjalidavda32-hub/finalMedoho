import { useEffect, useMemo, useState } from 'react';
import { resolveLabReportPdfPreview, resolveMergedLabRequest, useLabReports } from './LabReportsContext';
import {
  buildLabReportPdfSectionBlocks,
  computeParameterFlag,
  formatReferenceRangeForRow
} from './reportParameterPresets';
import { downloadGeneratedLabReportPdf } from './downloadGeneratedLabReportPdf';
import { getOrganizationProfile } from '../kyc/mockKycStore';
import { getStaffList } from '../staff/mockStaffStore';

/**
 * Shared lab-linked report resolution: PDF preview, merged order, formatted sections,
 * download (file preview or generated PDF). Used by patient Report Details and Reports module preview.
 */
export function useLabReportDocumentModel(report) {
  const [pdfIframeSrc, setPdfIframeSrc] = useState(null);
  const [downloadBusy, setDownloadBusy] = useState(false);
  const { requestsToday, fetchTodayRequests } = useLabReports();

  const preview = useMemo(() => {
    if (!report) return null;
    if (report.preview) return report.preview;
    if (!report.linkedLabRequestId) return null;
    return resolveLabReportPdfPreview(report.linkedLabRequestId, requestsToday);
  }, [report, requestsToday]);

  const mergedLabOrder = useMemo(
    () => (report?.linkedLabRequestId ? resolveMergedLabRequest(report.linkedLabRequestId, requestsToday) : null),
    [report?.linkedLabRequestId, requestsToday]
  );

  const structuredLabSections = useMemo(() => {
    if (!mergedLabOrder) return [];
    const secs = Array.isArray(mergedLabOrder.resultParameterSections)
      ? mergedLabOrder.resultParameterSections
      : [];
    const meaningful = secs.filter(
      (s) =>
        Array.isArray(s.rows) &&
        s.rows.some(
          (r) =>
            String(r?.parameter || '').trim() ||
            String(r?.result || '').trim() ||
            String(r?.refMin || '').trim() ||
            String(r?.refMax || '').trim()
        )
    );
    if (meaningful.length > 0) return meaningful;
    const flat = Array.isArray(mergedLabOrder.resultParameters) ? mergedLabOrder.resultParameters : [];
    if (
      flat.length > 0 &&
      flat.some((r) => String(r?.parameter || '').trim() || String(r?.result || '').trim())
    ) {
      return [
        {
          sectionId: 'merged-flat',
          sectionLabel:
            (mergedLabOrder.requestedTests || []).filter(Boolean).join(', ') || 'Laboratory results',
          rows: flat
        }
      ];
    }
    return [];
  }, [mergedLabOrder]);

  const labReportOrg = useMemo(() => getOrganizationProfile(), []);
  const labReportPrimaryDoctor = useMemo(
    () => getStaffList().find((s) => String(s.role || '').toLowerCase() === 'doctor'),
    []
  );

  const parameterSectionsForExport = useMemo(() => {
    if (!mergedLabOrder) return [];
    return structuredLabSections
      .map((sec, secIdx) => {
        const fallbackLabel =
          (Array.isArray(mergedLabOrder.requestedTests) && mergedLabOrder.requestedTests[secIdx]) || '';
        const sectionLabel =
          String(sec.sectionLabel || '').trim() ||
          String(fallbackLabel).trim() ||
          `Investigation ${secIdx + 1}`;
        return {
          sectionLabel,
          rows: (sec.rows || [])
            .filter((row) => String(row.parameter || '').trim() && String(row.result || '').trim())
            .map((row) => ({
              ...row,
              referenceRange: formatReferenceRangeForRow(row),
              flag: computeParameterFlag(row) || row.flag || ''
            }))
        };
      })
      .filter((s) => s.rows.length > 0);
  }, [mergedLabOrder, structuredLabSections]);

  const labPdfSectionBlocks = useMemo(
    () => (mergedLabOrder ? buildLabReportPdfSectionBlocks(mergedLabOrder) : []),
    [mergedLabOrder]
  );

  useEffect(() => {
    if (!report?.linkedLabRequestId) return;
    fetchTodayRequests().catch(() => undefined);
  }, [report?.linkedLabRequestId, fetchTodayRequests]);

  useEffect(() => {
    let objectUrl = null;
    if (!preview || typeof preview !== 'string') {
      setPdfIframeSrc(null);
      return undefined;
    }
    if (!preview.startsWith('data:application/pdf')) {
      setPdfIframeSrc(preview);
      return undefined;
    }
    let cancelled = false;
    (async () => {
      try {
        const res = await fetch(preview);
        const blob = await res.blob();
        if (cancelled) return;
        objectUrl = URL.createObjectURL(blob);
        setPdfIframeSrc(objectUrl);
      } catch {
        if (!cancelled) setPdfIframeSrc(preview);
      }
    })();
    return () => {
      cancelled = true;
      if (objectUrl) URL.revokeObjectURL(objectUrl);
    };
  }, [preview]);

  const fileNameForType = report?.fileName || report?.name || '';
  const isPdf =
    /\.pdf$/i.test(fileNameForType) ||
    (typeof preview === 'string' && /application\/pdf/i.test(String(preview.split(';')[0] || '')));
  const showPdfViewer = Boolean(isPdf && preview);
  const isImageExt = fileNameForType.match(/\.(jpe?g|png|gif|webp)$/i) != null;
  const showImageViewer =
    Boolean(report) &&
    !isPdf &&
    !!preview &&
    (isImageExt || (typeof preview === 'string' && preview.startsWith('data:image')));
  const showStructuredLab = structuredLabSections.length > 0;
  const showAnyMedia = showPdfViewer || showImageViewer;
  const canDownloadFilePreview = Boolean(preview);
  const canDownloadGeneratedPdf = labPdfSectionBlocks.length > 0 && Boolean(mergedLabOrder);
  const canDownloadReport = canDownloadFilePreview || canDownloadGeneratedPdf;

  const downloadReport = async () => {
    if (!report) return;
    if (canDownloadFilePreview && preview) {
      const link = document.createElement('a');
      link.href = preview;
      link.download = report.fileName || report.name;
      link.rel = 'noopener';
      link.click();
      return;
    }
    if (!canDownloadGeneratedPdf || !mergedLabOrder) return;
    setDownloadBusy(true);
    try {
      await downloadGeneratedLabReportPdf({
        order: mergedLabOrder,
        sections: labPdfSectionBlocks,
        reportNote: mergedLabOrder.reportNote || '',
        organization: labReportOrg
      });
    } finally {
      setDownloadBusy(false);
    }
  };

  return {
    preview,
    pdfIframeSrc,
    mergedLabOrder,
    parameterSectionsForExport,
    labReportOrg,
    labReportPrimaryDoctor,
    showPdfViewer,
    showImageViewer,
    showStructuredLab,
    showAnyMedia,
    canDownloadReport,
    downloadBusy,
    downloadReport,
    fileNameForType
  };
}
