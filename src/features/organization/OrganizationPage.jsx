import { useEffect, useMemo, useState } from 'react';
import {
  Building2,
  CheckCircle2,
  Globe,
  Mail,
  MapPin,
  Phone,
  Image as ImageIcon,
  Plus,
  Trash2,
  Stethoscope,
  BedDouble,
  Activity,
  Users2
} from 'lucide-react';
import { getOrganizationProfile, saveOrganizationProfile } from '../kyc/mockKycStore';
import { getStaffList } from '../staff/mockStaffStore';
import { getAppLanguage } from '../../utils/appLanguage';

const ORGANIZATION_TYPES = ['Hospital', 'Clinic', 'Diagnostic Center', 'Multi-specialty'];

const inputClass =
  'w-full border border-[#E2E8F0] rounded-xl px-4 py-3 text-sm font-semibold text-[#1E293B] placeholder:text-[#94A3B8] outline-none focus:border-[#2ab5b5] focus:ring-1 focus:ring-[#2ab5b5]/30 transition-all';
const labelClass = 'block text-[10px] font-black uppercase tracking-widest text-[#94A3B8] mb-1.5 ml-0.5';

const Section = ({ icon: Icon, title, subtitle, children, className = '' }) => (
  <section
    className={`bg-white border border-[#E2E8F0] rounded-[24px] p-6 md:p-8 shadow-sm ${className}`}
  >
    <div className="flex items-start gap-3 mb-6 pb-4 border-b border-slate-100">
      <div className="w-11 h-11 rounded-2xl bg-[#E3F2F2] text-[#1a6b8a] flex items-center justify-center shrink-0">
        <Icon size={22} strokeWidth={2.2} />
      </div>
      <div>
        <h2 className="text-lg font-black text-[#1E293B] tracking-tight">{title}</h2>
        {subtitle && <p className="text-sm text-[#64748B] font-medium mt-0.5">{subtitle}</p>}
      </div>
    </div>
    {children}
  </section>
);

const orgI18n = {
  en: {
    administration: 'Administration',
    orgProfile: 'Organization profile',
    orgIntro:
      'Complete identification, location, contact, capacity, and services so your hospital profile stays consistent across Medoho.',
    autoLoad: 'Profile details auto-load from doctor/staff setup when available.',
    cancelEdit: 'Cancel Edit',
    editProfile: 'Edit Profile',
    basicTitle: 'Basic organization details',
    basicSub: 'Primary information that identifies your establishment.',
    orgName: 'Organization name *',
    orgType: 'Organization type',
    regNo: 'Registration number (govt. ID)',
    licenseNo: 'Medical license number',
    estDate: 'Establishment date',
    tagline: 'Tagline',
    description: 'Description',
    logo: 'Logo',
    uploadLogo: 'Upload logo',
    removeLogo: 'Remove logo',
    addressTitle: 'Address & location',
    addressSub: 'Structured address, pincode, and optional map for patients and logistics.',
    branchesTitle: 'Branches',
    branchesSub: 'Add other locations if you run a chain or multi-site hospital.',
    noBranches: 'No branches added yet.',
    addBranch: 'Add branch',
    contactTitle: 'Contact information',
    contactSub: 'How patients and partners reach you.',
    phoneNumbers: 'Phone numbers',
    addNumber: 'Add another number',
    infraTitle: 'Infrastructure & capacity',
    infraSub: 'Beds, theatres, wards, and room tariffs.',
    staffTitle: 'Staff snapshot',
    staffSub: 'Optional headcount for planning (not individual records).',
    servicesTitle: 'Services & facilities',
    servicesSub: 'What clinical and support services you offer on campus.',
    saveHint: 'Changes are stored in this browser (demo). Use Save to persist to local profile.',
    save: 'Save organization',
    saved: 'Organization details saved successfully.'
  },
  hi: {
    administration: 'प्रशासन',
    orgProfile: 'ऑर्गनाइजेशन प्रोफाइल',
    orgIntro:
      'पहचान, लोकेशन, संपर्क, क्षमता और सेवाएं पूरी करें ताकि आपका अस्पताल प्रोफाइल पूरे Medoho में एक जैसा रहे।',
    autoLoad: 'प्रोफाइल डिटेल्स डॉक्टर/स्टाफ सेटअप से ऑटो-लोड होती हैं।',
    cancelEdit: 'एडिट रद्द करें',
    editProfile: 'प्रोफाइल एडिट करें',
    basicTitle: 'बेसिक ऑर्गनाइजेशन डिटेल्स',
    basicSub: 'आपकी संस्था की प्राथमिक पहचान जानकारी।',
    orgName: 'संस्था का नाम *',
    orgType: 'संस्था का प्रकार',
    regNo: 'रजिस्ट्रेशन नंबर (सरकारी आईडी)',
    licenseNo: 'मेडिकल लाइसेंस नंबर',
    estDate: 'स्थापना तिथि',
    tagline: 'टैगलाइन',
    description: 'विवरण',
    logo: 'लोगो',
    uploadLogo: 'लोगो अपलोड करें',
    removeLogo: 'लोगो हटाएं',
    addressTitle: 'पता और लोकेशन',
    addressSub: 'मरीजों और लॉजिस्टिक्स के लिए स्ट्रक्चर्ड पता, पिनकोड और मैप।',
    branchesTitle: 'ब्रांचेस',
    branchesSub: 'यदि चेन/मल्टी-साइट हॉस्पिटल है तो अन्य लोकेशन जोड़ें।',
    noBranches: 'अभी कोई ब्रांच नहीं जोड़ी गई।',
    addBranch: 'ब्रांच जोड़ें',
    contactTitle: 'संपर्क जानकारी',
    contactSub: 'मरीज और पार्टनर आपसे कैसे जुड़ें।',
    phoneNumbers: 'फोन नंबर',
    addNumber: 'एक और नंबर जोड़ें',
    infraTitle: 'इन्फ्रास्ट्रक्चर और क्षमता',
    infraSub: 'बेड, थिएटर, वार्ड और रूम टैरिफ।',
    staffTitle: 'स्टाफ स्नैपशॉट',
    staffSub: 'प्लानिंग के लिए वैकल्पिक हेडकाउंट।',
    servicesTitle: 'सेवाएं और सुविधाएं',
    servicesSub: 'कैंपस में उपलब्ध क्लिनिकल और सपोर्ट सेवाएं।',
    saveHint: 'परिवर्तन इस ब्राउज़र में स्टोर होते हैं (डेमो)। प्रोफाइल सेव करने के लिए Save दबाएं।',
    save: 'ऑर्गनाइजेशन सेव करें',
    saved: 'ऑर्गनाइजेशन डिटेल्स सफलतापूर्वक सेव हो गईं।'
  },
  gu: {
    administration: 'એડમિનિસ્ટ્રેશન',
    orgProfile: 'ઓર્ગેનાઇઝેશન પ્રોફાઇલ',
    orgIntro:
      'ઓળખ, સ્થાન, સંપર્ક, ક્ષમતા અને સેવાઓ પૂર્ણ કરો જેથી તમારી હોસ્પિટલ પ્રોફાઇલ Medoho માં એકસરખી રહે.',
    autoLoad: 'પ્રોફાઇલ વિગતો ડૉક્ટર/સ્ટાફ સેટઅપમાંથી ઓટો-લોડ થાય છે.',
    cancelEdit: 'એડિટ રદ કરો',
    editProfile: 'પ્રોફાઇલ એડિટ કરો',
    basicTitle: 'બેસિક ઓર્ગેનાઇઝેશન વિગતો',
    basicSub: 'તમારી સંસ્થા ઓળખતી પ્રાથમિક માહિતી.',
    orgName: 'સંસ્થાનું નામ *',
    orgType: 'સંસ્થાનો પ્રકાર',
    regNo: 'રજિસ્ટ્રેશન નંબર (સરકારી ID)',
    licenseNo: 'મેડિકલ લાઇસન્સ નંબર',
    estDate: 'સ્થાપના તારીખ',
    tagline: 'ટેગલાઇન',
    description: 'વર્ણન',
    logo: 'લોગો',
    uploadLogo: 'લોગો અપલોડ કરો',
    removeLogo: 'લોગો દૂર કરો',
    addressTitle: 'સરનામું અને સ્થાન',
    addressSub: 'દર્દીઓ અને લોજિસ્ટિક્સ માટે સ્ટ્રક્ચર્ડ સરનામું, પિનકોડ અને મેપ.',
    branchesTitle: 'બ્રાંચિસ',
    branchesSub: 'જો ચેઇન/મલ્ટી-સાઇટ હોસ્પિટલ હોય તો અન્ય સ્થાન ઉમેરો.',
    noBranches: 'હજુ સુધી કોઈ બ્રાંચ ઉમેરાઈ નથી.',
    addBranch: 'બ્રાંચ ઉમેરો',
    contactTitle: 'સંપર્ક માહિતી',
    contactSub: 'દર્દીઓ અને ભાગીદારો તમને કેવી રીતે સંપર્ક કરે.',
    phoneNumbers: 'ફોન નંબર',
    addNumber: 'બીજો નંબર ઉમેરો',
    infraTitle: 'ઇન્ફ્રાસ્ટ્રક્ચર અને ક્ષમતા',
    infraSub: 'બેડ, થિયેટર, વોર્ડ અને રૂમ ચાર્જ.',
    staffTitle: 'સ્ટાફ સ્નેપશોટ',
    staffSub: 'પ્લાનિંગ માટે વૈકલ્પિક હેડકાઉન્ટ.',
    servicesTitle: 'સેવાઓ અને સુવિધાઓ',
    servicesSub: 'કેમ્પસમાં ઉપલબ્ધ ક્લિનિકલ અને સપોર્ટ સેવાઓ.',
    saveHint: 'ફેરફારો આ બ્રાઉઝરમાં સંગ્રહિત થાય છે (ડેમો). પ્રોફાઇલ સેવ કરવા Save દબાવો.',
    save: 'ઓર્ગેનાઇઝેશન સેવ કરો',
    saved: 'ઓર્ગેનાઇઝેશન વિગતો સફળતાપૂર્વક સેવ થઈ.'
  }
};

const mergeDoctorDefaults = (org) => {
  const doctors = getStaffList().filter((item) => item.role === 'Doctor');
  const primaryDoctor = doctors[0];
  if (!primaryDoctor) return org;

  return {
    ...org,
    // If org basic details are empty, seed from primary doctor profile.
    email: org.email || primaryDoctor.email || '',
    phones: Array.isArray(org.phones) && org.phones.length ? org.phones : [primaryDoctor.mobile || ''],
    contactNumber: org.contactNumber || primaryDoctor.mobile || '',
    tagline: org.tagline || (primaryDoctor.department ? `${primaryDoctor.department} Care Center` : ''),
    description:
      org.description ||
      (primaryDoctor.name
        ? `Managed by ${primaryDoctor.name}. Update this profile with full organization details.`
        : '')
  };
};

const OrganizationPage = () => {
  const [form, setForm] = useState(null);
  const [saved, setSaved] = useState(false);
  const [isEditing, setIsEditing] = useState(false);
  const [lang, setLang] = useState(getAppLanguage());

  useEffect(() => {
    setForm(mergeDoctorDefaults(getOrganizationProfile()));
  }, []);

  useEffect(() => {
    const refresh = () => setLang(getAppLanguage());
    window.addEventListener('storage', refresh);
    window.addEventListener('medoho-language-changed', refresh);
    return () => {
      window.removeEventListener('storage', refresh);
      window.removeEventListener('medoho-language-changed', refresh);
    };
  }, []);

  const t = useMemo(() => orgI18n[lang] || orgI18n.en, [lang]);

  if (!form) return null;

  const update = (key, value) => {
    setForm((prev) => ({ ...prev, [key]: value }));
    setSaved(false);
  };

  const updateNested = (parent, key, value) => {
    setForm((prev) => ({
      ...prev,
      [parent]: { ...(prev[parent] || {}), [key]: value }
    }));
    setSaved(false);
  };

  const setPhone = (index, value) => {
    const next = [...(form.phones || [''])];
    next[index] = value;
    update('phones', next);
  };

  const addPhone = () => {
    update('phones', [...(form.phones || []), '']);
  };

  const removePhone = (index) => {
    const next = (form.phones || []).filter((_, i) => i !== index);
    update('phones', next.length ? next : ['']);
  };

  const addBranch = () => {
    const id = `br-${Date.now()}`;
    const list = [...(form.branches || [])];
    list.push({
      id,
      name: '',
      addressLine: '',
      area: '',
      city: '',
      state: '',
      country: form.country || 'India',
      pincode: '',
      mapUrl: '',
      phone: ''
    });
    update('branches', list);
  };

  const updateBranch = (id, field, value) => {
    const list = (form.branches || []).map((b) => (b.id === id ? { ...b, [field]: value } : b));
    update('branches', list);
  };

  const removeBranch = (id) => {
    update(
      'branches',
      (form.branches || []).filter((b) => b.id !== id)
    );
  };

  const addRoomType = () => {
    const roomTypes = [...(form.infrastructure?.roomTypes || [])];
    roomTypes.push({ id: `rt-${Date.now()}`, name: '', chargePerDay: '' });
    updateNested('infrastructure', 'roomTypes', roomTypes);
  };

  const updateRoomType = (id, field, value) => {
    const roomTypes = (form.infrastructure?.roomTypes || []).map((r) =>
      r.id === id ? { ...r, [field]: value } : r
    );
    updateNested('infrastructure', 'roomTypes', roomTypes);
  };

  const removeRoomType = (id) => {
    updateNested(
      'infrastructure',
      'roomTypes',
      (form.infrastructure?.roomTypes || []).filter((r) => r.id !== id)
    );
  };

  const onLogoChange = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith('image/')) return;
    if (file.size > 2 * 1024 * 1024) {
      window.alert('Please choose an image under 2 MB.');
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      update('logoUrl', reader.result);
    };
    reader.readAsDataURL(file);
    e.target.value = '';
  };

  const handleSave = () => {
    const parts = [
      form.addressLine,
      form.area,
      form.city,
      form.state,
      form.pincode,
      form.country
    ].filter(Boolean);
    const combinedAddress = parts.join(', ') || form.address || '';

    saveOrganizationProfile({
      ...form,
      contactNumber: form.phones?.[0] || form.contactNumber || '',
      address: combinedAddress,
      facilities: {
        ...(form.facilities || {}),
        beds: Number(form.infrastructure?.totalBeds) || form.facilities?.beds || 0,
        icuAvailable: Number(form.infrastructure?.icuBeds) > 0,
        operationTheatreAvailable: Number(form.infrastructure?.operationTheaters) > 0
      }
    });
    setSaved(true);
    setIsEditing(false);
  };

  const mapSrc =
    form.mapEmbedUrl && form.mapEmbedUrl.includes('http')
      ? form.mapEmbedUrl
      : form.mapEmbedUrl
        ? `https://www.google.com/maps?q=${encodeURIComponent(form.mapEmbedUrl)}&output=embed`
        : '';

  return (
    <div className="min-h-screen bg-[#F8FAFC] pb-24">
      <div className="max-w-[1200px] mx-auto px-4 sm:px-6 lg:px-8 py-8 lg:py-10 space-y-8">
        <div className="relative overflow-hidden rounded-[28px] bg-gradient-to-br from-[#1a6b8a] via-[#1e8099] to-[#2ab5b5] p-8 md:p-10 text-white shadow-lg shadow-[#1a6b8a]/20">
          <div className="relative z-10 max-w-2xl">
            <p className="text-[10px] font-black uppercase tracking-[0.25em] text-white/80 mb-2">
              {t.administration}
            </p>
            <h1 className="text-3xl md:text-4xl font-black tracking-tight mb-2">{t.orgProfile}</h1>
            <p className="text-white/90 font-medium text-sm md:text-base leading-relaxed">
              {t.orgIntro}
            </p>
          </div>
          <div className="absolute -right-8 -bottom-12 w-48 h-48 rounded-full bg-white/10 blur-2xl pointer-events-none" />
        </div>

        <div className="bg-white border border-[#E2E8F0] rounded-2xl p-4 flex items-center justify-between gap-3">
          <p className="text-sm font-medium text-[#64748B]">
            {t.autoLoad}
          </p>
          <button
            type="button"
            onClick={() => setIsEditing((prev) => !prev)}
            className={`px-5 py-2.5 rounded-xl text-xs font-black uppercase tracking-wider transition-all ${
              isEditing
                ? 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                : 'bg-brand-gradient text-white shadow-md shadow-[#1a6b8a]/20'
            }`}
          >
            {isEditing ? t.cancelEdit : t.editProfile}
          </button>
        </div>

        <div className={!isEditing ? 'pointer-events-none opacity-85 select-none' : ''}>
        <Section
          icon={Building2}
          title={t.basicTitle}
          subtitle={t.basicSub}
        >
          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            <div>
              <label className={labelClass}>Organization name *</label>
              <input
                value={form.name || ''}
                onChange={(e) => update('name', e.target.value)}
                className={inputClass}
                placeholder="Hospital / clinic name"
              />
            </div>
            <div>
              <label className={labelClass}>Organization type</label>
              <select
                value={form.organizationType || 'Hospital'}
                onChange={(e) => update('organizationType', e.target.value)}
                className={inputClass}
              >
                {ORGANIZATION_TYPES.map((t) => (
                  <option key={t} value={t}>
                    {t}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className={labelClass}>Registration number (govt. ID)</label>
              <input
                value={form.registrationNumber || ''}
                onChange={(e) => update('registrationNumber', e.target.value)}
                className={inputClass}
                placeholder="Approved registration / establishment ID"
              />
            </div>
            <div>
              <label className={labelClass}>Medical license number</label>
              <input
                value={form.licenseNumber || ''}
                onChange={(e) => update('licenseNumber', e.target.value)}
                className={inputClass}
                placeholder="License to operate"
              />
            </div>
            <div>
              <label className={labelClass}>Establishment date</label>
              <input
                type="date"
                value={form.establishmentDate || ''}
                onChange={(e) => update('establishmentDate', e.target.value)}
                className={inputClass}
              />
            </div>
            <div>
              <label className={labelClass}>Tagline</label>
              <input
                value={form.tagline || ''}
                onChange={(e) => update('tagline', e.target.value)}
                className={inputClass}
                placeholder="Short line under your name"
              />
            </div>
          </div>
          <div className="mt-5">
            <label className={labelClass}>Description</label>
            <textarea
              value={form.description || ''}
              onChange={(e) => update('description', e.target.value)}
              rows={3}
              className={`${inputClass} min-h-[96px] resize-y`}
              placeholder="Brief description of services and focus areas"
            />
          </div>
          <div className="mt-6 flex flex-col sm:flex-row gap-6 items-start">
            <div className="flex flex-col gap-2">
              <label className={labelClass}>Logo</label>
              <div className="flex items-center gap-4">
                <div className="w-24 h-24 rounded-2xl border-2 border-dashed border-[#E2E8F0] bg-[#FAFBFC] flex items-center justify-center overflow-hidden">
                  {form.logoUrl ? (
                    <img src={form.logoUrl} alt="Logo" className="max-w-full max-h-full object-contain" />
                  ) : (
                    <ImageIcon className="text-[#CBD5E1]" size={32} />
                  )}
                </div>
                <div className="flex flex-col gap-2">
                  <label className="cursor-pointer">
                    <span className="inline-flex items-center justify-center px-4 py-2.5 rounded-xl bg-[#1E293B] text-white text-xs font-black uppercase tracking-wider hover:bg-[#334155] transition-colors">
                      Upload logo
                    </span>
                    <input type="file" accept="image/*" className="hidden" onChange={onLogoChange} />
                  </label>
                  {form.logoUrl && (
                    <button
                      type="button"
                      onClick={() => update('logoUrl', '')}
                      className="text-xs font-bold text-rose-600 hover:underline text-left"
                    >
                      Remove logo
                    </button>
                  )}
                  <p className="text-[11px] text-[#94A3B8] font-medium max-w-xs">PNG or JPG, max 2 MB.</p>
                </div>
              </div>
            </div>
          </div>
        </Section>

        <Section
          icon={MapPin}
          title={t.addressTitle}
          subtitle={t.addressSub}
        >
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
            <div className="sm:col-span-2">
              <label className={labelClass}>Street / building</label>
              <input
                value={form.addressLine || ''}
                onChange={(e) => update('addressLine', e.target.value)}
                className={inputClass}
                placeholder="Street, building name"
              />
            </div>
            <div>
              <label className={labelClass}>Area / locality</label>
              <input
                value={form.area || ''}
                onChange={(e) => update('area', e.target.value)}
                className={inputClass}
                placeholder="Area"
              />
            </div>
            <div>
              <label className={labelClass}>City</label>
              <input
                value={form.city || ''}
                onChange={(e) => update('city', e.target.value)}
                className={inputClass}
                placeholder="City"
              />
            </div>
            <div>
              <label className={labelClass}>State</label>
              <input
                value={form.state || ''}
                onChange={(e) => update('state', e.target.value)}
                className={inputClass}
                placeholder="State"
              />
            </div>
            <div>
              <label className={labelClass}>Country</label>
              <input
                value={form.country || ''}
                onChange={(e) => update('country', e.target.value)}
                className={inputClass}
                placeholder="Country"
              />
            </div>
            <div>
              <label className={labelClass}>Pincode</label>
              <input
                value={form.pincode || ''}
                onChange={(e) => update('pincode', e.target.value)}
                className={inputClass}
                placeholder="PIN / ZIP"
              />
            </div>
          </div>
          <div className="mt-5">
            <label className={labelClass}>Google Maps (embed URL or place link)</label>
            <input
              value={form.mapEmbedUrl || ''}
              onChange={(e) => update('mapEmbedUrl', e.target.value)}
              className={inputClass}
              placeholder="https://maps.google.com/... or embed iframe src"
            />
            <p className="text-[11px] text-[#94A3B8] mt-1.5 font-medium">
              Paste a Maps share link or embed URL; preview appears below when valid.
            </p>
          </div>
          {mapSrc && (
            <div className="mt-5 rounded-2xl overflow-hidden border border-[#E2E8F0] h-[220px] bg-slate-100">
              <iframe
                title="Map preview"
                src={mapSrc}
                className="w-full h-full border-0"
                loading="lazy"
                referrerPolicy="no-referrer-when-downgrade"
              />
            </div>
          )}
        </Section>

        <Section
          icon={Building2}
          title={t.branchesTitle}
          subtitle={t.branchesSub}
        >
          <div className="space-y-4">
            {(form.branches || []).length === 0 && (
              <p className="text-sm text-[#64748B] font-medium">{t.noBranches}</p>
            )}
            {(form.branches || []).map((b) => (
              <div
                key={b.id}
                className="p-5 rounded-2xl border border-slate-100 bg-[#FAFBFC] space-y-4"
              >
                <div className="flex justify-between items-start gap-2">
                  <input
                    value={b.name || ''}
                    onChange={(e) => updateBranch(b.id, 'name', e.target.value)}
                    className={`${inputClass} font-black text-[#1E293B]`}
                    placeholder="Branch name"
                  />
                  <button
                    type="button"
                    onClick={() => removeBranch(b.id)}
                    className="p-2.5 rounded-xl text-rose-600 hover:bg-rose-50 transition-colors shrink-0"
                    aria-label="Remove branch"
                  >
                    <Trash2 size={18} />
                  </button>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <input
                    value={b.addressLine || ''}
                    onChange={(e) => updateBranch(b.id, 'addressLine', e.target.value)}
                    className={inputClass}
                    placeholder="Address line"
                  />
                  <input
                    value={b.area || ''}
                    onChange={(e) => updateBranch(b.id, 'area', e.target.value)}
                    className={inputClass}
                    placeholder="Area"
                  />
                  <input
                    value={b.city || ''}
                    onChange={(e) => updateBranch(b.id, 'city', e.target.value)}
                    className={inputClass}
                    placeholder="City"
                  />
                  <input
                    value={b.state || ''}
                    onChange={(e) => updateBranch(b.id, 'state', e.target.value)}
                    className={inputClass}
                    placeholder="State"
                  />
                  <input
                    value={b.country || ''}
                    onChange={(e) => updateBranch(b.id, 'country', e.target.value)}
                    className={inputClass}
                    placeholder="Country"
                  />
                  <input
                    value={b.pincode || ''}
                    onChange={(e) => updateBranch(b.id, 'pincode', e.target.value)}
                    className={inputClass}
                    placeholder="Pincode"
                  />
                  <input
                    value={b.phone || ''}
                    onChange={(e) => updateBranch(b.id, 'phone', e.target.value)}
                    className={inputClass}
                    placeholder="Branch phone"
                  />
                  <input
                    value={b.mapUrl || ''}
                    onChange={(e) => updateBranch(b.id, 'mapUrl', e.target.value)}
                    className={inputClass}
                    placeholder="Maps link (optional)"
                  />
                </div>
              </div>
            ))}
            <button
              type="button"
              onClick={addBranch}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl border-2 border-dashed border-[#2ab5b5]/40 text-[#1a6b8a] text-sm font-black uppercase tracking-wider hover:bg-[#E3F2F2] transition-colors"
            >
              <Plus size={18} /> {t.addBranch}
            </button>
          </div>
        </Section>

        <Section
          icon={Phone}
          title={t.contactTitle}
          subtitle={t.contactSub}
        >
          <div className="space-y-4">
            <div>
              <label className={labelClass}>{t.phoneNumbers}</label>
              {(form.phones || ['']).map((p, i) => (
                <div key={i} className="flex gap-2 mb-2">
                  <div className="relative flex-1">
                    <Phone
                      size={16}
                      className="absolute left-3 top-1/2 -translate-y-1/2 text-[#94A3B8]"
                    />
                    <input
                      value={p}
                      onChange={(e) => setPhone(i, e.target.value)}
                      className={`${inputClass} pl-10`}
                      placeholder={i === 0 ? 'Primary number' : 'Alternate number'}
                    />
                  </div>
                  {(form.phones || []).length > 1 && (
                    <button
                      type="button"
                      onClick={() => removePhone(i)}
                      className="p-3 rounded-xl border border-[#E2E8F0] text-[#94A3B8] hover:text-rose-600 hover:border-rose-100"
                    >
                      <Trash2 size={18} />
                    </button>
                  )}
                </div>
              ))}
              <button
                type="button"
                onClick={addPhone}
                className="text-sm font-black text-[#1a6b8a] flex items-center gap-1 hover:underline"
              >
                <Plus size={16} /> {t.addNumber}
              </button>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-5 pt-2">
              <div>
                <label className={labelClass}>Emergency contact</label>
                <input
                  value={form.emergencyPhone || ''}
                  onChange={(e) => update('emergencyPhone', e.target.value)}
                  className={inputClass}
                  placeholder="24×7 / casualty line"
                />
              </div>
              <div>
                <label className={labelClass}>Email</label>
                <div className="relative">
                  <Mail
                    size={16}
                    className="absolute left-3 top-1/2 -translate-y-1/2 text-[#94A3B8]"
                  />
                  <input
                    value={form.email || ''}
                    onChange={(e) => update('email', e.target.value)}
                    className={`${inputClass} pl-10`}
                    placeholder="contact@hospital.com"
                  />
                </div>
              </div>
              <div className="md:col-span-2">
                <label className={labelClass}>Website</label>
                <div className="relative">
                  <Globe
                    size={16}
                    className="absolute left-3 top-1/2 -translate-y-1/2 text-[#94A3B8]"
                  />
                  <input
                    value={form.website || ''}
                    onChange={(e) => update('website', e.target.value)}
                    className={`${inputClass} pl-10`}
                    placeholder="https://"
                  />
                </div>
              </div>
            </div>
            <div className="pt-4 border-t border-slate-100">
              <p className={`${labelClass} mb-3`}>Social media</p>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <input
                  value={form.social?.facebook || ''}
                  onChange={(e) => updateNested('social', 'facebook', e.target.value)}
                  className={inputClass}
                  placeholder="Facebook URL"
                />
                <input
                  value={form.social?.twitter || ''}
                  onChange={(e) => updateNested('social', 'twitter', e.target.value)}
                  className={inputClass}
                  placeholder="X (Twitter) URL"
                />
                <input
                  value={form.social?.instagram || ''}
                  onChange={(e) => updateNested('social', 'instagram', e.target.value)}
                  className={inputClass}
                  placeholder="Instagram URL"
                />
                <input
                  value={form.social?.linkedin || ''}
                  onChange={(e) => updateNested('social', 'linkedin', e.target.value)}
                  className={inputClass}
                  placeholder="LinkedIn URL"
                />
              </div>
            </div>
          </div>
        </Section>

        <div className="grid grid-cols-1 xl:grid-cols-2 gap-8">
          <Section
            icon={BedDouble}
            title={t.infraTitle}
            subtitle={t.infraSub}
          >
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className={labelClass}>Total beds</label>
                <input
                  type="number"
                  min={0}
                  value={form.infrastructure?.totalBeds ?? ''}
                  onChange={(e) =>
                    updateNested('infrastructure', 'totalBeds', Number(e.target.value) || 0)
                  }
                  className={inputClass}
                />
              </div>
              <div>
                <label className={labelClass}>ICU beds</label>
                <input
                  type="number"
                  min={0}
                  value={form.infrastructure?.icuBeds ?? ''}
                  onChange={(e) =>
                    updateNested('infrastructure', 'icuBeds', Number(e.target.value) || 0)
                  }
                  className={inputClass}
                />
              </div>
              <div>
                <label className={labelClass}>Operation theaters</label>
                <input
                  type="number"
                  min={0}
                  value={form.infrastructure?.operationTheaters ?? ''}
                  onChange={(e) =>
                    updateNested('infrastructure', 'operationTheaters', Number(e.target.value) || 0)
                  }
                  className={inputClass}
                />
              </div>
              <div>
                <label className={labelClass}>General wards</label>
                <input
                  type="number"
                  min={0}
                  value={form.infrastructure?.wardsGeneral ?? ''}
                  onChange={(e) =>
                    updateNested('infrastructure', 'wardsGeneral', Number(e.target.value) || 0)
                  }
                  className={inputClass}
                />
              </div>
              <div className="col-span-2">
                <label className={labelClass}>Private wards</label>
                <input
                  type="number"
                  min={0}
                  value={form.infrastructure?.wardsPrivate ?? ''}
                  onChange={(e) =>
                    updateNested('infrastructure', 'wardsPrivate', Number(e.target.value) || 0)
                  }
                  className={inputClass}
                />
              </div>
            </div>
            <div className="mt-6">
              <div className="flex items-center justify-between mb-3">
                <p className={`${labelClass} mb-0`}>Room types & charges (per day)</p>
                <button
                  type="button"
                  onClick={addRoomType}
                  className="text-xs font-black text-[#1a6b8a] uppercase tracking-wider flex items-center gap-1 hover:underline"
                >
                  <Plus size={14} /> Add row
                </button>
              </div>
              <div className="rounded-xl border border-[#E2E8F0] overflow-hidden">
                <div className="grid grid-cols-[1fr_120px_40px] gap-2 px-3 py-2 bg-slate-50 text-[10px] font-black uppercase tracking-widest text-[#64748B]">
                  <span>Room type</span>
                  <span>Charge</span>
                  <span />
                </div>
                {(form.infrastructure?.roomTypes || []).map((r) => (
                  <div
                    key={r.id}
                    className="grid grid-cols-[1fr_120px_40px] gap-2 px-3 py-2 border-t border-[#E2E8F0] items-center bg-white"
                  >
                    <input
                      value={r.name || ''}
                      onChange={(e) => updateRoomType(r.id, 'name', e.target.value)}
                      className={`${inputClass} py-2 text-sm`}
                      placeholder="e.g. Deluxe"
                    />
                    <input
                      type="number"
                      min={0}
                      value={r.chargePerDay === '' || r.chargePerDay == null ? '' : r.chargePerDay}
                      onChange={(e) =>
                        updateRoomType(r.id, 'chargePerDay', e.target.value === '' ? '' : Number(e.target.value))
                      }
                      className={`${inputClass} py-2 text-sm`}
                      placeholder="₹"
                    />
                    <button
                      type="button"
                      onClick={() => removeRoomType(r.id)}
                      className="p-2 text-[#94A3B8] hover:text-rose-600 justify-self-end"
                    >
                      <Trash2 size={16} />
                    </button>
                  </div>
                ))}
              </div>
            </div>
          </Section>

          <Section
            icon={Users2}
            title={t.staffTitle}
            subtitle={t.staffSub}
          >
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className={labelClass}>Doctors</label>
                <input
                  type="number"
                  min={0}
                  value={form.staffSummary?.doctors ?? 0}
                  onChange={(e) =>
                    updateNested('staffSummary', 'doctors', Number(e.target.value) || 0)
                  }
                  className={inputClass}
                />
              </div>
              <div>
                <label className={labelClass}>Nurses</label>
                <input
                  type="number"
                  min={0}
                  value={form.staffSummary?.nurses ?? 0}
                  onChange={(e) =>
                    updateNested('staffSummary', 'nurses', Number(e.target.value) || 0)
                  }
                  className={inputClass}
                />
              </div>
              <div>
                <label className={labelClass}>Reception</label>
                <input
                  type="number"
                  min={0}
                  value={form.staffSummary?.receptionists ?? 0}
                  onChange={(e) =>
                    updateNested('staffSummary', 'receptionists', Number(e.target.value) || 0)
                  }
                  className={inputClass}
                />
              </div>
              <div>
                <label className={labelClass}>Admins</label>
                <input
                  type="number"
                  min={0}
                  value={form.staffSummary?.admins ?? 0}
                  onChange={(e) =>
                    updateNested('staffSummary', 'admins', Number(e.target.value) || 0)
                  }
                  className={inputClass}
                />
              </div>
            </div>
          </Section>
        </div>

        <Section
          icon={Stethoscope}
          title={t.servicesTitle}
          subtitle={t.servicesSub}
        >
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
            {[
              { key: 'opd', label: 'OPD (Outpatient)' },
              { key: 'ipd', label: 'IPD (Inpatient)' },
              { key: 'emergency', label: 'Emergency services' },
              { key: 'pharmacy', label: 'Pharmacy' },
              { key: 'laboratory', label: 'Laboratory' },
              { key: 'radiology', label: 'Radiology (imaging)' },
              { key: 'ambulance', label: 'Ambulance service' }
            ].map(({ key, label }) => (
              <label
                key={key}
                className={`flex items-center gap-3 p-4 rounded-2xl border cursor-pointer transition-all ${
                  form.services?.[key]
                    ? 'border-[#2ab5b5] bg-[#E3F2F2]/80'
                    : 'border-[#E2E8F0] bg-[#FAFBFC] hover:border-slate-200'
                }`}
              >
                <input
                  type="checkbox"
                  checked={!!form.services?.[key]}
                  onChange={(e) => updateNested('services', key, e.target.checked)}
                  className="w-4 h-4 rounded border-[#CBD5E1] text-[#2ab5b5] focus:ring-[#2ab5b5]"
                />
                <span className="text-sm font-bold text-[#1E293B]">{label}</span>
              </label>
            ))}
          </div>
          <div
            className={`mt-6 p-5 rounded-2xl border border-dashed ${
              form.services?.radiology ? 'border-[#2ab5b5]/40 bg-[#F8FDFC]' : 'border-slate-200 bg-slate-50 opacity-70'
            }`}
          >
            <div className="flex items-center gap-2 mb-3">
              <Activity size={18} className="text-[#1a6b8a]" />
              <span className="text-sm font-black text-[#1E293B]">Radiology modalities</span>
            </div>
            <p className="text-xs text-[#64748B] font-medium mb-3">
              Enable when radiology is selected; specify available modalities.
            </p>
            <div className="flex flex-wrap gap-4">
              {[
                { key: 'radiologyXray', label: 'X-ray' },
                { key: 'radiologyMri', label: 'MRI' },
                { key: 'radiologyCt', label: 'CT scan' }
              ].map(({ key, label }) => (
                <label key={key} className="flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    disabled={!form.services?.radiology}
                    checked={!!form.services?.[key]}
                    onChange={(e) => updateNested('services', key, e.target.checked)}
                    className="w-4 h-4 rounded border-[#CBD5E1] text-[#2ab5b5]"
                  />
                  <span className="text-sm font-semibold text-[#475569]">{label}</span>
                </label>
              ))}
            </div>
          </div>
        </Section>
        </div>

        <div className="sticky bottom-4 z-20 flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-4 p-5 rounded-[20px] bg-white/95 backdrop-blur border border-[#E2E8F0] shadow-lg shadow-slate-200/50">
          <p className="text-sm text-[#64748B] font-medium">
            {t.saveHint}
          </p>
          <button
            type="button"
            onClick={handleSave}
            disabled={!isEditing}
            className="bg-brand-gradient text-white px-8 py-3.5 rounded-xl text-sm font-black uppercase tracking-wider shadow-md shadow-[#1a6b8a]/25 hover:opacity-95 transition-opacity shrink-0"
          >
            {t.save}
          </button>
        </div>

        {saved && (
          <div className="text-sm font-bold text-emerald-700 bg-emerald-50 border border-emerald-100 rounded-xl px-4 py-3 inline-flex items-center gap-2">
            <CheckCircle2 size={16} /> {t.saved}
          </div>
        )}
      </div>
    </div>
  );
};

export default OrganizationPage;
