/** Hardcoded panels per report type — results left blank for lab entry. */

const base = (parameter, unit, refMin, refMax) => ({
  id: '',
  parameter,
  result: '',
  unit,
  refMin: refMin === '' || refMin == null ? '' : String(refMin),
  refMax: refMax === '' || refMax == null ? '' : String(refMax),
  referenceRange: '',
  flag: ''
});

export const REPORT_PARAMETER_PRESETS = {
  CBC: [
    base('Hemoglobin', 'g/dL', 12, 16),
    base('Red Blood Cells (RBC)', '×10⁶/µL', 4.2, 5.4),
    base('White Blood Cells (WBC)', '×10³/µL', 4, 11),
    base('Platelet Count', '×10³/µL', 150, 400),
    base('Hematocrit (HCT)', '%', 36, 48),
    base('Mean Corpuscular Volume (MCV)', 'fL', 80, 100),
    base('Mean Corpuscular Hemoglobin (MCH)', 'pg', 27, 33),
    base('Mean Corpuscular Hemoglobin Concentration (MCHC)', 'g/dL', 32, 36),
    base('Neutrophils', '%', 40, 70),
    base('Lymphocytes', '%', 20, 40),
    base('Monocytes', '%', 2, 8),
    base('Eosinophils', '%', 1, 4),
    base('Basophils', '%', 0.5, 1)
  ],
  BLOOD_SUGAR_FASTING: [base('Glucose (Fasting)', 'mg/dL', 70, 100)],
  BLOOD_SUGAR_PP: [base('Glucose (Post Prandial)', 'mg/dL', 70, 140)],
  BLOOD_SUGAR_RANDOM: [base('Glucose (Random)', 'mg/dL', 70, 140)],
  BLOOD_SUGAR: [
    base('Fasting Blood Sugar (FBS)', 'mg/dL', 70, 100),
    base('Post Prandial Blood Sugar (PPBS)', 'mg/dL', 70, 140),
    base('Random Blood Sugar', 'mg/dL', 70, 140)
  ],
  HBA1C: [
    base('HbA1c', '%', 4.0, 5.6),
    base('Estimated Average Glucose (eAG)', 'mg/dL', 68, 126)
  ],
  LIPID_PROFILE: [
    base('Total Cholesterol', 'mg/dL', 125, 200),
    base('Triglycerides', 'mg/dL', 0, 150),
    base('HDL Cholesterol', 'mg/dL', 40, ''),
    base('LDL Cholesterol', 'mg/dL', 0, 100),
    base('VLDL', 'mg/dL', 5, 40),
    base('Cholesterol / HDL Ratio', 'ratio', 0, 5)
  ],
  LFT: [
    base('Total Bilirubin', 'mg/dL', 0.1, 1.2),
    base('Direct Bilirubin', 'mg/dL', 0, 0.3),
    base('Indirect Bilirubin', 'mg/dL', 0.1, 1.0),
    base('SGPT (ALT)', 'U/L', 7, 56),
    base('SGOT (AST)', 'U/L', 10, 40),
    base('Alkaline Phosphatase (ALP)', 'U/L', 44, 147),
    base('Total Protein', 'g/dL', 6.0, 8.3),
    base('Albumin', 'g/dL', 3.5, 5.0),
    base('Globulin', 'g/dL', 2.3, 3.5),
    base('A/G Ratio', 'ratio', 1.0, 2.5)
  ],
  KFT: [
    base('Urea', 'mg/dL', 15, 45),
    base('Creatinine', 'mg/dL', 0.7, 1.3),
    base('Uric Acid', 'mg/dL', 3.5, 7.2),
    base('Sodium', 'mEq/L', 135, 145),
    base('Potassium', 'mEq/L', 3.5, 5.0),
    base('Chloride', 'mEq/L', 98, 107)
  ],
  IRON_STUDIES: [
    base('Serum Iron', 'µg/dL', 60, 170),
    base('TIBC', 'µg/dL', 250, 450),
    base('UIBC', 'µg/dL', 111, 343),
    base('Transferrin Saturation', '%', 20, 50),
    base('Ferritin', 'ng/mL', 15, 200)
  ],
  THYROID_PROFILE: [
    base('T3 (Total)', 'ng/dL', 80, 200),
    base('T4 (Total)', 'µg/dL', 5.0, 12.0),
    base('TSH', 'µIU/mL', 0.4, 4.0)
  ],
  THYROID: [
    base('TSH', 'µIU/mL', 0.4, 4.0),
    base('Total T3', 'ng/dL', 80, 200),
    base('Total T4', 'µg/dL', 5.0, 12.0),
    base('Free T3', 'pg/mL', 2.3, 4.2),
    base('Free T4', 'ng/dL', 0.8, 1.8)
  ],
  VITAMIN_D: [base('Vitamin D (25-OH)', 'ng/mL', 30, 100)],
  VITAMIN_B12: [base('Vitamin B12', 'pg/mL', 200, 900)],
  VITAMIN_D_B12: [
    base('Vitamin D (25-OH)', 'ng/mL', 30, 100),
    base('Vitamin B12', 'pg/mL', 200, 900)
  ],
  ESR: [base('ESR (Erythrocyte Sedimentation Rate)', 'mm/hr', 0, 22)],
  ELECTROLYTES: [
    base('Sodium', 'mEq/L', 135, 145),
    base('Potassium', 'mEq/L', 3.5, 5.0),
    base('Chloride', 'mEq/L', 98, 107),
    base('Bicarbonate (HCO₃)', 'mEq/L', 22, 28)
  ],
  URINE_ROUTINE: [
    base('Colour', '', '', ''),
    base('Appearance', '', '', ''),
    base('pH', '', 5.0, 8.0),
    base('Specific Gravity', '', 1.005, 1.03),
    base('Protein', '', '', ''),
    base('Glucose', '', '', ''),
    base('Ketones', '', '', ''),
    base('RBC', '/hpf', 0, 3),
    base('WBC', '/hpf', 0, 8),
    base('Epithelial Cells', '/hpf', 0, 5),
    base('Casts', '', '', ''),
    base('Crystals', '', '', '')
  ],
  URINE_CULTURE: [
    base('Organism isolated', '', '', ''),
    base('Colony count', 'CFU/mL', '', ''),
    base('Gram stain', '', '', ''),
    base('Antibiotic sensitivity', '', '', ''),
    base('Resistance pattern', '', '', '')
  ],
  URINE_PROTEIN: [
    base('Urine Protein (Qualitative)', '', '', ''),
    base('Urine Protein (Quantitative)', 'mg/24h', 0, 150),
    base('Albumin', 'mg/L', 0, 30)
  ],
  URINE_HCG: [
    base('Beta HCG', 'mIU/mL', 0, 5),
    base('Interpretation', '', '', '')
  ],
  DENGUE: [
    base('NS1 Antigen', '', '', ''),
    base('Dengue IgG', '', '', ''),
    base('Dengue IgM', '', '', '')
  ],
  MALARIA: [
    base('Parasite presence', '', '', ''),
    base('Species (if positive)', '', '', ''),
    base('Parasite density', '', '', '')
  ],
  WIDAL: [
    base('S. Typhi O', 'titer', 0, 80),
    base('S. Typhi H', 'titer', 0, 80),
    base('S. Paratyphi AH', 'titer', 0, 80),
    base('S. Paratyphi BH', 'titer', 0, 80)
  ],
  COVID_PCR: [
    base('Result', '', '', ''),
    base('CT Value', '', '', '')
  ],
  COVID_RAPID: [base('Result (Rapid Antigen)', '', '', ''), base('Interpretation', '', '', '')],
  HIV: [
    base('HIV 1', '', '', ''),
    base('HIV 2', '', '', ''),
    base('Overall Result', '', '', '')
  ],
  HEPATITIS: [
    base('HBsAg', '', '', ''),
    base('Anti-HCV', '', '', ''),
    base('Anti-HAV IgM', '', '', ''),
    base('Anti-HEV', '', '', '')
  ],
  TB: [
    base('Mantoux / PPD (Induration)', 'mm', 0, 5),
    base('IGRA / Quantiferon', '', '', ''),
    base('Sputum AFB / GeneXpert', '', '', '')
  ],
  HORMONE_PANEL: [
    base('TSH', 'µIU/mL', 0.4, 4.0),
    base('Prolactin', 'ng/mL', 4, 23),
    base('Testosterone', 'ng/dL', 300, 1000),
    base('Estrogen (E2)', 'pg/mL', 30, 400),
    base('Progesterone', 'ng/mL', 0.1, 25)
  ],
  INSULIN: [base('Fasting Insulin', 'µIU/mL', 2.6, 24.9)],
  CARDIAC: [
    base('Troponin I', 'ng/L', 0, 14),
    base('CK-MB', 'ng/mL', 0, 5),
    base('D-Dimer', 'ng/mL FEU', 0, 500)
  ],
  COAGULATION: [
    base('Prothrombin Time (PT)', 'sec', 11, 13.5),
    base('INR', '', 0.8, 1.2),
    base('aPTT', 'sec', 25, 35)
  ],
  STOOL: [
    base('Colour', '', '', ''),
    base('Consistency', '', '', ''),
    base('Occult Blood', '', '', ''),
    base('Parasites', '', '', ''),
    base('RBC', '/hpf', 0, 2),
    base('WBC', '/hpf', 0, 5)
  ],
  SEMEN: [
    base('Volume', 'mL', 1.5, 5),
    base('Sperm Count', 'millions/mL', 15, 200),
    base('Motility (Progressive)', '%', 32, 100),
    base('Morphology (Normal forms)', '%', 4, 100),
    base('pH', '', 7.2, 8.0)
  ],
  CRP: [base('C-Reactive Protein (CRP)', 'mg/L', 0, 3)],
  ALLERGY: [
    base('Total IgE', 'IU/mL', 0, 100),
    base('Allergen panel / Phadiatop', '', '', ''),
    base('Specific IgE (note allergen)', '', '', '')
  ],
  HEALTH_PACKAGE: [
    base('Package summary / vitals reviewed', '', '', ''),
    base('CBC / hematology subset', '', '', ''),
    base('Biochemistry subset', '', '', ''),
    base('Lipid / sugar subset', '', '', ''),
    base('Liver / kidney subset', '', '', ''),
    base('Urine analysis', '', '', ''),
    base('Vitamin / hormone add-ons', '', '', ''),
    base('Imaging / ECG (if included)', '', '', ''),
    base('Overall impression', '', '', ''),
    base('Recommendations', '', '', '')
  ],
  BIOPSY: [
    base('Specimen site', '', '', ''),
    base('Clinical history', '', '', ''),
    base('Gross description', '', '', ''),
    base('Microscopy', '', '', ''),
    base('Diagnosis', '', '', ''),
    base('Comment', '', '', '')
  ],
  HISTOPATHOLOGY: [
    base('Specimen', '', '', ''),
    base('Clinical details', '', '', ''),
    base('Macroscopy', '', '', ''),
    base('Microscopy', '', '', ''),
    base('Histopath diagnosis', '', '', ''),
    base('IHC / special stains (if any)', '', '', '')
  ],
  CYTOLOGY: [
    base('Specimen type', '', '', ''),
    base('Adequacy', '', '', ''),
    base('Cellularity / pattern', '', '', ''),
    base('Findings', '', '', ''),
    base('Impression (Bethesda / WHO)', '', '', ''),
    base('Advice', '', '', '')
  ],
  GENETIC: [
    base('Test name / panel', '', '', ''),
    base('Sample ID', '', '', ''),
    base('Method (NGS / PCR / karyotype)', '', '', ''),
    base('Variant / result summary', '', '', ''),
    base('Classification (ACMG)', '', '', ''),
    base('Clinical significance', '', '', '')
  ],
  RADIOLOGY: [
    base('Clinical indication / history', '', '', ''),
    base('Technique / projection', '', '', ''),
    base('Comparison with prior study', '', '', ''),
    base('Findings', '', '', ''),
    base('Impression', '', '', ''),
    base('Recommendation / advice', '', '', '')
  ]
};

/**
 * Order matters: more specific patterns first.
 * Covers LAB_TEST_OPTIONS, catalog names (testCatalogStore), and common synonyms.
 */
const PRESET_MATCHERS = [
  [/Full Body Checkup|Basic Health Package|Diabetes Package|Senior Citizen Package|Health Package/i, null, 'HEALTH_PACKAGE'],
  [/Histopathology|Histopath/i, null, 'HISTOPATHOLOGY'],
  [/Biopsy Report|\bBiopsy\b/i, null, 'BIOPSY'],
  [/\bCytology\b/i, null, 'CYTOLOGY'],
  [/Genetic Testing|\bGenetics\b/i, null, 'GENETIC'],
  [/Coagulation Profile|\bINR\b|\baPTT\b|Prothrombin Time|\bPT\b(?!.*\bHPT\b)/i, null, 'COAGULATION'],
  [/Semen Analysis|\bSemen\b/i, null, 'SEMEN'],
  [/\bStool\b|Stool Routine|Stool Examination/i, null, 'STOOL'],
  [/\bCRP\b|C-Reactive Protein/i, null, 'CRP'],
  [/\bAllergy\b|Allergen/i, null, 'ALLERGY'],
  [/Troponin|\bCK-MB\b|\bD-Dimer\b|Cardiac Panel|Cardiac Enzymes/i, null, 'CARDIAC'],
  [/Insulin Test|\bInsulin\b(?![\s\S]*Panel)/i, null, 'INSULIN'],
  [/Hormone Panel|Prolactin|Testosterone|Estrogen|Progesterone/i, null, 'HORMONE_PANEL'],
  [/\bHIV\b/i, null, 'HIV'],
  [/Hepatitis Panel|\bHAV\b|\bHBV\b|\bHCV\b|\bHBsAg\b|Anti-HCV/i, null, 'HEPATITIS'],
  [/\bTB\b|Tuberculosis|Mantoux|IGRA|Quantiferon/i, null, 'TB'],
  [/COVID[- ]?19.*Rapid|Rapid Antigen.*COVID|RAT\b/i, null, 'COVID_RAPID'],
  [/COVID[- ]?19|\bRT-PCR\b|SARS-CoV-2/i, null, 'COVID_PCR'],
  [/\bWidal\b|Typhoid/i, null, 'WIDAL'],
  [/\bMalaria\b|MP\s*Card|Peripheral smear.*malaria/i, null, 'MALARIA'],
  [/\bDengue\b/i, null, 'DENGUE'],
  [/Pregnancy Test|Urine\s*HCG|\bHCG\b|UPT\b/i, null, 'URINE_HCG'],
  [/Urine Culture/i, null, 'URINE_CULTURE'],
  [/Urine Protein|UPCR|Microalbuminuria/i, null, 'URINE_PROTEIN'],
  [/\bUrine Routine\b|\bURM\b|Urine Analysis|Urine \(Routine\)|Urine Microscopy/i, null, 'URINE_ROUTINE'],
  [/\bESR\b|Erythrocyte Sedimentation/i, null, 'ESR'],
  [
    /FBS\s*\/\s*PPBS|Blood Sugar\s*\([^)]*FBS[^)]*PP[^)]*\)|Blood Sugar.*FBS.*PPBS/i,
    null,
    'BLOOD_SUGAR'
  ],
  [/Fasting Blood Sugar|Blood Sugar.*Fasting|\bFBS\b(?!\s*\/\s*PP)/i, null, 'BLOOD_SUGAR_FASTING'],
  [/Post\s*Prandial|\bPPBS\b|PP\s*Blood\s*Sugar/i, null, 'BLOOD_SUGAR_PP'],
  [/Random Blood Sugar|\bRBS\b/i, null, 'BLOOD_SUGAR_RANDOM'],
  [/\bCBC\b|Complete Blood Count/i, null, 'CBC'],
  [/\bKidney Function\b|\bKFT\b|\bRFT\b|Renal Function|Kidney Panel/i, null, 'KFT'],
  [/\bLiver Function\b|\bLFT\b|Hepatic (Function )?Panel/i, null, 'LFT'],
  [/\bLipid Profile\b|Cholesterol Profile|Lipid Panel/i, null, 'LIPID_PROFILE'],
  [/\bIron Studies\b|Iron Panel|Serum Iron Studies/i, null, 'IRON_STUDIES'],
  [/Vitamin\s*D\s*\/\s*B12|Vitamin\s*B12\s*\/\s*D|D\s*\/\s*B12/i, null, 'VITAMIN_D_B12'],
  [/Vitamin\s*D(?!\s*\/\s*B12)|25[- ]?OH|Calcidiol/i, null, 'VITAMIN_D'],
  [/Vitamin\s*B12|\bB12\b(?!\s*\/\s*D)/i, null, 'VITAMIN_B12'],
  [/Thyroid Profile|Thyroid\s*\(\s*TSH|\bTSH\b.*\bT3\b|\bT4\b.*\bTSH\b/i, null, 'THYROID_PROFILE'],
  [/\bThyroid\b|\bTFT\b|\bFree T3\b|\bFree T4\b|\bTotal T3\b|\bTotal T4\b/i, null, 'THYROID'],
  [/HbA1c|HbA1C|\bA1C\b|Glycated hemoglobin/i, null, 'HBA1C'],
  [
    /\bBlood Sugar\b|Blood Glucose(?![\s\S]*Fasting)(?![\s\S]*Post)(?![\s\S]*Random)/i,
    null,
    'BLOOD_SUGAR'
  ],
  [/\bElectrolytes\b|Sodium,?\s*Potassium/i, null, 'ELECTROLYTES']
];

function isImagingTestName(name) {
  return /\b(x-ray|xray|cxr|radiograph|ct\s*scan|\bct\b|mri|ultrasound|sonograph|\busg\b|radiology|imaging|chest\s*pa)\b/i.test(
    String(name || '')
  );
}

/** When no panel matches: one block per unknown test so every report gets editable rows. */
function rowsForUnmatchedTest(displayName) {
  const label = String(displayName || 'Test').trim().slice(0, 96) || 'Test';
  return [
    base(`${label} — Analyte / observation 1`, '', '', ''),
    base(`${label} — Analyte / observation 2`, '', '', ''),
    base(`${label} — Analyte / observation 3`, '', '', ''),
    base(`${label} — Analyte / observation 4`, '', '', ''),
    base(`${label} — Analyte / observation 5`, '', '', ''),
    base(`${label} — Analyte / observation 6`, '', '', ''),
    base(`${label} — Analyte / observation 7`, '', '', ''),
    base(`${label} — Analyte / observation 8`, '', '', '')
  ];
}

function matchPresetKey(testName) {
  const t = String(testName || '').trim();
  if (!t) return null;

  for (const [pattern, altPattern, key] of PRESET_MATCHERS) {
    if (pattern.test(t) || (altPattern && altPattern.test(t))) {
      return key;
    }
  }

  return null;
}

export function parseAgeYears(value) {
  if (value == null || value === '') return null;
  const n = parseFloat(String(value).replace(/,/g, '').trim());
  if (!Number.isFinite(n) || n < 0 || n > 130) return null;
  return n;
}

/**
 * Adjusts common numeric reference intervals by age (pediatric vs adult) and sex (Hb).
 * Uses broad clinical approximations for demo / LIMS-style defaults — not a substitute for lab SOP.
 */
export function applyAgeGenderToPresetRows(rows, opts = {}) {
  const age = parseAgeYears(opts.age);
  const g = String(opts.gender || '').trim().toLowerCase();
  const isChild = age != null && age < 18;
  const isInfant = age != null && age < 2;
  const isSchool = age != null && age >= 2 && age < 12;
  const isMale = g.startsWith('m');
  const isFemale = g.startsWith('f');

  return (Array.isArray(rows) ? rows : []).map((row) => {
    const next = { ...row };
    const p = String(next.parameter || '');
    const pl = p.toLowerCase();
    const u = String(next.unit || '').toLowerCase();

    if (/hemoglobin/i.test(p) && /g\/?dl/.test(u)) {
      if (isInfant) {
        next.refMin = '9.5';
        next.refMax = '13.5';
      } else if (isChild) {
        next.refMin = '11.0';
        next.refMax = '16.0';
      } else if (isMale) {
        next.refMin = '13.5';
        next.refMax = '17.5';
      } else if (isFemale) {
        next.refMin = '12.0';
        next.refMax = '16.0';
      } else {
        next.refMin = '12.0';
        next.refMax = '17.0';
      }
    }

    const isBloodWbc =
      (/\bwbc\b/i.test(pl) || /white blood cell/i.test(pl)) && !/pus/i.test(pl) && !u.includes('hpf');
    if (isBloodWbc && (/10|µ|u\/?l/i.test(u))) {
      if (isChild) {
        next.refMin = '5';
        next.refMax = '15';
      } else {
        next.refMin = '4';
        next.refMax = '11';
      }
    }

    if (/platelet/i.test(pl) && /10|µ|u\/?l/.test(u)) {
      if (isChild) {
        next.refMin = '150';
        next.refMax = '450';
      }
    }

    if (/rbc|red blood cell/i.test(pl) && !u.includes('hpf') && /10|µ|u\/?l/.test(u)) {
      if (isChild) {
        next.refMin = '4.0';
        next.refMax = '5.5';
      }
    }

    if (/creatinine/i.test(pl) && !/clearance/i.test(pl) && /mg\/?dl/.test(u)) {
      if (isInfant) {
        next.refMin = '0.2';
        next.refMax = '0.6';
      } else if (isSchool) {
        next.refMin = '0.3';
        next.refMax = '0.8';
      } else if (isChild) {
        next.refMin = '0.5';
        next.refMax = '1.2';
      }
    }

    if (/esr|sedimentation/i.test(pl) && /mm|hr/.test(u)) {
      if (isChild) {
        next.refMin = '0';
        next.refMax = '15';
      } else if (isMale) {
        next.refMin = '0';
        next.refMax = '15';
      } else if (isFemale) {
        next.refMin = '0';
        next.refMax = '20';
      }
    }

    return next;
  });
}

function clonePresetRows(key) {
  const preset = REPORT_PARAMETER_PRESETS[key];
  if (!preset) return [];
  return preset.map((row) => ({ ...row }));
}

function presetRowsForKey(key, opts) {
  return applyAgeGenderToPresetRows(clonePresetRows(key), opts);
}

/** Preset rows for a single test name, or null if unknown. */
export function getPresetRowsForTestName(testName, opts = {}) {
  const key = matchPresetKey(testName);
  if (!key || !REPORT_PARAMETER_PRESETS[key]) return null;
  return presetRowsForKey(key, opts);
}

/**
 * Merge predefined panels for every test on the order (e.g. CBC + LFT).
 * Same panel type twice → included once.
 * Unknown tests → imaging panel (once) or name-prefixed placeholder rows so every report has parameters.
 */
export function getPresetRowsForOrderTests(tests, opts = {}) {
  const names = Array.isArray(tests)
    ? [...new Set(tests.map((t) => String(t || '').trim()).filter(Boolean))]
    : [];
  if (!names.length) return null;

  const seenPanelKeys = new Set();
  const seenUnmatched = new Set();
  const out = [];

  for (const name of names) {
    const key = matchPresetKey(name);
    if (key && REPORT_PARAMETER_PRESETS[key]?.length) {
      if (seenPanelKeys.has(key)) continue;
      seenPanelKeys.add(key);
      out.push(...presetRowsForKey(key, opts));
      continue;
    }

    if (isImagingTestName(name)) {
      if (!seenPanelKeys.has('__IMAGING__')) {
        seenPanelKeys.add('__IMAGING__');
        out.push(...presetRowsForKey('RADIOLOGY', opts));
      }
      continue;
    }

    const ukey = `unmatched:${name}`;
    if (seenUnmatched.has(ukey)) continue;
    seenUnmatched.add(ukey);
    out.push(...rowsForUnmatchedTest(name));
  }

  return out.length ? out : null;
}

function newSectionId() {
  return typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function'
    ? crypto.randomUUID()
    : `sec_${Date.now()}_${Math.random().toString(16).slice(2)}`;
}

/**
 * One preset block per ordered test name (order preserved, same as mergeOrderTestNames output).
 * Duplicate names in the order list each get their own table (e.g. two CBC orders → two sections).
 */
export function getPresetSectionsForOrderTests(tests, opts = {}) {
  const list = Array.isArray(tests) ? tests.map((t) => String(t || '').trim()).filter(Boolean) : [];
  if (!list.length) return [];

  const sections = [];
  for (const name of list) {
    const key = matchPresetKey(name);
    if (key && REPORT_PARAMETER_PRESETS[key]?.length) {
      sections.push({
        sectionId: newSectionId(),
        sectionLabel: name,
        rows: presetRowsForKey(key, opts)
      });
      continue;
    }
    if (isImagingTestName(name)) {
      sections.push({
        sectionId: newSectionId(),
        sectionLabel: name,
        rows: presetRowsForKey('RADIOLOGY', opts)
      });
      continue;
    }
    sections.push({
      sectionId: newSectionId(),
      sectionLabel: name,
      rows: rowsForUnmatchedTest(name).map((row) => ({ ...row }))
    });
  }
  return sections;
}

/**
 * Keeps one parameter block per current ordered test. Reuses saved sections when labels
 * match; adds fresh preset blocks for newly merged tests so extra investigations always get rows.
 */
export function mergeSavedSectionsWithOrderTests(tests, savedSections, opts = {}) {
  const testNames = Array.isArray(tests) ? tests.map((t) => String(t || '').trim()).filter(Boolean) : [];
  if (!testNames.length) return [];

  const saved = Array.isArray(savedSections) ? savedSections : [];
  const used = new Set();

  const findSavedForTest = (name) => {
    const n = name.toLowerCase();
    const candidates = saved.filter((sec) => sec && !used.has(sec.sectionId));

    let hit = candidates.find(
      (sec) => String(sec.sectionLabel || sec.label || '').trim().toLowerCase() === n
    );
    if (hit) return hit;

    hit = candidates.find((sec) => {
      const sl = String(sec.sectionLabel || sec.label || '').trim().toLowerCase();
      if (!sl || !n) return false;
      if (n.length >= 4 && (sl.includes(n) || n.includes(sl))) return true;
      return false;
    });
    if (hit) return hit;

    const keyWant = matchPresetKey(name);
    if (keyWant) {
      const keyMatches = candidates.filter(
        (sec) => matchPresetKey(String(sec.sectionLabel || sec.label || '')) === keyWant
      );
      if (keyMatches.length === 1) return keyMatches[0];
    }
    return null;
  };

  return testNames.map((name) => {
    const hit = findSavedForTest(name);
    if (hit) {
      used.add(hit.sectionId);
      const rows = Array.isArray(hit.rows) ? hit.rows.map((r) => normalizeLoadedParameterRow(r)) : [];
      return {
        sectionId: hit.sectionId || newSectionId(),
        sectionLabel: String(hit.sectionLabel || hit.label || name).trim() || name,
        rows
      };
    }
    const fresh = getPresetSectionsForOrderTests([name], opts);
    if (fresh.length && fresh[0]) return fresh[0];
    return {
      sectionId: newSectionId(),
      sectionLabel: name,
      rows: rowsForUnmatchedTest(name).map((row) => ({ ...row }))
    };
  });
}

export function flattenResultParameterSections(sections) {
  if (!Array.isArray(sections)) return [];
  return sections.flatMap((sec) => (Array.isArray(sec?.rows) ? sec.rows : []));
}

export function hasMeaningfulParameterSections(sections) {
  if (!Array.isArray(sections) || sections.length === 0) return false;
  return sections.some((sec) => hasMeaningfulParameterRows(sec?.rows));
}

/** Rows formatted for PDF / download (referenceRange + flag). */
export function buildLabReportPdfSectionBlocks(merged) {
  if (!merged || typeof merged !== 'object') return [];
  const valid = (row) => String(row?.parameter || '').trim() && String(row?.result || '').trim();
  const toPdfRow = (row) => {
    const n = normalizeLoadedParameterRow(row);
    return {
      ...n,
      referenceRange: formatReferenceRangeForRow(n),
      flag: computeParameterFlag(n) || n.flag || ''
    };
  };

  const sectionsRaw = Array.isArray(merged.resultParameterSections) ? merged.resultParameterSections : [];
  const blocks = sectionsRaw
    .map((sec) => ({
      sectionLabel: String(sec.sectionLabel || sec.label || '').trim() || 'Laboratory Investigation',
      rows: (Array.isArray(sec.rows) ? sec.rows : []).filter(valid).map(toPdfRow)
    }))
    .filter((b) => b.rows.length > 0);

  if (blocks.length > 0) return blocks;

  const flat = Array.isArray(merged.resultParameters) ? merged.resultParameters : [];
  const rows = flat.filter(valid).map(toPdfRow);
  if (rows.length === 0) return [];
  const testsArr = merged.tests || merged.requestedTests || [];
  const label =
    (Array.isArray(testsArr) && testsArr.filter(Boolean).join(', ')) || 'Laboratory Investigation';
  return [{ sectionLabel: label, rows }];
}

function parseNumeric(value) {
  if (value == null) return null;
  const s = String(value).replace(/,/g, '').trim();
  if (s === '') return null;
  const n = parseFloat(s);
  return Number.isFinite(n) ? n : null;
}

/** LOW / HIGH / NORMAL / '' when range or result is incomplete. */
export function computeParameterFlag(row) {
  const result = parseNumeric(row?.result);
  const min = parseNumeric(row?.refMin ?? row?.min);
  const max = parseNumeric(row?.refMax ?? row?.max);
  if (result === null || min === null || max === null) return '';
  if (result < min) return 'LOW';
  if (result > max) return 'HIGH';
  return 'NORMAL';
}

export function formatReferenceRangeForRow(row) {
  const min = String(row?.refMin ?? row?.min ?? '').trim();
  const max = String(row?.refMax ?? row?.max ?? '').trim();
  if (min && max) return `${min} - ${max}`;
  return String(row?.referenceRange || '').trim();
}

/** True if at least one row has real lab data (not just blank template rows). */
export function hasMeaningfulParameterRows(rows) {
  if (!Array.isArray(rows) || rows.length === 0) return false;
  return rows.some((row) => {
    if (String(row?.parameter || '').trim()) return true;
    if (String(row?.result || '').trim()) return true;
    if (String(row?.unit || '').trim()) return true;
    if (String(row?.refMin || '').trim() || String(row?.refMax || '').trim()) return true;
    if (String(row?.referenceRange || '').trim()) return true;
    return false;
  });
}

export function normalizeLoadedParameterRow(row) {
  const next = { ...row };
  const refMin = next.refMin != null ? String(next.refMin) : '';
  const refMax = next.refMax != null ? String(next.refMax) : '';
  let referenceRange = next.referenceRange != null ? String(next.referenceRange) : '';
  if (!String(refMin).trim() && !String(refMax).trim() && referenceRange) {
    const m = referenceRange.match(/^\s*([\d.]+)\s*[-–]\s*([\d.]+)\s*$/);
    if (m) {
      return {
        ...next,
        refMin: m[1],
        refMax: m[2],
        referenceRange: referenceRange || `${m[1]} - ${m[2]}`
      };
    }
  }
  return { ...next, refMin, refMax, referenceRange };
}
