export const PATIENTS = [
  { id: 'PT-1001', name: 'Alex Johnson', age: 45, gender: 'Male', phone: '+91 9876543210', dept: 'Cardiology' },
  { id: 'PT-1002', name: 'Priya Sharma', age: 32, gender: 'Female', phone: '+91 9876543999', dept: 'General Medicine' },
  { id: 'PT-1003', name: 'Ravi Mehta', age: 58, gender: 'Male', phone: '+91 9988776655', dept: 'Orthopedics' },
  { id: 'PT-1004', name: 'Sunita Patel', age: 27, gender: 'Female', phone: '+91 9123456789', dept: 'Pediatrics' }
];

export const FEE_PRESETS = [
  { t: 'Consultation Fees', a: 500 }, { t: 'Lab Test Fees', a: 250 }, { t: 'X-Ray / Imaging Fees', a: 800 },
  { t: 'Medicine Charges', a: 0 }, { t: 'Procedure Fees', a: 0 }, { t: 'Room / Bed Charges', a: 1200 },
  { t: 'Nursing Charges', a: 300 }, { t: 'Doctor Visit Fees', a: 400 }, { t: 'Other Charges', a: 0 }
];

const STORAGE_KEY = 'medoho_invoices_v1';
const CHANGE_EVENT = 'medoho:invoices:changed';

/** Lab portal manual rows (same key as LabBillingPage) — kept in sync when payment is marked in clinic Billing. */
export const LAB_MANUAL_BILLS_KEY = 'medoho_lab_manual_bills';

function syncLabManualBillStatusFromClinic(invoiceId, status) {
  if (typeof window === 'undefined') return;
  try {
    const raw = window.localStorage.getItem(LAB_MANUAL_BILLS_KEY);
    const list = raw ? JSON.parse(raw) : [];
    if (!Array.isArray(list)) return;
    const ix = list.findIndex((b) => b && b.id === invoiceId);
    if (ix === -1) return;
    const nextStatus = status === 'paid' ? 'paid' : 'pending';
    list[ix] = { ...list[ix], status: nextStatus };
    window.localStorage.setItem(LAB_MANUAL_BILLS_KEY, JSON.stringify(list));
    window.dispatchEvent(new CustomEvent('medoho:lab-manual-bills:changed'));
  } catch {
    // ignore
  }
}

const DEFAULT_INVOICES = [
  {
    id: 'INV-0001', name: 'Rahul Sharma', date: '2026-04-01', amount: 500, status: 'paid',
    docName: 'Dr. Ramesh Patel', hospName: 'Medoho Health Clinic', hospAddr: 'Sector 12, Gandhinagar, Gujarat 382012', hospPhone: '+91 9876500000',
    patientId: 'PT-1001', patientAge: 34, patientGender: 'Male', patientPhone: '+91 9876543210', dept: 'Cardiology',
    fees: [{ t: 'Consultation Fees', d: 'General Consultation', a: 500 }], payMode: 'cash', payLabel: 'Cash', paySplits: null
  },
  {
    id: 'INV-0002', name: 'Priya Patel', date: '2026-03-30', amount: 1750, status: 'pending',
    docName: 'Dr. Ramesh Patel', hospName: 'Medoho Health Clinic', hospAddr: 'Sector 12, Gandhinagar, Gujarat 382012', hospPhone: '+91 9876500000',
    patientId: 'PT-1002', patientAge: 32, patientGender: 'Female', patientPhone: '+91 9876543999', dept: 'General Medicine',
    fees: [
      { t: 'Consultation Fees', d: 'General Consultation', a: 500 },
      { t: 'Lab Test Fees', d: 'CBC', a: 200 },
      { t: 'Lab Test Fees', d: 'Lipid Profile', a: 350 },
      { t: 'Lab Test Fees', d: 'HbA1c', a: 400 },
      { t: 'Lab Test Fees', d: 'Vitamin D', a: 300 }
    ],
    reportLineItems: [
      { name: 'CBC', fee: 200 },
      { name: 'Lipid Profile', fee: 350 },
      { name: 'HbA1c', fee: 400 },
      { name: 'Vitamin D', fee: 300 }
    ],
    payMode: 'upi', payLabel: 'UPI / Online', paySplits: null
  }
];

const safeParse = (s) => {
  try { return JSON.parse(s); } catch { return null; }
};

const loadInvoices = () => {
  if (typeof window === 'undefined') return [...DEFAULT_INVOICES];
  const raw = window.localStorage?.getItem(STORAGE_KEY);
  const parsed = raw ? safeParse(raw) : null;
  if (Array.isArray(parsed)) return parsed;
  return [...DEFAULT_INVOICES];
};

const persist = () => {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage?.setItem(STORAGE_KEY, JSON.stringify(invoices));
  } catch {
    // ignore quota / storage errors
  }
};

const notify = () => {
  if (typeof window === 'undefined') return;
  window.dispatchEvent(new CustomEvent(CHANGE_EVENT));
};

let invoices = loadInvoices();
persist();

export const getInvoices = () => [...invoices];

export const addInvoice = (invoice) => {
    invoices.unshift(invoice);
    persist();
    notify();
};

export const updateInvoiceStatus = (id, status) => {
    const index = invoices.findIndex(i => i.id === id);
    if (index !== -1) {
        invoices[index] = { ...invoices[index], status };
        persist();
        notify();
        syncLabManualBillStatusFromClinic(id, status);
    }
};

export const subscribeInvoices = (cb) => {
  if (typeof window === 'undefined') return () => {};
  const handler = () => cb(getInvoices());

  window.addEventListener(CHANGE_EVENT, handler);
  // Also update if another tab updates localStorage
  const storageHandler = (e) => {
    if (e?.key !== STORAGE_KEY) return;
    invoices = loadInvoices();
    handler();
  };
  window.addEventListener('storage', storageHandler);

  return () => {
    window.removeEventListener(CHANGE_EVENT, handler);
    window.removeEventListener('storage', storageHandler);
  };
};

/**
 * Invoice row when consumables are used from Pharma (mockConsumablesStore).
 */
export function addConsumableBillItem({
  patientId,
  patientName,
  patientPhone,
  itemName,
  quantity,
  price,
  usedFor,
  dateIso
}) {
  const qty = Number(quantity) || 0;
  const unit = Number(price) || 0;
  const total = Math.round(qty * unit * 100) / 100;
  const dateStr = dateIso
    ? String(dateIso).match(/^(\d{4}-\d{2}-\d{2})/)?.[1] || new Date().toISOString().split('T')[0]
    : new Date().toISOString().split('T')[0];
  const id = `CON-${Date.now()}-${Math.floor(Math.random() * 10000)}`;
  const base = String(itemName || 'Consumable').trim();
  const descParts = [base, qty > 1 ? `× ${qty}` : ''].filter(Boolean).join(' ');
  const note = String(usedFor || '').trim();
  const feeDesc = note ? `${descParts} (${note})` : descParts;

  const invoice = {
    id,
    name: patientName || 'Walk-in',
    date: dateStr,
    amount: total,
    status: 'pending',
    docName: 'Dr. Ramesh Patel',
    hospName: 'Medoho Health Clinic',
    hospAddr: 'Sector 12, Gandhinagar, Gujarat 382012',
    hospPhone: '+91 9876500000',
    patientId: patientId || '—',
    patientAge: '—',
    patientGender: '—',
    patientPhone: patientPhone || '—',
    dept: 'General Medicine',
    fees: [{ t: 'Procedure Fees', d: feeDesc, a: total }],
    payMode: 'cash',
    payLabel: 'Cash',
    paySplits: null,
    fromConsumableModule: true
  };
  addInvoice(invoice);
  return invoice;
}
