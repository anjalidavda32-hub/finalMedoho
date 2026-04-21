import React, { useState, useEffect, useRef, useMemo } from 'react';
import Chart from 'chart.js/auto';
import ExcelJS from 'exceljs';

const scopedCSS = `
.analytics-page {
  --b:#1a6b8a;--t:#2ab5b5;--g:#5dcaa5;--a:#fac775;--bl:#b5d4f4;--pu:#a78bfa;
  --bg:#EEF3F8;--card:#fff;--border:#E2EAF2;--txt:#0F172A;--sub:#64748B;--muted:#94A3B8;
  --gc:rgba(0,0,0,0.04);--shadow:0 2px 12px rgba(0,0,0,0.06);
  font-family:'Sora',sans-serif;
  background:var(--bg);
  color:var(--txt);
  min-height: 100vh;
}
.analytics-page * { box-sizing:border-box; }
.analytics-page .dash { padding:20px 24px; max-width:1400px; margin:0 auto; }

.analytics-page .hdr { display:flex;align-items:flex-start;justify-content:space-between;margin-bottom:18px;flex-wrap:wrap;gap:10px;opacity:0;transform:translateY(-14px); }
.analytics-page .hdr-left h1 { font-size:22px;font-weight:900;color:var(--txt);letter-spacing:-.7px; margin:0; }
.analytics-page .hdr-left p { font-size:11px;color:var(--sub);font-weight:500;margin-top:2px; margin-bottom:0; }

.analytics-page .ftabs { display:flex;gap:3px;background:#fff;border:1px solid var(--border);border-radius:10px;padding:3px;box-shadow:var(--shadow); }
.analytics-page .ftabs button { padding:6px 13px;border-radius:7px;border:none;font-size:11px;font-weight:700;font-family:'Sora',sans-serif;cursor:pointer;transition:all .22s;color:var(--sub);background:transparent; }
.analytics-page .ftabs button.on { background:linear-gradient(135deg,#1a6b8a 0%, #2ab5b5 100%);color:#fff;box-shadow:0 4px 14px rgba(26,107,138,.35); }
.analytics-page .hdr-range { display:flex; flex-wrap:wrap; align-items:center; gap:10px; }
.analytics-page .custom-range { display:inline-flex; align-items:center; gap:8px; flex-wrap:wrap; background:#fff; border:1px solid var(--border); border-radius:10px; padding:4px 10px; box-shadow:var(--shadow); }
.analytics-page .custom-range label { font-size:10px; font-weight:800; color:var(--sub); text-transform:uppercase; letter-spacing:.06em; }
.analytics-page .custom-range input[type="date"] {
  padding:6px 10px; border:1px solid var(--border); border-radius:8px; font-size:11px; font-weight:700; font-family:'Sora',sans-serif;
  color:var(--txt); background:#f8fafc; min-height:32px;
}
.analytics-page .custom-range input[type="date"]:focus { outline:none; border-color:#2ab5b5; box-shadow:0 0 0 3px rgba(42,181,181,.2); }

.analytics-page .metrics{display:grid;grid-template-columns:repeat(4,1fr);gap:10px;margin-bottom:14px}
@media(max-width:700px){.analytics-page .metrics{grid-template-columns:repeat(2,1fr)}}
.analytics-page .mc{background:var(--card);border-radius:14px;border:1px solid var(--border);padding:14px 16px;opacity:0;transform:translateY(28px) scale(.97);will-change:transform,opacity;transition:box-shadow .2s,transform .2s}
.analytics-page .mc:hover{box-shadow:0 8px 28px rgba(0,0,0,.09);transform:translateY(-2px) scale(1.01)!important}
.analytics-page .mc-top{display:flex;align-items:center;justify-content:space-between;margin-bottom:12px}
.analytics-page .ic{width:34px;height:34px;border-radius:9px;display:flex;align-items:center;justify-content:center;flex-shrink:0}
.analytics-page .badge{font-size:9.5px;font-weight:700;font-family:'JetBrains Mono',monospace;padding:3px 7px;border-radius:20px;display:flex;align-items:center;gap:2px}
.analytics-page .badge.up{background:#e8f5e0;color:#2e6b0f} .analytics-page .badge.dn{background:#fceaea;color:#b02020}
.analytics-page .mv{font-size:26px;font-weight:900;color:var(--txt);letter-spacing:-1.2px;line-height:1;font-family:'JetBrains Mono',monospace}
.analytics-page .ml{font-size:9.5px;font-weight:700;color:var(--muted);text-transform:uppercase;letter-spacing:.08em;margin-top:4px}

.analytics-page .row{display:grid;gap:12px;margin-bottom:12px}
.analytics-page .r1{grid-template-columns:minmax(0,1.2fr) minmax(0,1fr)}
.analytics-page .r2{grid-template-columns:minmax(0,1.4fr) minmax(0,1fr)}
.analytics-page .r3{grid-template-columns:repeat(2,minmax(0,1fr))}
@media(max-width:700px){.analytics-page .r1, .analytics-page .r2, .analytics-page .r3{grid-template-columns:1fr}}

.analytics-page .cc{background:var(--card);border-radius:14px;border:1px solid var(--border);padding:16px 18px;opacity:0;transform:translateY(24px);will-change:transform,opacity;transition:box-shadow .2s}
.analytics-page .cc:hover{box-shadow:0 6px 22px rgba(0,0,0,.07)}
.analytics-page .ct{font-size:13px;font-weight:800;color:var(--txt);letter-spacing:-.3px}
.analytics-page .cs{font-size:10px;color:var(--muted);font-weight:500;margin-top:1px}

.analytics-page .itabs{display:flex;gap:2px;background:var(--bg);border-radius:8px;padding:2px;margin:8px 0 6px}
.analytics-page .itabs button{padding:4px 10px;border-radius:6px;border:none;font-size:9.5px;font-weight:700;font-family:'Sora',sans-serif;cursor:pointer;transition:all .18s;color:var(--sub);background:transparent}
.analytics-page .itabs button.on{background:linear-gradient(135deg,#1a6b8a 0%, #2ab5b5 100%);color:#fff;box-shadow:0 3px 10px rgba(26,107,138,.32)}

.analytics-page .leg{display:flex;flex-wrap:wrap;gap:8px;margin-bottom:6px}
.analytics-page .leg span{display:flex;align-items:center;gap:4px;font-size:9.5px;color:var(--sub);font-weight:600}
.analytics-page .ld{width:8px;height:8px;border-radius:2px;flex-shrink:0}

.analytics-page .dw{position:relative;height:148px}
.analytics-page .dc{position:absolute;top:50%;left:50%;transform:translate(-50%,-50%);text-align:center}
.analytics-page .dc .dv{font-size:17px;font-weight:900;color:var(--txt);line-height:1;font-family:'JetBrains Mono',monospace}
.analytics-page .dc .dl{font-size:9px;font-weight:700;color:var(--muted);text-transform:uppercase;letter-spacing:.07em;margin-top:2px}
.analytics-page .dl2{display:flex;justify-content:center;flex-wrap:wrap;gap:6px;margin-top:6px}
.analytics-page .dl2 span{display:flex;align-items:center;gap:4px;font-size:9.5px;color:var(--sub);font-weight:600}

.analytics-page .ptable{width:100%;border-collapse:collapse;margin-top:6px}
.analytics-page .ptable th{font-size:9px;font-weight:700;color:var(--muted);text-transform:uppercase;letter-spacing:.07em;padding:5px 6px;text-align:left;border-bottom:1px solid var(--border)}
.analytics-page .ptable td{font-size:10.5px;color:var(--txt);padding:6px 6px;border-bottom:1px solid rgba(226,234,242,.5);vertical-align:middle}
.analytics-page .ptable tr:last-child td{border-bottom:none}
.analytics-page .ptable tr:hover td{background:rgba(26,107,138,.03)}
.analytics-page .pstatus{display:inline-flex;align-items:center;gap:4px;font-size:9px;font-weight:700;padding:2px 7px;border-radius:10px}
.analytics-page .ps-lab{background:#fef3c7;color:#92400e}
.analytics-page .ps-mis{background:#fceaea;color:#b02020}
.analytics-page .ps-res{background:#e8f5e0;color:#2e6b0f}
.analytics-page .ps-pay{background:#eeedfe;color:#534ab7}

.analytics-page .reason-wrap{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,220px);gap:14px;align-items:start;margin-top:8px}
.analytics-page .reason-wrap.reason-wrap-single{grid-template-columns:1fr}
@media(max-width:700px){.analytics-page .reason-wrap{grid-template-columns:1fr}}

.analytics-page .rrow{display:flex;align-items:center;gap:8px;padding:6px 0;border-bottom:1px solid rgba(226,234,242,.5)}
.analytics-page .rrow.rrow-select{cursor:pointer;border-radius:8px;padding:6px 8px;margin:0 -8px}
.analytics-page .rrow.rrow-select:hover{background:rgba(26,107,138,.04)}
.analytics-page .rrow.rrow-select.is-on{background:rgba(26,107,138,.07);border-bottom-color:transparent}
.analytics-page .rrow input[type="radio"]{width:14px;height:14px;flex-shrink:0;accent-color:var(--b);cursor:pointer;margin:0}
.analytics-page .rrow:last-child{border-bottom:none}
.analytics-page .rrow-label{font-size:10px;font-weight:600;color:#374151;flex:1;min-width:0;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.analytics-page .rrow-impact{font-size:10px;font-weight:700;font-family:'JetBrains Mono',monospace;width:56px;text-align:right;flex-shrink:0}
.analytics-page .rrow-bar-wrap{width:80px;flex-shrink:0}
.analytics-page .rbar{height:5px;background:var(--bg);border-radius:3px;overflow:hidden}
.analytics-page .rbar-fill{height:100%;border-radius:3px;transition:width .8s cubic-bezier(.34,1.56,.64,1)}
.analytics-page .rtag{font-size:8.5px;font-weight:700;padding:2px 6px;border-radius:10px;flex-shrink:0}
.analytics-page .rtag-up{background:#e8f5e0;color:#2e6b0f}
.analytics-page .rtag-dn{background:#fceaea;color:#b02020}

.analytics-page .reason-preview-overlay{
  position:fixed;inset:0;background:rgba(15,23,42,.6);display:flex;align-items:center;justify-content:center;z-index:1200;padding:16px;
}
.analytics-page .reason-preview-modal{
  width:min(1560px,99vw);max-height:97vh;overflow:auto;background:#fff;border:1px solid var(--border);border-radius:14px;box-shadow:0 12px 40px rgba(0,0,0,.22);padding:22px;
}
.analytics-page .reason-preview-top{display:flex;align-items:center;justify-content:space-between;gap:8px;margin-bottom:10px}
.analytics-page .reason-preview-title{font-size:16px;font-weight:800;color:var(--txt)}
.analytics-page .reason-preview-close{border:1px solid var(--border);background:#fff;color:#475569;border-radius:8px;padding:5px 10px;font-size:11px;font-weight:700;cursor:pointer}
.analytics-page .reason-preview-close:hover{border-color:#1a6b8a;color:#1a6b8a}
.analytics-page .reason-preview-image{width:100%;border:1px solid var(--border);border-radius:10px;background:var(--bg)}
.analytics-page .reason-preview-modal .reason-wrap{grid-template-columns:1fr;gap:18px}
.analytics-page .reason-preview-modal .rrow-label{font-size:12px}
.analytics-page .reason-preview-modal .rrow-impact{font-size:12px;width:72px}
.analytics-page .reason-preview-modal .rrow-bar-wrap{width:160px}
.analytics-page .reason-preview-modal .rtag{font-size:10px}
`;

const B='#1a6b8a',T='#2ab5b5',G='#5dcaa5',A='#fac775',BL='#b5d4f4',PU='#a78bfa';
const tc='#94A3B8',gc='rgba(0,0,0,0.04)';
const tip={backgroundColor:'#fff',titleColor:'#0F172A',bodyColor:'#374151',borderColor:'rgba(0,0,0,0.09)',borderWidth:1,padding:10,cornerRadius:10,displayColors:true,boxPadding:4};

/* ── DATA ── */
const DATA={
  weekly:{
    labels:['Mon','Tue','Wed','Thu','Fri','Sat','Sun'],
    revenue:[18,22,16,28,31,14,8],
    appts:[12,19,8,22,15,6,3],
    metrics:{patients:287,appts:42,video:15,revenue:'₹42k',
      badges:{p:'▲ 8.3%',a:'▲ 5.1%',v:'▼ 2.4%',r:'▲ 11.2%'},
      types:{p:'up',a:'up',v:'dn',r:'up'},mlabel:'Appts Today'}
  },
  monthly:{
    labels:['W1','W2','W3','W4'],
    revenue:[88,102,95,118],
    appts:[62,78,70,89],
    metrics:{patients:1248,appts:299,video:86,revenue:'₹403k',
      badges:{p:'▲ 12.4%',a:'▲ 7.2%',v:'▼ 3.1%',r:'▲ 18.9%'},
      types:{p:'up',a:'up',v:'dn',r:'up'},mlabel:'Monthly Appts'}
  },
  yearly:{
    labels:['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'],
    revenue:[62,78,55,90,105,120,98,110,88,95,102,130],
    appts:[42,51,38,62,71,84,68,76,59,64,70,89],
    metrics:{patients:8640,appts:6740,video:1820,revenue:'₹14.2L',
      badges:{p:'▲ 22.1%',a:'▲ 14.6%',v:'▲ 6.2%',r:'▲ 31.4%'},
      types:{p:'up',a:'up',v:'up',r:'up'},mlabel:'Yearly Appts'}
  }
};

const MS_DAY = 86400000;

/** Sampled series for custom calendar range (demo analytics). */
const buildCustomRangeDataset = (startStr, endStr) => {
  const start = new Date(`${startStr}T12:00:00`);
  const end = new Date(`${endStr}T12:00:00`);
  if (Number.isNaN(+start) || Number.isNaN(+end) || start > end) {
    const w = DATA.weekly;
    return {
      labels: w.labels,
      revenue: [...w.revenue],
      appts: [...w.appts],
      metrics: { ...w.metrics, mlabel: 'Appts (select valid dates)' },
    };
  }
  const days = Math.floor((end - start) / MS_DAY) + 1;
  const MAX_POINTS = 16;
  const nPts = Math.min(MAX_POINTS, Math.max(2, days));
  const labels = [];
  const revenue = [];
  const appts = [];
  for (let p = 0; p < nPts; p += 1) {
    const dayIdx = nPts <= 1 ? 0 : Math.round((p * (days - 1)) / Math.max(1, nPts - 1));
    const d = new Date(start.getTime() + dayIdx * MS_DAY);
    labels.push(d.toLocaleDateString('en-GB', { day: '2-digit', month: 'short' }));
    const phase = (p / Math.max(1, nPts - 1)) * Math.PI * 2;
    revenue.push(Math.round(14 + 20 * (0.5 + 0.45 * Math.sin(phase + 0.7))));
    appts.push(Math.round(9 + 16 * (0.55 + 0.35 * Math.cos(phase))));
  }
  const totalAppt = appts.reduce((a, b) => a + b, 0);
  const totalRevK = revenue.reduce((a, b) => a + b, 0);
  return {
    labels,
    revenue,
    appts,
    metrics: {
      patients: Math.min(99999, Math.round(220 + totalAppt * 2.8)),
      appts: totalAppt,
      video: Math.round(totalAppt * 0.22),
      revenue: `₹${Math.max(1, Math.round(totalRevK / 8))}k`,
      badges: { p: '▲ 4.2%', a: '▲ 6.0%', v: '▲ 1.1%', r: '▲ 5.5%' },
      types: { p: 'up', a: 'up', v: 'up', r: 'up' },
      mlabel: 'Appts (custom range)',
    },
  };
};

/** Reject / cancel follow-up reasons (same set as follow-up reject modal). */
const CANCEL_REASON_OPTIONS = [
  'Very expensive hospital',
  'Doctor was not available',
  'Doctor is not good',
  'Issue resolved already',
  'Patient not interested',
  'Patient shifted to another hospital',
  'Duplicate/accidental request',
  'Other',
];

/** Plain English — keys must match CANCEL_REASON_OPTIONS exactly (for exports). */
const REASON_PLAIN_EN = {
  'Very expensive hospital':
    'Patient or family found cost too high; follow-up or visit was cancelled or moved.',
  'Doctor was not available':
    'Requested doctor was not available at the scheduled time; appointment was changed or dropped.',
  'Doctor is not good':
    'Patient was not satisfied with the doctor; did not continue the planned follow-up.',
  'Issue resolved already':
    'Health issue was already resolved; further follow-up was not needed.',
  'Patient not interested':
    'Patient declined interest in the service or follow-up.',
  'Patient shifted to another hospital':
    'Patient continued care at a different facility.',
  'Duplicate/accidental request':
    'Booking was duplicated or made by mistake.',
  'Other':
    'Other reason; any free-text entered on screen is included in the export under Other.',
};

const trendPlainEn = (t) => (t === 'up' ? 'Increase' : 'Decrease');

const mkCancelRows = (impacts, pcts, trends) =>
  CANCEL_REASON_OPTIONS.map((reason, i) => ({
    reason,
    impact: impacts[i],
    pct: pcts[i],
    trend: trends[i],
  }));

const CHANGE={
  weekly:{
    rows: mkCancelRows(
      ['+14', '+11', '–9', '+8', '–12', '+10', '–6', '+4'],
      [20, 17, 14, 13, 12, 11, 8, 5],
      ['up', 'up', 'dn', 'up', 'dn', 'up', 'dn', 'up']
    ),
    trendLabels:['Mon','Tue','Wed','Thu','Fri','Sat','Sun'],
    trendData:{
      'Referrals':[4,6,8,10,12,14,18],
      'No-shows':[3,5,4,6,7,8,8],
      'App Bk':[2,3,5,6,7,8,9],
    }
  },
  monthly:{
    rows: mkCancelRows(
      ['+28', '+22', '–16', '+18', '–20', '+24', '–10', '+8'],
      [19, 16, 14, 13, 12, 11, 9, 6],
      ['up', 'up', 'dn', 'up', 'dn', 'up', 'dn', 'up']
    ),
    trendLabels:['W1','W2','W3','W4'],
    trendData:{
      'Marketing':[8,16,28,34],
      'Insurance':[5,12,18,22],
      'Closures':[-4,-8,-11,-14],
    }
  },
  yearly:{
    rows: mkCancelRows(
      ['+120', '+95', '–72', '+88', '–64', '+102', '–48', '+36'],
      [18, 16, 14, 13, 12, 11, 9, 7],
      ['up', 'up', 'dn', 'up', 'dn', 'up', 'dn', 'up']
    ),
    trendLabels:['Q1','Q2','Q3','Q4'],
    trendData:{
      'Branch':[30,80,150,210],
      'Retention':[40,90,140,180],
      'Scheme':[20,60,110,140],
    }
  }
};

const PENDING={
  weekly:[
    {reason:'No Response',count:14,status:'lab',pct:33},
    {reason:'Payment Pending',count:8,status:'pay',pct:19},
    {reason:'Rescheduled',count:11,status:'res',pct:26},
    {reason:'Missed Call',count:9,status:'mis',pct:21},
  ],
  monthly:[
    {reason:'No Response',count:48,status:'lab',pct:29},
    {reason:'Payment Pending',count:31,status:'pay',pct:19},
    {reason:'Rescheduled',count:42,status:'res',pct:25},
    {reason:'Missed Call',count:38,status:'mis',pct:23},
    {reason:'Insurance Hold',count:7,status:'lab',pct:4},
  ],
  yearly:[
    {reason:'No Response',count:520,status:'lab',pct:31},
    {reason:'Payment Pending',count:380,status:'pay',pct:23},
    {reason:'Rescheduled',count:410,status:'res',pct:24},
    {reason:'Missed Call',count:290,status:'mis',pct:17},
    {reason:'Insurance Hold',count:84,status:'lab',pct:5},
  ]
};

const statusMap={
  lab:{cls:'ps-lab',label:'Lab Pending'},
  mis:{cls:'ps-mis',label:'Missed'},
  res:{cls:'ps-res',label:'Rescheduled'},
  pay:{cls:'ps-pay',label:'Pay Due'},
};

const TOP_DIAGNOSES = [
    { diagnosis: 'Hypertension', cases: 87 },
    { diagnosis: 'Diabetes', cases: 64 },
    { diagnosis: 'Cold / Flu', cases: 58 },
    { diagnosis: 'Back Pain', cases: 41 },
    { diagnosis: 'Anxiety', cases: 35 },
    { diagnosis: 'Migraine', cases: 28 },
];

const PATIENT_TYPE_SPLIT = [
    { type: 'In-clinic', pct: 45 },
    { type: 'Video', pct: 28 },
    { type: 'App Booking', pct: 27 },
];

/** Same labels/values as the Hourly Traffic chart (`buildHourChart`). */
const HOURLY_CHART_LABELS = ['8am', '9', '10', '11', '12', '1pm', '2', '3', '4', '5', '6'];
const HOURLY_CHART_VISITS = [2, 5, 9, 14, 11, 8, 13, 10, 7, 4, 1];

/** Keeps values like "+14" / "–8" from being parsed as formulas or losing the sign in Excel. */
function applyTextFormatByKey(sheet, key) {
    if (!sheet?.columns?.length) return;
    const colIndex = sheet.columns.findIndex((c) => c && c.key === key) + 1;
    if (colIndex < 1) return;
    sheet.getColumn(colIndex).numFmt = '@';
    sheet.eachRow((row, rowNumber) => {
        if (rowNumber === 1) return;
        const cell = row.getCell(colIndex);
        if (cell.value !== null && cell.value !== undefined) {
            cell.value = String(cell.value);
        }
    });
}

/* ── ANIMATIONS ── */
function spring(from, to, cb, done) {
    let pos = from, vel = 0;
    const stiff = 180, damp = 22, mass = 1, dt = 1 / 60;
    const step = () => {
        const f = -stiff * (pos - to) - damp * vel;
        vel += f / mass * dt; pos += vel * dt; cb(pos);
        if (Math.abs(pos - to) < .003 && Math.abs(vel) < .003) {
            cb(to); done && done();
        }
        else requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
}
function ease(t) { return t < .5 ? 4 * t * t * t : (t - 1) * (2 * t - 2) * (2 * t - 2) + 1 }
function animEl(el, delay) {
    if (!el) return;
    setTimeout(() => {
        spring(0, 1, p => {
            if (!el) return;
            el.style.opacity = Math.min(p, 1);
            const y = 28 * (1 - p), s = 0.97 + 0.03 * p;
            el.style.transform = `translateY(${y.toFixed(2)}px) scale(${s.toFixed(4)})`;
        });
    }, delay);
}

const AnimatedText = ({ targetStr, isNumber, prefix = '', suffix = '' }) => {
    const [val, setVal] = useState(isNumber ? 0 : targetStr);

    useEffect(() => {
        if (!isNumber) {
            setVal(targetStr);
            return;
        }

        const target = parseInt(String(targetStr).replace(/[^0-9]/g, '')) || 0;
        const dur = 1000, start = performance.now();
        let frameId;

        const run = now => {
            const t = Math.min((now - start) / dur, 1);
            const v = Math.round(ease(t) * target);
            setVal(v);
            if (t < 1) frameId = requestAnimationFrame(run);
        };
        frameId = requestAnimationFrame(run);
        return () => { if (frameId) cancelAnimationFrame(frameId); };
    }, [targetStr, isNumber]);

    return <>{isNumber ? `${prefix}${val >= 1000 ? val.toLocaleString() : val}${suffix}` : val}</>;
};

const ReasonRow = ({ r, index, selectionMode, selectedReason, onSelectReason }) => {
    const [w, setW] = useState(0);
    useEffect(() => {
        setW(0);
        const t = setTimeout(() => setW(r.pct), 100 + index * 70);
        return () => clearTimeout(t);
    }, [r, index]);

    const selected = selectionMode && selectedReason === r.reason;
    const rowClass = selectionMode ? `rrow rrow-select${selected ? ' is-on' : ''}` : 'rrow';

    return (
        <div
            className={rowClass}
            role={selectionMode ? 'button' : undefined}
            tabIndex={selectionMode ? 0 : undefined}
            onClick={selectionMode ? () => onSelectReason(r.reason) : undefined}
            onKeyDown={
                selectionMode
                    ? (e) => {
                          if (e.key === 'Enter' || e.key === ' ') {
                              e.preventDefault();
                              onSelectReason(r.reason);
                          }
                      }
                    : undefined
            }
        >
            <span className="rrow-label">{r.reason}</span>
            <div className="rrow-bar-wrap">
                <div className="rbar">
                    <div className="rbar-fill" style={{ width: `${w}%`, background: r.trend === 'up' ? B : '#e57373' }} />
                </div>
            </div>
            <span className="rrow-impact" style={{ color: r.trend === 'up' ? '#2e6b0f' : '#b02020' }}>{r.impact}</span>
            <span className={`rtag ${r.trend === 'up' ? 'rtag-up' : 'rtag-dn'}`}>{r.trend === 'up' ? '▲' : '▼'}</span>
        </div>
    );
};

/* ── CHART BUILDERS ── */
const buildRevChart = (dataset, chartsRef, canvasRef) => {
    const d = dataset;
    if (chartsRef.current.rev) {
        chartsRef.current.rev.data.labels = d.labels;
        chartsRef.current.rev.data.datasets[0].data = d.revenue;
        chartsRef.current.rev.data.datasets[1].data = d.appts;
        chartsRef.current.rev.update({ duration: 600, easing: 'easeInOutCubic' });
    } else if (canvasRef.current) {
        chartsRef.current.rev = new Chart(canvasRef.current, {
            type: 'line',
            data: {
                labels: d.labels,
                datasets: [
                    {
                        label: 'Revenue (₹k)', data: d.revenue,
                        borderColor: B, backgroundColor: 'rgba(26,107,138,0.06)',
                        fill: true, tension: .42, borderWidth: 2.5,
                        pointBackgroundColor: B, pointRadius: 3, pointHoverRadius: 7,
                        borderDash: [],
                        yAxisID: 'y'
                    },
                    {
                        label: 'Appointments', data: d.appts,
                        borderColor: G, backgroundColor: 'transparent',
                        fill: false, tension: .42, borderWidth: 2.5,
                        pointBackgroundColor: G, pointRadius: 3, pointHoverRadius: 7,
                        borderDash: [6, 3],
                        yAxisID: 'y2'
                    }
                ]
            },
            options: {
                responsive: true, maintainAspectRatio: false,
                animation: { duration: 1000, easing: 'easeOutQuart' },
                interaction: { mode: 'index', intersect: false },
                plugins: {
                    legend: { display: false },
                    tooltip: {
                        ...tip, callbacks: {
                            label: ctx => {
                                const pre = ctx.datasetIndex === 0 ? '₹' : '';
                                const suf = ctx.datasetIndex === 0 ? 'k' : ' appts';
                                return ' ' + ctx.dataset.label + ': ' + pre + ctx.parsed.y + suf;
                            }
                        }
                    }
                },
                scales: {
                    x: { grid: { display: false }, ticks: { color: tc, font: { size: 10 } }, border: { display: false } },
                    y: {
                        position: 'left', grid: { color: gc },
                        ticks: { color: B, font: { size: 10, weight: '600' }, callback: v => '₹' + v + 'k' },
                        border: { display: false }
                    },
                    y2: {
                        position: 'right', grid: { display: false },
                        ticks: { color: G, font: { size: 10, weight: '600' }, callback: v => v + ' apt' },
                        border: { display: false }
                    }
                }
            }
        });
    }
}

const buildDonChart = (chartsRef, canvasRef) => {
    if (chartsRef.current.don || !canvasRef.current) return;
    chartsRef.current.don = new Chart(canvasRef.current, {
        type: 'doughnut',
        data: {
            labels: ['In-clinic', 'Video', 'App Booking'],
            datasets: [{
                data: [0, 0, 0], backgroundColor: [B, G, PU],
                borderWidth: 4, borderColor: '#fff', hoverOffset: 8
            }]
        },
        options: {
            responsive: true, maintainAspectRatio: false, cutout: '70%',
            animation: { animateRotate: true, animateScale: false, duration: 1200, easing: 'easeOutQuart' },
            plugins: {
                legend: { display: false },
                tooltip: {
                    ...tip, callbacks: {
                        label: c => ' ' + c.label + ': ' + [45, 28, 27][c.dataIndex] + '%'
                    }
                }
            }
        }
    });
}

const buildHourChart = (chartsRef, canvasRef) => {
    if (chartsRef.current.hour || !canvasRef.current) return;
    chartsRef.current.hour = new Chart(canvasRef.current, {
        type: 'line',
        data: {
            labels: HOURLY_CHART_LABELS,
            datasets: [{
                label: 'Patients', data: HOURLY_CHART_VISITS,
                borderColor: B, backgroundColor: 'rgba(26,107,138,0.07)',
                fill: true, tension: .44, pointBackgroundColor: B,
                pointRadius: 3, pointHoverRadius: 7, borderWidth: 2.5
            }]
        },
        options: {
            responsive: true, maintainAspectRatio: false,
            animation: { duration: 1300, easing: 'easeInOutQuart' },
            plugins: { legend: { display: false }, tooltip: tip },
            scales: {
                x: { grid: { display: false }, ticks: { color: tc, font: { size: 10 } }, border: { display: false } },
                y: { grid: { color: gc }, ticks: { color: tc, font: { size: 10 }, stepSize: 4 }, border: { display: false } },
            }
        }
    });
}

const buildDiagChart = (chartsRef, canvasRef) => {
    if (chartsRef.current.diag || !canvasRef.current) return;
    chartsRef.current.diag = new Chart(canvasRef.current, {
        type: 'bar',
        data: {
            labels: TOP_DIAGNOSES.map((d) => d.diagnosis),
            datasets: [{
                label: 'Cases', data: TOP_DIAGNOSES.map((d) => d.cases),
                backgroundColor: [B, T, G, A, BL, '#f5c4b3'], borderRadius: 5, borderSkipped: false
            }]
        },
        options: {
            indexAxis: 'y', responsive: true, maintainAspectRatio: false,
            animation: { duration: 1000, easing: 'easeOutQuart', delay: ctx => ctx.dataIndex * 90 },
            plugins: { legend: { display: false }, tooltip: tip },
            scales: {
                x: { grid: { color: gc }, ticks: { color: tc, font: { size: 10 } }, border: { display: false } },
                y: { grid: { display: false }, ticks: { color: '#475569', font: { size: 10, weight: '600' } }, border: { display: false } },
            }
        }
    });
}

const buildTrendChart = (f, chartsRef, canvasRef) => {
    const { trendLabels, trendData } = CHANGE[f];
    const trendColors = [B, G, A];
    const keys = Object.keys(trendData);
    const xAxisTitleByFilter = {
        weekly: 'Day of Week',
        monthly: 'Week',
        yearly: 'Quarter',
    };
    const datasets = keys.map((k, i) => ({
        label: k,
        data: trendData[k],
        borderColor: trendColors[i],
        backgroundColor: 'transparent',
        fill: false, tension: .34,
        borderWidth: 3,
        pointRadius: 0, pointHoverRadius: 0, pointHitRadius: 14,
        pointBorderWidth: 0,
        borderDash: i === 2 ? [4, 3] : [],
        cubicInterpolationMode: 'monotone',
    }));

    if (chartsRef.current.trend) {
        chartsRef.current.trend.data.labels = trendLabels;
        chartsRef.current.trend.data.datasets = datasets;
        chartsRef.current.trend.update({ duration: 500, easing: 'easeInOutCubic' });
    } else if (canvasRef.current) {
        chartsRef.current.trend = new Chart(canvasRef.current, {
            type: 'line',
            data: { labels: trendLabels, datasets },
            options: {
                responsive: true, maintainAspectRatio: false,
                animation: { duration: 900, easing: 'easeOutQuart' },
                interaction: { mode: 'index', intersect: false },
                plugins: {
                    legend: {
                        display: true, position: 'bottom',
                        labels: {
                            boxWidth: 8, boxHeight: 8, font: { size: 9 }, color: tc, padding: 8,
                            generateLabels: chart => chart.data.datasets.map((ds, i) => ({
                                text: ds.label, fillStyle: trendColors[i], strokeStyle: trendColors[i], lineWidth: 2,
                                hidden: false, index: i
                            }))
                        }
                    },
                    tooltip: {
                        ...tip,
                        callbacks: {
                            label: (ctx) => ` ${ctx.dataset.label}: ${Number(ctx.parsed.y).toLocaleString()}`,
                        },
                    },
                },
                scales: {
                    x: {
                        grid: { display: false },
                        ticks: { color: tc, font: { size: 10, weight: '600' } },
                        title: { display: true, text: xAxisTitleByFilter[f], color: tc, font: { size: 10, weight: '700' } },
                        border: { display: false },
                    },
                    y: {
                        beginAtZero: true,
                        grace: '12%',
                        grid: { color: gc },
                        ticks: { color: tc, font: { size: 10 }, precision: 0 },
                        title: { display: true, text: 'Cases', color: tc, font: { size: 10, weight: '700' } },
                        border: { display: false },
                    },
                }
            }
        });
    }
}


/* ── MAIN COMPONENT ── */
const AnalyticsPage = () => {
    const [flt, setFlt] = useState('weekly');
    const [changeFlt, setChangeFlt] = useState('weekly');
    const [pendFlt, setPendFlt] = useState('weekly');
    const [customStart, setCustomStart] = useState(() => {
        const d = new Date();
        d.setDate(d.getDate() - 13);
        return d.toISOString().slice(0, 10);
    });
    const [customEnd, setCustomEnd] = useState(() => new Date().toISOString().slice(0, 10));

    const mainChartData = useMemo(() => {
        if (flt !== 'custom') return DATA[flt];
        return buildCustomRangeDataset(customStart, customEnd);
    }, [flt, customStart, customEnd]);

    const dashboardPeriodLabel = useMemo(() => {
        if (flt !== 'custom') return flt;
        return `${customStart} → ${customEnd}`;
    }, [flt, customStart, customEnd]);
    const [selectedCancelReason, setSelectedCancelReason] = useState(CANCEL_REASON_OPTIONS[0]);
    const [cancelOtherDetail, setCancelOtherDetail] = useState('');
    const [previewModal, setPreviewModal] = useState({
        open: false,
        title: '',
        type: 'chart',
        chartKind: 'rev',
    });
    const modalChartCanvasRef = useRef(null);
    const modalChartRef = useRef(null);

    const cancelReasonExportLabel = () => {
        if (selectedCancelReason !== 'Other') return selectedCancelReason;
        const t = cancelOtherDetail.trim();
        return t ? `Other — ${t}` : 'Other (no details entered)';
    };

    const addBeginnerGuideSheet = (workbook) => {
        const sheet = addStyledSheet(
            workbook,
            'Read_Me',
            [
                { header: 'Topic', key: 'topic', width: 36 },
                { header: 'Description', key: 'description', width: 82 },
            ],
            [
                {
                    topic: '1. About this workbook',
                    description:
                        'Medoho Analytics export. It contains clinic metrics and a structured list of reasons patients may cancel or change follow-up (same categories as the in-app reject list).',
                },
                {
                    topic: '2. Where to start',
                    description:
                        'Open the next sheet, "Patient_Cancel_Reasons", for a clear table: each row is one reason, with a short explanation, impact score, share (%), trend, and whether it was selected at export.',
                },
                {
                    topic: '3. Impact scores (e.g. +14, –9)',
                    description:
                        'Signed values are relative impact indicators from the model used on the dashboard. Positive values generally align with an upward trend for that reason; negative values align with a downward trend.',
                },
                {
                    topic: '4. Share (%)',
                    description:
                        'Approximate share of the mix attributed to that reason for the selected period (weekly / monthly / yearly).',
                },
                {
                    topic: '5. Other sheets (alphabetical tab order may vary)',
                    description:
                        'Summary: headline KPIs. Revenue_Appointments: revenue and visits by period. Patient_Types: channel mix. Hourly_Traffic: visits by hour. Top_Diagnoses: common diagnoses. Pending_Appointments: queue reasons. Impact_Trend: time series used on the chart.',
                },
                {
                    topic: '6. Periods used in this file',
                    description: `Main charts: "${dashboardPeriodLabel}". Cancel / reason breakdown: "${changeFlt}". Pending table: "${pendFlt}".`,
                },
                {
                    topic: '7. Selected cancel reason at export',
                    description: cancelReasonExportLabel(),
                },
            ]
        );
        applyTextFormatByKey(sheet, 'topic');
        applyTextFormatByKey(sheet, 'description');
    };

    const addPatientCancelPlainSheet = (workbook) => {
        const rows = CHANGE[changeFlt].rows.map((r, i) => ({
            row_no: i + 1,
            reason: r.reason,
            explanation: REASON_PLAIN_EN[r.reason] || '',
            impact: r.impact,
            share_pct: `${r.pct}%`,
            trend: trendPlainEn(r.trend),
            selected_for_export: r.reason === selectedCancelReason ? 'Yes' : 'No',
        }));
        const sheet = addStyledSheet(
            workbook,
            'Patient_Cancel_Reasons',
            [
                { header: 'Row', key: 'row_no', width: 6 },
                { header: 'Reason', key: 'reason', width: 34 },
                { header: 'Explanation (patient perspective)', key: 'explanation', width: 56 },
                { header: 'Impact', key: 'impact', width: 12 },
                { header: 'Share (%)', key: 'share_pct', width: 12 },
                { header: 'Trend', key: 'trend', width: 14 },
                { header: 'Selected at export', key: 'selected_for_export', width: 18 },
            ],
            rows
        );
        applyTextFormatByKey(sheet, 'reason');
        applyTextFormatByKey(sheet, 'explanation');
        applyTextFormatByKey(sheet, 'impact');
        applyTextFormatByKey(sheet, 'share_pct');
        applyTextFormatByKey(sheet, 'trend');
        applyTextFormatByKey(sheet, 'selected_for_export');
    };

    const addCancelSelectionSheet = (workbook) => {
        const impactRows = CHANGE[changeFlt].rows.map((r) => ({
            field: r.reason,
            value: `${r.impact} | ${r.pct}% | ${r.trend === 'up' ? 'up' : 'down'} — ${REASON_PLAIN_EN[r.reason] || ''}`,
        }));
        const sheet = addStyledSheet(
            workbook,
            'Cancel_Reason_Selection',
            [
                { header: 'Field', key: 'field', width: 40 },
                { header: 'Value', key: 'value', width: 78 },
            ],
            [
                {
                    field: 'Selected cancel / change reason',
                    value: cancelReasonExportLabel(),
                },
                { field: 'Reason list period (weekly / monthly / yearly)', value: changeFlt },
                { field: 'Dashboard charts period', value: dashboardPeriodLabel },
                { field: 'Pending appointments table period', value: pendFlt },
                { field: 'Export timestamp (ISO 8601)', value: new Date().toISOString() },
                { field: '--- All reasons (impact | share | trend | note) ---', value: '' },
                ...impactRows,
            ]
        );
        applyTextFormatByKey(sheet, 'field');
        applyTextFormatByKey(sheet, 'value');
    };

    const addReasonRowsWithSelectionSheet = (workbook, sheetName = 'Reason_for_Change_Cancel') => {
        const sheet = addStyledSheet(
            workbook,
            sheetName,
            [
                { header: 'Reason', key: 'reason', width: 34 },
                { header: 'Explanation', key: 'explanation', width: 52 },
                { header: 'Impact', key: 'impact', width: 12 },
                { header: 'Share (%)', key: 'pct', width: 10 },
                { header: 'Trend', key: 'trend', width: 10 },
                { header: 'Selected', key: 'sel', width: 12 },
            ],
            CHANGE[changeFlt].rows.map((row) => ({
                ...row,
                explanation: REASON_PLAIN_EN[row.reason] || '',
                sel: row.reason === selectedCancelReason ? 'Yes' : 'No',
            }))
        );
        applyTextFormatByKey(sheet, 'explanation');
        applyTextFormatByKey(sheet, 'impact');
        applyTextFormatByKey(sheet, 'trend');
        applyTextFormatByKey(sheet, 'sel');
        return sheet;
    };

    const addImpactTrendSheet = (workbook) => {
        const trend = CHANGE[changeFlt];
        const keys = Object.keys(trend.trendData);
        addStyledSheet(
            workbook,
            'Impact_Trend',
            [
                { header: 'Period', key: 'period', width: 14 },
                ...keys.map((k) => ({ header: k, key: k, width: 16 })),
            ],
            trend.trendLabels.map((period, i) => {
                const row = { period };
                keys.forEach((k) => {
                    row[k] = trend.trendData[k][i];
                });
                return row;
            })
        );
    };

    /** Every analytics export (any Export button or Full Report) fills the same sheets — full dashboard data. */
    const populateCompleteAnalyticsWorkbook = (workbook) => {
        const m = mainChartData.metrics;

        addBeginnerGuideSheet(workbook);
        addPatientCancelPlainSheet(workbook);
        addCancelSelectionSheet(workbook);

        addStyledSheet(
            workbook,
            'Summary',
            [
                { header: 'Metric', key: 'metric', width: 26 },
                { header: 'Value', key: 'value', width: 20 },
                { header: 'Change (delta)', key: 'delta', width: 18 },
            ],
            [
                { metric: 'Total Patients', value: m.patients, delta: m.badges.p },
                { metric: m.mlabel, value: m.appts, delta: m.badges.a },
                { metric: 'Video Consults', value: m.video, delta: m.badges.v },
                { metric: 'Total Revenue', value: m.revenue, delta: m.badges.r },
            ]
        );

        addStyledSheet(
            workbook,
            'Revenue_Appointments',
            [
                { header: 'Period', key: 'label', width: 16 },
                { header: 'Revenue (INR thousands)', key: 'revenue', width: 24 },
                { header: 'Appointments', key: 'appts', width: 18 },
            ],
            mainChartData.labels.map((label, i) => ({
                label,
                revenue: mainChartData.revenue[i],
                appts: mainChartData.appts[i],
            }))
        );

        addStyledSheet(
            workbook,
            'Patient_Types',
            [
                { header: 'Channel', key: 'type', width: 22 },
                { header: 'Share (%)', key: 'pct', width: 14 },
            ],
            PATIENT_TYPE_SPLIT
        );

        addStyledSheet(
            workbook,
            'Hourly_Traffic',
            [
                { header: 'Time slot', key: 'hour', width: 14 },
                { header: 'Visit count', key: 'visits', width: 16 },
            ],
            HOURLY_CHART_LABELS.map((hour, i) => ({ hour, visits: HOURLY_CHART_VISITS[i] }))
        );

        addStyledSheet(
            workbook,
            'Top_Diagnoses',
            [
                { header: 'Diagnosis', key: 'diagnosis', width: 28 },
                { header: 'Case count', key: 'cases', width: 14 },
            ],
            TOP_DIAGNOSES
        );

        addReasonRowsWithSelectionSheet(workbook, 'Reason_For_Change');

        const summaryMetricsSheet = addStyledSheet(
            workbook,
            'Summary_Metrics',
            [
                { header: 'Reason', key: 'name', width: 32 },
                { header: 'Impact', key: 'value', width: 14 },
                { header: 'Selected at export', key: 'selected', width: 18 },
            ],
            CHANGE[changeFlt].rows.map((r) => ({
                name: r.reason,
                value: r.impact,
                selected: r.reason === selectedCancelReason ? 'Yes' : 'No',
            }))
        );
        applyTextFormatByKey(summaryMetricsSheet, 'name');
        applyTextFormatByKey(summaryMetricsSheet, 'value');
        applyTextFormatByKey(summaryMetricsSheet, 'selected');

        addImpactTrendSheet(workbook);

        addStyledSheet(
            workbook,
            'Pending_Appointments',
            [
                { header: 'Reason', key: 'reason', width: 26 },
                { header: 'Count', key: 'count', width: 12 },
                { header: 'Status', key: 'status', width: 16 },
                { header: 'Share (%)', key: 'pct', width: 12 },
            ],
            PENDING[pendFlt].map((r) => ({
                reason: r.reason,
                count: r.count,
                status: statusMap[r.status]?.label || r.status,
                pct: `${r.pct}%`,
            }))
        );

        const overviewRows = [
            {
                section: 'Summary KPIs',
                name: 'Total Patients',
                value: m.patients,
                details: `Change: ${m.badges.p}`,
            },
            { section: 'Summary KPIs', name: m.mlabel, value: m.appts, details: `Change: ${m.badges.a}` },
            {
                section: 'Summary KPIs',
                name: 'Video consults',
                value: m.video,
                details: `Change: ${m.badges.v}`,
            },
            {
                section: 'Summary KPIs',
                name: 'Total revenue',
                value: m.revenue,
                details: `Change: ${m.badges.r}`,
            },
            ...PATIENT_TYPE_SPLIT.map((p) => ({
                section: 'Patient channel mix',
                name: p.type,
                value: `${p.pct}%`,
                details: 'Share of consultations',
            })),
            ...HOURLY_CHART_LABELS.map((hour, i) => ({
                section: 'Hourly traffic',
                name: hour,
                value: HOURLY_CHART_VISITS[i],
                details: 'Visits in that slot (same as chart)',
            })),
        ];

        const reasonRows = [
            {
                section: 'Cancel / change — selection',
                name: 'Reason selected at export',
                value: cancelReasonExportLabel(),
                details: `Reason list period: ${changeFlt}`,
            },
            ...CHANGE[changeFlt].rows.map((r) => ({
                section: 'Cancel / change — all reasons',
                name: r.reason,
                value: r.impact,
                details: `${REASON_PLAIN_EN[r.reason] || ''} | Share ${r.pct}% | Trend ${r.trend.toUpperCase()}${r.reason === selectedCancelReason ? ' | SELECTED' : ''}`,
            })),
        ];
        const pendingRows = PENDING[pendFlt].map((r) => ({
            section: 'Pending appointments',
            name: r.reason,
            value: r.count,
            details: `${r.pct}% · ${statusMap[r.status]?.label || r.status}`,
        }));
        const diagnosisRows = TOP_DIAGNOSES.map((d) => ({
            section: 'Top diagnoses',
            name: d.diagnosis,
            value: d.cases,
            details: 'Recorded cases',
        }));
        const revenueDetailRows = mainChartData.labels.map((label, i) => ({
            section: 'Revenue and appointments',
            name: label,
            value: `₹${mainChartData.revenue[i]}k`,
            details: `${mainChartData.appts[i]} appointments · period ${dashboardPeriodLabel}`,
        }));
        const trendKeys = Object.keys(CHANGE[changeFlt].trendData);
        const trendRows = CHANGE[changeFlt].trendLabels.map((period, i) => ({
            section: 'Impact trend (chart series)',
            name: period,
            value: trendKeys.map((k) => `${k}: ${CHANGE[changeFlt].trendData[k][i]}`).join(' · '),
            details: `Period scope: ${changeFlt}`,
        }));

        const sectionSheet = addStyledSheet(
            workbook,
            'Section_Names_And_Data',
            [
                { header: 'Category', key: 'section', width: 28 },
                { header: 'Item', key: 'name', width: 34 },
                { header: 'Value', key: 'value', width: 22 },
                { header: 'Notes', key: 'details', width: 56 },
            ],
            [
                ...overviewRows,
                ...revenueDetailRows,
                ...reasonRows,
                ...trendRows,
                ...pendingRows,
                ...diagnosisRows,
            ]
        );
        applyTextFormatByKey(sectionSheet, 'value');
        applyTextFormatByKey(sectionSheet, 'details');
    };

    const triggerWorkbookDownload = async (workbook, baseName) => {
        const buffer = await workbook.xlsx.writeBuffer();
        const blob = new Blob([buffer], {
            type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
        });
        const url = window.URL.createObjectURL(blob);
        const anchor = document.createElement('a');
        anchor.href = url;
        anchor.download = `${baseName}_${new Date().toISOString().split('T')[0]}.xlsx`;
        anchor.click();
        window.URL.revokeObjectURL(url);
    };

    const addStyledSheet = (workbook, name, columns, rows) => {
        const sheet = workbook.addWorksheet(name);
        sheet.columns = columns;
        if (rows?.length) sheet.addRows(rows);
        const header = sheet.getRow(1);
        header.font = { bold: true, color: { argb: 'FFFFFFFF' } };
        header.fill = {
            type: 'pattern',
            pattern: 'solid',
            fgColor: { argb: 'FF1A6B8A' },
        };
        return sheet;
    };

    /** Any chart/card Export downloads the same complete workbook (all sheets). */
    const handleDownloadChart = async () => {
        try {
            const workbook = new ExcelJS.Workbook();
            populateCompleteAnalyticsWorkbook(workbook);
            await triggerWorkbookDownload(
                workbook,
                `Analytics_Data_${flt === 'custom' ? `custom_${customStart}_${customEnd}` : flt}`
            );
        } catch (error) {
            console.error('Failed to export analytics data', error);
        }
    };

    const downloadFullDashboard = async () => {
        try {
            const workbook = new ExcelJS.Workbook();
            populateCompleteAnalyticsWorkbook(workbook);
            await triggerWorkbookDownload(
                workbook,
                `Analytics_Data_${flt === 'custom' ? `custom_${customStart}_${customEnd}` : flt}`
            );
        } catch (error) {
            console.error('Failed to export analytics workbook', error);
        }
    };

    const chartsRef = useRef({});
    const chartRevRef = useRef(null);
    const chartDonRef = useRef(null);
    const chartHourRef = useRef(null);
    const chartDiagRef = useRef(null);
    const chartTrendRef = useRef(null);

    const hdrRef = useRef(null);
    const mcRefs = useRef([]);
    const ccRefs = useRef([]);

    // Initialize animations & static charts on mount
    useEffect(() => {
        spring(0, 1, p => {
            if (hdrRef.current) {
                hdrRef.current.style.opacity = Math.min(p, 1);
                hdrRef.current.style.transform = `translateY(${-14 * (1 - p)}px)`;
            }
        });

        mcRefs.current.forEach((el, i) => animEl(el, 100 + i * 70));
        ccRefs.current.forEach((el, i) => animEl(el, 350 + i * 80));

        buildRevChart(DATA.weekly, chartsRef, chartRevRef);
        buildDonChart(chartsRef, chartDonRef);
        buildHourChart(chartsRef, chartHourRef);
        buildDiagChart(chartsRef, chartDiagRef);
        buildTrendChart(changeFlt, chartsRef, chartTrendRef);

        setTimeout(() => {
            if (chartsRef.current.don) {
                chartsRef.current.don.data.datasets[0].data = [45, 28, 27];
                chartsRef.current.don.update({ duration: 1200, easing: 'easeOutQuart' });
            }
        }, 500);

        return () => {
            Object.values(chartsRef.current).forEach(c => c?.destroy());
            chartsRef.current = {};
        };
    }, []); // eslint-disable-line

    // Update conditional charts
    useEffect(() => {
        if (chartsRef.current.rev) buildRevChart(mainChartData, chartsRef, chartRevRef);
    }, [mainChartData]);
    useEffect(() => { if (chartsRef.current.trend) buildTrendChart(changeFlt, chartsRef, chartTrendRef); }, [changeFlt]);

    useEffect(() => {
        if (!previewModal.open) return undefined;
        const onEsc = (e) => {
            if (e.key === 'Escape') {
                setPreviewModal((prev) => ({ ...prev, open: false }));
            }
        };
        window.addEventListener('keydown', onEsc);
        return () => window.removeEventListener('keydown', onEsc);
    }, [previewModal.open]);

    const openChartPreview = (title, chartKind) => {
        setPreviewModal({
            open: true,
            title,
            type: 'chart',
            chartKind,
        });
    };

    const openReasonPreview = () => {
        setPreviewModal({
            open: true,
            title: 'Reason for cancel - large view',
            type: 'reason',
            chartKind: 'rev',
        });
    };

    const openPendingPreview = () => {
        setPreviewModal({
            open: true,
            title: 'Pending Appointments - large view',
            type: 'pending',
            chartKind: 'rev',
        });
    };

    useEffect(() => {
        if (!previewModal.open || previewModal.type !== 'chart' || !modalChartCanvasRef.current) {
            if (modalChartRef.current) {
                modalChartRef.current.destroy();
                modalChartRef.current = null;
            }
            return undefined;
        }

        if (modalChartRef.current) {
            modalChartRef.current.destroy();
            modalChartRef.current = null;
        }

        const createChartConfig = () => {
            if (previewModal.chartKind === 'rev') {
                const d = mainChartData;
                return {
                    type: 'line',
                    data: {
                        labels: d.labels,
                        datasets: [
                            {
                                label: 'Revenue (₹k)',
                                data: d.revenue,
                                borderColor: B,
                                backgroundColor: 'rgba(26,107,138,0.08)',
                                fill: true,
                                tension: .42,
                                borderWidth: 3,
                                pointBackgroundColor: B,
                                pointRadius: 3,
                                pointHoverRadius: 6,
                                yAxisID: 'y',
                            },
                            {
                                label: 'Appointments',
                                data: d.appts,
                                borderColor: G,
                                backgroundColor: 'transparent',
                                fill: false,
                                tension: .42,
                                borderWidth: 3,
                                pointBackgroundColor: G,
                                pointRadius: 3,
                                pointHoverRadius: 6,
                                borderDash: [6, 3],
                                yAxisID: 'y2',
                            },
                        ],
                    },
                    options: {
                        responsive: true,
                        maintainAspectRatio: false,
                        animation: { duration: 1100, easing: 'easeOutQuart' },
                        interaction: { mode: 'index', intersect: false },
                        plugins: { legend: { display: true, position: 'bottom' }, tooltip: tip },
                        scales: {
                            x: { grid: { display: false }, ticks: { color: tc }, border: { display: false } },
                            y: { ticks: { color: B }, grid: { color: gc }, border: { display: false } },
                            y2: { position: 'right', ticks: { color: G }, grid: { display: false }, border: { display: false } },
                        },
                    },
                };
            }

            if (previewModal.chartKind === 'don') {
                return {
                    type: 'doughnut',
                    data: {
                        labels: ['In-clinic', 'Video', 'App Booking'],
                        datasets: [{
                            data: [45, 28, 27],
                            backgroundColor: [B, G, PU],
                            borderWidth: 5,
                            borderColor: '#fff',
                            hoverOffset: 10,
                        }],
                    },
                    options: {
                        responsive: true,
                        maintainAspectRatio: false,
                        cutout: '68%',
                        animation: { animateRotate: true, animateScale: true, duration: 1200, easing: 'easeOutQuart' },
                        plugins: { legend: { display: true, position: 'bottom' }, tooltip: tip },
                    },
                };
            }

            if (previewModal.chartKind === 'hour') {
                return {
                    type: 'line',
                    data: {
                        labels: HOURLY_CHART_LABELS,
                        datasets: [{
                            label: 'Patients',
                            data: HOURLY_CHART_VISITS,
                            borderColor: B,
                            backgroundColor: 'rgba(26,107,138,0.07)',
                            fill: true,
                            tension: .44,
                            pointBackgroundColor: B,
                            pointRadius: 3,
                            pointHoverRadius: 6,
                            borderWidth: 3,
                        }],
                    },
                    options: {
                        responsive: true,
                        maintainAspectRatio: false,
                        animation: { duration: 1200, easing: 'easeInOutQuart' },
                        plugins: { legend: { display: true, position: 'bottom' }, tooltip: tip },
                        scales: {
                            x: { grid: { display: false }, ticks: { color: tc }, border: { display: false } },
                            y: { grid: { color: gc }, ticks: { color: tc }, border: { display: false } },
                        },
                    },
                };
            }

            return {
                type: 'bar',
                data: {
                    labels: TOP_DIAGNOSES.map((d) => d.diagnosis),
                    datasets: [{
                        label: 'Cases',
                        data: TOP_DIAGNOSES.map((d) => d.cases),
                        backgroundColor: [B, T, G, A, BL, '#f5c4b3'],
                        borderRadius: 6,
                        borderSkipped: false,
                    }],
                },
                options: {
                    indexAxis: 'y',
                    responsive: true,
                    maintainAspectRatio: false,
                    animation: { duration: 1100, easing: 'easeOutQuart', delay: (ctx) => ctx.dataIndex * 90 },
                    plugins: { legend: { display: true, position: 'bottom' }, tooltip: tip },
                    scales: {
                        x: { grid: { color: gc }, ticks: { color: tc }, border: { display: false } },
                        y: { grid: { display: false }, ticks: { color: '#475569' }, border: { display: false } },
                    },
                },
            };
        };

        modalChartRef.current = new Chart(modalChartCanvasRef.current, createChartConfig());

        return () => {
            if (modalChartRef.current) {
                modalChartRef.current.destroy();
                modalChartRef.current = null;
            }
        };
    }, [previewModal.open, previewModal.type, previewModal.chartKind, mainChartData]);

    const m = mainChartData.metrics;

    return (
        <div className="analytics-page">
            <style dangerouslySetInnerHTML={{ __html: scopedCSS }} />
            <div className="dash">

                <div className="hdr" ref={hdrRef}>
                    <div className="hdr-left">
                        <h1>Analytics</h1>
                        <p>Performance overview for your practice</p>
                    </div>
                    <div className="hdr-range">
                        <div className="ftabs">
                            <button type="button" className={flt === 'weekly' ? 'on' : ''} onClick={() => setFlt('weekly')}>Weekly</button>
                            <button type="button" className={flt === 'monthly' ? 'on' : ''} onClick={() => setFlt('monthly')}>Monthly</button>
                            <button type="button" className={flt === 'yearly' ? 'on' : ''} onClick={() => setFlt('yearly')}>Yearly</button>
                            <button type="button" className={flt === 'custom' ? 'on' : ''} onClick={() => setFlt('custom')}>Custom</button>
                        </div>
                        {flt === 'custom' && (
                            <div className="custom-range">
                                <label htmlFor="analytics-custom-from">From</label>
                                <input
                                    id="analytics-custom-from"
                                    type="date"
                                    value={customStart}
                                    max={customEnd}
                                    onChange={(e) => setCustomStart(e.target.value)}
                                />
                                <label htmlFor="analytics-custom-to">To</label>
                                <input
                                    id="analytics-custom-to"
                                    type="date"
                                    value={customEnd}
                                    min={customStart}
                                    onChange={(e) => setCustomEnd(e.target.value)}
                                />
                            </div>
                        )}
                    </div>
                </div>

                <div className="metrics">
                    <div className="mc" ref={el => mcRefs.current[0] = el}>
                        <div className="mc-top">
                            <div className="ic" style={{ background: '#e1f5ee' }}>
                                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#0f6e56" strokeWidth="2" strokeLinecap="round"><circle cx="12" cy="8" r="4" /><path d="M4 20c0-4 3.6-7 8-7s8 3 8 7" /></svg>
                            </div>
                            <span className={`badge ${m.types.p}`}>{m.badges.p}</span>
                        </div>
                        <div className="mv"><AnimatedText targetStr={m.patients} isNumber /></div>
                        <div className="ml">Total Patients</div>
                    </div>

                    <div className="mc" ref={el => mcRefs.current[1] = el}>
                        <div className="mc-top">
                            <div className="ic" style={{ background: '#e6f1fb' }}>
                                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#185fa5" strokeWidth="2" strokeLinecap="round"><rect x="3" y="4" width="18" height="18" rx="2" /><path d="M16 2v4M8 2v4M3 10h18" /></svg>
                            </div>
                            <span className={`badge ${m.types.a}`}>{m.badges.a}</span>
                        </div>
                        <div className="mv"><AnimatedText targetStr={m.appts} isNumber /></div>
                        <div className="ml">{m.mlabel}</div>
                    </div>

                    <div className="mc" ref={el => mcRefs.current[2] = el}>
                        <div className="mc-top">
                            <div className="ic" style={{ background: '#eeedfe' }}>
                                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#534ab7" strokeWidth="2" strokeLinecap="round"><path d="M15 10l4.6-2.3A1 1 0 0121 8.7v6.6a1 1 0 01-1.4.9L15 14M3 8a2 2 0 012-2h8a2 2 0 012 2v8a2 2 0 01-2 2H5a2 2 0 01-2-2V8z" /></svg>
                            </div>
                            <span className={`badge ${m.types.v}`}>{m.badges.v}</span>
                        </div>
                        <div className="mv"><AnimatedText targetStr={m.video} isNumber /></div>
                        <div className="ml">Video Consults</div>
                    </div>

                    <div className="mc" ref={el => mcRefs.current[3] = el}>
                        <div className="mc-top">
                            <div className="ic" style={{ background: '#faeeda' }}>
                                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#854f0b" strokeWidth="2" strokeLinecap="round"><rect x="2" y="5" width="20" height="14" rx="2" /><path d="M2 10h20" /></svg>
                            </div>
                            <span className={`badge ${m.types.r}`}>{m.badges.r}</span>
                        </div>
                        <div className="mv"><AnimatedText targetStr={m.revenue} isNumber={false} /></div>
                        <div className="ml">Total Revenue</div>
                    </div>
                </div>

                <div className="row r1">
                    <div className="cc" ref={el => ccRefs.current[0] = el}>
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                            <div>
                                <div className="ct">Revenue & Appointments</div>
                                <div className="cs">Both metrics over time — one line each</div>
                            </div>
                            <button
                                type="button"
                                onClick={() => openChartPreview('Revenue & Appointments - large view', 'rev')}
                                className="flex items-center gap-1.5 px-2.5 py-1 bg-[#F8FAFC] border border-[#E2E8F0] rounded-[6px] text-[10px] font-bold text-[#64748B] hover:border-[#1a6b8a] hover:text-[#1a6b8a] hover:bg-[#1a6b8a]/5 transition-colors cursor-pointer outline-none shadow-sm"
                            >
                                View
                            </button>
                        </div>
                        <div className="leg" style={{ marginTop: '8px' }}>
                            <span><span className="ld" style={{ background: '#1a6b8a' }}></span>Revenue (₹k)</span>
                            <span>
                                <span style={{ display: 'inline-block', width: '18px', height: '3px', background: '#5dcaa5', borderTop: '2px dashed #5dcaa5', verticalAlign: 'middle', marginRight: '2px' }}></span>
                                Appointments
                            </span>
                        </div>
                        <div style={{ position: 'relative', height: '190px', marginTop: '4px' }}>
                            <canvas ref={chartRevRef} role="img" aria-label="Dual-line chart showing revenue and appointments"></canvas>
                        </div>
                    </div>

                    <div className="cc" ref={el => ccRefs.current[1] = el}>
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                            <div>
                                <div className="ct">Patient Types</div>
                                <div className="cs">Consultation breakdown</div>
                            </div>
                            <button
                                type="button"
                                onClick={() => openChartPreview('Patient Types - large view', 'don')}
                                className="flex items-center gap-1.5 px-2.5 py-1 bg-[#F8FAFC] border border-[#E2E8F0] rounded-[6px] text-[10px] font-bold text-[#64748B] hover:border-[#1a6b8a] hover:text-[#1a6b8a] hover:bg-[#1a6b8a]/5 transition-colors cursor-pointer outline-none shadow-sm"
                            >
                                View
                            </button>
                        </div>
                        <div className="dw" style={{ height: '140px', marginTop: '8px' }}>
                            <canvas ref={chartDonRef} role="img" aria-label="Donut chart"></canvas>
                            <div className="dc"><div className="dv">100%</div><div className="dl">Total</div></div>
                        </div>
                        <div className="dl2">
                            <span><span className="ld" style={{ background: '#1a6b8a' }}></span>In-clinic 45%</span>
                            <span><span className="ld" style={{ background: '#5dcaa5' }}></span>Video 28%</span>
                            <span><span className="ld" style={{ background: '#a78bfa' }}></span>App Bk 27%</span>
                        </div>
                    </div>
                </div>

                <div className="row r2">
                    <div className="cc" ref={el => ccRefs.current[2] = el}>
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                            <div>
                                <div className="ct">Hourly Traffic</div>
                                <div className="cs">Patient visits by hour today</div>
                            </div>
                            <button
                                type="button"
                                onClick={() => openChartPreview('Hourly Traffic - large view', 'hour')}
                                className="flex items-center gap-1.5 px-2.5 py-1 bg-[#F8FAFC] border border-[#E2E8F0] rounded-[6px] text-[10px] font-bold text-[#64748B] hover:border-[#1a6b8a] hover:text-[#1a6b8a] hover:bg-[#1a6b8a]/5 transition-colors cursor-pointer outline-none shadow-sm"
                            >
                                View
                            </button>
                        </div>
                        <div style={{ position: 'relative', height: '170px', marginTop: '10px' }}>
                            <canvas ref={chartHourRef} role="img" aria-label="Line chart hourly"></canvas>
                        </div>
                    </div>
                    <div className="cc" ref={el => ccRefs.current[3] = el}>
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                            <div>
                                <div className="ct">Top Diagnoses</div>
                                <div className="cs">Most common this period</div>
                            </div>
                            <button
                                type="button"
                                onClick={() => openChartPreview('Top Diagnoses - large view', 'diag')}
                                className="flex items-center gap-1.5 px-2.5 py-1 bg-[#F8FAFC] border border-[#E2E8F0] rounded-[6px] text-[10px] font-bold text-[#64748B] hover:border-[#1a6b8a] hover:text-[#1a6b8a] hover:bg-[#1a6b8a]/5 transition-colors cursor-pointer outline-none shadow-sm"
                            >
                                View
                            </button>
                        </div>
                        <div style={{ position: 'relative', height: '170px', marginTop: '10px' }}>
                            <canvas ref={chartDiagRef} role="img" aria-label="Bar chart diagnoses"></canvas>
                        </div>
                    </div>
                </div>

                <div className="row r3">
                    <div className="cc" ref={el => ccRefs.current[4] = el}>
                        <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', flexWrap: 'wrap', gap: '8px' }}>
                            <div>
                                <div className="ct">Reason for cancel</div>
                                <div className="cs">Select a cancel or change reason (same list as follow-up reject). Exports include a formatted English workbook with explanations.</div>
                            </div>
                            <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
                                <div className="itabs" style={{ margin: 0 }}>
                                    <button className={changeFlt === 'weekly' ? 'on' : ''} onClick={() => setChangeFlt('weekly')}>Wk</button>
                                    <button className={changeFlt === 'monthly' ? 'on' : ''} onClick={() => setChangeFlt('monthly')}>Mo</button>
                                    <button className={changeFlt === 'yearly' ? 'on' : ''} onClick={() => setChangeFlt('yearly')}>Yr</button>
                                </div>
                                <button
                                    type="button"
                                    onClick={openReasonPreview}
                                    className="ml-auto flex items-center gap-1.5 px-2.5 py-1 bg-[#F8FAFC] border border-[#E2E8F0] rounded-[6px] text-[10px] font-bold text-[#64748B] hover:border-[#1a6b8a] hover:text-[#1a6b8a] hover:bg-[#1a6b8a]/5 transition-colors cursor-pointer outline-none shadow-sm"
                                >
                                    View
                                </button>
                             </div>
                        </div>

                        <div className="reason-wrap reason-wrap-single">
                            <div>
                                {CHANGE[changeFlt].rows.map((r, i) => (
                                    <ReasonRow
                                        key={r.reason}
                                        r={r}
                                        index={i}
                                        selectionMode
                                        selectedReason={selectedCancelReason}
                                        onSelectReason={setSelectedCancelReason}
                                    />
                                ))}
                            </div>
                        </div>
                    </div>

                    <div className="cc" ref={el => ccRefs.current[5] = el}>
                        <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', flexWrap: 'wrap', gap: '8px' }}>
                            <div>
                                <div className="ct">Pending Appointments</div>
                                <div className="cs">Awaiting confirmation or action</div>
                            </div>
                            <div className="itabs" style={{ margin: 0 }}>
                                <button className={pendFlt === 'weekly' ? 'on' : ''} onClick={() => setPendFlt('weekly')}>Wk</button>
                                <button className={pendFlt === 'monthly' ? 'on' : ''} onClick={() => setPendFlt('monthly')}>Mo</button>
                                <button className={pendFlt === 'yearly' ? 'on' : ''} onClick={() => setPendFlt('yearly')}>Yr</button>
                            </div>
                            <button
                                type="button"
                                onClick={openPendingPreview}
                                className="ml-auto flex items-center gap-1.5 px-2.5 py-1 bg-[#F8FAFC] border border-[#E2E8F0] rounded-[6px] text-[10px] font-bold text-[#64748B] hover:border-[#1a6b8a] hover:text-[#1a6b8a] hover:bg-[#1a6b8a]/5 transition-colors cursor-pointer outline-none shadow-sm"
                            >
                                View
                            </button>
                        </div>
                        <table className="ptable">
                            <thead>
                                <tr>
                                    <th>Reason</th><th>Count</th><th>Status</th><th>%</th>
                                </tr>
                            </thead>
                            <tbody>
                                {PENDING[pendFlt].map((r, i) => {
                                    const s = statusMap[r.status];
                                    return (
                                        <tr key={i}>
                                            <td style={{ fontWeight: 600, color: '#374151' }}>{r.reason}</td>
                                            <td style={{ fontWeight: 800, fontFamily: "'JetBrains Mono', monospace" }}>{r.count.toLocaleString()}</td>
                                            <td><span className={`pstatus ${s.cls}`}>{s.label}</span></td>
                                            <td style={{ fontWeight: 700, fontFamily: "'JetBrains Mono', monospace", color: '#64748b' }}>{r.pct}%</td>
                                        </tr>
                                    )
                                })}
                            </tbody>
                        </table>
                    </div>
                </div>

                {previewModal.open && (
                    <div className="reason-preview-overlay" onClick={() => setPreviewModal((prev) => ({ ...prev, open: false }))}>
                        <div className="reason-preview-modal" onClick={(e) => e.stopPropagation()}>
                            <div className="reason-preview-top">
                                <div className="reason-preview-title">{previewModal.title}</div>
                                <button
                                    type="button"
                                    className="reason-preview-close"
                                    onClick={() => setPreviewModal((prev) => ({ ...prev, open: false }))}
                                >
                                    Close
                                </button>
                            </div>
                            {previewModal.type === 'reason' && (
                                <div className="reason-wrap">
                                    <div>
                                        {CHANGE[changeFlt].rows.map((r, i) => (
                                            <ReasonRow
                                                key={`preview-${r.reason}`}
                                                r={r}
                                                index={i}
                                                selectionMode={false}
                                                selectedReason={selectedCancelReason}
                                                onSelectReason={setSelectedCancelReason}
                                            />
                                        ))}
                                    </div>
                                </div>
                            )}
                            {previewModal.type === 'pending' && (
                                <table className="ptable">
                                    <thead>
                                        <tr>
                                            <th>Reason</th><th>Count</th><th>Status</th><th>%</th>
                                        </tr>
                                    </thead>
                                    <tbody>
                                        {PENDING[pendFlt].map((r, i) => {
                                            const s = statusMap[r.status];
                                            return (
                                                <tr key={`preview-pending-${i}`}>
                                                    <td style={{ fontWeight: 600, color: '#374151' }}>{r.reason}</td>
                                                    <td style={{ fontWeight: 800, fontFamily: "'JetBrains Mono', monospace" }}>{r.count.toLocaleString()}</td>
                                                    <td><span className={`pstatus ${s.cls}`}>{s.label}</span></td>
                                                    <td style={{ fontWeight: 700, fontFamily: "'JetBrains Mono', monospace", color: '#64748b' }}>{r.pct}%</td>
                                                </tr>
                                            );
                                        })}
                                    </tbody>
                                </table>
                            )}
                            {previewModal.type === 'chart' && (
                                <div style={{ height: '72vh', minHeight: '520px' }}>
                                    <canvas ref={modalChartCanvasRef} role="img" aria-label={previewModal.title}></canvas>
                                </div>
                            )}
                        </div>
                    </div>
                )}

            </div>
        </div>
    );
};

export default AnalyticsPage;
