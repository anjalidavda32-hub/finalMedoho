/** Build report lines from invoice (explicit array or lab/imaging fee rows). */
export const getReportLineItems = (inv) => {
    if (Array.isArray(inv?.reportLineItems) && inv.reportLineItems.length > 0) {
        return inv.reportLineItems.map((r) => ({
            name: String(r.name || r.reportName || r.t || 'Report').trim() || 'Report',
            fee: Number(r.fee ?? r.a ?? 0) || 0
        }));
    }
    const fees = Array.isArray(inv?.fees) ? inv.fees : [];
    return fees
        .filter((f) => f.t === 'Lab Test Fees' || f.t === 'X-Ray / Imaging Fees')
        .map((f) => ({
            name: (f.d && String(f.d).trim()) ? String(f.d).trim() : String(f.t || 'Report'),
            fee: Number(f.a) || 0
        }));
};

export const getNonReportFees = (inv) => {
    const fees = Array.isArray(inv?.fees) ? inv.fees : [];
    return fees.filter((f) => f.t !== 'Lab Test Fees' && f.t !== 'X-Ray / Imaging Fees');
};

const inr = (n) => '₹' + Math.round(Number(n) || 0).toLocaleString('en-IN');

/**
 * Full A4-style invoice HTML (same layout as Billing preview).
 * @param {object} inv — invoice from mockBillingStore shape
 */
export function buildInvoicePreviewHtml(inv) {
    if (!inv) return '';

    const sC = inv.status === 'paid' ? '#16a34a' : '#d97706';
    const sBg = inv.status === 'paid' ? '#f0fdf4' : '#fffbeb';
    const sBd = inv.status === 'paid' ? '#dcfce7' : '#fde68a';

    const pm = inv.payMode || 'cash';
    const pmLabel =
        inv.payLabel ||
        (pm === 'cash' ? 'Cash' : pm === 'card' ? 'Card / Debit / Credit' : pm === 'upi' ? 'UPI / Online' : 'Split Payment');
    const pmIcon = pm === 'cash' ? '💵' : pm === 'card' ? '💳' : pm === 'upi' ? '📱' : '⚡';
    const pmC = pm === 'cash' ? '#16a34a' : pm === 'card' ? '#6366f1' : pm === 'upi' ? '#f59e0b' : '#1a6b8a';
    const pmBg = pm === 'cash' ? '#f0fdf4' : pm === 'card' ? '#eef2ff' : pm === 'upi' ? '#fffbeb' : '#e0f7f6';
    const pmBd = pm === 'cash' ? '#dcfce7' : pm === 'card' ? '#c7d2fe' : pm === 'upi' ? '#fde68a' : '#b2e8e8';

    const reports = getReportLineItems(inv);
    const otherFees = getNonReportFees(inv);
    const hasReportSection = reports.length > 0;

    const reportRows = hasReportSection
        ? reports
              .map(
                  (r, i) => `
            <tr style="background:${i % 2 === 0 ? '#F8FAFC' : '#fff'}">
                <td style="padding:11px 16px;font-size:13px;color:#1E293B;font-weight:700">${r.name}</td>
                <td style="padding:11px 16px;font-size:13px;color:#1E293B;font-weight:900;text-align:right">${inr(r.fee)}</td>
            </tr>`
              )
              .join('')
        : '';

    const otherFeeRows = otherFees
        .map(
            (f, i) => `
            <tr style="background:${i % 2 === 0 ? '#F8FAFC' : '#fff'}">
                <td style="padding:11px 16px;font-size:13px;color:#1E293B;font-weight:600">${hasReportSection ? i + 1 : i + 1}</td>
                <td style="padding:11px 16px;font-size:13px;color:#1E293B;font-weight:700">${f.t}</td>
                <td style="padding:11px 16px;font-size:13px;color:#64748B">${f.d || '—'}</td>
                <td style="padding:11px 16px;font-size:13px;color:#1E293B;font-weight:900;text-align:right">${inr(f.a)}</td>
            </tr>`
        )
        .join('');

    const legacyFeeRows = (Array.isArray(inv.fees) ? inv.fees : []).map(
        (f, i) => `
            <tr style="background:${i % 2 === 0 ? '#F8FAFC' : '#fff'}">
                <td style="padding:11px 16px;font-size:13px;color:#1E293B;font-weight:600">${i + 1}</td>
                <td style="padding:11px 16px;font-size:13px;color:#1E293B;font-weight:700">${f.t}</td>
                <td style="padding:11px 16px;font-size:13px;color:#64748B">${f.d || '—'}</td>
                <td style="padding:11px 16px;font-size:13px;color:#1E293B;font-weight:900;text-align:right">${inr(f.a)}</td>
            </tr>`
    );

    const reportSub = reports.reduce((s, r) => s + r.fee, 0);

    const feeSectionHtml = hasReportSection
        ? `
  <div class="st">Reports / investigations</div>
  <table><thead><tr><th>Report name</th><th style="text-align:right;width:120px">Fee (₹)</th></tr></thead><tbody>${reportRows}</tbody>
  <tfoot><tr><td style="text-align:right;font-weight:700;padding:10px 16px">Subtotal (reports)</td><td style="text-align:right;font-weight:900;padding:10px 16px">${inr(reportSub)}</td></tr></tfoot></table>
  ${
      otherFees.length
          ? `<div class="st" style="margin-top:22px">Other charges</div>
  <table><thead><tr><th style="width:40px">#</th><th>Fee type</th><th>Description</th><th style="text-align:right">Amount</th></tr></thead><tbody>${otherFeeRows}</tbody></table>`
          : ''
  }`
        : `<div class="st">Fee breakdown</div>
  <table><thead><tr><th style="width:40px">#</th><th>Fee Type</th><th>Description</th><th style="text-align:right">Amount</th></tr></thead><tbody>${legacyFeeRows}</tbody><tfoot><tr><td colspan="3">Total Amount</td><td>${inr(inv.amount)}</td></tr></tfoot></table>`;

    let splitHtml = '';
    if (pm === 'split' && inv.paySplits) {
        const s = inv.paySplits;
        const cards = [
            s.cash > 0
                ? `<div style="flex:1;text-align:center;padding:12px 8px;background:#fff;border-radius:10px;border:1px solid #E2E8F0"><div style="font-size:22px;margin-bottom:4px">💵</div><div style="font-size:11px;color:#64748B;font-weight:600;margin-bottom:3px">Cash</div><div style="font-size:14px;font-weight:900;color:#1E293B">${inr(s.cash)}</div></div>`
                : '',
            s.upi > 0
                ? `<div style="flex:1;text-align:center;padding:12px 8px;background:#fff;border-radius:10px;border:1px solid #E2E8F0"><div style="font-size:22px;margin-bottom:4px">📱</div><div style="font-size:11px;color:#64748B;font-weight:600;margin-bottom:3px">UPI</div><div style="font-size:14px;font-weight:900;color:#1E293B">${inr(s.upi)}</div></div>`
                : '',
            s.card > 0
                ? `<div style="flex:1;text-align:center;padding:12px 8px;background:#fff;border-radius:10px;border:1px solid #E2E8F0"><div style="font-size:22px;margin-bottom:4px">💳</div><div style="font-size:11px;color:#64748B;font-weight:600;margin-bottom:3px">Card</div><div style="font-size:14px;font-weight:900;color:#1E293B">${inr(s.card)}</div></div>`
                : ''
        ]
            .filter(Boolean)
            .join('');

        if (cards) {
            splitHtml = `<div style="margin-top:14px;padding:16px 20px;background:#f0f9ff;border:1px solid #bae6fd;border-radius:12px"><div style="font-size:10px;font-weight:900;text-transform:uppercase;letter-spacing:.12em;color:#0284c7;margin-bottom:12px">Split Payment Breakdown</div><div style="display:flex;gap:12px">${cards}</div></div>`;
        }
    }

    return `<!DOCTYPE html><html><head><meta charset="UTF-8"><title>Invoice ${inv.id} – ${inv.name}</title>
<style>*{box-sizing:border-box;margin:0;padding:0}body{font-family:'Inter',system-ui,Arial,sans-serif;background:#fff;color:#1E293B;-webkit-print-color-adjust:exact;print-color-adjust:exact}@page{size:A4;margin:0}.page{width:210mm;min-height:297mm;display:flex;flex-direction:column}.hdr{background:linear-gradient(135deg,#1a6b8a,#2ab5b5);padding:36px 48px 30px;color:#fff}.hdr-top{display:flex;justify-content:space-between;align-items:flex-start;margin-bottom:26px}.brand{font-size:30px;font-weight:900;letter-spacing:-1px}.brand span{opacity:.75}.inv-label{text-align:right}.inv-label h1{font-size:26px;font-weight:900;color:#fff}.inv-label .num{font-size:14px;font-weight:700;color:rgba(255,255,255,.7);margin-top:4px}.hdr-meta{display:flex;gap:44px}.mg label{font-size:10px;font-weight:700;text-transform:uppercase;letter-spacing:.12em;color:rgba(255,255,255,.6);display:block;margin-bottom:3px}.mg p{font-size:13px;font-weight:700;color:#fff}.pill{display:inline-block;padding:4px 13px;border-radius:999px;font-size:11px;font-weight:900;text-transform:uppercase;letter-spacing:.06em}.body{padding:34px 48px;flex:1}.ig{display:grid;grid-template-columns:1fr 1fr;gap:22px;margin-bottom:28px}.ib{background:#F8FAFC;border:1px solid #E2E8F0;border-radius:14px;padding:18px 20px}.ibt{display:flex;align-items:center;gap:7px;margin-bottom:13px}.ibt .dot{width:8px;height:8px;border-radius:50%;background:linear-gradient(135deg,#1a6b8a,#2ab5b5)}.ibt span{font-size:10px;font-weight:900;text-transform:uppercase;letter-spacing:.12em;color:#94A3B8}.ir{display:flex;justify-content:space-between;margin-bottom:7px}.ir:last-child{margin-bottom:0}.ir .l{font-size:11px;font-weight:600;color:#94A3B8;width:90px;flex-shrink:0}.ir .v{font-size:12px;font-weight:700;color:#1E293B;text-align:right;flex:1}.st{font-size:12px;font-weight:900;text-transform:uppercase;letter-spacing:.1em;color:#94A3B8;margin-bottom:12px}table{width:100%;border-collapse:collapse;border-radius:12px;overflow:hidden;border:1px solid #E2E8F0}thead tr{background:linear-gradient(135deg,#1a6b8a,#2ab5b5)}thead th{padding:12px 16px;text-align:left;font-size:10px;font-weight:900;text-transform:uppercase;letter-spacing:.1em;color:rgba(255,255,255,.9)}thead th:last-child{text-align:right}tfoot td{padding:13px 16px;font-size:13px;font-weight:900;background:linear-gradient(135deg,#1a6b8a,#2ab5b5);color:#fff;text-align:right}tfoot td:first-child{text-align:left;font-weight:700;color:rgba(255,255,255,.85)}.pm-box{margin-top:18px;padding:16px 20px;border-radius:14px;display:flex;align-items:center;justify-content:space-between}.ftr{padding:20px 48px 26px;border-top:1px solid #E2E8F0;margin-top:auto}.ftr-inner{display:flex;align-items:center;justify-content:space-between}.note{font-size:11px;color:#94A3B8;max-width:340px;line-height:1.65}.pw{text-align:right}.pw-lbl{font-size:9px;font-weight:700;text-transform:uppercase;letter-spacing:.14em;color:#94A3B8;margin-bottom:3px}.pw-brand{font-size:17px;font-weight:900;letter-spacing:-0.4px;color:#1E293B}.pw-brand span{background:linear-gradient(135deg,#1a6b8a,#2ab5b5);-webkit-background-clip:text;-webkit-text-fill-color:transparent}.pw-tag{font-size:10px;color:#94A3B8;margin-top:2px}</style></head>
<body><div class="page">
<div class="hdr">
  <div class="hdr-top">
    <div>
      <div class="brand">Med<span>oho</span></div>
      <div style="font-size:12px;font-weight:600;color:rgba(255,255,255,.65);margin-top:5px">${inv.hospName}</div>
      <div style="font-size:11px;color:rgba(255,255,255,.5);margin-top:2px">${inv.hospAddr}</div>
      <div style="font-size:11px;color:rgba(255,255,255,.5);margin-top:2px">${inv.hospPhone}</div>
    </div>
    <div class="inv-label">
      <h1>INVOICE</h1><div class="num">${inv.id}</div>
      <div style="margin-top:10px"><span class="pill" style="background:${sBg};color:${sC};border:1.5px solid ${sBd}">${inv.status.toUpperCase()}</span></div>
    </div>
  </div>
  <div class="hdr-meta">
    <div class="mg"><label>Invoice Date</label><p>${inv.date}</p></div>
    <div class="mg"><label>Attending Doctor</label><p>${inv.docName}</p></div>
    <div class="mg"><label>Department</label><p>${inv.dept}</p></div>
  </div>
</div>
<div class="body">
  <div class="ig">
    <div class="ib">
      <div class="ibt"><div class="dot"></div><span>Patient Information</span></div>
      <div class="ir"><span class="l">Name</span><span class="v">${inv.name}</span></div>
      <div class="ir"><span class="l">Patient ID</span><span class="v">${inv.patientId}</span></div>
      <div class="ir"><span class="l">Age</span><span class="v">${inv.patientAge} yrs</span></div>
      <div class="ir"><span class="l">Gender</span><span class="v">${inv.patientGender}</span></div>
      <div class="ir"><span class="l">Phone</span><span class="v">${inv.patientPhone}</span></div>
    </div>
    <div class="ib">
      <div class="ibt"><div class="dot"></div><span>Billing Summary</span></div>
      <div class="ir"><span class="l">Invoice No.</span><span class="v">${inv.id}</span></div>
      <div class="ir"><span class="l">Issue Date</span><span class="v">${inv.date}</span></div>
      <div class="ir"><span class="l">Status</span><span class="v"><span class="pill" style="padding:2px 10px;font-size:10px;background:${sBg};color:${sC};border:1px solid ${sBd}">${inv.status}</span></span></div>
      <div class="ir"><span class="l">Payment via</span><span class="v"><span class="pill" style="padding:2px 10px;font-size:10px;background:${pmBg};color:${pmC};border:1px solid ${pmBd}">${pmIcon} ${pmLabel}</span></span></div>
      <div class="ir" style="margin-top:10px;padding-top:10px;border-top:1px solid #E2E8F0"><span class="l" style="font-weight:900;color:#1E293B;font-size:13px">Total</span><span class="v" style="font-size:16px;font-weight:900;color:#1a6b8a">${inr(inv.amount)}</span></div>
    </div>
  </div>
  ${feeSectionHtml}
  ${
      hasReportSection
          ? `<div style="margin-top:16px;display:flex;justify-content:space-between;align-items:center;padding:14px 18px;background:linear-gradient(135deg,#1a6b8a,#2ab5b5);border-radius:12px;color:#fff;border:1px solid #E2E8F0">
    <span style="font-weight:800;font-size:13px;letter-spacing:.04em">Grand total</span>
    <span style="font-weight:900;font-size:18px">${inr(inv.amount)}</span>
    </div>`
          : ''
  }
  <div class="pm-box" style="background:${pmBg};border:1.5px solid ${pmBd}">
    <div style="display:flex;align-items:center;gap:14px">
      <div style="font-size:28px">${pmIcon}</div>
      <div>
        <div style="font-size:10px;font-weight:900;text-transform:uppercase;letter-spacing:.12em;color:${pmC};margin-bottom:5px">Payment Mode</div>
        <div style="font-size:15px;font-weight:900;color:#1E293B">${pmLabel}</div>
        <div style="font-size:11px;font-weight:600;color:#64748B;margin-top:2px">Payment received via ${pmLabel}</div>
      </div>
    </div>
    <div style="text-align:right">
      <div style="font-size:10px;font-weight:600;color:#94A3B8;margin-bottom:3px">Amount</div>
      <div style="font-size:22px;font-weight:900;color:${pmC}">${inr(inv.amount)}</div>
    </div>
  </div>
  ${splitHtml}
</div>
<div class="ftr">
  <div class="ftr-inner">
    <div class="note"><b>Note</b> This is a computer-generated invoice and does not require a physical signature. For queries, contact ${inv.hospPhone}.</div>
    <div class="pw">
      <div class="pw-lbl">Powered by</div>
      <div class="pw-brand">Med<span>oho</span></div>
      <div class="pw-tag">Healthcare Management Platform</div>
    </div>
  </div>
</div>
</div></body></html>`;
}
