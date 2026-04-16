import { jsPDF } from 'jspdf';
import { formatReportDateForDisplay } from './reportExportHelpers';
import { normalizeReportImages, imageSrcToJpegDataUrl } from './reportImages';

const PAGE_BOTTOM = 275;
const MARGIN = 20;

export async function downloadReportAsPdf(report) {
  const doc = new jsPDF();
  const pageW = doc.internal.pageSize.getWidth();
  const innerW = pageW - MARGIN * 2;
  let y = 22;

  doc.setFillColor(42, 181, 181);
  doc.rect(0, 0, pageW, 32, 'F');
  doc.setTextColor(255, 255, 255);
  doc.setFontSize(15);
  doc.setFont('helvetica', 'bold');
  doc.text('Medoho — Medical Report', MARGIN, 20);

  doc.setTextColor(30, 41, 59);
  doc.setFontSize(11);
  y = 44;
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(13);
  const titleLines = doc.splitTextToSize(report.name, innerW);
  doc.text(titleLines, MARGIN, y);
  y += titleLines.length * 7 + 8;

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(10);
  const rows = [
    ['Report ID', report.id],
    ['Type', report.type],
    ['Patient', `${report.patientName} (${report.patientId})`],
    ['Report date', formatReportDateForDisplay(report.date)],
    ['File size (on record)', report.size],
  ];
  rows.forEach(([label, value]) => {
    doc.setFont('helvetica', 'bold');
    doc.text(`${label}:`, MARGIN, y);
    doc.setFont('helvetica', 'normal');
    const valueLines = doc.splitTextToSize(String(value), innerW - 42);
    doc.text(valueLines, MARGIN + 42, y);
    y += Math.max(7, valueLines.length * 5) + 4;
    if (y > PAGE_BOTTOM) {
      doc.addPage();
      y = MARGIN;
    }
  });

  y += 6;
  doc.setFontSize(10);
  const body = doc.splitTextToSize(
    'Clinical summary: This PDF includes report metadata and all uploaded attachments stored for this record in Medoho. For official diagnostics, refer to the source laboratory or imaging system where applicable.',
    innerW
  );
  doc.text(body, MARGIN, y);
  y += body.length * 5 + 12;

  const images = normalizeReportImages(report);
  if (images.length > 0) {
    if (y > PAGE_BOTTOM - 40) {
      doc.addPage();
      y = MARGIN;
    }
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(12);
    doc.text('Attachments (uploaded images)', MARGIN, y);
    y += 10;

    for (let i = 0; i < images.length; i++) {
      const src = images[i];
      try {
        const jpeg = await imageSrcToJpegDataUrl(src);
        const props = doc.getImageProperties(jpeg);
        const maxW = innerW;
        const imgW = maxW;
        const imgH = (props.height * imgW) / props.width;
        if (y + imgH > PAGE_BOTTOM) {
          doc.addPage();
          y = MARGIN;
        }
        doc.setFont('helvetica', 'normal');
        doc.setFontSize(9);
        doc.setTextColor(100, 116, 139);
        doc.text(`Image ${i + 1} of ${images.length}`, MARGIN, y);
        y += 6;
        doc.setTextColor(30, 41, 59);
        doc.addImage(jpeg, 'JPEG', MARGIN, y, imgW, imgH);
        y += imgH + 14;
      } catch (err) {
        console.warn('Skipping image in PDF', err);
        doc.setFontSize(9);
        doc.setTextColor(200, 0, 0);
        doc.text(`[Could not embed image ${i + 1}]`, MARGIN, y);
        y += 8;
        doc.setTextColor(30, 41, 59);
      }
    }
  }

  doc.save(`${report.id}_${report.name.replace(/[^\w\-]+/g, '_').slice(0, 40)}.pdf`);
}
