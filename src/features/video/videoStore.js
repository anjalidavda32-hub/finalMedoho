// src/features/video/videoStore.js
import { getPatientList } from '../patients/mockPatientStore';

const METADATA_KEY = 'medoho_video_metadata';

/**
 * Get the list of all video consultations derived from the patient store.
 */
export const getConsultationList = () => {
    const patients = getPatientList();
    const metadata = JSON.parse(localStorage.getItem(METADATA_KEY) || '{}');

    // Filter patients who booked a video consultation
    const videoPatients = patients.filter(p => p.consultationType === 'Video Consultation');

    return videoPatients.map(p => {
        const meta = metadata[p.id] || {};
        
        return {
            id: p.id,
            patientInfo: {
                name: p.name,
                age: p.age,
                gender: p.gender,
                phone: p.phone,
                bloodGroup: p.bloodGroup || 'O+',
                vitals: p.vitals || { bp: '120/80', sugar: '95', weight: '70', fever: '98.6' },
                history: p.prescriptions || [],
                followUpHistory: p.followUps || [],
                reportHistory: p.reports || [],
                referralHistory: p.referrals || []
            },
            doctorName: (p.doctorName || '').trim() || '',
            date: p.appointmentDate || p.joinDate,
            timeSlot: p.appointmentTime || 'N/A',
            reason: p.symptoms || 'N/A',
            status: meta.status || 'Pending',
            notes: meta.notes || '',
            prescription: meta.prescription || [],
            followUp: meta.followUp || { date: '', reason: '', notes: '' },
            reports: meta.reports || [],
            referral: meta.referral || { doctorName: '', reason: '' }
        };
    }).sort((a, b) => {
        if (a.status === 'Pending' && b.status !== 'Pending') return -1;
        if (a.status !== 'Pending' && b.status === 'Pending') return 1;
        return new Date(a.date) - new Date(b.date);
    });
};

export const getConsultationById = (id) => {
    const list = getConsultationList();
    return list.find(c => c.id === id);
};

const updateMetadata = (id, data) => {
    const metadata = JSON.parse(localStorage.getItem(METADATA_KEY) || '{}');
    metadata[id] = { ...(metadata[id] || {}), ...data };
    localStorage.setItem(METADATA_KEY, JSON.stringify(metadata));
};

export const updateConsultationStatus = (id, status) => updateMetadata(id, { status });
export const updateConsultationNotes = (id, notes) => updateMetadata(id, { notes });
export const updateConsultationPrescription = (id, prescription) => updateMetadata(id, { prescription });
export const updateConsultationFollowUp = (id, followUp) => updateMetadata(id, { followUp });
export const updateConsultationReports = (id, reports) => updateMetadata(id, { reports });
export const updateConsultationReferral = (id, referral) => updateMetadata(id, { referral });

export const resetConsultations = () => {
    localStorage.removeItem(METADATA_KEY);
};
