import { useEffect, useRef, useState } from 'react';
import { Modal, ScrollView, View } from 'react-native';
import { messageOf, useLogbook } from '../logbook';
import { METRICS, latinDigits, PROCEDURES, isoDate, metric, missingNumbers, toCsv, type Goal, type Settings } from '../model';
import { store } from '../platform/store';
import { useTheme } from '../theme';
import { Banner, Button, Divider, Icon, Row, Section, SwitchRow, T, TabPage, TopBar, s, useAsk } from '../ui';
import { TextInput } from 'react-native';
import { UpdateSection } from '../UpdateNotice';
import { BackupSection } from './Backup';
import { DefaultsSheet, defaultsLine } from './Defaults';
import { SearchField } from './Picker';

export function SettingsScreen() {
  const t = useTheme();
  const ask = useAsk();
  const { cases, settings, loading, confirmed } = useLogbook();
  const [numbering, setNumbering] = useState(false);
  const unnumbered = confirmed ? missingNumbers(cases) : new Map<string, string>();
  const [mine, setMine] = useState<Settings>(settings);
  const [error, setError] = useState<string | null>(null);
  const [goal, setGoal] = useState<Goal | 'new' | null>(null);
  const [defaults, setDefaults] = useState(false);
  const [exporting, setExporting] = useState(false);
  const pending = useRef<Settings | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const writing = useRef(false);
  useEffect(() => { if (!pending.current && !writing.current) setMine(settings); }, [settings]);

  /** One write at a time, with a burst of typing joined into one. */
  const flush = async () => {
    if (writing.current || !pending.current) return;
    writing.current = true;
    const next = pending.current; pending.current = null;
    try { await store.saveSettings(next); setError(null); } catch (e) { setError(messageOf(e)); }
    writing.current = false;
    if (pending.current) void flush();
  };
  const change = (patch: Partial<Settings>) => {
    const next = { ...mine, ...patch };
    setMine(next); pending.current = next;
    clearTimeout(timer.current);
    timer.current = setTimeout(() => void flush(), 500);
  };
  const exportCsv = async () => {
    setExporting(true); setError(null);
    try { await store.saveFile(`cath-lab-logbook-${isoDate(new Date())}.csv`, toCsv(cases)); } catch (e) { setError(messageOf(e)); }
    setExporting(false);
  };
  const numberOld = async () => {
    setNumbering(true); setError(null);
    try {
      for (const c of [...cases].reverse()) {
        const ref = unnumbered.get(c.id);
        if (ref) await store.saveCase({ ...c, ref, autoRef: true });
      }
    } catch (e) { setError(messageOf(e)); }
    setNumbering(false);
  };
  const toggleLock = async (lock: boolean) => {
    try { if (await store.unlock()) change({ lock }); } catch (e) { setError(messageOf(e)); }
  };

  if (loading) return <TabPage title="Settings"><View /></TabPage>;
  return (
    <TabPage title="Settings">
      {error ? <Banner>{error}</Banner> : null}
      <Section title="New cases" note="What a new case and Quick add start with. You can still change it in every case.">
        <Row label="My default selections" sub={defaultsLine(mine)} onPress={() => setDefaults(true)} />
      </Section>
      {unnumbered.size || numbering ? (
        <Section title="Case numbers" note="Numbers follow the order in which you added the cases. Codes you typed stay as they are.">
          <Button label={unnumbered.size === 1 ? 'Number 1 older case' : `Number ${unnumbered.size} older cases`} busy={numbering} onPress={() => void numberOld()} />
        </Section>
      ) : null}
      <Section title="Targets" note="Set the numbers your training programme or certification asks for.">
        {mine.goals.map((g) => <View key={g.key}><Row label={metric(g.key).name} sub={g.primaryOnly ? 'As primary operator' : 'Any role'} value={String(g.target)} onPress={() => setGoal(g)} /><Divider /></View>)}
        <Button icon="plus" label="Add target" onPress={() => setGoal('new')} />
      </Section>
      <Section title="Export" note="A spreadsheet file (CSV) with one line per case. It opens in Excel and Numbers. Photos and videos are not included.">
        <Button icon="export" label={cases.length === 1 ? 'Export 1 case' : `Export ${cases.length} cases`} disabled={!cases.length} busy={exporting} onPress={() => ask({ title: 'Export the logbook?', message: 'The file holds case details in readable form. Keep it somewhere safe.', options: [{ label: 'Export', icon: 'export', run: () => void exportCsv() }] })} />
      </Section>
      {store.canBackup && store.persistent ? <BackupSection /> : null}
      <UpdateSection />
      <Section title="Privacy" note={store.persistent ? store.place : 'Saving is not available in this view.'}>
        {store.canLock ? <SwitchRow label="Lock with Face ID" sub="Or your iPhone passcode" value={mine.lock} onChange={(v) => void toggleLock(v)} /> : <Row label="Follow your hospital's rules before you store patient photos here." />}
      </Section>
      {defaults ? <DefaultsSheet value={mine} change={change} error={error} close={() => setDefaults(false)} /> : null}
      {goal ? <GoalSheet goal={goal === 'new' ? null : goal} taken={mine.goals.map((g) => g.key)} close={() => setGoal(null)}
        save={(g) => { change({ goals: goal === 'new' ? [...mine.goals, g] : mine.goals.map((x) => (x.key === g.key ? g : x)) }); setGoal(null); }}
        remove={() => { if (goal !== 'new') change({ goals: mine.goals.filter((x) => x.key !== goal.key) }); setGoal(null); }} /> : null}
    </TabPage>
  );
}

function GoalSheet({ goal, taken, close, save, remove }: { goal: Goal | null; taken: string[]; close: () => void; save: (g: Goal) => void; remove: () => void }) {
  const t = useTheme();
  const [key, setKey] = useState(goal?.key ?? null);
  const [target, setTarget] = useState(goal ? String(goal.target) : '');
  const [primaryOnly, setPrimary] = useState(goal?.primaryOnly ?? true);
  const [q, setQ] = useState('');
  const n = Number(target);
  const ok = !!key && Number.isInteger(n) && n > 0 && n <= 100000;
  const names = new Set(METRICS.map((m) => m.name));
  const options = [...METRICS, ...PROCEDURES.filter((x) => !names.has(x.name) && x.id !== 'ppci').map((x) => ({ key: x.id, name: x.name }))].filter((o) => !taken.includes(o.key) && o.name.toLowerCase().includes(q.trim().toLowerCase()));
  return (
    <Modal visible animationType="slide" presentationStyle="pageSheet" onRequestClose={close}>
      <View style={{ flex: 1, backgroundColor: t.bg }}>
        <TopBar sheet title={goal ? 'Edit target' : 'New target'} left={<Button label="Cancel" onPress={close} />} right={<Button label="Save" disabled={!ok} onPress={() => save({ key: key!, target: n, primaryOnly })} />} />
        <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={{ paddingBottom: 40, width: '100%', maxWidth: 720, alignSelf: 'center' }}>
          <Section title={key ? metric(key).name : 'Target'}>
            <View style={[s.row, { alignItems: 'center' }]}><T>Number of cases</T>
              <TextInput accessibilityLabel="Number of cases" value={target} onChangeText={(v) => setTarget(latinDigits(v).replace(/\D/g, ''))} keyboardType="number-pad" inputMode="numeric" placeholder="–" placeholderTextColor={t.second} style={[s.input, { color: t.ink, textAlign: 'right' }]} />
            </View>
            <Divider />
            <SwitchRow label="Only as primary operator" value={primaryOnly} onChange={setPrimary} />
          </Section>
          {goal ? <View style={{ margin: 16 }}><Button kind="danger" icon="trash" label="Remove target" onPress={remove} /></View> : (
            <>
              <View style={{ padding: 16, paddingBottom: 0, paddingTop: 26 }}><SearchField value={q} onChange={setQ} placeholder="Search what to count" /></View>
              <View style={{ marginTop: -12 }}><Section>{options.map((o, i) => <View key={o.key}>{i ? <Divider /> : null}<Row label={o.name} trailing={key === o.key ? <Icon name="check" size={20} color={t.accent} /> : <View />} onPress={() => setKey(o.key)} /></View>)}</Section></View>
            </>
          )}
        </ScrollView>
      </View>
    </Modal>
  );
}
