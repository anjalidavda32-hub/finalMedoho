import React, { useState, useEffect, useMemo } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { 
    ArrowLeft, Calendar, User, Activity, Folder, 
    CheckCircle2, Check, ChevronLeft, ChevronRight,
    Clock, Stethoscope
} from 'lucide-react';
import { getPatientById, updatePatient, normalizeConsultationType } from './mockPatientStore';
import {
    AppointmentStep,
    PatientDetailsStep,
    HealthInfoStep,
    DocumentsStep,
    ConfirmStep,
    DOCTOR_DIRECTORY,
} from './AddPatientPage';

const ReschedulePatientPage = () => {
    const { id } = useParams();
    const navigate = useNavigate();
    const [currentStep, setCurrentStep] = useState(1);
    const [formData, setFormData] = useState(null);
    const [loading, setLoading] = useState(true);
    const [doctorSearch, setDoctorSearch] = useState('');

    const filteredDoctors = useMemo(
        () =>
            DOCTOR_DIRECTORY.filter((d) => {
                const q = (doctorSearch || '').trim().toLowerCase();
                if (!q) return true;
                return (
                    d.name.toLowerCase().includes(q) ||
                    d.specialization.toLowerCase().includes(q) ||
                    d.department.toLowerCase().includes(q)
                );
            }),
        [doctorSearch]
    );

    useEffect(() => {
        const patient = getPatientById(id);
        if (patient) {
            // Merge existing patient data with defaults for Step fields
            setFormData({
                doctorId: '',
                doctorName: '',
                doctorSpeciality: '',
                appointmentDate: '',
                appointmentTime: '10:30 AM',
                consultationType: 'In Person',
                priority: 'Normal',
                name: '',
                age: '',
                gender: 'Male',
                phone: '',
                email: '',
                address: '',
                bloodGroup: '',
                weight: '',
                height: '',
                bp: '',
                sugar: '',
                fever: '',
                symptoms: '',
                department: 'General Medicine',
                documents: {},
                ...patient,
                doctorSpeciality: patient.doctorSpeciality || patient.doctorSpecialization || '',
            });
            setDoctorSearch(patient.doctorName || '');
        }
        setLoading(false);
    }, [id]);

    const steps = [
        { id: 1, label: 'RESCHEDULE', icon: <Calendar size={14} /> },
        { id: 2, label: 'PATIENT DETAILS', icon: <User size={14} /> },
        { id: 3, label: 'HEALTH INFO', icon: <Activity size={14} /> },
        { id: 4, label: 'DOCUMENTS', icon: <Folder size={14} /> },
        { id: 5, label: 'CONFIRM', icon: <CheckCircle2 size={14} /> }
    ];

    const updateData = (field, value) => {
        setFormData(prev => ({ ...prev, [field]: value }));
    };

    const handleNext = () => {
        if (currentStep < 5) setCurrentStep(currentStep + 1);
    };

    const handleBack = () => {
        if (currentStep > 1) setCurrentStep(currentStep - 1);
        else navigate('/patients');
    };

    const handleSave = () => {
        const prev = getPatientById(id);
        const currentVisits =
            typeof prev?.visitCount === 'number' && prev.visitCount >= 1 ? prev.visitCount : 1;
        updatePatient(id, {
            ...formData,
            consultationType: normalizeConsultationType(formData?.consultationType),
            doctorSpeciality: formData?.doctorSpeciality || formData?.doctorSpecialization || '',
            // Each completed reschedule counts as one more visit (was stuck at default 1 before).
            visitCount: currentVisits + 1,
        });
        navigate(`/patients/view/${id}`);
    };

    if (loading) {
        return <div className="min-h-screen bg-[#F0F5F9] flex items-center justify-center font-bold text-[#1a6b8a]">Loading patient data...</div>;
    }

    if (!formData) {
        return <div className="min-h-screen bg-[#F0F5F9] flex items-center justify-center font-bold text-rose-500 text-center p-10">Patient not found. <button onClick={() => navigate('/patients')} className="ml-4 underline">Back to list</button></div>;
    }

    return (
        <div className="min-h-screen bg-[#F0F5F9]">
            
            {/* Header */}
            <header className="h-16 bg-white border-b border-[#E2E8F0] px-8 flex items-center justify-between sticky top-0 z-[100]">
                <div className="flex items-center gap-10">
                    <button onClick={() => navigate('/patients')} className="p-2 text-[#64748B] hover:text-[#1E293B]">
                        <ArrowLeft size={18} />
                    </button>
                    <div className="flex items-center gap-4">
                        <h1 className="text-xl font-bold text-[#1E293B]">Reschedule Appointment</h1>
                        <span className="bg-[#E0F2F1] text-[#00897B] px-3 py-1 rounded text-[11px] font-bold tracking-tight uppercase tracking-widest">Step {currentStep} of {steps.length}</span>
                    </div>
                </div>
                <button onClick={() => navigate('/patients')} className="text-[11px] font-bold text-[#64748B] uppercase tracking-widest hover:text-rose-500 transition-colors">
                    Cancel
                </button>
            </header>

            <div className="max-w-[1440px] mx-auto py-10 px-8">
                
                {/* Visual Stepper */}
                <div className="flex items-center justify-center gap-2 mb-12">
                    {steps.map((step, index) => (
                        <React.Fragment key={step.id}>
                            <div className={`flex items-center gap-2.5 px-6 py-2 rounded-full transition-all duration-300 border ${
                                currentStep === step.id 
                                ? 'bg-[#1a6b8a] text-white border-[#1a6b8a] shadow-lg' 
                                : currentStep > step.id 
                                ? 'bg-[#E8F5F3] text-[#2ab5b5] border-[#B2DFDB]' 
                                : 'bg-white text-[#94A3B8] border-[#E2E8F0]'
                            }`}>
                                {currentStep > step.id ? <Check size={14} /> : step.icon}
                                <span className="text-[10px] font-bold uppercase tracking-[0.1em]">{step.label}</span>
                            </div>
                            {index < steps.length - 1 && (
                                <div className={`w-12 h-[2px] rounded-full mx-1 ${currentStep > step.id ? 'bg-[#B2DFDB]' : 'bg-[#E2E8F0]'}`} />
                            )}
                        </React.Fragment>
                    ))}
                </div>

                <div className="grid grid-cols-1 xl:grid-cols-12 gap-10">
                    
                    <div className="xl:col-span-8 flex flex-col min-h-[600px]">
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
                            {currentStep === 5 && <ConfirmStep data={formData} submitAction="register" />}

                            <div className="mt-8 flex items-center justify-between pb-10">
                                <button 
                                    onClick={handleBack}
                                    className={`flex items-center gap-2 px-6 py-3 font-bold text-sm transition-all ${currentStep === 1 ? 'text-[#CBD5E1] cursor-not-allowed' : 'text-[#64748B] hover:text-[#1E293B]'}`}
                                    disabled={currentStep === 1}
                                >
                                    <ChevronLeft size={16} /> Back
                                </button>
                                {currentStep < 5 ? (
                                    <button
                                        type="button"
                                        onClick={handleNext}
                                        className="flex items-center gap-2 px-10 py-3 bg-brand-gradient text-white rounded-lg font-bold text-sm shadow-xl shadow-brand-start/20 hover:scale-[1.02] active:scale-98 transition-all"
                                    >
                                        Next <ChevronRight size={16} />
                                    </button>
                                ) : (
                                    <button
                                        type="button"
                                        onClick={handleSave}
                                        className="flex items-center gap-2 px-10 py-3 bg-brand-gradient text-white rounded-lg font-bold text-sm shadow-xl shadow-brand-start/20 hover:scale-[1.02] active:scale-98 transition-all"
                                    >
                                        <Check size={16} /> Register
                                    </button>
                                )}
                            </div>
                        </div>
                    </div>

                    <div className="xl:col-span-4 space-y-8">
                        {/* Priority Level */}
                        <div className={`w-full py-4 rounded-xl text-center text-[13px] font-bold border transition-all duration-300 shadow-sm ${
                            formData.priority === 'Normal' 
                            ? 'bg-[#E8F5F3] border-[#B2DFDB] text-[#2ab5b5]' 
                            : formData.priority === 'Urgent'
                            ? 'bg-amber-50 border-amber-200 text-amber-600'
                            : 'bg-rose-50 border-rose-100 text-rose-500'
                        }`}>
                            {formData.priority} Priority
                        </div>

                        {/* Patient Profile Summary */}
                        <div className="bg-white rounded-[24px] border border-[#E2E8F0] shadow-sm p-10 animate-in fade-in slide-in-from-top-4">
                            <h3 className="text-[10px] font-bold text-[#94A3B8] uppercase tracking-[0.2em] mb-8">RESCHEDULING FOR</h3>
                            <div className="flex items-center gap-5 mb-8">
                                <div className="w-14 h-14 bg-brand-gradient text-white rounded-xl flex items-center justify-center font-black text-lg shrink-0">
                                    {formData.name.substring(0, 2).toUpperCase()}
                                </div>
                                <div className="overflow-hidden">
                                    <h4 className="font-bold text-[#1E293B] text-lg leading-tight truncate">{formData.name}</h4>
                                    <p className="text-xs font-bold text-[#64748B] uppercase tracking-wide truncate">{formData.id}</p>
                                </div>
                            </div>
                            <div className="space-y-4 pt-8 border-t border-[#F8FAFC]">
                                <div className="flex items-center gap-4 text-xs font-bold text-[#64748B]">
                                    <Calendar size={14} className="text-[#B0BEC5]" />
                                    <span>{formData.appointmentDate || 'Not set'}</span>
                                </div>
                                <div className="flex items-center gap-4 text-xs font-bold text-[#64748B]">
                                    <Clock size={14} className="text-[#B0BEC5]" />
                                    <span>{formData.appointmentTime}</span>
                                </div>
                                <div className="flex items-center gap-4 text-xs font-bold text-[#64748B]">
                                    <Stethoscope size={14} className="text-[#B0BEC5]" />
                                    <span>{formData.doctorName || 'Staff Assigned'}</span>
                                </div>
                            </div>
                        </div>

                        {/* Progress Tracker */}
                        <div className="bg-white rounded-[24px] border border-[#E2E8F0] shadow-sm p-10 font-bold uppercase tracking-[0.1em]">
                            <h3 className="text-[10px] font-bold text-[#94A3B8] uppercase tracking-[0.2em] mb-10">PROGRESS</h3>
                            <div className="space-y-8">
                                {steps.map((step) => (
                                    <div key={step.id} className="flex items-center gap-5">
                                        <div className={`w-5 h-5 rounded-full flex items-center justify-center transition-all ${
                                            currentStep === step.id 
                                            ? 'bg-transparent border-2 border-[#1a6b8a]' 
                                            : currentStep > step.id 
                                            ? 'bg-[#2ab5b5] text-white shadow-sm' 
                                            : 'bg-white border-2 border-[#ECEFF1]'
                                        }`}>
                                            {currentStep > step.id && <Check size={12} />}
                                            {currentStep === step.id && <div className="w-1.5 h-1.5 bg-[#1a6b8a] rounded-full" />}
                                        </div>
                                        <span className={`text-[10px] font-bold uppercase transition-colors tracking-widest ${
                                            currentStep >= step.id ? 'text-[#1a6b8a]' : 'text-[#B0BEC5]'
                                        }`}>
                                            {step.label}
                                        </span>
                                    </div>
                                ))}
                            </div>
                        </div>

                    </div>
                </div>
            </div>
        </div>
    );
};

export default ReschedulePatientPage;
