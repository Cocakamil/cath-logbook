import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import { useEffect, useRef, useState } from 'react';
import { ActivityIndicator, KeyboardAvoidingView, Platform, ScrollView, View, type ScrollViewInstance } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { CoronaryMap } from '../CoronaryMap';
import { DateRow } from '../DateRow';
import { messageOf, useLogbook } from '../logbook';
import {
  ADJUNCTS, ALL_VESSELS, CLOSURE, DOMINANCE, GRAFT_VESSELS, accessFor, complicationsFor, defaultsFor, indicationsFor, oddDetails, LESION_FEATURES, LESION_TYPES,
  NATIVE_VESSELS, PRESSURE_TESTS, ROLES, SEVERITY, SEXES, SHEATHS, SUPERVISION, TIMI, TREATMENTS, URGENCY,
  diseaseSummary, emptyLesion, inCatalogueOrder, isAngio, isPci, meanPA, needsDevice, newCase, newId, normaliseCase, outOfRange, isVideo, closureFor, usualLesion, procedureName, pvr, vesselName,
  withNumber, type Case, type Lesion, type Measurement, type Severity, type VesselId,
} from '../model';
import { fieldsOf } from '../details.ts';
import type { Routes } from '../nav';
import { store } from '../platform/store';
import type { PhotoSource } from '../platform/types';
import { useTheme } from '../theme';
import { AskProvider, Banner, Button, Chip, Choice, Divider, MultiChoice, NumberRow, Row, Section, SwitchRow, T, TextRow, TopBar, s, useAsk } from '../ui';
import { Fields } from './Details';
import { MediaSection } from './Photos';
import { Picker } from './Picker';

type Props = NativeStackScreenProps<Routes, 'Edit'>;
export function EditScreen(props: Props) {
  return <AskProvider><Loader {...props} /></AskProvider>;
}

/** `pick` opens the procedure list first, with the default procedures already ticked. */
type Start = { value: Case; isNew: boolean; added: string[]; removed: string[]; pick?: boolean };
function Loader(props: Props) {
  const { cases, settings } = useLogbook();
  const t = useTheme();
  const { id, copyOf, resume } = props.route.params ?? {};
  const [start, setStart] = useState<Start | null>(() => {
    if (resume) return null;
    if (id) { const c = cases.find((x) => x.id === id); return c ? { value: c, isNew: false, added: [], removed: [] } : null; }
    const fresh = newCase(settings, settings.procedures);
    const src = copyOf ? cases.find((x) => x.id === copyOf) : null;
    if (!src) return { value: fresh, isNew: true, added: [], removed: [], pick: true };
    return { value: { ...fresh, ...defaultsFor(settings, src.procedures), hospital: src.hospital, supervisor: src.supervisor, supervision: src.supervision, role: src.role, procedures: src.procedures, access: src.access, sheath: src.sheath, closure: src.closure, lesions: isPci(src) ? [usualLesion(settings, src.procedures)] : [] }, isNew: true, added: [], removed: [] };
  });
  useEffect(() => {
    if (resume) store.loadDraft().then((d) => (d ? setStart({ ...d, value: normaliseCase(d.value) }) : props.navigation.goBack())).catch(() => props.navigation.goBack());
  }, []);
  if (!start) return <View style={{ flex: 1, backgroundColor: t.bg, alignItems: 'center', justifyContent: 'center' }}><ActivityIndicator color={t.accent} /></View>;
  return <Form {...props} start={start} />;
}

function Form({ navigation, start }: Props & { start: Start }) {
  const { cases, confirmed, settings } = useLogbook();
  const t = useTheme();
  const ask = useAsk();
  const inset = useSafeAreaInsets();
  const [c, setCase] = useState(start.value);
  const [added, setAdded] = useState(start.added);
  const [removed, setRemoved] = useState(start.removed);
  const [picking, setPicking] = useState(!!start.pick || !start.value.procedures.length);
  const [first, setFirst] = useState(picking);
  const [vessel, setVessel] = useState<VesselId | null>(null);
  const [later, setLater] = useState(false);
  const [busy, setBusy] = useState<'save' | 'photo' | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [touched, setTouched] = useState(start.added.length + start.removed.length > 0);
  const scroll = useRef<ScrollViewInstance>(null);
  const closed = useRef(false);

  const set = (patch: Partial<Case>) => { setTouched(true); setCase((old) => ({ ...old, ...patch })); };
  const setHaemo = (patch: Partial<Case['haemo']>) => { setTouched(true); setCase((old) => ({ ...old, haemo: { ...old.haemo, ...patch } })); };
  const setLesion = (id: string, patch: Partial<Lesion>) => { setTouched(true); setCase((old) => ({ ...old, lesions: old.lesions.map((l) => (l.id === id ? { ...l, ...patch } : l)) })); };
  const setMeasure = (id: string, patch: Partial<Measurement>) => { setTouched(true); setCase((old) => ({ ...old, measurements: old.measurements.map((m) => (m.id === id ? { ...m, ...patch } : m)) })); };

  useEffect(() => {
    if (!touched) return;
    const timer = setTimeout(() => { if (!closed.current) store.saveDraft({ value: c, isNew: start.isNew, added, removed }).catch(() => {}); }, 500);
    return () => clearTimeout(timer);
  }, [c, added, removed, touched]);

  const leave = async (deletePhotos: string[]) => {
    closed.current = true;
    await store.saveDraft(null).catch(() => {});
    await Promise.all(deletePhotos.map((r) => store.deletePhoto(r).catch(() => {})));
    navigation.goBack();
  };
  const cancel = () => {
    if (!touched) return void leave([]);
    ask({ title: start.isNew ? 'Discard this case?' : 'Discard your changes?', message: 'What you entered here will be lost.', cancel: 'Keep editing', options: [{ label: 'Discard', danger: true, run: () => void leave(added) }] });
  };
  const pickProcedures = (chosen: string[]) => {
    const procedures = inCatalogueOrder(chosen); // catalogue order, so angiography reads before PCI
    const pci = procedures.includes('pci') || procedures.includes('ppci');
    const blank = () => (start.isNew ? usualLesion(settings, procedures) : emptyLesion());
    const lesions = pci && !c.lesions.length ? [blank()] : c.lesions;
    // While a new case is being set up nobody has chosen these yet, so they follow the procedures and the defaults.
    if (first) return set({ procedures, lesions: pci ? [blank()] : [], ...defaultsFor(settings, procedures) });
    // later on only a newly added procedure brings its own usual choices
    const usual = start.isNew ? defaultsFor(settings, procedures).details : {};
    set({ procedures, lesions, details: { ...usual, ...c.details }, indication: procedures.includes('ppci') && !c.indication ? 'STEMI' : c.indication, urgency: procedures.includes('ppci') && !c.urgency ? 'Emergency' : c.urgency });
  };
  const problems = (): string[] => {
    const bad: string[] = [];
    if (outOfRange('age', c.age)) bad.push('age');
    if (outOfRange('ef', c.ef)) bad.push('ejection fraction');
    if (outOfRange('lvedp', c.lvedp)) bad.push('LVEDP');
    if (outOfRange('contrast', c.contrast)) bad.push('contrast');
    if (outOfRange('fluoro', c.fluoro)) bad.push('fluoroscopy time');
    if (outOfRange('airKerma', c.airKerma)) bad.push('air kerma');
    if (outOfRange('dap', c.dap)) bad.push('dose area product');
    if (outOfRange('doorToWire', c.doorToWire)) bad.push('door to wire time');
    if (c.lesions.some((l) => outOfRange('stenosis', l.stenosis) || outOfRange('diameter', l.diameter) || outOfRange('length', l.length) || outOfRange('stents', l.stents))) bad.push('a lesion measurement');
    if (c.measurements.some((m) => outOfRange('index', m.value))) bad.push('a physiology value');
    bad.push(...oddDetails(c));
    const h = c.haemo;
    if ([h.ra, h.paSys, h.paDia, h.paMean, h.wedge].some((v) => outOfRange('pressure', v)) || outOfRange('output', h.output)) bad.push('a pressure or cardiac output');
    return bad;
  };
  const write = async () => {
    setBusy('save'); setError(null);
    try {
      // Until the whole logbook has arrived the next number is not known; the case is then numbered at its next save.
      await store.saveCase({ ...(confirmed ? withNumber(c, cases) : c), incomplete: c.incomplete && later, updatedAt: new Date().toISOString() });
      await leave(removed);
    } catch (e) { setError(messageOf(e)); setBusy(null); scroll.current?.scrollTo({ y: 0, animated: true }); }
  };
  const save = () => {
    const bad = problems();
    if (!bad.length) return void write();
    ask({ title: 'Check these values', message: `Unusual: ${bad.join(', ')}.`, cancel: 'Go back and fix', options: [{ label: 'Save anyway', run: () => void write() }] });
  };
  const addPhoto = async (source: PhotoSource) => {
    setBusy('photo'); setError(null);
    try {
      const refs = await store.addPhotos(source);
      if (refs.length) { setAdded((a) => [...a, ...refs]); setTouched(true); setCase((old) => ({ ...old, photos: [...old.photos, ...refs] })); }
    } catch (e) { setError(messageOf(e)); scroll.current?.scrollTo({ y: 0, animated: true }); }
    setBusy(null);
  };
  const removePhoto = (ref: string) => ask({
    title: `Remove this ${isVideo(ref) ? 'video' : 'photo'}?`, options: [{ label: 'Remove', danger: true, run: () => { setRemoved((r) => [...r, ref]); set({ photos: c.photos.filter((x) => x !== ref) }); } }],
  });

  if (picking) return <Picker first={first} value={c.procedures} onChange={pickProcedures} onCancel={first ? cancel : undefined} onDone={() => { setPicking(false); setFirst(false); }} />;

  const has = (...ids: string[]) => ids.some((x) => c.procedures.includes(x));
  const pci = isPci(c);
  const grafts = has('graft') || GRAFT_VESSELS.some((g) => c.findings[g.id] != null);
  const vessels = grafts ? ALL_VESSELS : NATIVE_VESSELS;
  const summary = diseaseSummary(c);
  const sites = accessFor(c.procedures, c.access);
  const resistance = pvr(c.haemo);

  return (
    <KeyboardAvoidingView style={{ flex: 1, backgroundColor: t.bg }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <TopBar sheet title={start.isNew ? 'New case' : 'Edit case'} left={<Button label="Cancel" onPress={cancel} />} right={<Button label="Save" busy={busy === 'save'} disabled={busy === 'photo'} onPress={save} />} />
      <ScrollView ref={scroll} contentContainerStyle={{ paddingBottom: inset.bottom + 40, width: '100%', maxWidth: 720, alignSelf: 'center' }} keyboardShouldPersistTaps="handled" keyboardDismissMode="interactive">
        {error ? <Banner>{error}</Banner> : null}

        {c.incomplete ? (
          <Section note={later ? 'Saving keeps this case on your To complete list.' : 'Saving marks this case as complete.'}>
            <SwitchRow label="Finish the rest later" value={later} onChange={setLater} />
          </Section>
        ) : null}

        <MediaSection photos={c.photos} busy={busy != null} adding={busy === 'photo'} add={(source) => void addPhoto(source)} onRemove={removePhoto} />

        <Section title="Procedures">
          {c.procedures.map((x) => <View key={x}><Row label={procedureName(x)} /><Divider /></View>)}
          <Button label="Change procedures" onPress={() => setPicking(true)} />
        </Section>

        {c.procedures.filter((x) => fieldsOf(x).length || needsDevice(x)).map((x) => (
          <Section key={x} title={procedureName(x)}>
            <Fields fields={fieldsOf(x)} value={c.details[x] ?? {}} onChange={(v) => set({ details: { ...c.details, [x]: v } })} />
            {needsDevice(x) ? <>{fieldsOf(x).length ? <Divider /> : null}<TextRow multiline label="Device and notes" value={c.devices[x] ?? ''} onChange={(v) => set({ devices: { ...c.devices, [x]: v } })} /></> : null}
          </Section>
        ))}

        <Section title="Registration" note={`${c.autoRef ? 'Numbered in the order you add cases.' : 'Leave the number empty and the app gives the next one.'} A file code can identify a patient, so follow your hospital's rules. It is also in backups and exports.`}>
          <DateRow label="Date" value={c.date} onChange={(date) => set({ date })} />
          <Divider />
          <TextRow label="Case number" value={c.ref} onChange={(ref) => set({ ref, autoRef: false })} placeholder={confirmed ? `${withNumber({ ...c, ref: '' }, cases).ref} (automatic)` : 'Automatic'} />
          <Divider />
          <TextRow label="File code" value={c.fileCode} onChange={(fileCode) => set({ fileCode })} placeholder="Optional" />
          <Divider />
          <TextRow label="Hospital" value={c.hospital} onChange={(hospital) => set({ hospital })} placeholder="Name" />
          <Divider />
          <NumberRow label="Age" unit="years" whole limit="age" value={c.age} onChange={(age) => set({ age })} />
          <Divider />
          <Choice label="Sex" options={SEXES} value={c.sex} onChange={(sex) => set({ sex })} />
        </Section>

        <Section title="Your role">
          <Choice label="Role" options={ROLES} value={c.role} onChange={(role) => { if (role) set({ role }); }} />
          <Divider />
          <Choice label="Supervision" options={SUPERVISION} value={c.supervision} onChange={(supervision) => set({ supervision })} />
          <Divider />
          <TextRow label="Supervisor" value={c.supervisor} onChange={(supervisor) => set({ supervisor })} placeholder="Name" />
        </Section>

        <Section title="Presentation">
          <Choice label="Indication" options={indicationsFor(c.procedures, c.indication)} value={c.indication} onChange={(indication) => set({ indication })} />
          <Divider />
          <Choice label="Urgency" options={URGENCY} value={c.urgency} onChange={(urgency) => set({ urgency })} />
          <Divider />
          <SwitchRow label="Haemodynamically unstable" value={c.unstable} onChange={(unstable) => set({ unstable })} />
          {has('ppci') ? <><Divider /><NumberRow label="Door to wire" unit="min" whole limit="doorToWire" value={c.doorToWire} onChange={(doorToWire) => set({ doorToWire })} /></> : null}
        </Section>

        {sites.length || c.sheath || c.closure ? (
          <Section title="Access">
            <MultiChoice label="Access site" options={sites} value={c.access} onChange={(access) => set({ access, closure: start.isNew ? closureFor(defaultsFor(settings, c.procedures).closure, c.closure, access) : c.closure })} />
            <Divider />
            <Choice label="Largest sheath" options={SHEATHS} value={c.sheath} onChange={(sheath) => set({ sheath })} />
            <Divider />
            <Choice label="Closure" options={CLOSURE} value={c.closure} onChange={(closure) => set({ closure })} />
          </Section>
        ) : null}

        {isAngio(c) || pci ? (
          <Section title="Coronary findings" note="Tap a vessel, then its worst narrowing. Vessel disease is counted from 70%, left main from 50%.">
            <View style={{ padding: 12, paddingBottom: 0 }}>
              <CoronaryMap findings={c.findings} selected={vessel} onSelect={setVessel} />
            </View>
            {summary ? <T kind="headline" style={{ textAlign: 'center', paddingHorizontal: 16, paddingTop: 4 }}>{summary}</T> : null}
            <View style={s.choice}>
              <T kind="sub" color={t.second}>Vessel</T>
              <View style={s.chips}>
                {vessels.map((v) => <Chip key={v.id} role="radio" label={v.name} on={vessel === v.id} dot={c.findings[v.id] == null ? undefined : t.severity[c.findings[v.id]!]} onPress={() => setVessel(vessel === v.id ? null : v.id)} />)}
              </View>
            </View>
            {vessel ? (
              <View style={{ backgroundColor: t.tint }}>
                <Choice label={`${vesselName(vessel)} narrowing`} options={SEVERITY} value={c.findings[vessel] == null ? null : SEVERITY[c.findings[vessel]!]}
                  onChange={(v) => { const f = { ...c.findings }; if (v == null) delete f[vessel]; else f[vessel] = SEVERITY.indexOf(v) as Severity; set({ findings: f }); }} />
              </View>
            ) : null}
            <Button label="Mark the remaining vessels normal" onPress={() => { const f = { ...c.findings }; vessels.forEach((v) => { f[v.id] ??= 0; }); set({ findings: f }); }} />
            <Divider />
            <Choice label="Dominance" options={DOMINANCE} value={c.dominance} onChange={(dominance) => set({ dominance })} />
          </Section>
        ) : null}

        {isAngio(c) || has('lhc', 'lvgram') || pci ? (
          <Section title="Left ventricle">
            <NumberRow label="Ejection fraction" unit="%" whole limit="ef" value={c.ef} onChange={(ef) => set({ ef })} />
            <Divider />
            <NumberRow label="LVEDP" unit="mmHg" whole limit="lvedp" value={c.lvedp} onChange={(lvedp) => set({ lvedp })} />
          </Section>
        ) : null}

        {has('ffr', 'imr') ? (
          <Section title="Physiology">
            {c.measurements.map((m, i) => (
              <View key={m.id}>
                <Choice label={`Measurement ${i + 1}: vessel`} options={vessels.map((v) => v.name)} value={m.vessel ? vesselName(m.vessel) : null} onChange={(v) => setMeasure(m.id, { vessel: vessels.find((x) => x.name === v)?.id ?? null })} />
                <Choice label="Test" options={PRESSURE_TESTS} value={m.test} onChange={(v) => { if (v) setMeasure(m.id, { test: v }); }} />
                <NumberRow label="Value" limit="index" value={m.value} onChange={(value) => setMeasure(m.id, { value })} />
                <Button kind="danger" label="Remove measurement" onPress={() => set({ measurements: c.measurements.filter((x) => x.id !== m.id) })} />
                <Divider />
              </View>
            ))}
            <Button icon="plus" label="Add measurement" onPress={() => set({ measurements: [...c.measurements, { id: newId(), vessel: vessel, test: c.measurements.at(-1)?.test ?? 'FFR', value: null }] })} />
          </Section>
        ) : null}

        {has('rhc') ? (
          <Section title="Right heart pressures" note={resistance != null ? `Pulmonary vascular resistance ${resistance} Wood units, from mean pressure ${meanPA(c.haemo)} mmHg.` : 'Resistance is worked out from mean pulmonary pressure, wedge and cardiac output.'}>
            {([['ra', 'Right atrium, mean'], ['paSys', 'Pulmonary systolic'], ['paDia', 'Pulmonary diastolic'], ['paMean', 'Pulmonary mean'], ['wedge', 'Wedge, mean']] as const).map(([k, name]) => (
              <View key={k}><NumberRow label={name} unit="mmHg" whole limit="pressure" value={c.haemo[k]} onChange={(v) => setHaemo({ [k]: v })} /><Divider /></View>
            ))}
            <NumberRow label="Cardiac output" unit="L/min" limit="output" value={c.haemo.output} onChange={(output) => setHaemo({ output })} />
          </Section>
        ) : null}

        {pci ? (
          <>
            {c.lesions.map((l, i) => (
              <Section key={l.id} title={c.lesions.length > 1 ? `Treated lesion ${i + 1}` : 'Treated lesion'}
                action={c.lesions.length > 1 ? <Button kind="danger" label="Remove" onPress={() => ask({ title: `Remove lesion ${i + 1}?`, options: [{ label: 'Remove lesion', danger: true, run: () => set({ lesions: c.lesions.filter((x) => x.id !== l.id) }) }] })} /> : null}>
                <Choice label="Vessel" options={ALL_VESSELS.map((v) => v.name)} value={l.vessel ? vesselName(l.vessel) : null} onChange={(v) => setLesion(l.id, { vessel: ALL_VESSELS.find((x) => x.name === v)?.id ?? null })} />
                <Divider />
                <NumberRow label="Stenosis" unit="%" whole limit="stenosis" value={l.stenosis} onChange={(stenosis) => setLesion(l.id, { stenosis })} />
                <Divider />
                <MultiChoice label="Lesion features" options={LESION_FEATURES} value={l.features} onChange={(features) => setLesion(l.id, { features })} />
                <Choice label="ACC/AHA type" options={LESION_TYPES} value={l.type} onChange={(type) => setLesion(l.id, { type })} />
                <Divider />
                <Choice label="Treatment" options={TREATMENTS} value={l.treatment} onChange={(treatment) => setLesion(l.id, { treatment })} />
                {l.treatment && /stent/i.test(l.treatment) ? <NumberRow label="Number of stents" whole limit="stents" value={l.stents} onChange={(stents) => setLesion(l.id, { stents })} /> : null}
                <Divider />
                <NumberRow label="Largest diameter" unit="mm" limit="diameter" value={l.diameter} onChange={(diameter) => setLesion(l.id, { diameter })} />
                <Divider />
                <NumberRow label="Total length" unit="mm" whole limit="length" value={l.length} onChange={(length) => setLesion(l.id, { length })} />
                <Divider />
                <MultiChoice label="Technique and guidance" options={ADJUNCTS} value={l.adjuncts} onChange={(adjuncts) => setLesion(l.id, { adjuncts })} />
                <Divider />
                <Choice label="TIMI flow before" options={TIMI} value={l.timiPre} onChange={(timiPre) => setLesion(l.id, { timiPre })} />
                <Choice label="TIMI flow after" options={TIMI} value={l.timiPost} onChange={(timiPost) => setLesion(l.id, { timiPost })} />
                <Choice label="Result" options={['Successful', 'Not successful']} value={l.success == null ? null : l.success ? 'Successful' : 'Not successful'} onChange={(v) => setLesion(l.id, { success: v == null ? null : v === 'Successful' })} />
              </Section>
            ))}
            <View style={{ marginHorizontal: 16, marginTop: 12 }}><Button kind="tinted" icon="plus" label="Add another lesion" onPress={() => set({ lesions: [...c.lesions, start.isNew ? usualLesion(settings, c.procedures) : emptyLesion()] })} /></View>
          </>
        ) : null}

        <Section title="Contrast and radiation">
          <NumberRow label="Contrast" unit="ml" whole limit="contrast" value={c.contrast} onChange={(contrast) => set({ contrast })} />
          <Divider />
          <NumberRow label="Fluoroscopy" unit="min" limit="fluoro" value={c.fluoro} onChange={(fluoro) => set({ fluoro })} />
          <Divider />
          <NumberRow label="Air kerma" unit="mGy" limit="airKerma" value={c.airKerma} onChange={(airKerma) => set({ airKerma })} />
          <Divider />
          <NumberRow label="Dose area product" unit="Gy·cm²" limit="dap" value={c.dap} onChange={(dap) => set({ dap })} />
        </Section>

        <Section title="Complications">
          <SwitchRow label="No complications" value={c.noComplications} onChange={(v) => set({ noComplications: v, complications: v ? [] : c.complications })} />
          {!c.noComplications ? <><Divider /><MultiChoice label="What happened" options={complicationsFor(c.procedures, c.complications)} value={c.complications} onChange={(complications) => set({ complications })} /></> : null}
        </Section>


        <Section title="Notes">
          <TextRow multiline label="Strategy and other notes" value={c.notes} onChange={(notes) => set({ notes })} />
          <Divider />
          <TextRow multiline label="Learning points" value={c.learning} onChange={(learning) => set({ learning })} />
          <Divider />
          <SwitchRow label="Star this case" sub="To find it again, for example to present it" value={c.starred} onChange={(starred) => set({ starred })} />
        </Section>

        <View style={{ margin: 16, marginTop: 28 }}><Button kind="filled" label="Save case" busy={busy === 'save'} disabled={busy === 'photo'} onPress={save} /></View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}
