import { getAppLanguage } from './appLanguage';

const PHRASES = {
  'Welcome back, Super Admin!': { hi: 'वापस स्वागत है, सुपर एडमिन!', gu: 'ફરી સ્વાગત છે, સુપર એડમિન!' },
  "Here's what's happening with your practice today.": {
    hi: 'आज आपकी प्रैक्टिस में क्या हो रहा है, यहां देखें।',
    gu: 'આજે તમારી પ્રેક્ટિસમાં શું થઈ રહ્યું છે, અહીં જુઓ.'
  },
  'Total Patients': { hi: 'कुल मरीज', gu: 'કુલ પેશન્ટ્સ' },
  "Today's Appointments": { hi: 'आज के अपॉइंटमेंट', gu: 'આજના અપોઇન્ટમેન્ટ્સ' },
  'Video Consultations': { hi: 'वीडियो कंसल्टेशन', gu: 'વિડિઓ કન્સલ્ટેશન' },
  'Total Revenue': { hi: 'कुल राजस्व', gu: 'કુલ આવક' },
  'Quick Actions': { hi: 'क्विक एक्शन', gu: 'ઝડપી ક્રિયાઓ' },
  'Data Analysis': { hi: 'डेटा विश्लेषण', gu: 'ડેટા વિશ્લેષણ' },
  'Register New Patient': { hi: 'नया मरीज रजिस्टर करें', gu: 'નવો પેશન્ટ નોંધાવો' },
  'Patient Directory': { hi: 'मरीज निर्देशिका', gu: 'પેશન્ટ ડિરેક્ટરી' },
  'Appointment Status': { hi: 'अपॉइंटमेंट स्थिति', gu: 'અપોઇન્ટમેન્ટ સ્થિતિ' },

  'Patient Directory': { hi: 'मरीज निर्देशिका', gu: 'પેશન્ટ ડિરેક્ટરી' },
  'Add New Patient': { hi: 'नया मरीज जोड़ें', gu: 'નવો પેશન્ટ ઉમેરો' },
  'Download Excel': { hi: 'एक्सेल डाउनलोड', gu: 'એક્સેલ ડાઉનલોડ' },
  'Search by name or ID...': { hi: 'नाम या आईडी से खोजें...', gu: 'નામ અથવા આઈડીથી શોધો...' },
  'All Departments': { hi: 'सभी विभाग', gu: 'બધા વિભાગો' },
  'Patient Info': { hi: 'मरीज जानकारी', gu: 'પેશન્ટ માહિતી' },
  Contact: { hi: 'संपर्क', gu: 'સંપર્ક' },
  Department: { hi: 'विभाग', gu: 'વિભાગ' },
  Actions: { hi: 'क्रियाएं', gu: 'ક્રિયાઓ' },
  RESCHEDULE: { hi: 'रीशेड्यूल', gu: 'રીશેડ્યૂલ' },
  'No patients found.': { hi: 'कोई मरीज नहीं मिला।', gu: 'કોઈ પેશન્ટ મળ્યો નથી.' },

  'Patient Appointments': { hi: 'मरीज अपॉइंटमेंट', gu: 'પેશન્ટ અપોઇન્ટમેન્ટ' },
  'Appointment Module': { hi: 'अपॉइंटमेंट मॉड्यूल', gu: 'અપોઇન્ટમેન્ટ મોડ્યુલ' },
  'All Status': { hi: 'सभी स्टेटस', gu: 'બધા સ્થિતિ' },
  Scheduled: { hi: 'निर्धारित', gu: 'શેડ્યૂલ્ડ' },
  Completed: { hi: 'पूर्ण', gu: 'પૂર્ણ' },
  Rejected: { hi: 'अस्वीकृत', gu: 'નકારી દેવાયેલ' },
  Pending: { hi: 'लंबित', gu: 'બાકી' },
  'In-Progress': { hi: 'प्रगति में', gu: 'પ્રગતિમાં' },
  'Search patient by name or ID...': { hi: 'नाम या आईडी से मरीज खोजें...', gu: 'નામ અથવા આઈડીથી પેશન્ટ શોધો...' },

  'Video Consultations': { hi: 'वीडियो कंसल्टेशन', gu: 'વિડિઓ કન્સલ્ટેશન' },
  Download: { hi: 'डाउनलोड', gu: 'ડાઉનલોડ' },
  'Search by patient name...': { hi: 'मरीज नाम से खोजें...', gu: 'પેશન્ટ નામથી શોધો...' },
  'Pending Today': { hi: 'आज लंबित', gu: 'આજે બાકી' },
  'Missed Visits': { hi: 'मिस्ड विजिट', gu: 'મિસ્ડ વિઝિટ્સ' },
  'Total Managed': { hi: 'कुल मैनेज्ड', gu: 'કુલ સંભાળેલ' },

  'Medical Reports': { hi: 'मेडिकल रिपोर्ट', gu: 'મેડિકલ રિપોર્ટ્સ' },
  'Diagnostics Module': { hi: 'डायग्नोस्टिक्स मॉड्यूल', gu: 'ડાયગ્નોસ્ટિક્સ મોડ્યુલ' },
  'Export File': { hi: 'फाइल एक्सपोर्ट', gu: 'ફાઇલ એક્સપોર્ટ' },
  'Upload New': { hi: 'नया अपलोड', gu: 'નવું અપલોડ' },
  'Filter by date': { hi: 'तारीख से फ़िल्टर', gu: 'તારીખથી ફિલ્ટર' },
  'Search by report name, ID or patient name...': { hi: 'रिपोर्ट नाम, आईडी या मरीज नाम से खोजें...', gu: 'રિપોર્ટ નામ, આઈડી અથવા પેશન્ટ નામથી શોધો...' },

  Referrals: { hi: 'रेफरल', gu: 'રેફરલ્સ' },
  'New Referral': { hi: 'नया रेफरल', gu: 'નવો રેફરલ' },
  'Total Referrals': { hi: 'कुल रेफरल', gu: 'કુલ રેફરલ્સ' },

  Billing: { hi: 'बिलिंग', gu: 'બિલિંગ' },
  'Generate Invoice': { hi: 'इनवॉइस बनाएं', gu: 'ઇન્વૉઇસ બનાવો' },
  Invoices: { hi: 'इनवॉइस', gu: 'ઇન્વૉઇસ' },
  'Split Payment': { hi: 'स्प्लिट पेमेंट', gu: 'સ્પ્લિટ પેમેન્ટ' },

  Analytics: { hi: 'एनालिटिक्स', gu: 'એનલિટિક્સ' },
  'History Timeline': { hi: 'इतिहास टाइमलाइन', gu: 'હિસ્ટરી ટાઇમલાઇન' },
  'Follow-ups': { hi: 'फॉलो-अप', gu: 'ફોલો-અપ્સ' },
  Prescriptions: { hi: 'प्रिस्क्रिप्शन', gu: 'પ્રિસ્ક્રિપ્શન' },
  Reports: { hi: 'रिपोर्ट्स', gu: 'રિપોર્ટ્સ' },
  History: { hi: 'इतिहास', gu: 'હિસ્ટરી' },
  Dashboard: { hi: 'डैशबोर्ड', gu: 'ડેશબોર્ડ' },
  Patients: { hi: 'मरीज', gu: 'પેશન્ટ્સ' },
  Appointments: { hi: 'अपॉइंटमेंट', gu: 'અપોઇન્ટમેન્ટ્સ' },
  Settings: { hi: 'सेटिंग्स', gu: 'સેટિંગ્સ' },
  'Search by patient name...': { hi: 'मरीज नाम से खोजें...', gu: 'પેશન્ટ નામથી શોધો...' },
  'Search by report name, ID or patient name...': {
    hi: 'रिपोर्ट नाम, आईडी या मरीज नाम से खोजें...',
    gu: 'રિપોર્ટ નામ, આઈડી અથવા પેશન્ટ નામથી શોધો...'
  },
  'No reports match the selected time range. Try a different range.': {
    hi: 'चुनी गई समय सीमा में रिपोर्ट नहीं मिली। दूसरी रेंज चुनें।',
    gu: 'પસંદ કરેલી સમય રેન્જમાં રિપોર્ટ્સ નથી. બીજી રેન્જ પસંદ કરો.'
  },
  'Referrals exported successfully!': { hi: 'रेफरल सफलतापूर्वक एक्सपोर्ट हुए!', gu: 'રેફરલ સફળતાપૂર્વક એક્સપોર્ટ થયા!' },
  'Invoices exported successfully!': { hi: 'इनवॉइस सफलतापूर्वक एक्सपोर्ट हुए!', gu: 'ઇન્વૉઇસ સફળતાપૂર્વક એક્સપોર્ટ થયા!' },
  'Support request submitted': { hi: 'सपोर्ट रिक्वेस्ट सबमिट हो गई', gu: 'સપોર્ટ વિનંતી સબમિટ થઈ' }
};

const entries = Object.entries(PHRASES);
const textNodeOriginal = new WeakMap();

function translateText(text, lang) {
  if (!text || lang === 'en') return text;
  const trimmed = text.trim();
  for (const [en, map] of entries) {
    if (trimmed === en) {
      return text.replace(trimmed, map[lang] || en);
    }
  }
  return text;
}

function applyToNodeTree(root, lang) {
  if (!root) return;
  const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
  const textNodes = [];
  while (walker.nextNode()) textNodes.push(walker.currentNode);
  textNodes.forEach((node) => {
    if (!textNodeOriginal.has(node)) {
      textNodeOriginal.set(node, node.nodeValue);
    }
    const original = textNodeOriginal.get(node) || node.nodeValue;
    const next = lang === 'en' ? original : translateText(original, lang);
    if (next !== node.nodeValue) node.nodeValue = next;
  });

  const inputs = root.querySelectorAll('input[placeholder], textarea[placeholder]');
  inputs.forEach((el) => {
    if (!el.dataset.i18nOriginalPlaceholder) {
      el.dataset.i18nOriginalPlaceholder = el.getAttribute('placeholder') || '';
    }
    const original = el.dataset.i18nOriginalPlaceholder || '';
    const next = lang === 'en' ? original : translateText(original, lang);
    if (next) el.setAttribute('placeholder', next);
  });

  const options = root.querySelectorAll('option');
  options.forEach((opt) => {
    if (!opt.dataset.i18nOriginalText) {
      opt.dataset.i18nOriginalText = opt.textContent || '';
    }
    const original = opt.dataset.i18nOriginalText || '';
    const next = lang === 'en' ? original : translateText(original, lang);
    if (next !== opt.textContent) opt.textContent = next;
  });

  const titleNodes = root.querySelectorAll('[title]');
  titleNodes.forEach((el) => {
    if (!el.dataset.i18nOriginalTitle) {
      el.dataset.i18nOriginalTitle = el.getAttribute('title') || '';
    }
    const original = el.dataset.i18nOriginalTitle || '';
    const next = lang === 'en' ? original : translateText(original, lang);
    if (next) el.setAttribute('title', next);
  });
}

export function initRuntimeI18n() {
  let frame = null;
  const apply = () => {
    const lang = getAppLanguage();
    applyToNodeTree(document.body, lang);
  };
  const scheduleApply = () => {
    if (frame) return;
    frame = window.requestAnimationFrame(() => {
      frame = null;
      apply();
    });
  };

  apply();
  const mo = new MutationObserver(() => scheduleApply());
  mo.observe(document.body, { childList: true, subtree: true });
  window.addEventListener('medoho-language-changed', scheduleApply);
  window.addEventListener('storage', scheduleApply);

  return () => {
    if (frame) window.cancelAnimationFrame(frame);
    mo.disconnect();
    window.removeEventListener('medoho-language-changed', scheduleApply);
    window.removeEventListener('storage', scheduleApply);
  };
}

