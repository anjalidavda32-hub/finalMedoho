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

const DEFAULT_INVOICES = [
  {
    id: 'INV-0001', name: 'Rahul Sharma', date: '2026-04-01', amount: 500, status: 'paid',
    docName: 'Dr. Ramesh Patel', hospName: 'Medoho Health Clinic', hospAddr: 'Sector 12, Gandhinagar, Gujarat 382012', hospPhone: '+91 9876500000',
    patientId: 'PT-1001', patientAge: 34, patientGender: 'Male', patientPhone: '+91 9876543210', dept: 'Cardiology',
    fees: [{ t: 'Consultation Fees', d: 'General Consultation', a: 500 }], payMode: 'cash', payLabel: 'Cash', paySplits: null
  },
  {
    id: 'INV-0002', name: 'Priya Patel', date: '2026-03-30', amount: 750, status: 'pending',
    docName: 'Dr. Ramesh Patel', hospName: 'Medoho Health Clinic', hospAddr: 'Sector 12, Gandhinagar, Gujarat 382012', hospPhone: '+91 9876500000',
    patientId: 'PT-1002', patientAge: 32, patientGender: 'Female', patientPhone: '+91 9876543999', dept: 'General Medicine',
    fees: [{ t: 'Consultation Fees', d: 'General Consultation', a: 500 }, { t: 'Lab Test Fees', d: 'Blood CBC', a: 250 }], payMode: 'upi', payLabel: 'UPI / Online', paySplits: null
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
