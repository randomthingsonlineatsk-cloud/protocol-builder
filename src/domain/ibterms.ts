// The IB terms list: an app-made list of about 150 preferred terms grouped by system organ class,
// written in the style of MedDRA for training. It is NOT MedDRA: MedDRA is licensed, so its codes,
// hierarchy and lowest-level terms are not used. Each term carries what the RSI rules need:
//   concept  terms with the same concept describe the same medical phenomenon (CTR Q&A 7.13)
//   n        usually non-serious, so it rarely belongs in an RSI (Q7.14)
//   v        a vague term or medical concept, not a preferred term (Q7.11)
//   f        an outcome that is itself fatal (Q7.8)
// Synonyms include the plain names the Study Medical Dictionary uses in the Medical Coding Trainer
// and in the CSR & Narrative Studio's study outputs ("Head pain", "Liver enzymes raised"), so
// tables imported from those apps map onto these terms.

export interface IbTerm { pt: string; soc: string; concept: string; nonSerious: boolean; vague: boolean; fatal: boolean; synonyms: string[] }

const RAW = `
Infections and infestations
Upper respiratory tract infection|urti|n|URTI; Upper respiratory infection; Common cold; Head cold
Nasopharyngitis|naso|n|Cold symptoms
Pneumonia|pneumonia||Community-acquired pneumonia; Chest infection with consolidation; Lobar pneumonia
Herpes zoster|zoster||Shingles; Zoster
Disseminated herpes zoster|zoster-dissem||
Urinary tract infection|uti||Cystitis; UTI
Cellulitis|cellulitis||Skin infection spreading
Sepsis|sepsis||Septicaemia; Blood poisoning
Oral candidiasis|thrush|n|Oral thrush; Thrush in mouth
Gastroenteritis|gastroenteritis|n|Stomach bug; Viral gastroenteritis
Hepatitis B reactivation|hbv-react||HBV reactivation
Tuberculosis|tb||Pulmonary tuberculosis
Influenza|flu|n|Flu
Infections|infections-vague|v|Infection; Serious infections; Opportunistic infections
Blood and lymphatic system disorders
Neutropenia|neutropenia||Low neutrophils
Neutrophil count decreased|neutropenia||Neutrophils decreased
Febrile neutropenia|febrile-neutropenia||Neutropenic fever; Fever with low neutrophils
Lymphopenia|lymphopenia||Low lymphocytes
Lymphocyte count decreased|lymphopenia||
Anaemia|anaemia||Anemia; Low haemoglobin
Haemoglobin decreased|anaemia||
Thrombocytopenia|thrombocytopenia||Low platelets
Platelet count decreased|thrombocytopenia||
Agranulocytosis|agranulocytosis||
Blood disorder|blood-vague|v|Haematological toxicity; Blood dyscrasia
Immune system disorders
Hypersensitivity|hypersensitivity||Allergic reaction
Anaphylactic reaction|anaphylaxis||Anaphylaxis
Angioedema|angioedema||Swelling of face and lips; Tongue swelling
Allergic conditions|allergy-vague|v|Allergy
Metabolism and nutrition disorders
Hypokalaemia|hypokalaemia||Low potassium
Blood potassium decreased|hypokalaemia||Potassium decreased
Hyperkalaemia|hyperkalaemia||High potassium; Potassium increased; Blood potassium raised
Blood potassium increased|hyperkalaemia||Serum potassium increased
Hypoglycaemia|hypoglycaemia||Low blood sugar
Blood glucose decreased|hypoglycaemia||
Hyperglycaemia|hyperglycaemia||High blood sugar
Blood glucose increased|hyperglycaemia||
Decreased appetite|appetite|n|Loss of appetite; Appetite lost
Dehydration|dehydration||
Lactic acidosis|lactic-acidosis||
Diabetic ketoacidosis|dka||Ketoacidosis
Psychiatric disorders
Insomnia|insomnia|n|Sleeplessness; Difficulty sleeping
Depression|depression||Low mood; Depressed mood
Anxiety|anxiety|n|Anxious
Suicidal ideation|suicidal-ideation||
Confusional state|confusion||Confusion
Nervous system disorders
Headache|headache|n|Head pain; Head ache
Dizziness|dizziness|n|Light-headedness; Feeling dizzy
Syncope|syncope||Fainting; Faint
Seizure|seizure||Convulsion; Fit
Cerebral infarction|stroke||Brain infarction; Ischaemic stroke; Stroke
Transient ischaemic attack|tia||Transient brain ischaemia; TIA
Peripheral neuropathy|neuropathy||Peripheral sensory neuropathy
Paraesthesia|paraesthesia|n|Tingling; Pins and needles
Somnolence|somnolence|n|Drowsiness; Sedation
Posterior reversible encephalopathy syndrome|pres||PRES
Neurological disorder|neuro-vague|v|Neurotoxicity; Nervous system disorder
Eye disorders
Vision blurred|blurred-vision|n|Blurred vision
Retinal detachment|retinal-detachment||
Dry eye|dry-eye|n|Dry eyes
Conjunctivitis|conjunctivitis|n|Pink eye
Ear and labyrinth disorders
Vertigo|vertigo|n|Spinning vertigo
Tinnitus|tinnitus|n|
Cardiac disorders
Atrial fibrillation|af||Atrial fibrillation event; AF
Tachycardia|tachycardia|n|Fast heart rate; Racing heart
Bradycardia|bradycardia||Slow heart rate
Palpitations|palpitations|n|
Myocardial infarction|mi||Heart muscle infarction; Heart attack
Cardiac failure|heart-failure||Heart failure
Ventricular tachycardia|vt||
Torsade de pointes|tdp||
Arrhythmia|arrhythmia-vague|v|Cardiac arrhythmia; Heart rhythm disorder
Cardiac disorder|cardiac-vague|v|Cardiotoxicity
Vascular disorders
Hypertension|hypertension||Raised blood pressure; High blood pressure
Hypotension|hypotension||Low blood pressure
Deep vein thrombosis|dvt||DVT
Venous thromboembolism|vte||VTE
Haemorrhage|bleeding-vague|v|Bleeding
Flushing|flushing|n|Flushing episode; Hot flush
Vasculitis|vasculitis||
Respiratory, thoracic and mediastinal disorders
Cough|cough|n|Dry cough
Dyspnoea|dyspnoea||Breathlessness; Shortness of breath
Pulmonary embolism|pe||PE; Lung clot
Bronchospasm|bronchospasm||Paradoxical bronchospasm
Interstitial lung disease|ild||Pneumonitis
Epistaxis|epistaxis|n|Nosebleed
Oropharyngeal pain|throat-pain|n|Sore throat
Gastrointestinal disorders
Nausea|nausea|n|Feeling sick
Vomiting|vomiting|n|Emesis
Diarrhoea|diarrhoea|n|Diarrhea; Loose stools
Constipation|constipation|n|
Abdominal pain|abdominal-pain|n|Stomach ache
Dry mouth|dry-mouth|n|Mouth dryness
Pancreatitis|pancreatitis||Acute pancreatitis
Gastrointestinal haemorrhage|gi-bleed||Upper gut haemorrhage; GI bleed
Gastrointestinal perforation|gi-perforation||Intestinal perforation
Stomatitis|stomatitis|n|Mouth ulcers
Colitis|colitis||
Gastrointestinal disorder|gi-vague|v|Gastrointestinal toxicity
Hepatobiliary disorders
Hepatic failure|hepatic-failure||Liver failure
Hepatitis|hepatitis||Drug-induced liver injury
Drug-induced liver injury|dili||DILI
Jaundice|jaundice||
Cholelithiasis|cholelithiasis||Gallstones
Hepatotoxicity|liver-vague|v|Liver disorder; Liver injury; Hepatic disorder
Skin and subcutaneous tissue disorders
Rash|rash|n|Skin rash
Pruritus|pruritus|n|Itching; Itchy skin
Urticaria|urticaria|n|Hives
Alopecia|alopecia|n|Hair loss
Acne|acne|n|
Dry skin|dry-skin|n|
Stevens-Johnson syndrome|sjs||SJS
Toxic epidermal necrolysis|ten||TEN
Drug reaction with eosinophilia and systemic symptoms|dress||DRESS
Photosensitivity reaction|photosensitivity|n|
Skin disorder|skin-vague|v|Skin reaction; Skin toxicity
Musculoskeletal and connective tissue disorders
Arthralgia|arthralgia|n|Joint pain
Myalgia|myalgia|n|Muscle pain
Back pain|back-pain|n|Low back pain
Muscle spasms|muscle-spasms|n|Muscle cramps
Rhabdomyolysis|rhabdomyolysis||
Osteonecrosis of jaw|onj||
Renal and urinary disorders
Acute kidney injury|aki||Acute renal failure; AKI
Urinary retention|urinary-retention||
Nephrolithiasis|nephrolithiasis||Kidney stone
Proteinuria|proteinuria||
Pregnancy, puerperium and perinatal conditions
Abortion spontaneous|miscarriage||Miscarriage
General disorders and administration site conditions
Fatigue|fatigue|n|Tiredness; Lethargy
Asthenia|asthenia|n|Weakness
Pyrexia|pyrexia|n|Fever
Oedema peripheral|oedema-peripheral|n|Swelling of the legs; Peripheral oedema; Ankle swelling
Chest pain|chest-pain||Chest discomfort
Injection site reaction|injection-site|n|Injection site pain; Injection site redness
Application site irritation|application-site|n|Application site burning
Infusion related reaction|infusion-reaction||Infusion reaction
Death|death|f|Fatal outcome
Sudden death|sudden-death|f|
Sudden cardiac death|sudden-cardiac-death|f|
Investigations
Alanine aminotransferase increased|alt||ALT increased; Raised ALT; Liver enzymes raised
Aspartate aminotransferase increased|ast||AST increased
Transaminases increased|alt||Raised liver enzymes
Blood bilirubin increased|bilirubin||Bilirubin increased
Blood creatinine increased|creatinine||Creatinine raised; Raised creatinine
Electrocardiogram QT prolonged|qt||QT prolongation; QTc prolonged; Long QT
Weight decreased|weight-loss|n|
Blood creatine phosphokinase increased|ck||CK increased
Lipase increased|lipase||
Amylase increased|amylase||
Injury, poisoning and procedural complications
Fall|fall|n|
Overdose|overdose||Extra dose taken; Accidental overdose
Medication error|medication-error|n|
Neoplasms benign, malignant and unspecified
Malignant melanoma|melanoma||
Lymphoma|lymphoma||
Non-melanoma skin cancer|nmsc||Basal cell carcinoma
Malignancy|malignancy-vague|v|Cancer; Tumour
`

export const IB_TERMS: IbTerm[] = (() => {
  const out: IbTerm[] = []
  let soc = ''
  for (const line of RAW.split('\n').map((l) => l.trim()).filter(Boolean)) {
    if (!line.includes('|')) { soc = line; continue }
    const [pt, concept, flags, syn] = line.split('|')
    out.push({ pt, soc, concept, nonSerious: flags.includes('n'), vague: flags.includes('v'), fatal: flags.includes('f'), synonyms: (syn ?? '').split(';').map((s) => s.trim()).filter(Boolean) })
  }
  return out
})()
export const TERMS_NOTE = 'The terms list is made for this app in the style of MedDRA. It is not MedDRA: real RSIs use the current MedDRA version (CTR Q&A 7.10).'

const norm = (s: string) => s.toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim()
const INDEX = new Map<string, IbTerm>()
for (const t of IB_TERMS) for (const n of [t.pt, ...t.synonyms]) if (!INDEX.has(norm(n))) INDEX.set(norm(n), t)
/** The list entry a verbatim or preferred term maps to. */
export const findTerm = (name: string) => INDEX.get(norm(name)) ?? null
/** Two names describe the same medical phenomenon. */
export const sameConcept = (a: string, b: string) => { const x = findTerm(a), y = findTerm(b); return !!x && !!y && x.concept === y.concept }
