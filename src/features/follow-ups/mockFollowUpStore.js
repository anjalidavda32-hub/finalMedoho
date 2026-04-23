// mockFollowUpStore.js
// Stores mock follow-ups in localStorage
import { getPatientList, updatePatient } from '../patients/mockPatientStore';

const STORAGE_KEY = 'medoho_mock_follow_ups';

const defaultFollowUps = [
    {
        id: 'FU-1001',
        patientId: 'PT-1001',
        patientName: 'Alex Johnson',
        doctorId: 'DR-001',
        doctorName: 'Dr. Rahul Mehta',
        lastVisitDate: '2023-11-20',
        followUpDate: '2023-12-20',
        time: '10:00 AM',
        reason: 'Monthly BP Checkup',
        notes: 'Check blood pressure after 30 days of medication.',
        status: 'Scheduled',
        reminderRequired: true
    }
];

const emitFollowUpsChanged = () => {
    if (typeof window !== 'undefined') {
        window.dispatchEvent(new CustomEvent('medoho-followups-changed'));
    }
};

const readStoredFollowUps = () => {
    const data = localStorage.getItem(STORAGE_KEY);
    if (!data) return [...defaultFollowUps];
    try {
        const parsed = JSON.parse(data);
        return Array.isArray(parsed) ? parsed : [...defaultFollowUps];
    } catch {
        return [...defaultFollowUps];
    }
};

const persistFollowUps = (followUps, emit = false) => {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(followUps));
    if (emit) emitFollowUpsChanged();
};

const normalizeFollowUp = (item) => ({
    ...item,
    status:
        String(item.status || '').trim().toLowerCase() === 'pending'
            ? 'Scheduled'
            : (item.status || 'Scheduled'),
    reminderRequired: item.reminderRequired ?? true
});

const buildFollowUpsFromPatientRecords = () => {
    const patients = getPatientList();
    const records = [];
    patients.forEach((patient) => {
        const patientFollowUps = Array.isArray(patient.followUps) ? patient.followUps : [];
        patientFollowUps.forEach((entry, index) => {
            const sourceId = entry.id || `IDX-${index + 1}`;
            records.push(normalizeFollowUp({
                id: `PFU__${patient.id}__${sourceId}`,
                patientId: patient.id,
                patientName: patient.name || 'Patient',
                doctorId: patient.doctorId || 'DR-001',
                doctorName: (patient.doctorName || '').trim() || '—',
                lastVisitDate: patient.appointmentDate || patient.joinDate || new Date().toISOString().split('T')[0],
                followUpDate: entry.date || entry.followUpDate || new Date().toISOString().split('T')[0],
                time: entry.time || patient.appointmentTime || '10:00 AM',
                reason: entry.reason || 'Follow-up Review',
                notes: entry.notes || '',
                status: entry.status || 'Scheduled',
                reminderRequired: entry.reminderRequired ?? true
            }));
        });
    });
    return records;
};

export const getFollowUpList = () => {
    const stored = readStoredFollowUps().map(normalizeFollowUp);
    const fromPatients = buildFollowUpsFromPatientRecords();
    const mergedMap = new Map();
    [...stored, ...fromPatients].forEach((item) => {
        const key = item.id || `${item.patientId}|${item.followUpDate}|${item.reason}|${item.time}`;
        if (!mergedMap.has(key)) mergedMap.set(key, item);
    });
    const merged = Array.from(mergedMap.values());
    persistFollowUps(merged, false);
    return merged;
};

export const addFollowUp = (followUpData) => {
    const followUps = getFollowUpList();
    const newId = `FU-${1000 + followUps.length + 1}`;
    const newFollowUp = {
        ...followUpData,
        id: newId,
        status: followUpData.status || 'Scheduled'
    };
    followUps.unshift(newFollowUp);
    persistFollowUps(followUps, true);
    return newFollowUp;
};

export const updateFollowUp = (id, updatedData) => {
    const followUps = getFollowUpList();
    const index = followUps.findIndex(f => f.id === id);
    if (index !== -1) {
        followUps[index] = { ...followUps[index], ...updatedData };
        persistFollowUps(followUps, true);
    }

    // If this record originated from PatientProfile follow-up list, keep patient data in sync.
    if (id && id.startsWith('PFU__')) {
        const parts = id.split('__');
        const patientId = parts[1];
        const sourceId = parts[2];
        if (patientId && sourceId) {
            const patients = getPatientList();
            const patient = patients.find((p) => p.id === patientId);
            if (patient && Array.isArray(patient.followUps)) {
                const updatedPatientFollowUps = patient.followUps.map((entry) => {
                    const entryId = entry.id || '';
                    return entryId === sourceId ? { ...entry, ...updatedData } : entry;
                });
                updatePatient(patientId, { followUps: updatedPatientFollowUps });
            }
        }
    }
};

export const getFollowUpsByPatientId = (patientId) => {
    const followUps = getFollowUpList();
    return followUps.filter(f => f.patientId === patientId);
};
