import React, { useState, useEffect, useMemo } from 'react';
import {
  Plus,
  Search,
  FileText,
  Download,
  Eye,
  User,
  Calendar,
  FileSearch,
  Filter,
  Trash2,
  CheckCircle2,
  X,
} from 'lucide-react';
import ExcelJS from 'exceljs';

import { getPatientList } from '../../patients/mockPatientStore';
import { matchesMultiWordQuery } from '../../../utils/textSearch';
import { filterReportsForExport, reportMatchesListDate, formatReportDateForDisplay } from '../reportExportHelpers';
import { exportRangeLabel } from '../../../utils/exportDateRange';
import ReportExportModal from '../components/ReportExportModal';
import ReportPreviewModal from '../components/ReportPreviewModal';
import ReportUploadModal from '../components/ReportUploadModal';
import { downloadReportAsPdf } from '../downloadReportPdf';

const brandBtn =
  'bg-gradient-to-r from-[#2ab5b5] to-[#1a6b8a] text-white shadow-lg shadow-[#1a6b8a]/20 hover:brightness-105 transition-all';
const getReportDownloadHref = (report) => {
  const raw =
    report?.downloadUrl ||
    report?.documentUrl ||
    report?.fileUrl ||
    report?.url ||
    report?.previewUrl ||
    (Array.isArray(report?.images) && report.images.length ? report.images[0] : '');
  const src = String(raw || '');
  if (!src) return '';
  if (src.startsWith('data:')) {
    const commaIndex = src.indexOf(',');
    if (commaIndex === -1) return '';
    return `data:application/octet-stream;base64,${src.slice(commaIndex + 1)}`;
  }
  return src;
};

const ReportListPage = () => {
  const [reports, setReports] = useState([]);
  const [searchTerm, setSearchTerm] = useState('');
  const [filterCategory, setFilterCategory] = useState('All');
  const [listDateFilter, setListDateFilter] = useState('');
  const [exportModalOpen, setExportModalOpen] = useState(false);
  const [uploadModalOpen, setUploadModalOpen] = useState(false);
  const [previewReport, setPreviewReport] = useState(null);
  const [listVersion, setListVersion] = useState(0);

  useEffect(() => {
    const patients = getPatientList();
    const allReports = [];

    patients.forEach((patient) => {
      if (patient.reports && Array.isArray(patient.reports)) {
        patient.reports.forEach((report) => {
          allReports.push({
            ...report,
            patientName: patient.name,
            patientId: patient.id,
          });
        });
      }
    });

    allReports.sort((a, b) => new Date(b.date) - new Date(a.date));
    setReports(allReports);
  }, [listVersion]);

  const filteredReports = useMemo(() => {
    return reports.filter((report) => {
      const searchable = `${report.name} ${report.patientName} ${report.id} ${report.type ?? ''}`;
      const matchesSearch = matchesMultiWordQuery(searchable, searchTerm);

      const matchesCategory = filterCategory === 'All' || report.type === filterCategory;
      const matchesCalendar = reportMatchesListDate(report, listDateFilter);

      return matchesSearch && matchesCategory && matchesCalendar;
    });
  }, [reports, searchTerm, filterCategory, listDateFilter]);

  const categories = ['All', ...new Set(reports.map((r) => r.type))].filter(Boolean);

  const thisMonthCount = useMemo(() => {
    const now = new Date();
    const ym = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;
    return reports.filter((r) => r.date.startsWith(ym)).length;
  }, [reports]);

  const handleExportConfirm = async ({ preset }) => {
    const rows = filterReportsForExport(reports, { preset });
    if (rows.length === 0) {
      window.alert('No reports match the selected time range. Try a different range.');
      return;
    }

    try {
      const workbook = new ExcelJS.Workbook();
      const sheet = workbook.addWorksheet('Reports');
      sheet.columns = [
        { header: 'Report ID', key: 'id', width: 14 },
        { header: 'Name', key: 'name', width: 28 },
        { header: 'Type', key: 'type', width: 16 },
        { header: 'Date', key: 'date', width: 14 },
        { header: 'Patient', key: 'patientName', width: 22 },
        { header: 'Patient ID', key: 'patientId', width: 12 },
        { header: 'Size', key: 'size', width: 12 },
      ];

      sheet.addRows(rows);

      const headerRow = sheet.getRow(1);
      headerRow.font = { bold: true, color: { argb: 'FFFFFFFF' } };
      headerRow.fill = {
        type: 'pattern',
        pattern: 'solid',
        fgColor: { argb: 'FF1A6B8A' },
      };
      headerRow.alignment = { vertical: 'middle' };
      headerRow.height = 22;

      const label = exportRangeLabel(preset);
      const buffer = await workbook.xlsx.writeBuffer();
      const blob = new Blob([buffer], {
        type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
      });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `Medoho_Reports_${label}_${new Date().toISOString().split('T')[0]}.xlsx`;
      a.click();
      URL.revokeObjectURL(url);
    } catch (e) {
      console.error(e);
      window.alert('Could not export reports. Please try again.');
    }
  };

  const handleDeleteReport = (report) => {
    if (!window.confirm(`Remove ${report.name} from this list? (demo only — not saved to patient records)`)) return;
    setReports((prev) => prev.filter((r) => !(r.id === report.id && r.patientId === report.patientId)));
  };

  return (
    <div className="min-h-screen bg-[#F8FAFC] p-8 lg:p-10">
      <ReportExportModal
        open={exportModalOpen}
        onClose={() => setExportModalOpen(false)}
        onConfirm={handleExportConfirm}
      />
      <ReportUploadModal
        open={uploadModalOpen}
        onClose={() => setUploadModalOpen(false)}
        onSuccess={() => setListVersion((v) => v + 1)}
      />
      <ReportPreviewModal report={previewReport} onClose={() => setPreviewReport(null)} />

      <div className="max-w-[1440px] mx-auto">
        <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-6 mb-10">
          <div>
            <div className="flex items-center gap-2 mb-2">
              <span className="px-3 py-1 bg-[#1a6b8a]/10 text-[#1a6b8a] rounded-full text-[10px] font-black uppercase tracking-widest border border-[#1a6b8a]/15">
                Diagnostics Module
              </span>
            </div>
            <h1 className="text-3xl font-black text-[#1E293B] tracking-tight mb-2">Medical Reports</h1>
            <p className="text-[#64748B] font-medium flex items-center gap-2">
              <FileSearch size={16} className="text-[#1a6b8a]" />
              Centralized archive for all clinical laboratory and radiology reports
            </p>
          </div>
          <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3 w-full md:w-auto">
            <button
              type="button"
              onClick={() => setExportModalOpen(true)}
              className="bg-white border-2 border-[#E2E8F0] text-[#64748B] hover:text-[#1E293B] hover:border-[#CBD5E1] py-3.5 px-6 rounded-2xl font-black text-sm tracking-wide flex items-center justify-center gap-2 hover:scale-[1.02] transition-all shadow-sm"
            >
              <Download size={18} strokeWidth={2.5} />
              Download Excel
            </button>
            <button
              type="button"
              onClick={() => setUploadModalOpen(true)}
              className={`${brandBtn} py-3.5 px-8 rounded-2xl font-black text-sm tracking-wide flex items-center justify-center gap-2 active:scale-[0.98]`}
            >
              <Plus size={20} /> Upload New
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 mb-8">
          <div className="lg:col-span-5 relative group">
            <Search
              className="absolute left-4 top-1/2 -translate-y-1/2 text-[#94A3B8] group-focus-within:text-[#1a6b8a] transition-colors"
              size={18}
            />
            <input
              type="text"
              placeholder="Search by report name, ID or patient name..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full bg-white border border-[#E2E8F0] rounded-2xl py-3.5 px-12 outline-none shadow-sm focus:border-[#1a6b8a] focus:ring-4 focus:ring-[#1a6b8a]/10 transition-all font-medium"
            />
          </div>
          <div className="lg:col-span-3 flex items-center gap-2 bg-white border border-[#E2E8F0] rounded-2xl px-4 py-2 shadow-sm">
            <Calendar className="text-[#1a6b8a] shrink-0" size={18} />
            <div className="flex flex-col min-w-0 flex-1">
              <span className="text-[10px] font-black text-[#94A3B8] uppercase tracking-wider">Filter by date</span>
              <input
                type="date"
                value={listDateFilter}
                onChange={(e) => setListDateFilter(e.target.value)}
                className="w-full bg-transparent border-none outline-none text-sm font-bold text-[#1E293B] cursor-pointer py-1"
              />
            </div>
            {listDateFilter && (
              <button
                type="button"
                onClick={() => setListDateFilter('')}
                className="p-2 rounded-lg text-[#94A3B8] hover:bg-[#1a6b8a]/10 hover:text-[#1a6b8a] transition-colors"
                aria-label="Clear date filter"
              >
                <X size={18} />
              </button>
            )}
          </div>
          <div className="lg:col-span-4 relative">
            <Filter className="absolute left-4 top-1/2 -translate-y-1/2 text-[#94A3B8] pointer-events-none" size={16} />
            <select
              value={filterCategory}
              onChange={(e) => setFilterCategory(e.target.value)}
              className="w-full bg-white border border-[#E2E8F0] rounded-2xl py-3.5 pl-10 pr-4 outline-none shadow-sm focus:border-[#1a6b8a] focus:ring-4 focus:ring-[#1a6b8a]/10 transition-all font-bold text-sm appearance-none cursor-pointer"
            >
              {categories.map((cat) => (
                <option key={cat} value={cat}>
                  {cat === 'All' ? 'All categories' : cat}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6 mb-10">
          {[
            {
              label: 'Total Reports',
              value: reports.length,
              icon: <FileText className="text-[#1a6b8a]" />
            },
            {
              label: 'This Month',
              value: thisMonthCount,
              icon: <Calendar className="text-[#1a6b8a]" />
            },
            {
              label: 'Lab Reports',
              value: reports.filter((r) => r.type === 'Laboratory').length,
              icon: <FileSearch className="text-[#1a6b8a]" />
            },
            {
              label: 'Verified',
              value: reports.length,
              icon: <CheckCircle2 className="text-[#1a6b8a]" />
            },
          ].map((stat, i) => (
            <div
              key={i}
              className="bg-white border border-[#E2E8F0] rounded-3xl p-6 shadow-sm flex items-center gap-5"
            >
              <div className="w-14 h-14 rounded-2xl flex items-center justify-center bg-[#1a6b8a]/10 text-[#1a6b8a]">
                {stat.icon}
              </div>
              <div>
                <p className="text-[10px] font-black text-[#94A3B8] uppercase tracking-[0.2em] mb-1">{stat.label}</p>
                <h3 className="text-2xl font-black text-[#1E293B]">{stat.value}</h3>
              </div>
            </div>
          ))}
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
          {filteredReports.map((report) => (
            <div
              key={`${report.patientId}-${report.id}`}
              className="bg-white border border-[#E2E8F0] rounded-[32px] p-6 shadow-sm hover:shadow-xl hover:-translate-y-1 transition-all group relative overflow-hidden"
            >
              <div
                className={`absolute top-0 left-0 right-0 h-1.5 ${
                  report.type === 'Laboratory'
                    ? 'bg-[#1a6b8a]'
                    : report.type === 'Radiology'
                      ? 'bg-[#2ab5b5]'
                      : 'bg-[#0d9488]'
                }`}
              />

              <div className="flex justify-between items-start mb-6 pt-2">
                <div className="w-12 h-12 rounded-xl bg-[#1a6b8a]/10 text-[#1a6b8a] flex items-center justify-center shadow-inner group-hover:bg-[#1a6b8a]/15 transition-colors">
                  <FileText size={22} />
                </div>
                <button
                  type="button"
                  onClick={() => handleDeleteReport(report)}
                  className="p-2 text-slate-300 hover:text-rose-500 transition-colors"
                  aria-label="Delete report"
                >
                  <Trash2 size={16} />
                </button>
              </div>

              <div className="mb-6">
                <span className="text-[10px] font-black text-[#94A3B8] uppercase tracking-[0.2em] block mb-1">
                  {report.id} • {report.type}
                </span>
                <h3 className="text-[16px] font-black text-[#1E293B] mb-2 group-hover:text-[#1a6b8a] transition-colors line-clamp-1">
                  {report.name}
                </h3>
                {getReportDownloadHref(report) && (
                  <a
                    href={getReportDownloadHref(report)}
                    download={report.name || `${report.id}.pdf`}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-block text-[11px] font-black text-[#1a6b8a] underline decoration-[#2ab5b5]/80 underline-offset-2 hover:text-[#2ab5b5] mb-2"
                  >
                    {report.name}
                  </a>
                )}

                <div className="flex items-center gap-3 p-3 bg-slate-50 rounded-2xl border border-slate-100 group-hover:bg-[#1a6b8a]/5 group-hover:border-[#1a6b8a]/15 transition-all">
                  <div className="w-8 h-8 rounded-full bg-white flex items-center justify-center text-[10px] font-black text-[#1a6b8a] shadow-sm">
                    {report.patientName.charAt(0)}
                  </div>
                  <div className="min-w-0">
                    <p className="text-[10px] font-black text-[#94A3B8] uppercase tracking-widest leading-none mb-1">
                      Patient
                    </p>
                    <p className="text-xs font-black text-[#1E293B] truncate">{report.patientName}</p>
                  </div>
                </div>
              </div>

              <div className="flex items-center justify-between mb-8 px-1">
                <div className="flex items-center gap-2">
                  <Calendar size={14} className="text-[#1a6b8a]/60" />
                  <span className="text-[11px] font-bold text-[#64748B]">
                    {formatReportDateForDisplay(report.date)}
                  </span>
                </div>
                <div className="flex items-center gap-1.5">
                  <div className="w-1.5 h-1.5 bg-emerald-500 rounded-full" />
                  <span className="text-[10px] font-black text-[#64748B] uppercase tracking-widest">{report.size}</span>
                </div>
              </div>

              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => setPreviewReport(report)}
                  className="flex-1 py-3 bg-slate-100 text-[#1E293B] rounded-xl font-black text-[10px] uppercase tracking-widest flex items-center justify-center gap-2 hover:bg-[#1a6b8a]/10 hover:text-[#1a6b8a] transition-all"
                >
                  <Eye size={14} /> Preview
                </button>
                <button
                  type="button"
                  onClick={() => {
                    void downloadReportAsPdf(report).catch((err) => {
                      console.error(err);
                      window.alert('Could not generate PDF. Please try again.');
                    });
                  }}
                  className={`flex-1 py-3 rounded-xl font-black text-[10px] uppercase tracking-widest flex items-center justify-center gap-2 hover:brightness-105 transition-all text-white ${brandBtn}`}
                >
                  <Download size={14} /> Get PDF
                </button>
              </div>
            </div>
          ))}
        </div>

        {filteredReports.length === 0 && (
          <div className="text-center py-32 bg-white rounded-[40px] border border-dashed border-[#E2E8F0] shadow-sm">
            <div className="w-24 h-24 bg-[#1a6b8a]/10 rounded-[32px] mx-auto flex items-center justify-center text-[#1a6b8a] mb-8 border-2 border-white ring-1 ring-[#E2E8F0]">
              <FileSearch size={40} />
            </div>
            <h2 className="text-2xl font-black text-[#1E293B] tracking-tight mb-2">No Reports Found</h2>
            <p className="text-[#64748B] max-w-md mx-auto font-medium">
              We couldn&apos;t find any medical reports matching your filters. Clear the date filter or revise your
              search.
            </p>
          </div>
        )}
      </div>
    </div>
  );
};

export default ReportListPage;
