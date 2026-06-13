import { notifyAdded, notifyUpdated } from '../../utils/appToast';
import { getPatientList, addPatient, updatePatient } from '../patients/mockPatientStore';
import { getStaffList } from '../staff/mockStaffStore';

const STORAGE_KEY = 'medoho_ipd_v1';

const emitChanged = () => {
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new CustomEvent('medoho-ipd-changed'));
  }
};

function readStore() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    return JSON.parse(raw);
  } catch {
    return null;
  }
}

function writeStore(data) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
  emitChanged();
}

function buildDefaultBeds() {
  const beds = [];
  const addRoom = (prefix, count, bedsPerRoom, wardType, wardName, price) => {
    for (let r = 1; r <= count; r++) {
      const roomId = `${prefix}-${String(r).padStart(2, '0')}`;
      for (let b = 1; b <= bedsPerRoom; b++) {
        beds.push({
          id: `${roomId}-B${b}`,
          roomId,
          roomName: `Room ${roomId}`,
          wardType,
          wardName,
          status: 'available',
          pricePerDay: price,
          patientId: null,
          patientName: null,
          admissionId: null,
        });
      }
    }
  };
  addRoom('PRI', 4, 1, 'PRIVATE', 'Private Rooms', 2500);
  addRoom('SEM', 3, 2, 'SEMI-PRIVATE', 'Semi-Private', 1500);
  addRoom('GEN', 3, 4, 'GENERAL', 'General Ward A', 800);
  addRoom('ICU', 1, 2, 'ICU', 'ICU', 5000);
  return beds;
}

const defaultIpdPatients = [
  {
    id: 'IPD-PT-001',
    name: 'Vikas Nair',
    phone: '+91-9111111003',
    age: 32,
    gender: 'Male',
    bloodGroup: 'A+',
    city: 'Kochi',
    state: 'KL',
  },
  {
    id: 'IPD-PT-002',
    name: 'Meera Joshi',
    phone: '+91-9222222001',
    age: 67,
    gender: 'Female',
    bloodGroup: 'B+',
    city: 'Mumbai',
    state: 'MH',
  },
  {
    id: 'IPD-PT-003',
    name: 'Kavya Reddy',
    phone: '+91-9333333002',
    age: 29,
    gender: 'Female',
    bloodGroup: 'O+',
    city: 'Hyderabad',
    state: 'TS',
  },
  {
    id: 'IPD-PT-004',
    name: 'TEST_Flow Patient',
    phone: '+91-9444444003',
    age: 45,
    gender: 'Male',
    bloodGroup: 'AB+',
    city: 'Pune',
    state: 'MH',
  },
];

function seedDefaultData() {
  const beds = buildDefaultBeds();
  const assignBed = (bedId, patient, admissionId) => {
    const bed = beds.find((b) => b.id === bedId);
    if (bed) {
      bed.status = 'occupied';
      bed.patientId = patient.id;
      bed.patientName = patient.name;
      bed.admissionId = admissionId;
    }
  };

  const admissions = [
    {
      id: 'ADM-001',
      patientId: 'IPD-PT-001',
      patientName: 'Vikas Nair',
      phone: '+91-9111111003',
      age: 32,
      gender: 'Male',
      bloodGroup: 'A+',
      city: 'Kochi',
      state: 'KL',
      department: 'Cardiology',
      doctorId: 'DR-NEHA',
      doctorName: 'Dr. Neha Iyer',
      admissionType: 'Planned',
      source: 'Direct',
      reason: 'test test',
      diagnosis: 'test',
      expectedStay: 3,
      bedId: 'GEN-03-B2',
      bedLabel: 'GEN-03-B2',
      wardName: 'General Ward A',
      condition: 'Stable',
      status: 'admitted',
      admittedAt: '2026-06-09T10:28:00.000Z',
      dischargedAt: null,
    },
    {
      id: 'ADM-002',
      patientId: 'IPD-PT-002',
      patientName: 'Meera Joshi',
      phone: '+91-9222222001',
      age: 67,
      gender: 'Female',
      bloodGroup: 'B+',
      city: 'Mumbai',
      state: 'MH',
      department: 'Cardiology',
      doctorId: 'DR-RAKESH',
      doctorName: 'Dr. Rakesh Menon',
      admissionType: 'Emergency',
      source: 'OPD Conversion',
      reason: 'Chest pain evaluation',
      diagnosis: 'Angina',
      expectedStay: 5,
      bedId: 'ICU-01-B1',
      bedLabel: 'ICU-01-B1',
      wardName: 'ICU',
      condition: 'Stable',
      status: 'admitted',
      admittedAt: '2026-04-30T06:00:00.000Z',
      dischargedAt: null,
    },
    {
      id: 'ADM-003',
      patientId: 'IPD-PT-003',
      patientName: 'Kavya Reddy',
      phone: '+91-9333333002',
      age: 29,
      gender: 'Female',
      bloodGroup: 'O+',
      city: 'Hyderabad',
      state: 'TS',
      department: 'Orthopedics',
      doctorId: 'DR-PRIYA',
      doctorName: 'Dr. Priya Sharma',
      admissionType: 'Planned',
      source: 'Direct',
      reason: 'Knee injury',
      diagnosis: 'ACL tear',
      expectedStay: 7,
      bedId: 'GEN-01-B1',
      bedLabel: 'GEN-01-B1',
      wardName: 'General Ward A',
      condition: 'Stable',
      status: 'admitted',
      admittedAt: '2026-04-30T08:00:00.000Z',
      dischargedAt: null,
    },
    {
      id: 'ADM-004',
      patientId: 'IPD-PT-004',
      patientName: 'TEST_Flow Patient',
      phone: '+91-9444444003',
      age: 45,
      gender: 'Male',
      bloodGroup: 'AB+',
      city: 'Pune',
      state: 'MH',
      department: 'General Medicine',
      doctorId: 'DR-ADMIN',
      doctorName: 'Admin User',
      admissionType: 'Planned',
      source: 'Direct',
      reason: 'Routine observation',
      diagnosis: 'Recovered',
      expectedStay: 2,
      bedId: null,
      bedLabel: '—',
      wardName: '—',
      condition: 'Recovered',
      status: 'discharged',
      admittedAt: '2026-04-28T10:00:00.000Z',
      dischargedAt: '2026-04-30T14:00:00.000Z',
    },
  ];

  assignBed('GEN-03-B2', defaultIpdPatients[0], 'ADM-001');
  assignBed('ICU-01-B1', defaultIpdPatients[1], 'ADM-002');
  assignBed('GEN-01-B1', defaultIpdPatients[2], 'ADM-003');

  const treatmentOrders = [
    {
      id: 'ORD-001',
      type: 'Procedure',
      patientId: 'IPD-PT-001',
      patientName: 'Vikas Nair',
      admissionId: 'ADM-001',
      order: 'Physiotherapy',
      cost: 100,
      orderedBy: 'Admin User',
      createdAt: '2026-06-09T10:05:00.000Z',
    },
    {
      id: 'ORD-002',
      type: 'Treatment',
      patientId: 'IPD-PT-002',
      patientName: 'Meera Joshi',
      admissionId: 'ADM-002',
      order: 'knee',
      cost: 50000,
      orderedBy: 'Rohit Verma',
      createdAt: '2026-04-30T06:17:00.000Z',
    },
    {
      id: 'ORD-003',
      type: 'Medicine',
      patientId: 'IPD-PT-002',
      patientName: 'Meera Joshi',
      admissionId: 'ADM-002',
      order: 'Aspirin',
      cost: 50,
      orderedBy: 'Admin User',
      createdAt: '2026-04-30T06:18:00.000Z',
    },
    {
      id: 'ORD-004',
      type: 'Medicine',
      patientId: 'IPD-PT-003',
      patientName: 'Kavya Reddy',
      admissionId: 'ADM-003',
      order: 'Aspirin 75mg OD',
      cost: 50,
      orderedBy: 'Admin User',
      createdAt: '2026-04-30T05:57:00.000Z',
    },
    {
      id: 'ORD-005',
      type: 'Lab',
      patientId: 'IPD-PT-002',
      patientName: 'Meera Joshi',
      admissionId: 'ADM-002',
      order: 'Chemotherapy',
      cost: 50000,
      orderedBy: 'Admin User',
      createdAt: '2026-06-09T10:05:00.000Z',
    },
  ];

  const nursingNotes = [
    {
      id: 'NN-001',
      patientId: 'IPD-PT-002',
      patientName: 'Meera Joshi',
      admissionId: 'ADM-002',
      bp: '120/80',
      pulse: 80,
      temperature: 100,
      spo2: 99,
      observations: 'recover',
      nurse: 'Admin User',
      createdAt: '2026-05-25T05:04:00.000Z',
    },
    {
      id: 'NN-002',
      patientId: 'IPD-PT-003',
      patientName: 'Kavya Reddy',
      admissionId: 'ADM-003',
      bp: '130/85',
      pulse: 72,
      temperature: 98.6,
      spo2: 98,
      observations: 'Stable',
      nurse: 'Rohit Verma',
      createdAt: '2026-05-25T05:04:00.000Z',
    },
    {
      id: 'NN-003',
      patientId: 'IPD-PT-001',
      patientName: 'Vikas Nair',
      admissionId: 'ADM-001',
      bp: '125/82',
      pulse: 76,
      temperature: 98.4,
      spo2: 97,
      observations: 'btrbr',
      nurse: 'Admin User',
      createdAt: '2026-05-25T05:04:00.000Z',
    },
  ];

  const bills = [
    {
      id: 'BILL-001',
      admissionId: 'ADM-003',
      patientId: 'IPD-PT-003',
      patientName: 'Kavya Reddy',
      charges: 50,
      paid: 5000,
      due: 0,
      status: 'paid',
      admissionStatus: 'admitted',
    },
    {
      id: 'BILL-002',
      admissionId: 'ADM-004',
      patientId: 'IPD-PT-004',
      patientName: 'TEST_Flow Patient',
      charges: 750,
      paid: 1000,
      due: 0,
      status: 'paid',
      admissionStatus: 'discharged',
    },
    {
      id: 'BILL-003',
      admissionId: 'ADM-002',
      patientId: 'IPD-PT-002',
      patientName: 'Meera Joshi',
      charges: 51000,
      paid: 0,
      due: 51000,
      status: 'pending',
      admissionStatus: 'admitted',
    },
    {
      id: 'BILL-004',
      admissionId: 'ADM-001',
      patientId: 'IPD-PT-001',
      patientName: 'Vikas Nair',
      charges: 100,
      paid: 0,
      due: 100,
      status: 'pending',
      admissionStatus: 'admitted',
    },
  ];

  const discharges = [
    {
      id: 'DIS-001',
      admissionId: 'ADM-004',
      patientId: 'IPD-PT-004',
      patientName: 'TEST_Flow Patient',
      diagnosis: 'Recovered',
      treatmentSummary: 'Observation and supportive care completed.',
      dischargeNotes: 'Patient stable for discharge.',
      followUpPlan: 'Follow up in OPD after 1 week.',
      dischargedAt: '2026-04-30T14:00:00.000Z',
      dischargedBy: 'Admin User',
    },
  ];

  return {
    beds,
    admissions,
    treatmentOrders,
    nursingNotes,
    bills,
    discharges,
    ipdPatients: defaultIpdPatients,
    seededAt: new Date().toISOString(),
  };
}

function loadStore() {
  const stored = readStore();
  if (stored?.beds?.length) return stored;
  const seeded = seedDefaultData();
  writeStore(seeded);
  return seeded;
}

let storeCache = loadStore();

function refreshCache() {
  storeCache = loadStore();
  return storeCache;
}

export function getIpdStore() {
  return refreshCache();
}

export function getBeds() {
  return [...refreshCache().beds];
}

export function getBedById(id) {
  return refreshCache().beds.find((b) => b.id === id) || null;
}

export function getAdmissions() {
  return [...refreshCache().admissions];
}

export function getAdmissionById(id) {
  return refreshCache().admissions.find((a) => a.id === id) || null;
}

export function getActiveAdmissions() {
  return getAdmissions().filter((a) => a.status === 'admitted');
}

export function getTreatmentOrders() {
  return [...refreshCache().treatmentOrders];
}

export function getNursingNotes() {
  return [...refreshCache().nursingNotes];
}

export function getIpdBills() {
  return [...refreshCache().bills];
}

export function getDischarges() {
  return [...refreshCache().discharges];
}

export function getIpdPatients() {
  const data = refreshCache();
  const ipdPts = data.ipdPatients || [];
  const allPatients = getPatientList();
  const merged = new Map();

  ipdPts.forEach((p) => merged.set(p.id, { ...p }));
  allPatients.forEach((p) => {
    const existing = merged.get(p.id);
    if (existing) {
      merged.set(p.id, { ...existing, ...p, id: existing.id });
    } else {
      merged.set(p.id, {
        id: p.id,
        name: p.name,
        phone: p.phone,
        age: p.age,
        gender: p.gender,
        bloodGroup: p.bloodGroup || '',
        city: p.city || '',
        state: p.state || '',
      });
    }
  });

  return Array.from(merged.values());
}

export function getDoctors() {
  const staff = getStaffList().filter((s) => s.role === 'Doctor' && s.status === 'Active');
  const defaults = [
    { id: 'DR-NEHA', name: 'Dr. Neha Iyer', department: 'Cardiology' },
    { id: 'DR-RAKESH', name: 'Dr. Rakesh Menon', department: 'Cardiology' },
    { id: 'DR-PRIYA', name: 'Dr. Priya Sharma', department: 'Orthopedics' },
  ];
  const fromStaff = staff.map((s) => ({
    id: s.id,
    name: s.name,
    department: s.department || 'General',
  }));
  const names = new Set(fromStaff.map((d) => d.name));
  defaults.forEach((d) => {
    if (!names.has(d.name)) fromStaff.push(d);
  });
  return fromStaff;
}

export function getDepartments() {
  return ['Cardiology', 'Orthopedics', 'Neurology', 'General Medicine', 'Pediatrics'];
}

export function updateBedStatus(bedId, status) {
  const data = refreshCache();
  const bed = data.beds.find((b) => b.id === bedId);
  if (!bed) return null;
  if (status === 'available' || status === 'cleaning' || status === 'reserved') {
    bed.patientId = null;
    bed.patientName = null;
    bed.admissionId = null;
  }
  bed.status = status;
  writeStore(data);
  notifyUpdated('Bed status');
  return bed;
}

function syncBillForAdmission(admissionId) {
  const data = refreshCache();
  const admission = data.admissions.find((a) => a.id === admissionId);
  if (!admission) return;
  const orders = data.treatmentOrders.filter((o) => o.admissionId === admissionId);
  const orderTotal = orders.reduce((s, o) => s + Number(o.cost || 0), 0);
  const bed = admission.bedId ? data.beds.find((b) => b.id === admission.bedId) : null;
  const days = admission.status === 'admitted'
    ? Math.max(1, Math.ceil((Date.now() - new Date(admission.admittedAt).getTime()) / 86400000))
    : Math.max(1, Math.ceil((new Date(admission.dischargedAt || Date.now()) - new Date(admission.admittedAt).getTime()) / 86400000));
  const roomCharges = bed ? bed.pricePerDay * days : 0;
  const charges = orderTotal + roomCharges;

  let bill = data.bills.find((b) => b.admissionId === admissionId);
  if (!bill) {
    bill = {
      id: `BILL-${Date.now()}`,
      admissionId,
      patientId: admission.patientId,
      patientName: admission.patientName,
      charges: 0,
      paid: 0,
      due: 0,
      status: 'pending',
      admissionStatus: admission.status,
    };
    data.bills.push(bill);
  }
  bill.charges = charges;
  bill.due = Math.max(0, charges - bill.paid);
  bill.status = bill.due <= 0 && bill.paid > 0 ? 'paid' : bill.due <= 0 && charges === 0 ? 'paid' : bill.paid > 0 && bill.due > 0 ? 'partial' : 'pending';
  bill.admissionStatus = admission.status;
  writeStore(data);
}

export function addAdmission(form) {
  const data = refreshCache();
  const id = `ADM-${Date.now()}`;
  const patient = data.ipdPatients.find((p) => p.id === form.patientId);
  const doctor = getDoctors().find((d) => d.id === form.doctorId);

  const admission = {
    id,
    patientId: form.patientId,
    patientName: patient?.name || form.patientName || 'Unknown',
    phone: patient?.phone || '',
    age: patient?.age || 0,
    gender: patient?.gender || '',
    bloodGroup: patient?.bloodGroup || '',
    city: patient?.city || '',
    state: patient?.state || '',
    department: form.department,
    doctorId: form.doctorId,
    doctorName: doctor?.name || form.doctorName || '—',
    admissionType: form.admissionType || 'Planned',
    source: form.source || 'Direct',
    reason: form.reason || '',
    diagnosis: form.diagnosis || '',
    expectedStay: Number(form.expectedStay) || 3,
    bedId: form.bedId || null,
    bedLabel: form.bedId || '—',
    wardName: form.bedId ? (getBedById(form.bedId)?.wardName || '—') : '—',
    condition: 'Stable',
    status: 'admitted',
    admittedAt: new Date().toISOString(),
    dischargedAt: null,
  };

  if (form.bedId) {
    const bed = data.beds.find((b) => b.id === form.bedId);
    if (bed && bed.status === 'available') {
      bed.status = 'occupied';
      bed.patientId = admission.patientId;
      bed.patientName = admission.patientName;
      bed.admissionId = id;
      admission.wardName = bed.wardName;
      admission.bedLabel = bed.id;
    }
  }

  data.admissions.unshift(admission);
  data.bills.push({
    id: `BILL-${Date.now()}`,
    admissionId: id,
    patientId: admission.patientId,
    patientName: admission.patientName,
    charges: 0,
    paid: 0,
    due: 0,
    status: 'pending',
    admissionStatus: 'admitted',
  });

  const allPatients = getPatientList();
  const match = allPatients.find((p) => p.id === form.patientId || p.name === admission.patientName);
  if (match) {
    updatePatient(match.id, { status: 'Admitted' });
  }

  writeStore(data);
  syncBillForAdmission(id);
  notifyAdded('Admission');
  return admission;
}

export function addTreatmentOrder(form) {
  const data = refreshCache();
  const admission = data.admissions.find((a) => a.id === form.admissionId);
  const order = {
    id: `ORD-${Date.now()}`,
    type: form.type || 'Treatment',
    patientId: admission?.patientId || form.patientId,
    patientName: admission?.patientName || form.patientName,
    admissionId: form.admissionId,
    order: form.order || '',
    cost: Number(form.cost) || 0,
    orderedBy: form.orderedBy || 'Admin User',
    createdAt: new Date().toISOString(),
  };
  data.treatmentOrders.unshift(order);
  writeStore(data);
  if (form.admissionId) syncBillForAdmission(form.admissionId);
  notifyAdded('Treatment order');
  return order;
}

export function addNursingNote(form) {
  const data = refreshCache();
  const admission = data.admissions.find((a) => a.id === form.admissionId);
  const note = {
    id: `NN-${Date.now()}`,
    patientId: admission?.patientId || form.patientId,
    patientName: admission?.patientName || form.patientName,
    admissionId: form.admissionId,
    bp: form.bp || '',
    pulse: Number(form.pulse) || 0,
    temperature: Number(form.temperature) || 0,
    spo2: Number(form.spo2) || 0,
    observations: form.observations || '',
    nurse: form.nurse || 'Admin User',
    createdAt: new Date().toISOString(),
  };
  data.nursingNotes.unshift(note);
  writeStore(data);
  notifyAdded('Nursing note');
  return note;
}

export function recordPayment(billId, amount) {
  const data = refreshCache();
  const bill = data.bills.find((b) => b.id === billId);
  if (!bill) return null;
  bill.paid = Number(bill.paid) + Number(amount);
  bill.due = Math.max(0, bill.charges - bill.paid);
  bill.status = bill.due <= 0 ? 'paid' : 'pending';
  writeStore(data);
  notifyUpdated('Payment');
  return bill;
}

export function dischargePatient(form) {
  const data = refreshCache();
  const admission = data.admissions.find((a) => a.id === form.admissionId);
  if (!admission || admission.status === 'discharged') return null;

  admission.status = 'discharged';
  admission.diagnosis = form.finalDiagnosis || admission.diagnosis;
  admission.dischargedAt = new Date().toISOString();
  admission.condition = 'Discharged';

  if (admission.bedId) {
    const bed = data.beds.find((b) => b.id === admission.bedId);
    if (bed) {
      bed.status = 'cleaning';
      bed.patientId = null;
      bed.patientName = null;
      bed.admissionId = null;
    }
  }

  const discharge = {
    id: `DIS-${Date.now()}`,
    admissionId: admission.id,
    patientId: admission.patientId,
    patientName: admission.patientName,
    diagnosis: form.finalDiagnosis || 'Recovered',
    treatmentSummary: form.treatmentSummary || '',
    dischargeNotes: form.dischargeNotes || '',
    followUpPlan: form.followUpPlan || '',
    dischargedAt: admission.dischargedAt,
    dischargedBy: form.dischargedBy || 'Admin User',
  };
  data.discharges.unshift(discharge);

  const bill = data.bills.find((b) => b.admissionId === admission.id);
  if (bill) bill.admissionStatus = 'discharged';

  const allPatients = getPatientList();
  const match = allPatients.find((p) => p.id === admission.patientId || p.name === admission.patientName);
  if (match) updatePatient(match.id, { status: 'Discharged' });

  writeStore(data);
  syncBillForAdmission(admission.id);
  notifyAdded('Discharge');
  return discharge;
}

export function getBedStatusCounts() {
  const beds = getBeds();
  return {
    all: beds.length,
    available: beds.filter((b) => b.status === 'available').length,
    occupied: beds.filter((b) => b.status === 'occupied').length,
    reserved: beds.filter((b) => b.status === 'reserved').length,
    cleaning: beds.filter((b) => b.status === 'cleaning').length,
  };
}

export function getIpdAnalytics() {
  const admissions = getAdmissions();
  const bills = getIpdBills();
  const discharged = admissions.filter((a) => a.status === 'discharged');
  const active = admissions.filter((a) => a.status === 'admitted');
  const revenue = bills.reduce((s, b) => s + Number(b.paid || 0), 0);
  const totalCharges = bills.reduce((s, b) => s + Number(b.charges || 0), 0);
  const pendingBills = bills.filter((b) => b.status === 'pending').length;
  const clearedBills = bills.filter((b) => b.status === 'paid').length;

  let totalStayDays = 0;
  admissions.forEach((a) => {
    const end = a.dischargedAt ? new Date(a.dischargedAt) : new Date();
    const start = new Date(a.admittedAt);
    totalStayDays += Math.max(0, Math.ceil((end - start) / 86400000));
  });
  const avgStay = admissions.length ? Math.round(totalStayDays / admissions.length) : 0;

  const last7 = [];
  for (let i = 6; i >= 0; i--) {
    const d = new Date();
    d.setDate(d.getDate() - i);
    const key = d.toISOString().slice(0, 10);
    const count = admissions.filter((a) => a.admittedAt?.slice(0, 10) === key).length;
    last7.push({ date: key, count, label: d.toLocaleDateString('en-US', { month: 'short', day: '2-digit' }) });
  }

  const deptMap = {};
  admissions.forEach((a) => {
    deptMap[a.department] = (deptMap[a.department] || 0) + 1;
  });
  const deptWise = Object.entries(deptMap).map(([name, count]) => ({ name, count }));

  const activeDeptMap = {};
  active.forEach((a) => {
    activeDeptMap[a.department] = (activeDeptMap[a.department] || 0) + 1;
  });
  const activeDeptWise = Object.entries(activeDeptMap).map(([name, count]) => ({ name, count }));

  return {
    totalAdmissions: admissions.length,
    discharged: discharged.length,
    activeAdmissions: active.length,
    totalRevenue: revenue,
    totalCharges,
    pendingBills,
    clearedBills,
    avgStay,
    last7Admissions: last7,
    deptWise,
    activeDeptWise,
  };
}

export function ensureIpdPatientsInStore() {
  const data = refreshCache();
  if (!data.ipdPatients?.length) {
    data.ipdPatients = defaultIpdPatients;
    writeStore(data);
  }
  defaultIpdPatients.forEach((p) => {
    const patients = getPatientList();
    if (!patients.find((x) => x.name === p.name)) {
      addPatient({
        name: p.name,
        phone: p.phone,
        age: p.age,
        gender: p.gender,
        department: 'General Medicine',
        status: 'Active',
        consultationType: 'In Person',
      });
    }
  });
}

ensureIpdPatientsInStore();
