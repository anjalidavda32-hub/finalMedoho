import { useMemo, useState } from 'react';
import { CheckCircle2, Clock3, FileUp, ShieldAlert, XCircle } from 'lucide-react';
import { getKycSubmissionByRole, upsertKycSubmission } from './mockKycStore';

const roleOptions = ['Doctor', 'Patient', 'Staff', 'Hospital Admin'];

const docsByRole = {
  Doctor: ['Medical License', 'Degree Certificate', 'Government ID', 'Profile Photo'],
  Patient: ['Aadhaar Card', 'Address Proof'],
  Staff: ['Government ID', 'Joining Letter'],
  'Hospital Admin': ['Government ID', 'Authorization Letter']
};

const statusTheme = {
  Pending: 'bg-amber-50 text-amber-700 border-amber-100',
  Verified: 'bg-emerald-50 text-emerald-700 border-emerald-100',
  Rejected: 'bg-rose-50 text-rose-700 border-rose-100'
};

const KycVerificationPage = () => {
  const [role, setRole] = useState('Doctor');
  const [entityName, setEntityName] = useState('');
  const [docs, setDocs] = useState({});
  const [feedback, setFeedback] = useState('');

  const existing = getKycSubmissionByRole(role);
  const docList = useMemo(() => docsByRole[role] || [], [role]);

  const canSubmit = entityName.trim().length > 2 && docList.every((doc) => docs[doc]?.trim());

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!canSubmit) return;

    upsertKycSubmission({
      role,
      entityName: entityName.trim(),
      entityType: role === 'Patient' ? 'individual' : 'individual',
      documents: docList.map((type) => ({ type, fileName: docs[type].trim() }))
    });
    setFeedback('KYC submitted successfully. Compliance team will review it shortly.');
  };

  return (
    <div className="min-h-screen bg-[#F8FAFC] p-8 lg:p-10">
      <div className="max-w-6xl mx-auto grid grid-cols-1 lg:grid-cols-5 gap-8">
        <div className="lg:col-span-3 bg-white border border-[#E2E8F0] rounded-[28px] p-8 shadow-sm">
          <h1 className="text-3xl font-black text-[#1E293B] tracking-tight mb-2">KYC Verification</h1>
          <p className="text-[#64748B] font-medium mb-8">
            Upload required KYC evidence for each role. Status will move from pending to verified after admin review.
          </p>

          <form onSubmit={handleSubmit} className="space-y-5">
            <div>
              <label className="text-xs font-black uppercase tracking-wider text-[#64748B]">Role</label>
              <select
                value={role}
                onChange={(e) => {
                  setRole(e.target.value);
                  setFeedback('');
                }}
                className="w-full mt-2 border border-[#E2E8F0] rounded-xl px-4 py-3 font-bold text-[#334155] outline-none"
              >
                {roleOptions.map((item) => (
                  <option key={item} value={item}>
                    {item}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="text-xs font-black uppercase tracking-wider text-[#64748B]">Entity Name</label>
              <input
                value={entityName}
                onChange={(e) => setEntityName(e.target.value)}
                placeholder={`Enter ${role} name`}
                className="w-full mt-2 border border-[#E2E8F0] rounded-xl px-4 py-3 font-bold text-[#334155] outline-none"
              />
            </div>

            {docList.map((docType) => (
              <div key={docType}>
                <label className="text-xs font-black uppercase tracking-wider text-[#64748B]">{docType}</label>
                <div className="relative mt-2">
                  <FileUp size={16} className="absolute left-4 top-1/2 -translate-y-1/2 text-[#94A3B8]" />
                  <input
                    value={docs[docType] || ''}
                    onChange={(e) => setDocs((prev) => ({ ...prev, [docType]: e.target.value }))}
                    placeholder={`Enter ${docType} file name (pdf/jpg/png)`}
                    className="w-full border border-[#E2E8F0] rounded-xl pl-11 pr-4 py-3 font-medium text-[#334155] outline-none"
                  />
                </div>
              </div>
            ))}

            <button
              type="submit"
              disabled={!canSubmit}
              className={`w-full py-3.5 rounded-xl text-white font-black tracking-wider ${
                canSubmit ? 'bg-brand-gradient' : 'bg-slate-300 cursor-not-allowed'
              }`}
            >
              Submit KYC
            </button>
          </form>

          {feedback && <p className="mt-4 text-sm font-bold text-emerald-600">{feedback}</p>}
        </div>

        <div className="lg:col-span-2 space-y-6">
          <div className="bg-white border border-[#E2E8F0] rounded-[28px] p-6 shadow-sm">
            <h2 className="text-lg font-black text-[#1E293B] mb-4">Current Status</h2>
            {!existing ? (
              <p className="text-sm text-[#64748B] font-medium">No submission for selected role yet.</p>
            ) : (
              <>
                <div className={`inline-flex items-center gap-2 px-3 py-1 rounded-full border text-xs font-black uppercase tracking-wider ${statusTheme[existing.status]}`}>
                  {existing.status === 'Pending' && <Clock3 size={14} />}
                  {existing.status === 'Verified' && <CheckCircle2 size={14} />}
                  {existing.status === 'Rejected' && <XCircle size={14} />}
                  {existing.status}
                </div>
                <p className="mt-3 text-sm text-[#475569]">
                  Last submitted: <span className="font-bold">{new Date(existing.submittedAt).toLocaleString()}</span>
                </p>
                {existing.status === 'Rejected' && (
                  <div className="mt-4 p-3 rounded-xl bg-rose-50 border border-rose-100 text-rose-700 text-sm font-medium">
                    Rejection reason: {existing.rejectionReason || 'Please resubmit valid documents.'}
                  </div>
                )}
              </>
            )}
          </div>

          <div className="bg-white border border-[#E2E8F0] rounded-[28px] p-6 shadow-sm">
            <h2 className="text-lg font-black text-[#1E293B] mb-3 flex items-center gap-2">
              <ShieldAlert size={18} className="text-brand-start" />
              Access Rule
            </h2>
            <p className="text-sm font-medium text-[#64748B] leading-relaxed">
              Doctor appointment booking and video consultation are enabled only after Doctor KYC and Organization KYC are verified.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};

export default KycVerificationPage;
