const SETTINGS_STORAGE_KEY = 'medoho_app_settings';

export function getAppLanguage() {
  return 'en';
}

const dictionary = {
  en: {
    login: 'Login',
    getStarted: 'Get Started',
    dashboard: 'Dashboard',
    patients: 'Patients',
    appointments: 'Appointments',
    prescriptions: 'Prescriptions',
    followUps: 'Follow-ups',
    videoConsultation: 'Video Consultation',
    reports: 'Reports',
    history: 'History',
    billing: 'Billing',
    referrals: 'Referrals',
    analytics: 'Analytics',
    staffManagement: 'Staff Management',
    organization: 'Organization',
    administration: 'Administration',
    settings: 'Settings',
    logout: 'Logout',
    activePlan: 'Active Plan',
    product: 'Product',
    company: 'Company',
    support: 'Support',
    legal: 'Legal',
    aboutUs: 'About Us',
    careers: 'Careers',
    contact: 'Contact',
    privacyPolicy: 'Privacy Policy',
    termsOfService: 'Terms of Service',
    rightsReserved: 'All rights reserved.'
  },
  hi: {
    login: 'लॉगिन',
    getStarted: 'शुरू करें',
    dashboard: 'डैशबोर्ड',
    patients: 'मरीज',
    appointments: 'अपॉइंटमेंट',
    prescriptions: 'प्रिस्क्रिप्शन',
    followUps: 'फॉलो-अप',
    videoConsultation: 'वीडियो कंसल्टेशन',
    reports: 'रिपोर्ट्स',
    history: 'इतिहास',
    billing: 'बिलिंग',
    referrals: 'रेफरल',
    analytics: 'एनालिटिक्स',
    staffManagement: 'स्टाफ मैनेजमेंट',
    organization: 'ऑर्गनाइजेशन',
    administration: 'प्रशासन',
    settings: 'सेटिंग्स',
    logout: 'लॉगआउट',
    activePlan: 'एक्टिव प्लान',
    product: 'प्रोडक्ट',
    company: 'कंपनी',
    support: 'सपोर्ट',
    legal: 'कानूनी',
    aboutUs: 'हमारे बारे में',
    careers: 'करियर',
    contact: 'संपर्क',
    privacyPolicy: 'प्राइवेसी पॉलिसी',
    termsOfService: 'सेवा की शर्तें',
    rightsReserved: 'सभी अधिकार सुरक्षित।'
  },
  gu: {
    login: 'લૉગિન',
    getStarted: 'શરૂ કરો',
    dashboard: 'ડેશબોર્ડ',
    patients: 'પેશન્ટ્સ',
    appointments: 'અપોઇન્ટમેન્ટ્સ',
    prescriptions: 'પ્રિસ્ક્રિપ્શન',
    followUps: 'ફોલો-અપ્સ',
    videoConsultation: 'વિડિઓ કન્સલ્ટેશન',
    reports: 'રિપોર્ટ્સ',
    history: 'હિસ્ટરી',
    billing: 'બિલિંગ',
    referrals: 'રેફરલ્સ',
    analytics: 'એનલિટિક્સ',
    staffManagement: 'સ્ટાફ મેનેજમેન્ટ',
    organization: 'ઓર્ગેનાઇઝેશન',
    administration: 'એડમિનિસ્ટ્રેશન',
    settings: 'સેટિંગ્સ',
    logout: 'લૉગઆઉટ',
    activePlan: 'એક્ટિવ પ્લાન',
    product: 'પ્રોડક્ટ',
    company: 'કંપની',
    support: 'સપોર્ટ',
    legal: 'કાનૂની',
    aboutUs: 'અમારા વિશે',
    careers: 'કારકિર્દી',
    contact: 'સંપર્ક',
    privacyPolicy: 'પ્રાઇવસી પોલિસી',
    termsOfService: 'સેવાની શરતો',
    rightsReserved: 'બધા અધિકારો સુરક્ષિત.'
  }
};

export function tCommon(lang, key, fallback = '') {
  const table = dictionary.en;
  return table[key] || fallback || key;
}

