import { useState } from 'react';
import { Modal, ScrollView, View } from 'react-native';
import { usualFields } from '../details.ts';
import { ACCESS, ADJUNCTS, CLOSURE, DOMINANCE, INDICATIONS, LESION_FEATURES, LESION_TYPES, SEXES, TIMI, TREATMENTS, ROLES, SHEATHS, SUPERVISION, URGENCY, accessFor, inCatalogueOrder, indicationsFor, ownDefaults, procedureName, type Settings, type Usual, type UsualLesion } from '../model';
import { useTheme } from '../theme';
import { Banner, Button, Choice, Divider, IconButton, MultiChoice, Row, Section, T, TextRow, TopBar } from '../ui';
import { Fields } from './Details';
import { Picker } from './Picker';

/** The chosen defaults in one line, for the row in Settings. */
export const defaultsLine = (v: Settings) =>
  [...v.procedures.map(procedureName), v.role, v.supervision, v.hospital, v.supervisor, v.indication, v.urgency, ...v.access, v.sheath, v.closure, v.sex, v.dominance && `${v.dominance.toLowerCase()} dominance`].filter(Boolean).join(', ')
  + (ownDefaults(v).length ? `. Also set for ${ownDefaults(v).map(procedureName).join(', ')}.` : '');

/** Every change is saved as it is made, like the rest of Settings. */
export function DefaultsSheet({ value: v, change, error, close }: { value: Settings; change: (patch: Partial<Settings>) => void; error: string | null; close: () => void }) {
  const t = useTheme();
  const [picking, setPicking] = useState<'all' | 'one' | null>(null);
  const [only, setOnly] = useState<string | null>(null);
  const setUsual = (id: string, u: Usual) => {
    const kept = Object.fromEntries(Object.entries(u).filter(([, x]) => x != null && (typeof x !== 'object' || Object.keys(x).length > 0))) as Usual;
    const byProcedure = { ...v.byProcedure };
    if (Object.keys(kept).length) byProcedure[id] = kept; else delete byProcedure[id];
    change({ byProcedure });
  };
  return (
    <Modal visible animationType="slide" presentationStyle="pageSheet" onRequestClose={close}>
      {only ? <OneProcedure id={only} value={v.byProcedure[only] ?? {}} change={(u) => setUsual(only, u)} error={error} back={() => setOnly(null)} />
        : picking === 'one' ? <Picker first={false} optional heading="Set defaults for which procedure?" value={[]} onChange={([id]) => { setPicking(null); setOnly(id); }} onDone={() => setPicking(null)} />
        : picking === 'all' ? <Picker first={false} optional heading="Which procedures should be ticked already?" value={v.procedures} onChange={(x) => change({ procedures: inCatalogueOrder(x) })} onDone={() => setPicking(null)} /> : (
        <View style={{ flex: 1, backgroundColor: t.bg }}>
          <TopBar sheet title="My defaults" left={null} right={<Button label="Done" onPress={close} />} />
          <ScrollView keyboardShouldPersistTaps="handled" keyboardDismissMode="on-drag" contentContainerStyle={{ paddingBottom: 40, width: '100%', maxWidth: 720, alignSelf: 'center' }}>
            {error ? <Banner>{error}</Banner> : null}
            <Section title="For one procedure" note="These win over the choices for all procedures below.">
              {ownDefaults(v).map((x) => <View key={x}><Row label={procedureName(x)} onPress={() => setOnly(x)} /><Divider /></View>)}
              <Button icon="plus" label="Add a procedure" onPress={() => setPicking('one')} />
            </Section>
            <View style={{ paddingHorizontal: 20, paddingTop: 34, gap: 4 }}><T kind="title" header>For all procedures</T><T kind="sub" color={t.second}>Used only where a choice fits the procedure.</T></View>
            <Section title="Already ticked" note="Ticked already in every new case. Choose only what you do almost every time.">
              {v.procedures.map((x) => <View key={x}><Row label={procedureName(x)} /><Divider /></View>)}
              <Button label={v.procedures.length ? 'Change procedures' : 'Choose procedures'} onPress={() => setPicking('all')} />
            </Section>
            <Section title="Your role">
              <Choice label="Role" options={ROLES} value={v.role} onChange={(role) => { if (role) change({ role }); }} />
              <Divider />
              <Choice label="Supervision" options={SUPERVISION} value={v.supervision} onChange={(supervision) => change({ supervision })} />
              <Divider />
              <TextRow label="Supervisor" value={v.supervisor} onChange={(supervisor) => change({ supervisor })} placeholder="Name" />
              <Divider />
              <TextRow label="Hospital" value={v.hospital} onChange={(hospital) => change({ hospital })} placeholder="Name" />
            </Section>
            <Section title="Access" note="Access, sheath and closure are left out where they do not fit the procedure.">
              <MultiChoice label="Access site" options={ACCESS} value={v.access} onChange={(access) => change({ access })} />
              <Divider />
              <Choice label="Largest sheath" options={SHEATHS} value={v.sheath} onChange={(sheath) => change({ sheath })} />
              <Divider />
              <Choice label="Closure" options={CLOSURE} value={v.closure} onChange={(closure) => change({ closure })} />
            </Section>
            <Section title="Presentation" note="Primary PCI is always recorded as STEMI and Emergency. You can change both in the full case.">
              <Choice label="Indication" options={INDICATIONS} value={v.indication} onChange={(indication) => change({ indication })} />
              <Divider />
              <Choice label="Urgency" options={URGENCY} value={v.urgency} onChange={(urgency) => change({ urgency })} />
              <Divider />
              <Choice label="Sex" options={SEXES} value={v.sex} onChange={(sex) => change({ sex })} />
              <Divider />
              <Choice label="Coronary dominance" options={DOMINANCE} value={v.dominance} onChange={(dominance) => change({ dominance })} />
            </Section>
            <T kind="foot" color={t.second} style={{ marginHorizontal: 16, marginTop: 26 }}>Measurements, coronary findings and complications belong to one patient, so they are not filled in for you. The choices for each procedure, such as valve type or stent treatment, are under “For one procedure”.</T>
          </ScrollView>
        </View>
      )}
    </Modal>
  );
}

/** What is left empty here follows the general choices. */
function OneProcedure({ id, value: u, change, error, back }: { id: string; value: Usual; change: (u: Usual) => void; error: string | null; back: () => void }) {
  const t = useTheme();
  const set = (patch: Usual) => change({ ...u, ...patch });
  const l = u.lesion ?? {};
  const setLesion = (patch: UsualLesion) => set({ lesion: Object.fromEntries(Object.entries({ ...l, ...patch }).filter(([, x]) => x != null && !(Array.isArray(x) && !x.length))) as UsualLesion });
  const fields = usualFields(id);
  const sites = accessFor([id]);
  const reasons = indicationsFor([id]);
  return (
    <View style={{ flex: 1, backgroundColor: t.bg }}>
      <TopBar sheet title="Defaults" left={<IconButton name="back" label="Back" onPress={back} />} />
      <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={{ paddingBottom: 40, width: '100%', maxWidth: 720, alignSelf: 'center' }}>
        {error ? <Banner>{error}</Banner> : null}
        <View style={{ paddingHorizontal: 20, paddingTop: 20, gap: 4 }}><T kind="title" header>{procedureName(id)}</T><T kind="sub" color={t.second}>Choose only what you want. Anything left empty follows your choices for all procedures. Check every filled-in result before you save a case.</T></View>
        {fields.length ? <Section title="Procedure"><Fields fields={fields} value={u.details ?? {}} onChange={(details) => set({ details })} /></Section> : null}
        {id === 'pci' || id === 'ppci' ? (
          <Section title="Treated lesion" note="Every new lesion starts with these.">
            <MultiChoice label="Lesion features" options={LESION_FEATURES} value={l.features ?? []} onChange={(features) => setLesion({ features })} />
            <Divider />
            <Choice label="ACC/AHA type" options={LESION_TYPES} value={l.type ?? null} onChange={(type) => setLesion({ type })} />
            <Divider />
            <Choice label="Treatment" options={TREATMENTS} value={l.treatment ?? null} onChange={(treatment) => setLesion({ treatment })} />
            <Divider />
            <MultiChoice label="Technique and guidance" options={ADJUNCTS} value={l.adjuncts ?? []} onChange={(adjuncts) => setLesion({ adjuncts })} />
            <Divider />
            <Choice label="TIMI flow before" options={TIMI} value={l.timiPre ?? null} onChange={(timiPre) => setLesion({ timiPre })} />
            <Choice label="TIMI flow after" options={TIMI} value={l.timiPost ?? null} onChange={(timiPost) => setLesion({ timiPost })} />
            <Choice label="Result" options={['Successful', 'Not successful']} value={l.success == null ? null : l.success ? 'Successful' : 'Not successful'} onChange={(x) => setLesion({ success: x == null ? null : x === 'Successful' })} />
          </Section>
        ) : null}
        <Section title="Your role">
          <Choice label="Role" options={ROLES} value={u.role ?? null} onChange={(x) => set({ role: x ?? undefined })} />
          <Divider />
          <Choice label="Supervision" options={SUPERVISION} value={u.supervision ?? null} onChange={(supervision) => set({ supervision })} />
        </Section>
        {sites.length ? (
          <Section title="Access">
            <MultiChoice label="Access site" options={sites} value={u.access ?? []} onChange={(access) => set({ access })} />
            <Divider />
            <Choice label="Largest sheath" options={SHEATHS} value={u.sheath ?? null} onChange={(sheath) => set({ sheath })} />
            <Divider />
            <Choice label="Closure" options={CLOSURE} value={u.closure ?? null} onChange={(closure) => set({ closure })} />
          </Section>
        ) : null}
        {id === 'ppci' ? null : (
          <Section title="Presentation">
            <Choice label="Indication" options={reasons} value={u.indication ?? null} onChange={(indication) => set({ indication })} />
            <Divider />
            <Choice label="Urgency" options={URGENCY} value={u.urgency ?? null} onChange={(urgency) => set({ urgency })} />
          </Section>
        )}
        <Section title="Patient">
          <Choice label="Sex" options={SEXES} value={u.sex ?? null} onChange={(sex) => set({ sex })} />
          {['cag', 'graft', 'pci', 'ppci'].includes(id) ? <><Divider /><Choice label="Coronary dominance" options={DOMINANCE} value={u.dominance ?? null} onChange={(dominance) => set({ dominance })} /></> : null}
        </Section>
        {Object.keys(u).length ? <View style={{ margin: 16 }}><Button kind="danger" icon="trash" label="Remove these defaults" onPress={() => { change({}); back(); }} /></View> : null}
      </ScrollView>
    </View>
  );
}
