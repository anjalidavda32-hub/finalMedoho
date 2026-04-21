import React, { useMemo, useState } from 'react';
import { Download, FileClock, Search, Calendar, Eye, X, ChevronDown, FileText, Stethoscope, Pill, Share2, FileSearch, Users2, CalendarClock } from 'lucide-react';
import { jsPDF } from 'jspdf';
import { getPatientList } from '../patients/mockPatientStore';
import { matchesMultiWordQuery } from '../../utils/textSearch';
import { parseRecordDate, isDateInExportRange, exportRangeLabel } from '../../utils/exportDateRange';
import ReportExportModal from '../reports/components/ReportExportModal';
import ReportPreviewModal from '../reports/components/ReportPreviewModal';

const typeStyles = {
  Prescription: 'bg-[#EEF2FF] text-[#3730A3] border-[#C7D2FE]',
  Report: 'bg-[#EFF6FF] text-[#1D4ED8] border-[#BFDBFE]',
  'Follow-up': 'bg-[#ECFDF5] text-[#065F46] border-[#A7F3D0]',
  Referral: 'bg-[#FFF7ED] text-[#9A3412] border-[#FED7AA]',
  Billing: 'bg-[#F5F3FF] text-[#6D28D9] border-[#DDD6FE]',
  Profile: 'bg-[#F1F5F9] text-[#334155] border-[#CBD5E1]',
};

const asArray = (v) => (Array.isArray(v) ? v : []);
const toIso = (v) => {
  const d = parseRecordDate(v);
  return d ? d.toISOString().split('T')[0] : null;
};
const viewTabs = ['Prescription', 'Report', 'Follow-up', 'Referral', 'Billing'];
const categoryMap = {
  All: ['Prescription', 'Report', 'Follow-up', 'Referral', 'Billing'],
  Prescription: ['Prescription'],
  Reports: ['Report'],
  'Follow-ups': ['Follow-up'],
  Billing: ['Billing'],
  Referral: ['Referral'],
};
const sectionOrder = ['Prescription', 'Report', 'Follow-up', 'Billing', 'Referral'];
const LOGO_PRIMARY = [26, 107, 138];
const LOGO_ACCENT = [42, 181, 181];
const LOGO_LIGHT = [232, 245, 249];
const formatDateHeading = (value) => {
  const d = parseRecordDate(value);
  if (!d) return '-';
  const day = String(d.getDate()).padStart(2, '0');
  const month = String(d.getMonth() + 1).padStart(2, '0');
  const year = d.getFullYear();
  return `${day}-${month}-${year}`;
};
const toDownloadableHref = (url) => {
  const src = String(url || '');
  if (!src) return '';
  if (src.startsWith('data:')) {
    const commaIndex = src.indexOf(',');
    if (commaIndex === -1) return '';
    const payload = src.slice(commaIndex + 1);
    return `data:application/octet-stream;base64,${payload}`;
  }
  return src;
};
/** PDF viewers need absolute http(s) URLs for links to work when the file is opened from disk. */
const toAbsolutePdfLinkUrl = (href) => {
  const src = String(href || '').trim();
  if (!src) return '';
  if (src.startsWith('data:') || src.startsWith('http://') || src.startsWith('https://')) return src;
  if (typeof window !== 'undefined' && src.startsWith('/')) {
    return `${window.location.origin}${src}`;
  }
  return src;
};
const formatFileMeta = (fileLike, fallbackSize = '-') => {
  const type = fileLike?.type || fileLike?.mimeType || fileLike?.contentType || 'File';
  const size = fileLike?.size || fileLike?.fileSize || fallbackSize;
  return `${type} · ${size}`;
};
const pickDocumentLink = (record) =>
  toDownloadableHref(
    record?.downloadUrl ||
      record?.documentUrl ||
      record?.fileUrl ||
      record?.url ||
      record?.previewUrl ||
      (Array.isArray(record?.images) && record.images.length ? record.images[0] : '')
  );
const extractReportFileEntries = (report) => {
  const files = Array.isArray(report?.files) ? report.files : [];
  if (files.length > 0) {
    return files
      .map((file, idx) => {
        const link = pickDocumentLink(file);
        if (!link) return null;
        const label =
          file?.name ||
          file?.fileName ||
          file?.title ||
          (idx === 0 ? report?.name : `${report?.name || 'Report File'} (${idx + 1})`);
        return {
          title: label || report?.id || 'Report',
          details: formatFileMeta(file, report?.size || '-'),
          link,
          linkLabel: label || report?.id || 'Report',
        };
      })
      .filter(Boolean);
  }

  const images = Array.isArray(report?.images) ? report.images : [];
  if (images.length > 0) {
    return images
      .map((img, idx) => {
        const link = toDownloadableHref(img);
        if (!link) return null;
        const label = idx === 0 ? report?.name : `${report?.name || 'Report File'} (${idx + 1})`;
        return {
          title: label || report?.id || 'Report',
          details: `${report?.type || 'Clinical'} · ${report?.size || '-'}`,
          link,
          linkLabel: label || report?.id || 'Report',
        };
      })
      .filter(Boolean);
  }

  const singleLink = pickDocumentLink(report);
  if (singleLink) {
    return [
      {
        title: report?.name || report?.id || 'Report',
        details: `${report?.type || 'Clinical'} · ${report?.size || '-'}`,
        link: singleLink,
        linkLabel: report?.name || report?.id || 'Report',
      },
    ];
  }
  return [];
};
const drawHeaderGradient = (doc, x, y, w, h) => {
  const steps = 60;
  for (let i = 0; i < steps; i += 1) {
    const t = i / (steps - 1);
    const r = Math.round(LOGO_PRIMARY[0] + (LOGO_ACCENT[0] - LOGO_PRIMARY[0]) * t);
    const g = Math.round(LOGO_PRIMARY[1] + (LOGO_ACCENT[1] - LOGO_PRIMARY[1]) * t);
    const b = Math.round(LOGO_PRIMARY[2] + (LOGO_ACCENT[2] - LOGO_PRIMARY[2]) * t);
    doc.setFillColor(r, g, b);
    doc.rect(x + (w * i) / steps, y, w / steps + 0.6, h, 'F');
  }
};

const HistoryPage = () => {
  const [searchTerm, setSearchTerm] = useState('');
  const [listDateFilter, setListDateFilter] = useState('');
  const [selectedPatient, setSelectedPatient] = useState(null);
  const [activeViewTab, setActiveViewTab] = useState('Prescription');
  const [downloadAllOpen, setDownloadAllOpen] = useState(false);
  const [downloadMenuFor, setDownloadMenuFor] = useState(null);
  const [downloadConfig, setDownloadConfig] = useState(null); // { patient, category }
  const [previewPrescription, setPreviewPrescription] = useState(null);
  const [previewReport, setPreviewReport] = useState(null);
  const [previewFollowUp, setPreviewFollowUp] = useState(null);
  const [previewReferral, setPreviewReferral] = useState(null);
  const [previewBilling, setPreviewBilling] = useState(null);

  const patients = useMemo(() => getPatientList(), []);

  const patientsWithHistory = useMemo(() => {
    return patients.map((p) => {
      const prescriptions = asArray(p.prescriptions);
      const reports = asArray(p.reports);
      const followUps = asArray(p.followUps);
      const referrals = asArray(p.referrals);
      const bills = asArray(p.bills);
      const historyRows = [];

      historyRows.push({
        type: 'Profile',
        date: p.joinDate || '-',
        title: 'Patient registered',
        details: `Department: ${p.department || '-'} · Status: ${p.status || '-'}`,
      });

      prescriptions.forEach((pr) => {
        const medicineNames = asArray(pr.medicines)
          .map((m) => m?.name)
          .filter(Boolean)
          .join(', ');
        historyRows.push({
          type: 'Prescription',
          date: pr.date || '-',
          title: pr.id || 'Prescription',
          details: `${pr.doctorName || 'Doctor'} · Medicines: ${medicineNames || 'N/A'}`,
          source: pr,
        });
      });

      reports.forEach((r) => {
        const fileEntries = extractReportFileEntries(r);
        if (fileEntries.length === 0) {
          historyRows.push({
            type: 'Report',
            date: r.date || '-',
            title: r.name || r.id || 'Report',
            details: `${r.type || 'Clinical'} · ${r.size || '-'}`,
            source: r,
          });
          return;
        }
        fileEntries.forEach((entry) => {
          historyRows.push({
            type: 'Report',
            date: r.date || '-',
            title: entry.title,
            details: entry.details,
            link: entry.link,
            linkLabel: entry.linkLabel,
            source: r,
          });
        });
      });

      followUps.forEach((fu) => {
        historyRows.push({
          type: 'Follow-up',
          date: fu.date || fu.followUpDate || '-',
          title: fu.id || 'Follow-up',
          details: `${fu.reason || '-'} · ${fu.status || 'Pending'}`,
          source: fu,
        });
      });

      referrals.forEach((rf) => {
        historyRows.push({
          type: 'Referral',
          date: rf.date || '-',
          title: rf.id || 'Referral',
          details: `${rf.doctorName || rf.toName || '-'} · ${rf.reason || '-'}`,
          source: rf,
        });
      });

      bills.forEach((b) => {
        const billLink = pickDocumentLink(b);
        historyRows.push({
          type: 'Billing',
          date: b.date || '-',
          title: b.id || b.title || 'Invoice',
          details: `INR ${Number(b.total || 0).toLocaleString('en-IN')} · ${b.status || '-'}`,
          source: b,
          ...(billLink
            ? {
                link: billLink,
                linkLabel: b.id || b.title || 'Invoice',
              }
            : {}),
        });
      });

      historyRows.sort((a, b) => {
        const da = parseRecordDate(a.date);
        const db = parseRecordDate(b.date);
        return (db?.getTime() || 0) - (da?.getTime() || 0);
      });

      const eventDates = historyRows.map((r) => toIso(r.date)).filter(Boolean);

      return {
        id: p.id,
        name: p.name,
        phone: p.phone || '-',
        email: p.email || '-',
        age: p.age,
        gender: p.gender,
        department: p.department || '-',
        joinDate: p.joinDate || '-',
        historyRows,
        prescriptions,
        reports,
        followUps,
        referrals,
        bills,
        eventDates,
        visitCount: typeof p.visitCount === 'number' && p.visitCount >= 1 ? p.visitCount : 1,
        counts: {
          prescriptions: prescriptions.length,
          reports: reports.length,
          followUps: followUps.length,
          referrals: referrals.length,
          bills: bills.length,
          total: prescriptions.length + reports.length + followUps.length + referrals.length + bills.length,
        },
      };
    });
  }, [patients]);

  const filteredPatients = useMemo(() => {
    return patientsWithHistory.filter((p) => {
      const searchOk = matchesMultiWordQuery(
        `${p.name} ${p.id} ${p.department} ${p.gender} ${p.phone} ${p.email}`,
        searchTerm
      );
      const dateOk = !listDateFilter || p.eventDates.includes(listDateFilter);
      return searchOk && dateOk;
    });
  }, [patientsWithHistory, searchTerm, listDateFilter]);

  const buildPdfForPatient = async (patient, records, categoryLabel, rangeLabel) => {
    const doc = new jsPDF('p', 'mm', 'a4');
    const pageW = doc.internal.pageSize.getWidth();
    const pageH = doc.internal.pageSize.getHeight();
    const margin = 12;
    let y = 14;
    const groupedByDate = records.reduce((acc, item) => {
      const key = toIso(item.date) || String(item.date || '-');
      if (!acc[key]) acc[key] = [];
      acc[key].push(item);
      return acc;
    }, {});
    const sortedDateKeys = Object.keys(groupedByDate).sort((a, b) => {
      const da = parseRecordDate(a);
      const db = parseRecordDate(b);
      return (db?.getTime() || 0) - (da?.getTime() || 0);
    });
    const totalRecords = records.length;
    const ensureSpace = (need = 10) => {
      if (y + need > pageH - 14) {
        doc.addPage();
        y = 14;
      }
    };

    drawHeaderGradient(doc, 0, 0, pageW, 30);
    doc.setFillColor(...LOGO_ACCENT);
    doc.rect(0, 30, pageW, 2.2, 'F');
    doc.setTextColor(255, 255, 255);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(18);
    doc.text('HISTORY DOCUMENT', margin, 13);
    doc.setFontSize(11);
    doc.text('Medoho Health Clinic', margin, 20);
    doc.text(`Patient: ${patient.name} (${patient.id})`, margin, 26);

    y = 36;
    doc.setTextColor(30, 41, 59);
    doc.setFontSize(11);
    doc.setFont('helvetica', 'bold');
    doc.text(`Category: ${categoryLabel}`, margin, y);
    doc.text(`Time Range: ${rangeLabel}`, margin + 70, y);
    doc.text(`Total Records: ${totalRecords}`, margin + 140, y);
    y += 8;
    let rowCount = 0;
    sortedDateKeys.forEach((dateKey) => {
      ensureSpace(12);
      doc.setFillColor(...LOGO_PRIMARY);
      doc.rect(margin, y, pageW - margin * 2, 8, 'F');
      doc.setTextColor(255, 255, 255);
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(10);
      doc.text(`Date: ${formatDateHeading(dateKey)}`, margin + 3, y + 5.4);
      y += 10;

      sectionOrder.forEach((section) => {
        const sectionRows = groupedByDate[dateKey].filter((r) => r.type === section);
        if (!sectionRows.length) return;

        ensureSpace(9);
        doc.setFillColor(...LOGO_LIGHT);
        doc.rect(margin, y - 0.5, pageW - margin * 2, 6, 'F');
        doc.setTextColor(...LOGO_PRIMARY);
        doc.setFont('helvetica', 'bold');
        doc.setFontSize(9.5);
        doc.text(section === 'Report' ? 'Reports' : section, margin + 2.5, y + 3.5);
        y += 8;

        sectionRows.forEach((r) => {
          rowCount += 1;
          const titleText = String(r.linkLabel || r.title || '-');
          const titleLines = doc.splitTextToSize(titleText, 65);
          const detailLines = doc.splitTextToSize(String(r.details || '-'), 92);
          const lineCount = Math.max(titleLines.length, detailLines.length, 1);
          const hasLink = Boolean(r.link);
          const rowH = lineCount * 4 + 2;
          ensureSpace(rowH + 2);

          if (rowCount % 2 === 1) {
            doc.setFillColor(248, 250, 252);
            doc.rect(margin, y - 3.5, pageW - margin * 2, rowH, 'F');
          }
          doc.setTextColor(30, 41, 59);
          doc.setFont('helvetica', 'normal');
          doc.setFontSize(9);
          doc.text(`${rowCount}.`, margin + 2, y);
          if (hasLink) {
            doc.setTextColor(...LOGO_ACCENT);
            doc.setFont('helvetica', 'bold');
            doc.textWithLink(titleText, margin + 12, y, { url: toAbsolutePdfLinkUrl(r.link) });
            doc.setTextColor(30, 41, 59);
            doc.setFont('helvetica', 'normal');
          } else {
            doc.text(titleLines, margin + 12, y);
          }
          doc.text(detailLines, margin + 80, y);
          y += lineCount * 4 + 1;
        });
      });

      y += 3;
    });

    ensureSpace(16);
    doc.setFillColor(...LOGO_LIGHT);
    doc.rect(margin, y, pageW - margin * 2, 12, 'F');
    doc.setTextColor(...LOGO_ACCENT);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(10);
    doc.text(`Exported ${totalRecords} record(s) as PDF`, margin + 3, y + 7.5);
    const totalPages = doc.getNumberOfPages();
    for (let page = 1; page <= totalPages; page += 1) {
      doc.setPage(page);
      doc.setTextColor(...LOGO_PRIMARY);
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(9.5);
      doc.text('Powered by Medoho', pageW / 2, pageH - 6, { align: 'center' });
    }
    const fileSafeCategory = categoryLabel.replace(/[^\w-]+/g, '_');
    doc.save(`History_${patient.id}_${fileSafeCategory}_${new Date().toISOString().split('T')[0]}.pdf`);
  };

  const handleCategoryPick = (patient, category) => {
    setDownloadMenuFor(null);
    setDownloadConfig({ patient, category });
  };

  const handlePatientDownloadConfirm = async ({ preset }) => {
    if (!downloadConfig) return;
    const { patient, category } = downloadConfig;
    const allowedTypes = categoryMap[category] || categoryMap.All;
    const sourceRows = [];
    if (allowedTypes.includes('Prescription')) {
      (patient.prescriptions || []).forEach((pr) => {
        const medicineNames = asArray(pr.medicines)
          .map((m) => m?.name)
          .filter(Boolean)
          .join(', ');
        sourceRows.push({
          type: 'Prescription',
          date: pr.date || '-',
          title: pr.id || 'Prescription',
          details: `${pr.doctorName || 'Doctor'} · Medicines: ${medicineNames || 'N/A'}`,
        });
      });
    }
    if (allowedTypes.includes('Report')) {
      (patient.reports || []).forEach((r) => {
        const fileEntries = extractReportFileEntries(r);
        if (fileEntries.length === 0) {
          sourceRows.push({
            type: 'Report',
            date: r.date || '-',
            title: r.name || r.id || 'Report',
            details: `${r.type || 'Clinical'} · ${r.size || '-'}`,
          });
          return;
        }
        fileEntries.forEach((entry) =>
          sourceRows.push({
            type: 'Report',
            date: r.date || '-',
            title: entry.title,
            details: entry.details,
            link: entry.link,
            linkLabel: entry.linkLabel,
          })
        );
      });
    }
    if (allowedTypes.includes('Follow-up')) {
      (patient.followUps || []).forEach((fu) =>
        sourceRows.push({
          type: 'Follow-up',
          date: fu.date || fu.followUpDate || '-',
          title: fu.id || 'Follow-up',
          details: `${fu.reason || '-'} · ${fu.status || 'Pending'}`,
        })
      );
    }
    if (allowedTypes.includes('Billing')) {
      (patient.bills || []).forEach((b) =>
        sourceRows.push({
          type: 'Billing',
          date: b.date || '-',
          title: b.id || b.title || 'Invoice',
          details: `INR ${Number(b.total || 0).toLocaleString('en-IN')} · ${b.status || '-'}`,
          link: pickDocumentLink(b),
          linkLabel: b.id || b.title || 'Invoice',
        })
      );
    }
    if (allowedTypes.includes('Referral')) {
      (patient.referrals || []).forEach((rf) =>
        sourceRows.push({
          type: 'Referral',
          date: rf.date || '-',
          title: rf.id || 'Referral',
          details: `${rf.doctorName || rf.toName || '-'} · ${rf.reason || '-'}`,
        })
      );
    }
    const ranged = sourceRows.filter((r) => isDateInExportRange(r.date, preset));
    if (!ranged.length) {
      window.alert('No history records found for the selected category and time range.');
      return;
    }
    await buildPdfForPatient(patient, ranged, category, exportRangeLabel(preset));
  };

  const buildAllPatientsPdf = (patientsForExport, rangeLabel) => {
    const doc = new jsPDF('p', 'mm', 'a4');
    const pageW = doc.internal.pageSize.getWidth();
    const pageH = doc.internal.pageSize.getHeight();
    const margin = 12;
    let y = 18;
    const ensureSpace = (need = 10) => {
      if (y + need > pageH - 14) {
        doc.addPage();
        y = 16;
      }
    };

    drawHeaderGradient(doc, 0, 0, pageW, 26);
    doc.setFillColor(...LOGO_ACCENT);
    doc.rect(0, 26, pageW, 2.2, 'F');
    doc.setTextColor(255, 255, 255);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(16);
    doc.text('ALL PATIENT HISTORY', margin, 12.5);
    doc.setFontSize(10);
    doc.text(`Time Range: ${rangeLabel}`, margin, 19);
    doc.text(`Patients: ${patientsForExport.length}`, pageW - margin - 32, 19);
    y = 34;

    patientsForExport.forEach((p, idx) => {
      ensureSpace(22);
      doc.setFillColor(...LOGO_LIGHT);
      doc.rect(margin, y - 4, pageW - margin * 2, 18, 'F');
      doc.setDrawColor(226, 232, 240);
      doc.rect(margin, y - 4, pageW - margin * 2, 18);
      doc.setTextColor(30, 41, 59);
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(11);
      doc.text(`${idx + 1}. ${p.name} (${p.id})`, margin + 3, y + 1);
      doc.setFont('helvetica', 'normal');
      doc.setFontSize(9.5);
      doc.text(`${p.department} | ${p.age}Y | ${p.gender} | ${p.phone}`, margin + 3, y + 6);
      doc.text(
        `P:${p.counts.prescriptions}  R:${p.counts.reports}  FU:${p.counts.followUps}  REF:${p.counts.referrals}  B:${p.counts.bills}`,
        margin + 3,
        y + 11
      );
      y += 21;
    });

    const totalPages = doc.getNumberOfPages();
    for (let page = 1; page <= totalPages; page += 1) {
      doc.setPage(page);
      doc.setTextColor(...LOGO_PRIMARY);
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(9.5);
      doc.text('Powered by Medoho', pageW / 2, pageH - 6, { align: 'center' });
    }
    doc.save(`All_Patient_History_${rangeLabel}_${new Date().toISOString().split('T')[0]}.pdf`);
  };

  const handleDownloadAllConfirm = async ({ preset }) => {
    const rowsInRange = filteredPatients
      .map((p) => ({
        ...p,
        historyRows: p.historyRows.filter((r) => isDateInExportRange(r.date, preset)),
      }))
      .filter((p) => p.historyRows.length > 0);
    if (!rowsInRange.length) {
      window.alert('No patient history data in the selected time range.');
      return;
    }
    buildAllPatientsPdf(rowsInRange, exportRangeLabel(preset));
  };

  const downloadPreviewPrescription = () => {
    if (!previewPrescription?.rx) return;
    const rx = previewPrescription.rx;
    const meds = asArray(rx.medicines)
      .map((m, i) => {
        const dose = m?.dosage || m?.dose || '-';
        const freq = m?.frequency || '-';
        const duration = m?.duration || '-';
        const instruction = m?.instructions || m?.instruction || '-';
        return `${i + 1}. ${m?.name || '-'} | Dose: ${dose} | Freq: ${freq} | Duration: ${duration} | Instruction: ${instruction}`;
      })
      .join('\n');
    const body = [
      `Prescription: ${rx.id || 'RX'}`,
      `Patient: ${previewPrescription.patient?.name || '-'}`,
      `Patient ID: ${previewPrescription.patient?.id || '-'}`,
      `Date: ${rx.date || '-'}`,
      `Doctor: ${rx.doctorName || 'Dr. Practitioner'}`,
      `Diagnosis: ${rx.diagnosis || '-'}`,
      '',
      'Medicines:',
      meds || '-',
      '',
      `Notes: ${rx.notes || 'No additional notes.'}`,
    ].join('\n');
    const blob = new Blob([body], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${rx.id || 'Prescription'}_${previewPrescription.patient?.id || 'Patient'}.txt`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="min-h-screen bg-[#F8FAFC] p-8 lg:p-10">
      <ReportExportModal
        open={downloadAllOpen}
        onClose={() => setDownloadAllOpen(false)}
        onConfirm={handleDownloadAllConfirm}
      />
      <ReportExportModal
        open={Boolean(downloadConfig)}
        onClose={() => setDownloadConfig(null)}
        onConfirm={handlePatientDownloadConfirm}
      />
      <div className="max-w-[1440px] mx-auto">
        <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 mb-8">
          <div>
            <h1 className="text-3xl font-black text-[#1E293B] tracking-tight mb-2 flex items-center gap-2">
              <FileClock size={28} className="text-[#1a6b8a]" /> Patient History
            </h1>
            <p className="text-[#64748B] font-medium">Complete historical records for all patients in one place.</p>
          </div>
          <button
            type="button"
            onClick={() => setDownloadAllOpen(true)}
            className="bg-white border-2 border-[#E2E8F0] text-[#64748B] hover:text-[#1E293B] hover:border-[#CBD5E1] py-3.5 px-6 rounded-2xl font-black text-sm tracking-wide flex items-center gap-2 hover:scale-[1.02] transition-all shadow-sm"
          >
            <Download size={18} /> Download Excel
          </button>
        </div>

        <div className="mb-6 flex flex-wrap items-center gap-3">
          <div className="relative max-w-xl w-full md:w-[520px]">
            <Search size={18} className="absolute left-4 top-1/2 -translate-y-1/2 text-[#94A3B8]" />
            <input
              type="text"
              placeholder="Search by patient name, id, department..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full bg-white border border-[#E2E8F0] rounded-2xl py-3.5 px-12 outline-none shadow-sm focus:border-[#1a6b8a] focus:ring-4 focus:ring-[#1a6b8a]/10 transition-all font-medium"
            />
          </div>
          <div className="flex items-center gap-2 bg-white border border-[#E2E8F0] rounded-2xl px-4 py-2.5">
            <Calendar size={16} className="text-[#1a6b8a]" />
            <input
              type="date"
              value={listDateFilter}
              onChange={(e) => setListDateFilter(e.target.value)}
              className="bg-transparent border-none outline-none text-[13px] font-bold text-[#1E293B] cursor-pointer"
              aria-label="Filter patient history by date"
            />
            {listDateFilter && (
              <button
                type="button"
                onClick={() => setListDateFilter('')}
                className="text-[#94A3B8] hover:text-[#1a6b8a] transition-colors"
                aria-label="Clear date filter"
              >
                <X size={15} />
              </button>
            )}
          </div>
        </div>

        <div className="space-y-4">
          {filteredPatients.length === 0 ? (
            <div className="bg-white border border-[#E2E8F0] rounded-3xl p-10 text-center text-[#94A3B8] font-bold">
              No patients found for the current search/date filter.
            </div>
          ) : (
            filteredPatients.map((p) => (
              <div key={p.id} className="bg-white border border-[#E2E8F0] rounded-3xl p-5 shadow-sm flex flex-col lg:flex-row gap-4 lg:items-center justify-between">
                <div className="flex items-start gap-4 min-w-0 w-full">
                  <img
                    src={`https://ui-avatars.com/api/?name=${encodeURIComponent(p.name)}&background=1a6b8a&color=fff&size=128&bold=true`}
                    alt={p.name}
                    className="w-14 h-14 rounded-2xl object-cover shadow-sm border border-[#E2E8F0]"
                  />
                  <div className="min-w-0 flex-1">
                    <h3 className="text-[17px] font-black text-[#1E293B] leading-tight">{p.name}</h3>
                    <p className="text-[12px] font-bold text-[#64748B] mt-1">{p.id} · {p.age}Y · {p.gender}</p>
                    <p className="text-[12px] font-semibold text-[#94A3B8] mt-1 truncate">
                      {p.department} · {p.phone} · Joined {p.joinDate}
                    </p>
                    <div className="flex flex-wrap items-center gap-2 mt-2 w-full">
                      <span
                        title="Total prescriptions"
                        className="text-[10px] font-black bg-[#F8FAFC] border border-[#E2E8F0] rounded-full px-2.5 py-1 inline-flex items-center gap-1.5"
                      >
                        <FileText size={12} className="text-[#0f766e]" /> {p.counts.prescriptions}
                      </span>
                      <span
                        title="Total reports"
                        className="text-[10px] font-black bg-[#F8FAFC] border border-[#E2E8F0] rounded-full px-2.5 py-1 inline-flex items-center gap-1.5"
                      >
                        <FileSearch size={12} className="text-[#1a6b8a]" /> {p.counts.reports}
                      </span>
                      <span
                        title="Total follow-ups"
                        className="text-[10px] font-black bg-[#F8FAFC] border border-[#E2E8F0] rounded-full px-2.5 py-1 inline-flex items-center gap-1.5"
                      >
                        <Calendar size={12} className="text-[#4f46e5]" /> {p.counts.followUps}
                      </span>
                      <span
                        title="Total referrals"
                        className="text-[10px] font-black bg-[#F8FAFC] border border-[#E2E8F0] rounded-full px-2.5 py-1 inline-flex items-center gap-1.5"
                      >
                        <Users2 size={12} className="text-[#ea580c]" /> {p.counts.referrals}
                      </span>
                      <span
                        title="Total clinic visits (how many times the patient was seen)"
                        className="text-[10px] font-black bg-[#E8F5F9] text-[#1a6b8a] border border-[#cfe9f1] rounded-full px-2.5 py-1 inline-flex items-center gap-1.5"
                      >
                        <CalendarClock size={12} className="text-[#1a6b8a]" />
                        Total Visits: {p.visitCount}
                      </span>
                      <div className="ml-auto flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => {
                            setActiveViewTab('Prescription');
                            setSelectedPatient(p);
                          }}
                          className="bg-white border border-[#E2E8F0] text-[#1a6b8a] py-1.5 px-3 rounded-xl text-[11px] font-black flex items-center gap-1.5 hover:border-[#1a6b8a] hover:bg-[#1a6b8a]/5"
                        >
                          <Eye size={14} /> View
                        </button>
                        <div className="relative">
                          <button
                            type="button"
                            onClick={() => setDownloadMenuFor(downloadMenuFor === p.id ? null : p.id)}
                            className="bg-gradient-to-r from-[#1a6b8a] to-[#2ab5b5] text-white py-1.5 px-3 rounded-xl text-[11px] font-black flex items-center gap-1.5 hover:brightness-105"
                          >
                            <Download size={14} /> Download History <ChevronDown size={13} />
                          </button>
                          {downloadMenuFor === p.id && (
                            <div className="absolute right-0 mt-2 w-44 bg-white border border-[#E2E8F0] rounded-xl shadow-xl z-20 overflow-hidden">
                              {['All', 'Prescription', 'Reports', 'Follow-ups', 'Billing', 'Referral'].map((opt) => (
                                <button
                                  key={opt}
                                  type="button"
                                  onClick={() => handleCategoryPick(p, opt)}
                                  className="w-full text-left px-3.5 py-2.5 text-[12px] font-bold text-[#1E293B] hover:bg-[#F8FAFC]"
                                >
                                  {opt}
                                </button>
                              ))}
                            </div>
                          )}
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            ))
          )}
        </div>
      </div>

      {selectedPatient && (
        <div className="fixed inset-0 z-[260] bg-slate-900/50 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white border border-[#E2E8F0] rounded-3xl shadow-2xl w-full max-w-4xl max-h-[90vh] overflow-hidden">
            <div className="px-6 py-4 border-b border-[#E2E8F0] bg-gradient-to-r from-[#1a6b8a] to-[#2ab5b5] text-white flex items-center justify-between">
              <h2 className="text-[17px] font-black tracking-tight">
                {selectedPatient.name} · Complete History
              </h2>
              <button
                type="button"
                onClick={() => setSelectedPatient(null)}
                className="w-9 h-9 rounded-xl bg-white/15 hover:bg-white/25 flex items-center justify-center"
              >
                <X size={18} />
              </button>
            </div>
            <div className="p-5 overflow-y-auto max-h-[calc(90vh-74px)]">
              <div className="flex flex-wrap gap-2 mb-4">
                {viewTabs.map((tab) => (
                  <button
                    key={tab}
                    type="button"
                    onClick={() => setActiveViewTab(tab)}
                    className={`px-3.5 py-2 rounded-xl text-[12px] font-black border transition-all ${
                      activeViewTab === tab
                        ? 'bg-gradient-to-r from-[#1a6b8a] to-[#2ab5b5] text-white border-transparent'
                        : 'bg-white text-[#475569] border-[#E2E8F0] hover:border-[#1a6b8a] hover:text-[#1a6b8a]'
                    }`}
                  >
                    {tab === 'Report' ? 'Reports' : tab}
                  </button>
                ))}
              </div>
              <div className="space-y-3">
                {selectedPatient.historyRows
                  .filter((r) => r.type === activeViewTab)
                  .map((r, i) => (
                  <div key={`${selectedPatient.id}-${i}`} className="border border-[#E2E8F0] rounded-2xl p-4 bg-[#F8FAFC]">
                    <div className="flex flex-wrap items-center justify-between gap-2 mb-1.5">
                      <div className="flex flex-wrap items-center gap-2">
                      <span className={`text-[10px] font-black uppercase px-2.5 py-1 rounded-full border ${typeStyles[r.type] || typeStyles.Profile}`}>
                        {r.type}
                      </span>
                      <span className="text-[11px] font-bold text-[#64748B] inline-flex items-center gap-1">
                        <Calendar size={11} /> {r.date}
                      </span>
                      </div>
                      {r.type === 'Prescription' && r.source ? (
                        <button
                          type="button"
                          onClick={() => setPreviewPrescription({ patient: selectedPatient, rx: r.source })}
                          className="bg-white border border-[#E2E8F0] text-[#0f766e] py-1.5 px-3 rounded-xl text-[11px] font-black flex items-center gap-1.5 hover:border-[#0f766e] hover:bg-[#0f766e]/5"
                        >
                          <Eye size={13} /> View
                        </button>
                      ) : null}
                      {r.type === 'Report' && r.source ? (
                        <button
                          type="button"
                          onClick={() =>
                            setPreviewReport({
                              ...r.source,
                              patientName: selectedPatient.name,
                              patientId: selectedPatient.id,
                            })
                          }
                          className="bg-white border border-[#E2E8F0] text-[#1a6b8a] py-1.5 px-3 rounded-xl text-[11px] font-black flex items-center gap-1.5 hover:border-[#1a6b8a] hover:bg-[#1a6b8a]/5"
                        >
                          <Eye size={13} /> View
                        </button>
                      ) : null}
                      {r.type === 'Follow-up' && r.source ? (
                        <button
                          type="button"
                          onClick={() =>
                            setPreviewFollowUp({
                              patient: selectedPatient,
                              followUp: r.source,
                            })
                          }
                          className="bg-white border border-[#E2E8F0] text-[#0f766e] py-1.5 px-3 rounded-xl text-[11px] font-black flex items-center gap-1.5 hover:border-[#0f766e] hover:bg-[#0f766e]/5"
                        >
                          <Eye size={13} /> View
                        </button>
                      ) : null}
                      {r.type === 'Referral' && r.source ? (
                        <button
                          type="button"
                          onClick={() =>
                            setPreviewReferral({
                              patient: selectedPatient,
                              referral: r.source,
                            })
                          }
                          className="bg-white border border-[#E2E8F0] text-[#9a3412] py-1.5 px-3 rounded-xl text-[11px] font-black flex items-center gap-1.5 hover:border-[#9a3412] hover:bg-[#9a3412]/5"
                        >
                          <Eye size={13} /> View
                        </button>
                      ) : null}
                      {r.type === 'Billing' && r.source ? (
                        <button
                          type="button"
                          onClick={() =>
                            setPreviewBilling({
                              patient: selectedPatient,
                              bill: r.source,
                            })
                          }
                          className="bg-white border border-[#E2E8F0] text-[#6d28d9] py-1.5 px-3 rounded-xl text-[11px] font-black flex items-center gap-1.5 hover:border-[#6d28d9] hover:bg-[#6d28d9]/5"
                        >
                          <Eye size={13} /> View
                        </button>
                      ) : null}
                    </div>
                    {r.link ? (
                      <a
                        href={r.link}
                        download={r.title || 'document'}
                        target="_blank"
                        rel="noreferrer"
                        className="text-[13px] font-black text-[#1a6b8a] mb-1 inline-block underline decoration-[#2ab5b5]/80 underline-offset-2 hover:text-[#2ab5b5]"
                      >
                        {r.title}
                      </a>
                    ) : (
                      <p className="text-[13px] font-black text-[#1E293B] mb-1">{r.title}</p>
                    )}
                    <p className="text-[12px] text-[#64748B] font-medium">{r.details}</p>
                  </div>
                ))}
                {selectedPatient.historyRows.filter((r) => r.type === activeViewTab).length === 0 && (
                  <div className="border border-dashed border-[#E2E8F0] rounded-2xl p-8 text-center text-[#94A3B8] font-bold">
                    No {activeViewTab === 'Report' ? 'reports' : activeViewTab.toLowerCase()} records for this patient.
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      )}
      <ReportPreviewModal report={previewReport} onClose={() => setPreviewReport(null)} />
      {previewFollowUp && (
        <div className="fixed inset-0 z-[300] bg-slate-900/55 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="relative w-full max-w-2xl max-h-[92vh] overflow-hidden rounded-[26px] shadow-2xl border border-[#E2E8F0] flex flex-col bg-white">
            <div className="bg-gradient-to-r from-[#2ab5b5] to-[#1a6b8a] px-6 py-5 flex items-start justify-between gap-4 shrink-0">
              <div>
                <p className="text-[10px] font-black uppercase tracking-[0.2em] text-cyan-100">Follow-up</p>
                <h3 className="text-white text-xl font-black leading-tight mt-1">{previewFollowUp.followUp?.id || 'Follow-up Details'}</h3>
                <p className="text-cyan-100 text-xs font-bold mt-1.5">
                  {previewFollowUp.patient?.name || '-'} · ID: {previewFollowUp.patient?.id || '-'}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setPreviewFollowUp(null)}
                className="h-9 w-9 rounded-xl bg-white/15 text-white hover:bg-white/25 flex items-center justify-center"
                aria-label="Close follow-up preview"
              >
                <X size={18} />
              </button>
            </div>

            <div className="p-5 sm:p-6 overflow-y-auto space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="rounded-2xl border border-[#E2E8F0] bg-[#F8FAFC] p-4">
                  <p className="text-[10px] font-black uppercase tracking-widest text-[#94A3B8] mb-1.5">Date</p>
                  <p className="text-sm font-black text-[#1E293B]">{previewFollowUp.followUp?.date || previewFollowUp.followUp?.followUpDate || '-'}</p>
                </div>
                <div className="rounded-2xl border border-[#E2E8F0] bg-[#F8FAFC] p-4">
                  <p className="text-[10px] font-black uppercase tracking-widest text-[#94A3B8] mb-1.5">Status</p>
                  <p className="text-sm font-black text-[#1E293B]">{previewFollowUp.followUp?.status || 'Pending'}</p>
                </div>
              </div>

              <div className="rounded-2xl border border-[#E2E8F0] bg-[#F8FAFC] p-4">
                <p className="text-[10px] font-black uppercase tracking-widest text-[#94A3B8] mb-1.5">Reason</p>
                <p className="text-sm font-bold text-[#1E293B] leading-relaxed">{previewFollowUp.followUp?.reason || '-'}</p>
              </div>

              <div className="rounded-2xl border border-[#E2E8F0] bg-[#F8FAFC] p-4">
                <p className="text-[10px] font-black uppercase tracking-widest text-[#94A3B8] mb-1.5">Notes</p>
                <p className="text-sm font-medium text-[#334155] leading-relaxed">
                  {previewFollowUp.followUp?.notes || previewFollowUp.followUp?.advice || previewFollowUp.followUp?.comment || 'No additional notes.'}
                </p>
              </div>
            </div>
          </div>
        </div>
      )}
      {previewReferral && (
        <div className="fixed inset-0 z-[300] bg-slate-900/55 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="relative w-full max-w-2xl max-h-[92vh] overflow-hidden rounded-[26px] shadow-2xl border border-[#E2E8F0] flex flex-col bg-white">
            <div className="bg-gradient-to-r from-[#2ab5b5] to-[#1a6b8a] px-6 py-5 flex items-start justify-between gap-4 shrink-0">
              <div>
                <p className="text-[10px] font-black uppercase tracking-[0.2em] text-cyan-100">Referral</p>
                <h3 className="text-white text-xl font-black leading-tight mt-1">{previewReferral.referral?.id || 'Referral Details'}</h3>
                <p className="text-cyan-100 text-xs font-bold mt-1.5">
                  {previewReferral.patient?.name || '-'} · ID: {previewReferral.patient?.id || '-'}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setPreviewReferral(null)}
                className="h-9 w-9 rounded-xl bg-white/15 text-white hover:bg-white/25 flex items-center justify-center"
                aria-label="Close referral preview"
              >
                <X size={18} />
              </button>
            </div>

            <div className="p-5 sm:p-6 overflow-y-auto space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="rounded-2xl border border-[#E2E8F0] bg-[#F8FAFC] p-4">
                  <p className="text-[10px] font-black uppercase tracking-widest text-[#94A3B8] mb-1.5">Date</p>
                  <p className="text-sm font-black text-[#1E293B]">{previewReferral.referral?.date || '-'}</p>
                </div>
                <div className="rounded-2xl border border-[#E2E8F0] bg-[#F8FAFC] p-4">
                  <p className="text-[10px] font-black uppercase tracking-widest text-[#94A3B8] mb-1.5">Referred To</p>
                  <p className="text-sm font-black text-[#1E293B]">
                    {previewReferral.referral?.doctorName || previewReferral.referral?.toName || '-'}
                  </p>
                </div>
              </div>

              <div className="rounded-2xl border border-[#E2E8F0] bg-[#F8FAFC] p-4">
                <p className="text-[10px] font-black uppercase tracking-widest text-[#94A3B8] mb-1.5">Reason</p>
                <p className="text-sm font-bold text-[#1E293B] leading-relaxed">{previewReferral.referral?.reason || '-'}</p>
              </div>

              <div className="rounded-2xl border border-[#E2E8F0] bg-[#F8FAFC] p-4">
                <p className="text-[10px] font-black uppercase tracking-widest text-[#94A3B8] mb-1.5">Notes</p>
                <p className="text-sm font-medium text-[#334155] leading-relaxed">
                  {previewReferral.referral?.notes || previewReferral.referral?.comment || 'No additional notes.'}
                </p>
              </div>
            </div>
          </div>
        </div>
      )}
      {previewBilling && (
        <div className="fixed inset-0 z-[300] bg-slate-900/55 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="relative w-full max-w-[800px] max-h-[92vh] overflow-hidden rounded-[24px] shadow-2xl border border-[#E2E8F0] flex flex-col bg-white">
            <div className="p-4 px-6 flex items-center justify-between shrink-0 bg-gradient-to-br from-[#1a6b8a] to-[#2ab5b5] rounded-t-[24px] gap-4">
              <div className="min-w-0">
                <h3 className="text-white text-[18px] font-black tracking-tight truncate">
                  Invoice Preview {previewBilling.bill?.id || previewBilling.bill?.title || 'Invoice'} • {previewBilling.patient?.name || '-'}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setPreviewBilling(null)}
                className="h-8 w-8 rounded-lg bg-white/20 text-white hover:bg-white/30 flex items-center justify-center shrink-0"
                aria-label="Close billing preview"
              >
                <X size={16} />
              </button>
            </div>

            <div className="overflow-y-auto bg-[#f3f4f6] p-5 sm:p-6 space-y-4">
              <div className="rounded-2xl bg-gradient-to-r from-[#1a6b8a] to-[#2ab5b5] px-6 py-5 text-white">
                <div className="flex items-start justify-between gap-4">
                  <div>
                    <p className="text-4xl font-black leading-none">Medoho</p>
                    <p className="text-sm font-semibold mt-2">Medoho Health Clinic</p>
                    <p className="text-xs text-cyan-100 mt-1">Ahmedabad, Gujarat</p>
                    <p className="text-xs text-cyan-100 mt-1">{previewBilling.patient?.phone || '-'}</p>
                  </div>
                  <div className="text-right">
                    <p className="text-3xl font-black uppercase">Invoice</p>
                    <p className="text-lg font-black mt-1">{previewBilling.bill?.id || 'INV-0000'}</p>
                    <p className="inline-flex mt-2 rounded-full bg-white/90 px-3 py-1 text-xs font-black text-emerald-700">
                      {String(previewBilling.bill?.status || 'Pending').toUpperCase()}
                    </p>
                  </div>
                </div>
                <div className="mt-5 grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
                  <div>
                    <p className="text-cyan-100 uppercase tracking-wider font-black">Invoice Date</p>
                    <p className="font-black mt-1">{previewBilling.bill?.date || '-'}</p>
                  </div>
                  <div>
                    <p className="text-cyan-100 uppercase tracking-wider font-black">Attending Doctor</p>
                    <p className="font-black mt-1">{previewBilling.patient?.doctorName || 'Dr. Assigned'}</p>
                  </div>
                  <div>
                    <p className="text-cyan-100 uppercase tracking-wider font-black">Department</p>
                    <p className="font-black mt-1">{previewBilling.patient?.department || '-'}</p>
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="rounded-2xl border border-[#CBD5E1] bg-white p-4">
                  <p className="text-[11px] font-black uppercase tracking-widest text-[#64748B] mb-3">Patient Information</p>
                  <div className="space-y-2 text-sm">
                    <p className="flex justify-between gap-4"><span className="text-[#64748B]">Name</span><span className="font-black text-[#0F172A]">{previewBilling.patient?.name || '-'}</span></p>
                    <p className="flex justify-between gap-4"><span className="text-[#64748B]">Patient ID</span><span className="font-black text-[#0F172A]">{previewBilling.patient?.id || '-'}</span></p>
                    <p className="flex justify-between gap-4"><span className="text-[#64748B]">Age</span><span className="font-black text-[#0F172A]">{previewBilling.patient?.age || '-'}</span></p>
                    <p className="flex justify-between gap-4"><span className="text-[#64748B]">Gender</span><span className="font-black text-[#0F172A]">{previewBilling.patient?.gender || '-'}</span></p>
                    <p className="flex justify-between gap-4"><span className="text-[#64748B]">Phone</span><span className="font-black text-[#0F172A]">{previewBilling.patient?.phone || '-'}</span></p>
                  </div>
                </div>

                <div className="rounded-2xl border border-[#CBD5E1] bg-white p-4">
                  <p className="text-[11px] font-black uppercase tracking-widest text-[#64748B] mb-3">Billing Summary</p>
                  <div className="space-y-2 text-sm">
                    <p className="flex justify-between gap-4"><span className="text-[#64748B]">Invoice No.</span><span className="font-black text-[#0F172A]">{previewBilling.bill?.id || '-'}</span></p>
                    <p className="flex justify-between gap-4"><span className="text-[#64748B]">Issue Date</span><span className="font-black text-[#0F172A]">{previewBilling.bill?.date || '-'}</span></p>
                    <p className="flex justify-between gap-4"><span className="text-[#64748B]">Status</span><span className="font-black text-emerald-700">{previewBilling.bill?.status || 'Pending'}</span></p>
                    <p className="flex justify-between gap-4"><span className="text-[#64748B]">Payment via</span><span className="font-black text-[#0F172A]">{previewBilling.bill?.paymentMode || previewBilling.bill?.mode || 'Cash'}</span></p>
                    <p className="pt-2 mt-2 border-t border-[#E2E8F0] flex justify-between gap-4 text-base"><span className="font-black text-[#0F172A]">Total</span><span className="font-black text-[#0B5F7A]">₹{Number(previewBilling.bill?.total || 0).toLocaleString('en-IN')}</span></p>
                  </div>
                </div>
              </div>

              <div className="rounded-2xl border border-[#CBD5E1] bg-white overflow-hidden">
                <div className="bg-[#1a6b8a] text-white px-4 py-2.5 grid grid-cols-12 text-[11px] font-black uppercase tracking-widest">
                  <p className="col-span-1">#</p>
                  <p className="col-span-7">Fee Type</p>
                  <p className="col-span-4 text-right">Amount</p>
                </div>
                {(asArray(previewBilling.bill?.items).length ? asArray(previewBilling.bill?.items) : [{ desc: previewBilling.bill?.title || 'Consultation Fee', price: previewBilling.bill?.total || 0 }]).map((item, idx) => (
                  <div key={`bill-line-${idx}`} className="px-4 py-3 grid grid-cols-12 text-sm border-t border-[#E2E8F0]">
                    <p className="col-span-1 font-bold text-[#0F172A]">{idx + 1}</p>
                    <p className="col-span-7 font-bold text-[#0F172A]">{item?.desc || item?.name || 'Service Charge'}</p>
                    <p className="col-span-4 font-black text-[#0F172A] text-right">₹{Number(item?.price || 0).toLocaleString('en-IN')}</p>
                  </div>
                ))}
                <div className="px-4 py-3 bg-gradient-to-r from-[#1a6b8a] to-[#2ab5b5] text-white flex justify-between items-center">
                  <p className="font-black">Total Amount</p>
                  <p className="font-black text-lg">₹{Number(previewBilling.bill?.total || 0).toLocaleString('en-IN')}</p>
                </div>
              </div>

              <div className="rounded-2xl border border-emerald-100 bg-emerald-50 p-4 flex items-center justify-between gap-4">
                <div>
                  <p className="text-[10px] font-black uppercase tracking-widest text-emerald-700">Payment Mode</p>
                  <p className="text-xl font-black text-emerald-800 mt-1">{previewBilling.bill?.paymentMode || previewBilling.bill?.mode || 'Cash'}</p>
                  <p className="text-xs font-semibold text-emerald-700 mt-1">Payment received details</p>
                </div>
                <div className="text-right">
                  <p className="text-[10px] font-black uppercase tracking-widest text-emerald-700">Amount Paid</p>
                  <p className="text-3xl font-black text-emerald-700 mt-1">₹{Number(previewBilling.bill?.total || 0).toLocaleString('en-IN')}</p>
                </div>
              </div>

              <div className="sticky bottom-0 -mx-5 sm:-mx-6 bg-white/95 backdrop-blur border-t border-[#E2E8F0] px-5 sm:px-6 py-3 flex justify-end gap-3">
                <button
                  type="button"
                  onClick={() => setPreviewBilling(null)}
                  className="px-6 py-2.5 rounded-xl border border-[#CBD5E1] text-[#334155] font-black text-sm hover:bg-slate-50"
                >
                  Close
                </button>
                <button
                  type="button"
                  className="px-6 py-2.5 rounded-xl bg-gradient-to-r from-[#1a6b8a] to-[#2ab5b5] text-white font-black text-sm inline-flex items-center gap-2 hover:opacity-95"
                >
                  <Download size={16} /> Download PDF
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {previewPrescription && (
        <div className="fixed inset-0 z-[300] bg-slate-900/50 backdrop-blur-[2px] flex items-center justify-center p-3 sm:p-6">
          <div className="bg-white w-full max-w-2xl max-h-[92vh] rounded-2xl shadow-2xl shadow-slate-900/10 flex flex-col overflow-hidden border border-slate-200/80 animate-in zoom-in-95 duration-200">
            <div className="bg-gradient-to-br from-[#0d9488] to-[#0f766e] p-5 sm:p-6 text-white relative shrink-0">
              <button
                type="button"
                onClick={() => setPreviewPrescription(null)}
                className="absolute top-4 right-4 w-9 h-9 rounded-full bg-white/15 flex items-center justify-center hover:bg-white/25 transition-colors"
                aria-label="Close"
              >
                <X size={18} />
              </button>
              <div className="flex items-start gap-4 pr-10">
                <div className="w-12 h-12 rounded-2xl bg-white/15 flex items-center justify-center shrink-0">
                  <FileText size={22} />
                </div>
                <div>
                  <p className="text-[10px] font-black uppercase tracking-[0.2em] text-emerald-100 mb-1">
                    {previewPrescription.rx.id || 'RX'}
                  </p>
                  <h3 className="text-xl font-black tracking-tight">{previewPrescription.patient.name}</h3>
                  <p className="text-xs font-bold text-emerald-100 mt-1 flex flex-wrap gap-x-3 gap-y-1">
                    <span>{previewPrescription.rx.date || '-'}</span>
                    <span>ID: {previewPrescription.patient.id}</span>
                  </p>
                </div>
              </div>
            </div>
            <div className="p-5 sm:p-6 overflow-y-auto space-y-5 flex-1 min-h-0">
              <div className="flex items-center gap-2 text-sm font-bold text-[#64748B]">
                <Stethoscope size={16} className="text-[#0f766e]" />
                <span>{previewPrescription.rx.doctorName || 'Dr. Practitioner'}</span>
              </div>

              <div>
                <p className="text-[10px] font-black text-[#94A3B8] uppercase tracking-widest mb-2">Diagnosis</p>
                <p className="text-sm font-bold text-[#1E293B] leading-relaxed">{previewPrescription.rx.diagnosis || '—'}</p>
              </div>

              <div>
                <p className="text-[10px] font-black text-[#94A3B8] uppercase tracking-widest mb-3 flex items-center gap-2">
                  <Pill size={14} /> Medicines
                </p>
                <div className="space-y-3">
                  {asArray(previewPrescription.rx.medicines).length === 0 ? (
                    <p className="text-sm text-slate-400 italic">No medicines listed.</p>
                  ) : (
                    asArray(previewPrescription.rx.medicines).map((m, idx) => (
                      <div
                        key={`hist-rx-med-${idx}`}
                        className="bg-slate-50 border border-slate-100 rounded-2xl p-4 text-left"
                      >
                        <p className="font-black text-[#1E293B] text-sm mb-2">
                          {idx + 1}. {m?.name || '—'}
                        </p>
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs font-bold text-[#64748B]">
                          <p>
                            <span className="text-[#94A3B8] font-black uppercase text-[9px] tracking-wider block mb-0.5">
                              Dose
                            </span>
                            {m?.dosage || m?.dose || '—'}
                          </p>
                          <p>
                            <span className="text-[#94A3B8] font-black uppercase text-[9px] tracking-wider block mb-0.5">
                              Duration
                            </span>
                            {m?.duration || '—'}
                          </p>
                          <p>
                            <span className="text-[#94A3B8] font-black uppercase text-[9px] tracking-wider block mb-0.5">
                              Frequency
                            </span>
                            {m?.frequency || '—'}
                          </p>
                          <p>
                            <span className="text-[#94A3B8] font-black uppercase text-[9px] tracking-wider block mb-0.5">
                              Instruction
                            </span>
                            {m?.instructions || m?.instruction || '—'}
                          </p>
                        </div>
                      </div>
                    ))
                  )}
                </div>
              </div>

              <div className="rounded-xl border border-amber-200 bg-amber-50/60 p-4">
                <p className="text-[10px] font-black uppercase tracking-widest text-amber-700 mb-1">Doctor Notes / Advice</p>
                <p className="text-sm font-medium text-slate-700">{previewPrescription.rx.notes || 'No additional notes.'}</p>
              </div>
            </div>
            <div className="p-4 sm:p-5 border-t border-slate-200 bg-white/90 flex items-center gap-3">
              <button
                type="button"
                onClick={downloadPreviewPrescription}
                className="flex-1 py-3.5 rounded-2xl bg-[#0f766e] text-white font-black text-[11px] uppercase tracking-widest flex items-center justify-center gap-2 hover:brightness-105 transition-all"
              >
                <Download size={16} /> Download
              </button>
              <button
                type="button"
                onClick={() => setPreviewPrescription(null)}
                className="flex-1 py-3.5 rounded-2xl border-2 border-slate-200 text-[#1E293B] font-black text-[11px] uppercase tracking-widest hover:bg-slate-50 transition-all"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}

    </div>
  );
};

export default HistoryPage;

