import React, { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { ArrowLeft, User, Phone, Mail, FileText, Activity, Thermometer, TestTube, Calendar, HeartPulse, Edit, Clock, ClipboardList, ShieldAlert, BadgeCheck, Download, Maximize2, FileDigit, Image, Search, ChevronRight, X } from 'lucide-react';
import { getPatientById } from '../mockPatientStore';
import { getPrescriptionsByPatientId } from '../../prescriptions/mockPrescriptionStore';
import { getFollowUpsByPatientId } from '../../follow-ups/mockFollowUpStore';

const PatientProfilePage = () => {
    const { id } = useParams();
    const navigate = useNavigate();
    const [patient, setPatient] = useState(null);
    const [prescriptions, setPrescriptions] = useState([]);
    const [followUps, setFollowUps] = useState([]);
    const [showFullRecord, setShowFullRecord] = useState(false);

    useEffect(() => {
        const data = getPatientById(id);
        if (data) {
            setPatient(data);
            setPrescriptions(getPrescriptionsByPatientId(id));
            setFollowUps(getFollowUpsByPatientId(id));
        }
    }, [id]);

    const handleDownloadRecord = () => {
        // In a real app, this might generate a PDF on the server or via jsPDF
        // For this premium frontend prototype, we use the professional print layout
        window.print();
    };

    const handleDocumentDownload = (docName) => {
        alert(`Downloading ${docName}... (Simulated)`);
    };

    if (!patient) return <div className="min-h-screen bg-[#F8FAFC] flex items-center justify-center font-bold text-slate-500">Loading profile...</div>;

    return (
        <div className="min-h-screen bg-[#F8FAFC]">

            <header className="h-16 bg-white border-b border-[#E2E8F0] px-6 flex items-center justify-between sticky top-0 z-20">
                <div className="flex items-center gap-4">
                    <button onClick={() => navigate('/patients')} className="text-[#64748B] hover:text-brand-start transition-colors">
                        <ArrowLeft size={20} />
                    </button>
                    <div className="h-6 w-[1px] bg-slate-200"></div>
                    <h1 className="text-xl font-black text-[#1E293B] tracking-tight">Patient File</h1>
                </div>
                <div className="flex items-center gap-4">
                    <button 
                        onClick={handleDownloadRecord}
                        className="bg-brand-start/10 hover:bg-brand-start/20 text-brand-start py-2.5 px-6 rounded-xl font-bold text-sm tracking-wide transition-all flex items-center gap-2"
                    >
                        <Download size={16} /> Download Record
                    </button>
                    <button className="bg-slate-100 hover:bg-slate-200 text-slate-700 py-2.5 px-6 rounded-xl font-bold text-sm tracking-wide transition-all flex items-center gap-2">
                        <Edit size={16} /> Edit File
                    </button>
                </div>
            </header>

            <div className="max-w-[1200px] mx-auto py-6 px-6">

                {/* Header Card */}
                <div className="bg-white rounded-[32px] border border-[#E2E8F0] shadow-sm p-6 mb-6 flex flex-col md:flex-row items-center md:items-start gap-6">
                    <div className="w-24 h-24 rounded-[28px] bg-indigo-50 text-indigo-500 flex items-center justify-center font-black text-3xl shadow-inner border-[4px] border-white ring-1 ring-slate-100 shrink-0">
                        {patient.name.substring(0, 2).toUpperCase()}
                    </div>

                    <div className="flex-grow text-center md:text-left">
                        <div className="flex flex-col md:flex-row md:items-center gap-3 mb-1">
                            <h1 className="text-3xl font-black text-[#1E293B] tracking-tight">{patient.name}</h1>
                            <div className="flex gap-2">
                                <span className={`px-2 py-0.5 rounded-full text-[10px] font-black uppercase tracking-widest self-center md:self-auto border ${patient.status === 'Active' || patient.status === 'Admitted' ? 'bg-emerald-50 border-emerald-100 text-emerald-600' : 'bg-slate-50 border-slate-200 text-slate-600'}`}>
                                    {patient.status}
                                </span>
                                {patient.visitCount > 1 && (
                                    <span className="px-2 py-0.5 rounded-full text-[10px] font-black uppercase tracking-widest bg-indigo-50 border border-indigo-100 text-indigo-600 flex items-center gap-1">
                                        <BadgeCheck size={10} /> Returning Patient
                                    </span>
                                )}
                                {patient.priority === 'Urgent' && (
                                    <span className="px-2 py-0.5 rounded-full text-[10px] font-black uppercase tracking-widest bg-rose-50 border border-rose-100 text-rose-600 flex items-center gap-1">
                                        <ShieldAlert size={10} /> Priority
                                    </span>
                                )}
                            </div>
                        </div>
                        <p className="text-[#64748B] font-medium text-base mb-4">Patient ID: {patient.id} • {patient.age} Years • {patient.gender}</p>

                        <div className="flex flex-wrap items-center justify-center md:justify-start gap-4">
                            <div className="flex items-center gap-2 text-[#475569] font-bold text-xs"><Phone size={14} className="text-[#94A3B8]" />{patient.phone}</div>
                            {patient.email && <div className="flex items-center gap-2 text-[#475569] font-bold text-xs"><Mail size={14} className="text-[#94A3B8]" />{patient.email}</div>}
                            <div className="flex items-center gap-2 text-[#475569] font-bold text-xs"><Calendar size={14} className="text-[#94A3B8]" />Registered {patient.joinDate}</div>
                        </div>
                    </div>
                </div>

                <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">

                    {/* Left Column: Vitals */}
                    <div className="lg:col-span-1 space-y-6">
                        <div className="bg-white rounded-[28px] border border-[#E2E8F0] shadow-sm overflow-hidden">
                            <div className="bg-slate-50 border-b border-slate-100 px-6 py-4">
                                <h3 className="text-[11px] font-black text-[#1E293B] uppercase tracking-widest flex items-center gap-2">
                                    <HeartPulse className="text-rose-500" size={16} /> Current Vitals
                                </h3>
                            </div>
                            <div className="p-6 grid grid-cols-2 gap-4">
                                <VitalBox label="Temp (°F)" value={patient.vitals?.fever || '--'} icon={<Thermometer size={20} className="text-amber-500" />} />
                                <VitalBox label="Blood Pressure" value={patient.vitals?.bp || '--'} icon={<HeartPulse size={20} className="text-rose-500" />} />
                                <VitalBox label="Blood Sugar" value={patient.vitals?.sugar || '--'} icon={<TestTube size={20} className="text-blue-500" />} />
                                <VitalBox label="Weight (kg)" value={patient.vitals?.weight || '--'} icon={<User size={20} className="text-emerald-500" />} />
                            </div>
                        </div>

                        <div 
                            onClick={handleDownloadRecord}
                            className="bg-brand-start/5 border border-brand-start/20 rounded-[28px] p-5 text-center cursor-pointer hover:bg-brand-start/10 transition-colors"
                        >
                            <div className="w-10 h-10 bg-white rounded-xl shadow-sm text-brand-start flex items-center justify-center mx-auto mb-2">
                                <FileText size={18} />
                            </div>
                            <p className="font-black text-[#1E293B] text-xs">Full Record</p>
                            <p className="text-[10px] font-bold text-[#64748B] uppercase tracking-widest mt-1">Export Clinical PDF</p>
                        </div>

                        {/* Create Prescription Button */}
                        <button 
                            onClick={() => navigate('/prescriptions/create')}
                            className="w-full btn-brand py-5 rounded-[28px] font-black text-xs uppercase tracking-widest text-white flex items-center justify-center gap-2 shadow-xl shadow-brand-start/30 hover:scale-[1.02] active:scale-95 transition-all"
                        >
                            <FileText size={18} /> Create Prescription
                        </button>
                    </div>

                    {/* Right Column: Medical History */}
                    <div className="lg:col-span-2 space-y-6">
                        <div className="bg-white rounded-[28px] border border-[#E2E8F0] shadow-sm p-6">
                            <h3 className="text-base font-black text-[#1E293B] mb-5 tracking-tight">Active Consultation</h3>
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                                <div>
                                    <p className="text-[9px] font-black uppercase tracking-[0.2em] text-[#94A3B8] mb-1.5">Department / Specialist</p>
                                    <div className="flex items-center gap-2">
                                        <div className="w-8 h-8 rounded-lg bg-orange-50 text-orange-500 flex items-center justify-center">
                                            <Activity size={16} />
                                        </div>
                                        <p className="font-black text-[#1E293B] text-sm">{patient.department}</p>
                                    </div>
                                </div>
                                <div className="md:col-span-2 bg-slate-50 rounded-xl p-5 border border-slate-100">
                                    <p className="text-[9px] font-black uppercase tracking-[0.2em] text-[#94A3B8] mb-1.5">Chief Complaint</p>
                                    <p className="font-medium text-[#1E293B] leading-relaxed text-sm">{patient.symptoms || 'No symptoms officially recorded yet.'}</p>
                                </div>
                            </div>
                        </div>

                        {/* Full Record Toggle Button */}
                        <div className="bg-white rounded-[28px] border border-[#E2E8F0] shadow-sm p-6 mb-6">
                            <div className="flex items-center justify-between mb-5">
                                <h3 className="text-base font-black text-[#1E293B] tracking-tight">Clinical History Timeline</h3>
                                <button 
                                    onClick={() => setShowFullRecord(true)}
                                    className="text-[10px] font-black text-brand-start hover:underline uppercase tracking-widest flex items-center gap-1"
                                >
                                    <Maximize2 size={10} /> Full Record
                                </button>
                            </div>
                            
                            <div className="space-y-6 relative before:absolute before:left-[19px] before:top-2 before:bottom-2 before:w-[2px] before:bg-slate-100">
                                
                                {/* Latest Appointments */}
                                <div className="relative pl-12">
                                    <div className="absolute left-[10px] top-1 w-5 h-5 rounded-full bg-white border-4 border-purple-500 z-10 shadow-sm"></div>
                                    <div className="bg-slate-50/50 p-4 rounded-2xl border border-slate-100">
                                        <div className="flex items-center justify-between mb-2">
                                            <span className="text-[10px] font-black uppercase tracking-widest text-purple-600">Current Appointment</span>
                                            <span className="text-[10px] font-bold text-slate-400">{patient.appointmentDate} • {patient.appointmentTime}</span>
                                        </div>
                                        <p className="font-bold text-[#1E293B] text-sm">Consultation - {patient.department}</p>
                                        <div className="mt-3 flex gap-2">
                                            <span className="px-2 py-1 bg-white border border-slate-200 rounded-lg text-[9px] font-bold text-slate-600 flex items-center gap-1"><Activity size={10}/> Vitals: BP {patient.vitals?.bp}</span>
                                            <span className="px-2 py-1 bg-white border border-slate-200 rounded-lg text-[9px] font-bold text-slate-600 flex items-center gap-1"><Activity size={10}/> Temp: {patient.vitals?.fever}°F</span>
                                        </div>
                                    </div>
                                </div>

                                {/* Previous Prescriptions */}
                                {prescriptions.map((rx) => (
                                    <div key={rx.id} className="relative pl-12">
                                        <div className="absolute left-[10px] top-1 w-5 h-5 rounded-full bg-white border-4 border-emerald-500 z-10 shadow-sm"></div>
                                        <div className="bg-white p-4 rounded-2xl border border-slate-100 hover:border-emerald-200 transition-colors cursor-pointer group">
                                            <div className="flex items-center justify-between mb-2">
                                                <span className="text-[10px] font-black uppercase tracking-widest text-emerald-600">Digital Prescription</span>
                                                <span className="text-[10px] font-bold text-slate-400">{rx.date}</span>
                                            </div>
                                            <p className="font-bold text-[#1E293B] text-sm group-hover:text-brand-start transition-colors">{rx.diagnosis}</p>
                                            <p className="text-[11px] font-medium text-slate-500 mt-1">Prescribed {rx.medicines?.length} medicines • {rx.doctorName}</p>
                                            <div className="mt-3 flex items-center gap-2">
                                                <button className="text-[10px] font-black uppercase tracking-widest text-brand-start border-b border-brand-start/20">View Rx Contents</button>
                                            </div>
                                        </div>
                                    </div>
                                ))}

                                {/* Follow-ups */}
                                {followUps.map((fu) => (
                                    <div key={fu.id} className="relative pl-12">
                                        <div className="absolute left-[10px] top-1 w-5 h-5 rounded-full bg-white border-4 border-amber-500 z-10 shadow-sm"></div>
                                        <div className="bg-amber-50/30 p-4 rounded-2xl border border-amber-100/50">
                                            <div className="flex items-center justify-between mb-2">
                                                <span className="text-[10px] font-black uppercase tracking-widest text-amber-600">Scheduled Follow-up</span>
                                                <span className="text-[10px] font-bold text-amber-400">{fu.followUpDate}</span>
                                            </div>
                                            <p className="font-bold text-[#1E293B] text-sm">{fu.reason}</p>
                                            <p className="text-[11px] font-medium text-slate-500 mt-1 status-badge">Status: <span className="font-black uppercase tracking-widest text-amber-600">{fu.status}</span></p>
                                        </div>
                                    </div>
                                ))}

                                {/* Past History Records */}
                                {patient.history?.map((item, idx) => (
                                    <div key={idx} className="relative pl-12">
                                        <div className="absolute left-[10px] top-1 w-5 h-5 rounded-full bg-white border-4 border-slate-300 z-10 shadow-sm"></div>
                                        <div className="p-4 rounded-2xl border border-slate-100">
                                            <div className="flex items-center justify-between mb-2">
                                                <span className="text-[10px] font-black uppercase tracking-widest text-slate-400">{item.type}</span>
                                                <span className="text-[10px] font-bold text-slate-400">{item.date}</span>
                                            </div>
                                            <p className="font-bold text-[#1E293B] text-sm">{item.title}</p>
                                            <p className="text-[11px] font-medium text-slate-500 mt-1">Processed by {item.dr}</p>
                                        </div>
                                    </div>
                                ))}
                            </div>
                        </div>

                        {/* Documents Gallery */}
                        <div className="bg-white rounded-[28px] border border-[#E2E8F0] shadow-sm p-6">
                            <div className="flex items-center justify-between mb-5">
                                <h3 className="text-base font-black text-[#1E293B] tracking-tight">Patient Documents</h3>
                                <div className="flex items-center gap-2">
                                    <span className="px-2 py-0.5 bg-slate-100 text-[#64748B] text-[9px] font-black rounded-md">{patient.documents?.length || 0} Files</span>
                                </div>
                            </div>

                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                                {Array.isArray(patient.documents) && patient.documents.map((doc) => (
                                    <div key={doc.id} className="p-3 border border-slate-100 rounded-2xl hover:border-brand-start/20 transition-all group flex items-center justify-between">
                                        <div className="flex items-center gap-3">
                                            <div className={`w-10 h-10 rounded-xl flex items-center justify-center ${
                                                doc.type === 'PDF' ? 'bg-rose-50 text-rose-500' : 
                                                doc.type === 'Image' ? 'bg-blue-50 text-blue-500' : 'bg-brand-start/10 text-brand-start'
                                            }`}>
                                                {doc.type === 'PDF' ? <FileText size={18} /> : 
                                                 doc.type === 'Image' ? <Image size={18} /> : <FileDigit size={18} />}
                                            </div>
                                            <div>
                                                <p className="text-xs font-black text-[#1E293B] line-clamp-1">{doc.name}</p>
                                                <p className="text-[10px] font-bold text-slate-400">{doc.date} • {doc.size}</p>
                                            </div>
                                        </div>
                                        <button 
                                            onClick={() => handleDocumentDownload(doc.name)}
                                            className="p-2 text-slate-300 hover:text-brand-start transition-colors"
                                        >
                                            <Download size={16} />
                                        </button>
                                    </div>
                                ))}
                                {(!patient.documents || patient.documents.length === 0) && (
                                    <div className="col-span-full py-6 text-center border-2 border-dashed border-slate-50 rounded-2xl">
                                        <p className="text-xs font-bold text-slate-400">No documents uploaded yet</p>
                                    </div>
                                )}
                            </div>
                        </div>
                    </div>
                </div>
            </div>

            {/* Full Record Modal */}
            {showFullRecord && (
                <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 lg:p-10 animate-in fade-in duration-200">
                    <div className="absolute inset-0 bg-slate-900/60 backdrop-blur-sm" onClick={() => setShowFullRecord(false)}></div>
                    <div className="relative bg-white w-full max-w-5xl max-h-[90vh] rounded-[40px] shadow-2xl flex flex-col overflow-hidden border border-white/20">
                        
                        {/* Modal Header */}
                        <div className="p-8 border-b border-slate-100 flex items-center justify-between shrink-0">
                            <div>
                                <h2 className="text-2xl font-black text-[#1E293B] tracking-tight">Full Clinical Record</h2>
                                <p className="text-xs font-bold text-[#64748B] mt-1 uppercase tracking-widest">{patient.name} • {patient.id}</p>
                            </div>
                            <button 
                                onClick={() => setShowFullRecord(false)}
                                className="w-12 h-12 rounded-2xl bg-slate-50 text-[#1E293B] flex items-center justify-center hover:bg-slate-100 hover:rotate-90 transition-all border border-slate-100"
                            >
                                <X size={24} />
                            </button>
                        </div>

                        {/* Modal Content */}
                        <div className="flex-grow overflow-y-auto p-8 custom-scrollbar">
                            
                            {/* Top Detail Bar: Essential Clinical Info */}
                            <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-10 p-6 bg-slate-50 rounded-[32px] border border-slate-100">
                                <div>
                                    <p className="text-[9px] font-black uppercase text-[#94A3B8] tracking-widest mb-1">Age / Gender</p>
                                    <p className="font-black text-[#1E293B] text-sm">{patient.age} Yrs / {patient.gender}</p>
                                </div>
                                <div>
                                    <p className="text-[9px] font-black uppercase text-[#94A3B8] tracking-widest mb-1">Phone / Email</p>
                                    <p className="font-bold text-[#1E293B] text-sm">{patient.phone}</p>
                                </div>
                                <div>
                                    <p className="text-[9px] font-black uppercase text-[#94A3B8] tracking-widest mb-1">Registration</p>
                                    <p className="font-bold text-[#1E293B] text-sm">{patient.joinDate}</p>
                                </div>
                                <div>
                                    <p className="text-[9px] font-black uppercase text-[#94A3B8] tracking-widest mb-1">Department</p>
                                    <p className="font-black text-brand-start text-sm">{patient.department}</p>
                                </div>
                            </div>

                            <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
                                
                                {/* Left Side: Detailed Vitals History */}
                                <div className="lg:col-span-2 space-y-8">
                                    <section>
                                        <div className="flex items-center gap-2 mb-4">
                                            <Activity className="text-brand-start" size={18} />
                                            <h4 className="text-xs font-black uppercase tracking-widest text-[#1E293B]">Historical Vitals Log</h4>
                                        </div>
                                        <div className="border border-slate-100 rounded-[24px] overflow-hidden">
                                            <table className="w-full text-left text-[12px]">
                                                <thead className="bg-slate-50 border-b border-slate-100">
                                                    <tr>
                                                        <th className="p-4 font-black text-[#64748B] uppercase tracking-tighter">Date</th>
                                                        <th className="p-4 font-black text-[#64748B] uppercase tracking-tighter">BP</th>
                                                        <th className="p-4 font-black text-[#64748B] uppercase tracking-tighter">Sugar</th>
                                                        <th className="p-4 font-black text-[#64748B] uppercase tracking-tighter">Weight</th>
                                                        <th className="p-4 font-black text-[#64748B] uppercase tracking-tighter text-right">Fever</th>
                                                    </tr>
                                                </thead>
                                                <tbody className="divide-y divide-slate-50">
                                                    {Array.isArray(patient.vitalsHistory) && patient.vitalsHistory.map((vh, i) => (
                                                        <tr key={i} className="hover:bg-slate-50/50">
                                                            <td className="p-4 font-bold text-[#1E293B]">{vh.date}</td>
                                                            <td className="p-4 font-medium text-slate-600">{vh.bp} mmHg</td>
                                                            <td className="p-4 font-medium text-slate-600">{vh.sugar} mg/dL</td>
                                                            <td className="p-4 font-medium text-slate-600">{vh.weight} kg</td>
                                                            <td className="p-4 font-black text-rose-500 text-right">{vh.fever}°F</td>
                                                        </tr>
                                                    ))}
                                                    <tr className="bg-brand-start/5">
                                                        <td className="p-4 font-black text-brand-start">Current</td>
                                                        <td className="p-4 font-black text-brand-start">{patient.vitals?.bp}</td>
                                                        <td className="p-4 font-black text-brand-start">{patient.vitals?.sugar}</td>
                                                        <td className="p-4 font-black text-brand-start">{patient.vitals?.weight}</td>
                                                        <td className="p-4 font-black text-brand-start text-right">{patient.vitals?.fever}°F</td>
                                                    </tr>
                                                </tbody>
                                            </table>
                                        </div>
                                    </section>

                                    <section>
                                        <div className="flex items-center gap-2 mb-4">
                                            <ClipboardList className="text-brand-start" size={18} />
                                            <h4 className="text-xs font-black uppercase tracking-widest text-[#1E293B]">Clinical Physician Notes</h4>
                                        </div>
                                        <div className="bg-slate-50 p-6 rounded-[24px] border-l-4 border-brand-start italic text-sm text-slate-600 leading-relaxed shadow-inner">
                                            "{patient.clinicalNotes || "No specific physician notes recorded for this patient."}"
                                        </div>
                                    </section>
                                </div>

                                {/* Right Side: Compact Summary & Stats */}
                                <div className="space-y-6">
                                    <div className="bg-brand-start/10 p-6 rounded-[32px] border border-brand-start/20 text-center">
                                        <p className="text-[10px] font-black uppercase tracking-widest text-brand-start mb-2">Total Visit Experience</p>
                                        <div className="text-4xl font-black text-brand-start">{patient.visitCount}</div>
                                        <p className="text-[11px] font-bold text-slate-500 mt-2">Visits maintained since {patient.joinDate}</p>
                                    </div>

                                    <div className="bg-white p-6 rounded-[32px] border border-slate-100 shadow-sm space-y-4">
                                        <h5 className="text-[10px] font-black uppercase tracking-widest text-[#1E293B]">Module Summary</h5>
                                        <div className="flex justify-between items-center text-xs">
                                            <span className="font-bold text-slate-400">Prescriptions</span>
                                            <span className="font-black text-[#1E293B]">{prescriptions.length} Records</span>
                                        </div>
                                        <div className="flex justify-between items-center text-xs">
                                            <span className="font-bold text-slate-400">Follow-ups</span>
                                            <span className="font-black text-[#1E293B]">{followUps.length} Pending</span>
                                        </div>
                                        <div className="flex justify-between items-center text-xs">
                                            <span className="font-bold text-slate-400">Lab Documents</span>
                                            <span className="font-black text-[#1E293B]">{patient.documents?.length || 0} Files</span>
                                        </div>
                                    </div>

                                    <button 
                                        onClick={handleDownloadRecord}
                                        className="w-full py-4 bg-brand-start text-white rounded-2xl font-black text-xs uppercase tracking-widest flex items-center justify-center gap-2 shadow-xl shadow-brand-start/30 hover:scale-[1.02] transition-all"
                                    >
                                        <Download size={16} /> Download Full PDF Record
                                    </button>
                                </div>

                            </div>
                        </div>
                    </div>
                </div>
            )}
            {/* --- PROFESSIONAL PRINTABLE MEDICAL REPORT (Print Only) --- */}
            <div className="print-only medical-report-page bg-white">
                <div className="report-header">
                    <div className="flex justify-between items-start">
                        <div>
                            <h1 className="text-3xl font-black text-brand-start tracking-tight">MEDOHO CLINICAL RECORD</h1>
                            <p className="text-sm font-bold text-slate-500 uppercase tracking-widest mt-1">Official Medical Report</p>
                        </div>
                        <div className="text-right">
                            <p className="text-xl font-black text-slate-800 tracking-tight">{patient.id}</p>
                            <p className="text-[10px] font-bold text-slate-400">Generated on: {new Date().toLocaleDateString()}</p>
                        </div>
                    </div>
                </div>

                <div className="report-section">
                    <div className="report-section-title">Patient Profile</div>
                    <div className="report-grid p-4 border border-slate-100 rounded-xl">
                        <div>
                            <p className="report-label">Full Name</p>
                            <p className="report-value">{patient.name}</p>
                        </div>
                        <div>
                            <p className="report-label">Age / Gender</p>
                            <p className="report-value">{patient.age} Years / {patient.gender}</p>
                        </div>
                        <div>
                            <p className="report-label">Contact Number</p>
                            <p className="report-value">{patient.phone}</p>
                        </div>
                        <div>
                            <p className="report-label">Registration Date</p>
                            <p className="report-value">{patient.joinDate}</p>
                        </div>
                    </div>
                </div>

                <div className="report-section">
                    <div className="report-section-title">Current Clinical Summary</div>
                    <div className="p-4 bg-slate-50 border border-slate-100 rounded-xl space-y-4">
                        <div>
                            <p className="report-label">Department / Specialist</p>
                            <p className="report-value">{patient.department}</p>
                        </div>
                        <div>
                            <p className="report-label">Chief Complaint / Symptoms</p>
                            <p className="font-medium text-sm leading-relaxed">{patient.symptoms || 'None recorded.'}</p>
                        </div>
                    </div>
                </div>

                <div className="report-section">
                    <div className="report-section-title">Latest Physiological Parameters (Vitals)</div>
                    <div className="grid grid-cols-4 gap-4">
                        <div className="vital-card">
                            <p className="report-label">Temp</p>
                            <p className="report-value">{patient.vitals?.fever}°F</p>
                        </div>
                        <div className="vital-card">
                            <p className="report-label">BP</p>
                            <p className="report-value">{patient.vitals?.bp} mmHg</p>
                        </div>
                        <div className="vital-card">
                            <p className="report-label">Sugar</p>
                            <p className="report-value">{patient.vitals?.sugar} mg/dL</p>
                        </div>
                        <div className="vital-card">
                            <p className="report-label">Weight</p>
                            <p className="report-value">{patient.vitals?.weight} kg</p>
                        </div>
                    </div>
                </div>

                <div className="report-section">
                    <div className="report-section-title">Medication History (Prescriptions)</div>
                    <table className="w-full">
                        <thead>
                            <tr>
                                <th>Date</th>
                                <th>Diagnosis</th>
                                <th>Medicine Details</th>
                                <th>Doctor</th>
                            </tr>
                        </thead>
                        <tbody>
                            {prescriptions.map((rx) => (
                                <tr key={rx.id}>
                                    <td>{rx.date}</td>
                                    <td className="font-bold">{rx.diagnosis}</td>
                                    <td>
                                        <ul className="list-disc list-inside text-[9px]">
                                            {rx.medicines?.map((m, i) => (
                                                <li key={i}>{m.name} ({m.dose})</li>
                                            ))}
                                        </ul>
                                    </td>
                                    <td>{rx.doctorName}</td>
                                </tr>
                            ))}
                            {prescriptions.length === 0 && (
                                <tr><td colSpan="4" className="text-center py-4 italic text-slate-400">No prescription history found.</td></tr>
                            )}
                        </tbody>
                    </table>
                </div>

                <div className="report-section">
                    <div className="report-section-title">Physician Notes</div>
                    <div className="p-5 italic border-l-4 border-slate-200 bg-slate-50 text-sm">
                        {patient.clinicalNotes || "No specific physician notes recorded for this patient file."}
                    </div>
                </div>

                <div className="mt-20 pt-10 border-top border-slate-100 flex justify-between items-end">
                    <div className="text-center">
                        <div className="w-32 h-[1px] bg-slate-300 mb-2"></div>
                        <p className="text-[9px] font-bold text-slate-400">Authorized Signature</p>
                    </div>
                    <div className="text-right">
                        <p className="text-[10px] font-black text-brand-start">MEDOHO HEALTHCARE SYSTEMS</p>
                        <p className="text-[8px] font-bold text-slate-400 italic">This is a system-generated digital clinical record.</p>
                    </div>
                </div>
            </div>
        </div>
    );
};

const VitalBox = ({ label, value, icon }) => (
    <div className="flex flex-col gap-2">
        <div className="flex items-center gap-2">
            {icon}
            <span className="text-[10px] font-black uppercase tracking-widest text-[#94A3B8]">{label}</span>
        </div>
        <p className="text-2xl font-black text-[#1E293B] tracking-tight ml-7">{value}</p>
    </div>
);

export default PatientProfilePage;
