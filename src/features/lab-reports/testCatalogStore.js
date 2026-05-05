import { LAB_TEST_OPTIONS } from './labReportConstants';
import { notifyAdded } from '../../utils/appToast';

const STORAGE_KEY = 'medoho_lab_test_catalog';
const EVENT_NAME = 'medoho-lab-test-catalog-changed';

const defaultCatalogRows = [
  ['XRAY-005', 'Chest X-Ray (PA View)', 'Radiology', 'Imaging', '500', '2h'],
  ['MRI-006', 'MRI Brain / Spine', 'Radiology', 'Imaging', '3500', '24h'],
  ['CT-007', 'CT Scan (CECT)', 'Radiology', 'Imaging', '2800', '12h'],
  ['USG-008', 'Ultrasound (USG) Abdomen', 'Radiology', 'Imaging', '900', '4h'],
  ['CBC-001', 'Complete Blood Count (CBC)', 'Hematology', 'Blood (EDTA)', '400', '6h'],
  ['FBS-002', 'Fasting Blood Sugar', 'Biochemistry', 'Blood (Fluoride)', '150', '3h'],
  ['PP-003', 'Post Prandial Blood Sugar (PPBS)', 'Biochemistry', 'Blood (Fluoride)', '150', '3h'],
  ['HBA1C-008', 'HbA1c', 'Biochemistry', 'Blood (EDTA)', '450', '4h'],
  ['LIP-804', 'Lipid Profile', 'Biochemistry', 'Serum', '550', '8h'],
  ['LFT-007', 'Liver Function Test (LFT)', 'Biochemistry', 'Serum', '450', '6h'],
  ['KFT-009', 'Kidney Function Test (KFT)', 'Biochemistry', 'Serum', '400', '6h'],
  ['TFT-010', 'Thyroid Profile', 'Biochemistry', 'Serum', '650', '24h'],
  ['URM-011', 'Urine Routine & Microscopy', 'Pathology', 'Urine', '200', '2h'],
  ['DNG-012', 'Dengue Test (NS1 / IgG / IgM)', 'Serology', 'Blood', '1200', '24h'],
  ['CRP-013', 'CRP (C-Reactive Protein)', 'Biochemistry', 'Serum', '350', '4h']
];

function toObjectRow(row) {
  return {
    code: row[0],
    name: row[1],
    department: row[2],
    sample: row[3],
    price: row[4],
    tat: row[5]
  };
}

function readRawCatalog() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      const seed = defaultCatalogRows.map(toObjectRow);
      localStorage.setItem(STORAGE_KEY, JSON.stringify(seed));
      return seed;
    }
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return defaultCatalogRows.map(toObjectRow);
  }
}

function writeCatalog(list) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(list));
  window.dispatchEvent(new CustomEvent(EVENT_NAME));
}

export function getLabCatalogRows() {
  return readRawCatalog().map((row) => [
    row.code || '',
    row.name || '',
    row.department || '',
    row.sample || '',
    row.price || '',
    row.tat || ''
  ]);
}

export function addLabCatalogTest({ code, name, department, sample, price, tat }) {
  const list = readRawCatalog();
  list.unshift({
    code: code || `TEST-${Date.now().toString().slice(-6)}`,
    name: name || '',
    department: department || '',
    sample: sample || '',
    price: price || '0',
    tat: tat || '24h'
  });
  writeCatalog(list);
  notifyAdded('Lab catalog test');
}

export function isLabCatalogDuplicateName(name) {
  const n = String(name || '').trim().toLowerCase();
  if (!n) return false;
  return getLabCatalogRows().some((row) => String(row[1] || '').trim().toLowerCase() === n);
}

export function getLabRequestTestOptions() {
  const names = getLabCatalogRows().map((row) => String(row[1] || '').trim()).filter(Boolean);
  const merged = [...LAB_TEST_OPTIONS, ...names];
  return Array.from(new Set(merged));
}

export function getLabCatalogEventName() {
  return EVENT_NAME;
}
