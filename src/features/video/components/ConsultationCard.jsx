// src/features/video/components/ConsultationCard.jsx
import React from 'react';
import { Video, XCircle, User, Calendar, Clock, Phone, Info } from 'lucide-react';

const ConsultationCard = ({ consultation, onStart, onReject }) => {
    const { patientInfo, doctorName, date, timeSlot, reason, status } = consultation;

    const getStatusStyle = () => {
        switch (status) {
            case 'Pending':
                return 'bg-amber-50 text-amber-600 border-amber-100';
            case 'Completed':
                return 'bg-emerald-50 text-emerald-600 border-emerald-100';
            case 'Rejected':
                return 'bg-red-50 text-red-600 border-red-100';
            default:
                return 'bg-slate-50 text-slate-600 border-slate-100';
        }
    };

    return (
        <div className="bg-white rounded-[24px] border border-[#E2E8F0] p-6 shadow-sm hover:shadow-md transition-all duration-300 mb-6 group">
            <div className="flex flex-col xl:flex-row gap-8 items-center">
                
                {/* Left Side: Patient Info */}
                <div className="flex-1 w-full border-b xl:border-b-0 xl:border-r border-[#F1F5F9] pb-6 xl:pb-0 xl:pr-8">
                    <div className="flex items-center gap-4 mb-4">
                        <div className="w-14 h-14 rounded-2xl bg-brand-start/10 text-brand-start flex items-center justify-center font-black text-lg shadow-inner border border-white">
                            {patientInfo.name.substring(0, 2).toUpperCase()}
                        </div>
                        <div>
                            <h3 className="text-lg font-black text-[#1E293B] group-hover:text-brand-start transition-colors">{patientInfo.name}</h3>
                            <div className="flex items-center gap-2 mt-1">
                                <span className="text-[11px] font-black uppercase tracking-wider text-[#64748B] bg-slate-100 px-2 py-0.5 rounded-md">
                                    {patientInfo.age} Yrs • {patientInfo.gender}
                                </span>
                            </div>
                        </div>
                    </div>
                    <div className="flex items-center gap-2 text-[#64748B] text-sm font-bold">
                        <Phone size={14} className="text-brand-start" />
                        <span>{patientInfo.phone}</span>
                    </div>
                </div>

                {/* Middle: Consultation Info */}
                <div className="flex-[1.5] w-full border-b xl:border-b-0 xl:border-r border-[#F1F5F9] pb-6 xl:pb-0 xl:pr-8">
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        <div className="space-y-3">
                            <div className="flex items-center gap-2 text-[13px] font-bold text-[#475569]">
                                <User size={16} className="text-brand-start" />
                                <span className="opacity-70">Doctor:</span>
                                <span className="text-[#1E293B]">{(doctorName || '').trim() || '—'}</span>
                            </div>
                            <div className="flex items-center gap-2 text-[13px] font-bold text-[#475569]">
                                <Calendar size={16} className="text-brand-start" />
                                <span className="opacity-70">Date:</span>
                                <span className="text-[#1E293B]">{date}</span>
                            </div>
                        </div>
                        <div className="space-y-3">
                            <div className="flex items-center gap-2 text-[13px] font-bold text-[#475569]">
                                <Clock size={16} className="text-brand-start" />
                                <span className="opacity-70">Slot:</span>
                                <span className="text-[#1E293B]">{timeSlot}</span>
                            </div>
                            <div className="flex items-center gap-2 text-[13px] font-bold text-[#475569]">
                                <Info size={16} className="text-brand-start" />
                                <span className="opacity-70">Reason:</span>
                                <span className="text-[#1E293B] truncate max-w-[150px]">{reason}</span>
                            </div>
                        </div>
                    </div>
                    <div className="mt-4">
                        <span className={`px-3 py-1 rounded-full text-[10px] font-black uppercase tracking-widest border ${getStatusStyle()}`}>
                            {status}
                        </span>
                    </div>
                </div>

                {/* Right Side: Action Buttons */}
                <div className="w-full xl:w-64 flex flex-col sm:flex-row xl:flex-col gap-3 shrink-0 relative z-20">
                    <button
                        type="button"
                        disabled={status !== 'Pending'}
                        onClick={(e) => {
                            e.stopPropagation();
                            onStart(consultation.id);
                        }}
                        className={`flex-1 flex items-center justify-center gap-2 py-3.5 px-6 rounded-2xl font-black text-xs tracking-widest transition-all cursor-pointer ${
                            status === 'Pending' 
                            ? 'bg-brand-gradient text-white shadow-lg shadow-brand-start/20 hover:brightness-105 active:scale-95' 
                            : 'bg-slate-100 text-slate-400 cursor-not-allowed opacity-60'
                        }`}
                    >
                        <Video size={18} />
                        START CALL
                    </button>
                    <button
                        type="button"
                        disabled={status !== 'Pending'}
                        onClick={(e) => {
                            e.stopPropagation();
                            onReject(consultation.id);
                        }}
                        className={`flex-1 flex items-center justify-center gap-2 py-3.5 px-6 rounded-2xl font-black text-xs tracking-widest transition-all cursor-pointer ${
                            status === 'Pending'
                            ? 'bg-[#be123c] text-white shadow-lg shadow-rose-900/20 hover:bg-[#9f1239] active:scale-95'
                            : 'bg-slate-50 text-slate-300 border border-slate-100 cursor-not-allowed opacity-50'
                        }`}
                    >
                        <XCircle size={18} />
                        REJECT
                    </button>
                </div>
            </div>
        </div>
    );
};

export default ConsultationCard;
