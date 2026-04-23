import { toPng } from 'html-to-image';
import { jsPDF } from 'jspdf';

/**
 * Capture each page element as image and build a 3-page A4 PDF.
 * Scales content to fit one physical page per section when needed.
 */
export async function exportPatientRecordPdf({ pageSelectorRoot = '#printable-report', fileBase = 'Medoho-Patient' }) {
    const root = document.querySelector(pageSelectorRoot);
    if (!root) {
        throw new Error('Print layout not found');
    }

    const mount = document.createElement('div');
    mount.style.cssText = [
        'position:fixed',
        'left:-12000px',
        'top:0',
        'width:794px',
        'display:block',
        'background:#ffffff',
        'z-index:-1',
        'overflow:visible',
        'pointer-events:none'
    ].join(';');

    const clone = root.cloneNode(true);
    clone.classList.remove('hidden');
    clone.style.display = 'block';
    mount.appendChild(clone);
    document.body.appendChild(mount);

    await new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve)));

    const pages = clone.querySelectorAll('[data-pdf-page]');
    if (!pages.length) {
        mount.remove();
        throw new Error('No data-pdf-page sections');
    }

    const pdf = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });
    const pageW = pdf.internal.pageSize.getWidth();
    const pageH = pdf.internal.pageSize.getHeight();
    const margin = 6;
    const innerW = pageW - margin * 2;
    const innerH = pageH - margin * 2;
    const capturePixelRatio = Math.min(1.5, Math.max(1, typeof window !== 'undefined' ? window.devicePixelRatio || 1 : 1));

    try {
        for (let i = 0; i < pages.length; i++) {
            const el = pages[i];
            const width = Math.max(el.scrollWidth, el.offsetWidth, 794);
            const height = Math.max(el.scrollHeight, el.offsetHeight, 1123);
            const imgData = await toPng(el, {
                cacheBust: false,
                pixelRatio: capturePixelRatio,
                width,
                height,
                backgroundColor: '#ffffff',
                skipFonts: true
            });

            let drawW = innerW;
            let drawH = (height * drawW) / width;

            if (drawH > innerH) {
                const scale = innerH / drawH;
                drawW *= scale;
                drawH = innerH;
            }

            const x = margin + (innerW - drawW) / 2;

            if (i > 0) pdf.addPage();
            pdf.addImage(imgData, 'PNG', x, margin, drawW, drawH);
        }
    } finally {
        mount.remove();
    }

    const safe = String(fileBase).replace(/[^a-zA-Z0-9-_]/g, '_');
    const fileName = `${safe}.pdf`;
    const blob = pdf.output('blob');
    const blobUrl = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = blobUrl;
    link.download = fileName;
    document.body.appendChild(link);
    link.click();
    link.remove();
    setTimeout(() => URL.revokeObjectURL(blobUrl), 1000);
}
