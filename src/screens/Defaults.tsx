import { useState } from 'react';
import { Modal, ScrollView, View } from 'react-native';
import { ACCESS, CLOSURE, INDICATIONS, ROLES, SHEATHS, SUPERVISION, URGENCY, inCatalogueOrder, procedureName, type Settings } from '../model';
import { useTheme } from '../theme';
import { Banner, Button, Choice, Divider, MultiChoice, Row, Section, TextRow, TopBar } from '../ui';
import { Picker } from './Picker';

/** The chosen defaults in one line, for the row in Settings. */
export const defaultsLine = (v: Settings) =>
  [...v.procedures.map(procedureName), v.role, v.supervision, v.hospital, v.supervisor, v.indication, v.urgency, ...v.access, v.sheath, v.closure].filter(Boolean).join(', ');

/** Every change is saved as it is made, like the rest of Settings. */
export function DefaultsSheet({ value: v, change, error, close }: { value: Settings; change: (patch: Partial<Settings>) => void; error: string | null; close: () => void }) {
  const t = useTheme();
  const [picking, setPicking] = useState(false);
  return (
    <Modal visible animationType="slide" presentationStyle="pageSheet" onRequestClose={close}>
      {picking ? <Picker first={false} optional heading="Which procedures should be ticked already?" value={v.procedures} onChange={(x) => change({ procedures: inCatalogueOrder(x) })} onDone={() => setPicking(false)} /> : (
        <View style={{ flex: 1, backgroundColor: t.bg }}>
          <TopBar sheet title="My defaults" left={null} right={<Button label="Done" onPress={close} />} />
          <ScrollView keyboardShouldPersistTaps="handled" keyboardDismissMode="on-drag" contentContainerStyle={{ paddingBottom: 40, width: '100%', maxWidth: 720, alignSelf: 'center' }}>
            {error ? <Banner>{error}</Banner> : null}
            <Section title="Procedures" note="Ticked already in every new case. Choose only what you do almost every time.">
              {v.procedures.map((x) => <View key={x}><Row label={procedureName(x)} /><Divider /></View>)}
              <Button label={v.procedures.length ? 'Change procedures' : 'Choose procedures'} onPress={() => setPicking(true)} />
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
            <Section title="Access" note="A closure that does not fit the access of a case is left out.">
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
            </Section>
          </ScrollView>
        </View>
      )}
    </Modal>
  );
}
