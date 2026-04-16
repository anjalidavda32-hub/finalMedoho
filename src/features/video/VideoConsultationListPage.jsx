import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { Search, Filter, Video, RefreshCw, Clock, CheckCircle2, AlertCircle, Users, Download } from 'lucide-react';
import { getConsultationList, updateConsultationStatus, resetConsultations } from './videoStore';
import ConsultationCard from './components/ConsultationCard';
import ExcelJS from 'exceljs';
import { matchesMultiWordQuery } from '../../utils/textSearch';
import { isDateInExportRange, exportRangeLabel } from '../../utils/exportDateRange';
import ExportRangePickerModal from '../../components/ExportRangePickerModal';

const VideoConsultationListPage = () => {
    const navigate = useNavigate();
    const [consultations, setConsultations] = useState([]);
    const [searchTerm, setSearchTerm] = useState('');
    const [statusFilter, setStatusFilter] = useState('All');
    const [selectedDate, setSelectedDate] = useState('');
    const [exportPickerOpen, setExportPickerOpen] = useState(false);

    useEffect(() => {
        setConsultations(getConsultationList());
    }, []);

    const handleStartCall = (id) => {
        console.log('Button Clicked: Start Call for ID', id);
        navigate(`/video-consultation/room/${id}`);
    };

    const handleReject = (id) => {
        console.log('Button Clicked: Reject for ID', id);
        if (window.confirm('Are you sure you want to reject this consultation?')) {
            updateConsultationStatus(id, 'Rejected');
            setConsultations(getConsultationList());
        }
    };

    const handleExport = async (exportTimeRange) => {
        const data = filteredConsultations.filter((c) =>
            isDateInExportRange(c.date, exportTimeRange)
        );
        if (data.length === 0) {
            alert('No data in the selected time range to export. Try a different range or adjust filters.');
            return;
        }

        try {
            const workbook = new ExcelJS.Workbook();
            const worksheet = workbook.addWorksheet('Clinical Consultations');

            // Define high-density columns
            worksheet.columns = [
                { header: 'ID', key: 'id', width: 12 },
                { header: 'PATIENT NAME', key: 'name', width: 25 },
                { header: 'AGE', key: 'age', width: 8 },
                { header: 'GENDER', key: 'gender', width: 10 },
                { header: 'CONTACT', key: 'phone', width: 18 },
                { header: 'ASSIGNED DOCTOR', key: 'doctor', width: 22 },
                { header: 'SESSION DATE', key: 'date', width: 15 },
                { header: 'TIME SLOT', key: 'time', width: 12 },
                { header: 'VISIT STATUS', key: 'status', width: 15 },
                { header: 'CHIEF COMPLAINT', key: 'reason', width: 35 },
                { header: 'CLINICAL OBSERVATIONS', key: 'notes', width: 40 },
                { header: 'MEDICINE COUNT', key: 'presCount', width: 18 },
                { header: 'NEXT VISIT', key: 'followUp', width: 15 },
                { header: 'REFERRAL SPECIALIST', key: 'referral', width: 25 }
            ];

            // Style Header Row (Medoho Brand Theme)
            const headerRow = worksheet.getRow(1);
            headerRow.height = 30;
            headerRow.eachCell((cell) => {
                cell.fill = {
                    type: 'pattern',
                    pattern: 'solid',
                    fgColor: { argb: 'FF1A6B8A' } // Medoho Navy
                };
                cell.font = {
                    bold: true,
                    color: { argb: 'FFFFFFFF' },
                    size: 11
                };
                cell.alignment = { vertical: 'middle', horizontal: 'center' };
                cell.border = {
                    bottom: { style: 'thin', color: { argb: 'FF2AB5B5' } }
                };
            });

            // Populate Data
            data.forEach(c => {
                const row = worksheet.addRow({
                    id: c.id,
                    name: c.patientInfo.name,
                    age: c.patientInfo.age,
                    gender: c.patientInfo.gender,
                    phone: c.patientInfo.phone || 'N/A',
                    doctor: c.doctorName,
                    date: c.date,
                    time: c.timeSlot,
                    status: c.status,
                    reason: c.reason || 'N/A',
                    notes: c.notes || 'N/A',
                    presCount: c.prescription?.length || 0,
                    followUp: c.followUp?.date || 'N/A',
                    referral: c.referral?.doctorName || 'N/A'
                });

                // Conditional styling for Status
                const statusCell = row.getCell('status');
                if (c.status === 'Completed') statusCell.font = { color: { argb: 'FF10B981' }, bold: true };
                if (c.status === 'Rejected') statusCell.font = { color: { argb: 'FFEF4444' }, bold: true };
                if (c.status === 'Pending') statusCell.font = { color: { argb: 'FFF59E0B' }, bold: true };

                row.alignment = { vertical: 'middle', horizontal: 'left' };
                row.height = 25;
            });

            // Generate and Download File
            const buffer = await workbook.xlsx.writeBuffer();
            const blob = new Blob([buffer], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' });
            const url = URL.createObjectURL(blob);
            const anchor = document.createElement('a');
            anchor.href = url;
            anchor.download = `Medoho_Video_Consultations_${exportRangeLabel(exportTimeRange)}_${new Date().toISOString().split('T')[0]}.xlsx`;
            anchor.click();
            URL.revokeObjectURL(url);
        } catch (error) {
            console.error('Excel Export Error:', error);
            alert('Failed to generate Excel file.');
        }
    };



    const filteredConsultations = consultations.filter(c => {
        const matchesSearch = matchesMultiWordQuery(c.patientInfo.name, searchTerm);
        const matchesStatus = statusFilter === 'All' || c.status === statusFilter;
        const matchesDate = !selectedDate || c.date === selectedDate;
        return matchesSearch && matchesStatus && matchesDate;
    });

    return (
        <div className="min-h-screen bg-[#F8FAFC] p-8 lg:p-10">
            <ExportRangePickerModal
                open={exportPickerOpen}
                onClose={() => setExportPickerOpen(false)}
                onSelectRange={(preset) => void handleExport(preset)}
            />
            <div className="max-w-[1440px] mx-auto">
                
                {/* Header */}
                <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-6 mb-10">
                    <div>
                        <h1 className="text-4xl font-black text-[#1E293B] tracking-tight mb-2 flex items-center gap-3">
                            <Video className="text-brand-start" size={36} />
                            Video Consultations
                        </h1>
                        <p className="text-[#64748B] font-medium text-lg">Manage and respond to virtual clinical sessions in real-time.</p>
                    </div>
                    <button 
                        type="button"
                        onClick={() => setExportPickerOpen(true)}
                        className="bg-gradient-to-r from-[#1a6b8a] to-[#2ab5b5] text-white px-8 py-4 rounded-full flex items-center justify-center gap-3 transition-all hover:scale-105 active:scale-95 shadow-xl shadow-[#1a6b8a]/20 group w-full md:w-auto"
                    >
                        <Download size={20} className="group-hover:translate-y-0.5 transition-transform" />
                        <span className="text-[14px] font-black tracking-widest uppercase">Download</span>
                    </button>
                </div>

                {/* Stat Cards Section matching reference design */}
                <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-8 mb-12">
                    <div className="bg-white rounded-[2rem] border border-[#E2E8F0] shadow-sm p-8 flex items-center gap-6 transition-all hover:shadow-xl hover:shadow-slate-200/50 group">
                        <div className="w-16 h-16 bg-amber-50 text-amber-500 rounded-2xl flex items-center justify-center shrink-0 group-hover:scale-110 transition-transform">
                            <Clock size={24} strokeWidth={2.5} />
                        </div>
                        <div>
                            <p className="text-[11px] font-black text-[#94A3B8] uppercase tracking-[0.2em] mb-1.5 leading-none">Pending Today</p>
                            <h3 className="text-3xl font-black text-[#1E293B] tracking-tight">5</h3>
                        </div>
                    </div>

                    <div className="bg-white rounded-[2rem] border border-[#E2E8F0] shadow-sm p-8 flex items-center gap-6 transition-all hover:shadow-xl hover:shadow-slate-200/50 group">
                        <div className="w-16 h-16 bg-emerald-50 text-emerald-500 rounded-2xl flex items-center justify-center shrink-0 group-hover:scale-110 transition-transform">
                            <CheckCircle2 size={24} strokeWidth={2.5} />
                        </div>
                        <div>
                            <p className="text-[11px] font-black text-[#94A3B8] uppercase tracking-[0.2em] mb-1.5 leading-none">Completed</p>
                            <h3 className="text-3xl font-black text-[#1E293B] tracking-tight">28</h3>
                        </div>
                    </div>

                    <div className="bg-white rounded-[2rem] border border-[#E2E8F0] shadow-sm p-8 flex items-center gap-6 transition-all hover:shadow-xl hover:shadow-slate-200/50 group">
                        <div className="w-16 h-16 bg-rose-50 text-rose-500 rounded-2xl flex items-center justify-center shrink-0 group-hover:scale-110 transition-transform">
                            <AlertCircle size={24} strokeWidth={2.5} />
                        </div>
                        <div>
                            <p className="text-[11px] font-black text-[#94A3B8] uppercase tracking-[0.2em] mb-1.5 leading-none">Missed Visits</p>
                            <h3 className="text-3xl font-black text-[#1E293B] tracking-tight">3</h3>
                        </div>
                    </div>

                    <div className="bg-white rounded-[2rem] border border-[#E2E8F0] shadow-sm p-8 flex items-center gap-6 transition-all hover:shadow-xl hover:shadow-slate-200/50 group">
                        <div className="w-16 h-16 bg-blue-50 text-blue-500 rounded-2xl flex items-center justify-center shrink-0 group-hover:scale-110 transition-transform">
                            <Users size={24} strokeWidth={2.5} />
                        </div>
                        <div>
                            <p className="text-[11px] font-black text-[#94A3B8] uppercase tracking-[0.2em] mb-1.5 leading-none">Total Managed</p>
                            <h3 className="text-3xl font-black text-[#1E293B] tracking-tight">156</h3>
                        </div>
                    </div>
                </div>

                {/* Filters */}
                <div className="bg-white rounded-[28px] border border-[#E2E8F0] shadow-sm p-6 mb-8 flex flex-col xl:flex-row gap-6 items-center justify-between">
                    <div className="relative w-full xl:w-96 group">
                        <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-[#94A3B8] group-focus-within:text-brand-start transition-colors" size={18} />
                        <input
                            type="text"
                            placeholder="Search by patient name..."
                            value={searchTerm}
                            onChange={(e) => setSearchTerm(e.target.value)}
                            className="w-full bg-[#F8FAFC] border border-[#E2E8F0] rounded-xl py-3 px-12 outline-none text-sm focus:border-brand-start focus:ring-4 focus:ring-brand-start/10 transition-all font-medium text-[#1E293B]"
                        />
                    </div>
                    <div className="flex flex-wrap items-center gap-4 w-full xl:w-auto">
                        <div className="flex items-center gap-2 bg-[#F8FAFC] border border-[#E2E8F0] rounded-xl px-4 py-2 group focus-within:border-brand-start transition-all">
                            <Search className="text-[#94A3B8] group-focus-within:text-brand-start" size={16} />
                            <span className="text-xs font-black text-[#94A3B8] uppercase tracking-wider">Date:</span>
                            <input 
                                type="date" 
                                value={selectedDate}
                                onChange={(e) => setSelectedDate(e.target.value)}
                                className="bg-transparent border-none outline-none text-sm font-bold text-[#475569] cursor-pointer"
                            />
                            {selectedDate && (
                                <button onClick={() => setSelectedDate('')} className="text-slate-400 hover:text-rose-500 transition-colors">
                                    <RefreshCw size={14} />
                                </button>
                            )}
                        </div>
                        <div className="flex items-center gap-2 bg-[#F8FAFC] border border-[#E2E8F0] rounded-xl px-4 py-2.5">
                            <Filter size={18} className="text-[#94A3B8]" />
                            <select
                                value={statusFilter}
                                onChange={(e) => setStatusFilter(e.target.value)}
                                className="bg-transparent border-none outline-none text-sm font-bold text-[#475569] cursor-pointer"
                            >
                                <option value="All">All Status</option>
                                <option value="Pending">Pending</option>
                                <option value="Completed">Completed</option>
                                <option value="Rejected">Rejected</option>
                            </select>
                        </div>
                    </div>
                </div>

                {/* List */}
                <div className="space-y-4">
                    {filteredConsultations.length === 0 ? (
                        <div className="bg-white rounded-[28px] border border-[#E2E8F0] p-20 text-center">
                            <Video size={48} className="mx-auto text-slate-200 mb-4" />
                            <p className="text-[#64748B] font-black text-lg">No consultations found</p>
                            <p className="text-[#94A3B8] text-sm mt-1 font-bold">Try adjusting your search or filters</p>
                        </div>
                    ) : (
                        filteredConsultations.map(consultation => (
                            <ConsultationCard 
                                key={consultation.id} 
                                consultation={consultation} 
                                onStart={handleStartCall}
                                onReject={handleReject}
                            />
                        ))
                    )}
                </div>
            </div>
        </div>
    );
};

export default VideoConsultationListPage;
