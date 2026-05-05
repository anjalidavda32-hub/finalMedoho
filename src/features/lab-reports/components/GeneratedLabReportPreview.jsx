import React, { forwardRef } from 'react';
import { computeParameterFlag, formatReferenceRangeForRow } from '../reportParameterPresets';

function flagClass(flag) {
  if (flag === 'HIGH') return 'text-red-600 font-black';
  if (flag === 'LOW') return 'text-blue-600 font-black';
  if (flag === 'NORMAL') return 'text-brand-end font-black';
  return 'text-slate-400 font-semibold';
}

function orderTestsList(order) {
  if (!order || typeof order !== 'object') return [];
  if (Array.isArray(order.tests) && order.tests.length) return order.tests.filter(Boolean);
  return (Array.isArray(order.requestedTests) ? order.requestedTests : []).filter(Boolean);
}

/**
 * Same “generated report” document as Lab order detail (print / PDF preview).
 * @param {object} props
 * @param {object} props.order — lab request row (patientName, patientId, doctorName, id, sentAt, reportGeneratedAt, …)
 * @param {Array<{ sectionLabel: string, rows: object[] }>} props.sections — rows may include referenceRange; falls back to formatReferenceRangeForRow(row)
 * @param {object} props.organization — from getOrganizationProfile()
 * @param {object} [props.primaryDoctor] — { name }
 * @param {string} [props.reportNote] — overrides order.reportNote
 */
const GeneratedLabReportPreview = forwardRef(function GeneratedLabReportPreview(
  { order, sections, organization, primaryDoctor, reportNote: reportNoteProp },
  ref
) {
  const org = organization || {};
  const note = reportNoteProp != null ? reportNoteProp : order?.reportNote || '';
  const testsLine = orderTestsList(order).join(', ') || 'Lab Test';
  const sectionsList = Array.isArray(sections) ? sections : [];
  const hasRows = sectionsList.some((s) => Array.isArray(s?.rows) && s.rows.length > 0);

  return (
    <div
      ref={ref}
      className="rounded-lg border border-slate-300 bg-white p-4 text-[11px] text-slate-800"
    >
      <div className="border border-slate-300">
        <div className="bg-brand-gradient text-white px-3 py-2 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-10 h-10 rounded-md bg-white/95 flex items-center justify-center overflow-hidden border border-white/60 shrink-0">
              {org?.logoUrl ? (
                <img src={org.logoUrl} alt="Org logo" className="w-full h-full object-contain" />
              ) : (
                <span className="text-brand-start text-[9px] font-black">LOGO</span>
              )}
            </div>
            <div className="min-w-0">
              <p className="text-base font-black tracking-wide truncate">
                {String(org?.name || 'MEDOHO PATHOLOGY').toUpperCase()}
              </p>
              <p className="text-[10px] font-semibold tracking-widest uppercase">Laboratory Report</p>
            </div>
          </div>
          <p className="text-right text-[10px] font-semibold shrink-0">
            Report Date: {new Date(order?.reportGeneratedAt || Date.now()).toLocaleString()}
          </p>
        </div>

        <div className="grid grid-cols-2 gap-x-4 gap-y-1 px-3 py-2 border-b border-slate-300 text-[10px]">
          <p>
            <span className="font-black">Patient Name:</span> {order?.patientName || '—'}
          </p>
          <p>
            <span className="font-black">Ref. Doctor:</span> {order?.doctorName || '—'}
          </p>
          <p>
            <span className="font-black">UHID:</span> {order?.patientId || '—'}
          </p>
          <p>
            <span className="font-black">Collection Date:</span>{' '}
            {new Date(order?.sentAt || Date.now()).toLocaleString()}
          </p>
          <p>
            <span className="font-black">Order ID:</span>{' '}
            {order?.id ? String(order.id).slice(-8) : '—'}
          </p>
          <p>
            <span className="font-black">Test(s):</span> {testsLine}
          </p>
        </div>

        <div className="px-3 py-2 space-y-3">
          <p className="text-[10px] font-black uppercase tracking-widest text-slate-600">
            Complete test result(s)
          </p>
          {hasRows ? (
            sectionsList.map((sec, si) =>
              !sec || !Array.isArray(sec.rows) || sec.rows.length === 0 ? null : (
                <div key={`preview-sec-${sec.sectionLabel}-${si}`}>
                  <p className="text-[10px] font-black text-slate-700 mb-1 bg-slate-100 border border-slate-300 px-2 py-1">
                    {sec.sectionLabel}
                  </p>
                  <table className="w-full text-[10px] border border-slate-300">
                    <thead>
                      <tr className="bg-slate-100 text-slate-700">
                        <th className="text-left px-2 py-1 border border-slate-300 font-black">Parameter</th>
                        <th className="text-left px-2 py-1 border border-slate-300 font-black">Result</th>
                        <th className="text-left px-2 py-1 border border-slate-300 font-black">Unit</th>
                        <th className="text-left px-2 py-1 border border-slate-300 font-black">
                          Biological Ref. Range
                        </th>
                        <th className="text-left px-2 py-1 border border-slate-300 font-black">Flag</th>
                      </tr>
                    </thead>
                    <tbody>
                      {sec.rows.map((row, index) => {
                        const f = computeParameterFlag(row) || row.flag;
                        const refDisplay =
                          row.referenceRange || formatReferenceRangeForRow(row) || '—';
                        return (
                          <tr key={`preview-${si}-${index}`}>
                            <td className="px-2 py-1 border border-slate-200">{row.parameter}</td>
                            <td className="px-2 py-1 border border-slate-200 font-black">{row.result}</td>
                            <td className="px-2 py-1 border border-slate-200">{row.unit || '—'}</td>
                            <td className="px-2 py-1 border border-slate-200">{refDisplay}</td>
                            <td className={`px-2 py-1 border border-slate-200 font-black ${flagClass(f)}`}>
                              {f || '—'}
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              )
            )
          ) : (
            <table className="w-full text-[10px] border border-slate-300">
              <tbody>
                <tr>
                  <td className="px-2 py-3 text-center text-slate-500 border border-slate-200">
                    Add tested parameters to auto-generate formatted report preview.
                  </td>
                </tr>
              </tbody>
            </table>
          )}
        </div>

        <div className="px-3 pb-2">
          <p className="text-[10px] font-black uppercase tracking-widest text-slate-600 mb-1">
            Interpretation / Clinical Correlation
          </p>
          <p className="text-[10px] leading-4 border border-slate-300 p-2 min-h-10 whitespace-pre-wrap">
            {note || 'No clinical note added.'}
          </p>
        </div>

        <div className="grid grid-cols-2 px-3 py-2 border-t border-slate-300 text-[10px]">
          <div>
            <p className="font-black">Signature</p>
            <p className="mt-4 font-semibold">
              {primaryDoctor?.name || order?.doctorName || 'Pathologist'}
            </p>
            <p className="text-[9px] text-slate-500">Consultant Pathologist</p>
          </div>
          <div className="text-right">
            <p className="font-black">Authorized By</p>
            <p className="mt-4 font-semibold">{org?.name || 'Laboratory Manager'}</p>
            <p className="text-[9px] text-slate-500">Laboratory Manager</p>
          </div>
        </div>

        <div className="px-3 py-2 border-t border-slate-300 text-[10px] space-y-1">
          <p className="font-semibold text-slate-700">
            {[org?.addressLine, org?.area, org?.city, org?.state, org?.pincode]
              .filter(Boolean)
              .join(', ') || 'Ahmedabad, Gujarat'}
          </p>
          <p className="text-slate-600">
            Contact: {org?.contactNumber || org?.phones?.[0] || '+91 9876543210'} · Email:{' '}
            {org?.email || 'contact@medoho.com'} · Web: {org?.website || 'www.medoho.com'}
          </p>
        </div>

        <div className="px-3 py-2 border-t border-slate-300 flex items-center justify-between">
          <p className="text-[10px] text-slate-600 font-semibold">Accreditation</p>
          <div className="flex items-center gap-2 text-[8px] font-black text-slate-600">
            <span className="w-9 h-9 rounded-full border-2 border-brand-start/35 text-brand-start grid place-items-center">
              NABL
            </span>
            <span className="w-9 h-9 rounded-full border-2 border-brand-end/50 text-brand-start grid place-items-center">
              ISO
            </span>
            <span className="w-9 h-9 rounded-full border-2 border-rose-300 text-rose-700 grid place-items-center">
              QMS
            </span>
          </div>
        </div>
      </div>
      <p className="text-center text-[11px] text-slate-500 font-semibold pt-3">
        Powered by <span className="font-black text-brand-start">Medoho</span>
      </p>
    </div>
  );
});

export default GeneratedLabReportPreview;
