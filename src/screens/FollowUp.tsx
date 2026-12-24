import { useState } from 'react';
import { Modal, ScrollView, View } from 'react-native';
import { DateRow } from '../DateRow';
import { messageOf } from '../logbook';
import { OUTCOMES, STAGES, followUpDate, followUpDue, isoDate, showDate, wantsFollowUp, type Case, type FollowUp, type Stage } from '../model';
import { store } from '../platform/store';
import { useTheme } from '../theme';
import { Banner, Button, Divider, MultiChoice, Row, Section, SwitchRow, TextRow, TopBar } from '../ui';

/** Follow-up on the case page: a reminder switch, and one line for each date. */
export function FollowUpSection({ c }: { c: Case }) {
  const [open, setOpen] = useState<Stage | null>(null);
  const [error, setError] = useState<string | null>(null);
  const on = wantsFollowUp(c);
  const due = followUpDue(c);
  const save = (patch: Partial<FollowUp>) => store.saveCase({ ...c, followUp: { ...c.followUp, ...patch }, updatedAt: new Date().toISOString() });
  return (
    <>
      {error ? <Banner>{error}</Banner> : null}
      <Section title="Follow-up" note={on ? 'The app reminds you on the Cases screen when a date has come.' : undefined}>
        <SwitchRow label="Remind me" value={on} onChange={(v) => { setError(null); save({ on: v }).catch((e) => setError(messageOf(e))); }} />
        {STAGES.filter((s) => on || c.followUp[s.id]).map((s) => {
          const seen = c.followUp[s.id];
          return (
            <View key={s.id}><Divider />
              <Row label={s.name} sub={seen ? `${showDate(seen.date)}${seen.notes ? `. ${seen.notes}` : ''}` : due === s.id ? `Due since ${showDate(followUpDate(c, s.id))}` : `On ${showDate(followUpDate(c, s.id))}`}
                value={seen ? seen.outcomes.join(', ') : 'Record'} onPress={() => setOpen(s.id)} />
            </View>
          );
        })}
      </Section>
      {open ? <Sheet c={c} stage={open} close={() => setOpen(null)} save={save} /> : null}
    </>
  );
}

function Sheet({ c, stage, close, save }: { c: Case; stage: Stage; close: () => void; save: (p: Partial<FollowUp>) => Promise<void> }) {
  const t = useTheme();
  const old = c.followUp[stage];
  const [date, setDate] = useState(old?.date ?? isoDate(new Date()));
  const [outcomes, setOutcomes] = useState(old?.outcomes ?? []);
  const [notes, setNotes] = useState(old?.notes ?? '');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  /** "No events" and "Could not be reached" each stand alone. */
  const pick = (next: string[]) => {
    const added = next.find((x) => !outcomes.includes(x));
    const alone = ['No events', 'Could not be reached'];
    setOutcomes(added && alone.includes(added) ? [added] : OUTCOMES.filter((x) => next.includes(x) && !(added && alone.includes(x))));
  };
  const write = async (value: Case['followUp'][Stage]) => {
    setBusy(true); setError(null);
    try { await save({ [stage]: value }); close(); } catch (e) { setError(messageOf(e)); setBusy(false); }
  };
  return (
    <Modal visible animationType="slide" presentationStyle="pageSheet" onRequestClose={close}>
      <View style={{ flex: 1, backgroundColor: t.bg }}>
        <TopBar sheet title={`Follow-up at ${STAGES.find((s) => s.id === stage)!.name}`} left={<Button label="Cancel" onPress={close} />} right={<Button label="Save" busy={busy} disabled={!outcomes.length} onPress={() => void write({ date, outcomes, notes: notes.trim() })} />} />
        <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={{ paddingBottom: 40, width: '100%', maxWidth: 720, alignSelf: 'center' }}>
          {error ? <Banner>{error}</Banner> : null}
          <Section>
            <DateRow label="Date of contact" value={date} onChange={setDate} />
            <Divider />
            <MultiChoice label="What happened" options={OUTCOMES} value={outcomes} onChange={pick} />
            <Divider />
            <TextRow multiline label="Notes" value={notes} onChange={setNotes} />
          </Section>
          {old ? <View style={{ margin: 16 }}><Button kind="danger" icon="trash" label="Remove this follow-up" busy={busy} onPress={() => void write(null)} /></View> : null}
        </ScrollView>
      </View>
    </Modal>
  );
}
