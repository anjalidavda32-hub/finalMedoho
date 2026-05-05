import { jsPDF } from 'jspdf';

const MARGIN_X = 12;
const PAGE_BOTTOM_Y = 268;
const FOOTER_RESERVE_MM = 24;

const COL_ACCENT = [15, 118, 110];
const COL_HEADER_BG = [241, 245, 249];
const COL_BORDER = [203, 213, 225];
const COL_TEXT = [30, 41, 59];
const COL_MUTED = [71, 85, 105];

function ensureSpace(doc, cursor, required = 8) {
  if (cursor.y + required <= PAGE_BOTTOM_Y) return cursor;
  doc.addPage();
  return { y: 16 };
}

async function addLogoIfAvailable(doc, logoUrl, x, y, w, h) {
  if (!logoUrl || typeof logoUrl !== 'string') return false;
  try {
    const kind = logoUrl.includes('image/png') ? 'PNG' : 'JPEG';
    doc.addImage(logoUrl, kind, x, y, w, h);
    return true;
  } catch {
    return false;
  }
}

/** LIMS-style strip: [ACCESSION-Name-Age Years-Gender] (matches common lab PDF watermarks). */
function formatAccessionStrip(order) {
  const name = String(order?.patientName || 'Patient')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, 42);
  const digits = String(order?.id || '').replace(/\D/g, '');
  const acc = digits.slice(-10) || String(order?.id || 'NA').replace(/[^\w-]/g, '').slice(-10) || '0000000000';
  const age = order?.age != null && String(order.age).trim() !== '' ? String(order.age) : '—';
  const g = String(order?.gender || '').trim();
  const gShort = !g
    ? '—'
    : /^f/i.test(g)
      ? 'Female'
      : /^m/i.test(g)
        ? 'Male'
        : g.slice(0, 12);
  return `[${acc}-${name}-${age} Years-${gShort}]`;
}

function flagTextColor(flag) {
  const f = String(flag || '').toUpperCase();
  if (f === 'HIGH') return [185, 28, 28];
  if (f === 'LOW') return [29, 78, 216];
  if (f === 'NORMAL') return [22, 101, 52];
  return COL_MUTED;
}

function normalizePdfInputSections(order, rows, sections) {
  const testsArr = order?.tests || order?.requestedTests || [];
  const defaultLabel =
    (Array.isArray(testsArr) && testsArr.filter(Boolean).join(', ')) || 'Laboratory Investigation';

  if (Array.isArray(sections) && sections.length > 0) {
    const blocks = sections
      .map((sec) => ({
        label: String(sec.sectionLabel || sec.label || defaultLabel).trim() || defaultLabel,
        reportRows: (Array.isArray(sec.rows) ? sec.rows : []).filter(
          (row) => String(row?.parameter || '').trim() && String(row?.result || '').trim()
        )
      }))
      .filter((b) => b.reportRows.length > 0);
    if (blocks.length > 0) return blocks;
  }

  const safeRows = Array.isArray(rows) ? rows : [];
  const reportRows = safeRows.filter(
    (row) => String(row?.parameter || '').trim() && String(row?.result || '').trim()
  );
  if (reportRows.length === 0) return [];
  return [{ label: defaultLabel, reportRows }];
}

/** Builds the PDF document, or null if there is nothing to render. */
export async function buildGeneratedLabReportPdfDoc({ order, rows, sections, reportNote, organization }) {
  const sectionBlocks = normalizePdfInputSections(order, rows, sections);
  if (!order || sectionBlocks.length === 0) return null;

  const doc = new jsPDF({ unit: 'mm', format: 'a4' });
  const pageWidth = doc.internal.pageSize.getWidth();
  const contentWidth = pageWidth - MARGIN_X * 2;
  let cursor = { y: 12 };

  const orgName = String(organization?.name || 'MEDOHO DIAGNOSTICS').toUpperCase();
  const accessionStrip = formatAccessionStrip(order);
  const reportDateStr = new Date(order.reportGeneratedAt || Date.now()).toLocaleString();
  const collectionStr = new Date(order.sentAt || Date.now()).toLocaleString();
  const signatoryName = String(order?.doctorName || 'Consultant Pathologist');

  doc.setFillColor(...COL_ACCENT);
  doc.rect(0, 0, pageWidth, 3, 'F');

  cursor.y = 10;
  const logoW = 14;
  const logoH = 14;
  const hasLogo = await addLogoIfAvailable(doc, organization?.logoUrl, MARGIN_X, cursor.y, logoW, logoH);
  if (!hasLogo) {
    doc.setDrawColor(...COL_BORDER);
    doc.setFillColor(255, 255, 255);
    doc.roundedRect(MARGIN_X, cursor.y, logoW, logoH, 1, 1, 'FD');
    doc.setTextColor(...COL_ACCENT);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(6);
    doc.text('LOGO', MARGIN_X + logoW / 2, cursor.y + logoH / 2 + 1.5, { align: 'center' });
  }

  doc.setTextColor(...COL_TEXT);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(13);
  doc.text(orgName, MARGIN_X + logoW + 4, cursor.y + 5);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8.5);
  doc.setTextColor(...COL_MUTED);
  doc.text('Diagnostic Laboratory Report', MARGIN_X + logoW + 4, cursor.y + 10);

  doc.setFontSize(8);
  doc.text(`Reported: ${reportDateStr}`, pageWidth - MARGIN_X, cursor.y + 5, { align: 'right' });

  const addrOne = [
    organization?.addressLine,
    organization?.area,
    organization?.city,
    organization?.state,
    organization?.pincode
  ]
    .filter(Boolean)
    .join(', ');
  if (addrOne) {
    doc.setFontSize(7.5);
    doc.text(addrOne, pageWidth - MARGIN_X, cursor.y + 10, { align: 'right', maxWidth: 95 });
  }

  cursor.y = Math.max(cursor.y + logoH, 26) + 4;

  doc.setFillColor(248, 250, 252);
  doc.setDrawColor(...COL_BORDER);
  doc.roundedRect(MARGIN_X, cursor.y, contentWidth, 8, 0.8, 0.8, 'FD');
  doc.setFont('courier', 'bold');
  doc.setFontSize(7.5);
  doc.setTextColor(51, 65, 85);
  const stripLines = doc.splitTextToSize(accessionStrip, contentWidth - 4);
  doc.text(stripLines, pageWidth / 2, cursor.y + 5.2, { align: 'center', maxWidth: contentWidth - 4 });
  cursor.y += 10;

  const bandTop = cursor.y;
  const bandH = 22;
  doc.setFillColor(255, 255, 255);
  doc.setDrawColor(...COL_BORDER);
  doc.rect(MARGIN_X, bandTop, contentWidth, bandH, 'FD');
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8);
  doc.setTextColor(...COL_TEXT);
  const midX = MARGIN_X + contentWidth / 2;
  const colW = contentWidth / 2 - 4;
  doc.setFont('helvetica', 'bold');
  doc.text('UHID / Reg. No.', MARGIN_X + 2, bandTop + 5);
  doc.setFont('helvetica', 'normal');
  doc.text(String(order.patientId || '—'), MARGIN_X + 2, bandTop + 9.5);
  doc.setFont('helvetica', 'bold');
  doc.text('Patient Name', MARGIN_X + 2, bandTop + 14.5);
  doc.setFont('helvetica', 'normal');
  doc.text(String(order.patientName || '—'), MARGIN_X + 2, bandTop + 19, { maxWidth: colW });

  doc.setFont('helvetica', 'bold');
  doc.text('Age / Gender', midX + 2, bandTop + 5);
  doc.setFont('helvetica', 'normal');
  const ageG =
    `${order?.age != null && String(order.age).trim() !== '' ? order.age : '—'} / ${order?.gender != null && String(order.gender).trim() !== '' ? order.gender : '—'}`;
  doc.text(ageG, midX + 2, bandTop + 9.5);
  doc.setFont('helvetica', 'bold');
  doc.text('Ref. Doctor', midX + 2, bandTop + 14.5);
  doc.setFont('helvetica', 'normal');
  doc.text(String(order.doctorName || '—'), midX + 2, bandTop + 19, { maxWidth: colW });

  cursor.y = bandTop + bandH + 2;
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(7.5);
  doc.setTextColor(...COL_MUTED);
  doc.text(`Collection: ${collectionStr}`, MARGIN_X, cursor.y);
  doc.text(`Order Ref: …${String(order.id || '').slice(-10)}`, midX, cursor.y);
  cursor.y += 5;

  const tableX = MARGIN_X;
  const rowHeight = 7;
  const sectionBarH = 6;

  const columns = [
    { key: 'parameter', label: 'Test Name', width: 68 },
    { key: 'result', label: 'Result', width: 26 },
    { key: 'unit', label: 'Unit', width: 18 },
    { key: 'referenceRange', label: 'Bio. Ref. Interval', width: 52 },
    { key: 'flag', label: 'Flag', width: 20 }
  ];

  const drawSectionBar = (barTitle) => {
    const title = String(barTitle || 'Laboratory Investigation').trim() || 'Laboratory Investigation';
    cursor = ensureSpace(doc, cursor, sectionBarH + rowHeight + 6);
    doc.setFillColor(...COL_ACCENT);
    doc.rect(tableX, cursor.y, contentWidth, sectionBarH, 'F');
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(8.5);
    doc.setTextColor(255, 255, 255);
    const titleLines = doc.splitTextToSize(title, contentWidth - 4);
    doc.text((titleLines[0] || title).trim(), tableX + 2, cursor.y + 4.2);
    cursor.y += sectionBarH + 1;
  };

  const drawTableHeader = () => {
    const headerHeight = 7;
    doc.setFillColor(...COL_HEADER_BG);
    doc.setDrawColor(...COL_BORDER);
    doc.rect(tableX, cursor.y, contentWidth, headerHeight, 'FD');
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(8);
    doc.setTextColor(51, 65, 85);
    let colX = tableX;
    columns.forEach((col) => {
      doc.text(col.label, colX + 1.5, cursor.y + 4.8);
      colX += col.width;
    });
    cursor.y += headerHeight;
  };

  const drawRow = (row) => {
    cursor = ensureSpace(doc, cursor, rowHeight + 2);
    doc.setDrawColor(...COL_BORDER);
    doc.setFillColor(255, 255, 255);
    doc.rect(tableX, cursor.y, contentWidth, rowHeight, 'FD');
    doc.setFontSize(7.8);
    let colX = tableX;
    columns.forEach((col) => {
      const raw = row?.[col.key];
      let text = String(raw ?? '');
      if (col.key === 'flag' && !text.trim()) text = '—';
      const clipped = (doc.splitTextToSize(text, col.width - 2.5)[0] || '—').trim();
      if (col.key === 'result') {
        doc.setFont('helvetica', 'bold');
        doc.setTextColor(...COL_TEXT);
      } else if (col.key === 'flag') {
        doc.setFont('helvetica', 'bold');
        doc.setTextColor(...flagTextColor(clipped));
      } else {
        doc.setFont('helvetica', 'normal');
        doc.setTextColor(...COL_TEXT);
      }
      doc.text(clipped, colX + 1.5, cursor.y + 4.8);
      colX += col.width;
    });
    doc.setTextColor(...COL_TEXT);
    doc.setFont('helvetica', 'normal');
    cursor.y += rowHeight;
  };

  sectionBlocks.forEach((block, blockIndex) => {
    const { label, reportRows } = block;
    drawSectionBar(label);
    drawTableHeader();
    reportRows.forEach((row, index) => {
      if (cursor.y + rowHeight > PAGE_BOTTOM_Y) {
        doc.addPage();
        cursor = { y: 14 };
        doc.setFont('courier', 'normal');
        doc.setFontSize(7);
        doc.setTextColor(148, 163, 184);
        doc.text(accessionStrip, MARGIN_X, cursor.y);
        cursor.y += 5;
        drawSectionBar(label);
        drawTableHeader();
      }
      drawRow(row);
      if (index === reportRows.length - 1) cursor.y += 2;
    });
    if (blockIndex < sectionBlocks.length - 1) cursor.y += 2;
  });

  const noteLines = doc.splitTextToSize(String(reportNote || '—').trim() || '—', contentWidth - 3);
  const noteLineHeight = 4.1;
  const notePad = 4;
  const noteBoxHeight = Math.max(12, noteLines.length * noteLineHeight + notePad * 2);
  const interpretationBlockH = 6 + noteBoxHeight + 8;
  cursor = ensureSpace(doc, cursor, interpretationBlockH + FOOTER_RESERVE_MM);
  const interpTop = cursor.y;
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(9);
  doc.setTextColor(...COL_TEXT);
  doc.text('Interpretation / Clinical notes', MARGIN_X, interpTop + 4);
  doc.setDrawColor(...COL_BORDER);
  doc.setFillColor(252, 252, 252);
  doc.rect(MARGIN_X, interpTop + 6, contentWidth, noteBoxHeight, 'FD');
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8);
  doc.setTextColor(...COL_MUTED);
  let noteY = interpTop + 6 + notePad + 3.2;
  noteLines.forEach((ln) => {
    doc.text(ln, MARGIN_X + 2, noteY);
    noteY += noteLineHeight;
  });
  cursor.y = interpTop + 6 + noteBoxHeight + 6;

  const sigBlockMinHeight = 24;
  cursor = ensureSpace(doc, cursor, sigBlockMinHeight + FOOTER_RESERVE_MM);
  const sigTop = cursor.y;
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(9);
  doc.setTextColor(...COL_TEXT);
  doc.text('End of report — Signatories', MARGIN_X, sigTop + 4);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9);
  doc.text(signatoryName, MARGIN_X + 2, sigTop + 11);
  doc.setFontSize(7.5);
  doc.setTextColor(...COL_MUTED);
  doc.text('(Ref. Physician / Consultant)', MARGIN_X + 2, sigTop + 15.5);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(9);
  doc.setTextColor(...COL_TEXT);
  doc.text(String(organization?.name || 'Laboratory'), pageWidth - MARGIN_X, sigTop + 11, { align: 'right' });
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(7.5);
  doc.setTextColor(...COL_MUTED);
  doc.text('Authorized signatory (Lab)', pageWidth - MARGIN_X, sigTop + 15.5, { align: 'right' });
  cursor.y = sigTop + sigBlockMinHeight;

  const addressLine = [
    organization?.addressLine,
    organization?.area,
    organization?.city,
    organization?.state,
    organization?.pincode
  ]
    .filter(Boolean)
    .join(', ') || '';
  const contactLine = `Tel: ${organization?.contactNumber || organization?.phones?.[0] || '—'}   Email: ${organization?.email || '—'}   Web: ${organization?.website || '—'}`;

  doc.setFontSize(8);
  doc.setTextColor(...COL_MUTED);
  const addrLines = addressLine ? doc.splitTextToSize(addressLine, contentWidth) : [];
  const contactLines = doc.splitTextToSize(contactLine, contentWidth);
  const addrBlockH = (addrLines.length ? addrLines.length * 4.2 : 0) + contactLines.length * 4.2 + 3;
  cursor = ensureSpace(doc, cursor, addrBlockH + FOOTER_RESERVE_MM);
  let ay = cursor.y;
  addrLines.forEach((ln) => {
    doc.text(ln, MARGIN_X, ay);
    ay += 4.2;
  });
  contactLines.forEach((ln) => {
    doc.text(ln, MARGIN_X, ay);
    ay += 4.2;
  });
  cursor.y = ay + 2;

  const accreditTitleH = 7;
  const badgeRowH = 11;
  cursor = ensureSpace(doc, cursor, accreditTitleH + badgeRowH + FOOTER_RESERVE_MM);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(7.5);
  doc.setTextColor(...COL_MUTED);
  doc.text('Quality & accreditation', MARGIN_X, cursor.y + 3.5);
  const badgeY = cursor.y + accreditTitleH - 1;
  const drawBadge = (x, text, fill, stroke) => {
    doc.setFillColor(...fill);
    doc.setDrawColor(...stroke);
    doc.circle(x, badgeY + 3.2, 3.8, 'FD');
    doc.setTextColor(...stroke);
    doc.setFontSize(5);
    doc.text(text, x, badgeY + 4.1, { align: 'center' });
  };
  drawBadge(pageWidth - MARGIN_X - 22, 'NABL', [224, 242, 254], [3, 105, 161]);
  drawBadge(pageWidth - MARGIN_X - 13, 'ISO', [220, 252, 231], [22, 101, 52]);
  drawBadge(pageWidth - MARGIN_X - 4, 'QMS', [255, 228, 230], [159, 18, 57]);
  cursor.y += accreditTitleH + badgeRowH;

  const footerY = doc.internal.pageSize.getHeight() - 7;
  doc.setDrawColor(226, 232, 240);
  doc.line(MARGIN_X, footerY - 3, pageWidth - MARGIN_X, footerY - 3);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8);
  doc.setTextColor(148, 163, 184);
  doc.text('Powered by Medoho', pageWidth / 2, footerY, { align: 'center' });

  return doc;
}

export async function buildGeneratedLabReportPdfBlob(params) {
  const doc = await buildGeneratedLabReportPdfDoc(params);
  if (!doc) return null;
  return doc.output('blob');
}

export async function downloadGeneratedLabReportPdf(params) {
  const doc = await buildGeneratedLabReportPdfDoc(params);
  if (!doc) return;
  const safePatientName = String(params.order?.patientName || 'patient').replace(/[^\w\-]+/g, '_');
  const safeOrderId = String(params.order?.id || 'order').replace(/[^\w\-]+/g, '_').slice(-12);
  doc.save(`Lab_Report_${safePatientName}_${safeOrderId}.pdf`);
}
