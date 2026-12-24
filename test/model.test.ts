import assert from 'node:assert/strict';
import test from 'node:test';
import { DETAILS, usualFields } from '../src/details.ts';
import { DEFAULT_SETTINGS, PROCEDURES, backupDue, closureFits, closureFor, csvCell, diseaseSummary, emptyLesion, goalCount, inPeriod, isoDate, matches, meanPA, median, metric, missingNumbers, monthAfter, followUpDate, followUpDue, followUpTotals, wantsFollowUp, reportData, TRENDS, trendOf, latinDigits, normaliseSettings, normaliseDraft, monthly, defaultsFor, detailLines, accessFor, indicationsFor, complicationsFor, oddDetails, newCase, nextNumber, normaliseCase, outOfRange, parseNumber, pvr, quickProcedures, toCsv, withNumber, type Case } from '../src/model.ts';

const make = (procedures: string[], patch: Partial<Case> = {}) => ({ ...newCase(DEFAULT_SETTINGS, procedures), ...patch });

test('procedure ids are unique', () => assert.equal(new Set(PROCEDURES.map((p) => p.id)).size, PROCEDURES.length));

test('numbers accept a decimal comma and reject nonsense', () => {
  assert.equal(parseNumber('3,5'), 3.5);
  assert.equal(parseNumber('3.5'), 3.5);
  assert.equal(parseNumber('3,'), 3);
  for (const bad of ['', ',', '1,2,3', '1.2,3']) assert.equal(parseNumber(bad), null);
});
test('range check', () => { assert.ok(outOfRange('ef', 550)); assert.ok(!outOfRange('ef', 55)); assert.ok(!outOfRange('ef', null)); });

test('vessel disease counts territories at 70% and left main at 50%', () => {
  const s = (findings: Case['findings']) => diseaseSummary(make(['cag'], { findings }));
  assert.equal(s({}), null);
  assert.equal(s({ LADp: 3, D: 4 }), '1-vessel disease');
  assert.equal(s({ LADp: 3, OM: 3, PDA: 4 }), '3-vessel disease');
  assert.equal(s({ LM: 2 }), 'Left main disease');
  assert.equal(s({ LM: 2, RCAp: 3 }), 'Left main disease and 1-vessel disease');
  assert.equal(s({ LADp: 2 }), 'No stenosis of 70% or more');
  assert.equal(s({ LADp: 0 }), 'Recorded vessels normal');
  assert.equal(s({ LM: 0, LADp: 0, LADd: 0, D: 0, LCx: 0, OM: 0, RCAp: 0, RCAd: 0, PDA: 0 }), 'Normal coronary arteries');
});

test('pulmonary resistance', () => {
  const h = { ra: 5, paSys: 60, paDia: 30, paMean: null, wedge: 10, output: 5 };
  assert.equal(meanPA(h), 40);
  assert.equal(pvr(h), 6);
  assert.equal(pvr({ ...h, output: 0 }), null);
  assert.equal(pvr({ ...h, wedge: 50 }), null);
});

test('categories and targets', () => {
  const cto = make(['cag', 'pci'], { lesions: [{ ...emptyLesion(), vessel: 'LM', features: ['CTO'], adjuncts: ['Lithotripsy', 'IVUS guided'] }] });
  const seen = make(['ppci'], { role: 'Observer' });
  for (const k of ['m:angio', 'm:pci', 'm:cto', 'm:lm', 'm:calcium', 'm:imaging']) assert.ok(metric(k).test(cto), k);
  assert.ok(!metric('m:stemi').test(cto));
  // lesion details left behind after PCI is deselected must not count
  assert.ok(!metric('m:cto').test({ ...cto, procedures: ['cag'] }));
  assert.equal(goalCount([cto, seen], { key: 'm:pci', target: 5, primaryOnly: true }), 1);
  assert.equal(goalCount([cto, seen], { key: 'm:pci', target: 5, primaryOnly: false }), 2);
  assert.equal(goalCount([make(['tavi'])], { key: 'tavi', target: 5, primaryOnly: true }), 1);
});

test('dates stay local and periods hold at the edges', () => {
  const now = new Date(2026, 0, 1, 0, 30);
  assert.equal(isoDate(now), '2026-01-01');
  assert.ok(inPeriod(make(['cag'], { date: '2026-01-01' }), 'year', now));
  assert.ok(!inPeriod(make(['cag'], { date: '2025-12-31' }), 'year', now));
  assert.ok(inPeriod(make(['cag'], { date: '2025-01-02' }), '12m', now));
  assert.ok(!inPeriod(make(['cag'], { date: '2025-01-01' }), '12m', now));
  const m = monthly([make(['cag'], { date: '2025-02-28' }), make(['cag'], { date: '2026-01-01' })], now);
  assert.deepEqual([m.length, m[0].key, m[0].count, m[11].key, m[11].count], [12, '2025-02', 1, '2026-01', 1]);
});

test('median', () => { assert.equal(median([]), null); assert.equal(median([3, null, 1, 2]), 2); assert.equal(median([1, 2]), 1.5); });

test('search needs every word and only finds what was recorded', () => {
  const c = make(['pci'], { hospital: 'St Mary', lesions: [{ ...emptyLesion(), vessel: 'RCAp', features: ['Bifurcation'] }] });
  assert.ok(matches(c, 'mary bifurcation'));
  assert.ok(!matches(c, 'mary cto'));
  assert.ok(matches(make(['tavi']), 'tavr'));
});

test('export quotes text, disarms formulas and keeps one line per case', () => {
  assert.equal(csvCell('a "b", c'), '"a ""b"", c"');
  assert.equal(csvCell('=1+1'), "'=1+1");
  assert.equal(csvCell(0), '0');
  const csv = toCsv([make(['cag'], { ref: 'B', date: '2026-02-01' }), make(['pci'], { ref: 'A', date: '2026-01-01', lesions: [{ ...emptyLesion(), vessel: 'LADp', treatment: 'Drug-eluting stent', diameter: 3.5, length: 24 }] })]);
  const lines = csv.trim().split('\r\n');
  assert.equal(lines.length, 3);
  assert.match(lines[1], /^2026-01-01,,A,.*Proximal LAD: Drug-eluting stent, 3\.5 × 24 mm/);
});

test('running numbers follow the order cases are added', () => {
  const at = (n: number, patch: Partial<Case> = {}) => make(['cag'], { createdAt: `2026-01-0${n}T08:00:00Z`, ...patch });
  assert.equal(nextNumber([]), 1);
  const auto = [at(1, { ref: '1', autoRef: true }), at(2, { ref: '2', autoRef: true })];
  assert.equal(nextNumber(auto), 3);
  assert.equal(nextNumber([auto[1]]), 3); // an earlier case was deleted: no number is given twice
  assert.equal(nextNumber([...auto, at(3, { ref: '451207' })]), 4); // a typed hospital number is not followed
  assert.equal(nextNumber([...auto, at(3, { ref: '4' })]), 5); // a typed code is never duplicated
  const mixed = [at(3), at(1), at(2, { ref: 'A-104' })];
  assert.equal(nextNumber(mixed), 4);
  assert.deepEqual([...missingNumbers(mixed)], [[mixed[1].id, '1'], [mixed[0].id, '2']]);
  assert.equal(withNumber(mixed[0], mixed).ref, '2');
  assert.equal(withNumber(mixed[2], mixed).ref, 'A-104');
  const fresh = withNumber(at(4), mixed);
  assert.ok(fresh.ref === '4' && fresh.autoRef);
});

test('quick choices: always eight, own procedures first in line', () => {
  assert.equal(quickProcedures([]).length, 8);
  const mine = quickProcedures([make(['laao']), make(['laao', 'cag'])]);
  assert.equal(mine.length, 8);
  assert.ok(mine.includes('laao') && mine.includes('cag'));
  assert.ok(!quickProcedures([]).includes('laao'));
});

test('older records open with missing fields filled', () => {
  const c = normaliseCase({ id: 'x', date: '2025-01-01', procedures: ['rhc'], haemo: { ra: 4 } as Case['haemo'] });
  assert.equal(c.haemo.ra, 4); assert.equal(c.haemo.wedge, null); assert.deepEqual(c.photos, []); assert.equal(c.incomplete, false);
});

test('new cases start with the chosen defaults', () => {
  const mine = { ...DEFAULT_SETTINGS, procedures: ['cag'], access: ['Right radial'], sheath: '6F', closure: 'Radial band', indication: 'NSTEMI', urgency: 'Urgent', supervision: 'Independent' };
  const c = newCase(mine, mine.procedures);
  assert.deepEqual([c.procedures, c.access, c.sheath, c.closure, c.indication, c.urgency, c.supervision], [['cag'], ['Right radial'], '6F', 'Radial band', 'NSTEMI', 'Urgent', 'Independent']);
  const primary = defaultsFor(mine, ['ppci']);
  assert.deepEqual([primary.indication, primary.urgency, primary.sheath], ['STEMI', 'Emergency', '6F']);
  assert.equal(closureFor('Radial band', 'Radial band', ['Right femoral artery']), null);
  assert.equal(closureFor('Radial band', 'Radial band', ['Left radial']), 'Radial band');
  assert.equal(closureFor('Radial band', 'Plug device', ['Right radial']), 'Plug device'); // chosen by hand: never removed
  assert.ok(closureFits('Plug device', ['Right radial', 'Right femoral artery']) && !closureFits('Suture device', ['Right radial']));
  // defaults never reach a stored case
  assert.equal(normaliseCase({ id: 'x' }).urgency, null);
});

test('a backup is due monthly, and only when something changed', () => {
  const c = (updatedAt: string) => make(['cag'], { updatedAt });
  const last = { at: '2026-01-10T12:00:00Z', cases: 1 };
  assert.equal(isoDate(monthAfter(new Date(2026, 0, 31))), '2026-02-28');
  assert.equal(isoDate(monthAfter(new Date(2026, 11, 24))), '2027-01-24');
  assert.ok(!backupDue([c('2026-01-01T00:00:00Z'), c('2026-01-01T00:00:00Z')], null));
  assert.ok(backupDue(Array.from({ length: 3 }, () => c('2026-01-01T00:00:00Z')), null));
  assert.ok(!backupDue([c('2026-01-20T00:00:00Z')], last, new Date(2026, 1, 9)));
  assert.ok(backupDue([c('2026-01-20T00:00:00Z')], last, new Date(2026, 1, 10)));
  assert.ok(!backupDue([c('2026-01-09T00:00:00Z')], last, new Date(2026, 5, 1))); // nothing new since
});

test('every procedure has its own fields, with ids used once', () => {
  for (const x of PROCEDURES) {
    const f = DETAILS[x.id];
    assert.ok(f?.length, x.id);
    assert.equal(new Set(f.map((y) => y.id)).size, f.length, x.id);
    for (const y of f) assert.ok(y.kind === 'number' ? y.range && y.range[0] < y.range[1] : y.options && new Set(y.options).size === y.options.length, `${x.id} ${y.id}`);
    assert.ok(usualFields(x.id).every((y) => y.kind !== 'number'), x.id); // measurements are never filled in
    for (const list of [indicationsFor([x.id]), complicationsFor([x.id]), accessFor([x.id])]) assert.equal(new Set(list).size, list.length, x.id);
  }
  assert.equal(Object.keys(DETAILS).length, PROCEDURES.length);
});

test('defaults fit the procedure, and one procedure can have its own', () => {
  const mine = { ...DEFAULT_SETTINGS, access: ['Right femoral artery'], sheath: '6F', closure: 'Manual compression', urgency: 'Elective', indication: 'NSTEMI', supervision: 'Supervised' };
  const tap = defaultsFor(mine, ['pericardio']);
  assert.deepEqual([tap.access, tap.sheath, tap.closure, tap.indication, tap.urgency], [[], null, null, null, 'Elective']);
  assert.deepEqual(defaultsFor(mine, ['rhc']).access, []);
  assert.deepEqual([defaultsFor(mine, ['cag']).access, defaultsFor(mine, ['cag']).sheath], [['Right femoral artery'], '6F']);
  const own = { ...mine, byProcedure: { pericardio: { urgency: 'Emergency', details: { approach: 'Subxiphoid', volume: 300, cause: 'Cancer' } }, pci: { access: ['Right radial'], sheath: '7F', closure: 'Radial band' } } };
  const c = newCase(own, ['pericardio']);
  assert.deepEqual([c.urgency, c.details], ['Emergency', { pericardio: { approach: 'Subxiphoid', cause: 'Cancer' } }]); // a measured volume stays empty
  const both = defaultsFor(own, ['cag', 'pci']);
  assert.deepEqual([both.access, both.sheath, both.closure, both.urgency], [['Right radial'], '7F', 'Radial band', 'Elective']);
  const stent = { ...mine, dominance: 'Right', sex: 'Male', byProcedure: { pci: { lesion: { treatment: 'Drug-eluting stent', timiPost: '3' } } } };
  const pci = newCase(stent, ['pci']);
  assert.deepEqual([pci.lesions[0].treatment, pci.lesions[0].timiPost, pci.lesions[0].vessel, pci.dominance, pci.sex], ['Drug-eluting stent', '3', null, 'Right', 'Male']);
  assert.equal(newCase(stent, ['tavi']).dominance, null);
  assert.deepEqual([normaliseCase({ id: 'x' }).sex, normaliseCase({ id: 'x' }).fileCode], [null, '']);
  assert.deepEqual(DEFAULT_SETTINGS.byProcedure, {});
});

test('own fields are shown, searched, exported and checked', () => {
  const c = make(['pericardio'], { details: { pericardio: { approach: 'Apical', guidance: ['Echo', 'ECG'], volume: 450 } }, devices: { pericardio: 'Pigtail' }, access: ['Right femoral artery'] });
  assert.deepEqual(detailLines(c, 'pericardio'), [['Approach', 'Apical'], ['Guidance', 'Echo, ECG'], ['Fluid removed', '450 ml'], ['Device and notes', 'Pigtail']]);
  assert.ok(matches(c, 'apical echo') && !matches(c, 'subxiphoid'));
  assert.match(toCsv([c]), /Pericardiocentesis: Approach Apical, Guidance Echo, ECG, Fluid removed 450 ml/);
  assert.deepEqual(oddDetails(c), []);
  assert.deepEqual(oddDetails({ ...c, details: { pericardio: { volume: 45000 } } }), ['fluid removed']);
  assert.deepEqual(accessFor(['pericardio'], c.access), ['Right femoral artery']); // a saved value is never hidden
  assert.deepEqual(normaliseCase({ id: 'x' }).details, {});
});

test('follow-up is due on its date, once, and only where it makes sense', () => {
  const at = (date: string, patch: Partial<Case> = {}) => make(['pci'], { date, createdAt: new Date(2026, 0, 15, 9).toISOString(), ...patch });
  const seen = (...outcomes: string[]) => ({ date: '2026-02-14', outcomes, notes: '' });
  const c = at('2026-01-15');
  assert.deepEqual([followUpDate(c, 'd30'), followUpDate(c, 'y1'), followUpDate(at('2024-02-29'), 'y1')], ['2026-02-14', '2027-01-15', '2025-02-28']);
  assert.deepEqual([followUpDue(c, new Date(2026, 1, 13)), followUpDue(c, new Date(2026, 1, 14)), followUpDue(c, new Date(2027, 0, 15))], [null, 'd30', 'y1']);
  assert.equal(followUpDue({ ...c, followUp: { on: null, d30: seen('No events'), y1: null } }, new Date(2026, 5, 1)), null);
  assert.equal(followUpDue({ ...c, followUp: { on: null, d30: seen('Death'), y1: null } }, new Date(2027, 5, 1)), null);
  assert.equal(followUpDue({ ...c, followUp: { on: false, d30: null, y1: null } }, new Date(2027, 5, 1)), null);
  assert.equal(followUpDue(at('2024-03-01'), new Date(2026, 5, 1)), null); // typed in later: both dates had passed
  assert.ok(!wantsFollowUp(make(['cag'])) && wantsFollowUp(make(['cag', 'pci'])) && !wantsFollowUp(make(['periphangio'])));
  assert.deepEqual(followUpTotals([{ ...c, followUp: { on: null, d30: seen('Stroke', 'Readmission'), y1: null } }, c], 'd30'), { recorded: 1, outcomes: [['Readmission', 1], ['Stroke', 1]] });
  assert.deepEqual(normaliseCase({ id: 'x' }).followUp, { on: null, d30: null, y1: null });
});

test('report counts by role inside the dates and leaves patient codes out', () => {
  const r = reportData([
    make(['cag', 'pci'], { date: '2026-03-01', ref: '1', autoRef: true, role: 'Primary operator', access: ['Right radial'], noComplications: true, fileCode: 'SECRET1' }),
    make(['cag'], { date: '2026-03-31', ref: 'SECRET2', role: 'Observer', access: ['Right femoral artery'], complications: ['Haematoma'], age: 77 }),
    make(['tavi'], { date: '2026-04-01' }),
  ], '2026-03-01', '2026-03-31');
  assert.deepEqual([r.total.total, r.total.counts], [2, [1, 0, 1]]);
  assert.deepEqual(r.procedures.map((x) => [x.name, x.counts, x.total]), [['Coronary angiography', [1, 0, 1], 2], ['PCI', [1, 0, 0], 1]]);
  assert.deepEqual(r.quality.slice(0, 3), [['Radial access, angiography and PCI', '50% (1 of 2)'], ['Cases with a complication', '50% (1 of 2)'], ['   Haematoma', '1']]);
  assert.ok(!/SECRET|77/.test(JSON.stringify(r)));
});

test('trends: shares and medians by month', () => {
  const now = new Date(2026, 11, 24), of = (k: string) => TRENDS.find((x) => x.key === k)!;
  const cs = [make(['cag'], { date: '2026-12-01', contrast: 100, noComplications: true }), make(['cag'], { date: '2026-12-02', contrast: 50, complications: ['Haematoma'] }), make(['cag'], { date: '2026-02-02', contrast: 200 }), make(['cag'], { date: '2025-12-31', contrast: 900 })];
  const a = trendOf(cs, of('contrast'), now), b = trendOf(cs, of('complications'), now);
  assert.deepEqual([a.months[11].value, a.months[10].value, a.recent, a.before], [75, null, { n: 2, value: 75 }, { n: 1, value: 200 }]);
  assert.deepEqual([b.months[11].value, b.before.value], [50, null]);
});

test('damaged records are repaired, sound ones stay as they are', () => {
  const bad = normaliseCase({ id: 'b', date: '', createdAt: '2026-03-04T10:00:00.000Z', procedures: null, access: null, haemo: null, lesions: [null, { id: 'l', features: null }], notes: null, ref: 7, role: 'x', followUp: { d30: { outcomes: null } } } as never);
  assert.deepEqual([bad.date, bad.procedures, bad.access, bad.notes, bad.ref, bad.role, bad.lesions.length, bad.lesions[0].features, bad.followUp.d30?.outcomes, bad.haemo.ra], ['2026-03-04', [], [], '', '7', 'Primary operator', 1, [], [], null]);
  const good = make(['pci'], { age: 60, contrast: 90, details: { pci: { a: ['b'] } } as never });
  assert.deepEqual(normaliseCase(JSON.parse(JSON.stringify(good))), JSON.parse(JSON.stringify(good)));
  assert.deepEqual(normaliseSettings({ goals: null, hospital: 'H', lock: 'yes' } as never), { ...DEFAULT_SETTINGS, hospital: 'H' });
  assert.equal(normaliseDraft({ value: {} } as never), null);
});

test('Arabic digits are numbers', () => {
  assert.deepEqual([parseNumber('١٢٠'), parseNumber('٣٫٥'), parseNumber('۴۲'), latinDigits('No ٧،٨')], [120, 3.5, 42, 'No 7,8']);
});
