import React, { useMemo, useState } from 'react';
import { Download, FileClock, Search, Calendar, Eye, X, ChevronDown } from 'lucide-react';
import { jsPDF } from 'jspdf';
import { getPatientList } from '../patients/mockPatientStore';
import { matchesMultiWordQuery } from '../../utils/textSearch';
import { parseRecordDate, isDateInExportRange, exportRangeLabel } from '../../utils/exportDateRange';
import ReportExportModal from '../reports/components/ReportExportModal';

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
          });
        });
      });

      followUps.forEach((fu) => {
        historyRows.push({
          type: 'Follow-up',
          date: fu.date || fu.followUpDate || '-',
          title: fu.id || 'Follow-up',
          details: `${fu.reason || '-'} · ${fu.status || 'Pending'}`,
        });
      });

      referrals.forEach((rf) => {
        historyRows.push({
          type: 'Referral',
          date: rf.date || '-',
          title: rf.id || 'Referral',
          details: `${rf.doctorName || rf.toName || '-'} · ${rf.reason || '-'}`,
        });
      });

      bills.forEach((b) => {
        const billLink = pickDocumentLink(b);
        historyRows.push({
          type: 'Billing',
          date: b.date || '-',
          title: b.id || b.title || 'Invoice',
          details: `INR ${Number(b.total || 0).toLocaleString('en-IN')} · ${b.status || '-'}`,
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
            className="bg-gradient-to-r from-[#1a6b8a] to-[#2ab5b5] text-white py-3.5 px-7 rounded-2xl font-black text-sm tracking-wide flex items-center gap-2 shadow-lg shadow-[#1a6b8a]/20 hover:brightness-105 transition-all"
          >
            <Download size={18} /> Download All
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
                <div className="flex items-start gap-4 min-w-0">
                  <img
                    src={`https://ui-avatars.com/api/?name=${encodeURIComponent(p.name)}&background=1a6b8a&color=fff&size=128&bold=true`}
                    alt={p.name}
                    className="w-14 h-14 rounded-2xl object-cover shadow-sm border border-[#E2E8F0]"
                  />
                  <div className="min-w-0">
                    <h3 className="text-[17px] font-black text-[#1E293B] leading-tight">{p.name}</h3>
                    <p className="text-[12px] font-bold text-[#64748B] mt-1">{p.id} · {p.age}Y · {p.gender}</p>
                    <p className="text-[12px] font-semibold text-[#94A3B8] mt-1 truncate">
                      {p.department} · {p.phone} · Joined {p.joinDate}
                    </p>
                    <div className="flex flex-wrap gap-2 mt-2">
                      <span className="text-[10px] font-black bg-[#F8FAFC] border border-[#E2E8F0] rounded-full px-2.5 py-1">P: {p.counts.prescriptions}</span>
                      <span className="text-[10px] font-black bg-[#F8FAFC] border border-[#E2E8F0] rounded-full px-2.5 py-1">R: {p.counts.reports}</span>
                      <span className="text-[10px] font-black bg-[#F8FAFC] border border-[#E2E8F0] rounded-full px-2.5 py-1">FU: {p.counts.followUps}</span>
                      <span className="text-[10px] font-black bg-[#F8FAFC] border border-[#E2E8F0] rounded-full px-2.5 py-1">REF: {p.counts.referrals}</span>
                      <span className="text-[10px] font-black bg-[#E8F5F9] text-[#1a6b8a] border border-[#cfe9f1] rounded-full px-2.5 py-1">Total: {p.counts.total}</span>
                    </div>
                  </div>
                </div>
                <div className="flex items-center gap-2 sm:gap-3 shrink-0">
                  <button
                    type="button"
                    onClick={() => {
                      setActiveViewTab('Prescription');
                      setSelectedPatient(p);
                    }}
                    className="bg-white border border-[#E2E8F0] text-[#1a6b8a] py-2.5 px-4 rounded-xl text-[12px] font-black flex items-center gap-2 hover:border-[#1a6b8a] hover:bg-[#1a6b8a]/5"
                  >
                    <Eye size={14} /> View
                  </button>
                  <div className="relative">
                    <button
                      type="button"
                      onClick={() => setDownloadMenuFor(downloadMenuFor === p.id ? null : p.id)}
                      className="bg-gradient-to-r from-[#1a6b8a] to-[#2ab5b5] text-white py-2.5 px-4 rounded-xl text-[12px] font-black flex items-center gap-2 hover:brightness-105"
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
                    <div className="flex flex-wrap items-center gap-2 mb-1.5">
                      <span className={`text-[10px] font-black uppercase px-2.5 py-1 rounded-full border ${typeStyles[r.type] || typeStyles.Profile}`}>
                        {r.type}
                      </span>
                      <span className="text-[11px] font-bold text-[#64748B] inline-flex items-center gap-1">
                        <Calendar size={11} /> {r.date}
                      </span>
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

    </div>
  );
};

export default HistoryPage;

