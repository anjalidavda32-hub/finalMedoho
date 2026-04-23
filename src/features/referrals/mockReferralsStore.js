let data = [
  {id:'REF-001',from:'Dr. D. Shah',fromSpec:'Cardiologist',fav:'av-blue',to:'Dr. R. Mehta',toSpec:'Neurologist',tav:'av-teal',patient:'Arjun Patel',patMeta:'M • 34 yrs',pav:'av-green',reason:'Chest pain with recurring headaches — neurology evaluation required.',status:'PENDING',date:'3 Apr 2026'},
  {id:'REF-002',from:'Dr. P. Joshi',fromSpec:'General Physician',fav:'av-teal',to:'Dr. S. Kapoor',toSpec:'Orthopedic',tav:'av-blue',patient:'Meera Verma',patMeta:'F • 28 yrs',pav:'av-amber',reason:'Knee joint pain, 3 months — X-ray normal, specialist opinion needed.',status:'ACCEPTED',date:'1 Apr 2026'},
  {id:'REF-003',from:'Dr. N. Kumar',fromSpec:'Pediatrician',fav:'av-green',to:'Dr. D. Shah',toSpec:'Cardiologist',tav:'av-blue',patient:'Ravi Trivedi',patMeta:'M • 52 yrs',pav:'av-teal',reason:'Heart murmur detected on routine check — cardiac evaluation needed.',status:'COMPLETED',date:'28 Mar 2026'},
  {id:'REF-004',from:'Dr. S. Mehta',fromSpec:'Orthopedic',fav:'av-amber',to:'Dr. A. Verma',toSpec:'Dermatologist',tav:'av-green',patient:'Priya Sharma',patMeta:'F • 41 yrs',pav:'av-blue',reason:'Psoriatic arthritis suspected — dermatology consult alongside joint treatment.',status:'ACCEPTED',date:'25 Mar 2026'},
];

export const getReferralsData = () => {
    return [...data];
};

export const updateReferralStatus = (id, status) => {
    const index = data.findIndex(r => r.id === id);
    if (index !== -1) {
        data[index] = { ...data[index], status };
    }
};

export const createReferral = (newReferral) => {
    data.unshift(newReferral);
};

export const createReferralFromPatientProfile = (patient, referral) => {
    if (!patient || !referral) return false;

    const newReferral = {
        id: `PREF-${Date.now()}`,
        from: (referral.referringDoctor || patient.doctorName || '').trim() || '—',
        fromSpec: patient.doctorSpeciality || patient.department || 'General Medicine',
        fav: 'av-blue',
        to: (referral.doctorName || '').trim() || '—',
        toSpec: referral.specialization || 'Specialist',
        tav: 'av-teal',
        patient: patient.name || referral.patientName || 'Patient',
        patMeta: `${patient.gender ? patient.gender[0] : ''}${patient.age ? ` • ${patient.age} yrs` : ''}`.trim(),
        pav: 'av-green',
        reason: referral.reason || 'Referral requested',
        status: referral.status || 'PENDING',
        date: referral.date || new Date().toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' })
    };

    createReferral(newReferral);
    return true;
};
