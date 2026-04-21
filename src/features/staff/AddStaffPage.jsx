import React, { useEffect, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { ArrowLeft, Save, BriefcaseMedical, ShieldCheck, User, Shield, X, Edit3, UserCheck, Key, Stethoscope, GraduationCap, Clock } from 'lucide-react';
import { addStaff, getStaffById, updateStaff } from './mockStaffStore';

const roles = [
    { id: 'Doctor', icon: <Stethoscope size={16} /> },
    { id: 'Admin', icon: <ShieldCheck size={16} /> },
    { id: 'Staff', icon: <User size={16} /> }
];

const defaultStaffRoleOptions = ['Nurse', 'Ward Boy', 'Receptionist', 'Lab Assistant', 'Pharmacist', 'Technician'];

const adminVerificationCredentialOptions = [
    '',
    'Degree / diploma certificate',
    'Professional body membership',
    'Government ID',
    'Background verification ref.',
    'Other'
];

/** Role-specific verification dropdown + field labels (Staff). */
const STAFF_VERIFICATION_CONFIG = {
    Pharmacist: {
        credentialOptions: [
            '',
            'PCI / state pharmacy council registration',
            'Retail drug license (Form 20)',
            'Wholesale drug license (Form 21)',
            'Hospital / IPD pharmacy authorization',
            'Other'
        ],
        qualificationLabel: 'Pharmacy qualifications',
        qualificationPlaceholder: 'B.Pharm / D.Pharm, institutional training',
        primaryId: {
            key: 'verificationReferenceId',
            label: 'Pharmacy council / PCI registration no.',
            placeholder: 'State / PCI registration number'
        },
        secondary: {
            key: 'drugLicenseFormNo',
            label: 'Drug license (Form 20 / 21) ref.',
            placeholder: 'Number as on retail or wholesale license'
        }
    },
    'Lab Assistant': {
        credentialOptions: [
            '',
            'DMLT / BMLT council registration',
            'State medical lab council',
            'NABL / quality training',
            'Other'
        ],
        qualificationLabel: 'Lab qualifications',
        qualificationPlaceholder: 'DMLT, BMLT, related diplomas',
        primaryId: {
            key: 'verificationReferenceId',
            label: 'Lab registration / certification no.',
            placeholder: 'Council or board registration number'
        }
    },
    Nurse: {
        credentialOptions: [
            '',
            'State nursing council (INC)',
            'Specialty certification',
            'BLS / ACLS',
            'Other'
        ],
        qualificationLabel: 'Nursing qualifications',
        qualificationPlaceholder: 'GNM, B.Sc Nursing, post-basic',
        primaryId: {
            key: 'nursingRegNo',
            label: 'Nursing council registration no.',
            placeholder: 'State nursing council number'
        }
    },
    Receptionist: {
        credentialOptions: [
            '',
            'Hospital front-desk induction',
            'Customer care / communication training',
            'Government ID',
            'Other'
        ],
        qualificationLabel: 'Qualifications & training',
        qualificationPlaceholder: 'Office admin, hospital orientation',
        primaryId: {
            key: 'verificationReferenceId',
            label: 'Training / ID verification ref.',
            placeholder: 'Certificate or ID reference'
        }
    },
    Technician: {
        credentialOptions: [
            '',
            'Equipment / OEM certification',
            'Biomedical / radiology license',
            'ITI / diploma registration',
            'Other'
        ],
        qualificationLabel: 'Technical qualifications',
        qualificationPlaceholder: 'ITI, diploma, vendor training',
        primaryId: {
            key: 'verificationReferenceId',
            label: 'Technical license / certification no.',
            placeholder: 'Registration or cert. number'
        }
    },
    'Ward Boy': {
        credentialOptions: [
            '',
            'Basic health & safety training',
            'Hospital ward induction',
            'Government ID',
            'Other'
        ],
        qualificationLabel: 'Qualifications',
        qualificationPlaceholder: '10th/12th, ward assistant training',
        primaryId: {
            key: 'verificationReferenceId',
            label: 'Training / ID reference',
            placeholder: 'Reference number'
        }
    },
    default: {
        credentialOptions: [
            '',
            'Professional license',
            'State / council registration',
            'Training or course certificate',
            'Government ID',
            'Other'
        ],
        qualificationLabel: 'Qualifications & certifications',
        qualificationPlaceholder: 'Diploma, degree, short courses',
        primaryId: {
            key: 'verificationReferenceId',
            label: 'Professional ID / license ref.',
            placeholder: 'License or registry number'
        }
    }
};

const getStaffVerificationConfig = (staffType) => {
    if (!staffType) return STAFF_VERIFICATION_CONFIG.default;
    return STAFF_VERIFICATION_CONFIG[staffType] || STAFF_VERIFICATION_CONFIG.default;
};
const permissionSections = [
    {
        key: 'patient',
        title: 'Patient Management',
        options: [
            { key: 'add', label: 'Add Patient' },
            { key: 'edit', label: 'Edit Patient' },
            { key: 'view', label: 'View Patient' },
            { key: 'reschedule', label: 'Reschedule Appointment' }
        ]
    },
    {
        key: 'downloads',
        title: 'Downloads',
        options: [
            { key: 'followup', label: 'Download Follow-up Data' },
            { key: 'prescription', label: 'Download Prescription Data' },
            { key: 'history', label: 'Download Patient History Data' },
            { key: 'referral', label: 'Download Referral Data' },
            { key: 'billing', label: 'Download Billing Data' }
        ]
    },
    {
        key: 'advanced',
        title: 'Analytics & Continuity',
        options: [
            { key: 'analytics', label: 'Data Analytics Access' },
            { key: 'historyAccess', label: 'History Access' },
            { key: 'referral', label: 'Referral Access' },
            { key: 'followup', label: 'Follow-up Access' },
            { key: 'staffManagement', label: 'Staff Management Access' }
        ]
    },
    {
        key: 'prescription',
        title: 'Prescriptions',
        options: [
            { key: 'create', label: 'Create Prescription' },
            { key: 'history', label: 'View Prescription History' }
        ]
    },
    {
        key: 'billing',
        title: 'Billing',
        options: [
            { key: 'create', label: 'Create Bill' },
            { key: 'history', label: 'View Bill History' }
        ]
    },
    {
        key: 'video',
        title: 'Video Consultation',
        options: [{ key: 'access', label: 'Video Consultation Access' }]
    }
];

const createEmptyPermissions = () => ({
    patient: { add: false, edit: false, view: false, reschedule: false },
    appointment: { create: false, cancel: false, reschedule: false, slotAccess: false },
    prescription: { create: false, history: false },
    billing: { create: false, history: false },
    downloads: { followup: false, prescription: false, history: false, referral: false, billing: false },
    video: { access: false },
    advanced: { analytics: false, historyAccess: false, referral: false, followup: false, staffManagement: false }
});

const defaultPermissionPreset = {
    patient: { add: true, edit: true, view: true, reschedule: true },
    appointment: { create: true, cancel: true, reschedule: true, slotAccess: true },
    prescription: { create: true, history: true },
    billing: { create: true, history: true },
    downloads: { followup: true, prescription: true, history: true, referral: true, billing: true },
    video: { access: true },
    advanced: { analytics: true, historyAccess: true, referral: true, followup: true, staffManagement: true }
};

const applyPermissionDependencies = (permissions) => {
    const next = JSON.parse(JSON.stringify(permissions));
    if (!next.patient.add) next.patient.edit = false;
    if (!next.patient.view) {
        next.patient.edit = false;
    }
    return next;
};

// Vibrant + Premium but Compact Input Styles
const fieldInputClass =
    'w-full max-w-full min-w-0 bg-[#f4f8fa] hover:bg-white border border-[#d2dce4] rounded-xl py-2 px-3.5 text-[13px] font-bold text-[#12303d] placeholder:text-[#94a3b8] placeholder:font-medium outline-none focus:bg-white focus:border-[#2ab5b5] focus:ring-4 focus:ring-[#2ab5b5]/15 transition-all shadow-[inset_0_1px_2px_rgba(0,0,0,0.01)]';

const initialFormData = {
    role: 'Doctor',
    doctorLevel: 'Senior',
    staffType: '',
    customStaffRoleInput: '',
    customStaffRoles: [],
    name: '', mobile: '', email: '', employeeId: '',
    department: '',
    gender: '',
    dateOfBirth: '',
    age: '',

    // Role Specific
    specialization: '', qualification: '', experience: '', medicalRegNo: '', registeredDate: '',
    adminEducation: '',
    adminExperienceYears: '',
    adminCertifications: '',
    verificationCredentialType: '',
    verificationReferenceId: '',
    drugLicenseFormNo: '',
    nursingRegNo: '', assignedWard: '', supervisorName: '', deskAllocation: '',

    // Login Access
    username: '', password: ''
};

const AddStaffPage = () => {
    const navigate = useNavigate();
    const location = useLocation();
    const editStaffId = location.state?.editStaffId;
    const isEditMode = Boolean(editStaffId);

    const [formData, setFormData] = useState(initialFormData);

    const [error, setError] = useState('');
    const [isPermissionModalOpen, setIsPermissionModalOpen] = useState(false);
    const [permissionState, setPermissionState] = useState(createEmptyPermissions());
    const [permissionQuery, setPermissionQuery] = useState('');
    const [permissionsTouched, setPermissionsTouched] = useState(false);

    useEffect(() => {
        if (!editStaffId) return;
        const existing = getStaffById(editStaffId);
        if (!existing) return;
        const normalizedRole = ['Doctor', 'Admin'].includes(existing.role) ? existing.role : 'Staff';
        setFormData({
            ...initialFormData,
            ...existing,
            role: normalizedRole,
            staffType: normalizedRole === 'Staff' ? existing.role : existing.staffType || '',
            registeredDate: existing.registeredDate || existing.joinDate || '',
            customStaffRoleInput: ''
        });
        if (existing.permissions && !Array.isArray(existing.permissions)) {
            setPermissionState(applyPermissionDependencies({ ...createEmptyPermissions(), ...existing.permissions }));
            setPermissionsTouched(true);
        }
    }, [editStaffId]);

    const updateData = (field, value) => {
        setFormData(prev => ({ ...prev, [field]: value }));
        setError('');
    };

    const togglePermission = (sectionKey, optionKey, checked) => {
        setPermissionsTouched(true);
        setPermissionState((prev) => {
            const next = {
                ...prev,
                [sectionKey]: {
                    ...prev[sectionKey],
                    [optionKey]: checked
                }
            };
            return applyPermissionDependencies(next);
        });
    };

    const toggleSectionPermissions = (sectionKey, checked) => {
        setPermissionsTouched(true);
        setPermissionState((prev) => {
            const nextSection = { ...prev[sectionKey] };
            Object.keys(nextSection).forEach((key) => {
                nextSection[key] = checked;
            });
            const next = { ...prev, [sectionKey]: nextSection };
            return applyPermissionDependencies(next);
        });
    };

    const clearAllPermissions = () => {
        setPermissionsTouched(true);
        setPermissionState(createEmptyPermissions());
    };

    const selectAllPermissions = () => {
        setPermissionsTouched(true);
        const next = createEmptyPermissions();
        permissionSections.forEach((section) => {
            section.options.forEach((option) => {
                next[section.key][option.key] = true;
            });
        });
        setPermissionState(applyPermissionDependencies(next));
    };

    const openPermissions = () => {
        if (!permissionsTouched) {
            setPermissionState(applyPermissionDependencies(defaultPermissionPreset));
        }
        setPermissionQuery('');
        setIsPermissionModalOpen(true);
    };

    const handleSave = () => {
        if (!formData.name.trim() || !formData.mobile.trim() || !formData.username.trim() || (!isEditMode && !formData.password.trim())) {
            setError('Please fill out all required fields marked with *');
            return;
        }
        if (formData.role === 'Staff' && !formData.staffType.trim()) {
            setError('Please select or add staff role first');
            return;
        }

        const payload = {
            ...formData,
            role: formData.role === 'Staff' ? formData.staffType : formData.role,
            staffType: formData.role === 'Staff' ? formData.staffType : '',
            joinDate: formData.registeredDate || formData.joinDate || '',
            registeredDate: formData.registeredDate || formData.joinDate || '',
            permissions: permissionState,
            status: formData.status || 'Active',
            verificationStatus: formData.verificationStatus || 'Pending',
            loginAccess: formData.loginAccess ?? true
        };

        if (isEditMode) {
            updateStaff(editStaffId, payload);
        } else {
            addStaff(payload);
        }
        navigate('/staff');
    };

    const addCustomStaffRole = () => {
        const cleanRole = formData.customStaffRoleInput.trim();
        if (!cleanRole) return;
        setFormData((prev) => {
            if (prev.customStaffRoles.includes(cleanRole) || defaultStaffRoleOptions.includes(cleanRole)) {
                return { ...prev, customStaffRoleInput: '', staffType: cleanRole };
            }
            return {
                ...prev,
                customStaffRoles: [...prev.customStaffRoles, cleanRole],
                customStaffRoleInput: '',
                staffType: cleanRole
            };
        });
        setError('');
    };

    return (
        <div className="min-h-screen bg-gradient-to-br from-[#f0fcfc] via-[#f7fbfd] to-[#eafcfb] pb-24 overflow-x-hidden relative">
            {/* Subtle floating background decorations */}
            <div className="absolute top-[10%] left-[5%] w-96 h-96 bg-[#2ab5b5] rounded-full mix-blend-multiply filter blur-[100px] opacity-10 pointer-events-none"></div>
            <div className="absolute bottom-[20%] right-[5%] w-[500px] h-[500px] bg-[#0f766e] rounded-full mix-blend-multiply filter blur-[120px] opacity-[0.05] pointer-events-none"></div>

            <header className="sticky top-0 z-30 border-b border-[#D9E2EC] bg-white/95 backdrop-blur-md shadow-[0_2px_15px_rgba(0,0,0,0.03)]">
                <div className="w-full max-w-7xl mx-auto h-[70px] px-4 sm:px-6 flex items-center justify-between gap-4">
                    <div className="flex items-center gap-3">
                        <button
                            type="button"
                            onClick={() => navigate('/staff')}
                            className="p-2.5 text-[#5e7386] hover:text-[#0f766e] hover:bg-[#ebf8f8] rounded-xl transition-all shadow-sm border border-transparent hover:border-[#b0e0e0]"
                        >
                            <ArrowLeft size={18} strokeWidth={2.5} />
                        </button>
                        <div>
                            <p className="text-[10px] font-black tracking-[0.15em] text-[#2ab5b5] uppercase mb-0.5">Staff Management</p>
                            <h1 className="text-xl font-black text-[#12303d] tracking-tight">
                                {isEditMode ? 'Edit Staff Profile' : 'New Staff Profile'}
                            </h1>
                        </div>
                    </div>
                    <div className="flex items-center gap-4">
                        {error && (
                            <span className="hidden md:flex items-center gap-1.5 text-[12px] font-bold text-white bg-rose-500 py-1.5 px-3 rounded-lg shadow-sm">
                                {error}
                            </span>
                        )}
                    </div>
                </div>
            </header>
            
            {error && <div className="md:hidden bg-rose-50 text-rose-600 text-center text-[13px] font-bold py-2.5 px-4 shadow-sm border-b border-rose-100">{error}</div>}

            <div className="w-full max-w-7xl mx-auto mt-6 px-4 sm:px-6 relative z-10 space-y-5">
                
                {/* Section 1: Role Assignment */}
                <div className="bg-white rounded-[24px] border border-[#d8e3ea] shadow-[0_8px_30px_rgb(42,181,181,0.04)] p-5 sm:p-6 relative overflow-hidden">
                    <div className="absolute top-0 right-0 w-40 h-40 bg-gradient-to-br from-[#2ab5b5]/[0.08] to-transparent rounded-bl-[100px] pointer-events-none" />
                    
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-5 relative z-10">
                        <div>
                            <h2 className="text-[15px] font-black text-[#12303d] flex items-center gap-2">
                                <BriefcaseMedical size={18} className="text-[#2ab5b5]" /> System Role
                            </h2>
                            <p className="text-[12px] text-[#5e7386] font-semibold mt-1">Select the primary functional role for this staff member.</p>
                        </div>
                        <div className="flex flex-wrap gap-2 items-center bg-[#f4f8fa] p-1.5 rounded-2xl border border-[#d8e3ea]/80">
                            {roles.map(r => (
                                <button
                                    key={r.id}
                                    type="button"
                                    onClick={() => updateData('role', r.id)}
                                    className={`flex items-center gap-2 px-4 py-2 rounded-xl text-[13px] font-bold transition-all ${formData.role === r.id ? 'bg-white text-[#0f766e] shadow-[0_2px_10px_rgba(0,0,0,0.06)] border border-[#d8e3ea]' : 'text-[#5e7386] hover:text-[#12303d] hover:bg-slate-200/50 border border-transparent'}`}
                                >
                                    {r.icon} {r.id}
                                </button>
                            ))}
                        </div>
                    </div>

                    {/* Sub-role selector for generic Staff */}
                    {formData.role === 'Staff' && (
                        <div className="mt-5 bg-gradient-to-r from-[#ebf8f8] to-[#f4fcfc] rounded-2xl border border-[#b0e0e0] p-5 flex flex-col md:flex-row md:items-end gap-5">
                            <div className="flex-1">
                                <label className="text-[11px] font-black text-[#0f766e] uppercase tracking-[0.1em] block mb-2">
                                    Designation Type <span className="text-[#2ab5b5]">*</span>
                                </label>
                                <select
                                    className={fieldInputClass}
                                    value={formData.staffType}
                                    onChange={(e) => updateData('staffType', e.target.value)}
                                >
                                    <option value="">Select official designation...</option>
                                    {[...defaultStaffRoleOptions, ...formData.customStaffRoles].map((roleOption) => (
                                        <option key={roleOption} value={roleOption}>
                                            {roleOption}
                                        </option>
                                    ))}
                                </select>
                            </div>
                            <div className="flex-1 flex gap-3">
                                <div className="flex-1">
                                    <label className="text-[11px] font-black text-[#0f766e] uppercase tracking-[0.1em] block mb-2">
                                        Custom Designation
                                    </label>
                                    <input
                                        type="text"
                                        value={formData.customStaffRoleInput}
                                        onChange={(e) => updateData('customStaffRoleInput', e.target.value)}
                                        placeholder="E.g. Senior Technician"
                                        className={fieldInputClass}
                                    />
                                </div>
                                <button
                                    type="button"
                                    onClick={addCustomStaffRole}
                                    className="px-5 py-2 mt-[26px] rounded-xl text-[13px] font-black text-[#0f766e] bg-white border border-[#b0e0e0] hover:bg-[#0f766e] hover:border-[#0f766e] hover:text-white transition-all shadow-sm"
                                >
                                    Add
                                </button>
                            </div>
                        </div>
                    )}
                </div>

                {/* Section 2: Basic Information */}
                <div className="bg-white rounded-[24px] border border-[#d8e3ea] shadow-[0_8px_30px_rgb(42,181,181,0.04)] p-5 sm:p-7 relative overflow-hidden">
                    <button
                        type="button"
                        onClick={openPermissions}
                        className="absolute right-6 top-6 flex items-center gap-2 px-4 py-2 rounded-xl text-[12px] font-black border border-[#b0e0e0] text-[#0f766e] bg-[#f0fcfc] hover:bg-[#e0f8f8] hover:shadow-md transition-all z-10"
                    >
                        <Shield size={16} /> Manage Access
                    </button>
                    <div className="flex items-center gap-3 mb-6">
                        <div className="w-[34px] h-[34px] rounded-full bg-[#f0fcfc] flex items-center justify-center border border-[#d8e3ea] text-[#2ab5b5]">
                            <UserCheck size={18} />
                        </div>
                        <h2 className="text-[15px] font-black text-[#12303d] tracking-wide">
                            Basic Details
                        </h2>
                    </div>
                    
                    {/* The Grid: highly dense yet clearly visible */}
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-x-5 gap-y-5">
                        <InputField label="Full Name" value={formData.name} onChange={(e) => updateData('name', e.target.value)} placeholder="Enter full name" required />
                        <InputField label="Mobile Number" value={formData.mobile} onChange={(e) => updateData('mobile', e.target.value)} placeholder="+91 00000 00000" required />
                        <InputField label="Email Address" type="email" value={formData.email} onChange={(e) => updateData('email', e.target.value)} placeholder="name@hospital.com" />
                        
                        <div className="space-y-1.5 min-w-0">
                            <label className="text-[11px] font-black text-[#5e7386] uppercase tracking-[0.1em] ml-0.5">Gender</label>
                            <select className={fieldInputClass} value={formData.gender} onChange={(e) => updateData('gender', e.target.value)}>
                                <option value="">Select gender</option>
                                <option value="Male">Male</option>
                                <option value="Female">Female</option>
                                <option value="Other">Other</option>
                            </select>
                        </div>
                        <InputField label="Date of Birth" type="date" value={formData.dateOfBirth} onChange={(e) => updateData('dateOfBirth', e.target.value)} />
                        <InputField label="Age (Years)" value={formData.age} onChange={(e) => updateData('age', e.target.value)} placeholder="Auto-calculated if DOB present" />
                         {formData.role !== 'Doctor' && (
                            <InputField
                                label="Primary Department"
                                value={formData.department}
                                onChange={(e) => updateData('department', e.target.value)}
                                placeholder="e.g. Administration"
                            />
                        )}
                    </div>
                </div>

                {/* Section 3: Professional Details */}
                <div className="bg-white rounded-[24px] border border-[#d8e3ea] shadow-[0_8px_30px_rgb(42,181,181,0.04)] p-5 sm:p-7 relative overflow-hidden">
                    <div className="absolute top-0 right-0 w-[400px] h-[400px] bg-gradient-to-tl from-[#eef2f6]/40 to-transparent rounded-full -translate-y-1/2 translate-x-1/3 pointer-events-none" />
                    
                    <div className="flex items-center gap-3 mb-6 relative z-10">
                        <div className="w-[34px] h-[34px] rounded-full bg-[#f0fcfc] flex items-center justify-center border border-[#d8e3ea] text-[#2ab5b5]">
                            <Edit3 size={18} />
                        </div>
                        <h2 className="text-[15px] font-black text-[#12303d] tracking-wide">
                            Credentials & verification
                        </h2>
                    </div>
                    
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-x-5 gap-y-5 relative z-10">
                        {formData.role === 'Doctor' && (
                            <>
                                <div className="space-y-1.5 min-w-0">
                                    <label className="text-[11px] font-black text-[#5e7386] uppercase tracking-[0.1em] ml-0.5">Seniority Level</label>
                                    <input
                                        type="text"
                                        className={fieldInputClass}
                                        value={formData.doctorLevel}
                                        onChange={(e) => updateData('doctorLevel', e.target.value)}
                                        placeholder="e.g. Senior Consultant"
                                    />
                                </div>
                                <InputField label="Specialization" value={formData.specialization} onChange={(e) => updateData('specialization', e.target.value)} placeholder="e.g. Orthopedics" />
                                <InputField label="Degrees & Qualifications" value={formData.qualification} onChange={(e) => updateData('qualification', e.target.value)} placeholder="MBBS, MD, FRCS" />
                                <InputField label="Total Experience (Yrs)" value={formData.experience} onChange={(e) => updateData('experience', e.target.value)} placeholder="e.g. 12" />
                                <InputField label="Medical Reg Number" value={formData.medicalRegNo} onChange={(e) => updateData('medicalRegNo', e.target.value)} placeholder="NMC/State Med Council Number" />
                                <InputField label="Assigned Unit / OPD" value={formData.department} onChange={(e) => updateData('department', e.target.value)} placeholder="OPD 1, Trauma Center" />
                                <InputField label="Registered Date" type="date" value={formData.registeredDate} onChange={(e) => updateData('registeredDate', e.target.value)} />
                            </>
                        )}
                        {formData.role === 'Admin' && (
                            <>
                                <div className="space-y-1.5 min-w-0">
                                    <label className="text-[11px] font-black text-[#5e7386] uppercase tracking-[0.1em] ml-0.5 flex items-center gap-1.5">
                                        <GraduationCap size={14} className="text-[#2ab5b5]" /> Highest education
                                    </label>
                                    <input
                                        type="text"
                                        className={fieldInputClass}
                                        value={formData.adminEducation}
                                        onChange={(e) => updateData('adminEducation', e.target.value)}
                                        placeholder="e.g. MBA (Healthcare), BBA, MHA"
                                    />
                                </div>
                                <div className="space-y-1.5 min-w-0">
                                    <label className="text-[11px] font-black text-[#5e7386] uppercase tracking-[0.1em] ml-0.5 flex items-center gap-1.5">
                                        <Clock size={14} className="text-[#2ab5b5]" /> Total experience (years)
                                    </label>
                                    <input
                                        type="text"
                                        inputMode="decimal"
                                        className={fieldInputClass}
                                        value={formData.adminExperienceYears}
                                        onChange={(e) => updateData('adminExperienceYears', e.target.value)}
                                        placeholder="e.g. 5"
                                    />
                                </div>
                                <div className="space-y-1.5 min-w-0">
                                    <label className="text-[11px] font-black text-[#5e7386] uppercase tracking-[0.1em] ml-0.5">Verification document type</label>
                                    <select
                                        className={fieldInputClass}
                                        value={formData.verificationCredentialType}
                                        onChange={(e) => updateData('verificationCredentialType', e.target.value)}
                                    >
                                        {adminVerificationCredentialOptions.map((opt) => (
                                            <option key={opt || 'unset'} value={opt}>
                                                {opt || 'Select type'}
                                            </option>
                                        ))}
                                    </select>
                                </div>
                                <InputField
                                    label="Verification reference / ID"
                                    value={formData.verificationReferenceId}
                                    onChange={(e) => updateData('verificationReferenceId', e.target.value)}
                                    placeholder="Document or registry reference number"
                                />
                                <div className="space-y-1.5 min-w-0 col-span-full">
                                    <label className="text-[11px] font-black text-[#5e7386] uppercase tracking-[0.1em] ml-0.5">Certifications & relevant training</label>
                                    <textarea
                                        rows={2}
                                        className={`${fieldInputClass} resize-y min-h-[52px] max-h-28 py-2 text-[12px] leading-snug w-full`}
                                        value={formData.adminCertifications}
                                        onChange={(e) => updateData('adminCertifications', e.target.value)}
                                        placeholder="e.g. Healthcare compliance, hospital operations, HRMS — list certificates or courses"
                                    />
                                </div>
                            </>
                        )}
                        {formData.role === 'Staff' && formData.staffType && (() => {
                            const svc = getStaffVerificationConfig(formData.staffType);
                            const credOpts = svc.credentialOptions;
                            const primary = svc.primaryId;
                            return (
                            <>
                                <InputField
                                    label={svc.qualificationLabel}
                                    value={formData.qualification}
                                    onChange={(e) => updateData('qualification', e.target.value)}
                                    placeholder={svc.qualificationPlaceholder}
                                />
                                <InputField
                                    label="Total experience (yrs)"
                                    value={formData.experience}
                                    onChange={(e) => updateData('experience', e.target.value)}
                                    placeholder="e.g. 4"
                                />
                                <div className="space-y-1.5 min-w-0 sm:col-span-2 lg:col-span-1 xl:col-span-1">
                                    <label className="text-[11px] font-black text-[#5e7386] uppercase tracking-[0.1em] ml-0.5">Verification document type</label>
                                    <select
                                        className={fieldInputClass}
                                        value={formData.verificationCredentialType}
                                        onChange={(e) => updateData('verificationCredentialType', e.target.value)}
                                    >
                                        {credOpts.map((opt) => (
                                            <option key={opt || 'unset'} value={opt}>
                                                {opt || 'Select type'}
                                            </option>
                                        ))}
                                    </select>
                                </div>
                                {primary.key === 'nursingRegNo' ? (
                                    <InputField
                                        label={primary.label}
                                        value={formData.nursingRegNo}
                                        onChange={(e) => updateData('nursingRegNo', e.target.value)}
                                        placeholder={primary.placeholder}
                                    />
                                ) : (
                                    <InputField
                                        label={primary.label}
                                        value={formData.verificationReferenceId}
                                        onChange={(e) => updateData('verificationReferenceId', e.target.value)}
                                        placeholder={primary.placeholder}
                                    />
                                )}
                                {svc.secondary && (
                                    <InputField
                                        label={svc.secondary.label}
                                        value={formData[svc.secondary.key] || ''}
                                        onChange={(e) => updateData(svc.secondary.key, e.target.value)}
                                        placeholder={svc.secondary.placeholder}
                                    />
                                )}
                            </>
                            );
                        })()}
                        {formData.role === 'Staff' && (formData.staffType === 'Nurse' || formData.staffType === 'Ward Boy') && (
                            <>
                                <InputField label="Assigned Ward" value={formData.assignedWard} onChange={(e) => updateData('assignedWard', e.target.value)} placeholder="e.g. General Ward C" />
                                <InputField label="Reporting Supervisor" value={formData.supervisorName} onChange={(e) => updateData('supervisorName', e.target.value)} placeholder="Name of head nurse/doctor" />
                            </>
                        )}
                        {formData.role === 'Staff' && formData.staffType === 'Receptionist' && (
                            <InputField label="Desk Allocation" value={formData.deskAllocation} onChange={(e) => updateData('deskAllocation', e.target.value)} placeholder="e.g. Ground Floor Lobby" />
                        )}
                        {formData.role === 'Staff' && formData.staffType && !['Nurse', 'Ward Boy', 'Receptionist'].includes(formData.staffType) && (
                            <>
                                <InputField label="Work Area" value={formData.assignedWard} onChange={(e) => updateData('assignedWard', e.target.value)} placeholder="e.g. Pathology Lab 1" />
                                <InputField label="Reporting Manager" value={formData.supervisorName} onChange={(e) => updateData('supervisorName', e.target.value)} placeholder="Name of supervisor" />
                            </>
                        )}
                    </div>
                </div>

                {/* Section 4: System Credentials */}
                <div className="bg-white rounded-[24px] border border-[#d8e3ea] shadow-[0_8px_30px_rgb(42,181,181,0.04)] p-5 sm:p-7 relative overflow-hidden">
                    <div className="flex items-center gap-3 mb-1">
                        <div className="w-[34px] h-[34px] rounded-full bg-[#f0fcfc] flex items-center justify-center border border-[#d8e3ea] text-[#2ab5b5]">
                            <Key size={18} />
                        </div>
                        <h2 className="text-[15px] font-black text-[#12303d] tracking-wide">
                            Login Credentials
                        </h2>
                    </div>
                    <p className="text-[#5e7386] font-semibold text-[13px] mb-6 pl-12 leading-relaxed">Provide temporary access credentials. User will be required to update their password upon first login.</p>
                    
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-x-5 gap-y-5 pl-0 lg:pl-12">
                        <InputField label="Username (Login ID)" value={formData.username} onChange={(e) => updateData('username', e.target.value)} placeholder="e.g. p.sharma" required />
                        <InputField label="Temporary Password" type="password" value={formData.password} onChange={(e) => updateData('password', e.target.value)} placeholder="••••••••" required />
                    </div>
                </div>

                <div className="bg-white rounded-[24px] border border-[#d8e3ea] shadow-[0_8px_30px_rgb(42,181,181,0.04)] p-4 sm:p-5 flex justify-end">
                    <button
                        type="button"
                        onClick={handleSave}
                        className="bg-gradient-to-r from-[#0f766e] to-[#2ab5b5] hover:opacity-95 text-white px-6 py-2.5 rounded-xl text-[13px] font-black shadow-[0_4px_15px_rgba(42,181,181,0.25)] flex items-center gap-2 transition-all active:scale-[0.98]"
                    >
                        <Save size={16} strokeWidth={2.5} /> {isEditMode ? 'Update Profile' : 'Save Profile'}
                    </button>
                </div>
            </div>

            {/* Premium Interactive Permission Modal */}
            {isPermissionModalOpen && (
                <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#12303d]/40 backdrop-blur-sm">
                    <div className="w-full max-w-[1000px] h-[85vh] bg-white rounded-[32px] shadow-[0_20px_60px_rgba(0,0,0,0.15)] overflow-hidden flex flex-col border border-[#d8e3ea] transform scale-100 transition-all duration-200">
                        {/* Header */}
                        <div className="flex justify-between items-center px-8 py-6 border-b border-[#d8e3ea] bg-gradient-to-r from-[#f0fcfc] to-white relative overflow-hidden">
                            <div className="absolute right-0 top-0 w-64 h-full bg-gradient-to-l from-[#ebf8f8] to-transparent pointer-events-none"></div>
                            <div className="relative z-10">
                                <div className="flex items-center gap-3 mb-1">
                                    <div className="bg-[#0f766e] text-white p-1.5 rounded-lg shadow-md">
                                        <Shield size={18} />
                                    </div>
                                    <h3 className="text-xl font-black text-[#12303d] tracking-tight">System Authorizations</h3>
                                </div>
                                <p className="text-[13px] font-bold text-[#5e7386]">
                                    Configuring access levels for <span className="text-[#0f766e]">{formData.name || 'New Staff Member'}</span> ({formData.role === 'Staff' ? formData.staffType || 'Staff' : formData.role})
                                </p>
                            </div>
                            <button
                                type="button"
                                onClick={() => setIsPermissionModalOpen(false)}
                                className="w-10 h-10 flex items-center justify-center text-[#5e7386] bg-white border border-[#d8e3ea] rounded-full hover:bg-rose-50 hover:text-rose-600 hover:border-rose-100 transition-all shadow-sm z-10"
                            >
                                <X size={20} strokeWidth={2.5} />
                            </button>
                        </div>
                        
                        {/* Toolbar */}
                        <div className="px-8 py-4 border-b border-[#e2e8f0] bg-[#f8fbfd] flex flex-col sm:flex-row items-center justify-between gap-4 shrink-0">
                            <div className="w-full sm:w-[320px] relative">
                                <input
                                    type="text"
                                    value={permissionQuery}
                                    onChange={(e) => setPermissionQuery(e.target.value)}
                                    placeholder="Search modules (e.g. billing, patient)"
                                    className="w-full bg-white border border-[#d8e3ea] rounded-xl py-2.5 px-4 pl-10 text-[13px] font-bold text-[#12303d] placeholder:text-[#94a3b8] outline-none focus:border-[#2ab5b5] focus:ring-4 focus:ring-[#2ab5b5]/15 transition-all shadow-sm"
                                />
                                <div className="absolute left-3.5 top-[11px] text-[#94a3b8]">
                                    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><circle cx="11" cy="11" r="8"></circle><line x1="21" y1="21" x2="16.65" y2="16.65"></line></svg>
                                </div>
                            </div>
                            <div className="flex gap-3 w-full sm:w-auto">
                                <button onClick={selectAllPermissions} className="flex-1 sm:flex-none px-4 py-2.5 rounded-xl bg-white border border-[#2ab5b5] text-[#2ab5b5] text-[13px] font-black hover:bg-[#2ab5b5] hover:text-white transition-all shadow-sm">
                                    Enable All Full Access
                                </button>
                                <button onClick={clearAllPermissions} className="flex-1 sm:flex-none px-4 py-2.5 rounded-xl bg-white border border-[#e2e8f0] text-[#5e7386] text-[13px] font-black hover:bg-rose-50 hover:text-rose-600 hover:border-rose-200 transition-all shadow-sm">
                                    Revoke All
                                </button>
                            </div>
                        </div>
                        
                        {/* Scrollable Content */}
                        <div className="flex-1 overflow-y-auto p-8 bg-[#fafcfd]">
                            <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6">
                                {permissionSections.map((section) => {
                                    const sectionPermissions = permissionState[section.key];
                                    const optionEntries = Object.values(sectionPermissions);
                                    const allChecked = optionEntries.length > 0 && optionEntries.every(Boolean);
                                    
                                    const visibleOptions = section.options.filter((option) => {
                                        const query = permissionQuery.trim().toLowerCase();
                                        if (query && !option.label.toLowerCase().includes(query)) return false;
                                        if (section.key !== 'patient') return true;
                                        if (permissionState.patient.view) return true;
                                        return option.key === 'view' || option.key === 'add';
                                    });

                                    if (visibleOptions.length === 0) return null;
                                    
                                    return (
                                        <div key={section.key} className="bg-white rounded-[20px] border border-[#d8e3ea] shadow-sm hover:shadow-md transition-shadow duration-300 overflow-hidden flex flex-col relative group">
                                            {/* Colored Top Banner Indicator */}
                                            <div className={`h-1.5 w-full transition-colors ${allChecked ? 'bg-[#2ab5b5]' : 'bg-[#e2e8f0]'}`} />
                                            
                                            <div className="p-5 flex-1 flex flex-col">
                                                <div className="flex items-center justify-between gap-2 mb-4 pb-3 border-b border-[#f1f5f9]">
                                                    <h4 className="text-[14px] font-black text-[#12303d] uppercase tracking-[0.08em]">{section.title}</h4>
                                                    <label className="flex items-center gap-2 cursor-pointer group/switch">
                                                        <span className="text-[11px] font-bold text-[#5e7386] group-hover/switch:text-[#12303d] uppercase transition-colors">Grant Mod</span>
                                                        <div className="relative inline-block w-8 h-4">
                                                            <input
                                                                type="checkbox"
                                                                checked={allChecked}
                                                                onChange={(e) => toggleSectionPermissions(section.key, e.target.checked)}
                                                                className="peer w-full h-full opacity-0 absolute z-10 cursor-pointer"
                                                            />
                                                            <div className="absolute left-0 top-0.5 right-0 bottom-0.5 rounded-full bg-[#cbd5e1] peer-checked:bg-[#2ab5b5] transition-colors duration-300"></div>
                                                            <div className="absolute left-0 top-0 w-4 h-4 bg-white border border-[#94a3b8] rounded-full shadow-sm peer-checked:translate-x-4 peer-checked:border-[#0f766e] transition-transform duration-300 ease-in-out"></div>
                                                        </div>
                                                    </label>
                                                </div>
                                                <div className="space-y-2.5 flex-1">
                                                    {visibleOptions.map((permission) => {
                                                        const checked = sectionPermissions[permission.key];
                                                        const isDisabled = section.key === 'patient' && permission.key === 'edit' && !permissionState.patient.add;
                                                        
                                                        return (
                                                            <label
                                                                key={permission.key}
                                                                className={`flex items-center gap-3 p-3 rounded-xl cursor-pointer transition-all border ${
                                                                    checked ? 'bg-[#ebf8f8] border-[#b0e0e0] shadow-[0_2px_8px_rgba(42,181,181,0.08)]' : 'bg-white border-[#e2e8f0] hover:bg-[#f8fbfd] hover:border-[#cbd5e1]'
                                                                } ${isDisabled ? 'opacity-40 cursor-not-allowed grayscale' : ''}`}
                                                            >
                                                                <div className="relative flex items-center justify-center shrink-0">
                                                                    <input
                                                                        type="checkbox"
                                                                        checked={checked}
                                                                        disabled={isDisabled}
                                                                        onChange={(e) => togglePermission(section.key, permission.key, e.target.checked)}
                                                                        className="peer w-[18px] h-[18px] rounded-md border-[#cbd5e1] appearance-none checked:bg-[#0f766e] checked:border-[#0f766e] transition-all bg-white shadow-sm"
                                                                    />
                                                                    <svg className="absolute w-[10px] h-[10px] text-white pointer-events-none opacity-0 peer-checked:opacity-100" viewBox="0 0 14 10" fill="none"><path d="M1 5L4.5 8.5L13 1" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"/></svg>
                                                                </div>
                                                                <span className={`text-[13px] font-bold select-none ${checked ? 'text-[#0f766e]' : 'text-[#334155]'}`}>
                                                                    {permission.label}
                                                                </span>
                                                            </label>
                                                        );
                                                    })}
                                                </div>
                                            </div>
                                        </div>
                                    );
                                })}
                            </div>
                        </div>
                        
                        {/* Footer */}
                        <div className="px-8 py-5 border-t border-[#d8e3ea] bg-white flex justify-end gap-3 shrink-0">
                            <button
                                type="button"
                                onClick={() => setIsPermissionModalOpen(false)}
                                className="px-6 py-3 rounded-xl border border-[#d8e3ea] text-[#5e7386] text-[14px] font-black hover:bg-[#f4f8fa] hover:text-[#12303d] transition-all"
                            >
                                Cancel Updates
                            </button>
                            <button
                                type="button"
                                onClick={() => setIsPermissionModalOpen(false)}
                                className="px-8 py-3 rounded-xl bg-gradient-to-r from-[#0f766e] to-[#2ab5b5] text-white text-[14px] font-black shadow-[0_6px_20px_rgba(42,181,181,0.25)] hover:shadow-[0_8px_25px_rgba(42,181,181,0.35)] hover:-translate-y-0.5 active:translate-y-0 transition-all flex items-center gap-2"
                            >
                                <Shield size={18} /> Confirm Access Configuration
                            </button>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
};

const InputField = ({ label, type = "text", value, onChange, placeholder, required = false, containerClassName = '', inputClassName = '' }) => (
    <div className={`space-y-1.5 min-w-0 ${containerClassName}`}>
        <label className="text-[11px] font-black text-[#5e7386] uppercase tracking-[0.1em] ml-0.5 block truncate">
            {label} {required && <span className="text-rose-500">*</span>}
        </label>
        <input
            type={type}
            value={value || ''}
            onChange={onChange}
            placeholder={placeholder}
            className={`${fieldInputClass} ${inputClassName}`}
        />
    </div>
);

export default AddStaffPage;
