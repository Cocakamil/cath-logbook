/**
 * What each procedure records, beyond the parts every case shares. Values are stored as they read here,
 * under the procedure and field ids: never change or reuse an id, and keep an old option readable.
 */
export type Field = {
  id: string; label: string; kind: 'one' | 'many' | 'number';
  options?: string[]; unit?: string; range?: readonly [number, number]; whole?: boolean;
};
export type Value = string | string[] | number;
export type Details = Record<string, Record<string, Value>>;

const one = (id: string, label: string, options: string[]): Field => ({ id, label, kind: 'one', options });
const many = (id: string, label: string, options: string[]): Field => ({ id, label, kind: 'many', options });
const num = (id: string, label: string, unit: string, min: number, max: number, whole = true): Field => ({ id, label, kind: 'number', unit, range: [min, max], whole });
const yes = (id: string, label: string) => one(id, label, ['No', 'Yes']);

const SIDE = ['Right', 'Left', 'Both'];
const LEAK = ['None or trace', 'Mild', 'Moderate', 'Severe'];
const TR = [...LEAK, 'Massive', 'Torrential'];
const SHUNT = ['None', 'Small', 'Large'];
const ECHO = many('guidance', 'Guidance', ['Fluoroscopy', 'Transoesophageal echo', 'Intracardiac echo', 'Transthoracic echo']);
const gradient = (id: string, label: string) => num(id, label, 'mmHg', 0, 250);
const RESULT = one('result', 'Result', ['Successful', 'Partly successful', 'Not successful']);
const PLAN = one('plan', 'Plan after angiography', ['Medical treatment', 'PCI in the same session', 'Planned PCI', 'Bypass surgery', 'Heart team', 'More tests']);
const IMAGING = [
  many('purpose', 'Purpose', ['Assess the lesion', 'Plan the stent', 'Check the stent', 'Find a stent failure']),
  num('mla', 'Minimum lumen area', 'mm²', 0.5, 40, false), num('msa', 'Minimum stent area', 'mm²', 0.5, 40, false),
  many('findings', 'Findings', ['Calcium', 'Thrombus', 'Plaque rupture', 'Dissection', 'Underexpansion', 'Malapposition', 'Good result']),
];
const PCI = [
  one('guide', 'Guide catheter', ['EBU or XB', 'Judkins left', 'Judkins right', 'Amplatz left', 'Amplatz right', 'Other']),
  one('p2y12', 'P2Y12 inhibitor', ['Clopidogrel', 'Ticagrelor', 'Prasugrel', 'Cangrelor']),
];
const LEAD = [num('threshold', 'Ventricular threshold', 'V', 0.1, 10, false), num('rwave', 'R wave', 'mV', 0.1, 40, false), num('impedance', 'Ventricular impedance', 'ohm', 100, 3000)];
const WORK = one('work', 'Type of work', ['New implant', 'Generator change', 'Upgrade', 'Lead revision']);

export const DETAILS: Record<string, Field[]> = {
  cag: [many('catheters', 'Catheters', ['Tiger', 'Judkins left', 'Judkins right', 'Amplatz left', 'Amplatz right', 'Multipurpose', 'Other']), PLAN],
  graft: [many('grafts', 'Grafts shown', ['LIMA', 'RIMA', 'Vein graft', 'Radial graft']), PLAN],
  lhc: [gradient('avgradient', 'Aortic valve gradient')],
  rhc: [num('svo2', 'Mixed venous saturation', '%', 10, 100), one('vaso', 'Vasoreactivity test', ['Not done', 'Negative', 'Positive'])],
  lvgram: [one('wall', 'Wall motion', ['Normal', 'Regional abnormality', 'Globally reduced']), one('mr', 'Mitral regurgitation', LEAK)],
  aortogram: [many('site', 'Part shown', ['Root', 'Ascending', 'Arch', 'Descending', 'Abdominal']), many('findings', 'Findings', ['Normal', 'Dilated', 'Aneurysm', 'Dissection', 'Coarctation']), one('ar', 'Aortic regurgitation', LEAK)],
  pulmangio: [one('side', 'Side', SIDE), many('findings', 'Findings', ['Normal', 'Acute thrombus', 'Chronic disease'])],
  spasm: [one('drug', 'Drug', ['Acetylcholine', 'Ergonovine']), num('dose', 'Highest dose', 'µg', 1, 400), one('result', 'Result', ['Negative', 'Epicardial spasm', 'Microvascular spasm', 'Not conclusive'])],
  ffr: [one('hyperaemia', 'Hyperaemia', ['None', 'Adenosine into a vein', 'Adenosine into the coronary', 'Other']), one('decision', 'Decision', ['Treat', 'Do not treat'])],
  imr: [one('method', 'Method', ['Bolus thermodilution', 'Continuous thermodilution', 'Doppler']), one('result', 'Result', ['Normal', 'Microvascular dysfunction'])],
  ivus: IMAGING, oct: IMAGING,
  pci: PCI, ppci: [...PCI, yes('lysis', 'Thrombolysis before')],
  bailout: [one('ellis', 'Perforation type (Ellis)', ['I', 'II', 'III', 'III into a cavity']), many('treatment', 'Treatment', ['Long balloon inflation', 'Covered stent', 'Coil', 'Fat or particles', 'Pericardial drain']), one('result', 'Result', ['Sealed', 'Still leaking', 'Surgery'])],
  tavi: [
    one('valve', 'Valve type', ['Balloon-expandable', 'Self-expanding', 'Other']), num('size', 'Valve size', 'mm', 17, 36), yes('viv', 'Valve in valve'),
    one('anaesthesia', 'Anaesthesia', ['Local or sedation', 'General']), yes('pre', 'Balloon before'), yes('post', 'Balloon after'),
    gradient('gbefore', 'Mean gradient before'), gradient('gafter', 'Mean gradient after'), one('leak', 'Paravalvular leak', LEAK), yes('pacemaker', 'New permanent pacemaker'),
  ],
  bav: [num('balloon', 'Balloon size', 'mm', 5, 35), yes('pacing', 'Rapid pacing'), gradient('gbefore', 'Mean gradient before'), gradient('gafter', 'Mean gradient after'), one('ar', 'Aortic regurgitation after', LEAK)],
  pbmv: [num('wilkins', 'Wilkins score', '', 4, 16), num('balloon', 'Balloon size', 'mm', 15, 35), num('abefore', 'Valve area before', 'cm²', 0.2, 5, false), num('aafter', 'Valve area after', 'cm²', 0.2, 5, false), gradient('gbefore', 'Mean gradient before'), gradient('gafter', 'Mean gradient after'), one('mr', 'Mitral regurgitation after', LEAK)],
  mteer: [one('device', 'Device', ['MitraClip', 'PASCAL', 'Other']), num('count', 'Devices implanted', '', 0, 6), one('cause', 'Cause of regurgitation', ['Primary', 'Secondary', 'Mixed']), one('before', 'Regurgitation before', LEAK), one('after', 'Regurgitation after', LEAK), gradient('gafter', 'Mean gradient after')],
  tteer: [one('treatment', 'Treatment', ['Edge-to-edge repair', 'Valve replacement', 'Annuloplasty', 'Caval valve']), num('count', 'Devices implanted', '', 0, 6), one('before', 'Regurgitation before', TR), one('after', 'Regurgitation after', TR), gradient('gafter', 'Mean gradient after')],
  tmvr: [one('type', 'Type', ['Valve in valve', 'Valve in ring', 'Valve in calcified annulus', 'Native valve']), one('route', 'Route', ['Transseptal', 'Transapical']), num('size', 'Valve size', 'mm', 17, 50), gradient('gafter', 'Mean gradient after'), one('leak', 'Paravalvular leak', LEAK)],
  pvalve: [one('treatment', 'Treatment', ['Balloon', 'Valve implant']), num('size', 'Balloon or valve size', 'mm', 4, 40), gradient('gbefore', 'Peak gradient before'), gradient('gafter', 'Peak gradient after'), one('pr', 'Pulmonary regurgitation after', LEAK)],
  pvl: [one('valve', 'Valve', ['Mitral', 'Aortic', 'Tricuspid']), one('route', 'Route', ['Transseptal', 'Retrograde', 'Transapical']), num('count', 'Devices implanted', '', 0, 10), one('before', 'Leak before', LEAK), one('after', 'Leak after', LEAK)],
  pfo: [num('device', 'Device size', 'mm', 10, 45), ECHO, one('shunt', 'Remaining shunt', SHUNT)],
  asd: [num('defect', 'Defect size', 'mm', 1, 50), yes('sizing', 'Balloon sizing'), num('device', 'Device size', 'mm', 4, 50), ECHO, one('shunt', 'Remaining shunt', SHUNT)],
  vsd: [one('type', 'Type', ['Perimembranous', 'Muscular', 'After infarction', 'After surgery']), num('defect', 'Defect size', 'mm', 1, 50), num('device', 'Device size', 'mm', 3, 50), ECHO, one('shunt', 'Remaining shunt', SHUNT), yes('block', 'New heart block')],
  pda: [num('defect', 'Smallest duct diameter', 'mm', 0.5, 30, false), one('device', 'Device', ['Occluder', 'Plug', 'Coil']), one('shunt', 'Remaining shunt', SHUNT)],
  laao: [one('device', 'Device', ['Watchman', 'Amulet', 'Other']), num('size', 'Device size', 'mm', 14, 45), num('landing', 'Landing zone', 'mm', 8, 45), ECHO, one('leak', 'Leak after', ['None', 'Up to 5 mm', 'Over 5 mm'])],
  asa: [num('alcohol', 'Alcohol', 'ml', 0.1, 10, false), gradient('gbefore', 'Outflow gradient before'), gradient('gafter', 'Outflow gradient after'), one('block', 'Heart block', ['None', 'Temporary', 'Permanent pacemaker'])],
  coarct: [one('treatment', 'Treatment', ['Stent', 'Covered stent', 'Balloon only']), num('size', 'Largest diameter', 'mm', 4, 40), gradient('gbefore', 'Gradient before'), gradient('gafter', 'Gradient after')],
  fistula: [one('from', 'Starts from', ['Left main', 'LAD', 'LCx', 'RCA']), one('to', 'Drains to', ['Right ventricle', 'Right atrium', 'Pulmonary artery', 'Coronary sinus', 'Left heart']), one('device', 'Device', ['Coil', 'Plug', 'Covered stent']), one('flow', 'Remaining flow', SHUNT)],
  iabp: [num('size', 'Balloon volume', 'ml', 20, 60), one('ratio', 'Support ratio', ['1:1', '1:2', '1:3'])],
  impella: [one('device', 'Device', ['Impella CP', 'Impella 2.5', 'Impella 5.0 or 5.5', 'Impella RP', 'TandemHeart', 'Other']), num('flow', 'Flow', 'L/min', 0.5, 8, false), num('hours', 'Support time', 'hours', 0, 2000)],
  ecmo: [one('cannulation', 'Cannulation', ['Percutaneous', 'Surgical']), num('arterial', 'Arterial cannula', 'F', 10, 30), num('venous', 'Venous cannula', 'F', 10, 34), num('flow', 'Flow', 'L/min', 0.5, 8, false), yes('leg', 'Leg perfusion cannula'), one('vent', 'Left ventricular unloading', ['None', 'Balloon pump', 'Impella', 'Other'])],
  periphangio: [many('area', 'Area shown', ['Aorta and iliac', 'Right leg', 'Left leg', 'Arm', 'Carotid', 'Renal', 'Mesenteric']), many('findings', 'Findings', ['Normal', 'Stenosis', 'Occlusion', 'Aneurysm'])],
  legs: [one('side', 'Side', SIDE), many('vessel', 'Vessel', ['Common iliac', 'External iliac', 'Common femoral', 'Superficial femoral', 'Popliteal', 'Below the knee']), one('rutherford', 'Rutherford class', ['0', '1', '2', '3', '4', '5', '6']), one('lesion', 'Lesion', ['Stenosis', 'Occlusion']), many('treatment', 'Treatment', ['Balloon', 'Drug-coated balloon', 'Stent', 'Covered stent', 'Atherectomy', 'Lithotripsy', 'Clot removal']), RESULT],
  carotid: [one('side', 'Side', ['Right', 'Left']), num('stenosis', 'Stenosis', '%', 0, 100), yes('symptoms', 'With symptoms'), one('protection', 'Embolic protection', ['Filter', 'Balloon', 'None']), num('residual', 'Remaining stenosis', '%', 0, 100)],
  renal: [one('side', 'Side', SIDE), one('cause', 'Cause', ['Atherosclerosis', 'Fibromuscular dysplasia', 'Other']), num('stenosis', 'Stenosis', '%', 0, 100), one('treatment', 'Treatment', ['Stent', 'Balloon only']), num('residual', 'Remaining stenosis', '%', 0, 100)],
  rdn: [one('method', 'Method', ['Radiofrequency', 'Ultrasound', 'Alcohol']), one('side', 'Side', SIDE), num('count', 'Ablations', '', 1, 100)],
  subclavian: [one('side', 'Side', ['Right', 'Left']), one('lesion', 'Lesion', ['Stenosis', 'Occlusion']), one('treatment', 'Treatment', ['Stent', 'Covered stent', 'Balloon only']), RESULT],
  evar: [one('repair', 'Repair', ['EVAR', 'TEVAR', 'Fenestrated or branched']), num('size', 'Largest aortic diameter', 'mm', 15, 150), one('endoleak', 'Endoleak', ['None', 'Type I', 'Type II', 'Type III', 'Type IV'])],
  pe: [one('risk', 'Risk', ['Intermediate', 'High']), many('treatment', 'Treatment', ['Clot aspiration', 'Lysis through a catheter', 'Ultrasound-assisted lysis', 'Clot fragmentation']), one('side', 'Side', SIDE), num('dose', 'Lytic dose', 'mg', 1, 100), gradient('pbefore', 'Mean pulmonary pressure before'), gradient('pafter', 'Mean pulmonary pressure after')],
  ivc: [one('action', 'Action', ['Placed', 'Removed']), one('filter', 'Filter', ['Retrievable', 'Permanent']), one('position', 'Position', ['Below the renal veins', 'Above the renal veins']), RESULT],
  cteph: [num('session', 'Session number', '', 1, 30), one('side', 'Side', SIDE), num('segments', 'Segments treated', '', 1, 20), gradient('pbefore', 'Mean pulmonary pressure before'), gradient('pafter', 'Mean pulmonary pressure after'), one('injury', 'Lung injury', ['None', 'Mild', 'Severe'])],
  pericardio: [
    one('approach', 'Approach', ['Subxiphoid', 'Apical', 'Left parasternal']), many('guidance', 'Guidance', ['Echo', 'Fluoroscopy', 'ECG', 'CT']),
    one('size', 'Effusion size', ['Small', 'Moderate', 'Large']), yes('tamponade', 'Tamponade'),
    num('volume', 'Fluid removed', 'ml', 1, 4000), one('fluid', 'Fluid', ['Clear or yellow', 'Blood-stained', 'Blood', 'Pus', 'Milky']),
    one('drain', 'Drain left in place', ['No', 'Yes']), many('samples', 'Samples sent', ['Biochemistry', 'Cell count', 'Culture', 'Cytology', 'Tuberculosis tests']),
    one('cause', 'Cause', ['Cancer', 'Infection', 'After a procedure', 'After surgery', 'Kidney failure', 'Autoimmune', 'After infarction', 'Not known']),
  ],
  tpm: [one('lead', 'Lead', ['Balloon-tipped', 'Standard', 'Active fixation']), many('guidance', 'Guidance', ['Fluoroscopy', 'Echo', 'ECG']), num('threshold', 'Threshold', 'V', 0.1, 10, false), num('rate', 'Pacing rate', 'per min', 30, 200)],
  ppm: [WORK, one('system', 'System', ['Single chamber', 'Dual chamber', 'Conduction system', 'Leadless']), one('side', 'Side', ['Right', 'Left']), ...LEAD],
  icd: [WORK, one('system', 'System', ['Single chamber ICD', 'Dual chamber ICD', 'CRT-P', 'CRT-D', 'Subcutaneous ICD']), one('side', 'Side', ['Right', 'Left']), ...LEAD],
  biopsy: [one('site', 'Site', ['Right ventricle', 'Left ventricle']), num('samples', 'Samples', '', 1, 20), many('guidance', 'Guidance', ['Fluoroscopy', 'Echo'])],
  transseptal: [ECHO, one('needle', 'Needle', ['Standard', 'Radiofrequency']), RESULT],
  foreign: [one('object', 'Object', ['Wire piece', 'Catheter piece', 'Stent', 'Lead', 'Closure device', 'Other']), many('tool', 'Tool', ['Snare', 'Basket', 'Balloon', 'Other']), one('result', 'Result', ['Removed', 'Partly removed', 'Left in place'])],
  pseudo: [one('treatment', 'Treatment', ['Thrombin injection', 'Compression', 'Covered stent', 'Coil', 'Surgery']), num('size', 'Size', 'mm', 1, 200), num('thrombin', 'Thrombin', 'units', 10, 5000), RESULT],
  otherproc: [RESULT],
};
export const fieldsOf = (procedure: string): Field[] => DETAILS[procedure] ?? [];
/** Fields that may start with the person's usual choice: every choice, but no measured number. */
export const usualFields = (procedure: string) => fieldsOf(procedure).filter((f) => f.kind !== 'number');
export const fieldText = (f: Field, v: Value) => (Array.isArray(v) ? v.join(', ') : f.unit ? `${v} ${f.unit}` : String(v));
export const isBlank = (v: Value | null | undefined) => v == null || v === '' || (Array.isArray(v) && !v.length);

const ARM = ['Right radial', 'Left radial', 'Distal radial', 'Ulnar', 'Brachial'];
const GROIN = ['Right femoral artery', 'Left femoral artery'];
const VEIN = ['Femoral vein', 'Jugular vein', 'Arm vein'];
const ACCESS_OF: Record<string, string[]> = {
  ...Object.fromEntries(['rhc', 'pulmangio', 'pbmv', 'mteer', 'tteer', 'pvalve', 'pfo', 'asd', 'laao', 'pe', 'ivc', 'cteph', 'biopsy', 'transseptal'].map((x) => [x, VEIN])),
  tmvr: ['Femoral vein', 'Apical chest'],
  tavi: [...GROIN, 'Subclavian or axillary', 'Apical chest', 'Right radial', 'Left radial'],
  bav: [...GROIN, 'Femoral vein', 'Right radial', 'Left radial'],
  pvl: [...GROIN, 'Femoral vein', 'Jugular vein', 'Apical chest'], vsd: [...GROIN, 'Femoral vein', 'Jugular vein'], pda: [...GROIN, 'Femoral vein'],
  fistula: [...ARM, ...GROIN, ...VEIN], asa: [...ARM, ...GROIN, 'Femoral vein', 'Jugular vein'], foreign: [...ARM, ...GROIN, ...VEIN],
  iabp: [...GROIN, 'Subclavian or axillary'], impella: [...GROIN, 'Subclavian or axillary', 'Femoral vein', 'Jugular vein'], ecmo: [...GROIN, 'Subclavian or axillary', 'Femoral vein', 'Jugular vein'],
  coarct: [...GROIN, 'Brachial', 'Right radial', 'Left radial'], evar: [...GROIN, 'Brachial', 'Subclavian or axillary'], rdn: ['Right radial', 'Left radial', ...GROIN],
  tpm: ['Femoral vein', 'Jugular vein', 'Subclavian or axillary', 'Arm vein'], ppm: ['Subclavian or axillary', 'Arm vein', 'Femoral vein', 'Jugular vein'], icd: ['Subclavian or axillary', 'Arm vein', 'Femoral vein', 'Jugular vein'],
  pericardio: [], pseudo: [],
  otherproc: [...ARM, ...GROIN, ...VEIN, 'Subclavian or axillary', 'Subxiphoid', 'Apical chest'],
};
const inOrder = (all: readonly string[], some: Iterable<string>) => { const s = new Set(some); return all.filter((x) => s.has(x)); };
/** Access sites that make sense for any of these procedures. Empty when none of them goes through a vessel. */
export function accessFor(procedures: string[], all: readonly string[]): string[] {
  if (!procedures.length) return [...all];
  const sites = procedures.flatMap((x) => ACCESS_OF[x] ?? [...ARM, ...GROIN]);
  return sites.length ? inOrder(all, [...sites, 'Other']) : [];
}

const CORONARY = ['Chronic coronary syndrome', 'Unstable angina', 'NSTEMI', 'STEMI', 'Cardiogenic shock', 'Cardiac arrest', 'Staged procedure', 'Heart failure', 'Valve disease', 'Before surgery', 'Arrhythmia'];
const VALVE = ['Valve disease', 'Failed valve prosthesis', 'Heart failure', 'Cardiogenic shock', 'Before surgery'];
const PACING = ['Heart block', 'Sinus node disease', 'Arrhythmia', 'Heart failure', 'Cardiac arrest'];
const INDICATION_OF: Record<string, string[]> = {
  ppci: ['STEMI', 'Cardiogenic shock', 'Cardiac arrest'], bailout: ['Coronary perforation'],
  rhc: ['Pulmonary hypertension', 'Heart failure', 'Valve disease', 'Congenital heart disease', 'Cardiogenic shock', 'Before surgery', 'Before transplant'],
  lhc: [...CORONARY, 'Congenital heart disease'], aortogram: [...CORONARY, 'Aortic disease'], pulmangio: ['Pulmonary embolism', 'Pulmonary hypertension', 'Congenital heart disease'],
  pfo: ['Stroke or TIA', 'Low oxygen from shunt', 'Decompression illness'], laao: ['Atrial fibrillation'], asa: ['Obstructive cardiomyopathy'], coarct: ['Congenital heart disease', 'Hypertension'],
  vsd: ['Congenital heart disease', 'Complication of infarction', 'Heart failure', 'Cardiogenic shock'], asd: ['Congenital heart disease', 'Heart failure', 'Stroke or TIA'], pda: ['Congenital heart disease', 'Heart failure'], fistula: ['Congenital heart disease', 'Chronic coronary syndrome', 'Heart failure'],
  carotid: ['Stroke or TIA', 'Carotid stenosis without symptoms', 'Before surgery'], renal: ['Hypertension', 'Kidney failure', 'Heart failure'], rdn: ['Hypertension'], subclavian: ['Arm symptoms', 'Subclavian steal', 'Chronic coronary syndrome'],
  evar: ['Aortic aneurysm', 'Aortic dissection', 'Aortic rupture', 'Trauma'], pe: ['Pulmonary embolism'], ivc: ['Pulmonary embolism', 'Deep vein thrombosis'], cteph: ['Pulmonary hypertension'],
  pericardio: ['Tamponade', 'Large pericardial effusion', 'Diagnostic sample'], tpm: [...PACING, 'STEMI', 'Procedure cover'], ppm: PACING, icd: ['Primary prevention', 'Secondary prevention', ...PACING],
  biopsy: ['After transplant', 'Myocarditis', 'Cardiomyopathy'], transseptal: ['Valve disease', 'Arrhythmia', 'Atrial fibrillation'], foreign: ['Procedure complication', 'Device failure'], pseudo: ['Procedure complication', 'Trauma'],
};
const INDICATION_GROUP: Record<string, string[]> = {
  diagnostic: CORONARY, physiology: CORONARY, pci: CORONARY, valve: VALVE,
  support: ['Cardiogenic shock', 'Cardiac arrest', 'High-risk PCI', 'Complication of infarction', 'Heart failure', 'Arrhythmia'],
  vascular: ['Peripheral artery disease', 'Limb-threatening ischaemia', 'Before surgery'],
};
export const ALL_INDICATIONS = [...new Set([...Object.values(INDICATION_GROUP), ...Object.values(INDICATION_OF)].flat())].concat('Other');
/** `groupOf` keeps this file free of the catalogue. */
export function indicationsFor(procedures: string[], groupOf: (id: string) => string | undefined): string[] {
  const own = procedures.flatMap((x) => INDICATION_OF[x] ?? INDICATION_GROUP[groupOf(x) ?? ''] ?? []);
  return own.length ? [...new Set(own), 'Other'] : ALL_INDICATIONS;
}

const ACCESS_TROUBLE = ['Access site bleeding', 'Haematoma', 'Pseudoaneurysm', 'Retroperitoneal bleed', 'Access vessel injury'];
const CORONARY_TROUBLE = ['Coronary dissection', 'Coronary perforation', 'No reflow', 'Side branch loss', 'Stent thrombosis', 'Stent loss', 'Periprocedural MI'];
const GENERAL = ['Tamponade', 'Air embolism', 'Stroke or TIA', 'Arrhythmia', 'Heart block', 'Contrast reaction', 'Acute kidney injury', 'Cardiac arrest', 'Emergency surgery', 'Death', 'Other'];
const DEVICE_TROUBLE = ['Device embolisation', 'Thrombus on the device', 'Erosion or injury by the device'];
const VALVE_TROUBLE = ['Valve moved or embolised', 'Annulus or valve injury', 'Severe leak after', 'Coronary obstruction'];
const POCKET = ['Pneumothorax', 'Lead moved', 'Pocket haematoma', 'Infection', 'Heart perforation'];
const VESSEL = ['Vessel dissection', 'Vessel rupture', 'Embolisation downstream', 'Early occlusion'];
const TROUBLE_OF: Record<string, string[]> = {
  pericardio: ['Heart perforation', 'Coronary or chest vessel injury', 'Pneumothorax', 'Liver or stomach injury', 'Infection', 'Decompression syndrome'],
  tpm: [...ACCESS_TROUBLE, ...POCKET], ppm: POCKET, icd: POCKET, biopsy: ['Heart perforation', 'Tricuspid valve injury', 'Pneumothorax'], transseptal: ['Heart perforation', 'Aortic puncture'],
  asa: ['Ventricular septal defect', 'Alcohol leak', 'Coronary dissection'], mteer: ['Leaflet injury', 'Device detached', 'Mitral stenosis'], tteer: ['Leaflet injury', 'Device detached'],
  carotid: [...VESSEL, 'Low blood pressure or slow pulse', 'Brain bleeding'], pe: ['Pulmonary artery injury', 'Coughing blood', 'Major bleeding from lysis'], cteph: ['Lung injury', 'Pulmonary artery injury', 'Coughing blood'], evar: [...VESSEL, 'Endoleak', 'Spinal cord ischaemia'], ivc: ['Filter moved', 'Filter tilted', 'Vein injury'],
};
const TROUBLE_GROUP: Record<string, string[]> = {
  diagnostic: ['Coronary dissection'], physiology: CORONARY_TROUBLE, pci: CORONARY_TROUBLE, valve: VALVE_TROUBLE, structural: DEVICE_TROUBLE,
  support: ['Limb ischaemia', 'Haemolysis', 'Device moved', 'Infection'], vascular: VESSEL,
};
export function complicationsFor(procedures: string[], groupOf: (id: string) => string | undefined): string[] {
  const own = procedures.flatMap((x) => TROUBLE_OF[x] ?? TROUBLE_GROUP[groupOf(x) ?? ''] ?? []);
  const vessel = !procedures.length || procedures.some((x) => !['pericardio', 'ppm', 'icd'].includes(x));
  return [...new Set([...own, ...(vessel ? ACCESS_TROUBLE : []), ...GENERAL])];
}
