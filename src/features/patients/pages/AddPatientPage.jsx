import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
    ArrowLeft, ArrowRight, Save, UploadCloud, X, Check,
    User, Calendar, Clock, Stethoscope, FileText, Star,
    AlertCircle, Activity, ChevronDown, Upload, Trash2,
    CheckCircle2, Zap, Heart, Pill, ClipboardList
} from 'lucide-react';
import { addPatient, MOCK_DOCTORS } from '../mockPatientStore';

// ─── Step Indicator ────────────────────────────────────────────────────────
const STEPS = [
    { id: 1, label: 'Appointment', icon: <Calendar size={16} /> },
    { id: 2, label: 'Patient Details', icon: <User size={16} /> },
    { id: 3, label: 'Health Info', icon: <Activity size={16} /> },
    { id: 4, label: 'Documents', icon: <FileText size={16} /> },
    { id: 5, label: 'Confirm', icon: <CheckCircle2 size={16} /> },
];

const DOCUMENT_SLOTS = [
    { key: 'aadhaar', label: 'Aadhaar Card', icon: '🪪', accept: '.pdf,.jpg,.png' },
    { key: 'prescription', label: 'Previous Prescription', icon: '💊', accept: '.pdf,.jpg,.png' },
    { key: 'labReports', label: 'Lab Reports', icon: '🧪', accept: '.pdf,.jpg,.png' },
    { key: 'xray', label: 'X-Ray / Scan Reports', icon: '🩻', accept: '.pdf,.jpg,.png' },
    { key: 'medHistory', label: 'Medical History Docs', icon: '📋', accept: '.pdf,.jpg,.png' },
    { key: 'insurance', label: 'Insurance Document', icon: '🛡️', accept: '.pdf,.jpg,.png' },
    { key: 'referral', label: 'Referral Document', icon: '📄', accept: '.pdf,.jpg,.png' },
    { key: 'other', label: 'Other Documents', icon: '📎', accept: '.pdf,.jpg,.png' },
];

// ─── Reusable Form Primitives ──────────────────────────────────────────────
const InputField = ({ label, type = 'text', value, onChange, placeholder, required }) => (
    <div className="space-y-1.5">
        <label className="text-[11px] font-black text-[#64748B] uppercase tracking-widest ml-1">
            {label}{required && <span className="text-rose-500 ml-0.5">*</span>}
        </label>
        <input
            type={type} value={value} onChange={onChange} placeholder={placeholder}
            className="w-full bg-[#F8FAFC] border border-[#E2E8F0] rounded-xl py-2.5 px-4 text-sm font-bold text-[#1E293B] placeholder:text-[#CBD5E1] outline-none focus:border-brand-start focus:ring-4 focus:ring-brand-start/5 transition-all"
        />
    </div>
);

const SelectField = ({ label, value, onChange, children, required }) => (
    <div className="space-y-1.5">
        <label className="text-[11px] font-black text-[#64748B] uppercase tracking-widest ml-1">
            {label}{required && <span className="text-rose-500 ml-0.5">*</span>}
        </label>
        <select
            value={value} onChange={onChange}
            className="w-full bg-[#F8FAFC] border border-[#E2E8F0] rounded-xl py-2.5 px-4 text-sm font-bold text-[#1E293B] outline-none focus:border-brand-start transition-all cursor-pointer"
        >
            {children}
        </select>
    </div>
);

const TextArea = ({ label, value, onChange, placeholder, rows = 3, required }) => (
    <div className="space-y-1.5">
        <label className="text-[11px] font-black text-[#64748B] uppercase tracking-widest ml-1">
            {label}{required && <span className="text-rose-500 ml-0.5">*</span>}
        </label>
        <textarea
            value={value} onChange={onChange} rows={rows} placeholder={placeholder}
            className="w-full bg-[#F8FAFC] border border-[#E2E8F0] rounded-xl py-3 px-4 text-sm font-bold text-[#1E293B] placeholder:text-[#CBD5E1] outline-none focus:border-brand-start focus:ring-4 focus:ring-brand-start/5 transition-all resize-none"
        />
    </div>
);

const SectionCard = ({ title, icon, children, accent }) => (
    <div className="bg-white rounded-2xl border border-[#E2E8F0] shadow-sm overflow-hidden">
        <div className={`px-6 py-4 border-b border-[#F1F5F9] flex items-center gap-3 ${accent || 'bg-slate-50/50'}`}>
            <div className="text-brand-start">{icon}</div>
            <h3 className="text-sm font-black text-[#1E293B] uppercase tracking-widest">{title}</h3>
        </div>
        <div className="p-6 lg:p-8">{children}</div>
    </div>
);

// ─── Main Component ────────────────────────────────────────────────────────
const AddPatientPage = () => {
    const navigate = useNavigate();
    const [currentStep, setCurrentStep] = useState(1);
    const [error, setError] = useState('');

    // Step 1 — Appointment
    const [appointment, setAppointment] = useState({
        doctorId: '',
        date: '',
        slot: '',
        consultationType: 'In-Person',
        visitType: 'Appointment',   // Walk-in | Appointment
        priority: 'Normal',         // Normal | Urgent | Emergency
        isReturning: false,
    });

    // Step 2 — Personal Details
    const [personal, setPersonal] = useState({
        name: '', email: '', phone: '', altPhone: '',
        gender: 'Male', age: '',
        bloodGroup: '',
        address: '', city: '', state: '', pincode: '',
        emergencyName: '', emergencyPhone: '', emergencyRelation: '',
    });

    // Step 3 — Health / Medical
    const [health, setHealth] = useState({
        weight: '', height: '', bp: '', sugar: '',
        pulse: '', spo2: '', temperature: '',
        allergies: '', medications: '', diseases: '',
        complaint: '', symptoms: '', symptomDuration: '',
        surgeryHistory: '', pregnancyStatus: '',
        smokingAlcohol: '', doctorNotes: '',
    });

    // Step 4 — Documents
    const [documents, setDocuments] = useState({});

    // Helpers
    const selectedDoctor = MOCK_DOCTORS.find(d => d.id === appointment.doctorId);

    const updateAppointment = (field, val) => {
        setAppointment(prev => ({ ...prev, [field]: val }));
        if (field === 'doctorId') setAppointment(prev => ({ ...prev, doctorId: val, slot: '' }));
        setError('');
    };

    const updatePersonal = (field, val) => { setPersonal(prev => ({ ...prev, [field]: val })); setError(''); };
    const updateHealth = (field, val) => { setHealth(prev => ({ ...prev, [field]: val })); };

    const handleDocUpload = (key, file) => {
        if (!file) return;
        setDocuments(prev => ({ ...prev, [key]: { name: file.name, size: (file.size / 1024).toFixed(1) + ' KB', type: file.type } }));
    };

    const removeDoc = (key) => {
        setDocuments(prev => { const next = { ...prev }; delete next[key]; return next; });
    };

    // ─── Step Validation ───────────────────────────────────────────────────
    const validateStep = () => {
        if (currentStep === 1) {
            if (!appointment.doctorId) { setError('Please select a doctor'); return false; }
            if (!appointment.date) { setError('Please select appointment date'); return false; }
            if (!appointment.slot) { setError('Please select a time slot'); return false; }
        }
        if (currentStep === 2) {
            if (!personal.name.trim()) { setError('Patient name is required'); return false; }
            if (!personal.phone.trim()) { setError('Phone number is required'); return false; }
            if (!personal.age) { setError('Age is required'); return false; }
        }
        if (currentStep === 3) {
            if (!health.complaint.trim()) { setError('Chief complaint / main problem is required'); return false; }
        }
        setError('');
        return true;
    };

    const nextStep = () => { if (validateStep()) setCurrentStep(s => Math.min(s + 1, 5)); };
    const prevStep = () => { setCurrentStep(s => Math.max(s - 1, 1)); setError(''); };

    // ─── Save ──────────────────────────────────────────────────────────────
    const handleSave = (saveType = 'save') => {
        const patientPayload = {
            // Personal
            name: personal.name,
            email: personal.email,
            phone: personal.phone,
            altPhone: personal.altPhone,
            age: personal.age,
            gender: personal.gender,

            bloodGroup: personal.bloodGroup,
            address: personal.address,
            city: personal.city,
            state: personal.state,
            pincode: personal.pincode,
            emergency: {
                name: personal.emergencyName,
                phone: personal.emergencyPhone,
                relation: personal.emergencyRelation,
            },
            // Medical
            department: selectedDoctor?.department || 'General Medicine',
            symptoms: health.complaint,
            vitals: {
                bp: health.bp,
                sugar: health.sugar,
                weight: health.weight,
                fever: health.temperature,
                pulse: health.pulse,
                spo2: health.spo2,
                height: health.height,
            },
            health: { ...health },
            // Appointment
            appointment: {
                doctorId: appointment.doctorId,
                doctorName: selectedDoctor?.name,
                specialization: selectedDoctor?.specialization,
                date: appointment.date,
                slot: appointment.slot,
                consultationType: appointment.consultationType,
            },
            priority: appointment.priority,
            visitType: appointment.visitType,
            isReturning: appointment.isReturning,
            // Documents
            documents,
            status: saveType === 'draft' ? 'Draft' : 'Active',
        };

        const newPatient = addPatient(patientPayload);
        navigate(`/patients/view/${newPatient.id}`);
    };

    // ─── Slot Groups ───────────────────────────────────────────────────────
    const allSlots = selectedDoctor
        ? [
            ...selectedDoctor.slots.morning.map(s => ({ time: s, period: 'Morning' })),
            ...selectedDoctor.slots.afternoon.map(s => ({ time: s, period: 'Afternoon' })),
            ...selectedDoctor.slots.evening.map(s => ({ time: s, period: 'Evening' })),
        ]
        : [];

    // ─── Render ────────────────────────────────────────────────────────────
    return (
        <div className="min-h-screen bg-[#F1F5F9] pb-24">

            {/* ── Sticky Header ── */}
            <header className="h-16 bg-white border-b border-[#E2E8F0] px-6 lg:px-10 flex items-center justify-between sticky top-0 z-20 shadow-sm">
                <div className="flex items-center gap-4">
                    <button onClick={() => navigate('/patients')} className="p-2 text-[#64748B] hover:text-[#1E293B] hover:bg-slate-100 rounded-lg transition-colors">
                        <ArrowLeft size={18} />
                    </button>
                    <div className="h-5 w-[1px] bg-slate-200" />
                    <h1 className="text-base font-black text-[#1E293B] tracking-tight">Register New Patient</h1>
                    <span className="hidden md:inline text-xs font-bold text-[#94A3B8] bg-slate-100 px-3 py-1 rounded-full">
                        Step {currentStep} of 5
                    </span>
                </div>
                <div className="flex items-center gap-2">
                    {error && <span className="text-xs font-bold text-rose-500 mr-2 flex items-center gap-1"><AlertCircle size={14} />{error}</span>}
                    <button
                        onClick={() => navigate('/patients')}
                        className="px-4 py-2 text-sm font-bold text-[#64748B] hover:text-[#1E293B] transition-colors"
                    >Cancel</button>
                </div>
            </header>

            {/* ── Step Progress Bar ── */}
            <div className="bg-white border-b border-[#E2E8F0] px-6 lg:px-10 py-4 sticky top-16 z-10 shadow-sm">
                <div className="max-w-[1100px] mx-auto flex items-center gap-1 md:gap-2">
                    {STEPS.map((step, idx) => {
                        const isActive = step.id === currentStep;
                        const isDone = step.id < currentStep;
                        return (
                            <React.Fragment key={step.id}>
                                <div className={`flex items-center gap-2 px-3 py-2 rounded-xl text-[11px] font-black uppercase tracking-widest transition-all cursor-default select-none
                                    ${isActive ? 'bg-brand-start text-white shadow-lg shadow-brand-start/30' : isDone ? 'bg-emerald-50 text-emerald-600 border border-emerald-100' : 'text-[#94A3B8]'}`}>
                                    <span>{isDone ? <Check size={13} /> : step.icon}</span>
                                    <span className="hidden md:inline">{step.label}</span>
                                </div>
                                {idx < STEPS.length - 1 && (
                                    <div className={`flex-1 h-[2px] rounded-full ${isDone ? 'bg-emerald-200' : 'bg-slate-100'}`} />
                                )}
                            </React.Fragment>
                        );
                    })}
                </div>
            </div>

            <div className="max-w-[1100px] mx-auto mt-8 px-4 lg:px-6">
                <div className="flex flex-col lg:flex-row gap-8 items-start">

                    {/* ── Main Form Area ── */}
                    <div className="flex-1 space-y-6 w-full min-w-0">

                        {/* ════════ STEP 1 — APPOINTMENT ════════ */}
                        {currentStep === 1 && (
                            <>
                                {/* Visit Type & Priority */}
                                <SectionCard title="Visit Type & Priority" icon={<Zap size={18} />}>
                                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                                        <div className="space-y-2">
                                            <label className="text-[11px] font-black text-[#64748B] uppercase tracking-widest ml-1">Visit Type</label>
                                            <div className="flex gap-2 flex-wrap">
                                                {['Appointment', 'Walk-in'].map(t => (
                                                    <button key={t} onClick={() => updateAppointment('visitType', t)}
                                                        className={`px-4 py-2 rounded-xl text-sm font-bold border-2 transition-all ${appointment.visitType === t ? 'border-brand-start bg-brand-start/5 text-brand-start' : 'border-slate-200 text-slate-500 hover:border-slate-300'}`}>
                                                        {t}
                                                    </button>
                                                ))}
                                            </div>
                                        </div>
                                        <div className="space-y-2">
                                            <label className="text-[11px] font-black text-[#64748B] uppercase tracking-widest ml-1">Priority Level</label>
                                            <div className="flex gap-2 flex-wrap">
                                                {[
                                                    { val: 'Normal', color: 'border-emerald-300 bg-emerald-50 hover:bg-emerald-100 cursor-pointer text-emerald-700', active: 'border-emerald-500 cursor-pointer bg-emerald-100 text-emerald-800' },
                                                    { val: 'Urgent', color: 'border-amber-300 bg-amber-50 hover:bg-amber-100 cursor-pointer text-amber-700', active: 'border-amber-500 cursor-pointer bg-amber-100 text-amber-800' },
                                                    { val: 'Emergency', color: 'border-rose-300 bg-rose-50 hover:bg-rose-100 cursor-pointer text-rose-700', active: 'border-rose-500 cursor-pointer bg-rose-100 text-rose-800' },
                                                ].map(p => (
                                                    <button key={p.val} onClick={() => updateAppointment('priority', p.val)}
                                                        className={`px-4 py-2 rounded-xl text-sm font-bold border-2 transition-all ${appointment.priority === p.val ? p.active : p.color}`}>
                                                        {p.val}
                                                    </button>
                                                ))}
                                            </div>
                                        </div>
                                        <div className="flex items-center gap-3">
                                            <button
                                                onClick={() => updateAppointment('isReturning', !appointment.isReturning)}
                                                className={`w-11 h-6 rounded-full transition-colors relative ${appointment.isReturning ? 'bg-brand-start' : 'bg-slate-200'}`}
                                            >
                                                <span className={`absolute top-1 w-4 h-4 bg-white rounded-full shadow transition-all ${appointment.isReturning ? 'left-6' : 'left-1'}`} />
                                            </button>
                                            <span className="text-sm font-bold text-[#475569]">Returning Patient</span>
                                        </div>
                                    </div>
                                </SectionCard>

                                {/* Doctor Selection */}
                                <SectionCard title="Select Doctor" icon={<Stethoscope size={18} />}>
                                    <div className="grid grid-cols-1 md:grid-cols-2 gap-5">

                                        {/* Doctor Dropdown */}
                                        <div className="space-y-1.5">
                                            <label className="text-[11px] font-black text-[#64748B] uppercase tracking-widest ml-1">
                                                Doctor Name <span className="text-rose-500">*</span>
                                            </label>
                                            <select
                                                value={appointment.doctorId}
                                                onChange={e => updateAppointment('doctorId', e.target.value)}
                                                className="w-full bg-[#F8FAFC] border border-[#E2E8F0] rounded-xl py-2.5 px-4 text-sm font-bold text-[#1E293B] outline-none focus:border-brand-start focus:ring-4 focus:ring-brand-start/5 transition-all cursor-pointer"
                                            >
                                                <option value="">— Select a Doctor —</option>
                                                {MOCK_DOCTORS.map(doc => (
                                                    <option key={doc.id} value={doc.id}>{doc.name}</option>
                                                ))}
                                            </select>
                                        </div>

                                        {/* Specialization (auto-filled) */}
                                        <div className="space-y-1.5">
                                            <label className="text-[11px] font-black text-[#64748B] uppercase tracking-widest ml-1">Specialization</label>
                                            <div className="w-full bg-slate-50 border border-[#E2E8F0] rounded-xl py-2.5 px-4 text-sm font-bold text-[#475569] min-h-[42px] flex items-center">
                                                {selectedDoctor ? selectedDoctor.specialization : <span className="text-[#CBD5E1]">Auto-filled on doctor selection</span>}
                                            </div>
                                        </div>

                                        {/* Doctor Info Strip (shown after selection) */}
                                        {selectedDoctor && (
                                            <div className="md:col-span-2 flex items-center gap-4 p-4 bg-brand-start/5 border border-brand-start/15 rounded-2xl">
                                                <div className="w-12 h-12 rounded-2xl bg-brand-start text-white flex items-center justify-center font-black text-sm shadow-md shrink-0">
                                                    {selectedDoctor.avatar}
                                                </div>
                                                <div className="flex-1 min-w-0">
                                                    <p className="font-black text-[#1E293B] text-sm">{selectedDoctor.name}</p>
                                                    <p className="text-[12px] font-bold text-brand-start">{selectedDoctor.specialization} · {selectedDoctor.department}</p>
                                                </div>
                                                <div className="flex items-center gap-4 text-[12px] font-bold shrink-0">
                                                    <span className="text-[#64748B]">{selectedDoctor.experience}</span>
                                                    <span className="flex items-center gap-1 text-amber-500">
                                                        <Star size={12} fill="currentColor" /> {selectedDoctor.rating}
                                                    </span>
                                                </div>
                                            </div>
                                        )}

                                        <InputField
                                            label="Appointment Date" type="date"
                                            value={appointment.date}
                                            onChange={e => updateAppointment('date', e.target.value)}
                                            required
                                        />

                                        <div className="space-y-2">
                                            <label className="text-[11px] font-black text-[#64748B] uppercase tracking-widest ml-1">Consultation Type <span className="text-rose-500">*</span></label>
                                            <div className="flex gap-2 flex-wrap">
                                                {['In-Person', 'Video Consultation', 'Follow-up'].map(t => (
                                                    <button key={t} onClick={() => updateAppointment('consultationType', t)}
                                                        className={`px-4 py-2 rounded-xl text-sm font-bold border-2 transition-all ${appointment.consultationType === t ? 'border-brand-start bg-brand-start/5 text-brand-start' : 'border-slate-200 text-slate-500 hover:border-slate-300'}`}>
                                                        {t}
                                                    </button>
                                                ))}
                                            </div>
                                        </div>
                                    </div>
                                </SectionCard>


                                {/* Time Slot Selection */}
                                {selectedDoctor && (
                                    <SectionCard title="Select Time Slot" icon={<Clock size={18} />}>
                                        {['morning', 'afternoon', 'evening'].map(period => {
                                            const slots = selectedDoctor.slots[period];
                                            if (!slots?.length) return null;
                                            return (
                                                <div key={period} className="mb-6 last:mb-0">
                                                    <p className="text-[11px] font-black uppercase tracking-widest text-[#94A3B8] mb-3 capitalize">{period}</p>
                                                    <div className="flex flex-wrap gap-2">
                                                        {slots.map(slot => {
                                                            const isBooked = selectedDoctor.bookedSlots.includes(slot);
                                                            const isSelected = appointment.slot === slot;
                                                            return (
                                                                <button
                                                                    key={slot}
                                                                    disabled={isBooked}
                                                                    onClick={() => !isBooked && updateAppointment('slot', slot)}
                                                                    className={`px-4 py-2 rounded-xl text-sm font-bold border-2 transition-all text-center min-w-[90px]
                                                                        ${isBooked ? 'border-slate-100 bg-slate-50 text-slate-300 cursor-not-allowed line-through' :
                                                                            isSelected ? 'border-brand-start bg-brand-start text-white shadow-lg shadow-brand-start/30' :
                                                                                'border-[#E2E8F0] text-[#475569] hover:border-brand-start/50 hover:bg-brand-start/5'}`}
                                                                >
                                                                    {slot}
                                                                    {isBooked && <span className="block text-[9px] uppercase tracking-widest">Booked</span>}
                                                                </button>
                                                            );
                                                        })}
                                                    </div>
                                                </div>
                                            );
                                        })}
                                        {allSlots.length === 0 && (
                                            <p className="text-center text-sm font-bold text-[#94A3B8] py-4">No slots available for this doctor.</p>
                                        )}
                                    </SectionCard>
                                )}
                            </>
                        )}

                        {/* ════════ STEP 2 — PATIENT PERSONAL DETAILS ════════ */}
                        {currentStep === 2 && (
                            <>
                                <SectionCard title="Personal Information" icon={<User size={18} />}>
                                    <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                                        <InputField label="Full Name" value={personal.name} onChange={e => updatePersonal('name', e.target.value)} required placeholder="e.g. Rajesh Kumar" />
                                        <InputField label="Email Address" type="email" value={personal.email} onChange={e => updatePersonal('email', e.target.value)} placeholder="patient@email.com" />
                                        <InputField label="Phone Number" value={personal.phone} onChange={e => updatePersonal('phone', e.target.value)} required placeholder="+91 9XXXXXXXXX" />
                                        <InputField label="Alternate Phone" value={personal.altPhone} onChange={e => updatePersonal('altPhone', e.target.value)} placeholder="+91 8XXXXXXXXX" />

                                        <div className="grid grid-cols-2 gap-4">
                                            <InputField label="Age" type="number" value={personal.age} onChange={e => updatePersonal('age', e.target.value)} required placeholder="xxx" />

                                            <SelectField label="Blood Group" value={personal.bloodGroup} onChange={e => updatePersonal('bloodGroup', e.target.value)}>
                                                <option value="">Select</option>
                                                {['A+', 'A-', 'B+', 'B-', 'O+', 'O-', 'AB+', 'AB-'].map(bg => <option key={bg}>{bg}</option>)}
                                            </SelectField>
                                        </div>

                                        <SelectField label="Gender" value={personal.gender} onChange={e => updatePersonal('gender', e.target.value)} required>
                                            <option>Male</option>
                                            <option>Female</option>
                                            <option>Other</option>
                                        </SelectField>

                                        {/* <SelectField label="Marital Status" value={personal.maritalStatus} onChange={e => updatePersonal('maritalStatus', e.target.value)}>
                                            <option value="">Select</option>
                                            <option>Single</option>
                                            <option>Married</option>
                                            <option>Divorced</option>
                                            <option>Widowed</option>
                                        </SelectField> */}

                                    </div>
                                </SectionCard>

                                <SectionCard title="Address" icon={<ClipboardList size={18} />}>
                                    <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                                        <div className="md:col-span-2">
                                            <InputField label="Street Address" value={personal.address} onChange={e => updatePersonal('address', e.target.value)} placeholder="House No., Street, Area" />
                                        </div>
                                        <InputField label="City" value={personal.city} onChange={e => updatePersonal('city', e.target.value)} placeholder="Mumbai" />
                                        <InputField label="State" value={personal.state} onChange={e => updatePersonal('state', e.target.value)} placeholder="Maharashtra" />
                                        {/* <InputField label="Pincode" value={personal.pincode} onChange={e => updatePersonal('pincode', e.target.value)} placeholder="400001" /> */}
                                    </div>
                                </SectionCard>

                                <SectionCard title="Emergency Contact" icon={<Heart size={18} />}>
                                    <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                                        <InputField label="Contact Name" value={personal.emergencyName} onChange={e => updatePersonal('emergencyName', e.target.value)} placeholder="Full Name" />
                                        <InputField label="Contact Phone" value={personal.emergencyPhone} onChange={e => updatePersonal('emergencyPhone', e.target.value)} placeholder="+91 9XXXXXXXXX" />
                                        <SelectField label="Relationship" value={personal.emergencyRelation} onChange={e => updatePersonal('emergencyRelation', e.target.value)}>
                                            <option value="">Select Relationship</option>
                                            {['Spouse', 'Parent', 'Child', 'Sibling', 'Friend', 'Other'].map(r => <option key={r}>{r}</option>)}
                                        </SelectField>
                                    </div>
                                </SectionCard>
                            </>
                        )}

                        {/* ════════ STEP 3 — HEALTH / MEDICAL ════════ */}
                        {currentStep === 3 && (
                            <>
                                {/* Vitals */}
                                <SectionCard title="Current Vitals" icon={<Activity size={18} />}>
                                    <div className="grid grid-cols-2 md:grid-cols-4 gap-5">
                                        <InputField
                                            label="Weight (kg)"
                                            type="number"
                                            value={health.weight}
                                            onChange={e => updateHealth('weight', e.target.value)}
                                            placeholder="e.g. 70"
                                        />
                                        <InputField
                                            label="Height (cm)"
                                            type="number"
                                            value={health.height}
                                            onChange={e => updateHealth('height', e.target.value)}
                                            placeholder="e.g. 170"
                                        />
                                        <InputField
                                            label="Blood Pressure"
                                            value={health.bp}
                                            onChange={e => updateHealth('bp', e.target.value)}
                                            placeholder="e.g. 120/80"
                                        />
                                        <InputField
                                            label="Blood Sugar (mg/dL)"
                                            type="number"
                                            value={health.sugar}
                                            onChange={e => updateHealth('sugar', e.target.value)}
                                            placeholder="e.g. 95"
                                        />
                                        <InputField
                                            label="Pulse (bpm)"
                                            type="number"
                                            value={health.pulse}
                                            onChange={e => updateHealth('pulse', e.target.value)}
                                            placeholder="e.g. 72"
                                        />
                                        <InputField
                                            label="SpO₂ (%)"
                                            type="number"
                                            value={health.spo2}
                                            onChange={e => updateHealth('spo2', e.target.value)}
                                            placeholder="e.g. 98"
                                        />
                                        <InputField
                                            label="Temperature (°F)"
                                            type="number"
                                            value={health.temperature}
                                            onChange={e => updateHealth('temperature', e.target.value)}
                                            placeholder="e.g. 98.6"
                                        />
                                    </div>
                                </SectionCard>

                                {/* Chief Complaint */}
                                <SectionCard title="Symptoms" icon={<ClipboardList size={18} />}>
                                    <div className="space-y-5">
                                        <TextArea
                                            label="Main Problem / Chief Complaint"
                                            value={health.complaint}
                                            onChange={e => updateHealth('complaint', e.target.value)}
                                            placeholder="Describe the patient's primary reason for visit..."
                                            rows={3}
                                            required
                                        />
                                        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                                            <TextArea
                                                label="Symptoms"
                                                value={health.symptoms}
                                                onChange={e => updateHealth('symptoms', e.target.value)}
                                                placeholder="List all symptoms..."
                                                rows={3}
                                            />
                                            <InputField
                                                label="Symptom Duration"
                                                value={health.symptomDuration}
                                                onChange={e => updateHealth('symptomDuration', e.target.value)}
                                                placeholder="e.g. 3 days, 2 weeks"
                                            />
                                        </div>
                                    </div>
                                </SectionCard>

                                {/* Medical Background */}
                                <SectionCard title="Medical Background" icon={<Pill size={18} />}>
                                    <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                                        <TextArea
                                            label="Known Allergies"
                                            value={health.allergies}
                                            onChange={e => updateHealth('allergies', e.target.value)}
                                            placeholder="e.g. Penicillin, Dust, Pollen..."
                                            rows={3}
                                        />
                                        <TextArea
                                            label="Current Medications"
                                            value={health.medications}
                                            onChange={e => updateHealth('medications', e.target.value)}
                                            placeholder="List any ongoing medications..."
                                            rows={3}
                                        />
                                        <TextArea
                                            label="Chronic Diseases / Conditions"
                                            value={health.diseases}
                                            onChange={e => updateHealth('diseases', e.target.value)}
                                            placeholder="e.g. Diabetes, Hypertension, Asthma..."
                                            rows={3}
                                        />
                                        <TextArea
                                            label="Past Surgical History"
                                            value={health.surgeryHistory}
                                            onChange={e => updateHealth('surgeryHistory', e.target.value)}
                                            placeholder="Any previous surgeries or procedures..."
                                            rows={3}
                                        />
                                        <div className="space-y-2">
                                            <label className="text-[11px] font-black text-[#64748B] uppercase tracking-widest ml-1">Pregnancy Status</label>
                                            <div className="flex gap-2 flex-wrap">
                                                {['N/A', 'Not Pregnant', 'Pregnant', 'Postpartum'].map(s => (
                                                    <button key={s} onClick={() => updateHealth('pregnancyStatus', s)}
                                                        className={`px-4 py-2 rounded-xl text-sm font-bold border-2 transition-all ${health.pregnancyStatus === s ? 'border-brand-start bg-brand-start/5 text-brand-start' : 'border-slate-200 text-slate-500 hover:border-slate-300'}`}>
                                                        {s}
                                                    </button>
                                                ))}
                                            </div>
                                        </div>
                                        <div className="space-y-2">
                                            <label className="text-[11px] font-black text-[#64748B] uppercase tracking-widest ml-1">Smoking / Alcohol</label>
                                            <div className="flex gap-2 flex-wrap">
                                                {['None', 'Smoker', 'Alcohol', 'Both'].map(s => (
                                                    <button key={s} onClick={() => updateHealth('smokingAlcohol', s)}
                                                        className={`px-4 py-2 rounded-xl text-sm font-bold border-2 transition-all ${health.smokingAlcohol === s ? 'border-brand-start bg-brand-start/5 text-brand-start' : 'border-slate-200 text-slate-500 hover:border-slate-300'}`}>
                                                        {s}
                                                    </button>
                                                ))}
                                            </div>
                                        </div>
                                    </div>
                                </SectionCard>

                                {/* Doctor Notes */}
                                <SectionCard title="Doctor Notes" icon={<Heart size={18} />}>
                                    <TextArea
                                        label="Clinical Notes / Observations"
                                        value={health.doctorNotes}
                                        onChange={e => updateHealth('doctorNotes', e.target.value)}
                                        placeholder="Internal notes for the treating physician..."
                                        rows={4}
                                    />
                                </SectionCard>
                            </>
                        )}

                        {/* ════════ STEP 4 — DOCUMENTS ════════ */}
                        {currentStep === 4 && (
                            <SectionCard title="Upload Documents" icon={<FileText size={18} />}>
                                <p className="text-sm font-medium text-[#64748B] mb-6">Upload any relevant documents for this patient. All fields are optional.</p>
                                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                    {DOCUMENT_SLOTS.map(slot => {
                                        const uploaded = documents[slot.key];
                                        return (
                                            <div key={slot.key} className={`relative rounded-2xl border-2 transition-all ${uploaded ? 'border-emerald-200 bg-emerald-50/50' : 'border-dashed border-[#CBD5E1] bg-slate-50/50 hover:border-brand-start hover:bg-brand-start/5'}`}>
                                                {uploaded ? (
                                                    <div className="p-4 flex items-center justify-between gap-3">
                                                        <div className="flex items-center gap-3 min-w-0">
                                                            <div className="w-10 h-10 bg-emerald-100 rounded-xl flex items-center justify-center text-lg shrink-0">
                                                                {slot.icon}
                                                            </div>
                                                            <div className="min-w-0">
                                                                <p className="text-[11px] font-black text-[#64748B] uppercase tracking-widest">{slot.label}</p>
                                                                <p className="text-sm font-bold text-emerald-700 truncate">{uploaded.name}</p>
                                                                <p className="text-[10px] text-[#94A3B8] font-bold">{uploaded.size}</p>
                                                            </div>
                                                        </div>
                                                        <button onClick={() => removeDoc(slot.key)} className="p-2 text-rose-400 hover:text-rose-600 hover:bg-rose-50 rounded-lg transition-colors shrink-0">
                                                            <Trash2 size={16} />
                                                        </button>
                                                    </div>
                                                ) : (
                                                    <label className="p-4 flex flex-col items-center gap-2 cursor-pointer">
                                                        <span className="text-2xl">{slot.icon}</span>
                                                        <p className="text-[11px] font-black text-[#475569] text-center uppercase tracking-widest">{slot.label}</p>
                                                        <span className="text-[10px] font-bold text-[#94A3B8] flex items-center gap-1">
                                                            <Upload size={11} /> Click to upload
                                                        </span>
                                                        <input type="file" className="hidden" accept={slot.accept}
                                                            onChange={e => handleDocUpload(slot.key, e.target.files[0])} />
                                                    </label>
                                                )}
                                            </div>
                                        );
                                    })}
                                </div>
                            </SectionCard>
                        )}

                        {/* ════════ STEP 5 — CONFIRM ════════ */}
                        {currentStep === 5 && (
                            <SectionCard title="Review & Confirm" icon={<CheckCircle2 size={18} />}>
                                <div className="space-y-5">

                                    {/* Summary Rows */}
                                    <div className="bg-slate-50 rounded-2xl border border-slate-100 divide-y divide-slate-100">
                                        <SummaryRow label="Patient Name" value={personal.name} />
                                        <SummaryRow label="Phone" value={personal.phone} />
                                        <SummaryRow label="Age / Gender" value={`${personal.age} yrs / ${personal.gender}`} />
                                        <SummaryRow label="Blood Group" value={personal.bloodGroup || '—'} />
                                        <SummaryRow label="Doctor" value={selectedDoctor?.name || '—'} />
                                        <SummaryRow label="Specialization" value={selectedDoctor?.specialization || '—'} />
                                        <SummaryRow label="Appointment Date" value={appointment.date || '—'} />
                                        <SummaryRow label="Time Slot" value={appointment.slot || '—'} />
                                        <SummaryRow label="Consultation Type" value={appointment.consultationType} />
                                        <SummaryRow label="Visit Type" value={appointment.visitType} />
                                        <SummaryRow label="Priority" value={appointment.priority} />
                                        <SummaryRow label="Chief Complaint" value={health.complaint || '—'} />
                                        <SummaryRow label="Documents Uploaded" value={`${Object.keys(documents).length} file(s)`} />
                                    </div>

                                    {/* Action Buttons */}
                                    <div className="flex flex-wrap gap-3 pt-4">
                                        {/* <button
                                            onClick={() => handleSave('save')}
                                            className="flex-1 min-w-[180px] py-4 bg-brand-start text-white rounded-2xl font-black text-sm tracking-wide shadow-xl shadow-brand-start/30 hover:bg-brand-start/90 transition-all active:scale-95 flex items-center justify-center gap-2"
                                        >
                                            <Save size={18} /> Save Patient
                                        </button> */}
                                        <button
                                            onClick={() => handleSave('save')}
                                            className="flex-1 min-w-[180px] py-4 bg-emerald-500 text-white rounded-2xl font-black text-sm tracking-wide shadow-xl shadow-emerald-500/30 hover:bg-emerald-600 transition-all active:scale-95 flex items-center justify-center gap-2"
                                        >
                                            <Calendar size={18} /> Save & Book Appointment
                                        </button>
                                        {/* <button
                                            onClick={() => handleSave('draft')}
                                            className="flex-1 min-w-[140px] py-4 bg-white border-2 border-slate-200 text-[#475569] rounded-2xl font-black text-sm tracking-wide hover:border-slate-300 transition-all active:scale-95 flex items-center justify-center gap-2"
                                        >
                                            Save as Draft
                                        </button> */}
                                        <button
                                            onClick={() => navigate('/patients')}
                                            className="py-4 px-6 bg-white border-2 border-rose-100 text-rose-500 rounded-2xl font-black text-sm tracking-wide hover:bg-rose-50 transition-all active:scale-95"
                                        >
                                            Cancel
                                        </button>
                                    </div>
                                </div>
                            </SectionCard>
                        )}

                        {/* ── Step Navigation ── */}
                        {currentStep < 5 && (
                            <div className="flex justify-between items-center pt-2 pb-8">
                                <button
                                    onClick={prevStep}
                                    disabled={currentStep === 1}
                                    className="flex items-center gap-2 px-6 py-3 rounded-xl text-sm font-bold text-[#64748B] hover:text-[#1E293B] hover:bg-white border border-transparent hover:border-[#E2E8F0] transition-all disabled:opacity-30 disabled:cursor-not-allowed"
                                >
                                    <ArrowLeft size={16} /> Back
                                </button>
                                <button
                                    onClick={nextStep}
                                    className="flex items-center gap-2 px-8 py-3 rounded-xl text-sm font-black text-white bg-brand-start hover:bg-brand-start/90 shadow-lg shadow-brand-start/20 transition-all active:scale-95"
                                >
                                    Next <ArrowRight size={16} />
                                </button>
                            </div>
                        )}

                        {currentStep === 5 && (
                            <div className="pb-8">
                                <button onClick={prevStep} className="flex items-center gap-2 px-6 py-3 rounded-xl text-sm font-bold text-[#64748B] hover:bg-white border border-transparent hover:border-[#E2E8F0] transition-all">
                                    <ArrowLeft size={16} /> Go Back & Edit
                                </button>
                            </div>
                        )}
                    </div>

                    {/* ── Right Summary Panel (Desktop only) ── */}
                    <div className="hidden lg:block w-72 shrink-0 sticky top-40 space-y-4">
                        {/* Doctor Card */}
                        {selectedDoctor && (
                            <div className="bg-white rounded-2xl border border-[#E2E8F0] shadow-sm p-5">
                                <p className="text-[10px] font-black uppercase tracking-widest text-[#94A3B8] mb-3">Selected Doctor</p>
                                <div className="flex items-center gap-3 mb-3">
                                    <div className="w-12 h-12 rounded-2xl bg-brand-start text-white flex items-center justify-center font-black text-sm shadow-md">
                                        {selectedDoctor.avatar}
                                    </div>
                                    <div>
                                        <p className="font-black text-[#1E293B] text-sm">{selectedDoctor.name}</p>
                                        <p className="text-[11px] font-bold text-brand-start">{selectedDoctor.specialization}</p>
                                    </div>
                                </div>
                                <div className="space-y-2 text-[12px] font-bold text-[#475569]">
                                    {appointment.date && <div className="flex items-center gap-2"><Calendar size={12} className="text-[#94A3B8]" />{appointment.date}</div>}
                                    {appointment.slot && <div className="flex items-center gap-2"><Clock size={12} className="text-[#94A3B8]" />{appointment.slot}</div>}
                                    {appointment.consultationType && <div className="flex items-center gap-2"><Stethoscope size={12} className="text-[#94A3B8]" />{appointment.consultationType}</div>}
                                </div>
                            </div>
                        )}

                        {/* Patient Summary Card */}
                        {personal.name && (
                            <div className="bg-white rounded-2xl border border-[#E2E8F0] shadow-sm p-5">
                                <p className="text-[10px] font-black uppercase tracking-widest text-[#94A3B8] mb-3">Patient</p>
                                <div className="flex items-center gap-3 mb-2">
                                    <div className="w-10 h-10 rounded-xl bg-indigo-50 text-indigo-500 font-black text-sm flex items-center justify-center">
                                        {personal.name.substring(0, 2).toUpperCase()}
                                    </div>
                                    <div>
                                        <p className="font-black text-[#1E293B] text-sm">{personal.name}</p>
                                        <p className="text-[11px] font-bold text-[#64748B]">{personal.age ? `${personal.age} yrs` : ''} {personal.gender}</p>
                                    </div>
                                </div>
                                {personal.phone && <p className="text-[12px] font-bold text-[#64748B]">{personal.phone}</p>}
                            </div>
                        )}

                        {/* Priority Badge */}
                        <div className={`rounded-2xl px-4 py-3 text-sm font-black text-center border-2 
                            ${appointment.priority === 'Emergency' ? 'bg-rose-50 border-rose-200 text-rose-600' :
                                appointment.priority === 'Urgent' ? 'bg-amber-50 border-amber-200 text-amber-600' :
                                    'bg-emerald-50 border-emerald-200 text-emerald-600'}`}>
                            {appointment.priority} Priority
                        </div>

                   
                    </div>
                </div>
            </div>
        </div>
    );
};

// ─── Summary Row Helper ────────────────────────────────────────────────────
const SummaryRow = ({ label, value }) => (
    <div className="flex items-center justify-between px-5 py-3">
        <span className="text-[11px] font-black uppercase tracking-widest text-[#94A3B8]">{label}</span>
        <span className="text-sm font-bold text-[#1E293B] text-right max-w-[200px] truncate">{value}</span>
    </div>
);

export default AddPatientPage;
