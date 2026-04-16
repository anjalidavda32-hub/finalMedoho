import React, { useEffect, useMemo, useState } from 'react';
import { Building2, MapPin, Phone, Hash, Mail, Image as ImageIcon } from 'lucide-react';

const HospitalDetailsStep = ({ onNext }) => {
    const STORAGE_KEY = 'hospitalProfile';

    const [form, setForm] = useState({
        name: '',
        email: '',
        phone: '',
        regNo: '',
        address: '',
        logoDataUrl: ''
    });

    useEffect(() => {
        try {
            const raw = localStorage.getItem(STORAGE_KEY);
            if (!raw) return;
            const parsed = JSON.parse(raw);
            setForm(prev => ({ ...prev, ...parsed }));
        } catch {
            // ignore invalid storage
        }
    }, []);

    const initials = useMemo(() => {
        const n = (form.name || '').trim();
        if (!n) return 'H';
        const parts = n.split(/\s+/).filter(Boolean);
        return (parts[0]?.[0] || 'H') + (parts[1]?.[0] || '');
    }, [form.name]);

    const update = (key, value) => setForm(prev => ({ ...prev, [key]: value }));

    const onPickLogo = async (file) => {
        if (!file) return;
        const reader = new FileReader();
        reader.onload = () => {
            const result = typeof reader.result === 'string' ? reader.result : '';
            update('logoDataUrl', result);
        };
        reader.readAsDataURL(file);
    };

    const handleContinue = () => {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(form));
        onNext?.();
    };

    return (
        <div className="animate-in fade-in slide-in-from-right-4 duration-500">
            <div className="mb-8">
                <h2 className="text-2xl font-black text-[#1E293B] mb-2">Hospital Details</h2>
                <p className="text-[#64748B] font-medium text-sm">Please tell us about your medical establishment.</p>
            </div>

            <div className="space-y-5">
                <div>
                    <label className="block text-sm font-bold text-[#1E293B] mb-2">Hospital Logo (Optional)</label>
                    <div className="flex items-center gap-4">
                        <div className="w-14 h-14 rounded-2xl border border-[#E2E8F0] bg-white overflow-hidden flex items-center justify-center">
                            {form.logoDataUrl ? (
                                <img src={form.logoDataUrl} alt="Hospital logo" className="w-full h-full object-contain" />
                            ) : (
                                <div className="w-full h-full bg-[#F8FAFC] flex items-center justify-center">
                                    <span className="text-xs font-black text-[#0f766e]">{initials.toUpperCase()}</span>
                                </div>
                            )}
                        </div>
                        <label className="inline-flex items-center gap-2 px-4 py-3 rounded-xl border border-[#E2E8F0] bg-white hover:bg-[#F8FAFC] cursor-pointer transition-all text-sm font-black text-[#12303d]">
                            <ImageIcon size={18} className="text-[#94A3B8]" />
                            Upload Logo
                            <input
                                type="file"
                                accept="image/*"
                                className="hidden"
                                onChange={(e) => onPickLogo(e.target.files?.[0])}
                            />
                        </label>
                        {form.logoDataUrl && (
                            <button
                                type="button"
                                onClick={() => update('logoDataUrl', '')}
                                className="text-xs font-black text-rose-600 hover:bg-rose-50 px-3 py-2 rounded-xl transition-all"
                            >
                                Remove
                            </button>
                        )}
                    </div>
                    <p className="text-[11px] text-[#64748B] font-medium mt-2 flex items-center gap-2">
                        <ImageIcon size={14} className="text-[#94A3B8]" />
                        This logo will be shown in your dashboard header.
                    </p>
                </div>

                <div>
                    <label className="block text-sm font-bold text-[#1E293B] mb-2">Hospital / Clinic Name *</label>
                    <div className="relative">
                        <Building2 className="absolute left-4 top-1/2 -translate-y-1/2 text-[#94A3B8]" size={18} />
                        <input
                            type="text"
                            className="w-full pl-11 pr-4 py-3 rounded-xl border border-[#E2E8F0] focus:border-brand-start outline-none transition-all placeholder:text-[#94A3B8]"
                            placeholder="e.g. City Care Multispeciality"
                            value={form.name}
                            onChange={(e) => update('name', e.target.value)}
                        />
                    </div>
                </div>

                <div>
                    <label className="block text-sm font-bold text-[#1E293B] mb-2">Official Email Address *</label>
                    <div className="relative">
                        <Mail className="absolute left-4 top-1/2 -translate-y-1/2 text-[#94A3B8]" size={18} />
                        <input
                            type="email"
                            className="w-full pl-11 pr-4 py-3 rounded-xl border border-[#E2E8F0] focus:border-brand-start outline-none transition-all placeholder:text-[#94A3B8]"
                            placeholder="contact@hospital.com"
                            value={form.email}
                            onChange={(e) => update('email', e.target.value)}
                        />
                    </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                    <div>
                        <label className="block text-sm font-bold text-[#1E293B] mb-2">Contact Number *</label>
                        <div className="relative">
                            <Phone className="absolute left-4 top-1/2 -translate-y-1/2 text-[#94A3B8]" size={18} />
                            <input
                                type="tel"
                                className="w-full pl-11 pr-4 py-3 rounded-xl border border-[#E2E8F0] focus:border-brand-start outline-none transition-all placeholder:text-[#94A3B8]"
                                placeholder="+91 9876543210"
                                value={form.phone}
                                onChange={(e) => update('phone', e.target.value)}
                            />
                        </div>
                    </div>
                    <div>
                        <label className="block text-sm font-bold text-[#1E293B] mb-2">Registration Number (Optional)</label>
                        <div className="relative">
                            <Hash className="absolute left-4 top-1/2 -translate-y-1/2 text-[#94A3B8]" size={18} />
                            <input
                                type="text"
                                className="w-full pl-11 pr-4 py-3 rounded-xl border border-[#E2E8F0] focus:border-brand-start outline-none transition-all placeholder:text-[#94A3B8]"
                                placeholder="Reg / License No."
                                value={form.regNo}
                                onChange={(e) => update('regNo', e.target.value)}
                            />
                        </div>
                    </div>
                </div>

                <div>
                    <label className="block text-sm font-bold text-[#1E293B] mb-2">Complete Address *</label>
                    <div className="relative">
                        <MapPin className="absolute left-4 top-4 text-[#94A3B8]" size={18} />
                        <textarea
                            className="w-full pl-11 pr-4 py-3 rounded-xl border border-[#E2E8F0] focus:border-brand-start outline-none transition-all placeholder:text-[#94A3B8] resize-none h-24"
                            placeholder="Full address, City, State, PIN Code"
                            value={form.address}
                            onChange={(e) => update('address', e.target.value)}
                        />
                    </div>
                </div>
            </div>

            <div className="mt-10 flex justify-end">
                <button
                    onClick={handleContinue}
                    className="btn-brand py-3.5 px-8 rounded-xl font-black text-sm tracking-wide shadow-lg shadow-brand-start/20 transition-all active:scale-95 text-white"
                >
                    Continue to Documents
                </button>
            </div>
        </div>
    );
};

export default HospitalDetailsStep;
