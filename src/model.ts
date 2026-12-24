/** Case record, procedure catalogue and every calculation. No UI, no storage. */

export type Role = 'Primary operator' | 'Second operator' | 'Observer';
export const ROLES: Role[] = ['Primary operator', 'Second operator', 'Observer'];
export const SUPERVISION = ['Supervised', 'Independent', 'Teaching'];
export const SEXES = ['Male', 'Female'];
export const URGENCY = ['Elective', 'Urgent', 'Emergency', 'Salvage'];
export const INDICATIONS = [
  'Chronic coronary syndrome', 'Unstable angina', 'NSTEMI', 'STEMI', 'Cardiogenic shock', 'Cardiac arrest',
  'Staged procedure', 'Heart failure', 'Valve disease', 'Before surgery', 'Arrhythmia', 'Stroke or TIA',
  'Pulmonary hypertension', 'Pulmonary embolism', 'Peripheral artery disease', 'Other',
];
export const ACCESS = [
  'Right radial', 'Left radial', 'Distal radial', 'Ulnar', 'Brachial', 'Right femoral artery',
  'Left femoral artery', 'Femoral vein', 'Jugular vein', 'Arm vein', 'Subclavian or axillary', 'Subxiphoid', 'Apical chest', 'Other',
];
export const SHEATHS = ['4F', '5F', '6F', '7F', '8F', 'Larger'];
export const CLOSURE = ['Radial band', 'Manual compression', 'Plug device', 'Suture device', 'Surgical'];
export const COMPLICATIONS = [
  'Access site bleeding', 'Haematoma', 'Pseudoaneurysm', 'Retroperitoneal bleed', 'Access vessel injury',
  'Coronary dissection', 'Coronary perforation', 'Tamponade', 'No reflow', 'Side branch loss', 'Stent thrombosis',
  'Stent loss', 'Air embolism', 'Periprocedural MI', 'Stroke or TIA', 'Arrhythmia', 'Heart block', 'Contrast reaction', 'Acute kidney injury',
  'Cardiac arrest', 'Emergency surgery', 'Death', 'Other',
];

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
  date: string; hospital: string; ref: string; age: number | null; sex: string | null;
  procedures: string[];
  role: Role; supervision: string | null; supervisor: string;
  urgency: string | null; indication: string | null; unstable: boolean;
  access: string[]; sheath: string | null; closure: string | null;
  dominance: string | null; findings: Partial<Record<VesselId, Severity>>; ef: number | null; lvedp: number | null;
  measurements: Measurement[]; haemo: Haemo; lesions: Lesion[]; doorToWire: number | null;
  devices: Record<string, string>;
  contrast: number | null; fluoro: number | null; airKerma: number | null; dap: number | null;
  noComplications: boolean; complications: string[]; notes: string; photos: string[];
};

export type GoalKey = string;
export type Goal = { key: GoalKey; target: number; primaryOnly: boolean };
/** Everything but `goals` and `lock` is a value that new cases start with. */
export type Settings = {
  hospital: string; supervisor: string; role: Role; goals: Goal[]; lock: boolean;
  procedures: string[]; supervision: string | null; indication: string | null; urgency: string | null;
  access: string[]; sheath: string | null; closure: string | null;
};
export const DEFAULT_SETTINGS: Settings = {
  hospital: '', supervisor: '', role: 'Primary operator', goals: [], lock: false,
  procedures: [], supervision: null, indication: null, urgency: null, access: [], sheath: null, closure: null,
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
export const showDate = (s: string) =>
  parseDate(s).toLocaleDateString(undefined, { day: 'numeric', month: 'short', year: 'numeric' });

export const emptyLesion = (): Lesion => ({
  id: newId(), vessel: null, stenosis: null, type: null, features: [], timiPre: null, treatment: null,
  adjuncts: [], stents: null, diameter: null, length: null, timiPost: null, success: null,
});

/** Primary PCI is always an emergency for STEMI, whatever the person's defaults say. */
export const presentation = (settings: Settings, procedures: string[]) =>
  (procedures.includes('ppci') ? { indication: 'STEMI', urgency: 'Emergency' } : { indication: settings.indication, urgency: settings.urgency });

/** False when a closure cannot belong to the access: a radial band without an arm artery, a plug or suture device with nothing else. */
export function closureFits(closure: string | null, access: string[]): boolean {
  if (!closure || !access.length) return true;
  const arm = access.filter((a) => /radial|ulnar|brachial/i.test(a)).length;
  if (closure === 'Radial band') return arm > 0;
  if (closure === 'Plug device' || closure === 'Suture device') return arm < access.length;
  return true;
}
/** Drops a closure that only came from the defaults once the access no longer fits it. */
export const closureFor = (settings: Settings, closure: string | null, access: string[]) =>
  (closure === settings.closure && !closureFits(closure, access) ? null : closure);

export function newCase(settings: Settings, procedures: string[], now = new Date()): Case {
  const at = now.toISOString();
  return {
    incomplete: false, autoRef: false, id: newId(), createdAt: at, updatedAt: at, date: isoDate(now), hospital: settings.hospital, ref: '',
    age: null, sex: null, procedures, role: settings.role, supervision: settings.supervision, supervisor: settings.supervisor,
    ...presentation(settings, procedures), unstable: false,
    access: settings.access, sheath: settings.sheath, closure: settings.closure, dominance: null, findings: {}, ef: null, lvedp: null,
    measurements: [], haemo: { ra: null, paSys: null, paDia: null, paMean: null, wedge: null, output: null },
    lesions: procedures.some((x) => x === 'pci' || x === 'ppci') ? [emptyLesion()] : [], doorToWire: null, devices: {},
    contrast: null, fluoro: null, airKerma: null, dap: null, noComplications: false, complications: [], notes: '', photos: [],
  };
}

/** Fills fields a stored case may lack, so older entries keep opening after the form grows. */
export function normaliseCase(raw: Partial<Case> & { id: string }): Case {
  const base = newCase(DEFAULT_SETTINGS, []);
  return { ...base, ...raw, haemo: { ...base.haemo, ...(raw.haemo ?? {}) } };
}

/** Accepts "3.5" and "3,5". Returns null when the text is not a number. */
export function parseNumber(text: string): number | null {
  const t = text.trim().replace(',', '.');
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
    return { key, label: d.toLocaleDateString(undefined, { month: 'narrow' }), long: d.toLocaleDateString(undefined, { month: 'long', year: 'numeric' }), count: own.length };
  });
}

/** The picker's PCI keywords (CTO, laser and so on) are left out: here only what was recorded may match. */
export function searchText(c: Case): string {
  return [
    refLabel(c), c.hospital, c.supervisor, c.indication, c.notes, c.role, c.urgency, ...c.access, ...c.complications,
    ...c.procedures.flatMap((x) => [procedureName(x), x === 'pci' ? '' : byId.get(x)?.also]),
    ...c.lesions.flatMap((l) => [l.vessel ? vesselName(l.vessel) : '', l.treatment, ...l.features, ...l.adjuncts]),
    ...Object.values(c.devices),
  ].filter(Boolean).join(' ').toLowerCase();
}
export const matches = (c: Case, query: string) => {
  const hay = searchText(c);
  return query.toLowerCase().split(/\s+/).filter(Boolean).every((w) => hay.includes(w));
};

export function lesionLine(l: Lesion): string {
  const size = l.diameter && l.length ? `${l.diameter} × ${l.length} mm` : l.diameter ? `${l.diameter} mm` : '';
  const stent = l.treatment ? `${l.stents && l.stents > 1 ? `${l.stents} × ` : ''}${l.treatment}` : '';
  return [l.stenosis != null ? `${l.stenosis}%` : '', l.type ? `type ${l.type}` : '', ...l.features, stent, size, ...l.adjuncts,
    l.timiPre || l.timiPost ? `TIMI ${l.timiPre ?? '?'} to ${l.timiPost ?? '?'}` : '',
    l.success === true ? 'successful' : l.success === false ? 'not successful' : ''].filter(Boolean).join(', ');
}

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
    ['Date', (c) => c.date], ['Hospital', (c) => c.hospital], ['Case number', (c) => c.ref], ['Age', (c) => c.age], ['Sex', (c) => c.sex],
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
    ['Door to wire min', (c) => c.doorToWire], ['Devices', (c) => c.procedures.filter((x) => c.devices[x]).map((x) => `${procedureName(x)}: ${c.devices[x]}`).join('; ')],
    ['Contrast ml', (c) => c.contrast], ['Fluoroscopy min', (c) => c.fluoro], ['Air kerma mGy', (c) => c.airKerma], ['DAP Gy cm2', (c) => c.dap],
    ['Complications', (c) => (c.complications.length ? c.complications.join('; ') : c.noComplications ? 'None' : null)], ['Notes', (c) => c.notes], ['Photos', (c) => c.photos.length], ['Details complete', (c) => (c.incomplete ? 'No' : 'Yes')],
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
