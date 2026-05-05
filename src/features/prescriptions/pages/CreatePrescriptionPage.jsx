import React, { useState, useEffect } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { 
    ArrowLeft, Plus, Trash2, FileText, User, 
    Calendar, Clipboard, Activity, Save, Printer,
    ChevronRight, Info, AlertCircle, CheckCircle2
} from 'lucide-react';
import { getPatientById } from '../../patients/mockPatientStore';
import { addPrescription } from '../mockPrescriptionStore';
import { addFollowUp, updateFollowUp } from '../../follow-ups/mockFollowUpStore';

const CreatePrescriptionPage = () => {
    const navigate = useNavigate();
    const location = useLocation();
    const { patientId, appointmentId, followUpId } = location.state || {};

    const [selectedPatient, setSelectedPatient] = useState(null);
    const [diagnosis, setDiagnosis] = useState('');
    const [medicines, setMedicines] = useState([{ name: '', dose: '', duration: '', instruction: '' }]);
    const [tests, setTests] = useState(['']);
    const [advice, setAdvice] = useState('');
    const [followUpDate, setFollowUpDate] = useState('');
    const [showPreview, setShowPreview] = useState(false);
    const [isSaving, setIsSaving] = useState(false);

    useEffect(() => {
        if (patientId) {
            const patient = getPatientById(patientId);
            if (patient) setSelectedPatient(patient);
        }
    }, [patientId]);

    const addMedicineRow = () => {
        setMedicines([...medicines, { name: '', dose: '', duration: '', instruction: '' }]);
    };

    const removeMedicineRow = (index) => {
        if (medicines.length > 1) {
            const newMedicines = [...medicines];
            newMedicines.splice(index, 1);
            setMedicines(newMedicines);
        }
    };

    const updateMedicine = (index, field, value) => {
        const newMedicines = [...medicines];
        newMedicines[index][field] = value;
        setMedicines(newMedicines);
    };

    const addTestField = () => setTests([...tests, '']);
    const removeTestField = (index) => {
        if (tests.length > 1) {
            const newTests = [...tests];
            newTests.splice(index, 1);
            setTests(newTests);
        }
    };
    const updateTest = (index, value) => {
        const newTests = [...tests];
        newTests[index] = value;
        setTests(newTests);
    };

    const handleSave = () => {
        if (!selectedPatient) {
            alert("Please select a patient");
            return;
        }
        setIsSaving(true);
        
        const prescriptionData = {
            patientId: selectedPatient.id,
            patientName: selectedPatient.name,
            doctorId: 'DR-001', // Mock Current Doctor
            doctorName: 'Dr. Rahul Mehta',
            appointmentId: appointmentId || '',
            diagnosis,
            medicines: medicines.filter(m => m.name),
            tests: tests.filter(t => t),
            advice,
            followUpDate
        };

        // Save Prescription
        addPrescription(prescriptionData);

        // Follow-up appointment completes only after prescription is saved.
        if (followUpId) {
            updateFollowUp(followUpId, { status: 'Completed' });
        }

        // If follow-up date set, also create a follow-up record
        if (followUpDate) {
            addFollowUp({
                patientId: selectedPatient.id,
                patientName: selectedPatient.name,
                doctorId: 'DR-001',
                doctorName: 'Dr. Rahul Mehta',
                lastVisitDate: new Date().toISOString().split('T')[0],
                followUpDate,
                time: '10:00 AM', // Default
                reason: 'Routine Follow-up',
                notes: 'Created via Prescription',
                status: 'Scheduled'
            });
        }

        setTimeout(() => {
            setIsSaving(false);
            navigate('/pharma/prescriptions');
        }, 1000);
    };

    return (
        <div className="min-h-screen bg-[#F8FAFC]">
            
            <header className="h-16 bg-white border-b border-[#E2E8F0] px-6 flex items-center justify-between sticky top-0 z-20">
                    <div className="flex items-center gap-4">
                        <button onClick={() => navigate(-1)} className="text-[#64748B] hover:text-brand-start transition-colors">
                            <ArrowLeft size={18} />
                        </button>
                        <div className="h-6 w-[1px] bg-slate-200"></div>
                        <h1 className="text-xl font-black text-[#1E293B] tracking-tight">Write Prescription</h1>
                    </div>
                    <div className="flex items-center gap-3">
                        <button 
                            onClick={() => setShowPreview(true)}
                            className="bg-slate-100 hover:bg-slate-200 text-slate-700 py-2 px-6 rounded-xl font-black text-xs uppercase tracking-widest transition-all"
                        >
                            Preview
                        </button>
                        <button 
                            onClick={handleSave}
                            disabled={isSaving}
                            className="btn-brand text-white py-2 px-6 rounded-xl font-black text-xs uppercase tracking-widest flex items-center gap-2 shadow-lg shadow-brand-start/20 disabled:opacity-50"
                        >
                            <Save size={14} /> {isSaving ? 'Saving...' : 'Finalize & Save'}
                        </button>
                    </div>
                </header>

                <div className="max-w-[1200px] mx-auto py-8 px-6 pb-20">
                    
                    <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
                        
                        {/* Left Side: Form */}
                        <div className="lg:col-span-2 space-y-8">
                            
                            {/* Patient Info Card */}
                            <div className="bg-white rounded-[32px] border border-[#E2E8F0] shadow-sm p-8">
                                <div className="flex items-center justify-between mb-6">
                                    <h2 className="text-lg font-black text-[#1E293B] tracking-tight flex items-center gap-2">
                                        <User size={20} className="text-brand-start" /> Patient Selection
                                    </h2>
                                    {!patientId && (
                                        <button className="text-[10px] font-black uppercase tracking-widest text-[#94A3B8] hover:text-brand-start transition-colors">Select From List</button>
                                    )}
                                </div>
                                
                                {selectedPatient ? (
                                    <div className="flex items-center justify-between bg-slate-50 p-6 rounded-2xl border border-slate-100">
                                        <div className="flex items-center gap-4">
                                            <div className="w-14 h-14 rounded-2xl bg-white border border-slate-200 flex items-center justify-center font-black text-xl text-brand-start shadow-sm">
                                                {selectedPatient.name.substring(0, 2).toUpperCase()}
                                            </div>
                                            <div>
                                                <p className="font-black text-[#1E293B] text-lg">{selectedPatient.name}</p>
                                                <p className="text-xs font-bold text-[#64748B]">
                                                    ID: {selectedPatient.id} • {selectedPatient.age} Yrs • {selectedPatient.gender}
                                                </p>
                                            </div>
                                        </div>
                                        <div className="text-right">
                                            <p className="text-[10px] font-black uppercase tracking-widest text-[#94A3B8] mb-1">Current Vitals</p>
                                            <div className="flex items-center gap-3">
                                                <span className="text-xs font-black text-[#1E293B]">BP: {selectedPatient.vitals?.bp}</span>
                                                <span className="text-xs font-black text-[#1E293B]">Temp: {selectedPatient.vitals?.fever}°F</span>
                                            </div>
                                        </div>
                                    </div>
                                ) : (
                                    <div className="p-8 border-2 border-dashed border-slate-200 rounded-2xl text-center">
                                        <AlertCircle className="mx-auto text-[#CBD5E1] mb-2" size={24} />
                                        <p className="text-sm font-bold text-[#64748B]">No patient selected. Please select a patient first.</p>
                                    </div>
                                )}
                            </div>

                            {/* Diagnosis & Medicine Section */}
                            <div className="bg-white rounded-[32px] border border-[#E2E8F0] shadow-sm overflow-hidden">
                                <div className="bg-slate-50 p-8 border-b border-slate-100 relative overflow-hidden">
                                    <div className="absolute top-0 right-0 p-10 opacity-[0.03] rotate-12">
                                        <Clipboard size={120} />
                                    </div>
                                    <div className="relative z-10">
                                        <h2 className="text-lg font-black text-[#1E293B] mb-2 tracking-tight">Diagnosis & Medications</h2>
                                        <p className="text-xs font-medium text-[#64748B]">Enter clear diagnosis followed by medicine details.</p>
                                    </div>
                                </div>
                                
                                <div className="p-8 space-y-8">
                                    {/* Diagnosis */}
                                    <div>
                                        <label className="text-[10px] font-black uppercase tracking-widest text-[#94A3B8] mb-3 block">Primary Diagnosis / Chief Complaint</label>
                                        <textarea 
                                            value={diagnosis}
                                            onChange={(e) => setDiagnosis(e.target.value)}
                                            placeholder="E.g. Acute Respiratory Infection with Fever..."
                                            className="w-full bg-[#F1F5F9] border border-transparent rounded-2xl p-5 outline-none font-bold text-sm min-h-[100px] focus:bg-white focus:border-brand-start/20 focus:ring-4 focus:ring-brand-start/5 transition-all"
                                        />
                                    </div>

                                    {/* Medicines Header */}
                                    <div>
                                        <div className="flex items-center justify-between mb-4">
                                            <label className="text-[10px] font-black uppercase tracking-widest text-[#94A3B8]">Medicines (Rx)</label>
                                            <button 
                                                onClick={addMedicineRow}
                                                className="text-xs font-black text-brand-start flex items-center gap-1.5 hover:underline"
                                            >
                                                <Plus size={14} /> Add Medicine
                                            </button>
                                        </div>

                                        <div className="space-y-4">
                                            {medicines.map((med, index) => (
                                                <div key={index} className="grid grid-cols-1 md:grid-cols-12 gap-3 bg-slate-50/50 p-4 rounded-2xl border border-slate-100 items-end group">
                                                    <div className="md:col-span-4">
                                                        <label className="text-[9px] font-black uppercase text-[#94A3B8] mb-1.5 block">Medicine Name</label>
                                                        <input 
                                                            type="text"
                                                            value={med.name}
                                                            onChange={(e) => updateMedicine(index, 'name', e.target.value)}
                                                            placeholder="E.g. Paracetamol"
                                                            className="w-full bg-white border border-slate-200 rounded-xl px-4 py-2.5 outline-none text-sm font-bold focus:border-brand-start transition-all"
                                                        />
                                                    </div>
                                                    <div className="md:col-span-2">
                                                        <label className="text-[9px] font-black uppercase text-[#94A3B8] mb-1.5 block">Dosage</label>
                                                        <input 
                                                            type="text"
                                                            value={med.dose}
                                                            onChange={(e) => updateMedicine(index, 'dose', e.target.value)}
                                                            placeholder="1-0-1"
                                                            className="w-full bg-white border border-slate-200 rounded-xl px-4 py-2.5 outline-none text-sm font-bold focus:border-brand-start transition-all"
                                                        />
                                                    </div>
                                                    <div className="md:col-span-2">
                                                        <label className="text-[9px] font-black uppercase text-[#94A3B8] mb-1.5 block">Duration</label>
                                                        <input 
                                                            type="text"
                                                            value={med.duration}
                                                            onChange={(e) => updateMedicine(index, 'duration', e.target.value)}
                                                            placeholder="5 Days"
                                                            className="w-full bg-white border border-slate-200 rounded-xl px-4 py-2.5 outline-none text-sm font-bold focus:border-brand-start transition-all"
                                                        />
                                                    </div>
                                                    <div className="md:col-span-3">
                                                        <label className="text-[9px] font-black uppercase text-[#94A3B8] mb-1.5 block">Instruction</label>
                                                        <input 
                                                            type="text"
                                                            value={med.instruction}
                                                            onChange={(e) => updateMedicine(index, 'instruction', e.target.value)}
                                                            placeholder="After food"
                                                            className="w-full bg-white border border-slate-200 rounded-xl px-4 py-2.5 outline-none text-sm font-bold focus:border-brand-start transition-all"
                                                        />
                                                    </div>
                                                    <div className="md:col-span-1 text-right">
                                                        <button 
                                                            onClick={() => removeMedicineRow(index)}
                                                            className="p-2.5 text-slate-400 hover:text-rose-500 hover:bg-rose-50 rounded-xl transition-all"
                                                        >
                                                            <Trash2 size={18} />
                                                        </button>
                                                    </div>
                                                </div>
                                            ))}
                                        </div>
                                    </div>
                                </div>
                            </div>

                        </div>

                        {/* Right Side: Tests & Additional */}
                        <div className="space-y-8">
                            
                            {/* Tests & Investigations */}
                            <div className="bg-white rounded-[32px] border border-[#E2E8F0] shadow-sm p-8">
                                <h2 className="text-lg font-black text-[#1E293B] mb-6 tracking-tight flex items-center justify-between">
                                    <span>Tests / Lab</span>
                                    <button onClick={addTestField} className="text-brand-start font-black text-xs tracking-widest uppercase hover:underline flex items-center gap-1"><Plus size={12}/> Add</button>
                                </h2>
                                <div className="space-y-3">
                                    {tests.map((test, i) => (
                                        <div key={i} className="flex gap-2">
                                            <input 
                                                value={test}
                                                onChange={(e) => updateTest(i, e.target.value)}
                                                placeholder="CBC, X-Ray..."
                                                className="flex-grow bg-slate-50 border border-transparent rounded-xl px-4 py-2 outline-none font-bold text-xs focus:bg-white focus:border-brand-start/20 transition-all shadow-sm"
                                            />
                                            {tests.length > 1 && (
                                                <button onClick={() => removeTestField(i)} className="text-rose-400"><Trash2 size={16}/></button>
                                            )}
                                        </div>
                                    ))}
                                </div>
                            </div>

                            {/* Advice */}
                            <div className="bg-white rounded-[32px] border border-[#E2E8F0] shadow-sm p-8">
                                <h2 className="text-lg font-black text-[#1E293B] mb-6 tracking-tight">General Advice</h2>
                                <textarea 
                                    value={advice}
                                    onChange={(e) => setAdvice(e.target.value)}
                                    placeholder="Rest, drink plenty of fluids..."
                                    className="w-full bg-[#F1F5F9] border border-transparent rounded-2xl p-5 outline-none font-bold text-xs min-h-[120px] focus:bg-white focus:border-brand-start/20 transition-all shadow-sm"
                                />
                            </div>

                            {/* Follow-up Plan */}
                            <div className="bg-brand-gradient p-8 rounded-[32px] text-white shadow-xl shadow-brand-start/20">
                                <h2 className="text-lg font-black mb-6 tracking-tight">Follow-up Plan</h2>
                                <div>
                                    <label className="text-[10px] font-black uppercase tracking-widest text-white/70 mb-2 block">Set Next Visit Date</label>
                                    <div className="relative">
                                        <input 
                                            type="date"
                                            value={followUpDate}
                                            onChange={(e) => setFollowUpDate(e.target.value)}
                                            className="w-full bg-white/10 border border-white/20 rounded-xl px-4 py-3 outline-none text-sm font-bold text-white placeholder:text-white/40 focus:bg-white/20 transition-all"
                                        />
                                    </div>
                                    <p className="mt-4 text-[10px] font-bold text-white/60 leading-relaxed">
                                        Setting a follow-up date will automatically notify the staff and add this patient to your follow-up list.
                                    </p>
                                </div>
                            </div>

                        </div>

                    </div>
                </div>

                {/* Preview Modal (Simplified) */}
                {showPreview && (
                    <div className="fixed inset-0 z-[100] bg-slate-900/40 backdrop-blur-sm flex items-center justify-center p-6 sm:p-10">
                        <div className="bg-white w-full max-w-4xl max-h-[90vh] rounded-[40px] shadow-2xl flex flex-col overflow-hidden animate-in zoom-in-95 duration-300">
                            <div className="p-8 border-b flex items-center justify-between">
                                <h2 className="text-2xl font-black text-[#1E293B]">Prescription Preview</h2>
                                <button onClick={() => setShowPreview(false)} className="w-10 h-10 bg-slate-50 rounded-full flex items-center justify-center text-slate-400 hover:text-rose-500 transition-colors"><Trash2 size={20}/></button>
                            </div>
                            <div className="flex-grow overflow-y-auto p-12 bg-slate-50/30">
                                <div className="bg-white max-w-2xl mx-auto shadow-sm border border-slate-100 p-12 rounded-lg aspect-[1/1.4]">
                                    {/* Medical Prescription Header */}
                                    <div className="flex justify-between items-start border-b-2 border-brand-start pb-8 mb-8">
                                        <div>
                                            <h3 className="text-2xl font-black text-brand-start">DR. RAHUL MEHTA</h3>
                                            <p className="text-xs font-black uppercase tracking-widest text-slate-500 mt-1">Cardiologist • MD, DM</p>
                                        </div>
                                        <div className="text-right">
                                            <h4 className="text-lg font-black text-slate-800">MEDOHO CLINIC</h4>
                                            <p className="text-[10px] font-bold text-slate-500 mt-1 uppercase tracking-widest">Sector 12, Mumbai, India</p>
                                        </div>
                                    </div>

                                    {/* Prescription Body */}
                                    <div className="space-y-8">
                                        <div className="grid grid-cols-2 gap-8 text-[11px] font-bold text-slate-600">
                                            <p>PATIENT: <span className="text-slate-900 font-black">{selectedPatient?.name}</span></p>
                                            <p className="text-right">DATE: <span className="text-slate-900 font-black">{new Date().toLocaleDateString()}</span></p>
                                            <p>AGE/SEX: <span className="text-slate-900 font-black">{selectedPatient?.age}Y / {selectedPatient?.gender}</span></p>
                                            <p className="text-right">ID: <span className="text-slate-900 font-black">{selectedPatient?.id}</span></p>
                                        </div>

                                        <div className="pt-4">
                                            <p className="text-xs font-black mb-2 text-slate-400 uppercase tracking-[0.2em]">Diagnosis</p>
                                            <p className="font-bold text-slate-800 capitalize leading-relaxed">{diagnosis || 'General Checkup'}</p>
                                        </div>

                                        <div className="pt-4">
                                            <p className="text-xl font-black mb-4 text-brand-start italic">Rx</p>
                                            <table className="w-full text-left">
                                                <thead>
                                                    <tr className="border-b text-[10px] font-black uppercase tracking-widest text-slate-400">
                                                        <th className="pb-2">Medicine</th>
                                                        <th className="pb-2">Dose</th>
                                                        <th className="pb-2">Duration</th>
                                                    </tr>
                                                </thead>
                                                <tbody>
                                                    {medicines.filter(m => m.name).map((m, i) => (
                                                        <tr key={i} className="border-b border-slate-50">
                                                            <td className="py-3 font-black text-slate-800">{m.name} <br/> <span className="text-[10px] text-slate-400 font-bold uppercase tracking-widest">{m.instruction}</span></td>
                                                            <td className="py-3 font-bold text-slate-600">{m.dose}</td>
                                                            <td className="py-3 font-bold text-slate-600">{m.duration}</td>
                                                        </tr>
                                                    ))}
                                                </tbody>
                                            </table>
                                        </div>

                                        {tests.filter(t => t).length > 0 && (
                                            <div className="pt-4">
                                                <p className="text-xs font-black mb-2 text-slate-400 uppercase tracking-[0.2em]">Investigations Suggested</p>
                                                <ul className="list-disc list-inside font-bold text-slate-800 text-sm">
                                                    {tests.filter(t => t).map((t, i) => <li key={i}>{t}</li>)}
                                                </ul>
                                            </div>
                                        )}
                                    </div>
                                    
                                    {/* Mock Signature */}
                                    <div className="mt-20 pt-10 border-t border-dashed flex justify-end">
                                        <div className="text-center w-32">
                                            <div className="h-1 bg-slate-200 mb-2"></div>
                                            <p className="text-[8px] font-black uppercase tracking-widest text-slate-400">Doctor Signature</p>
                                        </div>
                                    </div>
                                </div>
                            </div>
                            <div className="p-8 border-t flex justify-end gap-4">
                                <button onClick={() => setShowPreview(false)} className="px-8 py-3 rounded-2xl bg-slate-100 font-black text-xs uppercase tracking-widest text-[#64748B]">Close</button>
                                <button className="btn-brand px-10 py-3 rounded-2xl font-black text-xs uppercase tracking-widest text-white shadow-lg flex items-center gap-2"><Printer size={16}/> Print Prescription</button>
                            </div>
                        </div>
                    </div>
                )}

        </div>
    );
};

export default CreatePrescriptionPage;
