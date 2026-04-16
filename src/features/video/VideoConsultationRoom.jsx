// src/features/video/VideoConsultationRoom.jsx
import React, { useState, useEffect, useRef } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import {
    Mic, MicOff, Video, VideoOff, PhoneOff, User, Activity, FileText,
    ChevronLeft, MapPin, Droplets, ClipboardList, FileSearch, Calendar,
    Share2, Receipt, Plus, Trash2, Save, Clock, History
} from 'lucide-react';
import {
    getConsultationById,
    updateConsultationStatus,
    updateConsultationNotes,
    updateConsultationReports,
    updateConsultationReferral,
    updateConsultationPrescription,
    updateConsultationFollowUp
} from './videoStore';
import { getPatientById, updatePatient as updateGlobalPatient } from '../patients/mockPatientStore';
import { addPrescription as addGlobalPrescription } from '../prescriptions/mockPrescriptionStore';
import { addFollowUp as addGlobalFollowUp } from '../follow-ups/mockFollowUpStore';
import { createReferral as addGlobalReferral } from '../referrals/mockReferralsStore';

const VideoConsultationRoom = () => {
    const { id } = useParams();
    const navigate = useNavigate();
    const fileInputRef = useRef(null);
    const notesRef = useRef(null);
    const [consultation, setConsultation] = useState(null);
    const [isMicOn, setIsMicOn] = useState(true);
    const [isVideoOn, setIsVideoOn] = useState(true);
    const [notes, setNotes] = useState('');
    const [isSaving, setIsSaving] = useState(false);

    // UI State
    const [activeView, setActiveView] = useState('prescription');
    const [selectedHistory, setSelectedHistory] = useState(null);
    const [isEditingVitals, setIsEditingVitals] = useState(false);
    const [vitalsFormData, setVitalsFormData] = useState({ bp: '', sugar: '', weight: '', fever: '' });

    // Prescription State
    const [medicines, setMedicines] = useState([
        { id: Date.now(), name: '', dosage: '', frequency: '1-0-1 (BID)', timing: 'After Food', duration: '', notes: '' }
    ]);

    // Follow-up State
    const [followUpData, setFollowUpData] = useState({ date: '', time: '10:30 AM', type: 'In Clinic', reason: '' });

    // Reports State
    const [reports, setReports] = useState([]);

    // Referral State
    const [referralData, setReferralData] = useState({ doctorName: '', reason: '' });
    // Success toast state (non-blocking feedback for save actions)
    const [successToast, setSuccessToast] = useState('');
    const toastTimerRef = useRef(null);

    useEffect(() => {
        const data = getConsultationById(id);
        if (data) {
            setConsultation(data);
            setNotes(data.notes || '');
            if (data.reports) setReports(data.reports);
            if (data.referral) setReferralData(data.referral);
            if (data.prescription && data.prescription.length > 0) setMedicines(data.prescription);
            if (data.followUp) setFollowUpData(data.followUp);
            if (data.patientInfo.vitals) setVitalsFormData(data.patientInfo.vitals);
        } else {
            navigate('/video-consultation');
        }
    }, [id, navigate]);
 
    useEffect(() => {
        if (notesRef.current) {
            notesRef.current.style.height = 'auto';
            notesRef.current.style.height = notesRef.current.scrollHeight + 'px';
        }
    }, [notes]);

    const showSuccessToast = (message) => {
        if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
        setSuccessToast(message);
        toastTimerRef.current = setTimeout(() => {
            setSuccessToast('');
            toastTimerRef.current = null;
        }, 2600);
    };

    useEffect(() => {
        return () => {
            if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
        };
    }, []);

    const handleEndCall = () => {
        updateConsultationStatus(id, 'Completed');
        updateConsultationNotes(id, notes);
        navigate('/video-consultation');
    };

    const addMedicine = () => {
        setMedicines([...medicines, { id: Date.now(), name: '', dosage: '', frequency: '1-0-1 (BID)', timing: 'After Food', duration: '', notes: '' }]);
    };

    const removeMedicine = (mid) => {
        if (medicines.length > 1) setMedicines(medicines.filter(m => m.id !== mid));
    };

    const updateMedicine = (mid, field, value) => {
        setMedicines(medicines.map(m => m.id === mid ? { ...m, [field]: value } : m));
    };

    const handleSavePrescription = () => {
        setIsSaving(true);
        setTimeout(() => {
            const filteredMedications = medicines.filter(m => m.name);
            const prxDate = new Date().toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' });
            
            // Update video session metadata
            updateConsultationPrescription(id, filteredMedications);
            
            // Create the record
            const newRecord = {
                id: `PS-${Math.floor(100 + Math.random() * 900)}`,
                date: prxDate,
                doctorName: consultation.doctorName,
                medicines: filteredMedications,
                notes: notes,
                diagnosis: notes || 'Video Consultation Session'
            };

            // Sync with global prescription archive
            addGlobalPrescription({
                patientId: consultation.id,
                patientName: consultation.patientInfo.name,
                doctorName: consultation.doctorName,
                diagnosis: notes || 'Video Consultation Session',
                medicines: filteredMedications.map(m => ({
                    name: m.name,
                    dose: m.frequency,
                    duration: m.duration,
                    instruction: m.timing
                })),
                advice: 'Follow prescribed dosage as per virtual consultation instructions.'
            });

            // UPDATE GLOBAL PATIENT for REAL-TIME UI
            const patientObj = getPatientById(consultation.id);
            if (patientObj) {
                const prescriptions = patientObj.prescriptions || [];
                updateGlobalPatient(consultation.id, { 
                    prescriptions: [newRecord, ...prescriptions] 
                });
            }

            setConsultation(getConsultationById(id));
            setIsSaving(false);
            showSuccessToast('Prescription saved and synchronized with patient history!');
        }, 800);
    };

    const handleSaveFollowUp = () => {
        setIsSaving(true);
        setTimeout(() => {
            const fuDate = new Date().toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' });
            
            // Update video session metadata
            updateConsultationFollowUp(id, followUpData);
            
            const newRecord = {
                id: `FU-${Math.floor(100 + Math.random() * 900)}`,
                date: fuDate,
                scheduledDate: followUpData.date,
                time: followUpData.time,
                consType: followUpData.type,
                reason: followUpData.reason,
                doctorName: consultation.doctorName
            };

            // Sync with global follow-up management
            addGlobalFollowUp({
                patientId: consultation.id,
                patientName: consultation.patientInfo.name,
                doctorId: 'DR-VIDEO',
                doctorName: consultation.doctorName,
                lastVisitDate: new Date().toISOString().split('T')[0],
                followUpDate: followUpData.date,
                reason: followUpData.reason,
                time: followUpData.time,
                type: followUpData.type,
                status: 'Pending'
            });

            // UPDATE GLOBAL PATIENT for REAL-TIME UI
            const patientObj = getPatientById(consultation.id);
            if (patientObj) {
                const followUps = patientObj.followUps || [];
                updateGlobalPatient(consultation.id, { 
                    followUps: [newRecord, ...followUps] 
                });
            }

            setConsultation(getConsultationById(id));
            setIsSaving(false);
            showSuccessToast('Follow-up scheduled and synchronized with patient records!');
        }, 800);
    };

    const handleFileUpload = (e) => {
        const files = Array.from(e.target.files);
        const newReports = files.map(f => ({ id: Date.now() + Math.random(), name: f.name, size: (f.size / 1024).toFixed(1) + ' KB' }));
        setReports([...reports, ...newReports]);
    };

    const handleSaveVitals = () => {
        if (!consultation) return;
        updateGlobalPatient(consultation.patientInfo.id, { vitals: vitalsFormData });
        setConsultation({
            ...consultation,
            patientInfo: { ...consultation.patientInfo, vitals: vitalsFormData }
        });
        setIsEditingVitals(false);
    };

    const handleSaveReports = () => {
        setIsSaving(true);
        setTimeout(() => {
            const reportDate = new Date().toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' });
            
            // Newly uploaded reports with metadata
            const processedReports = reports.map(r => ({
                ...r,
                date: reportDate,
                uploadedBy: consultation.doctorName
            }));

            updateConsultationReports(id, processedReports); 

            // UPDATE GLOBAL PATIENT for REAL-TIME UI
            const patientObj = getPatientById(consultation.id);
            if (patientObj) {
                const existingReports = patientObj.reports || [];
                updateGlobalPatient(consultation.id, { 
                    reports: [...processedReports, ...existingReports] 
                });
            }

            setConsultation(getConsultationById(id)); 
            setIsSaving(false);
            showSuccessToast('Clinical reports successfully uploaded and archived!');
        }, 1000);
    };

    const handleSaveReferral = () => {
        setIsSaving(true);
        setTimeout(() => {
            const refDate = new Date().toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' });
            
            // Update video session metadata
            updateConsultationReferral(id, referralData);
            
            const newRecord = {
                id: `REF-${Math.floor(100 + Math.random() * 900)}`,
                date: refDate,
                toSpec: 'Specialist',
                toName: referralData.doctorName,
                reason: referralData.reason,
                notes: 'Digital referral from video consultation'
            };

            // Sync with global referral management
            addGlobalReferral({
                id: `REF-${Math.floor(1000 + Math.random() * 9000)}`,
                from: consultation.doctorName,
                fromSpec: 'Video Consultant',
                fav: 'av-teal',
                to: referralData.doctorName,
                toSpec: 'Specialist',
                tav: 'av-blue',
                patient: consultation.patientInfo.name,
                patMeta: `${consultation.patientInfo.gender.charAt(0)} • ${consultation.patientInfo.age} yrs`,
                pav: 'av-green',
                reason: referralData.reason,
                status: 'PENDING',
                date: refDate
            });

            // UPDATE GLOBAL PATIENT for REAL-TIME UI
            const patientObj = getPatientById(consultation.id);
            if (patientObj) {
                const existingReferrals = patientObj.referrals || [];
                updateGlobalPatient(consultation.id, { 
                    referrals: [newRecord, ...existingReferrals] 
                });
            }

            setConsultation(getConsultationById(id));
            setIsSaving(false);
            showSuccessToast('Referral issued and synchronized with specialist dashboard!');
        }, 1000);
    };

    const handleDownloadReport = () => {
        alert('Downloading full clinical report...');
    };

    // Internal Mock History for Demonstration
    const mockPrx = [
        { 
            type: 'prescription',
            date: '05 Apr 2026', 
            doctorName: 'Dr. Sarah Wilson',
            doctorSpec: 'General Physician',
            medicines: [
                { name: 'Amoxicillin 500mg', dosage: '1-0-1', timing: 'After Food', duration: '5 Days' },
                { name: 'Paracetamol 650mg', dosage: '1-1-1', timing: 'After Food', duration: '3 Days' }
            ],
            diagnosis: 'Upper Respiratory Tract Infection',
            notes: 'Patient advised 5 days of rest and increased fluid intake.'
        },
        { 
            type: 'prescription',
            date: '28 Mar 2026', 
            doctorName: 'Dr. Robert Chen',
            doctorSpec: 'ENT Specialist',
            medicines: [
                { name: 'Cetirizine 10mg', dosage: '0-0-1', timing: 'Bedtime', duration: '10 Days' }
            ],
            diagnosis: 'Seasonal Allergy / Rhinitis',
            notes: 'Follow up if symptoms persist after 10 days.'
        }
    ];

    const mockFU = [
        { 
            type: 'follow-up', 
            date: '02 Apr 2026', 
            doctorName: 'Dr. Sarah Wilson', 
            reason: 'Post-viral recovery',
            notes: 'Vitals stable. Appetite returning to normal. Continue hydration.' 
        },
        { 
            type: 'follow-up', 
            date: '15 Mar 2026', 
            doctorName: 'Dr. Sarah Wilson', 
            reason: 'Routine Vital Check',
            notes: 'General checkup. All parameters within range.' 
        }
    ];
    const mockRep = [
        { 
            type: 'report', 
            date: '04 Apr 2026', 
            name: 'Blood CBC Report', 
            category: 'Laboratory',
            size: '1.2 MB',
            notes: 'Hemoglobin levels are within lower normal range. Recommended iron-rich diet.'
        },
        { 
            type: 'report', 
            date: '10 Mar 2026', 
            name: 'Chest X-Ray', 
            category: 'Radiology',
            size: '2.4 MB',
            notes: 'Clear lung fields. No abnormal cardiovascular contours.'
        }
    ];
    const mockRef = [
        { 
            type: 'referral', 
            date: '06 Apr 2026', 
            doctorName: 'Dr. Sarah Wilson',
            toSpec: 'Dermatologist', 
            toName: 'Dr. Emily Blunt',
            reason: 'Review of persistent rash on forearm',
            notes: 'Possible contact dermatitis vs eczema.'
        },
        { 
            type: 'referral', 
            date: '12 Mar 2026', 
            doctorName: 'Dr. Robert Chen',
            toSpec: 'ENT Specialist', 
            toName: 'Dr. Michael Bay',
            reason: 'Chronic sinusitis evaluation',
            notes: 'Patient non-responsive to standard antihistamines.'
        }
    ];

    if (!consultation) return <div className="p-10 text-center font-black text-slate-400">Syncing...</div>;

    const { patientInfo } = consultation;

    const quickActions = [
        { id: 'prescription', label: 'PRESCRIPTION', icon: <ClipboardList />, active: activeView === 'prescription', onClick: () => setActiveView('prescription') },
        { id: 'reports', label: 'REPORTS', icon: <FileSearch />, active: activeView === 'reports', onClick: () => setActiveView('reports') },
        { id: 'follow-up', label: 'FOLLOW-UP', icon: <Calendar />, active: activeView === 'followUp', onClick: () => setActiveView('followUp') },
        { id: 'referral', label: 'REFERRAL', icon: <Share2 />, active: activeView === 'referral', onClick: () => setActiveView('referral') }
    ];

    return (
        <div className="min-h-screen xl:h-screen bg-slate-50 flex flex-col xl:overflow-hidden font-sans">
            {successToast && (
                <div className="fixed top-6 right-6 z-[260] bg-emerald-500 text-white px-5 py-3 rounded-2xl shadow-2xl shadow-emerald-500/30 border border-emerald-300/30 text-[13px] font-black tracking-wide animate-fade-in-up">
                    {successToast}
                </div>
            )}
            {/* Top Bar */}
            <div className="h-auto py-3 shrink-0 border-b border-slate-200 bg-white px-4 sm:px-6 flex flex-wrap items-center justify-between z-10 shadow-sm gap-3">
                <div className="flex items-center gap-4">
                    <button onClick={() => navigate('/video-consultation')} className="p-2 text-black hover:bg-slate-100 rounded-xl transition-all"><ChevronLeft size={20} /></button>
                    <div>
                        <h2 className="text-black font-black text-lg tracking-tight leading-none">{patientInfo.name}</h2>
                        <p className="text-[#2ab5b5] text-[11px] font-black uppercase tracking-[0.2em] flex items-center gap-1.5 mt-1">
                            <span className="w-1.5 h-1.5 bg-[#2ab5b5] rounded-full animate-pulse"></span>
                            Live Clinic Session
                        </p>
                    </div>
                </div>
                <div className="flex items-center gap-4">
                    <button onClick={handleDownloadReport} className="bg-gradient-to-r from-[#1a6b8a] to-[#2ab5b5] text-white px-6 py-2.5 rounded-full flex items-center gap-2.5 transition-all hover:scale-105 shadow-xl shadow-[#1a6b8a]/20">
                        <FileText size={16} />
                        <span className="text-[12px] font-black tracking-widest uppercase">Download Report</span>
                    </button>
                    <div className="bg-white px-5 py-2.5 rounded-full border border-slate-200 shadow-sm flex items-center gap-2.5">
                        <Clock size={14} className="text-[#1a6b8a]" />
                        <span className="text-black text-[13px] font-black tracking-widest leading-none">00:42:15</span>
                    </div>
                </div>
            </div>

            {/* Layout Grid */}
            <div className="flex-grow flex flex-col xl:flex-row p-4 sm:p-6 gap-6 xl:h-full xl:overflow-hidden overflow-y-auto custom-scrollbar">

                {/* Video Column */}
                <div className="xl:flex-[2.5] w-full min-h-[400px] sm:min-h-[500px] xl:min-h-0 relative rounded-[2.5rem] overflow-hidden bg-slate-900 border border-slate-200 shadow-2xl flex flex-col">
                    <div className="absolute inset-0 flex items-center justify-center">
                        <img src={`https://ui-avatars.com/api/?name=${patientInfo.name}&background=1a6b8a&color=fff&size=512&bold=true`} alt="Patient" className={`w-full h-full object-cover transition-all duration-700 ${isVideoOn ? 'scale-100 opacity-100' : 'scale-110 grayscale opacity-40'}`} />
                        {!isVideoOn && (
                            <div className="absolute inset-0 flex items-center justify-center z-10">
                                <VideoOff size={80} className="text-white/20 animate-pulse" />
                            </div>
                        )}
                    </div>
                    {/* Floating Doctor View */}
                    <div className="absolute top-6 right-6 w-40 sm:w-48 xl:w-64 aspect-video rounded-2xl bg-white/10 backdrop-blur-xl border border-white/20 shadow-2xl overflow-hidden z-20 group">
                        <img src="https://ui-avatars.com/api/?name=Dr+Sarah&background=2ab5b5&color=fff&size=256&bold=true" alt="Doctor" className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500" />
                        <div className="absolute bottom-3 left-3 flex items-center gap-2 bg-black/40 backdrop-blur-md px-2 py-1 rounded-lg">
                            <div className="w-2 h-2 bg-emerald-400 rounded-full animate-pulse" />
                            <span className="text-[10px] text-white font-black uppercase tracking-widest">DR. SARAH (YOU)</span>
                        </div>
                    </div>
                    {/* Controls Bar */}
                    <div className="absolute bottom-8 left-1/2 -translate-x-1/2 flex items-center gap-4 z-30 transition-all">
                        <button onClick={() => setIsMicOn(!isMicOn)} className={`w-14 h-14 rounded-2xl flex items-center justify-center transition-all ${isMicOn ? 'bg-white text-black shadow-lg hover:scale-105' : 'bg-red-500 text-white shadow-xl shadow-red-500/30'}`}><Mic size={22} /></button>
                        <button onClick={handleEndCall} className="w-24 h-14 rounded-[1.5rem] bg-rose-600 hover:bg-rose-700 text-white flex items-center justify-center shadow-2xl shadow-rose-600/40 transform hover:scale-110 active:scale-95 transition-all group">
                            <PhoneOff size={24} className="group-hover:rotate-12 transition-transform" />
                        </button>
                        <button onClick={() => setIsVideoOn(!isVideoOn)} className={`w-14 h-14 rounded-2xl flex items-center justify-center transition-all ${isVideoOn ? 'bg-white text-black shadow-lg hover:scale-105' : 'bg-red-500 text-white shadow-xl shadow-red-500/30'}`}><Video size={22} /></button>
                    </div>
                </div>

                {/* Sidebar Column */}
                <div className="xl:flex-[1.2] w-full flex flex-col gap-6 xl:h-full xl:overflow-hidden min-h-[600px] xl:min-h-0">

                    {/* Premium Profile Strip */}
                    <div className="bg-white border border-slate-200 rounded-3xl p-5 shadow-sm hover:shadow-md transition-shadow">
                        <div className="flex items-center justify-between">
                            <div className="flex items-center gap-4">
                                <div className="p-3 bg-gradient-to-br from-[#1a6b8a] to-[#2ab5b5] rounded-2xl text-white shadow-lg shadow-[#1a6b8a]/20"><User size={20} /></div>
                                <div className="flex flex-col">
                                    <h3 className="text-black font-black text-[15px] tracking-tight">{patientInfo.name}</h3>
                                    <span className="text-[11px] font-black text-[#2ab5b5] uppercase tracking-[0.2em]">{patientInfo.age}Y • {patientInfo.gender}</span>
                                </div>
                            </div>
                            <div className="flex items-center gap-3">
                                <div className="flex items-center gap-3 bg-slate-50 px-4 py-2 rounded-2xl border border-slate-100">
                                    <Droplets size={18} className="text-rose-500" />
                                    <span className="text-black font-black text-[14px]">{patientInfo.bloodGroup || 'O+'}</span>
                                </div>
                                <button 
                                    onClick={() => isEditingVitals ? handleSaveVitals() : setIsEditingVitals(true)}
                                    className={`text-[11px] font-black uppercase tracking-widest px-4 py-2 rounded-xl border border-slate-100 transition-all ${isEditingVitals ? 'bg-[#2ab5b5] text-white shadow-lg' : 'bg-[#fcf9fa] bg-[oklch(98.4%_0.003_247.858)] text-[#1a6b8a] hover:bg-white hover:shadow-sm'}`}
                                >
                                    {isEditingVitals ? 'Save' : 'Edit'}
                                </button>
                            </div>
                        </div>
                    </div>

                    {/* Clinical Documentation Workspace */}
                    <div className="bg-white border border-slate-200 rounded-[2.5rem] p-5 sm:p-6 flex flex-col flex-grow shadow-sm xl:overflow-hidden relative">
                        
                        {/* Vitals Grid - Compact & Precise */}
                        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 mb-4 shrink-0">
                            {[
                                { label: 'BP', key: 'bp', placeholder: '120/80' },
                                { label: 'Sugar', key: 'sugar', placeholder: '110' },
                                { label: 'Weight', key: 'weight', placeholder: '70' },
                                { label: 'Temp', key: 'fever', placeholder: '98.6' }
                            ].map((v, i) => (
                                <div key={i} className={`bg-slate-50 border border-slate-100 rounded-2xl p-3 flex flex-col items-center justify-center gap-1 transition-all ${isEditingVitals ? 'border-[#1a6b8a]/30 bg-white ring-2 ring-[#1a6b8a]/5' : 'hover:bg-white hover:shadow-sm'}`}>
                                    <span className="text-[11px] text-black/30 font-black uppercase tracking-widest leading-none">{v.label}</span>
                                    {isEditingVitals ? (
                                        <input 
                                            type="text" 
                                            value={vitalsFormData[v.key]} 
                                            onChange={(e) => setVitalsFormData({...vitalsFormData, [v.key]: e.target.value})}
                                            placeholder={v.placeholder}
                                            className="w-full bg-transparent text-center text-black font-black text-[14px] outline-none"
                                            autoFocus={i === 0}
                                        />
                                    ) : (
                                        <span className="text-black font-black text-[14px] leading-tight">{patientInfo.vitals?.[v.key] || v.placeholder}</span>
                                    )}
                                </div>
                            ))}
                        </div>

                        {/* Session Observations - Space Optimized */}
                        <div className="bg-white rounded-2xl p-4 border border-slate-200 shadow-sm mb-4 shrink-0">
                            <div className="flex items-center gap-2 mb-3">
                                <Activity size={16} className="text-[#1a6b8a]" />
                                <span className="text-[12px] text-black font-black uppercase tracking-widest leading-none">Session Observations</span>
                            </div>
                            <textarea
                                ref={notesRef}
                                value={notes}
                                onChange={(e) => {
                                    setNotes(e.target.value);
                                    updateConsultationNotes(id, e.target.value);
                                }}
                                placeholder="Start clinical documentation..."
                                className="w-full min-h-[40px] max-h-[140px] bg-slate-50 border border-slate-100 rounded-xl p-3 text-black text-[14px] outline-none focus:border-[#1a6b8a]/30 transition-all resize-none shadow-inner overflow-y-auto custom-scrollbar font-medium"
                            />
                        </div>

                        {/* Documentation Navigation Bar */}
                        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 mb-4 pb-4 border-b border-slate-100 shrink-0">
                            {quickActions.map((action) => (
                                <button
                                    key={action.id}
                                    onClick={action.onClick}
                                    className={`flex flex-col items-center justify-center py-4 rounded-2xl border transition-all duration-300 ${action.active ? 'bg-[#1a6b8a] border-[#1a6b8a] shadow-xl shadow-[#1a6b8a]/20 scale-[1.02]' : 'bg-slate-50 border-slate-200 hover:border-[#1a6b8a]/30 hover:bg-slate-100'
                                        }`}
                                >
                                    <div className={`w-10 h-10 rounded-xl flex items-center justify-center mb-2 transition-all duration-300 shadow-sm ${action.active ? 'bg-white text-[#1a6b8a] rotate-6' : 'bg-white text-black group-hover:scale-110'
                                        }`}>
                                        {React.cloneElement(action.icon, { size: 18 })}
                                    </div>
                                    <span className={`text-[12px] font-black uppercase tracking-widest whitespace-nowrap ${action.active ? 'text-white' : 'text-black/60'}`}>{action.label}</span>
                                </button>
                            ))}
                        </div>

                        {/* Module Content */}
                        <div className="flex-grow flex flex-col overflow-hidden">
                            {activeView === 'prescription' && (
                                <div className="h-full flex flex-col min-h-0 animate-in slide-in-from-right-4 duration-300">
                                    <div className="flex-grow overflow-y-auto custom-scrollbar pr-1 pb-10">
                                        {/* 1. Active Entry Form */}
                                        <div className="space-y-4 mb-8 pt-2">
                                            {medicines.map((med) => (
                                                <div key={med.id} className="bg-white rounded-2xl p-5 border border-slate-200 space-y-4 relative group hover:shadow-md transition-all border-l-4 border-l-[#1a6b8a]">
                                                    <div className="grid grid-cols-12 gap-4">
                                                        <div className="col-span-12">
                                                            <label className="text-[11px] font-black text-black/40 uppercase mb-2 block tracking-wider">Drug Name & Strength</label>
                                                            <input value={med.name} onChange={(e) => { updateMedicine(med.id, 'name', e.target.value); }} placeholder="Enter medicine name..." className="w-full bg-slate-50 border border-slate-100 rounded-xl px-4 py-3 text-[15px] font-black text-black outline-none focus:border-[#1a6b8a]/30" />
                                                        </div>
                                                        <div className="col-span-6">
                                                            <label className="text-[11px] font-black text-black/40 uppercase mb-2 block tracking-wider">Frequency</label>
                                                            <select value={med.frequency} onChange={(e) => { updateMedicine(med.id, 'frequency', e.target.value); }} className="w-full bg-slate-50 border border-slate-100 rounded-xl px-3 py-3 text-[14px] font-black text-black outline-none">
                                                                <option>1-0-1 (BID)</option>
                                                                <option>1-1-1 (TID)</option>
                                                                <option>0-0-1 (HS)</option>
                                                                <option>1-0-0</option>
                                                            </select>
                                                        </div>
                                                        <div className="col-span-6">
                                                            <label className="text-[11px] font-black text-black/40 uppercase mb-2 block tracking-wider">Duration</label>
                                                            <input value={med.duration} onChange={(e) => { updateMedicine(med.id, 'duration', e.target.value); }} placeholder="7 Days..." className="w-full bg-slate-50 border border-slate-100 rounded-xl px-4 py-3 text-[15px] font-black text-black outline-none" />
                                                        </div>
                                                        <div className="col-span-12">
                                                            <label className="text-[11px] font-black text-black/40 uppercase mb-2 block tracking-wider">Timing</label>
                                                            <div className="flex gap-2">
                                                                {['Before Food', 'After Food'].map(t => (
                                                                    <button key={t} onClick={() => { updateMedicine(med.id, 'timing', t); }} className={`flex-1 py-3 rounded-xl text-[11px] font-black uppercase transition-all ${med.timing === t ? 'bg-[#1a6b8a] text-white shadow-md' : 'bg-slate-50 border border-slate-100 text-slate-400'}`}>{t}</button>
                                                                ))}
                                                            </div>
                                                        </div>
                                                    </div>
                                                    <button onClick={() => { removeMedicine(med.id); }} className="absolute -top-2 -right-2 w-8 h-8 bg-white border border-slate-100 rounded-full flex items-center justify-center text-slate-300 hover:text-rose-500 shadow-sm transition-all"><Trash2 size={16} /></button>
                                                </div>
                                            ))}
                                        </div>

                                        {/* 2. Action Buttons */}
                                        <div className="pt-2 flex flex-col gap-3 mb-8">
                                            <button onClick={addMedicine} className="w-full py-4 border-2 border-dashed border-slate-200 rounded-2xl text-[12px] font-black text-slate-400 uppercase tracking-widest hover:border-[#1a6b8a] hover:text-[#1a6b8a] transition-all flex items-center justify-center gap-2">
                                                <Plus size={18} /> Add Another Medicine
                                            </button>
                                            <button onClick={handleSavePrescription} className="w-full py-5 bg-gradient-to-r from-[#1a6b8a] to-[#2ab5b5] text-white rounded-2xl font-black text-[14px] uppercase tracking-widest shadow-lg shadow-[#1a6b8a]/20 flex items-center justify-center gap-3 transition-all active:scale-95">
                                                <Save size={20} /> Save Prescription
                                            </button>
                                        </div>

                                        {/* 3. History Reference Section - Now at Bottom */}
                                        <div className="pb-10 border-t border-slate-100 flex flex-col min-h-0 pt-8 px-1">
                                            <div className="flex items-center gap-2 mb-4 shrink-0">
                                                <History size={16} className="text-[#1a6b8a]" />
                                                <span className="text-[13px] text-black font-black uppercase tracking-widest leading-none">Previous Rx History</span>
                                            </div>
                                            <div className="space-y-2">
                                                {(patientInfo.history?.length > 0 ? patientInfo.history : mockPrx).slice(0, 3).map((h, i) => (
                                                    <div key={i} className="bg-slate-50 rounded-2xl p-3 sm:p-4 border border-slate-100 flex items-center justify-between group hover:bg-white hover:shadow-md transition-all">
                                                        <div className="flex items-center gap-4">
                                                            <div className="text-center min-w-[65px]">
                                                                <span className="text-[10px] font-black text-slate-400 uppercase block mb-0.5">Date</span>
                                                                <span className="text-[12px] font-black text-black">{h.date}</span>
                                                            </div>
                                                            <div className="h-8 w-px bg-slate-200"></div>
                                                            <div>
                                                                <span className="text-[10px] font-black text-slate-400 uppercase block mb-0.5">Physician</span>
                                                                <span className="text-[12px] font-black text-black">{h.doctorName || 'Dr. Vid Consultant'}</span>
                                                            </div>
                                                        </div>
                                                        <button onClick={() => setSelectedHistory({ ...h, type: 'prescription' })} className="bg-white px-4 py-2 rounded-xl text-[11px] font-black text-[#1a6b8a] border border-slate-200 uppercase tracking-widest hover:bg-[#1a6b8a] hover:text-white transition-all shadow-sm">View</button>
                                                    </div>
                                                ))}
                                            </div>
                                        </div>
                                    </div>
                                </div>
                            )}

                            {activeView === 'followUp' && (
                                <div className="h-full flex flex-col min-h-0 animate-in slide-in-from-right-4 duration-300">
                                    <div className="flex-grow overflow-y-auto custom-scrollbar pr-1 pb-10">
                                        {/* 1. Active Entry Form */}
                                        <div className="bg-slate-50 p-5 rounded-3xl border border-slate-200 mb-8 pt-2">
                                            <div className="bg-white p-6 rounded-2xl border border-slate-100 shadow-sm space-y-6">
                                                <div className="flex items-center gap-3 mb-2 border-b border-slate-50 pb-4">
                                                    <div className="w-10 h-10 rounded-xl bg-[#1a6b8a]/10 flex items-center justify-center text-[#1a6b8a]"><Calendar size={18} /></div>
                                                    <span className="text-[14px] font-black text-black uppercase tracking-widest leading-none">Next Clinical Visit</span>
                                                </div>
                                                <div className="grid grid-cols-2 gap-5">
                                                    <div>
                                                        <label className="text-[11px] font-black text-black/40 uppercase mb-3 block tracking-wide">Review Date</label>
                                                        <input type="date" value={followUpData.date} onChange={(e) => { const nd = { ...followUpData, date: e.target.value }; setFollowUpData(nd); updateConsultationFollowUp(id, nd); }} className="w-full bg-slate-50 border border-slate-100 rounded-xl px-4 py-3 text-[14px] font-black text-black outline-none" />
                                                    </div>
                                                    <div>
                                                        <label className="text-[11px] font-black text-black/40 uppercase mb-3 block tracking-wide">Time Slot</label>
                                                        <input type="time" value={followUpData.time} onChange={(e) => { setFollowUpData({ ...followUpData, time: e.target.value }); }} className="w-full bg-slate-50 border border-slate-100 rounded-xl px-4 py-3 text-[14px] font-black text-black outline-none" />
                                                    </div>
                                                </div>
                                                <div>
                                                    <label className="text-[11px] font-black text-black/40 uppercase mb-3 block tracking-wide">Consultation Type</label>
                                                    <div className="grid grid-cols-2 gap-3">
                                                        {['In Clinic', 'Video Consultation'].map(type => (
                                                            <button 
                                                                key={type}
                                                                onClick={() => setFollowUpData({ ...followUpData, type })}
                                                                className={`py-3 rounded-xl text-[12px] font-black transition-all ${followUpData.type === type ? 'bg-[#1a6b8a] text-white shadow-lg' : 'bg-slate-50 text-slate-400 border border-slate-100 hover:bg-slate-100'}`}
                                                            >
                                                                {type}
                                                            </button>
                                                        ))}
                                                    </div>
                                                </div>
                                                <div>
                                                    <label className="text-[11px] font-black text-black/40 uppercase mb-3 block tracking-wide">Reason for Follow-up</label>
                                                    <input value={followUpData.reason} onChange={(e) => { const nd = { ...followUpData, reason: e.target.value }; setFollowUpData(nd); updateConsultationFollowUp(id, nd); }} placeholder="Enter follow-up reason..." className="w-full bg-slate-50 border border-slate-100 rounded-xl px-5 py-4 text-[14px] font-bold text-black outline-none" />
                                                </div>
                                            </div>
                                        </div>

                                        {/* 2. Action Buttons */}
                                        <div className="pt-2">
                                            <button onClick={handleSaveFollowUp} className="w-full py-5 bg-gradient-to-r from-[#1a6b8a] to-[#2ab5b5] text-white rounded-2xl font-black text-[14px] uppercase tracking-widest shadow-lg shadow-[#1a6b8a]/20 flex items-center justify-center gap-3 transition-all active:scale-95 mb-10">
                                                <Calendar size={20} /> Save Follow-up
                                            </button>
                                        </div>

                                        {/* 3. History Reference Section */}
                                        <div className="mb-8 pb-8 border-t border-slate-100 flex flex-col min-h-0 pt-8 px-1">
                                            <div className="flex items-center gap-2 mb-4 shrink-0">
                                                <History size={16} className="text-[#1a6b8a]" />
                                                <span className="text-[13px] text-black font-black uppercase tracking-widest leading-none">Recent Visit Outcomes</span>
                                            </div>
                                            <div className="space-y-2">
                                                {(patientInfo.followUpHistory?.length > 0 ? patientInfo.followUpHistory : mockFU).slice(0, 3).map((h, i) => (
                                                    <div key={i} className="bg-slate-50 rounded-2xl p-3 sm:p-4 border border-slate-100 flex items-center justify-between group hover:bg-white hover:shadow-md transition-all">
                                                        <div className="flex items-center gap-4">
                                                            <div className="text-center min-w-[65px]">
                                                                <span className="text-[10px] font-black text-slate-400 uppercase block mb-0.5">Date</span>
                                                                <span className="text-[12px] font-black text-black">{h.date}</span>
                                                            </div>
                                                            <div className="h-8 w-px bg-slate-200"></div>
                                                            <div>
                                                                <span className="text-[10px] font-black text-slate-400 uppercase block mb-0.5">Lead Physician</span>
                                                                <span className="text-[12px] font-black text-black">{h.doctorName || 'Vid Clinician'}</span>
                                                            </div>
                                                        </div>
                                                        <button onClick={() => setSelectedHistory({ ...h, type: 'follow-up' })} className="bg-white px-4 py-2 rounded-xl text-[11px] font-black text-[#1a6b8a] border border-slate-200 uppercase tracking-widest hover:bg-[#1a6b8a] hover:text-white transition-all shadow-sm">View</button>
                                                    </div>
                                                ))}
                                            </div>
                                        </div>
                                    </div>
                                </div>
                            )}

                            {activeView === 'reports' && (
                                <div className="h-full flex flex-col min-h-0 animate-in zoom-in-95 duration-300">
                                    <div className="flex-grow overflow-y-auto custom-scrollbar pr-1 pb-10">
                                        {/* 1. Active Entry Form (Upload) */}
                                        <div onClick={() => fileInputRef.current?.click()} className="bg-slate-50 p-8 rounded-[2rem] border-2 border-dashed border-slate-200 flex flex-col items-center justify-center text-center group cursor-pointer hover:border-[#2ab5b5] transition-all mb-8 pt-2">
                                            <input ref={fileInputRef} type="file" multiple onChange={handleFileUpload} className="hidden" />
                                            <div className="w-14 h-14 bg-white rounded-2xl flex items-center justify-center text-[#2ab5b5] mb-4 shadow-sm group-hover:scale-110 transition-all"><Plus size={28} /></div>
                                            <h4 className="text-black font-black text-[14px] uppercase tracking-widest">Upload Clinical Reports</h4>
                                        </div>

                                        {/* 2. Action Buttons */}
                                        <div className="pt-2">
                                            <button onClick={handleSaveReports} className="w-full py-5 bg-gradient-to-r from-[#1a6b8a] to-[#2ab5b5] text-white rounded-2xl font-black text-[14px] uppercase tracking-widest shadow-lg shadow-[#1a6b8a]/20 flex items-center justify-center gap-3 transition-all active:scale-95 mb-10">
                                                <Save size={20} /> Save Reports
                                            </button>
                                        </div>

                                        {/* 3. History Reference Section */}
                                        <div className="mb-8 pb-8 border-t border-slate-100 flex flex-col min-h-0 pt-8 px-1">
                                            <div className="flex items-center gap-2 mb-4 shrink-0">
                                                <History size={16} className="text-[#2ab5b5]" />
                                                <span className="text-[13px] text-black font-black uppercase tracking-widest leading-none">Archived Reports</span>
                                            </div>
                                            <div className="space-y-2">
                                                {(patientInfo.reportHistory?.length > 0 ? patientInfo.reportHistory : mockRep).slice(0, 3).map((h, i) => (
                                                    <div key={i} className="bg-slate-50 rounded-2xl p-3 sm:p-4 border border-slate-100 flex items-center justify-between group hover:bg-white hover:shadow-md transition-all">
                                                        <div className="flex items-center gap-4">
                                                            <div className="text-center min-w-[65px]">
                                                                <span className="text-[10px] font-black text-slate-400 uppercase block mb-0.5">Date</span>
                                                                <span className="text-[12px] font-black text-black">{h.date}</span>
                                                            </div>
                                                            <div className="h-8 w-px bg-slate-200"></div>
                                                            <div>
                                                                <span className="text-[10px] font-black text-slate-400 uppercase block mb-0.5">Document Name</span>
                                                                <span className="text-[12px] font-black text-black">{h.name}</span>
                                                            </div>
                                                        </div>
                                                        <button onClick={() => setSelectedHistory({ ...h, type: 'report' })} className="bg-white px-4 py-2 rounded-xl text-[11px] font-black text-[#2ab5b5] border border-slate-200 uppercase tracking-widest hover:bg-[#2ab5b5] hover:text-white transition-all shadow-sm">View</button>
                                                    </div>
                                                ))}
                                            </div>
                                        </div>
                                    </div>
                                </div>
                            )}

                            {activeView === 'referral' && (
                                <div className="h-full flex flex-col min-h-0 animate-in slide-in-from-right-4 duration-300">
                                    <div className="flex-grow overflow-y-auto custom-scrollbar pr-1 pb-10">
                                        {/* 1. Active Entry Form */}
                                        <div className="bg-slate-50 p-5 rounded-3xl border border-slate-200 mb-8 pt-2">
                                            <div className="bg-white p-6 rounded-2xl border border-slate-100 shadow-sm space-y-6">
                                                <div className="flex items-center gap-3 mb-2 border-b border-slate-50 pb-4">
                                                    <div className="w-10 h-10 rounded-xl bg-[#2ab5b5]/10 flex items-center justify-center text-[#2ab5b5]"><Share2 size={18} /></div>
                                                    <span className="text-[14px] font-black text-black uppercase tracking-widest leading-none">Specialist Referral</span>
                                                </div>
                                                <div>
                                                    <label className="text-[11px] font-black text-black/40 uppercase mb-3 block tracking-wide">Specialist Name / Dept</label>
                                                    <input value={referralData.doctorName} onChange={(e) => { const nd = { ...referralData, doctorName: e.target.value }; setReferralData(nd); updateConsultationReferral(id, nd); }} placeholder="e.g., Dr. Smith (Cardiology)..." className="w-full bg-slate-50 border border-slate-100 rounded-xl px-5 py-4 text-[15px] font-black text-black outline-none" />
                                                </div>
                                                <div className="flex-grow flex flex-col min-h-0">
                                                    <label className="text-[11px] font-black text-black/40 uppercase mb-3 block tracking-wide">Referral Context</label>
                                                    <textarea value={referralData.reason} onChange={(e) => { setReferralData({ ...referralData, reason: e.target.value }); }} placeholder="Enter detailed clinical reasons for referral..." className="w-full bg-slate-50 border border-slate-100 rounded-xl p-6 text-[15px] font-bold text-black outline-none resize-none min-h-[200px] leading-relaxed" />
                                                </div>
                                            </div>
                                        </div>

                                        {/* 2. Action Buttons */}
                                        <div className="pt-2">
                                            <button onClick={handleSaveReferral} className="w-full py-5 bg-gradient-to-r from-[#1a6b8a] to-[#2ab5b5] text-white rounded-2xl font-black text-[14px] uppercase tracking-widest shadow-lg shadow-[#1a6b8a]/20 flex items-center justify-center gap-3 transition-all active:scale-95 mb-10">
                                                <Share2 size={20} /> Save Referral
                                            </button>
                                        </div>

                                        {/* 3. History Reference Section */}
                                        <div className="mb-8 pb-8 border-t border-slate-100 flex flex-col min-h-0 pt-8 px-1">
                                            <div className="flex items-center gap-2 mb-4 shrink-0">
                                                <History size={16} className="text-[#2ab5b5]" />
                                                <span className="text-[13px] text-black font-black uppercase tracking-widest leading-none">Specialist History</span>
                                            </div>
                                            <div className="space-y-2">
                                                {(patientInfo.referralHistory?.length > 0 ? patientInfo.referralHistory : mockRef).slice(0, 3).map((h, i) => (
                                                    <div key={i} className="bg-slate-50 rounded-2xl p-3 sm:p-4 border border-slate-100 flex items-center justify-between group hover:bg-white hover:shadow-md transition-all">
                                                        <div className="flex items-center gap-4">
                                                            <div className="text-center min-w-[65px]">
                                                                <span className="text-[10px] font-black text-slate-400 uppercase block mb-0.5">Date</span>
                                                                <span className="text-[12px] font-black text-black">{h.date}</span>
                                                            </div>
                                                            <div className="h-8 w-px bg-slate-200"></div>
                                                            <div>
                                                                <span className="text-[10px] font-black text-slate-400 uppercase block mb-0.5">Specialization</span>
                                                                <span className="text-[12px] font-black text-black">{h.toSpec || 'General Consultant'}</span>
                                                            </div>
                                                        </div>
                                                        <button onClick={() => setSelectedHistory({ ...h, type: 'referral' })} className="bg-white px-4 py-2 rounded-xl text-[11px] font-black text-[#2ab5b5] border border-slate-200 uppercase tracking-widest hover:bg-[#2ab5b5] hover:text-white transition-all shadow-sm">View</button>
                                                    </div>
                                                ))}
                                            </div>
                                        </div>
                                    </div>
                                </div>
                            )}
                        </div>
                    </div>
                </div>
            </div>

            {/* Clinical History Modal */}
            {selectedHistory && (
                <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 sm:p-6 backdrop-blur-md bg-black/60 animate-in fade-in duration-300">
                    <div className="bg-white w-full max-w-lg rounded-[2.5rem] shadow-2xl overflow-hidden animate-in zoom-in-95 duration-300 flex flex-col max-h-[90vh]">
                        {/* Modal Header */}
                        <div className="bg-gradient-to-r from-[#1a6b8a] to-[#2ab5b5] p-6 sm:p-8 flex items-center justify-between shrink-0">
                            <div>
                                <div className="flex items-center gap-3 mb-2">
                                    {selectedHistory.type === 'prescription' && <ClipboardList className="text-white/80" size={20} />}
                                    {selectedHistory.type === 'follow-up' && <Calendar className="text-white/80" size={20} />}
                                    {selectedHistory.type === 'report' && <FileSearch className="text-white/80" size={20} />}
                                    {selectedHistory.type === 'referral' && <Share2 className="text-white/80" size={20} />}
                                    <h3 className="text-white font-black text-lg tracking-tight capitalize">{selectedHistory.type?.replace('-', ' ')} Details</h3>
                                </div>
                                <span className="text-white/60 text-[11px] font-black uppercase tracking-[0.2em]">{selectedHistory.date} • {selectedHistory.doctorName || 'Vid Records'}</span>
                            </div>
                            <button onClick={() => setSelectedHistory(null)} className="w-10 h-10 rounded-2xl bg-white/10 hover:bg-white/20 text-white flex items-center justify-center transition-all">
                                <Plus size={24} className="rotate-45" />
                            </button>
                        </div>

                        {/* Modal Body */}
                        <div className="p-6 sm:p-8 overflow-y-auto custom-scrollbar flex-grow space-y-6">
                            
                            {/* Polymorphic Content - Prescription */}
                            {selectedHistory.type === 'prescription' && (
                                <>
                                    <div>
                                        <span className="text-[10px] font-black text-[#1a6b8a] uppercase tracking-widest block mb-4 ml-1">Medicines & Schedule</span>
                                        <div className="space-y-3">
                                            {(selectedHistory.medicines || []).map((m, idx) => (
                                                <div key={idx} className="bg-white border border-slate-200 rounded-2xl p-4 flex items-center justify-between group hover:border-[#1a6b8a]/30 transition-all">
                                                    <div>
                                                        <h4 className="text-black font-black text-[14px] mb-1">{m.name}</h4>
                                                        <div className="flex items-center gap-2">
                                                            <span className="px-2 py-0.5 bg-slate-100 rounded text-[10px] font-black text-slate-500 uppercase tracking-wider">{m.dosage}</span>
                                                            <span className="px-2 py-0.5 bg-slate-100 rounded text-[10px] font-black text-slate-500 uppercase tracking-wider">{m.duration}</span>
                                                        </div>
                                                    </div>
                                                    <div className="text-right">
                                                        <span className="text-[#2ab5b5] font-black text-[11px] uppercase tracking-wider block">{m.timing}</span>
                                                    </div>
                                                </div>
                                            ))}
                                        </div>
                                    </div>
                                </>
                            )}

                            {/* Polymorphic Content - Follow-up */}
                            {selectedHistory.type === 'follow-up' && (
                                <div className="space-y-6">
                                    <div className="bg-slate-50/50 p-6 rounded-[2rem] border border-slate-100">
                                        <span className="text-[10px] font-black text-[#1a6b8a] uppercase tracking-[0.2em] mb-3 block">Reason for Visit</span>
                                        <p className="text-black font-black text-[16px]">{selectedHistory.reason}</p>
                                    </div>
                                    <div className="p-2">
                                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                                        <div className="bg-slate-50 p-5 rounded-3xl border border-slate-100">
                                            <span className="text-[10px] font-black text-slate-400 uppercase tracking-widest block mb-2">Scheduled Date</span>
                                            <p className="text-black font-black text-[14px]">{selectedHistory.scheduledDate || selectedHistory.date}</p>
                                        </div>
                                        <div className="bg-slate-50 p-5 rounded-3xl border border-slate-100">
                                            <span className="text-[10px] font-black text-slate-400 uppercase tracking-widest block mb-2">Scheduled Time</span>
                                            <p className="text-black font-black text-[14px]">{selectedHistory.time || '10:00 AM'}</p>
                                        </div>
                                        <div className="bg-slate-50 p-5 rounded-3xl border border-slate-100">
                                            <span className="text-[10px] font-black text-slate-400 uppercase tracking-widest block mb-2">Visit Type</span>
                                            <p className="text-[#1a6b8a] font-black text-[12px] uppercase tracking-wider">{selectedHistory.consType || 'Physical Visit'}</p>
                                        </div>
                                    </div>
                                    </div>
                                </div>
                            )}

                            {/* Polymorphic Content - Report */}
                            {selectedHistory.type === 'report' && (
                                <div className="space-y-6">
                                    <div className="bg-[#2ab5b5]/5 p-6 rounded-[2rem] border border-[#2ab5b5]/10 flex flex-col items-center text-center">
                                        <div className="w-16 h-16 bg-white rounded-3xl flex items-center justify-center text-[#2ab5b5] shadow-lg mb-4">
                                            <FileSearch size={32} />
                                        </div>
                                        <h4 className="text-black font-black text-[16px] mb-1">{selectedHistory.name}</h4>
                                        <span className="text-slate-400 text-[10px] font-black uppercase tracking-widest">{selectedHistory.category} • {selectedHistory.size}</span>
                                    </div>
                                    <div className="p-2">
                                        <span className="text-[10px] font-black text-slate-400 uppercase tracking-widest block mb-4">Radiologist / Lab Remarks</span>
                                        <p className="text-black/70 text-[14px] leading-relaxed font-medium italic p-5 bg-slate-50 rounded-2xl">"{selectedHistory.notes || 'No specific remarks provided for this report.'}"</p>
                                    </div>
                                    <button className="w-full py-4 bg-[#2ab5b5] text-white rounded-2xl font-black text-[13px] uppercase tracking-widest shadow-xl shadow-[#2ab5b5]/20 hover:scale-[1.02] transition-all">Download High-Res Report</button>
                                </div>
                            )}

                            {/* Polymorphic Content - Referral */}
                            {selectedHistory.type === 'referral' && (
                                <div className="space-y-6">
                                    <div className="grid grid-cols-2 gap-4">
                                        <div className="bg-slate-50 p-5 rounded-3xl border border-slate-100">
                                            <span className="text-[10px] font-black text-slate-400 uppercase tracking-widest block mb-2">Referred To</span>
                                            <p className="text-black font-black text-[14px] mb-1">{selectedHistory.toName}</p>
                                            <span className="text-[#2ab5b5] text-[10px] font-black uppercase tracking-widest">{selectedHistory.toSpec}</span>
                                        </div>
                                        <div className="bg-slate-50 p-5 rounded-3xl border border-slate-100">
                                            <span className="text-[10px] font-black text-slate-400 uppercase tracking-widest block mb-2">Issued By</span>
                                            <p className="text-black font-black text-[14px] mb-1">{selectedHistory.doctorName}</p>
                                            <span className="text-slate-400 text-[10px] font-black uppercase tracking-widest">Video Consultant</span>
                                        </div>
                                    </div>
                                    <div className="p-2">
                                        <span className="text-[10px] font-black text-[#1a6b8a] uppercase tracking-widest block mb-3">Clinical Context</span>
                                        <p className="text-black font-black text-[15px] leading-relaxed p-5 bg-white border border-slate-200 rounded-2xl shadow-sm">{selectedHistory.reason}</p>
                                    </div>
                                    {selectedHistory.notes && (
                                        <div className="p-2">
                                            <span className="text-[10px] font-black text-slate-400 uppercase tracking-widest block mb-3">Supporting Remarks</span>
                                            <p className="text-black/60 text-[14px] italic">"{selectedHistory.notes}"</p>
                                        </div>
                                    )}
                                </div>
                            )}

                            {/* Unified Closing Logic */}
                            {!['prescription', 'follow-up', 'report', 'referral'].includes(selectedHistory.type) && (
                                <div className="text-center p-10">
                                    <p className="text-slate-400 font-bold">Comprehensive record details loading...</p>
                                </div>
                            )}
                        </div>
                        
                        {/* Modal Footer */}
                        <div className="p-6 bg-slate-50 border-t border-slate-100 flex items-center justify-center shrink-0">
                            <button 
                                onClick={() => setSelectedHistory(null)}
                                className="w-full py-4 bg-white border border-slate-200 text-black font-black text-[13px] uppercase tracking-[0.2em] rounded-2xl hover:bg-slate-100 transition-all shadow-sm"
                            >
                                Close Details
                            </button>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
};

export default VideoConsultationRoom;
