import { useEffect, useMemo, useState } from 'react';
import { CheckCircle2, Clock3, ShieldCheck, XCircle } from 'lucide-react';
import {
  getKycOverview,
  getKycSubmissions,
  getOrganizationProfile,
  setOrganizationKycStatus,
  updateKycStatus
} from './mockKycStore';

const statusPill = {
  Pending: 'bg-amber-50 text-amber-700 border-amber-100',
  Verified: 'bg-emerald-50 text-emerald-700 border-emerald-100',
  Rejected: 'bg-rose-50 text-rose-700 border-rose-100'
};

const KycAdminReviewPage = () => {
  const [records, setRecords] = useState([]);
  const [reasonById, setReasonById] = useState({});
  const [orgKycStatus, setOrgKyc] = useState('Pending');

  const refresh = () => {
    setRecords(getKycSubmissions());
    setOrgKyc(getOrganizationProfile().kycStatus || 'Pending');
  };

  useEffect(() => {
    refresh();
  }, []);

  const overview = useMemo(() => getKycOverview(), [records]);

  const handleApprove = (id) => {
    updateKycStatus(id, 'Verified');
    refresh();
  };

  const handleReject = (id) => {
    updateKycStatus(id, 'Rejected', reasonById[id] || 'Invalid or incomplete documents.');
    refresh();
  };

  const handleOrgStatus = (status) => {
    setOrganizationKycStatus(status);
    refresh();
  };

  return (
    <div className="min-h-screen bg-[#F8FAFC] p-8 lg:p-10">
      <div className="max-w-[1440px] mx-auto space-y-8">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div>
            <h1 className="text-3xl font-black text-[#1E293B] tracking-tight mb-2">KYC Approval Dashboard</h1>
            <p className="text-[#64748B] font-medium">Review doctor, patient and staff submissions with actioned decisions.</p>
          </div>
          <div className="bg-white border border-[#E2E8F0] rounded-2xl px-5 py-3 shadow-sm">
            <p className="text-[10px] font-black uppercase tracking-widest text-[#94A3B8]">Organization KYC</p>
            <div className="mt-2 flex gap-2">
              {['Pending', 'Verified', 'Rejected'].map((status) => (
                <button
                  key={status}
                  onClick={() => handleOrgStatus(status)}
                  className={`px-3 py-1 text-xs rounded-full border font-black uppercase tracking-wider ${statusPill[status]} ${
                    orgKycStatus === status ? 'ring-2 ring-offset-1 ring-slate-300' : ''
                  }`}
                >
                  {status}
                </button>
              ))}
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-4 gap-5">
          <div className="bg-white border border-[#E2E8F0] rounded-2xl p-5">
            <p className="text-xs text-[#64748B] font-bold">Total</p>
            <p className="text-3xl font-black text-[#1E293B]">{overview.total}</p>
          </div>
          <div className="bg-white border border-[#E2E8F0] rounded-2xl p-5">
            <p className="text-xs text-[#64748B] font-bold">Pending</p>
            <p className="text-3xl font-black text-amber-600">{overview.pending}</p>
          </div>
          <div className="bg-white border border-[#E2E8F0] rounded-2xl p-5">
            <p className="text-xs text-[#64748B] font-bold">Verified</p>
            <p className="text-3xl font-black text-emerald-600">{overview.verified}</p>
          </div>
          <div className="bg-white border border-[#E2E8F0] rounded-2xl p-5">
            <p className="text-xs text-[#64748B] font-bold">Rejected</p>
            <p className="text-3xl font-black text-rose-600">{overview.rejected}</p>
          </div>
        </div>

        <div className="space-y-4">
          {records.map((item) => (
            <div key={item.id} className="bg-white border border-[#E2E8F0] rounded-[24px] p-6 shadow-sm">
              <div className="flex flex-col xl:flex-row xl:items-center justify-between gap-4">
                <div>
                  <div className="flex items-center gap-3">
                    <h2 className="text-xl font-black text-[#1E293B]">{item.entityName}</h2>
                    <span className={`px-3 py-1 text-xs rounded-full border font-black uppercase tracking-wider ${statusPill[item.status]}`}>
                      {item.status === 'Pending' && <Clock3 size={12} className="inline mr-1" />}
                      {item.status === 'Verified' && <CheckCircle2 size={12} className="inline mr-1" />}
                      {item.status === 'Rejected' && <XCircle size={12} className="inline mr-1" />}
                      {item.status}
                    </span>
                  </div>
                  <p className="text-sm font-bold text-[#64748B] mt-1">{item.role}</p>
                  <p className="text-sm text-[#64748B]">Submitted on {new Date(item.submittedAt).toLocaleString()}</p>
                </div>

                <div className="flex flex-wrap gap-2">
                  {item.documents.map((doc) => (
                    <span key={`${item.id}-${doc.type}`} className="text-xs font-bold bg-slate-50 border border-slate-200 rounded-full px-3 py-1 text-[#475569]">
                      {doc.type}: {doc.fileName}
                    </span>
                  ))}
                </div>
              </div>

              <div className="mt-4 grid grid-cols-1 xl:grid-cols-3 gap-3">
                <input
                  value={reasonById[item.id] || ''}
                  onChange={(e) => setReasonById((prev) => ({ ...prev, [item.id]: e.target.value }))}
                  placeholder="Rejection reason (if needed)"
                  className="xl:col-span-2 border border-[#E2E8F0] rounded-xl px-4 py-2.5 font-medium outline-none"
                />
                <div className="flex gap-2">
                  <button
                    onClick={() => handleApprove(item.id)}
                    className="flex-1 py-2.5 rounded-xl bg-emerald-600 text-white text-xs font-black uppercase tracking-wider flex items-center justify-center gap-1.5"
                  >
                    <ShieldCheck size={14} /> Approve
                  </button>
                  <button
                    onClick={() => handleReject(item.id)}
                    className="flex-1 py-2.5 rounded-xl bg-rose-600 text-white text-xs font-black uppercase tracking-wider"
                  >
                    Reject
                  </button>
                </div>
              </div>

              {item.status === 'Rejected' && (
                <p className="mt-3 text-sm text-rose-700 bg-rose-50 border border-rose-100 rounded-xl px-3 py-2">
                  Last rejection reason: {item.rejectionReason || 'Not provided'}
                </p>
              )}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};

export default KycAdminReviewPage;
