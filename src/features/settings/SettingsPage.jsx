import React, { useEffect, useMemo, useState } from 'react';
import {
  Shield,
  Lock,
  FileText,
  HelpCircle,
  Info,
  ChevronRight,
  CheckCircle2
} from 'lucide-react';

const SETTINGS_STORAGE_KEY = 'medoho_app_settings';

const defaultSettings = {
  language: 'en',
  theme: 'light',
  security: {
    password: 'admin123',
    twoFactorEnabled: false,
    loginAlerts: true,
    activeSessions: [
      { id: 'sess-1', device: 'Chrome on Windows', location: 'Ahmedabad, IN', isCurrent: true },
      { id: 'sess-2', device: 'Mobile App Android', location: 'Ahmedabad, IN', isCurrent: false }
    ]
  },
  privacy: {
    profileVisibility: 'staff_only',
    shareAnalytics: false,
    allowMarketing: false,
    maskSensitiveData: true
  },
  terms: {
    accepted: true,
    acceptedAt: '2026-04-01T09:00:00.000Z'
  },
  help: {
    tickets: []
  }
};

const inputClass =
  'w-full border rounded-xl px-4 py-2.5 text-sm font-semibold outline-none transition-all';

const i18n = {
  en: {
    pageTitle: 'Settings',
    pageSub: 'Manage language, security, privacy, legal information, and support details.',
    language: 'Language',
    languageDesc: 'Choose app display language.',
    security: 'Security',
    securityDesc: 'Password, device sessions, and access controls.',
    privacy: 'Privacy',
    privacyDesc: 'Control profile visibility and data sharing.',
    terms: 'Terms',
    termsDesc: 'Read terms of service and legal conditions.',
    help: 'Help',
    helpDesc: 'Get support, FAQs, and contact options.',
    about: 'About',
    aboutDesc: 'App version, company info, and credits.',
    appLanguage: 'App language',
    languageSaved: 'Selected language is saved and auto-loaded on next session.',
    privacyLong:
      'Medoho is designed for real clinical workflows where patient trust is central. Privacy controls in this system help clinics and hospitals decide who can view profile data, how operational analytics are shared, and how sensitive fields should appear by default. For daily operations, only authorized staff should access patient-identifiable records. For performance insights, anonymized analytics can be used to improve appointments, reports, and care quality without exposing private patient identity. Medoho recommends privacy-first defaults for every organization so doctors, staff, and patients can work confidently in one connected workspace.',
    termsLong:
      'Medoho provides a unified digital workspace for appointments, patient records, prescriptions, reports, and video consultations. By using this application, your organization confirms that all medical data will be handled according to applicable healthcare, consent, and confidentiality standards. Users are responsible for validating clinical entries before sharing documents, ensuring authorized access controls, and maintaining accurate records for treatment continuity. The platform is built to support single-doctor clinics as well as multi-department hospitals, and should be used in alignment with internal compliance policies and local medical regulations.',
    helpTitle: 'Medoho support contact',
    helpSub: 'For onboarding, plans, and product support, use the official Medoho channels below.',
    contactPhone: 'Mobile',
    contactEmail: 'Email',
    contactWebsite: 'Website'
  },
  hi: {
    pageTitle: 'सेटिंग्स',
    pageSub: 'भाषा, सुरक्षा, प्राइवेसी, कानूनी जानकारी और सपोर्ट डिटेल्स मैनेज करें।',
    language: 'भाषा',
    languageDesc: 'ऐप की भाषा चुनें।',
    security: 'सुरक्षा',
    securityDesc: 'पासवर्ड, डिवाइस सेशन और एक्सेस कंट्रोल।',
    privacy: 'प्राइवेसी',
    privacyDesc: 'प्रोफाइल विजिबिलिटी और डेटा शेयरिंग नियंत्रित करें।',
    terms: 'शर्तें',
    termsDesc: 'सेवा की शर्तें और कानूनी जानकारी पढ़ें।',
    help: 'मदद',
    helpDesc: 'सपोर्ट, FAQ और संपर्क विकल्प।',
    about: 'अबाउट',
    aboutDesc: 'ऐप संस्करण, कंपनी जानकारी और क्रेडिट्स।',
    appLanguage: 'ऐप भाषा',
    languageSaved: 'भाषा सेव हो गई है और अगली बार ऑटो-लोड होगी।',
    privacyLong:
      'Medoho को वास्तविक क्लिनिकल वर्कफ़्लो के लिए बनाया गया है, जहां मरीज का भरोसा सबसे महत्वपूर्ण है। इस सिस्टम में दिए गए प्राइवेसी कंट्रोल्स क्लिनिक और अस्पतालों को यह तय करने में मदद करते हैं कि प्रोफाइल डेटा कौन देख सकता है, ऑपरेशनल एनालिटिक्स कैसे शेयर हों, और संवेदनशील जानकारी डिफ़ॉल्ट रूप से कैसे दिखाई जाए। रोज़मर्रा के काम में केवल अधिकृत स्टाफ को ही मरीज की पहचान योग्य जानकारी तक पहुंच मिलनी चाहिए। प्रदर्शन सुधार के लिए अनाम (anonymized) एनालिटिक्स का उपयोग किया जा सकता है, जिससे मरीज की निजी पहचान सुरक्षित रहती है। Medoho हर संगठन के लिए प्राइवेसी-फर्स्ट डिफ़ॉल्ट अपनाने की सलाह देता है।',
    termsLong:
      'Medoho अपॉइंटमेंट, मरीज रिकॉर्ड, प्रिस्क्रिप्शन, रिपोर्ट और वीडियो कंसल्टेशन के लिए एक यूनिफाइड डिजिटल वर्कस्पेस प्रदान करता है। इस एप्लिकेशन का उपयोग करके आपका संगठन यह सुनिश्चित करता है कि सभी मेडिकल डेटा लागू स्वास्थ्य, सहमति (consent) और गोपनीयता मानकों के अनुसार संभाले जाएंगे। उपयोगकर्ता क्लिनिकल एंट्री शेयर करने से पहले सत्यापन, अधिकृत एक्सेस कंट्रोल बनाए रखने और उपचार निरंतरता के लिए रिकॉर्ड की शुद्धता सुनिश्चित करने के लिए जिम्मेदार हैं। यह प्लेटफॉर्म सिंगल डॉक्टर क्लिनिक से लेकर मल्टी-डिपार्टमेंट हॉस्पिटल तक के लिए बनाया गया है।',
    helpTitle: 'Medoho सपोर्ट संपर्क',
    helpSub: 'ऑनबोर्डिंग, प्लान और प्रोडक्ट सपोर्ट के लिए नीचे दिए गए आधिकारिक Medoho चैनल इस्तेमाल करें।',
    contactPhone: 'मोबाइल',
    contactEmail: 'ईमेल',
    contactWebsite: 'वेबसाइट'
  },
  gu: {
    pageTitle: 'સેટિંગ્સ',
    pageSub: 'ભાષા, સુરક્ષા, પ્રાઇવસી, કાનૂની માહિતી અને સપોર્ટ વિગતો મેનેજ કરો.',
    language: 'ભાષા',
    languageDesc: 'એપની ભાષા પસંદ કરો.',
    security: 'સુરક્ષા',
    securityDesc: 'પાસવર્ડ, ડિવાઇસ સેશન અને ઍક્સેસ કંટ્રોલ.',
    privacy: 'પ્રાઇવસી',
    privacyDesc: 'પ્રોફાઇલ વિઝિબિલિટી અને ડેટા શેરિંગ નિયંત્રિત કરો.',
    terms: 'શરતો',
    termsDesc: 'સેવાની શરતો અને કાનૂની માહિતી વાંચો.',
    help: 'મદદ',
    helpDesc: 'સપોર્ટ, FAQ અને સંપર્ક વિકલ્પો.',
    about: 'અમારા વિશે',
    aboutDesc: 'એપ વર્ઝન, કંપની માહિતી અને ક્રેડિટ્સ.',
    appLanguage: 'એપ ભાષા',
    languageSaved: 'ભાષા સેવ થાય છે અને આગળની સેશનમાં ઓટો-લોડ થાય છે.',
    privacyLong:
      'Medoho વાસ્તવિક ક્લિનિકલ વર્કફ્લો માટે બનાવાયેલ પ્લેટફોર્મ છે, જ્યાં દર્દીની વિશ્વસનીયતા સર્વોપરી છે. અહીંના પ્રાઇવસી કંટ્રોલ્સ ક્લિનિક અને હોસ્પિટલને નક્કી કરવામાં મદદ કરે છે કે પ્રોફાઇલ માહિતી કોને દેખાડવી, ઓપરેશનલ એનાલિટિક્સ કેવી રીતે શેર કરવી અને સેન્સિટિવ ફીલ્ડ્સ ડિફોલ્ટ રીતે કેવી દેખાવવી. દૈનિક કામગીરીમાં માત્ર ઓથોરાઇઝ્ડ સ્ટાફને જ દર્દી ઓળખી શકાય તેવી માહિતી સુધી ઍક્સેસ હોવી જોઈએ. કામગીરી સુધારવા માટે એનૉનિમાઇઝ્ડ એનાલિટિક્સ ઉપયોગી છે અને દર્દીની ઓળખ સુરક્ષિત રહે છે. Medoho દરેક સંસ્થાને privacy-first default અપનાવવાની ભલામણ કરે છે.',
    termsLong:
      'Medoho એપોઇન્ટમેન્ટ, પેશન્ટ રેકોર્ડ, પ્રિસ્ક્રિપ્શન, રિપોર્ટ અને વિડિયો કન્સલ્ટેશન માટે એકીકૃત ડિજિટલ વર્કસ્પેસ આપે છે. આ એપ્લિકેશનનો ઉપયોગ કરીને તમારી સંસ્થા ખાતરી આપે છે કે તમામ મેડિકલ ડેટા લાગુ પડતા હેલ્થકેર, કન્સેન્ટ અને કોન્ફિડેન્શિયલિટી ધોરણો મુજબ સંભાળવામાં આવશે. યુઝર્સે ક્લિનિકલ એન્ટ્રી શેર કરતા પહેલા ચકાસણી કરવી, ઓથોરાઇઝ્ડ ઍક્સેસ જાળવવો અને ટ્રીટમેન્ટ કન્ટિન્યુઇટી માટે ચોક્સાઈભર્યા રેકોર્ડ જાળવવા જરૂરી છે. આ પ્લેટફોર્મ સિંગલ ડૉક્ટર ક્લિનિકથી લઈને મલ્ટી-ડિપાર્ટમેન્ટ હોસ્પિટલ સુધી માટે બનાવાયું છે.',
    helpTitle: 'Medoho સપોર્ટ સંપર્ક',
    helpSub: 'Onboarding, plans અને product support માટે નીચેના official Medoho channels ઉપયોગ કરો.',
    contactPhone: 'મોબાઇલ',
    contactEmail: 'ઇમેઇલ',
    contactWebsite: 'વેબસાઇટ'
  }
};

function readSettings() {
  try {
    const raw = localStorage.getItem(SETTINGS_STORAGE_KEY);
    if (!raw) return defaultSettings;
    const parsed = JSON.parse(raw);
    return {
      ...defaultSettings,
      ...parsed,
      security: { ...defaultSettings.security, ...(parsed.security || {}) },
      privacy: { ...defaultSettings.privacy, ...(parsed.privacy || {}) },
      terms: { ...defaultSettings.terms, ...(parsed.terms || {}) },
      help: {
        tickets: Array.isArray(parsed?.help?.tickets) ? parsed.help.tickets : defaultSettings.help.tickets
      }
    };
  } catch {
    return defaultSettings;
  }
}

function saveSettings(next) {
  localStorage.setItem(SETTINGS_STORAGE_KEY, JSON.stringify(next));
}

function applyTheme(mode) {
  const root = document.documentElement;
  const body = document.body;
  root.classList.remove('theme-light', 'theme-dark');
  body.classList.remove('theme-light', 'theme-dark');
  if (mode === 'dark') {
    root.classList.add('theme-dark');
    body.classList.add('theme-dark');
    body.style.backgroundColor = '#0F172A';
  } else {
    root.classList.add('theme-light');
    body.classList.add('theme-light');
    body.style.backgroundColor = '#F8FAFC';
  }
}

const SettingsPage = () => {
  const [activeSection, setActiveSection] = useState('security');
  const [settings, setSettings] = useState(defaultSettings);
  const [flash, setFlash] = useState('');
  const [passwordForm, setPasswordForm] = useState({
    currentPassword: '',
    newPassword: '',
    confirmPassword: ''
  });
  const [helpForm, setHelpForm] = useState({ subject: '', message: '' });

  useEffect(() => {
    const loaded = readSettings();
    const forced = { ...loaded, language: 'en' };
    setSettings(forced);
    saveSettings(forced);
    applyTheme(forced.theme);
  }, []);

  useEffect(() => {
    document.documentElement.lang = settings.language || 'en';
  }, [settings.language]);

  const t = i18n[settings.language] || i18n.en;

  const settingsSections = [
    { id: 'security', title: t.security, description: t.securityDesc, icon: Shield },
    { id: 'privacy', title: t.privacy, description: t.privacyDesc, icon: Lock },
    { id: 'terms', title: t.terms, description: t.termsDesc, icon: FileText },
    { id: 'help', title: t.help, description: t.helpDesc, icon: HelpCircle },
    { id: 'about', title: t.about, description: t.aboutDesc, icon: Info }
  ];

  const active = settingsSections.find((section) => section.id === activeSection) || settingsSections[0];
  const isDark = settings.theme === 'dark';
  const pageBg = isDark ? 'bg-[#0B1220]' : 'bg-[#F8FAFC]';
  const panelBg = isDark ? 'bg-[#111827] border-[#1F2937]' : 'bg-white border-[#E2E8F0]';
  const titleColor = isDark ? 'text-slate-100' : 'text-[#1E293B]';
  const muted = isDark ? 'text-slate-400' : 'text-[#64748B]';
  const dynamicInput = `${inputClass} ${
    isDark
      ? 'border-[#334155] bg-[#0F172A] text-slate-100 placeholder:text-slate-500 focus:border-[#2ab5b5]'
      : 'border-[#E2E8F0] bg-white text-[#1E293B] placeholder:text-[#94A3B8] focus:border-[#2ab5b5]'
  }`;

  const pushFlash = (message) => {
    setFlash(message);
    window.setTimeout(() => setFlash(''), 2500);
  };

  const persist = (next, successMessage) => {
    const forced = { ...next, language: 'en' };
    setSettings(forced);
    saveSettings(forced);
    if (successMessage) pushFlash(successMessage);
  };

  const helpTickets = useMemo(() => settings.help?.tickets || [], [settings.help?.tickets]);

  const renderTheme = () => (
    <div className="space-y-4">
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        {[
          { id: 'light', label: t.light },
          { id: 'dark', label: t.dark }
        ].map((mode) => (
          <button
            key={mode.id}
            type="button"
            onClick={() => {
              const next = { ...settings, theme: mode.id };
              persist(next, `Theme changed to ${mode.label}`);
              applyTheme(mode.id);
            }}
            className={`p-4 rounded-xl border text-sm font-black transition-all ${
              settings.theme === mode.id
                ? 'bg-[#E3F2F2] border-[#2ab5b5] text-[#1a6b8a]'
                : isDark
                  ? 'border-[#334155] text-slate-300 hover:bg-[#1F2937]'
                  : 'border-[#E2E8F0] text-[#475569] hover:bg-slate-50'
            }`}
          >
            {mode.label}
          </button>
        ))}
      </div>
      <p className={`text-xs font-medium ${muted}`}>
        {t.themeSaved}
      </p>
    </div>
  );

  const renderSecurity = () => (
    <div className="space-y-6">
      <div className="rounded-xl border border-[#E2E8F0] p-4">
        <p className="text-sm font-black text-[#1E293B] mb-3">Change password</p>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
          <input
            type="password"
            value={passwordForm.currentPassword}
            onChange={(e) => setPasswordForm((p) => ({ ...p, currentPassword: e.target.value }))}
            className={dynamicInput}
            placeholder="Current password"
          />
          <input
            type="password"
            value={passwordForm.newPassword}
            onChange={(e) => setPasswordForm((p) => ({ ...p, newPassword: e.target.value }))}
            className={dynamicInput}
            placeholder="New password"
          />
          <input
            type="password"
            value={passwordForm.confirmPassword}
            onChange={(e) => setPasswordForm((p) => ({ ...p, confirmPassword: e.target.value }))}
            className={dynamicInput}
            placeholder="Confirm password"
          />
        </div>
        <button
          type="button"
          onClick={() => {
            if (passwordForm.currentPassword !== settings.security.password) {
              pushFlash('Current password is incorrect');
              return;
            }
            if (passwordForm.newPassword.length < 6) {
              pushFlash('New password must be at least 6 characters');
              return;
            }
            if (passwordForm.newPassword !== passwordForm.confirmPassword) {
              pushFlash('New password and confirm password do not match');
              return;
            }
            const next = {
              ...settings,
              security: {
                ...settings.security,
                password: passwordForm.newPassword
              }
            };
            persist(next, 'Password updated successfully');
            setPasswordForm({ currentPassword: '', newPassword: '', confirmPassword: '' });
          }}
          className="mt-3 px-4 py-2.5 rounded-xl bg-brand-gradient text-white text-xs font-black uppercase tracking-wider"
        >
          Update password
        </button>
      </div>

      <div className="rounded-xl border border-[#E2E8F0] p-4 space-y-3">
        <label className="flex items-center justify-between">
          <span className="text-sm font-bold text-[#1E293B]">Two-factor authentication</span>
          <input
            type="checkbox"
            checked={!!settings.security.twoFactorEnabled}
            onChange={(e) => {
              const next = {
                ...settings,
                security: { ...settings.security, twoFactorEnabled: e.target.checked }
              };
              persist(next, e.target.checked ? '2FA enabled' : '2FA disabled');
            }}
          />
        </label>
        <label className="flex items-center justify-between">
          <span className="text-sm font-bold text-[#1E293B]">Login alerts</span>
          <input
            type="checkbox"
            checked={!!settings.security.loginAlerts}
            onChange={(e) => {
              const next = {
                ...settings,
                security: { ...settings.security, loginAlerts: e.target.checked }
              };
              persist(next, 'Security preferences updated');
            }}
          />
        </label>
      </div>

      <div className="rounded-xl border border-[#E2E8F0] p-4">
        <p className="text-sm font-black text-[#1E293B] mb-3">Active sessions</p>
        <div className="space-y-2">
          {(settings.security.activeSessions || []).map((session) => (
            <div
              key={session.id}
              className="flex items-center justify-between rounded-lg border border-slate-100 px-3 py-2"
            >
              <div>
                <p className="text-sm font-bold text-[#1E293B]">
                  {session.device} {session.isCurrent ? '(Current)' : ''}
                </p>
                <p className="text-xs text-[#64748B] font-medium">{session.location}</p>
              </div>
              {!session.isCurrent && (
                <button
                  type="button"
                  onClick={() => {
                    const nextSessions = settings.security.activeSessions.filter((s) => s.id !== session.id);
                    const next = {
                      ...settings,
                      security: { ...settings.security, activeSessions: nextSessions }
                    };
                    persist(next, 'Session removed');
                  }}
                  className="text-xs font-black text-rose-600 hover:underline"
                >
                  Sign out
                </button>
              )}
            </div>
          ))}
        </div>
      </div>
    </div>
  );

  const renderPrivacy = () => (
    <div className="space-y-4">
      <div className={`rounded-xl border p-4 ${isDark ? 'border-[#334155] bg-[#0f172a]' : 'border-[#E2E8F0] bg-[#FAFBFC]'}`}>
        <p className={`text-sm leading-relaxed font-medium ${muted}`}>{t.privacyLong}</p>
      </div>
      {[
        { key: 'shareAnalytics', label: 'Share anonymized analytics' },
        { key: 'allowMarketing', label: 'Allow product update emails' },
        { key: 'maskSensitiveData', label: 'Mask sensitive patient fields by default' }
      ].map((option) => (
        <label key={option.key} className="flex items-center justify-between rounded-xl border border-[#E2E8F0] p-3">
          <span className="text-sm font-bold text-[#1E293B]">{option.label}</span>
          <input
            type="checkbox"
            checked={!!settings.privacy[option.key]}
            onChange={(e) => {
              const next = {
                ...settings,
                privacy: { ...settings.privacy, [option.key]: e.target.checked }
              };
              persist(next, 'Privacy updated');
            }}
          />
        </label>
      ))}
    </div>
  );

  const renderTerms = () => (
    <div className="space-y-4">
      <div className="rounded-xl border border-[#E2E8F0] bg-[#FAFBFC] p-4 h-[220px] overflow-y-auto">
        <p className="text-sm text-[#475569] font-medium leading-relaxed">
          {t.termsLong}
        </p>
      </div>
      <label className="flex items-center gap-2 text-sm font-bold text-[#1E293B]">
        <input
          type="checkbox"
          checked={!!settings.terms.accepted}
          onChange={(e) => {
            const next = {
              ...settings,
              terms: {
                accepted: e.target.checked,
                acceptedAt: e.target.checked ? new Date().toISOString() : null
              }
            };
            persist(next, e.target.checked ? 'Terms accepted' : 'Terms unchecked');
          }}
        />
        I accept terms and conditions
      </label>
      {settings.terms.acceptedAt && (
        <p className="text-xs text-[#64748B] font-medium">
          Accepted on: {new Date(settings.terms.acceptedAt).toLocaleString()}
        </p>
      )}
    </div>
  );

  const renderHelp = () => (
    <div className="space-y-5">
      <div className={`rounded-xl border p-4 ${isDark ? 'border-[#334155] bg-[#0f172a]' : 'border-[#E2E8F0] bg-[#FAFBFC]'}`}>
        <p className={`text-sm font-black ${titleColor}`}>{t.helpTitle}</p>
        <p className={`text-sm mt-1 mb-3 ${muted}`}>{t.helpSub}</p>
        <div className="space-y-2 text-sm">
          <p className={titleColor}>
            <span className="font-black">{t.contactPhone}:</span> +1-202-555-0133
          </p>
          <p className={titleColor}>
            <span className="font-black">{t.contactEmail}:</span> info@medoho.com
          </p>
          <p className={titleColor}>
            <span className="font-black">{t.contactWebsite}:</span> https://medoho.com/
          </p>
        </div>
      </div>

      <div className="rounded-xl border border-[#E2E8F0] p-4">
        <p className="text-sm font-black text-[#1E293B] mb-3">Create support request</p>
        <div className="space-y-3">
          <input
            value={helpForm.subject}
            onChange={(e) => setHelpForm((prev) => ({ ...prev, subject: e.target.value }))}
            className={inputClass}
            placeholder="Subject"
          />
          <textarea
            value={helpForm.message}
            onChange={(e) => setHelpForm((prev) => ({ ...prev, message: e.target.value }))}
          className={`${dynamicInput} min-h-[100px]`}
            placeholder="Describe your issue"
          />
          <button
            type="button"
            onClick={() => {
              if (!helpForm.subject.trim() || !helpForm.message.trim()) {
                pushFlash('Subject and message are required');
                return;
              }
              const ticket = {
                id: `TCK-${Date.now()}`,
                subject: helpForm.subject.trim(),
                message: helpForm.message.trim(),
                status: 'Open',
                createdAt: new Date().toISOString()
              };
              const next = {
                ...settings,
                help: { tickets: [ticket, ...helpTickets] }
              };
              persist(next, 'Support request submitted');
              setHelpForm({ subject: '', message: '' });
            }}
            className="px-4 py-2.5 rounded-xl bg-brand-gradient text-white text-xs font-black uppercase tracking-wider"
          >
            Submit request
          </button>
        </div>
      </div>

      <div className="rounded-xl border border-[#E2E8F0] p-4">
        <p className="text-sm font-black text-[#1E293B] mb-3">Recent requests</p>
        {helpTickets.length === 0 ? (
          <p className="text-sm text-[#64748B] font-medium">No tickets yet.</p>
        ) : (
          <div className="space-y-2">
            {helpTickets.map((ticket) => (
              <div key={ticket.id} className="rounded-lg border border-slate-100 p-3">
                <p className="text-sm font-bold text-[#1E293B]">{ticket.subject}</p>
                <p className="text-xs text-[#64748B] font-medium mt-0.5">
                  {ticket.status} • {new Date(ticket.createdAt).toLocaleString()}
                </p>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );

  const renderAbout = () => (
    <div className="space-y-3">
      <div className="rounded-xl border border-[#E2E8F0] p-4">
        <p className="text-sm font-bold text-[#1E293B]">Product</p>
        <p className="text-sm text-[#64748B] font-medium mt-1">Medoho HMS Platform</p>
      </div>
      <div className="rounded-xl border border-[#E2E8F0] p-4">
        <p className="text-sm font-bold text-[#1E293B]">Version</p>
        <p className="text-sm text-[#64748B] font-medium mt-1">v1.0.0</p>
      </div>
      <div className="rounded-xl border border-[#E2E8F0] p-4">
        <p className="text-sm font-bold text-[#1E293B]">Support</p>
        <p className="text-sm text-[#64748B] font-medium mt-1">support@medoho.example</p>
      </div>
    </div>
  );

  const renderPanel = () => {
    if (activeSection === 'security') return renderSecurity();
    if (activeSection === 'privacy') return renderPrivacy();
    if (activeSection === 'terms') return renderTerms();
    if (activeSection === 'help') return renderHelp();
    return renderAbout();
  };

  return (
    <div className={`min-h-screen p-8 lg:p-10 transition-colors duration-200 ${pageBg}`}>
      <div className="max-w-[1200px] mx-auto">
        <div className="mb-8">
          <h1 className={`text-3xl font-black tracking-tight ${titleColor}`}>{t.pageTitle}</h1>
          <p className={`font-medium mt-1 ${muted}`}>
            {t.pageSub}
          </p>
        </div>
        {flash && (
          <div className="mb-4 inline-flex items-center gap-2 text-sm font-bold text-emerald-700 bg-emerald-50 border border-emerald-100 rounded-xl px-4 py-2.5">
            <CheckCircle2 size={16} />
            {flash}
          </div>
        )}

        <div className="grid grid-cols-1 lg:grid-cols-[360px_1fr] gap-6">
          <div className={`border rounded-[24px] p-4 shadow-sm ${panelBg}`}>
            <div className="space-y-1.5">
              {settingsSections.map((section) => {
                const Icon = section.icon;
                const isActive = section.id === activeSection;
                return (
                  <button
                    key={section.id}
                    type="button"
                    onClick={() => setActiveSection(section.id)}
                    className={`w-full px-4 py-3 rounded-xl text-left transition-all flex items-center justify-between ${
                      isActive
                        ? 'bg-[#E3F2F2] border border-[#2ab5b5]/40'
                        : isDark
                          ? 'hover:bg-[#1F2937] border border-transparent'
                          : 'hover:bg-slate-50 border border-transparent'
                    }`}
                  >
                    <div className="flex items-center gap-3">
                      <div className={`${isActive ? 'text-brand-start' : 'text-slate-400'}`}>
                        <Icon size={18} />
                      </div>
                      <span
                        className={`text-sm ${isActive ? 'font-black text-[#1E293B]' : isDark ? 'font-bold text-slate-300' : 'font-bold text-[#475569]'}`}
                      >
                        {section.title}
                      </span>
                    </div>
                    <ChevronRight size={16} className={`${isActive ? 'text-brand-start' : 'text-slate-300'}`} />
                  </button>
                );
              })}
            </div>
          </div>

          <div className={`border rounded-[24px] p-8 shadow-sm ${panelBg}`}>
            <h2 className={`text-2xl font-black tracking-tight ${titleColor}`}>{active.title}</h2>
            <p className={`mt-2 font-medium ${muted}`}>{active.description}</p>
            <div className="mt-6">{renderPanel()}</div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default SettingsPage;
