import React, { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { ArrowLeft, Folder, Pill, Receipt, RefreshCcw, CalendarClock, Plus, Upload, Camera, FileText, X, Trash2, Eye } from 'lucide-react';
import { getPatientById } from './mockPatientStore';
import { getPrescriptionsByPatientId, addPrescription } from '../prescriptions/mockPrescriptionStore';

const PatientQuickActionsPage = () => {
    const { id } = useParams();
    const navigate = useNavigate();
    const [patient, setPatient] = useState(null);
    const [activeTab, setActiveTab] = useState('Documents');

    // Documents State
    const [reports, setReports] = useState([
        { id: 1, name: 'Initial Blood Test', date: '2023-10-12', fileName: 'blood_test.pdf' }
    ]);
    const [isAddReportModalOpen, setIsAddReportModalOpen] = useState(false);
    const [newReport, setNewReport] = useState({ name: '', date: new Date().toISOString().split('T')[0], file: null });

    const handleAddReport = (e) => {
        e.preventDefault();
        if (!newReport.name || !newReport.date || !newReport.file) {
            alert("Please fill all fields and upload a file.");
            return;
        }
        const reportData = {
            id: Date.now(),
            name: newReport.name,
            date: newReport.date,
            fileName: newReport.file.name
        };
        setReports([reportData, ...reports]);
        setNewReport({ name: '', date: new Date().toISOString().split('T')[0], file: null });
        setIsAddReportModalOpen(false);
    };

    // Prescriptions State
    const [prescriptions, setPrescriptions] = useState([]);
    const [isAddPrescriptionOpen, setIsAddPrescriptionOpen] = useState(false);
    const [viewPrescription, setViewPrescription] = useState(null);
    const [newPrescriptionForm, setNewPrescriptionForm] = useState({
        doctorName: '',
        date: new Date().toISOString().split('T')[0],
        diagnosis: '',
        medicines: [{ name: '', dosage: '', frequency: '', duration: '', instructions: '' }],
        notes: '',
        followUpDate: ''
    });

    const handleAddMedicine = () => {
        setNewPrescriptionForm({
            ...newPrescriptionForm,
            medicines: [...newPrescriptionForm.medicines, { name: '', dosage: '', frequency: '', duration: '', instructions: '' }]
        });
    };

    const handleRemoveMedicine = (index) => {
        const updated = newPrescriptionForm.medicines.filter((_, i) => i !== index);
        setNewPrescriptionForm({ ...newPrescriptionForm, medicines: updated });
    };

    const handleMedicineChange = (index, field, value) => {
        const updated = [...newPrescriptionForm.medicines];
        updated[index][field] = value;
        setNewPrescriptionForm({ ...newPrescriptionForm, medicines: updated });
    };

    const handleSavePrescription = (e) => {
        e.preventDefault();
        
        // Map medicines to fit the main prescription store
        const mappedMedicines = newPrescriptionForm.medicines.map(m => ({
            name: m.name,
            dosage: m.dosage, // storing local field
            frequency: m.frequency, // storing local field
            dose: `${m.dosage} - ${m.frequency}`, // mapping for store compatibility
            duration: m.duration,
            instructions: m.instructions, // storing local field
            instruction: m.instructions // mapping for store compatibility
        }));

        const dataToSave = {
            patientId: patient.id,
            patientName: patient.name,
            doctorName: newPrescriptionForm.doctorName,
            diagnosis: newPrescriptionForm.diagnosis,
            medicines: mappedMedicines,
            notes: newPrescriptionForm.notes, // local
            advice: newPrescriptionForm.notes, // store
            followUpDate: newPrescriptionForm.followUpDate
        };

        const savedData = addPrescription(dataToSave);
        setPrescriptions([savedData, ...prescriptions]);
        
        setNewPrescriptionForm({
            doctorName: '',
            date: new Date().toISOString().split('T')[0],
            diagnosis: '',
            medicines: [{ name: '', dosage: '', frequency: '', duration: '', instructions: '' }],
            notes: '',
            followUpDate: ''
        });
        setIsAddPrescriptionOpen(false);
    };

    useEffect(() => {
        const data = getPatientById(id);
        if (data) {
            setPatient(data);
        }
        
        const ptPrescriptions = getPrescriptionsByPatientId(id);
        setPrescriptions(ptPrescriptions || []);
    }, [id]);

    if (!patient) return <div className="min-h-screen bg-[#F8FAFC] flex items-center justify-center font-bold text-slate-500">Loading patient...</div>;

    const tabs = [
        { id: 'Documents', icon: <Folder size={18} />, label: 'Documents' },
        { id: 'Prescriptions', icon: <Pill size={18} />, label: 'Prescriptions' },
        { id: 'Bills', icon: <Receipt size={18} />, label: 'Bills' },
        { id: 'Referrals', icon: <RefreshCcw size={18} />, label: 'Referrals' },
        { id: 'Follow-ups', icon: <CalendarClock size={18} />, label: 'Follow-ups' }
    ];

    return (
        <div className="min-h-screen bg-[#F8FAFC]">
            
            <header className="h-20 bg-white border-b border-[#E2E8F0] px-8 flex items-center gap-4 sticky top-0 z-20">
                <button 
                    onClick={() => navigate(`/patients/view/${id}`)} 
                    className="text-[#64748B] hover:text-brand-start transition-colors flex items-center gap-2 font-bold text-sm"
                >
                    <ArrowLeft size={18} /> Back to Profile
                </button>
                <div className="h-6 w-[1px] bg-slate-200"></div>
                <div>
                    <h1 className="text-xl font-black text-[#1E293B] tracking-tight">Quick Actions</h1>
                    <p className="text-[10px] font-black text-[#64748B] uppercase tracking-widest">{patient.name} • {patient.id}</p>
                </div>
            </header>

            <div className="max-w-[1200px] mx-auto py-10 px-6">
                
                {/* Static Buttons (Tabs) */}
                <div className="bg-white p-4 rounded-2xl border border-[#E2E8F0] shadow-sm mb-8 flex flex-wrap gap-2 sticky top-[104px] z-10 w-full overflow-x-auto">
                    {tabs.map(tab => (
                        <button
                            key={tab.id}
                            onClick={() => setActiveTab(tab.id)}
                            className={`flex-1 min-w-[140px] flex items-center justify-center gap-2 py-3 px-4 rounded-xl font-black text-sm tracking-wide transition-all ${
                                activeTab === tab.id 
                                    ? 'bg-brand-start text-white shadow-lg shadow-brand-start/20' 
                                    : 'bg-slate-50 text-[#64748B] border border-[#E2E8F0] hover:bg-slate-100 hover:text-[#1E293B]'
                            }`}
                        >
                            {tab.icon} {tab.label}
                        </button>
                    ))}
                </div>

                {/* Dynamic Content Container */}
                <div className="bg-white rounded-[32px] border border-[#E2E8F0] shadow-sm p-10 min-h-[400px] flex items-center justify-center fade-in">
                    {activeTab === 'Documents' ? (
                        <div className="w-full h-full self-start">
                            <div className="flex items-center justify-between mb-8">
                                <div>
                                    <h2 className="text-2xl font-black text-[#1E293B] tracking-tight">Patient Documents</h2>
                                    <p className="text-[#64748B] font-medium text-sm">Manage all medical reports and files</p>
                                </div>
                                <button 
                                    onClick={() => setIsAddReportModalOpen(true)}
                                    className="bg-brand-start text-white px-5 py-2.5 rounded-xl font-bold text-sm tracking-wide flex items-center gap-2 hover:bg-brand-start/90 shadow-lg shadow-brand-start/20 transition-all active:scale-95"
                                >
                                    <Plus size={16} /> Add Report
                                </button>
                            </div>

                            {reports.length === 0 ? (
                                <div className="text-center max-w-md mx-auto py-12">
                                    <div className="w-20 h-20 bg-slate-50 rounded-3xl mx-auto flex items-center justify-center text-brand-start mb-6 border-[3px] border-white ring-1 ring-slate-100 shadow-inner">
                                        <Folder size={32} />
                                    </div>
                                    <h2 className="text-xl font-black text-[#1E293B] mb-2 tracking-tight">No documents found</h2>
                                    <p className="text-[#64748B] leading-relaxed text-sm font-medium">
                                        Added reports will appear here. Click the button above to add a new document or capture one using your camera.
                                    </p>
                                </div>
                            ) : (
                                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                                    {reports.map(report => (
                                        <div key={report.id} className="bg-white border border-[#E2E8F0] rounded-2xl p-5 hover:border-brand-start/40 hover:shadow-md transition-all group">
                                            <div className="w-12 h-12 bg-blue-50 text-blue-500 rounded-xl flex items-center justify-center mb-4 group-hover:scale-110 transition-transform">
                                                <FileText size={20} />
                                            </div>
                                            <h3 className="font-black text-[#1E293B] text-lg mb-1 truncate">{report.name}</h3>
                                            <div className="flex items-center justify-between mt-4">
                                                <span className="text-xs font-bold text-[#64748B] bg-slate-100 px-3 py-1 rounded-md">{report.date}</span>
                                                <span className="text-[10px] text-[#94A3B8] font-bold truncate max-w-[100px]">{report.fileName}</span>
                                            </div>
                                        </div>
                                    ))}
                                </div>
                            )}
                        </div>
                    ) : activeTab === 'Prescriptions' ? (
                        <div className="w-full h-full self-start">
                            <div className="flex items-center justify-between mb-8">
                                <div>
                                    <h2 className="text-2xl font-black text-[#1E293B] tracking-tight">Prescriptions</h2>
                                    <p className="text-[#64748B] font-medium text-sm">View or issue new prescriptions</p>
                                </div>
                                <button 
                                    onClick={() => setIsAddPrescriptionOpen(true)}
                                    className="bg-brand-start text-white px-5 py-2.5 rounded-xl font-bold text-sm tracking-wide flex items-center gap-2 hover:bg-brand-start/90 shadow-lg shadow-brand-start/20 transition-all active:scale-95"
                                >
                                    <Plus size={16} /> Add Prescription
                                </button>
                            </div>

                            {prescriptions.length === 0 ? (
                                <div className="text-center max-w-md mx-auto py-12">
                                    <div className="w-20 h-20 bg-slate-50 rounded-3xl mx-auto flex items-center justify-center text-brand-start mb-6 border-[3px] border-white ring-1 ring-slate-100 shadow-inner">
                                        <Pill size={32} />
                                    </div>
                                    <h2 className="text-xl font-black text-[#1E293B] mb-2 tracking-tight">No prescriptions found</h2>
                                    <p className="text-[#64748B] leading-relaxed text-sm font-medium">
                                        Added prescriptions will appear here. Click the button above to issue a new one.
                                    </p>
                                </div>
                            ) : (
                                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                                    {prescriptions.map(presc => (
                                        <div key={presc.id} className="bg-white border border-[#E2E8F0] rounded-2xl p-6 hover:border-brand-start/40 hover:shadow-md transition-all group relative">
                                            <div className="flex justify-between items-start mb-4">
                                                <div className="flex items-center gap-3">
                                                    <div className="w-10 h-10 bg-indigo-50 text-indigo-500 rounded-xl flex items-center justify-center shrink-0">
                                                        <Pill size={20} />
                                                    </div>
                                                    <div>
                                                        <h3 className="font-black text-[#1E293B]">{presc.diagnosis || "General Prescription"}</h3>
                                                        <p className="text-xs font-bold text-[#64748B]">{presc.date} • {presc.doctorName}</p>
                                                    </div>
                                                </div>
                                                <button 
                                                    onClick={() => setViewPrescription(presc)}
                                                    className="w-8 h-8 rounded-lg bg-slate-50 text-slate-400 flex items-center justify-center hover:bg-brand-start hover:text-white transition-colors"
                                                >
                                                    <Eye size={16} />
                                                </button>
                                            </div>
                                            <div className="pt-4 border-t border-slate-100">
                                                <p className="text-sm font-medium text-[#475569]">{presc.medicines.length} Medicine(s) prescribed</p>
                                            </div>
                                        </div>
                                    ))}
                                </div>
                            )}
                        </div>
                    ) : (
                        <div className="text-center max-w-md">
                            <div className="w-20 h-20 bg-slate-50 rounded-3xl mx-auto flex items-center justify-center text-brand-start mb-6 border-[3px] border-white ring-1 ring-slate-100 shadow-inner">
                                {tabs.find(t => t.id === activeTab)?.icon}
                            </div>
                            <h2 className="text-2xl font-black text-[#1E293B] mb-2 tracking-tight">
                                {activeTab} for {patient.name}
                            </h2>
                            <p className="text-[#64748B] leading-relaxed text-sm font-medium">
                                No {activeTab.toLowerCase()} records are currently available for this patient. Generated content will systematically populate here.
                            </p>
                        </div>
                    )}
                </div>

            </div>

            {/* Add Report Modal */}
            {isAddReportModalOpen && (
                <div className="fixed inset-0 bg-slate-900/40 z-[100] flex items-center justify-center p-4 backdrop-blur-sm animate-in fade-in">
                    <div className="bg-white rounded-[28px] w-full max-w-lg border border-[#E2E8F0] shadow-2xl overflow-hidden animate-in zoom-in-95 duration-200">
                        <div className="flex items-center justify-between p-6 border-b border-slate-100 bg-slate-50">
                            <h3 className="text-xl font-black text-[#1E293B]">Add New Report</h3>
                            <button 
                                onClick={() => setIsAddReportModalOpen(false)} 
                                className="w-8 h-8 bg-white border border-[#E2E8F0] rounded-xl flex items-center justify-center text-slate-400 hover:text-rose-500 hover:border-rose-200 transition-colors"
                            >
                                <X size={16} />
                            </button>
                        </div>
                        <form onSubmit={handleAddReport} className="p-8">
                            <div className="mb-5">
                                <label className="block text-[11px] font-black text-[#94A3B8] uppercase tracking-widest mb-2 ml-1">Report Name *</label>
                                <input 
                                    type="text" 
                                    required
                                    value={newReport.name}
                                    onChange={(e) => setNewReport({...newReport, name: e.target.value})}
                                    placeholder="e.g. Blood Test Results"
                                    className="w-full px-5 py-3.5 rounded-2xl border border-[#E2E8F0] focus:border-brand-start outline-none transition-all placeholder:text-[#CBD5E1] bg-[#F8FAFC]/50 hover:bg-white"
                                />
                            </div>
                            <div className="mb-8">
                                <label className="block text-[11px] font-black text-[#94A3B8] uppercase tracking-widest mb-2 ml-1">Report Date *</label>
                                <input 
                                    type="date" 
                                    required
                                    value={newReport.date}
                                    onChange={(e) => setNewReport({...newReport, date: e.target.value})}
                                    className="w-full px-5 py-3.5 rounded-2xl border border-[#E2E8F0] focus:border-brand-start outline-none transition-all bg-[#F8FAFC]/50 hover:bg-white text-[#1E293B] font-medium"
                                />
                            </div>

                            <div className="mb-8">
                                <label className="block text-[11px] font-black text-[#94A3B8] uppercase tracking-widest mb-3 ml-1">Upload File *</label>
                                
                                {newReport.file ? (
                                    <div className="bg-emerald-50 border border-emerald-200 rounded-2xl p-4 flex items-center justify-between">
                                        <div className="flex items-center gap-3 overflow-hidden">
                                            <div className="w-10 h-10 bg-emerald-100 text-emerald-600 rounded-xl flex items-center justify-center shrink-0">
                                                <FileText size={18} />
                                            </div>
                                            <div className="truncate">
                                                <p className="text-sm font-bold text-emerald-800 truncate">{newReport.file.name || 'Captured Photo'}</p>
                                                <p className="text-[10px] font-black text-emerald-600/70 uppercase tracking-widest mt-0.5">Ready to upload</p>
                                            </div>
                                        </div>
                                        <button 
                                            type="button" 
                                            onClick={() => setNewReport({...newReport, file: null})}
                                            className="text-emerald-600 hover:text-emerald-800 p-2 border border-emerald-200 rounded-lg hover:bg-emerald-100 transition-colors"
                                        >
                                            <X size={16} />
                                        </button>
                                    </div>
                                ) : (
                                    <div className="grid grid-cols-2 gap-4">
                                        <label className="border-2 border-dashed border-[#E2E8F0] hover:border-brand-start bg-slate-50 hover:bg-brand-start/5 rounded-2xl p-6 flex flex-col items-center justify-center cursor-pointer transition-all group">
                                            <div className="w-10 h-10 bg-white rounded-xl shadow-sm text-[#94A3B8] group-hover:text-brand-start flex items-center justify-center mb-3 transition-colors">
                                                <Upload size={18} />
                                            </div>
                                            <span className="text-xs font-bold text-[#64748B] group-hover:text-brand-start">Browse Files</span>
                                            <input 
                                                type="file" 
                                                className="hidden" 
                                                onChange={(e) => {
                                                    if(e.target.files[0]) {
                                                        setNewReport({...newReport, file: e.target.files[0]});
                                                    }
                                                }}
                                            />
                                        </label>
                                        <label className="border-2 border-dashed border-[#E2E8F0] hover:border-brand-start bg-slate-50 hover:bg-brand-start/5 rounded-2xl p-6 flex flex-col items-center justify-center cursor-pointer transition-all group">
                                            <div className="w-10 h-10 bg-white rounded-xl shadow-sm text-[#94A3B8] group-hover:text-brand-start flex items-center justify-center mb-3 transition-colors">
                                                <Camera size={18} />
                                            </div>
                                            <span className="text-xs font-bold text-[#64748B] group-hover:text-brand-start">Use Camera</span>
                                            <input 
                                                type="file" 
                                                accept="image/*" 
                                                capture="environment"
                                                className="hidden" 
                                                onChange={(e) => {
                                                    if(e.target.files[0]) {
                                                        let f = e.target.files[0];
                                                        if (!f.name || f.name === 'image.jpg') {
                                                            const newFile = new File([f], "camera_capture.jpg", { type: f.type });
                                                            setNewReport({...newReport, file: newFile});
                                                        } else {
                                                            setNewReport({...newReport, file: f});
                                                        }
                                                    }
                                                }}
                                            />
                                        </label>
                                    </div>
                                )}
                            </div>

                            <button 
                                type="submit" 
                                className="w-full bg-brand-start text-white py-4 rounded-xl font-black text-sm tracking-widest uppercase shadow-lg shadow-brand-start/20 hover:scale-[1.02] active:scale-95 transition-all"
                            >
                                Save Report
                            </button>
                        </form>
                    </div>
                </div>
            )}

            {/* Add Prescription Form Modal */}
            {isAddPrescriptionOpen && (
                <div className="fixed inset-0 bg-slate-900/40 z-[100] flex items-center justify-center p-4 backdrop-blur-sm animate-in fade-in overflow-y-auto">
                    <div className="bg-white rounded-[28px] w-full max-w-4xl border border-[#E2E8F0] shadow-2xl overflow-hidden my-8">
                        <div className="flex items-center justify-between p-6 border-b border-slate-100 bg-slate-50 sticky top-0 z-10">
                            <div>
                                <h3 className="text-xl font-black text-[#1E293B]">Issue Prescription</h3>
                                <p className="text-xs font-bold text-[#64748B] uppercase tracking-widest mt-1">Patient: {patient?.name}</p>
                            </div>
                            <button 
                                onClick={() => setIsAddPrescriptionOpen(false)} 
                                className="w-8 h-8 bg-white border border-[#E2E8F0] rounded-xl flex items-center justify-center text-slate-400 hover:text-rose-500 hover:border-rose-200 transition-colors"
                            >
                                <X size={16} />
                            </button>
                        </div>
                        <form onSubmit={handleSavePrescription} className="p-8">
                            
                            <h4 className="text-sm font-black text-brand-start mb-4 uppercase tracking-widest border-b border-slate-100 pb-2">Basic Information</h4>
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-5 mb-8">
                                <div>
                                    <label className="block text-[11px] font-black text-[#94A3B8] uppercase tracking-widest mb-2 ml-1">Doctor Name *</label>
                                    <input type="text" required value={newPrescriptionForm.doctorName} onChange={(e) => setNewPrescriptionForm({...newPrescriptionForm, doctorName: e.target.value})} placeholder="e.g. Dr. Sarah Smith" className="w-full px-5 py-3 rounded-xl border border-[#E2E8F0] focus:border-brand-start outline-none transition-all bg-[#F8FAFC]/50 hover:bg-white" />
                                </div>
                                <div>
                                    <label className="block text-[11px] font-black text-[#94A3B8] uppercase tracking-widest mb-2 ml-1">Date *</label>
                                    <input type="date" required value={newPrescriptionForm.date} onChange={(e) => setNewPrescriptionForm({...newPrescriptionForm, date: e.target.value})} className="w-full px-5 py-3 rounded-xl border border-[#E2E8F0] focus:border-brand-start outline-none transition-all bg-[#F8FAFC]/50 hover:bg-white text-[#1E293B] font-medium" />
                                </div>
                                <div className="md:col-span-2">
                                    <label className="block text-[11px] font-black text-[#94A3B8] uppercase tracking-widest mb-2 ml-1">Diagnosis / Symptoms *</label>
                                    <input type="text" required value={newPrescriptionForm.diagnosis} onChange={(e) => setNewPrescriptionForm({...newPrescriptionForm, diagnosis: e.target.value})} placeholder="e.g. Viral Fever with mild cough" className="w-full px-5 py-3 rounded-xl border border-[#E2E8F0] focus:border-brand-start outline-none transition-all bg-[#F8FAFC]/50 hover:bg-white" />
                                </div>
                            </div>

                            <div className="flex items-center justify-between mb-4 border-b border-slate-100 pb-2">
                                <h4 className="text-sm font-black text-brand-start uppercase tracking-widest">Medication Details</h4>
                                <button type="button" onClick={handleAddMedicine} className="text-xs font-bold text-brand-start flex items-center gap-1 hover:underline">
                                    <Plus size={14} /> Add Medicine
                                </button>
                            </div>
                            
                            <div className="space-y-4 mb-8">
                                {newPrescriptionForm.medicines.map((med, idx) => (
                                    <div key={idx} className="bg-slate-50 border border-slate-200 rounded-2xl p-4 relative group">
                                        {newPrescriptionForm.medicines.length > 1 && (
                                            <button type="button" onClick={() => handleRemoveMedicine(idx)} className="absolute -top-3 -right-3 w-7 h-7 bg-white shadow-sm border border-slate-200 rounded-full flex items-center justify-center text-rose-500 hover:bg-rose-50 transition-colors opacity-0 group-hover:opacity-100">
                                                <Trash2 size={12} />
                                            </button>
                                        )}
                                        <div className="grid grid-cols-1 md:grid-cols-5 gap-3">
                                            <div className="md:col-span-2">
                                                <p className="text-[10px] font-black text-[#94A3B8] uppercase tracking-widest mb-1 ml-1">Medicine Name</p>
                                                <input type="text" required placeholder="e.g. Paracetamol" value={med.name} onChange={(e) => handleMedicineChange(idx, 'name', e.target.value)} className="w-full px-3 py-2 text-sm rounded-lg border border-[#E2E8F0] outline-none focus:border-brand-start" />
                                            </div>
                                            <div>
                                                <p className="text-[10px] font-black text-[#94A3B8] uppercase tracking-widest mb-1 ml-1">Dosage</p>
                                                <input type="text" required placeholder="e.g. 500mg" value={med.dosage} onChange={(e) => handleMedicineChange(idx, 'dosage', e.target.value)} className="w-full px-3 py-2 text-sm rounded-lg border border-[#E2E8F0] outline-none focus:border-brand-start" />
                                            </div>
                                            <div>
                                                <p className="text-[10px] font-black text-[#94A3B8] uppercase tracking-widest mb-1 ml-1">Frequency</p>
                                                <input type="text" required placeholder="e.g. Twice a day" value={med.frequency} onChange={(e) => handleMedicineChange(idx, 'frequency', e.target.value)} className="w-full px-3 py-2 text-sm rounded-lg border border-[#E2E8F0] outline-none focus:border-brand-start" />
                                            </div>
                                            <div>
                                                <p className="text-[10px] font-black text-[#94A3B8] uppercase tracking-widest mb-1 ml-1">Duration</p>
                                                <input type="text" required placeholder="e.g. 5 days" value={med.duration} onChange={(e) => handleMedicineChange(idx, 'duration', e.target.value)} className="w-full px-3 py-2 text-sm rounded-lg border border-[#E2E8F0] outline-none focus:border-brand-start" />
                                            </div>
                                            <div className="md:col-span-5">
                                                <p className="text-[10px] font-black text-[#94A3B8] uppercase tracking-widest mb-1 ml-1">Instructions</p>
                                                <input type="text" placeholder="e.g. After food" value={med.instructions} onChange={(e) => handleMedicineChange(idx, 'instructions', e.target.value)} className="w-full px-3 py-2 text-sm rounded-lg border border-[#E2E8F0] outline-none focus:border-brand-start" />
                                            </div>
                                        </div>
                                    </div>
                                ))}
                            </div>

                            <h4 className="text-sm font-black text-brand-start mb-4 uppercase tracking-widest border-b border-slate-100 pb-2">Additional Details</h4>
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-5 mb-8">
                                <div className="md:col-span-2">
                                    <label className="block text-[11px] font-black text-[#94A3B8] uppercase tracking-widest mb-2 ml-1">Notes / Advice</label>
                                    <textarea rows={2} value={newPrescriptionForm.notes} onChange={(e) => setNewPrescriptionForm({...newPrescriptionForm, notes: e.target.value})} placeholder="Any extra instructions..." className="w-full px-5 py-3 rounded-xl border border-[#E2E8F0] focus:border-brand-start outline-none transition-all bg-[#F8FAFC]/50 hover:bg-white resize-none" />
                                </div>
                                <div>
                                    <label className="block text-[11px] font-black text-[#94A3B8] uppercase tracking-widest mb-2 ml-1">Follow-up Date</label>
                                    <input type="date" value={newPrescriptionForm.followUpDate} onChange={(e) => setNewPrescriptionForm({...newPrescriptionForm, followUpDate: e.target.value})} className="w-full px-5 py-3 rounded-xl border border-[#E2E8F0] focus:border-brand-start outline-none transition-all bg-[#F8FAFC]/50 hover:bg-white text-[#1E293B] font-medium" />
                                </div>
                            </div>

                            <button type="submit" className="w-full bg-brand-start text-white py-4 rounded-xl font-black text-sm tracking-widest uppercase shadow-lg shadow-brand-start/20 hover:scale-[1.02] active:scale-95 transition-all">
                                Save Prescription
                            </button>
                        </form>
                    </div>
                </div>
            )}

            {/* View Prescription Modal */}
            {viewPrescription && (
                <div className="fixed inset-0 bg-slate-900/40 z-[100] flex items-center justify-center p-4 backdrop-blur-sm animate-in fade-in">
                    <div className="bg-white rounded-[28px] w-full max-w-3xl border border-[#E2E8F0] shadow-2xl overflow-hidden animate-in zoom-in-95 duration-200">
                        <div className="flex items-center justify-between p-6 border-b border-slate-100 bg-slate-50">
                            <div>
                                <h3 className="text-xl font-black text-[#1E293B] flex items-center gap-2"><Pill size={20} className="text-brand-start" /> Prescription Details</h3>
                            </div>
                            <button onClick={() => setViewPrescription(null)} className="w-8 h-8 bg-white border border-[#E2E8F0] rounded-xl flex items-center justify-center text-slate-400 hover:text-rose-500 transition-colors">
                                <X size={16} />
                            </button>
                        </div>
                        <div className="p-8">
                            <div className="flex flex-wrap items-center justify-between gap-4 mb-6 pb-6 border-b border-slate-100">
                                <div>
                                    <p className="text-[10px] font-black text-[#94A3B8] uppercase tracking-widest mb-1">Doctor</p>
                                    <p className="font-bold text-[#1E293B]">{viewPrescription.doctorName}</p>
                                </div>
                                <div className="text-right">
                                    <p className="text-[10px] font-black text-[#94A3B8] uppercase tracking-widest mb-1">Date</p>
                                    <p className="font-bold text-[#1E293B]">{viewPrescription.date}</p>
                                </div>
                            </div>
                            
                            <div className="mb-6">
                                <p className="text-[10px] font-black text-[#94A3B8] uppercase tracking-widest mb-2">Diagnosis</p>
                                <p className="font-bold text-[#1E293B] bg-slate-50 p-4 rounded-xl">{viewPrescription.diagnosis}</p>
                            </div>

                            <div className="mb-6">
                                <p className="text-[10px] font-black text-[#94A3B8] uppercase tracking-widest mb-3">Medications</p>
                                <div className="space-y-3">
                                    {viewPrescription.medicines.map((med, idx) => (
                                        <div key={idx} className="border border-slate-100 rounded-xl p-4 bg-white flex gap-4">
                                            <div className="w-8 h-8 rounded-full bg-slate-50 flex items-center justify-center font-bold text-slate-500 shrink-0">{idx + 1}</div>
                                            <div className="grid grid-cols-2 md:grid-cols-4 gap-4 w-full">
                                                <div className="md:col-span-2">
                                                    <p className="font-black text-[#1E293B] text-sm">
                                                        {med.name} 
                                                        {(med.dosage || med.dose) && <span className="text-slate-400 font-medium"> ({med.dosage || med.dose})</span>}
                                                    </p>
                                                    {(med.instructions || med.instruction) && <p className="text-xs text-[#64748B] mt-1">{med.instructions || med.instruction}</p>}
                                                </div>
                                                <div>
                                                    <p className="text-xs text-[#64748B]">Freq: <span className="font-bold text-[#1E293B]">{med.frequency || '-'}</span></p>
                                                </div>
                                                <div>
                                                    <p className="text-xs text-[#64748B]">Dur: <span className="font-bold text-[#1E293B]">{med.duration || '-'}</span></p>
                                                </div>
                                            </div>
                                        </div>
                                    ))}
                                </div>
                            </div>

                            <div className="grid grid-cols-2 gap-4">
                                {(viewPrescription.notes || viewPrescription.advice) && (
                                    <div className="bg-amber-50 p-4 rounded-xl border border-amber-100">
                                        <p className="text-[10px] font-black text-amber-600 uppercase tracking-widest mb-1">Notes / Advice</p>
                                        <p className="text-sm font-bold text-amber-900">{viewPrescription.notes || viewPrescription.advice}</p>
                                    </div>
                                )}
                                {viewPrescription.followUpDate && (
                                    <div className="bg-brand-start/5 p-4 rounded-xl border border-brand-start/20">
                                        <p className="text-[10px] font-black text-brand-start uppercase tracking-widest mb-1">Follow-up</p>
                                        <p className="text-sm font-bold text-brand-start">{viewPrescription.followUpDate}</p>
                                    </div>
                                )}
                            </div>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
};

export default PatientQuickActionsPage;
