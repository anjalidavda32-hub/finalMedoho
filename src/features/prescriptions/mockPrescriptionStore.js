// mockPrescriptionStore.js
// Stores mock prescriptions in localStorage

const STORAGE_KEY = 'medoho_mock_prescriptions';

const defaultPrescriptions = [
    {
        id: 'RX-1001',
        patientId: 'PT-1001',
        patientName: 'Alex Johnson',
        doctorId: 'DR-001',
        doctorName: 'Dr. Rahul Mehta',
        department: 'Cardiology',
        date: '2023-11-20',
        diagnosis: 'Mild Hypertension and Fatigue',
        medicines: [
            { name: 'Telmisartan 40mg', dose: '1-0-0', duration: '30 Days', instruction: 'After food' },
            { name: 'Multivitamin', dose: '0-0-1', duration: '15 Days', instruction: 'At night' }
        ],
        tests: ['ECG', 'Lipid Profile'],
        advice: 'Reduce salt intake and exercise 30 mins daily.',
        followUpDate: '2023-12-20'
    }
];

export const getPrescriptionList = () => {
    const data = localStorage.getItem(STORAGE_KEY);
    if (!data) {
        const seeded = defaultPrescriptions.map((p) => ({ ...p, status: p.status || 'Pending' }));
        localStorage.setItem(STORAGE_KEY, JSON.stringify(seeded));
        return seeded;
    }
    const parsed = JSON.parse(data);
    return (Array.isArray(parsed) ? parsed : []).map((p) => ({ ...p, status: p.status || 'Pending' }));
};

export const addPrescription = (prescriptionData) => {
    const prescriptions = getPrescriptionList();
    const newId = `RX-${1000 + prescriptions.length + 1}`;
    const newPrescription = {
        ...prescriptionData,
        id: newId,
        date: prescriptionData.date || new Date().toISOString().split('T')[0],
        status: prescriptionData.status || 'Pending'
    };
    prescriptions.unshift(newPrescription);
    localStorage.setItem(STORAGE_KEY, JSON.stringify(prescriptions));
    if (typeof window !== 'undefined') {
        window.dispatchEvent(new CustomEvent('medoho-prescriptions-changed'));
    }
    return newPrescription;
};

/**
 * Maps a prescription saved from PatientProfile (modal) into the global list shape
 * used by /prescriptions (CreatePrescriptionPage uses the same store).
 */
function mapPatientProfilePrescription(patient, profileRx) {
    if (!patient?.id || !profileRx) return null;
    const medicines = (profileRx.medicines || []).map((m) => ({
        name: m.name || 'Medicine',
        dose: [m.dosage, m.frequency].filter(Boolean).join(' · ') || m.frequency || '—',
        duration: m.duration || '—',
        instruction: m.instructions || '—'
    }));
    const diagnosis =
        (patient.symptoms && String(patient.symptoms).trim()) ||
        (profileRx.notes && String(profileRx.notes).trim().slice(0, 160)) ||
        'Clinical prescription';
    const advice = profileRx.notes ? String(profileRx.notes).trim() : '';

    const departmentFromPatient = [
        patient.department,
        patient.dept,
        patient.doctorSpeciality,
        patient.doctorSpecialization
    ]
        .map((v) => (v != null ? String(v).trim() : ''))
        .find(Boolean);

    return {
        patientId: patient.id,
        patientName: patient.name || 'Patient',
        doctorId: 'DR-001',
        doctorName: (profileRx.doctorName || patient.doctorName || '').trim() || '',
        appointmentId: '',
        department: departmentFromPatient || 'General Medicine',
        diagnosis,
        medicines,
        tests: [],
        advice,
        followUpDate: '',
        date: profileRx.date,
        source: 'patient-profile',
        sourcePrescriptionId: profileRx.id || ''
    };
}

export function upsertPrescriptionFromPatientProfile(patient, profileRx) {
    const mapped = mapPatientProfilePrescription(patient, profileRx);
    if (!mapped) return null;
    const prescriptions = getPrescriptionList();

    const matchIndex =
        mapped.sourcePrescriptionId
            ? prescriptions.findIndex(
                (p) =>
                    p.patientId === mapped.patientId &&
                    p.source === 'patient-profile' &&
                    p.sourcePrescriptionId === mapped.sourcePrescriptionId
            )
            : -1;

    if (matchIndex >= 0) {
        const updated = {
            ...prescriptions[matchIndex],
            ...mapped
        };
        prescriptions[matchIndex] = updated;
        localStorage.setItem(STORAGE_KEY, JSON.stringify(prescriptions));
        if (typeof window !== 'undefined') {
            window.dispatchEvent(new CustomEvent('medoho-prescriptions-changed'));
        }
        return updated;
    }

    return addPrescription(mapped);
}

export function addPrescriptionFromPatientProfile(patient, profileRx) {
    return upsertPrescriptionFromPatientProfile(patient, profileRx);
}

export const getPrescriptionsByPatientId = (patientId) => {
    const prescriptions = getPrescriptionList();
    return prescriptions.filter(p => p.patientId === patientId);
};

export const updatePrescription = (prescriptionId, patch) => {
    const prescriptions = getPrescriptionList();
    const idx = prescriptions.findIndex((p) => p.id === prescriptionId);
    if (idx < 0) return null;
    const updated = {
        ...prescriptions[idx],
        ...patch
    };
    prescriptions[idx] = updated;
    localStorage.setItem(STORAGE_KEY, JSON.stringify(prescriptions));
    if (typeof window !== 'undefined') {
        window.dispatchEvent(new CustomEvent('medoho-prescriptions-changed'));
    }
    return updated;
};
