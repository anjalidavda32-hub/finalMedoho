const KYC_STORAGE_KEY = 'medoho_kyc_submissions';
const ORG_STORAGE_KEY = 'medoho_organization_profile';

const defaultKycSubmissions = [
  {
    id: 'KYC-DR-001',
    role: 'Doctor',
    entityName: 'Dr. Sarah Connor',
    entityType: 'individual',
    status: 'Pending',
    documents: [
      { type: 'Medical License', fileName: 'medical-license.pdf' },
      { type: 'Degree Certificate', fileName: 'mbbs-certificate.pdf' },
      { type: 'Government ID', fileName: 'aadhaar-doctor.pdf' },
      { type: 'Profile Photo', fileName: 'doctor-photo.jpg' }
    ],
    rejectionReason: '',
    submittedAt: '2026-04-14T09:20:00.000Z',
    reviewedAt: null,
    reviewerName: ''
  },
  {
    id: 'KYC-PT-001',
    role: 'Patient',
    entityName: 'Priya Sharma',
    entityType: 'individual',
    status: 'Verified',
    documents: [
      { type: 'Aadhaar Card', fileName: 'patient-aadhaar.pdf' },
      { type: 'Address Proof', fileName: 'utility-bill.pdf' }
    ],
    rejectionReason: '',
    submittedAt: '2026-04-12T08:10:00.000Z',
    reviewedAt: '2026-04-12T13:10:00.000Z',
    reviewerName: 'Compliance Admin'
  }
];

const defaultOrganization = {
  id: 'ORG-001',
  name: 'City Care Multispeciality',
  registrationNumber: '',
  licenseNumber: '',
  establishmentDate: '',
  organizationType: 'Hospital',
  logoUrl: '',
  tagline: '',
  description: '',

  addressLine: '12, Health Park',
  area: 'Sector 12',
  city: 'Ahmedabad',
  state: 'Gujarat',
  country: 'India',
  pincode: '380015',
  mapEmbedUrl: '',
  address: 'Sector 12, Ahmedabad, Gujarat, 380015',

  branches: [],

  phones: ['+91 9876543210'],
  contactNumber: '+91 9876543210',
  emergencyPhone: '',
  email: 'contact@citycare.example',
  website: 'https://citycare.example',
  social: {
    facebook: '',
    twitter: '',
    instagram: '',
    linkedin: ''
  },

  infrastructure: {
    totalBeds: 45,
    icuBeds: 8,
    operationTheaters: 3,
    wardsGeneral: 2,
    wardsPrivate: 1,
    roomTypes: [{ id: 'rt-1', name: 'General Ward', chargePerDay: 1500 }]
  },

  facilities: {
    beds: 45,
    rooms: 20,
    icuAvailable: true,
    operationTheatreAvailable: true
  },

  services: {
    opd: true,
    ipd: true,
    emergency: true,
    pharmacy: true,
    laboratory: true,
    radiology: true,
    radiologyXray: true,
    radiologyMri: false,
    radiologyCt: true,
    ambulance: false
  },

  departments: ['Cardiology', 'Orthopedics', 'Neurology'],
  staffSummary: {
    doctors: 8,
    nurses: 16,
    receptionists: 4,
    admins: 2
  },
  kycStatus: 'Pending',
  createdAt: '2026-04-11T11:00:00.000Z',
  updatedAt: '2026-04-14T11:00:00.000Z'
};

function mergeOrganizationDefaults(stored) {
  const d = defaultOrganization;
  if (!stored || typeof stored !== 'object') {
    return { ...d };
  }
  const inf = { ...d.infrastructure, ...(stored.infrastructure || {}) };
  if (!Array.isArray(inf.roomTypes)) {
    inf.roomTypes = [...d.infrastructure.roomTypes];
  }
  const svc = { ...d.services, ...(stored.services || {}) };
  const soc = { ...d.social, ...(stored.social || {}) };
  let phones = Array.isArray(stored.phones) && stored.phones.length ? [...stored.phones] : d.phones;
  if ((!phones || !phones.length) && stored.contactNumber) {
    phones = [stored.contactNumber];
  }
  const merged = {
    ...d,
    ...stored,
    infrastructure: inf,
    services: svc,
    social: soc,
    staffSummary: { ...d.staffSummary, ...(stored.staffSummary || {}) },
    facilities: { ...d.facilities, ...(stored.facilities || {}) },
    branches: Array.isArray(stored.branches) ? stored.branches : [],
    phones,
    organizationType: stored.organizationType || d.organizationType
  };
  if (stored.address && !stored.city && !stored.addressLine) {
    merged.addressLine = merged.addressLine || stored.address;
  }
  return merged;
}

function readJSON(key, fallbackValue) {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return fallbackValue;
    return JSON.parse(raw);
  } catch {
    return fallbackValue;
  }
}

function writeJSON(key, value) {
  localStorage.setItem(key, JSON.stringify(value));
}

function emitKycChanged() {
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new CustomEvent('medoho-kyc-changed'));
  }
}

function emitOrganizationChanged() {
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new CustomEvent('medoho-organization-changed'));
  }
}

export function getKycSubmissions() {
  const parsed = readJSON(KYC_STORAGE_KEY, null);
  if (!Array.isArray(parsed)) {
    writeJSON(KYC_STORAGE_KEY, defaultKycSubmissions);
    return [...defaultKycSubmissions];
  }
  return parsed;
}

export function getKycSubmissionByRole(role) {
  return getKycSubmissions().find((item) => item.role === role);
}

export function upsertKycSubmission(payload) {
  const list = getKycSubmissions();
  const idx = list.findIndex((item) => item.role === payload.role);
  const base = {
    id: payload.id || `KYC-${Date.now()}`,
    role: payload.role,
    entityName: payload.entityName || payload.role,
    entityType: payload.entityType || 'individual',
    status: 'Pending',
    documents: payload.documents || [],
    rejectionReason: '',
    submittedAt: new Date().toISOString(),
    reviewedAt: null,
    reviewerName: ''
  };

  if (idx === -1) {
    list.unshift(base);
  } else {
    list[idx] = {
      ...list[idx],
      ...base
    };
  }
  writeJSON(KYC_STORAGE_KEY, list);
  emitKycChanged();
  return idx === -1 ? base : list[idx];
}

export function updateKycStatus(id, status, reason = '', reviewerName = 'Compliance Admin') {
  const list = getKycSubmissions();
  const idx = list.findIndex((item) => item.id === id);
  if (idx === -1) return null;
  list[idx] = {
    ...list[idx],
    status,
    rejectionReason: status === 'Rejected' ? reason : '',
    reviewedAt: new Date().toISOString(),
    reviewerName
  };
  writeJSON(KYC_STORAGE_KEY, list);
  emitKycChanged();
  return list[idx];
}

export function getOrganizationProfile() {
  const org = readJSON(ORG_STORAGE_KEY, null);
  if (!org || typeof org !== 'object') {
    writeJSON(ORG_STORAGE_KEY, defaultOrganization);
    return { ...defaultOrganization };
  }
  return mergeOrganizationDefaults(org);
}

export function saveOrganizationProfile(payload) {
  const current = getOrganizationProfile();
  const next = {
    ...current,
    ...payload,
    updatedAt: new Date().toISOString()
  };
  writeJSON(ORG_STORAGE_KEY, next);
  emitOrganizationChanged();
  return next;
}

export function setOrganizationKycStatus(status) {
  return saveOrganizationProfile({ kycStatus: status });
}

export function getKycOverview() {
  const list = getKycSubmissions();
  const counts = list.reduce(
    (acc, item) => {
      if (item.status === 'Verified') acc.verified += 1;
      if (item.status === 'Rejected') acc.rejected += 1;
      if (item.status === 'Pending') acc.pending += 1;
      return acc;
    },
    { pending: 0, verified: 0, rejected: 0 }
  );
  return { total: list.length, ...counts };
}

export function isOperationallyVerified() {
  const org = getOrganizationProfile();
  const doctorKyc = getKycSubmissionByRole('Doctor');
  return org.kycStatus === 'Verified' && doctorKyc?.status === 'Verified';
}
