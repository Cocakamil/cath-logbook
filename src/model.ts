/** Case record, procedure catalogue and every calculation. No UI, no storage. */
import { ALL_INDICATIONS, accessFor as sitesFor, complicationsFor as troubleFor, fieldText, fieldsOf, indicationsFor as reasonsFor, isBlank, usualFields, type Details, type Value } from './details.ts';

export type Role = 'Primary operator' | 'Second operator' | 'Observer';
export const ROLES: Role[] = ['Primary operator', 'Second operator', 'Observer'];
export const SUPERVISION = ['Supervised', 'Independent', 'Teaching'];
export const SEXES = ['Male', 'Female'];
export const URGENCY = ['Elective', 'Urgent', 'Emergency', 'Salvage'];
export const INDICATIONS = ALL_INDICATIONS;
export const ACCESS = [
  'Right radial', 'Left radial', 'Distal radial', 'Ulnar', 'Brachial', 'Right femoral artery',
  'Left femoral artery', 'Femoral vein', 'Jugular vein', 'Arm vein', 'Subclavian or axillary', 'Subxiphoid', 'Apical chest', 'Other',
];
export const SHEATHS = ['4F', '5F', '6F', '7F', '8F', 'Larger'];
export const CLOSURE = ['Radial band', 'Manual compression', 'Plug device', 'Suture device', 'Surgical'];

export type GroupId = 'diagnostic' | 'physiology' | 'pci' | 'valve' | 'structural' | 'support' | 'vascular' | 'other';
export type Procedure = { id: string; name: string; group: GroupId; also?: string };

export const GROUPS: { id: GroupId; name: string }[] = [
  { id: 'diagnostic', name: 'Diagnostic catheterisation' },
  { id: 'physiology', name: 'Physiology and imaging' },
  { id: 'pci', name: 'Coronary intervention' },
  { id: 'valve', name: 'Valve intervention' },
  { id: 'structural', name: 'Closure and structural' },
  { id: 'support', name: 'Circulatory support' },
  { id: 'vascular', name: 'Peripheral and vascular' },
  { id: 'other', name: 'Other procedures' },
];

const p = (group: GroupId, rows: [string, string, string?][]): Procedure[] =>
  rows.map(([id, name, also]) => ({ id, name, group, also }));

export const PROCEDURES: Procedure[] = [
  ...p('diagnostic', [
    ['cag', 'Coronary angiography', 'CAG coronarography angiogram'],
    ['graft', 'Bypass graft angiography', 'CABG LIMA SVG'],
    ['lhc', 'Left heart catheterisation', 'LVEDP'],
    ['rhc', 'Right heart catheterisation', 'Swan Ganz pulmonary pressure'],
    ['lvgram', 'Left ventriculography', 'LV gram'],
    ['aortogram', 'Aortography', 'aortogram'],
    ['pulmangio', 'Pulmonary angiography'],
    ['spasm', 'Coronary spasm test', 'acetylcholine ergonovine vasospasm'],
  ]),
  ...p('physiology', [
    ['ffr', 'Pressure wire (FFR, iFR, RFR)', 'fractional flow reserve'],
    ['imr', 'Microvascular function (CFR, IMR)', 'microcirculation'],
    ['ivus', 'IVUS', 'intravascular ultrasound'],
    ['oct', 'OCT', 'optical coherence tomography'],
  ]),
  ...p('pci', [
    ['pci', 'PCI', 'angioplasty stent DES balloon CTO bifurcation left main rotablation rotational atherectomy orbital lithotripsy IVL laser thrombectomy drug coated balloon graft in-stent restenosis'],
    ['ppci', 'Primary PCI for STEMI', 'PPCI angioplasty stent infarct'],
    ['bailout', 'Covered stent or coil for perforation', 'embolisation'],
  ]),
  ...p('valve', [
    ['tavi', 'TAVI', 'TAVR transcatheter aortic valve'],
    ['bav', 'Balloon aortic valvuloplasty', 'BAV'],
    ['pbmv', 'Balloon mitral valvuloplasty', 'PBMV PTMC mitral stenosis'],
    ['mteer', 'Mitral edge-to-edge repair', 'TEER MitraClip PASCAL'],
    ['tteer', 'Tricuspid intervention', 'TEER TriClip valve'],
    ['tmvr', 'Transcatheter mitral valve', 'TMVR valve-in-valve'],
    ['pvalve', 'Pulmonary valve intervention', 'valvuloplasty implantation'],
    ['pvl', 'Paravalvular leak closure', 'PVL'],
  ]),
  ...p('structural', [
    ['pfo', 'PFO closure'],
    ['asd', 'ASD closure', 'atrial septal defect'],
    ['vsd', 'VSD closure', 'ventricular septal defect'],
    ['pda', 'PDA closure', 'patent ductus arteriosus'],
    ['laao', 'Left atrial appendage closure', 'LAAO Watchman Amulet'],
    ['asa', 'Alcohol septal ablation', 'ASA TASH HOCM'],
    ['coarct', 'Coarctation stenting', 'aorta'],
    ['fistula', 'Coronary fistula closure', 'embolisation coil'],
  ]),
  ...p('support', [
    ['iabp', 'Intra-aortic balloon pump', 'IABP'],
    ['impella', 'Percutaneous ventricular assist', 'Impella pVAD'],
    ['ecmo', 'VA-ECMO', 'extracorporeal'],
  ]),
  ...p('vascular', [
    ['periphangio', 'Peripheral angiography', 'leg'],
    ['legs', 'Iliac or leg artery intervention', 'femoral popliteal angioplasty'],
    ['carotid', 'Carotid intervention', 'stent'],
    ['renal', 'Renal artery intervention', 'stent'],
    ['rdn', 'Renal denervation', 'hypertension'],
    ['subclavian', 'Subclavian intervention', 'stent'],
    ['evar', 'EVAR or TEVAR', 'aortic aneurysm endovascular'],
    ['pe', 'Pulmonary embolism catheter therapy', 'thrombectomy lysis'],
    ['ivc', 'IVC filter'],
    ['cteph', 'Balloon pulmonary angioplasty', 'BPA CTEPH'],
  ]),
  ...p('other', [
    ['pericardio', 'Pericardiocentesis', 'tamponade effusion'],
    ['tpm', 'Temporary pacing', 'pacemaker wire'],
    ['ppm', 'Permanent pacemaker', 'PPM'],
    ['icd', 'ICD or CRT', 'defibrillator resynchronisation'],
    ['biopsy', 'Endomyocardial biopsy', 'EMB'],
    ['transseptal', 'Transseptal puncture'],
    ['foreign', 'Foreign body retrieval', 'snare'],
    ['pseudo', 'Pseudoaneurysm treatment', 'thrombin'],
    ['otherproc', 'Other procedure'],
  ]),
];

const byId = new Map(PROCEDURES.map((x) => [x.id, x]));
export const procedure = (id: string) => byId.get(id);
export const procedureName = (id: string) => byId.get(id)?.name ?? id;
const groupOf = (id: string) => byId.get(id)?.group;
/** Options that fit the procedures, plus anything already chosen on the case, so no saved value is ever hidden. */
const plus = (options: string[], chosen: (string | null)[]) => [...options, ...chosen.filter((x): x is string => !!x && !options.includes(x))];
export const accessFor = (procedures: string[], chosen: string[] = []) => plus(sitesFor(procedures, ACCESS), chosen);
export const indicationsFor = (procedures: string[], chosen: string | null = null) => plus(reasonsFor(procedures, groupOf), [chosen]);
export const complicationsFor = (procedures: string[], chosen: string[] = []) => plus(troubleFor(procedures, groupOf), chosen);

export type VesselId = 'LM' | 'LADp' | 'LADd' | 'D' | 'LCx' | 'OM' | 'RCAp' | 'RCAd' | 'PDA' | 'LIMA' | 'SVG1' | 'SVG2';
export const NATIVE_VESSELS: { id: VesselId; name: string }[] = [
  { id: 'LM', name: 'Left main' },
  { id: 'LADp', name: 'Proximal LAD' },
  { id: 'LADd', name: 'Mid or distal LAD' },
  { id: 'D', name: 'Diagonal' },
  { id: 'LCx', name: 'LCx' },
  { id: 'OM', name: 'OM' },
  { id: 'RCAp', name: 'Proximal or mid RCA' },
  { id: 'RCAd', name: 'Distal RCA' },
  { id: 'PDA', name: 'PDA or PLV' },
];
export const GRAFT_VESSELS: { id: VesselId; name: string }[] = [
  { id: 'LIMA', name: 'LIMA graft' },
  { id: 'SVG1', name: 'Vein graft 1' },
  { id: 'SVG2', name: 'Vein graft 2' },
];
export const ALL_VESSELS = [...NATIVE_VESSELS, ...GRAFT_VESSELS];
export const vesselName = (id: string) => ALL_VESSELS.find((v) => v.id === id)?.name ?? id;
/** 0 normal, 1 under 50%, 2 50-69%, 3 70-99%, 4 occluded */
export type Severity = 0 | 1 | 2 | 3 | 4;
export const SEVERITY = ['Normal', 'Under 50%', '50–69%', '70–99%', 'Occluded'];
export const DOMINANCE = ['Right', 'Left', 'Co-dominant'];

export const LESION_TYPES = ['A', 'B1', 'B2', 'C'];
export const LESION_FEATURES = ['CTO', 'Bifurcation', 'Ostial', 'Calcified', 'Thrombus', 'In-stent restenosis', 'Long lesion', 'Tortuous'];
export const TREATMENTS = ['Drug-eluting stent', 'Drug-coated balloon', 'Balloon only', 'Bare-metal stent', 'Covered stent', 'Not crossed'];
export const ADJUNCTS = ['Rotational atherectomy', 'Orbital atherectomy', 'Lithotripsy', 'Laser', 'Cutting or scoring balloon', 'Aspiration thrombectomy', 'Microcatheter', 'Guide extension', 'IVUS guided', 'OCT guided', 'Two-stent technique'];
export const TIMI = ['0', '1', '2', '3'];

export type Lesion = {
  id: string; vessel: VesselId | null; stenosis: number | null; type: string | null; features: string[];
  timiPre: string | null; treatment: string | null; adjuncts: string[]; stents: number | null;
  diameter: number | null; length: number | null; timiPost: string | null; success: boolean | null;
};
export type Measurement = { id: string; vessel: VesselId | null; test: string; value: number | null };
export const PRESSURE_TESTS = ['FFR', 'iFR', 'RFR', 'CFR', 'IMR'];
export type Haemo = { ra: number | null; paSys: number | null; paDia: number | null; paMean: number | null; wedge: number | null; output: number | null };

export type Case = {
  /** saved from quick entry and still waiting for its details */
  incomplete: boolean;
  /** true when `ref` is a running number given by the app, false when the person typed it */
  autoRef: boolean;
  id: string; createdAt: string; updatedAt: string;
  date: string; hospital: string; ref: string;
  /** the hospital's own file code for the patient, if the person wants it */
  fileCode: string; age: number | null; sex: string | null;
  procedures: string[];
  role: Role; supervision: string | null; supervisor: string;
  urgency: string | null; indication: string | null; unstable: boolean;
  access: string[]; sheath: string | null; closure: string | null;
  dominance: string | null; findings: Partial<Record<VesselId, Severity>>; ef: number | null; lvedp: number | null;
  measurements: Measurement[]; haemo: Haemo; lesions: Lesion[]; doorToWire: number | null;
  devices: Record<string, string>;
  /** what each procedure records of its own, by procedure and field id: see details.ts */
  details: Details;
  contrast: number | null; fluoro: number | null; airKerma: number | null; dap: number | null;
  noComplications: boolean; complications: string[]; notes: string; photos: string[];
  learning: string; starred: boolean; followUp: FollowUp;
};

export type Stage = 'd30' | 'y1';
export const STAGES: { id: Stage; name: string }[] = [{ id: 'd30', name: '30 days' }, { id: 'y1', name: '1 year' }];
export const OUTCOMES = ['No events', 'Repeat procedure', 'Readmission', 'Myocardial infarction', 'Stroke', 'Bleeding', 'Death', 'Could not be reached'];
export type Seen = { date: string; outcomes: string[]; notes: string };
/** `on` is null until the person decides: then the kind of procedure does. */
export type FollowUp = { on: boolean | null; d30: Seen | null; y1: Seen | null };

export type GoalKey = string;
export type Goal = { key: GoalKey; target: number; primaryOnly: boolean };
/** Everything but `goals` and `lock` is a value that new cases start with. */
export type Settings = {
  hospital: string; supervisor: string; role: Role; goals: Goal[]; lock: boolean;
  procedures: string[]; supervision: string | null; indication: string | null; urgency: string | null;
  access: string[]; sheath: string | null; closure: string | null;
  /** usual choices for one procedure; they win over the ones above */
  byProcedure: Record<string, Usual>; sex: string | null; dominance: string | null;
  /** as printed on the report */
  operator: string; position: string;
};
export type Usual = Partial<Pick<Case, 'role' | 'supervision' | 'indication' | 'urgency' | 'access' | 'sheath' | 'closure' | 'sex' | 'dominance'>> & { details?: Record<string, Value>; lesion?: UsualLesion };
/** What the lesions of a PCI usually have in common. The vessel and the measurements belong to the patient. */
export type UsualLesion = Partial<Pick<Lesion, 'type' | 'features' | 'treatment' | 'adjuncts' | 'timiPre' | 'timiPost' | 'success'>>;
export const DEFAULT_SETTINGS: Settings = {
  hospital: '', supervisor: '', role: 'Primary operator', goals: [], lock: false,
  procedures: [], supervision: null, indication: null, urgency: null, access: [], sheath: null, closure: null, byProcedure: {}, sex: null, dominance: null, operator: '', position: '',
};

export const newId = () => {
  const c = globalThis.crypto as Crypto | undefined;
  if (c?.randomUUID) return c.randomUUID();
  return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}${Math.random().toString(36).slice(2, 6)}`;
};

/** Local calendar date, never UTC. */
export const isoDate = (d: Date) =>
  `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
export const parseDate = (s: string) => {
  const [y, m, d] = s.split('-').map(Number);
  return new Date(y, m - 1, d);
};
/** The app is in English, so its dates are too, in the Western calendar, whatever language and calendar the phone uses. */
const english = /^en\b/i.test(Intl.DateTimeFormat().resolvedOptions().locale) ? undefined : 'en-GB';
export const dateText = (d: Date, how: Intl.DateTimeFormatOptions) => d.toLocaleString(english, { calendar: 'gregory', numberingSystem: 'latn', ...how });
export const showDate = (s: string) =>
  dateText(parseDate(s), { day: 'numeric', month: 'short', year: 'numeric' });

export const emptyLesion = (): Lesion => ({
  id: newId(), vessel: null, stenosis: null, type: null, features: [], timiPre: null, treatment: null,
  adjuncts: [], stents: null, diameter: null, length: null, timiPost: null, success: null,
});

/** False when a closure cannot belong to the access: a radial band without an arm artery, a plug or suture device with nothing else. */
export function closureFits(closure: string | null, access: string[]): boolean {
  if (!closure || !access.length) return true;
  const arm = access.filter((a) => /radial|ulnar|brachial/i.test(a)).length;
  if (closure === 'Radial band') return arm > 0;
  if (closure === 'Plug device' || closure === 'Suture device') return arm < access.length;
  return true;
}
/** Drops a closure that only came from the defaults once the access no longer fits it. */
export const closureFor = (usual: string | null, closure: string | null, access: string[]) =>
  (closure === usual && !closureFits(closure, access) ? null : closure);

type Start = Pick<Case, 'role' | 'supervision' | 'indication' | 'urgency' | 'access' | 'sheath' | 'closure' | 'details' | 'sex' | 'dominance'>;
/**
 * What a new case with these procedures starts with. A choice set for one procedure wins; with several, the later one in the
 * catalogue does, so PCI goes before angiography. A general default is used only where it is an option for the procedures.
 */
export function defaultsFor(settings: Settings, procedures: string[]): Start {
  const own = [...inCatalogueOrder(procedures)].reverse().map((x) => settings.byProcedure[x] ?? {});
  const pick = <K extends keyof Usual>(k: K): Usual[K] | undefined => own.find((o) => !isBlank(o[k] as Value | null | undefined))?.[k];
  const sites = accessFor(procedures);
  const general = settings.access.filter((a) => sites.includes(a));
  const access = pick('access') ?? general;
  // the usual sheath and closure belong to the usual access
  const same = sites.length > 0 && (settings.access.length ? access.some((a) => settings.access.includes(a)) : sites.some((a) => /radial|artery/i.test(a)));
  const closure = pick('closure') ?? (same ? settings.closure : null);
  const primary = procedures.includes('ppci');
  const details: Details = {};
  for (const x of procedures) {
    const d = settings.byProcedure[x]?.details;
    const kept = usualFields(x).filter((f) => d && !isBlank(d[f.id])).map((f) => [f.id, d![f.id]] as const);
    if (kept.length) details[x] = Object.fromEntries(kept);
  }
  return {
    role: pick('role') ?? settings.role, supervision: pick('supervision') ?? settings.supervision,
    indication: primary ? 'STEMI' : pick('indication') ?? (settings.indication && indicationsFor(procedures).includes(settings.indication) ? settings.indication : null),
    sex: pick('sex') ?? settings.sex, dominance: procedures.some((x) => CORONARY.has(x)) ? pick('dominance') ?? settings.dominance : null,
    urgency: primary ? 'Emergency' : pick('urgency') ?? settings.urgency,
    access, sheath: pick('sheath') ?? (same ? settings.sheath : null), closure: closureFits(closure, access) ? closure : null, details,
  };
}
const CORONARY = new Set(['cag', 'graft', 'pci', 'ppci']);
/** A new lesion with the usual choices for PCI, those for primary PCI first. */
export const usualLesion = (settings: Settings, procedures: string[]): Lesion =>
  ({ ...emptyLesion(), ...(settings.byProcedure[procedures.includes('ppci') ? 'ppci' : 'pci']?.lesion ?? {}) });
/** Procedures with usual choices of their own. */
export const ownDefaults = (settings: Settings) => inCatalogueOrder(Object.keys(settings.byProcedure));

/** The recorded fields of one procedure, in form order, ready to show. */
export function detailLines(c: Case, id: string): [string, string][] {
  const d = c.details[id] ?? {};
  const lines = fieldsOf(id).filter((f) => !isBlank(d[f.id])).map((f): [string, string] => [f.label, fieldText(f, d[f.id])]);
  return c.devices[id] ? [...lines, ['Device and notes', c.devices[id]]] : lines;
}
/** Labels of the numbers outside the range they can have. */
export const oddDetails = (c: Case) => c.procedures.flatMap((x) => fieldsOf(x).filter((f) => {
  const v = c.details[x]?.[f.id];
  return f.range && typeof v === 'number' && (v < f.range[0] || v > f.range[1]);
}).map((f) => f.label.toLowerCase()));

/** `photos` holds both kinds; the reference itself says which one it is. */
export const isVideo = (ref: string) => ref.startsWith('v-');
/** "2 photos and 1 video" */
export function mediaWords(photos: number, videos: number): string {
  const n = (k: number, one: string) => `${k} ${one}${k === 1 ? '' : 's'}`;
  return videos ? (photos ? `${n(photos, 'photo')} and ${n(videos, 'video')}` : n(videos, 'video')) : n(photos, 'photo');
}
export const mediaCount = (refs: string[]) => { const v = refs.filter(isVideo).length; return mediaWords(refs.length - v, v); };

export function newCase(settings: Settings, procedures: string[], now = new Date()): Case {
  const at = now.toISOString();
  return {
    incomplete: false, autoRef: false, id: newId(), createdAt: at, updatedAt: at, date: isoDate(now), hospital: settings.hospital, ref: '', fileCode: '',
    age: null, procedures, ...defaultsFor(settings, procedures), supervisor: settings.supervisor,
    unstable: false, findings: {}, ef: null, lvedp: null,
    measurements: [], haemo: { ra: null, paSys: null, paDia: null, paMean: null, wedge: null, output: null },
    lesions: procedures.some((x) => x === 'pci' || x === 'ppci') ? [usualLesion(settings, procedures)] : [], doorToWire: null, devices: {},
    contrast: null, fluoro: null, airKerma: null, dap: null, noComplications: false, complications: [], notes: '', photos: [],
    learning: '', starred: false, followUp: { on: null, d30: null, y1: null },
  };
}

/** Fills fields a stored case may lack, so older entries keep opening after the form grows. */
export function normaliseCase(raw: Partial<Case> & { id: string }): Case {
  const c = fitTo(newCase(DEFAULT_SETTINGS, []), raw);
  const made = typeof raw.createdAt === 'string' && !Number.isNaN(Date.parse(raw.createdAt)) ? new Date(raw.createdAt) : new Date();
  if (!/^\d{4}-\d{2}-\d{2}$/.test(c.date) || Number.isNaN(parseDate(c.date).getTime())) c.date = isoDate(made);
  if (!ROLES.includes(c.role)) c.role = DEFAULT_SETTINGS.role;
  c.lesions = c.lesions.filter(isRecord).map((l) => fitTo(emptyLesion(), l));
  c.measurements = c.measurements.filter(isRecord);
  c.haemo = fitTo(newCase(DEFAULT_SETTINGS, []).haemo, c.haemo);
  const seen = (s: Seen | null) => (isRecord(s) ? fitTo<Seen>({ date: c.date, outcomes: [], notes: '' }, s) : null);
  c.followUp = { on: typeof c.followUp.on === 'boolean' ? c.followUp.on : null, d30: seen(c.followUp.d30), y1: seen(c.followUp.y1) };
  return c;
}
const isRecord = (v: unknown): v is Record<string, unknown> => !!v && typeof v === 'object' && !Array.isArray(v);
/** Takes what was stored, but where it is not the kind of value the app expects, the one from `base`: one damaged field must never stop the app. */
export function fitTo<X extends object>(base: X, raw: object | null | undefined): X {
  const out = { ...base, ...(raw ?? {}) } as Record<string, unknown>;
  for (const [k, b] of Object.entries(base)) {
    const v = out[k];
    if (Array.isArray(b)) out[k] = Array.isArray(v) ? v.filter((x) => x != null) : b;
    else if (isRecord(b)) out[k] = isRecord(v) ? v : b;
    else if (b != null && typeof v !== typeof b) out[k] = typeof b === 'string' && typeof v === 'number' ? String(v) : b;
    else if (v === undefined) out[k] = b;
  }
  return out as X;
}
export const normaliseSettings = (raw: Partial<Settings> | null | undefined): Settings => fitTo(DEFAULT_SETTINGS, raw);
export function normaliseDraft<D extends { value: Case; added: string[]; removed: string[] }>(d: D | null): D | null {
  if (!isRecord(d) || !isRecord(d.value) || typeof (d.value as { id?: unknown }).id !== 'string') return null;
  return { ...d, value: normaliseCase(d.value), added: Array.isArray(d.added) ? d.added : [], removed: Array.isArray(d.removed) ? d.removed : [] };
}

/** An Arabic keyboard types its own digits and decimal mark. */
export const latinDigits = (s: string) => s.replace(/[\u0660-\u0669]/g, (d) => String(d.charCodeAt(0) - 0x660)).replace(/[\u06F0-\u06F9]/g, (d) => String(d.charCodeAt(0) - 0x6F0)).replace(/\u066B/g, '.').replace(/\u060C/g, ',');

/** Accepts "3.5" and "3,5". Returns null when the text is not a number. */
export function parseNumber(text: string): number | null {
  const t = latinDigits(text).trim().replace(',', '.');
  if (!/^\d*\.?\d+$|^\d+\.$/.test(t)) return null;
  return Number(t);
}

export const isPci = (c: Case) => c.procedures.includes('pci') || c.procedures.includes('ppci');
export const isAngio = (c: Case) => c.procedures.includes('cag') || c.procedures.includes('graft');
export const isRadial = (c: Case) => c.access.some((a) => /radial/i.test(a));
export const isFemoralArtery = (c: Case) => c.access.some((a) => /femoral artery/i.test(a));
export const hasGroup = (c: Case, g: GroupId) => c.procedures.some((x) => byId.get(x)?.group === g);
export const needsDevice = (id: string) => {
  const g = byId.get(id)?.group;
  return g === 'valve' || g === 'structural' || g === 'support' || g === 'vascular' || g === 'other' || id === 'bailout';
};
const feature = (c: Case, f: string) => isPci(c) && c.lesions.some((l) => l.features.includes(f));
const adjunct = (c: Case, ...a: string[]) => isPci(c) && c.lesions.some((l) => l.adjuncts.some((x) => a.includes(x)));

/** Mean pulmonary pressure: entered, or worked out from systolic and diastolic. */
export function meanPA(h: Haemo): number | null {
  if (h.paMean != null) return h.paMean;
  return h.paSys != null && h.paDia != null ? Math.round((h.paSys + 2 * h.paDia) / 3) : null;
}
/** Pulmonary vascular resistance in Wood units. */
export function pvr(h: Haemo): number | null {
  const m = meanPA(h);
  if (m == null || h.wedge == null || !h.output || m < h.wedge) return null;
  return Math.round(((m - h.wedge) / h.output) * 10) / 10;
}

/** Territories with 70% or more. Left main counts separately from 50%. */
export function diseaseSummary(c: Case): string | null {
  const f = c.findings;
  const seen = NATIVE_VESSELS.filter((v) => f[v.id] != null);
  if (!seen.length) return null;
  const sig = (...ids: VesselId[]) => ids.some((i) => (f[i] ?? 0) >= 3);
  const n = [sig('LADp', 'LADd', 'D'), sig('LCx', 'OM'), sig('RCAp', 'RCAd', 'PDA')].filter(Boolean).length;
  const lm = (f.LM ?? 0) >= 2;
  if (n || lm) {
    const parts = [];
    if (lm) parts.push('Left main disease');
    if (n) parts.push(`${n}-vessel disease`);
    return parts.join(' and ').replace(/ and (\d)/, ' and $1');
  }
  if (seen.some((v) => (f[v.id] ?? 0) > 0)) return 'No stenosis of 70% or more';
  return seen.length === NATIVE_VESSELS.length ? 'Normal coronary arteries' : 'Recorded vessels normal';
}

/** "No. 12" for a running number, or the person's own code as typed. */
export const refLabel = (c: Case) => (c.autoRef && c.ref ? `No. ${c.ref}` : c.ref);
const byAdded = (a: Case, b: Case) => a.createdAt.localeCompare(b.createdAt) || a.id.localeCompare(b.id);
/**
 * The next running number. Only numbers the app gave are followed, so a typed hospital number never makes the
 * count jump. Cases saved without a number still count, which leaves room to number them later.
 */
export function nextNumber(cases: Case[]): number {
  const given = cases.filter((c) => c.autoRef).map((c) => Number(c.ref)).filter(Number.isInteger);
  const used = new Set(cases.map((c) => c.ref.trim()));
  let n = Math.max(0, cases.length, ...given) + 1;
  while (used.has(String(n))) n++;
  return n;
}
/** Numbers for saved cases that have none: the lowest free ones, in the order the cases were added. */
export function missingNumbers(cases: Case[]): Map<string, string> {
  const used = new Set(cases.map((c) => c.ref.trim()));
  const out = new Map<string, string>();
  let n = 1;
  for (const c of cases.filter((x) => !x.ref.trim()).sort(byAdded)) {
    while (used.has(String(n))) n++;
    out.set(c.id, String(n++));
  }
  return out;
}
/** Gives a case its number at the moment of saving, unless the person typed a code. */
export function withNumber(c: Case, cases: Case[]): Case {
  if (c.ref.trim()) return c;
  return { ...c, autoRef: true, ref: missingNumbers(cases).get(c.id) ?? String(nextNumber(cases)) };
}

const QUICK = ['cag', 'pci', 'ppci', 'ffr', 'ivus', 'rhc', 'tavi', 'tpm'];
/** Eight one-tap procedures: the ones this person logs most, topped up with common ones, in catalogue order. */
export function quickProcedures(cases: Case[]): string[] {
  const n = new Map<string, number>();
  for (const c of cases) for (const x of c.procedures) if (byId.has(x)) n.set(x, (n.get(x) ?? 0) + 1);
  const mine = [...n].sort((a, b) => b[1] - a[1]).map(([x]) => x);
  const top = new Set([...mine, ...QUICK].filter((x, i, all) => all.indexOf(x) === i).slice(0, 8));
  return PROCEDURES.filter((x) => top.has(x.id)).map((x) => x.id);
}
export const inCatalogueOrder = (ids: string[]) => PROCEDURES.filter((x) => ids.includes(x.id)).map((x) => x.id);

export type Metric = { key: string; name: string; test: (c: Case) => boolean };
export const METRICS: Metric[] = [
  { key: 'm:angio', name: 'Coronary angiographies', test: isAngio },
  { key: 'm:pci', name: 'PCI', test: isPci },
  { key: 'm:stemi', name: 'Primary PCI for STEMI', test: (c) => c.procedures.includes('ppci') },
  { key: 'm:physio', name: 'Physiology', test: (c) => c.procedures.includes('ffr') || c.procedures.includes('imr') },
  { key: 'm:imaging', name: 'Intravascular imaging', test: (c) => c.procedures.includes('ivus') || c.procedures.includes('oct') || adjunct(c, 'IVUS guided', 'OCT guided') },
  { key: 'm:lm', name: 'Left main PCI', test: (c) => isPci(c) && c.lesions.some((l) => l.vessel === 'LM') },
  { key: 'm:bif', name: 'Bifurcation PCI', test: (c) => feature(c, 'Bifurcation') },
  { key: 'm:cto', name: 'CTO PCI', test: (c) => feature(c, 'CTO') },
  { key: 'm:graft', name: 'Graft PCI', test: (c) => isPci(c) && c.lesions.some((l) => GRAFT_VESSELS.some((g) => g.id === l.vessel)) },
  { key: 'm:calcium', name: 'Calcium modification', test: (c) => adjunct(c, 'Rotational atherectomy', 'Orbital atherectomy', 'Lithotripsy', 'Laser') },
  { key: 'm:radial', name: 'Radial access', test: isRadial },
  { key: 'm:femoral', name: 'Femoral artery access', test: isFemoralArtery },
  { key: 'm:valve', name: 'Valve interventions', test: (c) => hasGroup(c, 'valve') },
  { key: 'm:structural', name: 'Closure and structural', test: (c) => hasGroup(c, 'structural') },
  { key: 'm:support', name: 'Circulatory support', test: (c) => hasGroup(c, 'support') },
  { key: 'm:vascular', name: 'Peripheral and vascular', test: (c) => hasGroup(c, 'vascular') },
];
export function metric(key: string): Metric {
  return METRICS.find((m) => m.key === key) ?? { key, name: procedureName(key), test: (c) => c.procedures.includes(key) };
}
export function goalCount(cases: Case[], g: Goal): number {
  const m = metric(g.key);
  return cases.filter((c) => m.test(c) && (!g.primaryOnly || c.role === 'Primary operator')).length;
}

/** Interventions are followed up unless the person says otherwise; diagnostic cases are not. */
export const wantsFollowUp = (c: Case) => c.followUp.on
  ?? c.procedures.some((x) => x !== 'periphangio' && ['pci', 'valve', 'structural', 'vascular'].includes(groupOf(x) ?? ''));
export function followUpDate(c: Case, stage: Stage): string {
  const d = parseDate(c.date);
  if (stage === 'd30') return isoDate(new Date(d.getFullYear(), d.getMonth(), d.getDate() + 30));
  const last = new Date(d.getFullYear() + 1, d.getMonth() + 1, 0).getDate();
  return isoDate(new Date(d.getFullYear() + 1, d.getMonth(), Math.min(d.getDate(), last)));
}
const died = (c: Case) => [c.followUp.d30, c.followUp.y1].some((x) => x?.outcomes.includes('Death')) || c.complications.includes('Death');
/** The follow-up now due, or null. An old case typed in later does not ask for a date that had already passed. */
export function followUpDue(c: Case, now = new Date()): Stage | null {
  if (!wantsFollowUp(c) || died(c)) return null;
  const today = isoDate(now), added = isoDate(new Date(c.createdAt));
  const open = (s: Stage) => !c.followUp[s] && followUpDate(c, s) <= today && followUpDate(c, s) >= added;
  if (open('y1')) return 'y1';
  return open('d30') && !c.followUp.y1 ? 'd30' : null;
}
/** Outcomes at one stage: how many were recorded, and how often each outcome was. */
export function followUpTotals(cases: Case[], stage: Stage) {
  const seen = cases.map((c) => c.followUp[stage]).filter((x): x is Seen => !!x);
  return { recorded: seen.length, outcomes: OUTCOMES.map((name): [string, number] => [name, seen.filter((x) => x.outcomes.includes(name)).length]).filter(([, n]) => n) };
}

/** The last backup made on this device. */
export type LastBackup = { at: string; cases: number };
/** One calendar month later, kept inside the shorter month: 31 January gives 28 or 29 February. */
export function monthAfter(at: Date): Date {
  const last = new Date(at.getFullYear(), at.getMonth() + 2, 0).getDate();
  return new Date(at.getFullYear(), at.getMonth() + 1, Math.min(at.getDate(), last));
}
/** Due with three cases and no backup, then a month after the last one if a case was added or changed since. */
export function backupDue(cases: Case[], last: LastBackup | null, now = new Date()): boolean {
  if (!last) return cases.length >= 3;
  return now >= monthAfter(new Date(last.at)) && cases.some((c) => c.updatedAt > last.at);
}

export type Period = 'all' | 'year' | '12m';
export function inPeriod(c: Case, period: Period, now = new Date()): boolean {
  if (period === 'all') return true;
  if (period === 'year') return c.date.slice(0, 4) === String(now.getFullYear());
  return c.date > isoDate(new Date(now.getFullYear() - 1, now.getMonth(), now.getDate()));
}
export function median(xs: (number | null)[]): number | null {
  const s = xs.filter((x): x is number => x != null).sort((a, b) => a - b);
  if (!s.length) return null;
  const m = s.length >> 1;
  return s.length % 2 ? s[m] : Math.round(((s[m - 1] + s[m]) / 2) * 10) / 10;
}
/** The last twelve calendar months, oldest first. */
export function monthly(cases: Case[], now = new Date()) {
  return Array.from({ length: 12 }, (_, i) => {
    const d = new Date(now.getFullYear(), now.getMonth() - 11 + i, 1);
    const key = isoDate(d).slice(0, 7);
    const own = cases.filter((c) => c.date.startsWith(key));
    return { key, label: dateText(d, { month: 'narrow' }), long: dateText(d, { month: 'long', year: 'numeric' }), count: own.length };
  });
}

export type Trend = { key: string; name: string; unit: string; share: boolean; of: (c: Case) => number | null };
const yes = (v: boolean) => (v ? 1 : 0);
export const TRENDS: Trend[] = [
  { key: 'complications', name: 'Complications', unit: '%', share: true, of: (c) => (c.noComplications || c.complications.length ? yes(c.complications.length > 0) : null) },
  { key: 'success', name: 'PCI success', unit: '%', share: true, of: (c) => { const l = isPci(c) ? c.lesions.filter((x) => x.success != null) : []; return l.length ? yes(l.every((x) => x.success)) : null; } },
  { key: 'contrast', name: 'Contrast', unit: 'ml', share: false, of: (c) => c.contrast },
  { key: 'fluoro', name: 'Fluoroscopy', unit: 'min', share: false, of: (c) => c.fluoro },
  { key: 'airKerma', name: 'Radiation', unit: 'mGy', share: false, of: (c) => c.airKerma },
  { key: 'radial', name: 'Radial access', unit: '%', share: true, of: (c) => ((isAngio(c) || isPci(c)) && c.access.length ? yes(isRadial(c)) : null) },
  { key: 'door', name: 'Door to wire', unit: 'min', share: false, of: (c) => (c.procedures.includes('ppci') ? c.doorToWire : null) },
];
/** One value a month for a year, and the last three months beside the nine before. Shares are percentages, the rest medians. */
export function trendOf(cases: Case[], m: Trend, now = new Date()) {
  const sum = (own: Case[]) => {
    const xs = own.map(m.of).filter((x): x is number => x != null);
    const value = !xs.length ? null : m.share ? Math.round((xs.reduce((a, b) => a + b, 0) / xs.length) * 100) : median(xs);
    return { n: xs.length, value };
  };
  const months = monthly(cases, now).map((x) => ({ ...x, ...sum(cases.filter((c) => c.date.startsWith(x.key))) }));
  const between = (a: string, b: string) => sum(cases.filter((c) => c.date.slice(0, 7) >= a && c.date.slice(0, 7) <= b));
  return { months, recent: between(months[9].key, months[11].key), before: between(months[0].key, months[8].key) };
}

/** The picker's PCI keywords (CTO, laser and so on) are left out: here only what was recorded may match. */
export function searchText(c: Case): string {
  return [
    refLabel(c), c.fileCode, c.hospital, c.supervisor, c.indication, c.notes, c.learning, c.role, c.urgency, ...c.access, ...c.complications,
    ...c.procedures.flatMap((x) => [procedureName(x), x === 'pci' ? '' : byId.get(x)?.also]),
    ...c.lesions.flatMap((l) => [l.vessel ? vesselName(l.vessel) : '', l.treatment, ...l.features, ...l.adjuncts]),
    ...Object.values(c.devices), ...c.procedures.flatMap((x) => detailLines(c, x).map(([, v]) => v)),
  ].filter(Boolean).join(' ').toLowerCase();
}
export const matches = (c: Case, query: string) => {
  const hay = latinDigits(searchText(c));
  return latinDigits(query).toLowerCase().split(/\s+/).filter(Boolean).every((w) => hay.includes(w));
};

export function lesionLine(l: Lesion): string {
  const size = l.diameter && l.length ? `${l.diameter} × ${l.length} mm` : l.diameter ? `${l.diameter} mm` : '';
  const stent = l.treatment ? `${l.stents && l.stents > 1 ? `${l.stents} × ` : ''}${l.treatment}` : '';
  return [l.stenosis != null ? `${l.stenosis}%` : '', l.type ? `type ${l.type}` : '', ...l.features, stent, size, ...l.adjuncts,
    l.timiPre || l.timiPost ? `TIMI ${l.timiPre ?? '?'} to ${l.timiPost ?? '?'}` : '',
    l.success === true ? 'successful' : l.success === false ? 'not successful' : ''].filter(Boolean).join(', ');
}

export type RoleRow = { name: string; counts: number[]; total: number };
/** Everything the printed report says. It never holds a file code, an age or a code the person typed. */
export function reportData(all: Case[], from: string, to: string) {
  const cases = all.filter((c) => c.date >= from && c.date <= to).sort((a, b) => a.date.localeCompare(b.date) || byAdded(a, b));
  const row = (name: string, test: (c: Case) => boolean): RoleRow => {
    const own = cases.filter(test);
    return { name, counts: ROLES.map((r) => own.filter((c) => c.role === r).length), total: own.length };
  };
  const share = (n: number, of: number) => (of ? `${Math.round((n / of) * 1000) / 10}% (${n} of ${of})` : 'Not recorded');
  const arterial = cases.filter((c) => (isAngio(c) || isPci(c)) && c.access.length);
  const judged = cases.filter((c) => c.noComplications || c.complications.length);
  const bad = judged.filter((c) => c.complications.length);
  const named = new Map<string, number>();
  for (const c of bad) for (const x of c.complications) named.set(x, (named.get(x) ?? 0) + 1);
  const mid = (label: string, v: number | null, unit: string): [string, string][] => (v == null ? [] : [[label, `${v} ${unit}`]]);
  const quality: [string, string][] = [
    ['Radial access, angiography and PCI', share(arterial.filter(isRadial).length, arterial.length)],
    ['Cases with a complication', share(bad.length, judged.length)],
    ...[...named].sort((a, b) => b[1] - a[1]).map(([k, n]): [string, string] => [`   ${k}`, String(n)]),
    ...STAGES.flatMap((s) => { const f = followUpTotals(cases, s.id); return f.recorded ? [[`Follow-up at ${s.name}, ${f.recorded} recorded`, f.outcomes.map(([k, n]) => `${k} ${n}`).join(', ')] as [string, string]] : []; }),
    ...mid('Median contrast', median(cases.map((c) => c.contrast)), 'ml'), ...mid('Median fluoroscopy', median(cases.map((c) => c.fluoro)), 'min'), ...mid('Median air kerma', median(cases.map((c) => c.airKerma)), 'mGy'),
  ];
  return {
    total: row('All cases', () => true), incomplete: cases.filter((c) => c.incomplete).length,
    supervision: SUPERVISION.map((x): [string, number] => [x, cases.filter((c) => c.supervision === x).length]).filter(([, n]) => n),
    procedures: PROCEDURES.map((x) => row(x.name, (c) => c.procedures.includes(x.id))).filter((r) => r.total),
    categories: METRICS.map((m) => row(m.name, m.test)).filter((r) => r.total),
    quality,
    list: cases.map((c) => ({ number: c.autoRef ? c.ref : '', date: showDate(c.date), procedures: c.procedures.map(procedureName).join(', '), role: c.role, supervision: c.supervision ?? '' })),
  };
}
export type Report = ReturnType<typeof reportData>;

/** Quotes a CSV cell and disarms text a spreadsheet would run as a formula. */
export function csvCell(v: unknown): string {
  if (v == null) return '';
  if (typeof v === 'number') return String(v);
  let s = String(v);
  if (/^[=+\-@\t\r]/.test(s)) s = `'${s}`;
  return /[",\n\r]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
}
export function toCsv(cases: Case[]): string {
  const cols: [string, (c: Case) => unknown][] = [
    ['Date', (c) => c.date], ['Hospital', (c) => c.hospital], ['Case number', (c) => c.ref], ['File code', (c) => c.fileCode], ['Age', (c) => c.age], ['Sex', (c) => c.sex],
    ['Procedures', (c) => c.procedures.map(procedureName).join('; ')], ['Role', (c) => c.role], ['Supervision', (c) => c.supervision],
    ['Supervisor', (c) => c.supervisor], ['Urgency', (c) => c.urgency], ['Indication', (c) => c.indication],
    ['Haemodynamically unstable', (c) => (c.unstable ? 'Yes' : 'No')], ['Access', (c) => c.access.join('; ')], ['Sheath', (c) => c.sheath], ['Closure', (c) => c.closure],
    ['Dominance', (c) => c.dominance], ...ALL_VESSELS.map((v): [string, (c: Case) => unknown] => [v.name, (c) => (c.findings[v.id] == null ? null : SEVERITY[c.findings[v.id]!])]),
    ['LVEF %', (c) => c.ef], ['LVEDP mmHg', (c) => c.lvedp],
    ['Physiology', (c) => c.measurements.map((m) => `${m.vessel ? vesselName(m.vessel) : 'Vessel not set'} ${m.test} ${m.value ?? ''}`.trim()).join('; ')],
    ['RA mean', (c) => c.haemo.ra], ['PA systolic', (c) => c.haemo.paSys], ['PA diastolic', (c) => c.haemo.paDia], ['PA mean', (c) => meanPA(c.haemo)],
    ['Wedge', (c) => c.haemo.wedge], ['Cardiac output', (c) => c.haemo.output], ['PVR Wood units', (c) => pvr(c.haemo)],
    ['Lesions treated', (c) => (isPci(c) ? c.lesions.length : null)],
    ['Lesion details', (c) => (isPci(c) ? c.lesions.map((l) => `${l.vessel ? vesselName(l.vessel) : 'Vessel not set'}: ${lesionLine(l)}`).join(' | ') : null)],
    ['Door to wire min', (c) => c.doorToWire], ['Procedure details', (c) => c.procedures.map((x) => [x, detailLines(c, x)] as const).filter(([, l]) => l.length).map(([x, l]) => `${procedureName(x)}: ${l.map(([k, v]) => `${k} ${v}`).join(', ')}`).join(' | ')],
    ['Contrast ml', (c) => c.contrast], ['Fluoroscopy min', (c) => c.fluoro], ['Air kerma mGy', (c) => c.airKerma], ['DAP Gy cm2', (c) => c.dap],
    ['Complications', (c) => (c.complications.length ? c.complications.join('; ') : c.noComplications ? 'None' : null)], ['Notes', (c) => c.notes], ['Learning points', (c) => c.learning], ['Starred', (c) => (c.starred ? 'Yes' : 'No')],
    ...STAGES.flatMap((s): [string, (c: Case) => unknown][] => [[`Follow-up at ${s.name}`, (c) => c.followUp[s.id]?.outcomes.join('; ')], [`Follow-up notes at ${s.name}`, (c) => c.followUp[s.id]?.notes]]), ['Photos', (c) => c.photos.filter((r) => !isVideo(r)).length], ['Videos', (c) => c.photos.filter(isVideo).length], ['Details complete', (c) => (c.incomplete ? 'No' : 'Yes')],
  ];
  const rows = [...cases].sort((a, b) => a.date.localeCompare(b.date));
  return '\uFEFF' + [cols.map(([h]) => csvCell(h)).join(','), ...rows.map((c) => cols.map(([, f]) => csvCell(f(c))).join(','))].join('\r\n') + '\r\n';
}

/** Range checks: values outside these are almost always a typing slip. */
export const LIMITS = {
  age: [0, 120], ef: [5, 90], lvedp: [0, 60], stenosis: [0, 100], stents: [0, 10], diameter: [1, 8], length: [4, 100],
  contrast: [0, 1000], fluoro: [0, 300], airKerma: [0, 30000], dap: [0, 5000], doorToWire: [0, 1440], pressure: [0, 200], output: [0.5, 20], index: [0, 200],
} as const;
export type LimitKey = keyof typeof LIMITS;
export const outOfRange = (k: LimitKey, v: number | null) => v != null && (v < LIMITS[k][0] || v > LIMITS[k][1]);
