import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import { useEffect, useRef, useState } from 'react';
import { ActivityIndicator, ScrollView, View, type ScrollViewInstance } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { DateRow } from '../DateRow';
import { messageOf, useLogbook } from '../logbook';
import { accessFor, closureFor, defaultsFor, detailLines, isVideo, NATIVE_VESSELS, ROLES, inCatalogueOrder, isPci, lesionLine, newCase, usualLesion, nextNumber, procedureName, quickProcedures, vesselName, withNumber, type Case } from '../model';
import type { Routes } from '../nav';
import { store } from '../platform/store';
import type { PhotoSource } from '../platform/types';
import { useTheme } from '../theme';
import { AskProvider, Banner, Button, Chip, Choice, Divider, MultiChoice, Section, SwitchRow, T, TextRow, TopBar, s, useAsk } from '../ui';
import { MediaSection } from './Photos';
import { Picker } from './Picker';

const ACCESS_SHORT = ['Right radial', 'Left radial', 'Right femoral artery', 'Left femoral artery', 'Femoral vein', 'Jugular vein', 'Subclavian or axillary'];

export function QuickScreen(props: NativeStackScreenProps<Routes, 'Quick'>) {
  return <AskProvider><Quick {...props} /></AskProvider>;
}

/** The essentials on one screen. The case is saved as incomplete and waits under "To complete". */
function Quick({ navigation }: NativeStackScreenProps<Routes, 'Quick'>) {
  const t = useTheme();
  const ask = useAsk();
  const inset = useSafeAreaInsets();
  const { cases: listed, confirmed, settings } = useLogbook();
  /** Cases saved here a moment ago may not be back in the list yet, and must not give their number twice. */
  const justSaved = useRef<Case[]>([]);
  const cases = [...listed, ...justSaved.current.filter((x) => !listed.some((y) => y.id === x.id))];
  const [choices] = useState(() => quickProcedures(cases));
  const [c, setCase] = useState<Case>(() => ({ ...newCase(settings, settings.procedures), incomplete: true }));
  const [picking, setPicking] = useState(false);
  const [touched, setTouched] = useState(false);
  const [busy, setBusy] = useState<'save' | 'photo' | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [saved, setSaved] = useState(0);
  const scroll = useRef<ScrollViewInstance>(null);
  /** An unfinished full case may already hold the single draft place: it is never overwritten. */
  const ownsDraft = useRef(false);
  const closed = useRef(false);
  /** Role and access follow the procedure until the person picks one. A picked one carries over to the next case. */
  const own = useRef<Partial<Pick<Case, 'role' | 'access'>>>({});
  const carried = useRef<Partial<Pick<Case, 'role' | 'access'>>>({});
  /** With default procedures the next case can be saved at once: a double tap must not save it. */
  const savedAt = useRef(0);
  useEffect(() => { store.loadDraft().then((d) => { ownsDraft.current = !d; }).catch(() => {}); }, []);
  useEffect(() => {
    if (!touched) return;
    const timer = setTimeout(() => { if (ownsDraft.current && !closed.current) store.saveDraft({ value: c, isNew: true, added: c.photos, removed: [] }).catch(() => {}); }, 500);
    return () => clearTimeout(timer);
  }, [c, touched]);

  const set = (patch: Partial<Case>) => { setTouched(true); setCase((old) => ({ ...old, ...patch })); };
  const starting = (procedures: string[]) => {
    const { access = [], ...rest } = carried.current;
    const fits = access.filter((a) => accessFor(procedures).includes(a)); // a radial access is not carried into a pericardiocentesis
    return { ...defaultsFor(settings, procedures), ...rest, ...(fits.length ? { access: fits } : {}), ...own.current };
  };
  const setProcedures = (chosen: string[]) => { const procedures = inCatalogueOrder(chosen); set({ procedures, ...starting(procedures) }); };
  const clearDraft = async () => { if (ownsDraft.current) await store.saveDraft(null).catch(() => {}); };
  const cancel = () => {
    const leave = async () => {
      closed.current = true;
      await clearDraft();
      await Promise.all(c.photos.map((r) => store.deletePhoto(r).catch(() => {})));
      navigation.goBack();
    };
    if (!touched) return void leave();
    ask({ title: 'Discard this case?', message: 'What you entered here will be lost.', cancel: 'Keep editing', options: [{ label: 'Discard', danger: true, run: () => void leave() }] });
  };
  const closure = closureFor(defaultsFor(settings, c.procedures).closure, c.closure, c.access);
  const save = async (another: boolean) => {
    if (!touched && Date.now() - savedAt.current < 900) return;
    setBusy('save'); setError(null);
    closed.current = true;
    try {
      const record: Case = {
        ...(confirmed ? withNumber(c, cases) : c), updatedAt: new Date().toISOString(), closure,
        lesions: isPci(c) ? (c.lesions.length ? c.lesions : [usualLesion(settings, c.procedures)]) : [],
      };
      await store.saveCase(record);
      justSaved.current.push(record);
      await clearDraft();
      if (!another) return navigation.goBack();
      carried.current = { ...carried.current, ...own.current };
      own.current = {};
      savedAt.current = Date.now();
      setCase({ ...newCase(settings, settings.procedures), incomplete: true, date: c.date, ...starting(settings.procedures) });
      setTouched(false); setSaved((n) => n + 1);
      scroll.current?.scrollTo({ y: 0, animated: true });
    } catch (e) { setError(messageOf(e)); scroll.current?.scrollTo({ y: 0, animated: true }); }
    closed.current = false; setBusy(null);
  };
  const addPhoto = async (source: PhotoSource) => {
    setBusy('photo'); setError(null);
    try {
      const refs = await store.addPhotos(source);
      if (refs.length) { setTouched(true); setCase((old) => ({ ...old, photos: [...old.photos, ...refs] })); }
    } catch (e) { setError(messageOf(e)); scroll.current?.scrollTo({ y: 0, animated: true }); }
    setBusy(null);
  };
  const removePhoto = (ref: string) => ask({ title: `Remove this ${isVideo(ref) ? 'video' : 'photo'}?`, options: [{ label: 'Remove', danger: true, run: () => { set({ photos: c.photos.filter((x) => x !== ref) }); store.deletePhoto(ref).catch(() => {}); } }] });

  if (picking) return <Picker first={false} value={c.procedures} onChange={setProcedures} onDone={() => setPicking(false)} />;
  const shown = inCatalogueOrder([...choices, ...settings.procedures, ...c.procedures]);
  const lesion = isPci(c) ? lesionLine(c.lesions[0] ?? usualLesion(settings, c.procedures)) : '';
  const also = [c.hospital, c.sex, c.dominance && `${c.dominance.toLowerCase()} dominance`, lesion && `lesion ${lesion}`, c.supervision, c.supervisor && `supervisor ${c.supervisor}`, c.indication, c.urgency, c.sheath && `${c.sheath} sheath`, closure, ...c.procedures.flatMap((x) => detailLines(c, x).map(([k, v]) => `${k.toLowerCase()} ${v}`))].filter(Boolean).join(', ');
  const usual = accessFor(c.procedures);
  const few = usual.filter((a) => ACCESS_SHORT.includes(a));
  const sites = usual.filter((a) => (few.length ? few : usual).includes(a) || c.access.includes(a)).concat(c.access.filter((a) => !usual.includes(a)));
  const vessels = c.lesions.map((l) => (l.vessel ? vesselName(l.vessel) : ''));
  return (
    <View style={{ flex: 1, backgroundColor: t.bg }}>
      <TopBar sheet title="Quick add" left={<Button label={saved && !touched ? 'Done' : 'Cancel'} onPress={cancel} />} />
      <ScrollView ref={scroll} contentContainerStyle={{ paddingBottom: 24, width: '100%', maxWidth: 720, alignSelf: 'center' }} keyboardShouldPersistTaps="handled" keyboardDismissMode="on-drag">
        {error ? <Banner>{error}</Banner> : null}
        {saved ? <View accessibilityRole="alert" style={{ backgroundColor: t.tint, borderRadius: 12, padding: 12, marginHorizontal: 16, marginTop: 14 }}><T kind="sub">{saved === 1 ? '1 case saved. Add the next one.' : `${saved} cases saved. Add the next one.`}</T></View> : null}
        <MediaSection photos={c.photos} busy={busy != null} adding={busy === 'photo'} add={(source) => void addPhoto(source)} onRemove={removePhoto} />
        <View>
          <Section title="Procedure">
            <View style={[s.chips, { padding: 14, paddingBottom: 4 }]}>
              {shown.map((x) => { const on = c.procedures.includes(x); return <Chip key={x} role="checkbox" label={procedureName(x)} on={on} onPress={() => setProcedures(on ? c.procedures.filter((y) => y !== x) : [...c.procedures, x])} />; })}
            </View>
            <Button label="All procedures" onPress={() => setPicking(true)} />
            {isPci(c) ? <><Divider /><MultiChoice label="Treated vessel" options={NATIVE_VESSELS.map((v) => v.name)} value={vessels}
              onChange={(names) => set({ lesions: NATIVE_VESSELS.filter((v) => names.includes(v.name)).map((v) => c.lesions.find((l) => l.vessel === v.id) ?? { ...usualLesion(settings, c.procedures), vessel: v.id }) })} /></> : null}
          </Section>
        </View>
        <Section note={also ? `Also saved with this case: ${also}.` : undefined}>
          <DateRow label="Date" value={c.date} onChange={(date) => set({ date })} />
          <Divider />
          <TextRow label="Case number" value={c.ref} onChange={(ref) => set({ ref })} placeholder={confirmed ? `${nextNumber(cases)} (automatic)` : 'Automatic'} />
          <Divider />
          <TextRow label="File code" value={c.fileCode} onChange={(fileCode) => set({ fileCode })} placeholder="Optional" />
          <Divider />
          <Choice label="Your role" options={ROLES} value={c.role} onChange={(role) => { if (role) { own.current.role = role; set({ role }); } }} />
          <Divider />
          {sites.length ? <><MultiChoice label="Access" options={sites} value={c.access} onChange={(access) => { own.current.access = access; set({ access }); }} />
          <Divider /></> : null}
          <SwitchRow label="No complications" value={c.noComplications} onChange={(noComplications) => set({ noComplications })} />
        </Section>
      </ScrollView>
      <View style={{ padding: 12, paddingHorizontal: 16, paddingBottom: Math.max(12, inset.bottom), backgroundColor: t.card, borderTopWidth: 1, borderColor: t.line }}>
        <View style={{ flexDirection: 'row', gap: 10, width: '100%', maxWidth: 688, alignSelf: 'center' }}>
          <View style={{ flex: 1 }}><Button kind="tinted" label="Save, add next" disabled={!c.procedures.length || busy != null} onPress={() => void save(true)} /></View>
          <View style={{ flex: 1 }}><Button kind="filled" label="Save" busy={busy === 'save'} disabled={!c.procedures.length || busy === 'photo'} onPress={() => void save(false)} /></View>
        </View>
      </View>
    </View>
  );
}
