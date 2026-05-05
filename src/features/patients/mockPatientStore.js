// mockPatientStore.js
// Stores mock patient data in localStorage for persistence during development

import { notifyAdded } from '../../utils/appToast';

const STORAGE_KEY = 'medoho_mock_patients';

const emitPatientsChanged = () => {
    if (typeof window !== 'undefined') {
        window.dispatchEvent(new CustomEvent('medoho-patients-changed'));
    }
};

function isStorageQuotaError(e) {
    return Boolean(e && (e.name === 'QuotaExceededError' || e.code === 22));
}

/** Persists patients; on quota, retry without `preview` on reports (base64 is the usual culprit). */
function persistPatientList(patients) {
    try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(patients));
        return;
    } catch (e) {
        if (!isStorageQuotaError(e)) throw e;
    }
    const withoutPreviews = patients.map((p) => ({
        ...p,
        reports: (Array.isArray(p.reports) ? p.reports : []).map((r) => {
            if (!r || typeof r !== 'object') return r;
            const { preview, ...rest } = r;
            return rest;
        })
    }));
    try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(withoutPreviews));
    } catch (e2) {
        if (!isStorageQuotaError(e2)) throw e2;
    }
}

const defaultPatients = [
    {
        id: 'PT-1001',
        name: 'Alex Johnson',
        email: 'alex.j@example.com',
        phone: '+91 9876543210',
        age: 45,
        gender: 'Male',
        department: 'Cardiology',
        symptoms: 'Mild chest pain',
        vitals: {
            bp: '130/85',
            sugar: '110',
            weight: '82',
            fever: '98.6'
        },
        status: 'Admitted',
        joinDate: '2023-10-12',
        visitCount: 3,
        consultationType: 'Video Consultation',
        appointmentDate: '2026-04-10',
        appointmentTime: '10:30 AM',
        doctorName: 'Dr. Sarah Wilson',
        doctorSpeciality: 'Cardiology',
        prescriptions: [
            {
                id: 'PS-001',
                date: '2023-12-01',
                doctorName: 'Dr. Smith',
                medicines: [
                    { name: 'Aspirin', dosage: '75mg', frequency: 'Once a day', duration: '30 Days', instructions: 'After food' },
                    { name: 'Atorvastatin', dosage: '10mg', frequency: 'Night only', duration: '30 Days', instructions: 'After food' }
                ],
                notes: 'Blood pressure is slightly high. Maintain low salt diet.',
                followUp: '2024-01-01'
            },
            {
                id: 'PS-002',
                date: '2023-11-15',
                doctorName: 'Dr. Smith',
                medicines: [
                    { name: 'Paracetamol', dosage: '500mg', frequency: 'As needed', duration: '5 Days', instructions: 'After food' }
                ],
                notes: 'For mild fever.',
                followUp: null
            }
        ],
        reports: [
            { id: 'REP-001', name: 'Blood Test Report', type: 'Laboratory', date: '2023-12-02', size: '1.2 MB' },
            { id: 'REP-002', name: 'ECG Analysis', type: 'Cardiology', date: '2023-12-01', size: '850 KB' },
            { id: 'REP-003', name: 'Chest X-Ray', type: 'Radiology', date: '2023-11-20', size: '2.4 MB' },
            { id: 'REP-004', name: 'Lipid Profile', type: 'Laboratory', date: '2023-11-15', size: '1.1 MB' },
            { id: 'REP-005', name: 'Urine Analysis', type: 'Laboratory', date: '2023-11-10', size: '920 KB' }
        ],
        followUps: [
            {
                id: 'FU-001',
                date: '2024-01-10',
                reason: 'Post-op recovery check',
                symptoms: 'Mild soreness',
                diagnosis: 'Healing well',
                notes: 'Continue light exercises. Avoid heavy lifting.',
                medications: [
                    { name: 'Aspirin', dosage: '75mg', instructions: 'Once a day' }
                ],
                status: 'Ongoing'
            },
            {
                id: 'FU-002',
                date: '2023-12-20',
                reason: 'Refined BP Monitoring',
                symptoms: 'No complaints',
                diagnosis: 'Stable condition',
                notes: 'Blood pressure within normal limits.',
                medications: [],
                status: 'Completed'
            }
        ],
        referrals: [
            {
                id: 'REF-001',
                date: '2024-02-15',
                doctorName: 'Dr. Sarah Wilson',
                specialization: 'Neurologist',
                reason: 'Persistent migraines with aura',
                notes: 'Rule out cluster headaches.'
            },
            {
                id: 'REF-002',
                date: '2023-11-20',
                doctorName: 'Dr. Michael Chen',
                specialization: 'Endocrinologist',
                reason: 'Standard thyroid evaluation post-surgery',
                notes: 'Patient shows stable metabolism.'
            }
        ],
        bills: [
            {
                id: 'INV-1024',
                title: 'Monthly Thyroid Panel',
                date: '2024-03-20',
                total: 2450.00,
                status: 'Paid',
                items: [
                    { desc: 'Consultation Fee', price: 500 },
                    { desc: 'Blood Panel (Lab)', price: 1200 },
                    { desc: 'Pharmacy Bill', price: 750 }
                ]
            },
            {
                id: 'INV-0988',
                title: 'Routine ECG Checkup',
                date: '2024-02-10',
                total: 800.00,
                status: 'Unpaid',
                items: [
                    { desc: 'Consultation Fee', price: 500 },
                    { desc: 'ECG Test', price: 300 }
                ]
            }
        ]
    },
    {
        id: 'PT-1002',
        name: 'Priya Sharma',
        email: 'priya.s@example.com',
        phone: '+91 9876543999',
        age: 32,
        gender: 'Female',
        department: 'General Medicine',
        symptoms: 'High fever and body ache',
        vitals: {
            bp: '110/70',
            sugar: '95',
            weight: '60',
            fever: '102.1'
        },
        status: 'Discharged',
        joinDate: '2023-11-05',
        visitCount: 1,
        consultationType: 'Video Consultation',
        appointmentDate: '2026-04-10',
        appointmentTime: '11:30 AM',
        doctorName: 'Dr. Michael Chen',
        doctorSpeciality: 'General Medicine',
        prescriptions: []
    }
];

/** Canonical values used by AppointmentStep: 'Video Consultation' | 'In Person' */
export function normalizeConsultationType(raw) {
    if (raw == null || String(raw).trim() === '') return 'In Person';
    const c = String(raw).trim();
    const lower = c.toLowerCase();
    if (c === 'Video Consultation' || lower === 'video consultation' || lower === 'video') {
        return 'Video Consultation';
    }
    if (
        c === 'In Person' ||
        lower === 'in person' ||
        lower === 'in-person' ||
        lower.includes('in clinic') ||
        lower === 'clinic'
    ) {
        return 'In Person';
    }
    if (lower.includes('video')) return 'Video Consultation';
    return 'In Person';
}

/** Slot keys from AddPatient DocumentsStep — order preserved in saved reports */
const REGISTRATION_DOC_SLOT_ORDER = [
    'aadhaar',
    'prescription',
    'labReports',
    'xray',
    'historyDocs',
    'insurance',
    'referral',
    'other'
];

const DOC_SLOT_TO_REPORT_TYPE = {
    aadhaar: 'Identity',
    prescription: 'Prescription',
    labReports: 'Laboratory',
    xray: 'Radiology',
    historyDocs: 'Medical History',
    insurance: 'Insurance',
    referral: 'Referral',
    other: 'Other'
};

function formatReportFileSize(bytes) {
    if (bytes == null || Number.isNaN(bytes)) return '—';
    if (bytes < 1024) return `${bytes} B`;
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
    return `${(bytes / 1024 / 1024).toFixed(1)} MB`;
}

function readFileAsDataURL(file) {
    return new Promise((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => resolve(reader.result);
        reader.onerror = () => reject(reader.error);
        reader.readAsDataURL(file);
    });
}

const MAX_IMAGE_PREVIEW_BYTES = 5 * 1024 * 1024;
const MAX_PDF_PREVIEW_BYTES = 3 * 1024 * 1024;

/**
 * Base64 data URL for images (≤5MB) or PDFs (≤3MB) so previews survive localStorage reload.
 * Larger files return null — metadata still lists name/size.
 */
export async function readReportFilePreview(file) {
    if (!(file instanceof File)) return null;
    const looksLikeImage =
        file.type.startsWith('image/') || /\.(jpe?g|png|gif|webp)$/i.test(file.name);
    const looksLikePdf = file.type === 'application/pdf' || /\.pdf$/i.test(file.name);
    if (looksLikeImage && file.size <= MAX_IMAGE_PREVIEW_BYTES) {
        try {
            return await readFileAsDataURL(file);
        } catch {
            return null;
        }
    }
    if (looksLikePdf && file.size <= MAX_PDF_PREVIEW_BYTES) {
        try {
            return await readFileAsDataURL(file);
        } catch {
            return null;
        }
    }
    return null;
}

/** Shrink lab report row before saving on patient. Keep small PDF data URLs so Report Details can show without re-fetching the lab order. */
export function labReportForPatientStore(report) {
    if (!report || typeof report !== 'object') return report;
    const { preview, ...rest } = report;
    if (typeof preview === 'string' && preview.startsWith('data:application/pdf')) {
        const approxBytes = Math.floor((preview.length * 3) / 4);
        if (approxBytes > 0 && approxBytes <= MAX_PDF_PREVIEW_BYTES) {
            return { ...rest, preview };
        }
    }
    return rest;
}

/**
 * Turns registration step File map into serializable report rows for localStorage
 * (images get base64 preview so they still open in Report Details after reload).
 */
export async function buildReportsFromUploadedDocuments(documents) {
    if (!documents || typeof documents !== 'object') return [];
    const today = new Date().toISOString().split('T')[0];
    const out = [];
    let seq = 0;
    for (const slotKey of REGISTRATION_DOC_SLOT_ORDER) {
        const file = documents[slotKey];
        if (!(file instanceof File)) continue;
        seq += 1;
        const id = `REP-${Date.now()}-${seq}-${Math.random().toString(36).slice(2, 8)}`;
        const type = DOC_SLOT_TO_REPORT_TYPE[slotKey] || 'Other';
        const preview = await readReportFilePreview(file);
        out.push({
            id,
            name: file.name,
            type,
            date: today,
            size: formatReportFileSize(file.size),
            preview,
            sourceSlot: slotKey
        });
    }
    return out;
}

function normalizePatient(p) {
    if (!p || typeof p !== 'object') return p;
    return {
        ...p,
        visitCount: typeof p.visitCount === 'number' && p.visitCount >= 1 ? p.visitCount : 1,
        consultationType: normalizeConsultationType(p.consultationType),
        reports: Array.isArray(p.reports) ? p.reports : []
    };
}

export const getPatientList = () => {
    const data = localStorage.getItem(STORAGE_KEY);
    if (!data) {
        persistPatientList(defaultPatients);
        return defaultPatients.map(normalizePatient);
    }
    try {
        const parsed = JSON.parse(data);
        if (!Array.isArray(parsed)) return defaultPatients.map(normalizePatient);
        return parsed.map(normalizePatient);
    } catch {
        return defaultPatients.map(normalizePatient);
    }
};

export const getPatientById = (id) => {
    const patients = getPatientList();
    const found = patients.find(p => p.id === id);
    return found ? normalizePatient(found) : undefined;
};

export const addPatient = (patientData) => {
    const patients = getPatientList();
    const newId = `PT-${1000 + patients.length + 1}`;

    const newPatient = normalizePatient({
        ...patientData,
        id: newId,
        joinDate: new Date().toISOString().split('T')[0],
        status: 'Active',
        visitCount: typeof patientData.visitCount === 'number' && patientData.visitCount >= 1 ? patientData.visitCount : 1,
    });

    patients.unshift(newPatient);
    persistPatientList(patients);
    emitPatientsChanged();
    notifyAdded('Patient');
    return newPatient;
};

export const updatePatient = (id, updatedData) => {
    const patients = getPatientList();
    const index = patients.findIndex(p => p.id === id);
    if (index !== -1) {
        const merged = { ...patients[index], ...updatedData };
        patients[index] = normalizePatient(merged);
        persistPatientList(patients);
        emitPatientsChanged();
    }
};

export const addReportToPatient = (patientId, report) => {
    const patients = getPatientList();
    const index = patients.findIndex((p) => p.id === patientId);
    if (index === -1) return;

    const updatedPatient = {
        ...patients[index],
        reports: Array.isArray(patients[index].reports)
            ? [...patients[index].reports, report]
            : [report],
    };

    patients[index] = normalizePatient(updatedPatient);
    persistPatientList(patients);
    emitPatientsChanged();
    return patients[index];
};

export const updateReportInPatient = (patientId, reportId, patch) => {
    const patients = getPatientList();
    const index = patients.findIndex((p) => p.id === patientId);
    if (index === -1) return null;
    const reports = Array.isArray(patients[index].reports) ? patients[index].reports : [];
    const reportIndex = reports.findIndex((r) => r?.id === reportId);
    if (reportIndex === -1) return null;
    const nextReports = [...reports];
    nextReports[reportIndex] = { ...nextReports[reportIndex], ...patch };
    patients[index] = normalizePatient({ ...patients[index], reports: nextReports });
    persistPatientList(patients);
    emitPatientsChanged();
    return nextReports[reportIndex];
};

export const removeReportFromPatient = (patientId, reportId) => {
    const patients = getPatientList();
    const index = patients.findIndex((p) => p.id === patientId);
    if (index === -1) return false;
    const reports = Array.isArray(patients[index].reports) ? patients[index].reports : [];
    const nextReports = reports.filter((r) => r?.id !== reportId);
    if (nextReports.length === reports.length) return false;
    patients[index] = normalizePatient({ ...patients[index], reports: nextReports });
    persistPatientList(patients);
    emitPatientsChanged();
    return true;
};
