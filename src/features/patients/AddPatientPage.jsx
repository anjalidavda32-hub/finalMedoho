import React, { useState, useRef, useEffect } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import {
    ArrowLeft, Calendar, User, Activity, Folder,
    CheckCircle2, Plus, Info, Search, HeartPulse,
    Thermometer, TestTube, UserCheck, ShieldCheck,
    FileText, X, AlertCircle, Phone, Mail, MapPin,
    Stethoscope, Clock, Zap, Upload, Camera, Trash2, Weight,
    Check, ChevronLeft, ChevronRight, ChevronDown, Video, UserPlus,
    Stethoscope as DoctorIcon, User as PatientIcon
} from 'lucide-react';
import { addPatient, buildReportsFromUploadedDocuments } from './mockPatientStore';

export const DOCTOR_DIRECTORY = [
    { id: 'DR-001', name: 'Dr. Priya Kapoor', specialization: 'Neurologist', department: 'Neurology' },
    { id: 'DR-002', name: 'Dr. Rahul Mehta', specialization: 'General Physician', department: 'General Medicine' },
    { id: 'DR-003', name: 'Dr. Sarah Wilson', specialization: 'Cardiologist', department: 'Cardiology' },
    { id: 'DR-004', name: 'Dr. Michael Chen', specialization: 'Endocrinologist', department: 'Endocrinology' },
    { id: 'DR-005', name: 'Dr. Neha Bansal', specialization: 'Gynecologist', department: 'Obstetrics & Gynecology' },
    { id: 'DR-006', name: 'Dr. Arjun Nair', specialization: 'Orthopedic Surgeon', department: 'Orthopedics' },
    { id: 'DR-007', name: 'Dr. Kavya Reddy', specialization: 'Pediatrician', department: 'Pediatrics' },
    { id: 'DR-008', name: 'Dr. Amit Patel', specialization: 'Oncologist', department: 'Oncology' },
    { id: 'DR-009', name: 'Dr. Ritu Sharma', specialization: 'Dermatologist', department: 'Dermatology' },
    { id: 'DR-010', name: 'Dr. Sameer Joshi', specialization: 'ENT Specialist', department: 'ENT' },
    { id: 'DR-011', name: 'Dr. Tanishq Verma', specialization: 'Nephrologist', department: 'Nephrology' },
    { id: 'DR-012', name: 'Dr. Isha Arora', specialization: 'Psychiatrist', department: 'Psychiatry' },
    { id: 'DR-013', name: 'Dr. Manish Gupta', specialization: 'Pulmonologist', department: 'Pulmonology' },
    { id: 'DR-014', name: 'Dr. Pooja Sinha', specialization: 'Ophthalmologist', department: 'Ophthalmology' },
    { id: 'DR-015', name: 'Dr. Karan Malhotra', specialization: 'Urologist', department: 'Urology' },
    { id: 'DR-016', name: 'Dr. Nidhi Ahuja', specialization: 'Gastroenterologist', department: 'Gastroenterology' },
    { id: 'DR-017', name: 'Dr. Vivek Rao', specialization: 'Diabetologist', department: 'Diabetology' },
    { id: 'DR-018', name: 'Dr. Alok Menon', specialization: 'Dentist', department: 'Dental' },
    { id: 'DR-019', name: 'Dr. Sneha Kulkarni', specialization: 'Radiologist', department: 'Radiology' },
    { id: 'DR-020', name: 'Dr. Harsh Desai', specialization: 'Anesthesiologist', department: 'Anesthesiology' },
    { id: 'DR-021', name: 'Dr. Meera Iyer', specialization: 'Emergency Physician', department: 'Emergency Medicine' },
    { id: 'DR-022', name: 'Dr. Rajiv Anand', specialization: 'Internal Medicine', department: 'Internal Medicine' }
];

const AddPatientPage = () => {
    const navigate = useNavigate();
    const location = useLocation();
    const followPrefill = location.state?.fromFollowUp || null;
    const [currentStep, setCurrentStep] = useState(followPrefill ? 5 : 1);
    const [isSaving, setIsSaving] = useState(false);
    const [doctorSearch, setDoctorSearch] = useState('');
    const [formData, setFormData] = useState({
        // Appointment (Step 1)
        doctorId: '',
        doctorName: '',
        doctorSpeciality: '',
        appointmentDate: '',
        appointmentTime: '10:30 AM',
        consultationType: 'In Person',
        priority: 'Normal',

        // Patient Details (Step 2)
        name: '',
        age: '',
        gender: '',
        phone: '',
        email: '',
        address: '',

        // Health Info (Step 3)
        bloodGroup: '',
        weight: '',
        height: '',
        bp: '',
        sugar: '',
        fever: '',
        symptoms: '',
        department: 'General Medicine',

        // Documents (Step 4) - Not stored in JSON, just placeholders
        documents: {}
    });

    React.useEffect(() => {
        if (!followPrefill) return;
        setFormData((prev) => ({
            ...prev,
            name: followPrefill.patientName || prev.name,
            appointmentDate: followPrefill.followUpDate || prev.appointmentDate,
            appointmentTime: followPrefill.time || prev.appointmentTime
        }));
    }, [followPrefill]);

    const steps = [
        { id: 1, label: 'APPOINTMENT', icon: <Calendar size={14} /> },
        { id: 2, label: 'PATIENT DETAILS', icon: <User size={14} /> },
        { id: 3, label: 'HEALTH INFO', icon: <Activity size={14} /> },
        { id: 4, label: 'DOCUMENTS', icon: <Folder size={14} /> },
        { id: 5, label: 'CONFIRM', icon: <CheckCircle2 size={14} /> }
    ];

    const updateData = (field, value) => {
        setFormData(prev => ({ ...prev, [field]: value }));
    };

    const filteredDoctors = DOCTOR_DIRECTORY.filter((d) => {
        const q = doctorSearch.trim().toLowerCase();
        if (!q) return true;
        return (
            d.name.toLowerCase().includes(q) ||
            d.specialization.toLowerCase().includes(q) ||
            d.department.toLowerCase().includes(q)
        );
    });

    const handleNext = () => {
        if (currentStep < 5) setCurrentStep(currentStep + 1);
    };

    const handleBack = () => {
        if (currentStep > 1) setCurrentStep(currentStep - 1);
        else navigate('/patients');
    };

    const handleSave = async () => {
        if (isSaving) return;
        setIsSaving(true);
        try {
            const { documents, ...rest } = formData;
            const reports = await buildReportsFromUploadedDocuments(documents);
            const structuredData = {
                ...rest,
                vitals: {
                    weight: formData.weight,
                    height: formData.height,
                    bp: formData.bp,
                    sugar: formData.sugar,
                    fever: formData.fever
                },
                reports
            };
            const result = addPatient(structuredData);
            navigate(`/patients/view/${result.id}`);
        } finally {
            setIsSaving(false);
        }
    };

    return (
        <div className="min-h-screen bg-[#F0F5F9]">

            {/* Header Exactly like screenshot */}
            <header className="h-14 sm:h-16 bg-white border-b border-[#E2E8F0] px-3 sm:px-5 lg:px-8 flex items-center justify-between sticky top-0 z-[100]">
                <div className="flex items-center gap-3 sm:gap-6 lg:gap-10 min-w-0">
                    <button onClick={() => navigate('/patients')} className="p-2 text-[#64748B] hover:text-[#1E293B]">
                        <ArrowLeft size={18} />
                    </button>
                    <div className="flex items-center gap-2 sm:gap-4 min-w-0">
                        <h1 className="text-sm sm:text-lg lg:text-xl font-bold text-[#1E293B] truncate">Register New Patient</h1>
                        <span className="bg-[#E0F2F1] text-[#00897B] px-2 sm:px-3 py-1 rounded text-[10px] sm:text-[11px] font-bold tracking-tight uppercase tracking-widest whitespace-nowrap">Step {currentStep} of 5</span>
                    </div>
                </div>
                <button onClick={() => navigate('/patients')} className="text-[10px] sm:text-[11px] font-bold text-[#64748B] uppercase tracking-widest hover:text-rose-500 transition-colors">
                    Cancel
                </button>
            </header>

            <div className="max-w-[1440px] mx-auto py-2 sm:py-4 lg:py-6 px-2 sm:px-4 lg:px-6">

                {/* Visual Stepper exactly like screenshot */}
                <div className="flex items-center justify-start sm:justify-center gap-1.5 sm:gap-2 mb-3 sm:mb-5 lg:mb-7 overflow-x-auto pb-1">
                    {steps.map((step, index) => (
                        <React.Fragment key={step.id}>
                            <div className={`flex items-center gap-1.5 sm:gap-2 px-2.5 sm:px-3 lg:px-5 py-1.5 sm:py-2 rounded-full transition-all duration-300 border whitespace-nowrap shrink-0 ${currentStep === step.id
                                ? 'bg-[#1a6b8a] text-white border-[#1a6b8a] shadow-lg'
                                : currentStep > step.id
                                    ? 'bg-[#E8F5F3] text-[#2ab5b5] border-[#B2DFDB]'
                                    : 'bg-white text-[#94A3B8] border-[#E2E8F0]'
                                }`}>
                                {currentStep > step.id ? <Check size={14} /> : step.icon}
                                <span className="text-[9px] sm:text-[10px] font-bold uppercase tracking-[0.1em]">{step.label}</span>
                            </div>
                            {index < steps.length - 1 && (
                                <div className={`w-6 sm:w-8 lg:w-12 h-[2px] rounded-full mx-1 shrink-0 ${currentStep > step.id ? 'bg-[#B2DFDB]' : 'bg-[#E2E8F0]'}`} />
                            )}
                        </React.Fragment>
                    ))}
                </div>

                <div className="grid grid-cols-1 xl:grid-cols-12 gap-3 sm:gap-4 lg:gap-6">

                    {/* Main Content Area - Each step inside its identical layout card */}
                    <div className="xl:col-span-8 flex flex-col min-h-[420px] sm:min-h-[520px] lg:min-h-[560px]">
                        <div className="flex flex-col flex-1">
                            {currentStep === 1 && (
                                <AppointmentStep
                                    data={formData}
                                    update={updateData}
                                    doctorSearch={doctorSearch}
                                    setDoctorSearch={setDoctorSearch}
                                    filteredDoctors={filteredDoctors}
                                />
                            )}
                            {currentStep === 2 && <PatientDetailsStep data={formData} update={updateData} />}
                            {currentStep === 3 && <HealthInfoStep data={formData} update={updateData} />}
                            {currentStep === 4 && <DocumentsStep data={formData} update={updateData} />}
                            {currentStep === 5 && <ConfirmStep data={formData} />}

                            {/* Standard Navigation Footer perfectly aligned with content bottom */}
                            <div className="mt-3 sm:mt-5 flex items-center justify-between pb-3 sm:pb-5">
                                <button
                                    onClick={handleBack}
                                    className={`flex items-center gap-1.5 sm:gap-2 px-3 sm:px-5 py-2.5 sm:py-3 font-bold text-xs sm:text-sm transition-all ${currentStep === 1 ? 'text-[#CBD5E1] cursor-not-allowed' : 'text-[#64748B] hover:text-[#1E293B]'}`}
                                    disabled={currentStep === 1}
                                >
                                    <ChevronLeft size={16} /> Back
                                </button>
                                {currentStep < 5 ? (
                                    <button
                                        type="button"
                                        onClick={handleNext}
                                        className="flex items-center gap-1.5 sm:gap-2 px-5 sm:px-8 py-2.5 sm:py-3 bg-brand-gradient text-white rounded-lg font-bold text-xs sm:text-sm shadow-xl shadow-brand-start/20 hover:scale-[1.02] active:scale-98 transition-all"
                                    >
                                        Next <ChevronRight size={16} />
                                    </button>
                                ) : (
                                    <button
                                        type="button"
                                        onClick={handleSave}
                                        disabled={isSaving}
                                        className="flex items-center gap-1.5 sm:gap-2 px-5 sm:px-8 py-2.5 sm:py-3 bg-brand-gradient text-white rounded-lg font-bold text-xs sm:text-sm shadow-xl shadow-brand-start/20 hover:scale-[1.02] active:scale-98 transition-all disabled:opacity-60 disabled:pointer-events-none"
                                    >
                                        <Check size={16} /> {isSaving ? 'Saving…' : ' Register'}
                                    </button>
                                )}
                            </div>
                        </div>
                    </div>

                    {/* Highly Refined Right Sidebar Summary matched to Screenshot exactly */}
                    <div className="xl:col-span-4 space-y-4 sm:space-y-6 lg:space-y-8">



                        {/* Selected Doctor Summary (Appears after Doctor is selected in Step 1) */}
                        {formData.doctorName && (
                            <div className="bg-white rounded-2xl sm:rounded-[24px] border border-[#E2E8F0] shadow-sm p-3 sm:p-4 lg:p-6 animate-in fade-in slide-in-from-top-4">
                                <h3 className="text-[10px] font-bold text-[#94A3B8] uppercase tracking-[0.2em] mb-3 sm:mb-4">SELECTED DOCTOR</h3>
                                <div className="flex items-center gap-3 sm:gap-4">
                                    <div className="w-12 h-12 sm:w-14 sm:h-14 bg-brand-gradient text-white rounded-xl flex items-center justify-center font-bold text-base sm:text-lg uppercase shrink-0">
                                        {formData.doctorName.substring(4, 6).toUpperCase()}
                                    </div>
                                    <div className="overflow-hidden">
                                        <h4 className="font-bold text-[#1a6b8a] text-base sm:text-lg leading-tight truncate">{formData.doctorName}</h4>
                                        <p className="text-xs font-bold text-[#64748B] uppercase tracking-wide truncate">{formData.doctorSpeciality}</p>
                                    </div>
                                </div>
                                <div className="mt-3 sm:mt-4 space-y-2.5 sm:space-y-3 pt-3 sm:pt-4 border-t border-[#F8FAFC]">
                                    <div className="flex items-center gap-4 text-xs font-bold text-[#64748B]">
                                        <Calendar size={14} className="text-[#B0BEC5]" />
                                        <span>{formData.appointmentDate || 'Today'}</span>
                                    </div>
                                    <div className="flex items-center gap-4 text-xs font-bold text-[#64748B]">
                                        <Clock size={14} className="text-[#B0BEC5]" />
                                        <span>{formData.appointmentTime}</span>
                                    </div>
                                    <div className="flex items-center gap-4 text-xs font-bold text-[#64748B]">
                                        <User size={14} className="text-[#B0BEC5]" />
                                        <span>{formData.consultationType}</span>
                                    </div>
                                </div>
                            </div>
                        )}

                        {/* Patient Profile Summary (Appears as user types name in Step 2) */}
                        {formData.name && (
                            <div className="bg-white rounded-2xl sm:rounded-[24px] border border-[#E2E8F0] shadow-sm p-3 sm:p-4 lg:p-6 animate-in fade-in slide-in-from-top-4">
                                <h3 className="text-[10px] font-bold text-[#94A3B8] uppercase tracking-[0.2em] mb-3 sm:mb-4">PATIENT</h3>
                                <div className="flex items-center gap-3 sm:gap-4 mb-3 sm:mb-4">
                                    <div className="w-12 h-12 sm:w-14 sm:h-14 bg-[#F1F8E9] text-[#558B2F] border border-[#DCEDC8] rounded-xl flex items-center justify-center font-black text-base sm:text-lg shrink-0">
                                        {formData.name.substring(0, 2).toUpperCase()}
                                    </div>
                                    <div className="overflow-hidden">
                                        <h4 className="font-bold text-[#1E293B] text-base sm:text-lg leading-tight truncate">{formData.name}</h4>
                                        <p className="text-xs font-bold text-[#64748B] uppercase tracking-wide">{formData.age} y/o {formData.gender}</p>
                                    </div>
                                </div>
                                <div className="space-y-2.5 pt-3 border-t border-[#F1F5F9]">
                                    <div className="flex items-center gap-2.5 text-xs sm:text-sm font-bold text-[#64748B]">
                                        <Phone size={14} className="text-[#B0BEC5]" />
                                        <span>{formData.phone || 'No phone set'}</span>
                                    </div>
                                    <div className="flex items-center gap-2.5 text-xs sm:text-sm font-bold text-[#64748B]">
                                        <Mail size={14} className="text-[#B0BEC5]" />
                                        <span className="truncate">{formData.email || 'No email set'}</span>
                                    </div>
                                    <div className="flex items-start gap-2.5 text-xs sm:text-sm font-bold text-[#64748B]">
                                        <MapPin size={14} className="text-[#B0BEC5] mt-0.5 shrink-0" />
                                        <span className="leading-relaxed">{formData.address || 'Address not set'}</span>
                                    </div>
                                </div>
                            </div>
                        )}



                    </div>
                </div>
            </div>
        </div>
    );
};

// --- Universal Component for Step Cards to maintain "As It Is" layout ---

export const StepCard = ({ children, title, icon }) => (
    <div className="bg-white rounded-2xl sm:rounded-[24px] border border-[#E2E8F0] shadow-sm p-3 sm:p-5 lg:p-7 space-y-4 sm:space-y-5 lg:space-y-6 animate-in fade-in duration-500 overflow-hidden mb-3 sm:mb-4 lg:mb-5 last:mb-0">
        <div className="flex items-center gap-3 sm:gap-4">
            <div className="text-[#1a6b8a]">{icon}</div>
            <h2 className="text-sm sm:text-base font-bold text-[#1E293B] uppercase tracking-[0.1em]">{title}</h2>
        </div>
        <div>
            {children}
        </div>
    </div>
);

// --- Refined Steps to consistently use Card wrapper as per screenshot ---

export const AppointmentStep = ({ data, update, doctorSearch, setDoctorSearch, filteredDoctors }) => {
    const [doctorListOpen, setDoctorListOpen] = useState(false);
    const doctorComboRef = useRef(null);
    const doctorInputRef = useRef(null);

    const doctorOptions = Array.isArray(filteredDoctors) && filteredDoctors.length
        ? filteredDoctors
        : DOCTOR_DIRECTORY;

    useEffect(() => {
        const handlePointerDown = (e) => {
            if (doctorComboRef.current && !doctorComboRef.current.contains(e.target)) {
                setDoctorListOpen(false);
            }
        };
        document.addEventListener('mousedown', handlePointerDown);
        return () => document.removeEventListener('mousedown', handlePointerDown);
    }, []);

    const selectDoctor = (doctor) => {
        update('doctorId', doctor.id);
        update('doctorName', doctor.name);
        update('doctorSpeciality', doctor.specialization);
        update('department', doctor.department || data.department);
        setDoctorSearch(doctor.name);
        setDoctorListOpen(false);
    };

    const onDoctorInputChange = (e) => {
        const val = e.target.value;
        setDoctorSearch(val);
        setDoctorListOpen(true);
        const selectedDoctor = DOCTOR_DIRECTORY.find((d) => d.name.toLowerCase() === val.trim().toLowerCase());
        if (selectedDoctor) {
            update('doctorId', selectedDoctor.id);
            update('doctorName', selectedDoctor.name);
            update('doctorSpeciality', selectedDoctor.specialization);
            update('department', selectedDoctor.department || data.department);
        }
    };

    const timeSlots = [
        '09:00 AM', '09:15 AM', '09:30 AM', '09:45 AM', '10:00 AM', '10:15 AM', '10:30 AM', '10:45 AM', '11:00 AM', '11:15 AM', '11:30 AM', '11:45 AM', '12:00 PM',
        '02:00 PM', '02:15 PM', '02:30 PM', '02:45 PM', '03:00 PM', '03:15 PM', '03:30 PM', '03:45 PM', '04:00 PM', '04:15 PM', '04:30 PM', '04:45 PM', '05:00 PM'
    ];

    return (
        <div className="space-y-4 sm:space-y-5">
            <StepCard title="CONSULTATION & PRIORITY" icon={<Activity size={18} />}>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-x-6 lg:gap-x-10 gap-y-6 sm:gap-y-8">
                    <div className="space-y-3 sm:space-y-4">
                        <label className="text-[10px] font-bold text-[#94A3B8] uppercase tracking-widest pl-1">CONSULTATION TYPE</label>
                        <div className="flex gap-2 sm:gap-3 flex-wrap">
                            {['In Person', 'Video Consultation'].map(type => (
                                <button
                                    key={type}
                                    onClick={() => update('consultationType', type)}
                                    className={`px-4 sm:px-6 py-2.5 sm:py-3 rounded-xl font-bold text-xs sm:text-sm transition-all border ${data.consultationType === type
                                        ? 'bg-brand-gradient text-white border-transparent shadow-lg shadow-brand-start/10'
                                        : 'bg-white text-[#1a6b8a] border-[#1a6b8a] hover:bg-slate-50'
                                        }`}
                                >
                                    {type === 'Video Consultation' && <Video size={14} className="inline mr-2" />}
                                    {type}
                                </button>
                            ))}
                        </div>
                    </div>
                    <div className="space-y-3 sm:space-y-4">
                        <label className="text-[10px] font-bold text-[#94A3B8] uppercase tracking-widest pl-1">PRIORITY LEVEL</label>
                        <div className="flex gap-2 sm:gap-3 flex-wrap">
                            {[
                                { name: 'Normal', color: 'bg-[#E8F5F3] text-[#00897B] border-[#B2DFDB] cursor-pointer hover:bg-[#B2DFDB]' },
                                { name: 'Urgent', color: 'bg-amber-50 text-amber-600 border-amber-200 cursor-pointer hover:bg-amber-200' },
                                { name: 'Emergency', color: 'bg-rose-50 text-rose-500 border-rose-100 cursor-pointer hover:bg-rose-100' }
                            ].map(p => (
                                <button
                                    key={p.name}
                                    onClick={() => update('priority', p.name)}
                                    className={`px-4 sm:px-6 py-2.5 sm:py-3 rounded-xl font-bold text-xs sm:text-sm transition-all border ${data.priority === p.name
                                        ? p.color + ' shadow-md'
                                        : 'bg-white text-[#94A3B8] border-[#E2E8F0] hover:bg-slate-50'
                                        }`}
                                >
                                    {p.name}
                                </button>
                            ))}
                        </div>
                    </div>
                </div>
            </StepCard>

            <StepCard title="SELECT DOCTOR & SCHEDULE" icon={<Stethoscope size={18} />}>
                <div className="space-y-6 sm:space-y-8">
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-x-6 lg:gap-x-10 gap-y-5 sm:gap-y-6">
                        <div className="space-y-3">
                            <label className="text-[10px] font-bold text-[#64748B] uppercase tracking-[0.1em]">DOCTOR NAME *</label>
                            <div className="relative" ref={doctorComboRef}>
                                <div className="relative flex items-stretch">
                                    <input
                                        ref={doctorInputRef}
                                        type="text"
                                        role="combobox"
                                        aria-expanded={doctorListOpen}
                                        aria-autocomplete="list"
                                        value={doctorSearch}
                                        onChange={onDoctorInputChange}
                                        onFocus={() => setDoctorListOpen(true)}
                                        onClick={() => setDoctorListOpen(true)}
                                        placeholder="Search or select doctor..."
                                        className="w-full bg-[#F8FAFC] border border-[#D1D9E0] rounded-xl py-4 pl-6 pr-12 text-sm font-bold text-[#1E293B] outline-none transition-all focus:border-[#104E5B]"
                                    />
                                    <button
                                        type="button"
                                        tabIndex={-1}
                                        aria-label={doctorListOpen ? 'Close doctor list' : 'Open doctor list'}
                                        className="absolute right-2 top-1/2 -translate-y-1/2 p-1.5 rounded-lg text-[#64748B] hover:bg-slate-200/60 hover:text-[#1a6b8a] transition-colors"
                                        onMouseDown={(e) => e.preventDefault()}
                                        onClick={() => {
                                            setDoctorListOpen((o) => !o);
                                            doctorInputRef.current?.focus();
                                        }}
                                    >
                                        <ChevronDown size={18} className={`transition-transform ${doctorListOpen ? 'rotate-180' : ''}`} />
                                    </button>
                                </div>
                                {doctorListOpen && (
                                    <ul
                                        role="listbox"
                                        className="absolute z-50 left-0 right-0 top-full mt-1 max-h-56 overflow-y-auto bg-white border border-[#D1D9E0] rounded-xl shadow-lg py-1"
                                    >
                                        {doctorOptions.length === 0 ? (
                                            <li className="px-4 py-3 text-sm font-bold text-[#94A3B8]">No doctors match your search</li>
                                        ) : (
                                            doctorOptions.map((doctor) => (
                                                <li key={doctor.id} role="option">
                                                    <button
                                                        type="button"
                                                        className="w-full text-left px-4 py-2.5 hover:bg-[#F8FAFC] transition-colors"
                                                        onMouseDown={(e) => e.preventDefault()}
                                                        onClick={() => selectDoctor(doctor)}
                                                    >
                                                        <div className="text-sm font-bold text-[#1E293B]">{doctor.name}</div>
                                                        <div className="text-[11px] font-bold text-[#64748B] mt-0.5">{doctor.specialization} · {doctor.department}</div>
                                                    </button>
                                                </li>
                                            ))
                                        )}
                                    </ul>
                                )}
                            </div>
                        </div>
                        <div className="space-y-3">
                            <label className="text-[10px] font-bold text-[#64748B] uppercase tracking-[0.1em]">SPECIALIZATION</label>
                            <input type="text" readOnly value={data.doctorSpeciality} placeholder="Auto-filled on selection" className="w-full bg-[#F8FAFC] border border-[#D1D9E0] rounded-xl py-4 px-6 text-sm font-bold text-[#1E293B] italic" />
                        </div>
                    </div>

                    <div className="pt-5 sm:pt-6 border-t border-[#F1F5F9]">
                        <div className="flex items-center gap-2 sm:gap-3 mb-4 sm:mb-6">
                            <Clock className="text-[#1a6b8a]" size={16} />
                            <h3 className="text-[11px] font-bold text-[#1a6b8a] uppercase tracking-[0.2em]">Select Schedule</h3>
                        </div>

                        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 sm:gap-6">
                            {/* Date Picker */}
                            <div className="lg:col-span-4 space-y-3">
                                <label className="text-[10px] font-bold text-[#64748B] uppercase tracking-[0.1em]">APPOINTMENT DATE *</label>
                                <div className="relative">
                                    <Calendar className="absolute left-5 top-1/2 -translate-y-1/2 text-[#94A3B8]" size={16} />
                                    <input
                                        type="date"
                                        value={data.appointmentDate}
                                        onChange={(e) => update('appointmentDate', e.target.value)}
                                        className="w-full bg-[#F8FAFC] border border-[#D1D9E0] rounded-xl py-4 pl-14 pr-6 text-sm font-bold text-[#1E293B] outline-none transition-all focus:border-[#1a6b8a]"
                                    />
                                </div>
                            </div>

                            {/* Time Slots Grid */}
                            <div className="lg:col-span-8 space-y-4">
                                <label className="text-[10px] font-bold text-[#64748B] uppercase tracking-[0.1em]">AVAILABLE TIME SLOTS *</label>
                                <div className="grid grid-cols-2 sm:grid-cols-4 xl:grid-cols-5 gap-3">
                                    {timeSlots.map(time => (
                                        <button
                                            key={time}
                                            onClick={() => update('appointmentTime', time)}
                                            className={`py-3.5 rounded-xl text-[11px] font-bold transition-all border ${data.appointmentTime === time
                                                ? 'bg-brand-gradient text-white border-transparent shadow-lg shadow-brand-start/20'
                                                : 'bg-white text-[#64748B] border-[#E2E8F0] hover:border-[#1a6b8a] hover:text-[#1a6b8a]'
                                                }`}
                                        >
                                            {time}
                                        </button>
                                    ))}
                                </div>
                            </div>
                        </div>
                    </div>
                </div>
            </StepCard>
        </div>
    );
};

export const PatientDetailsStep = ({ data, update }) => (
    <StepCard title="PATIENT PERSONAL DETAILS" icon={<User size={18} />}>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-x-16 gap-y-10">
            <div className="md:col-span-2 space-y-3">
                <label className="text-[10px] font-bold text-[#64748B] uppercase tracking-[0.1em]">FULL  NAME *</label>
                <input type="text" value={data.name} onChange={(e) => update('name', e.target.value)} placeholder="Type patient name here..." className="w-full bg-[#F8FAFC] border border-[#D1D9E0] rounded-xl py-4 px-6 text-sm font-bold text-[#1E293B] outline-none" />
            </div>
            <div className="space-y-3">
                <label className="text-[10px] font-bold text-[#64748B] uppercase tracking-[0.1em]"> PHONE NUMBER *</label>
                <input type="tel" value={data.phone} onChange={(e) => update('phone', e.target.value)} placeholder="+91 0000 0000" className="w-full bg-[#F8FAFC] border border-[#D1D9E0] rounded-xl py-4 px-6 text-sm font-bold text-[#1E293B] outline-none" />
            </div>
            <div className="space-y-3">
                <label className="text-[10px] font-bold text-[#64748B] uppercase tracking-[0.1em]">EMAIL ADDRESS</label>
                <input type="email" value={data.email} onChange={(e) => update('email', e.target.value)} placeholder="example@medeho.com" className="w-full bg-[#F8FAFC] border border-[#D1D9E0] rounded-xl py-4 px-6 text-sm font-bold text-[#1E293B] outline-none" />
            </div>
            <div className="grid grid-cols-2 gap-8">
                <div className="space-y-3">
                    <label className="text-[10px] font-bold text-[#64748B] uppercase tracking-[0.1em]">AGE</label>
                    <input type="number" value={data.age} onChange={(e) => update('age', e.target.value)} className="w-full bg-[#F8FAFC] border border-[#D1D9E0] rounded-xl py-4 px-6 text-sm font-bold text-[#1E293B] outline-none" />
                </div>
                <div className="space-y-3">
                    <label className="text-[10px] font-bold text-[#64748B] uppercase tracking-[0.1em]">GENDER</label>
                    <select value={data.gender} onChange={(e) => update('gender', e.target.value)} className="w-full bg-[#F8FAFC] border border-[#D1D9E0] rounded-xl py-4 px-6 text-sm font-bold text-[#1E293B] outline-none font-bold">
                        <option value="">Select Gender</option>
                        <option>Male</option>
                        <option>Female</option>
                        <option>Other</option>
                    </select>
                </div>
            </div>
            <div className="space-y-3">
                <label className="text-[10px] font-bold text-[#64748B] uppercase tracking-[0.1em]">FULL  ADDRESS</label>
                <input type="text" value={data.address} onChange={(e) => update('address', e.target.value)} placeholder="City, State, Country" className="w-full bg-[#F8FAFC] border border-[#D1D9E0] rounded-xl py-4 px-6 text-sm font-bold text-[#1E293B] outline-none" />
            </div>
        </div>
    </StepCard>
);

export const HealthInfoStep = ({ data, update }) => (
    <StepCard title="HEALTH Vitals" icon={<Activity size={18} />}>
        <div className="space-y-12">
            <div className="grid grid-cols-2 md:grid-cols-4 gap-x-8 gap-y-8 bg-[#F8FAFC] border border-[#ECEFF1] rounded-3xl p-10 shadow-inner">
                <div className="space-y-4 text-center">
                    <Thermometer size={18} className="mx-auto text-amber-500 mb-1" />
                    <label className="text-[10px] font-bold text-[#64748B] uppercase tracking-widest block">TEMPERATURE (°F)</label>
                    <input type="text" value={data.fever} onChange={(e) => update('fever', e.target.value)} placeholder="98.6" className="w-full text-center bg-transparent font-bold text-[#1a6b8a] text-lg outline-none border-b-2 border-[#D1D9E0] focus:border-[#1a6b8a]" />
                </div>
                <div className="space-y-4 text-center">
                    <HeartPulse size={18} className="mx-auto text-rose-500 mb-1" />
                    <label className="text-[10px] font-bold text-[#64748B] uppercase tracking-widest block">BP (MMHG)</label>
                    <input type="text" value={data.bp} onChange={(e) => update('bp', e.target.value)} placeholder="120/80" className="w-full text-center bg-transparent font-bold text-[#1a6b8a] text-lg outline-none border-b-2 border-[#D1D9E0] focus:border-[#1a6b8a]" />
                </div>
                <div className="space-y-4 text-center">
                    <TestTube size={18} className="mx-auto text-blue-500 mb-1" />
                    <label className="text-[10px] font-bold text-[#64748B] uppercase tracking-widest block">SUGAR</label>
                    <input type="text" value={data.sugar} onChange={(e) => update('sugar', e.target.value)} placeholder="100" className="w-full text-center bg-transparent font-bold text-[#1a6b8a] text-lg outline-none border-b-2 border-[#D1D9E0] focus:border-[#1a6b8a]" />
                </div>
                <div className="space-y-4 text-center">
                    <Weight size={18} className="mx-auto text-emerald-500 mb-1" />
                    <label className="text-[10px] font-bold text-[#64748B] uppercase tracking-widest block">WEIGHT (KG)</label>
                    <input type="text" value={data.weight} onChange={(e) => update('weight', e.target.value)} placeholder="70" className="w-full text-center bg-transparent font-bold text-[#1a6b8a] text-lg outline-none border-b-2 border-[#D1D9E0] focus:border-[#1a6b8a]" />
                </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-10">
                {/* <div className="space-y-3">
                    <label className="text-[10px] font-bold text-[#64748B] uppercase tracking-[0.1em]">PRIMARY DEPARTMENT *</label>
                    <select value={data.department} onChange={(e) => update('department', e.target.value)} className="w-full bg-[#F8FAFC] border border-[#D1D9E0] rounded-xl py-4 px-6 text-sm font-bold text-[#1E293B] outline-none">
                        <option>General Medicine</option>
                        <option>Cardiology</option>
                        <option>Orthopedics</option>
                        <option>Pediatrics</option>
                        <option>Dermatology</option>
                    </select>
                </div> */}
                <div className="md:col-span-2 space-y-3">
                    <label className="text-[10px] font-bold text-[#64748B] uppercase tracking-[0.1em]">DETAILED SYMPTOMS</label>
                    <textarea value={data.symptoms} onChange={(e) => update('symptoms', e.target.value)} rows={6} className="w-full bg-[#F8FAFC] border border-[#D1D9E0] rounded-2xl py-6 px-8 text-sm font-bold text-[#1E293B] outline-none placeholder:text-[#94A3B8] resize-none" placeholder="Provide a narrative of the patient condition..." />
                </div>
            </div>
        </div>
    </StepCard>
);

export const DocumentsStep = ({ data, update }) => {
    const docTypes = [
        { key: 'aadhaar', label: 'AADHAAR CARD', icon: <UserCheck size={18} /> },
        { key: 'prescription', label: 'AYUSHMAN CARD', icon: <Stethoscope size={18} /> },
        { key: 'labReports', label: 'LAB REPORTS', icon: <Activity size={18} /> },
        { key: 'xray', label: 'X-RAY / SCAN REPORTS', icon: <Zap size={18} /> },
        { key: 'historyDocs', label: 'MEDICAL HISTORY DOCS', icon: <FileText size={18} /> },
        { key: 'insurance', label: 'INSURANCE DOCUMENT', icon: <ShieldCheck size={18} /> },
        { key: 'referral', label: 'REFERRAL DOCUMENT', icon: <Mail size={18} /> },
        { key: 'other', label: 'OTHER DOCUMENTS', icon: <Plus size={18} /> }
    ];

    const handleFileChange = (key, file) => {
        if (!file) return;
        update('documents', {
            ...data.documents,
            [key]: file
        });
    };

    const removeFile = (e, key) => {
        e.stopPropagation();
        const newDocs = { ...data.documents };
        delete newDocs[key];
        update('documents', newDocs);
    };

    return (
        <StepCard title="UPLOAD DOCUMENTS" icon={<Folder size={18} />}>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                {docTypes.map((doc) => {
                    const selectedFile = data.documents?.[doc.key];
                    return (
                        <div key={doc.key} className="relative group/card">
                            <label className={`flex flex-col items-center justify-center border-2 border-dashed rounded-[24px] py-10 px-8 cursor-pointer transition-all scale-100 active:scale-98 ${selectedFile
                                ? 'border-[#2ab5b5] bg-[#F1FBF9]'
                                : 'border-[#CFD8DC] hover:border-[#1a6b8a] bg-white hover:bg-slate-50'
                                }`}>
                                <input
                                    type="file"
                                    className="hidden"
                                    onChange={(e) => handleFileChange(doc.key, e.target.files[0])}
                                />
                                <div className={`w-14 h-14 rounded-xl flex items-center justify-center transition-all mb-4 shadow-sm ${selectedFile
                                    ? 'bg-[#2ab5b5] text-white shadow-brand-start/20'
                                    : 'bg-[#F5F7F8] text-[#90A4AE] group-hover:bg-[#E0F2F1] group-hover:text-[#1a6b8a]'
                                    }`}>
                                    {selectedFile ? <Check size={22} strokeWidth={3} /> : doc.icon}
                                </div>
                                <span className={`text-[10px] font-bold uppercase tracking-widest mb-2 ${selectedFile ? 'text-[#1a6b8a]' : 'text-[#64748B]'
                                    }`}>
                                    {doc.label}
                                </span>

                                {selectedFile ? (
                                    <div className="flex flex-col items-center animate-in fade-in slide-in-from-top-2">
                                        <div className="text-[11px] font-bold text-[#1a6b8a] truncate max-w-[200px]">
                                            {selectedFile.name}
                                        </div>
                                        <button
                                            onClick={(e) => removeFile(e, doc.key)}
                                            className="mt-4 flex items-center gap-1.5 text-[10px] font-black text-rose-500 hover:text-rose-600 bg-rose-50 px-3 py-1.5 rounded-full transition-colors"
                                        >
                                            <Trash2 size={12} /> Remove file
                                        </button>
                                    </div>
                                ) : (
                                    <div className="text-[10px] font-bold text-[#B0BEC5] flex items-center gap-1.5 pt-1 border-t border-transparent group-hover:border-[#E0F2F1]">
                                        <Upload size={12} /> Click to upload
                                    </div>
                                )}
                            </label>
                        </div>
                    );
                })}
            </div>
        </StepCard>
    );
};

export const ConfirmStep = ({ data, submitAction = 'finalize' }) => (
    <StepCard title="FINAL REGISTRATION REVIEW" icon={<CheckCircle2 size={18} />}>
        <div className="text-center py-2 flex flex-col items-center">
            <div className="w-15 h-15 bg-[#E8F5F3] text-[#00897B] rounded-full flex items-center justify-center border border-[#B2DFDB] mb-5 shadow-xl shadow-teal-900/5 animate-pulse">
                <Check size={40} strokeWidth={2} />
            </div>
            <h2 className="text-3xl font-bold text-[#1E293B] mb-4 uppercase tracking-tighter">Ready for Medeho Entry</h2>
            <div className="bg-white rounded-xl border border-slate-200 shadow-sm w-full max-w-4xl mx-auto overflow-hidden text-left mb-8">
                {/* Section 1: Personal Details */}
                <div className="p-6 border-b border-slate-100">
                    <h3 className="text-lg font-bold text-slate-800 mb-4 border-l-4 border-[#1a6b8a] pl-3">Patient Information</h3>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-y-4 gap-x-12">
                        <div className="flex justify-between border-b border-slate-50 pb-2">
                            <span className="text-sm font-semibold text-slate-500">Full Name</span>
                            <span className="text-sm font-bold text-slate-800">{data.name}</span>
                        </div>
                        <div className="flex justify-between border-b border-slate-50 pb-2">
                            <span className="text-sm font-semibold text-slate-500">Contact Number</span>
                            <span className="text-sm font-bold text-slate-800">{data.phone}</span>
                        </div>
                        <div className="flex justify-between border-b border-slate-50 pb-2">
                            <span className="text-sm font-semibold text-slate-500">Age / Gender</span>
                            <span className="text-sm font-bold text-slate-800">{data.age}Y / {data.gender}</span>
                        </div>
                        <div className="flex justify-between border-b border-slate-50 pb-2">
                            <span className="text-sm font-semibold text-slate-500">Email ID</span>
                            <span className="text-sm font-bold text-slate-800">{data.email || 'Not Provided'}</span>
                        </div>
                        <div className="md:col-span-2 border-b border-slate-50 pb-2">
                            <p className="text-sm font-semibold text-slate-500 mb-1">Residential Address</p>
                            <p className="text-sm font-medium text-slate-800 leading-relaxed uppercase">{data.address || 'Address not registered.'}</p>
                        </div>
                    </div>
                </div>

                {/* Section 2: Appointment & Hospital Details */}
                <div className="p-6 border-b border-slate-100">
                    <h3 className="text-lg font-bold text-slate-800 mb-4 border-l-4 border-[#1a6b8a] pl-3">Clinical Details</h3>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-y-4 gap-x-12">
                        <div className="flex justify-between border-b border-slate-50 pb-2">
                            <span className="text-sm font-semibold text-slate-500">Specialization</span>
                            <span className="text-sm font-bold text-[#1a6b8a]">{(data.doctorSpeciality || '').trim() || '—'}</span>
                        </div>
                        <div className="flex justify-between border-b border-slate-50 pb-2">
                            <span className="text-sm font-semibold text-slate-500">Priority Level</span>
                            <span className="text-sm font-bold text-slate-800">{data.priority || 'Normal'}</span>
                        </div>
                        <div className="flex justify-between border-b border-slate-50 pb-2">
                            <span className="text-sm font-semibold text-slate-500">Appointment Time</span>
                            <span className="text-sm font-bold text-slate-800">{data.appointmentTime} ({data.appointmentDate})</span>
                        </div>
                        <div className="flex justify-between border-b border-slate-50 pb-2">
                            <span className="text-sm font-semibold text-slate-500">Doctor In-Charge</span>
                            <span className="text-sm font-bold text-slate-800">{(data.doctorName || '').trim() || '—'}</span>
                        </div>
                    </div>
                </div>

                {/* Section 3: Health Vitals (Simplified Grid) */}
                <div className="p-6 border-b border-slate-100 bg-slate-50/30">
                    <h3 className="text-lg font-bold text-slate-800 mb-4 border-l-4 border-[#1a6b8a] pl-3">Health Vitals</h3>
                    <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
                        {[
                            { label: 'Temperature', value: data.fever, unit: '°F' },
                            { label: 'Blood Pressure', value: data.bp, unit: 'mmHg' },
                            { label: 'Sugar', value: data.sugar, unit: 'mg/dL' },
                            { label: 'Weight', value: data.weight, unit: 'kg' }
                        ].map((v, i) => (
                            <div key={i} className="bg-white p-3 rounded-lg border border-slate-200 shadow-sm">
                                <p className="text-[11px] font-bold text-slate-400 uppercase mb-1">{v.label}</p>
                                <p className="text-base font-bold text-slate-800">{v.value || '--'} <span className="text-[10px] text-slate-400 font-normal">{v.unit}</span></p>
                            </div>
                        ))}
                    </div>
                </div>

                {/* Section 4: Symptoms (same section chrome as Health Vitals) */}
                <div className="p-6 border-b border-slate-100 bg-slate-50/30">
                    <h3 className="text-lg font-bold text-slate-800 mb-4 border-l-4 border-[#1a6b8a] pl-3">Symptoms</h3>
                    <p className="text-sm font-medium text-slate-800 leading-relaxed">
                        {data.symptoms?.trim() ? data.symptoms : 'Not provided.'}
                    </p>
                </div>

                {/* Section 5: Documents (same section chrome as Health Vitals / Symptoms) */}
                <div className="p-6 bg-slate-50/30">
                    <h3 className="text-lg font-bold text-slate-800 mb-4 border-l-4 border-[#1a6b8a] pl-3">Uploaded Documents</h3>
                    <div className="flex flex-wrap gap-2">
                        {Object.keys(data.documents || {}).length > 0 ? (
                            Object.entries(data.documents).map(([key, file]) => (
                                <div key={key} className="flex items-center gap-2 bg-white px-3 py-1.5 rounded-lg border border-slate-200 text-xs font-bold text-slate-600 shadow-sm">
                                    <FileText size={14} className="text-slate-400" />
                                    {file.name}
                                </div>
                            ))
                        ) : (
                            <p className="text-sm font-medium text-slate-800 leading-relaxed">No documents attached.</p>
                        )}
                    </div>
                </div>
            </div>
        </div>
    </StepCard>
);

export default AddPatientPage;
