import { jsPDF } from 'jspdf';

/** Invoice-style teal (matches prescription / invoice preview) */
const TEAL_MAIN = [26, 148, 153]; // #1a9499
const TEAL_DARK = [18, 107, 112]; // #126b70

/** Brand + darker body text (slate-900 / slate-600) for strong print contrast */
const B = {
    g1: TEAL_DARK,
    g2: TEAL_MAIN,
    /** Main body – near black */
    ink: [15, 23, 42],
    /** Secondary lines – still dark, not washed out */
    muted: [71, 85, 105],
    /** Section labels */
    label: [82, 88, 102],
    card: [252, 252, 253],
    line: [203, 213, 225],
    rowB: [245, 248, 250],
    adviceBg: [255, 249, 237],
    adviceBorder: [252, 211, 170],
    adviceInk: [66, 32, 6],
};

const M = 16;
const H_PAGE = 297;
const LS = 4.6;
/** Space reserved on every page so last-page footer never overlaps content */
const FOOTER_RESERVE = 24;
const PAGE_FOOT = H_PAGE - 8; // ~8mm from physical page bottom for lowest text

function fmt(v) {
    return String(v ?? '—');
}

function roundedRect(doc, x, y, w, h, r, style) {
    try {
        doc.roundedRect(x, y, w, h, r, r, style);
    } catch {
        doc.rect(x, y, w, h, style);
    }
}

/**
 * Prescription PDF — bold/dark type, clear sections, invoice-style header.
 */
export function downloadPrescriptionPdf(rx) {
    const doc = new jsPDF({ unit: 'mm', format: 'a4' });
    const W = doc.internal.pageSize.getWidth();
    const innerW = W - 2 * M;
    const colW = (innerW - 5) / 2;

    let y = M;

    const setTxt = (rgb) => doc.setTextColor(...rgb);

    const newPage = () => {
        doc.addPage();
        y = M;
        const contBarH = 9;
        doc.setFillColor(...TEAL_MAIN);
        doc.rect(0, 0, W, contBarH, 'F');
        setTxt([255, 255, 255]);
        doc.setFont('helvetica', 'bold');
        doc.setFontSize(7.5);
        doc.text('MEDOHO  ·  Prescription (continued)', M, 5.5);
        setTxt(B.ink);
        y = contBarH + 6;
    };

    const ensure = (h) => {
        if (y + h > H_PAGE - M - FOOTER_RESERVE) newPage();
    };

    // —— Header: single solid teal (no two-tone top strip) ——
    const headH = 36;
    doc.setFillColor(...TEAL_MAIN);
    doc.rect(0, 0, W, headH, 'F');

    const rightX = W - M;
    setTxt([255, 255, 255]);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(20);
    doc.text('Medoho', M, 9);
    setTxt([240, 250, 250]);
    doc.setFontSize(8.5);
    doc.text('Medoho Health Clinic', M, 15.5);
    doc.setFontSize(7.2);
    setTxt([220, 238, 240]);
    doc.text('123 Wellness Avenue', M, 20);
    doc.text('+91 1800-000-000', M, 24);

    setTxt([255, 255, 255]);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(15);
    doc.text('PRESCRIPTION', rightX, 8.5, { align: 'right' });
    doc.setFontSize(10.5);
    setTxt([235, 248, 248]);
    doc.text(fmt(rx.id), rightX, 16, { align: 'right' });

    const c3 = innerW / 3;
    const my = 26.5;
    setTxt([210, 235, 237]);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(6.5);
    doc.text('PRESCRIPTION DATE', M, my);
    doc.text('ATTENDING DOCTOR', M + c3, my);
    doc.text('DEPARTMENT', M + 2 * c3, my);
    setTxt([255, 255, 255]);
    doc.setFontSize(9);
    const docName = ((rx.doctorName || '').trim() || '—').slice(0, 32);
    const dept = (rx.department && String(rx.department).trim()) || '—';
    doc.text(docName, M + c3, my + 4.3);
    doc.text(dept, M + 2 * c3, my + 4.3);
    doc.text(fmt(rx.date), M, my + 4.3);
    setTxt(B.ink);

    y = headH + 7;

    // —— Info cards (height grows with long names — no text outside box) ——
    const measureCardH = (rows) => {
        let h = 11.5;
        rows.forEach(([, val]) => {
            const vl = doc.splitTextToSize(fmt(val), colW - 36);
            h += 4.8 + vl.length * 4.4;
        });
        return h + 3;
    };
    const patRows = [
        ['Name', rx.patientName],
        ['Patient ID', rx.patientId || '—'],
    ];
    const prRows = [
        ['Number', rx.id],
        ['Date', rx.date],
    ];
    const cardH = Math.max(32, measureCardH(patRows), measureCardH(prRows));

    const drawInfoCard = (x, title, rows, h) => {
        doc.setFillColor(...B.card);
        doc.setDrawColor(...B.line);
        doc.setLineWidth(0.28);
        roundedRect(doc, x, y, colW, h, 2.5, 'FD');
        doc.setFillColor(...TEAL_MAIN);
        doc.rect(x + 2.5, y + 2.8, 2.2, 2.2, 'F');
        setTxt(B.label);
        doc.setFont('helvetica', 'bold');
        doc.setFontSize(7.5);
        doc.text(String(title).toUpperCase(), x + 6.2, y + 5.2);
        let ny = y + 11.5;
        rows.forEach(([lab, val]) => {
            setTxt(B.muted);
            doc.setFontSize(7.5);
            doc.text(lab, x + 3.8, ny);
            setTxt(B.ink);
            doc.setFontSize(9.5);
            const vl = doc.splitTextToSize(fmt(val), colW - 36);
            vl.forEach((line, j) => {
                doc.setFont('helvetica', 'bold');
                doc.text(line, x + 34, ny + j * 4.4);
            });
            ny += 4.8 + vl.length * 4.4;
        });
    };

    drawInfoCard(M, 'Patient', patRows, cardH);
    drawInfoCard(M + colW + 5, 'Prescription', prRows, cardH);
    y += cardH + 7;

    // Diagnosis — title + rule (clear section)
    ensure(20);
    setTxt(B.muted);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(8.5);
    doc.text('DIAGNOSIS / CHIEF COMPLAINT', M, y);
    y += 4;
    doc.setDrawColor(...B.g1);
    doc.setLineWidth(0.4);
    doc.line(M, y, M + innerW, y);
    y += 4;
    setTxt(B.ink);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(10.5);
    const dxLines = doc.splitTextToSize(fmt(rx.diagnosis), innerW - 3);
    for (const ln of dxLines) {
        ensure(6);
        doc.text(ln, M + 1, y);
        y += LS;
    }
    y += 4;

    // Medicines
    ensure(20);
    setTxt(B.muted);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(8.5);
    doc.text('MEDICINE DETAIL', M, y);
    y += 5;

    const th = 8.5;
    doc.setFillColor(...TEAL_MAIN);
    doc.rect(M, y, innerW, th, 'F');
    setTxt([255, 255, 255]);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(7.5);
    doc.text('#', M + 1.5, y + 5.8);
    doc.text('MEDICINE', M + 9, y + 5.8);
    doc.text('DOSE', M + 80, y + 5.8);
    doc.text('DURATION', M + 102, y + 5.8);
    doc.text('INSTRUCTION', M + 128, y + 5.8);
    y += th;

    const meds = Array.isArray(rx.medicines) ? rx.medicines : [];
    if (meds.length === 0) {
        doc.setFillColor(255, 255, 255);
        doc.setDrawColor(...B.line);
        doc.setLineWidth(0.2);
        doc.rect(M, y, innerW, 9, 'FD');
        setTxt(B.muted);
        doc.setFont('helvetica', 'bold');
        doc.setFontSize(9.5);
        doc.text('No medicines listed.', M + 2, y + 5.5);
        y += 9;
    } else {
        meds.forEach((m, i) => {
            const instW = innerW - 128;
            const instLines = doc.splitTextToSize(fmt(m.instruction), instW);
            const rh = Math.max(12, 6 + instLines.length * 3.6);
            ensure(rh);
            doc.setFillColor(255, 255, 255);
            if (i % 2 === 1) doc.setFillColor(...B.rowB);
            doc.setDrawColor(...B.line);
            doc.setLineWidth(0.16);
            doc.rect(M, y, innerW, rh, 'FD');
            setTxt(B.ink);
            doc.setFont('helvetica', 'bold');
            doc.setFontSize(9.5);
            doc.text(String(i + 1), M + 1.5, y + 5.5);
            const nm = doc.splitTextToSize(fmt(m.name), 66);
            doc.text(nm[0] || '—', M + 9, y + 5.5);
            doc.setFontSize(9);
            setTxt(B.ink);
            doc.text(fmt(m.dose), M + 80, y + 5.5);
            doc.text(fmt(m.duration), M + 102, y + 5.5);
            let iy = y + 5.5;
            doc.setFont('helvetica', 'bold');
            doc.setFontSize(8);
            instLines.forEach((il) => {
                doc.text(il, M + 128, iy);
                iy += 3.5;
            });
            y += rh;
        });
    }
    y += 4;

    const tests = (rx.tests || []).filter(Boolean);
    if (tests.length > 0) {
        doc.setFont('helvetica', 'bold');
        doc.setFontSize(10);
        const LS_T = 5.3;
        const bodyLines = [];
        tests.forEach((t) => {
            const raw = String(t).trim();
            if (!raw) return;
            const parts = doc.splitTextToSize(raw, innerW - 6);
            parts.forEach((line, i) => {
                bodyLines.push(i === 0 ? `• ${line}` : `  ${line}`);
            });
        });
        if (bodyLines.length > 0) {
            // Title + gap + 1st line; long lists advance line-by-line (never ensure > page)
            ensure(28);
            setTxt(B.muted);
            doc.setFont('helvetica', 'bold');
            doc.setFontSize(8.5);
            doc.text('TESTS / INVESTIGATIONS', M, y);
            y += 4.5;
            setTxt(B.ink);
            doc.setFont('helvetica', 'bold');
            doc.setFontSize(10);
            for (const ln of bodyLines) {
                ensure(LS_T + 2);
                doc.text(ln, M + 0.5, y);
                y += LS_T;
            }
            y += 2;
        }
    }

    // Advice
    ensure(22);
    setTxt(B.muted);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(8.5);
    doc.text('DOCTOR NOTES / ADVICE', M, y);
    y += 4.5;
    const advL = doc.splitTextToSize(fmt(rx.advice), innerW - 5);
    const advBoxH = Math.max(advL.length * 3.8 + 8, 16);
    ensure(advBoxH);
    doc.setFillColor(...B.adviceBg);
    doc.setDrawColor(...B.adviceBorder);
    doc.setLineWidth(0.25);
    roundedRect(doc, M, y, innerW, advBoxH, 2, 'FD');
    setTxt(B.adviceInk);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(9.5);
    let ay = y + 4.5;
    for (const line of advL) {
        doc.text(line, M + 3, ay);
        ay += 3.8;
    }
    y += advBoxH + 4;
    setTxt(B.ink);

    if (rx.followUpDate) {
        ensure(7);
        setTxt(B.g1);
        doc.setFont('helvetica', 'bold');
        doc.setFontSize(10.5);
        doc.text(`Follow-up: ${fmt(rx.followUpDate)}`, M, y);
        y += 7;
    }

    y += 2;

    // Footer: always drawn at a fixed position from the bottom of the last page
    const drawFooterAtPageBottom = () => {
        const last = doc.internal.getNumberOfPages();
        doc.setPage(last);
        setTxt(B.muted);
        doc.setFont('helvetica', 'bold');
        doc.setFontSize(8.5);
        const footNote =
            'Note: Computer-generated document. For queries, contact the clinic. Valid with digital reference only.';
        const footLines = doc.splitTextToSize(footNote, innerW * 0.58);
        const rightColBottom = 2; // "Healthcare management" 7pt — room below yF+9.5
        const rightDepth = 9.5 + rightColBottom;
        const leftDepth = footLines.length * 3.8 + 1;
        const yBottom = PAGE_FOOT; // last ink near page bottom (within margin)
        const yF = yBottom - Math.max(leftDepth, rightDepth);
        const yRule = yF - 6.5;

        doc.setDrawColor(...B.line);
        doc.setLineWidth(0.35);
        doc.line(M, yRule, W - M, yRule);
        setTxt(B.muted);
        doc.setFont('helvetica', 'bold');
        doc.setFontSize(8.5);
        let noteY = yF;
        for (const ln of footLines) {
            doc.text(ln, M, noteY);
            noteY += 3.8;
        }
        setTxt(B.label);
        doc.setFontSize(7.5);
        doc.text('POWERED BY', W - M - 38, yF);
        doc.setFontSize(13);
        doc.setFont('helvetica', 'bold');
        setTxt(B.g1);
        const medPart = 'Med';
        doc.text(medPart, W - M - 38, yF + 5);
        setTxt(B.g2);
        doc.text('oho', W - M - 38 + doc.getTextWidth(medPart), yF + 5);
        setTxt(B.muted);
        doc.setFontSize(7);
        doc.text('Healthcare management', W - M - 38, yF + 9.5);
    };

    drawFooterAtPageBottom();

    const safe = (rx.patientName || 'patient')
        .replace(/[^\w\s-]/g, '')
        .replace(/\s+/g, '_');
    doc.save(`${fmt(rx.id)}_${safe}`.slice(0, 120) + '.pdf');
}
