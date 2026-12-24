import { useEffect, useMemo, useState } from 'react';
import { Modal, ScrollView, View } from 'react-native';
import { DateRow } from '../DateRow';
import { messageOf, useLogbook } from '../logbook';
import { isoDate, reportData, showDate } from '../model';
import { makePdf } from '../pdf';
import { store } from '../platform/store';
import { useTheme } from '../theme';
import { Banner, Button, Chip, Divider, Section, SwitchRow, T, TextRow, TopBar } from '../ui';

/** Totals by procedure and role for a date range, ready to sign. */
export function ReportSheet({ close }: { close: () => void }) {
  const t = useTheme();
  const { cases, settings } = useLogbook();
  const now = new Date();
  const today = isoDate(now);
  const first = cases.reduce((a, c) => (c.date < a ? c.date : a), today);
  const ranges: [string, string][] = [['All cases', first], ['This year', `${now.getFullYear()}-01-01`], ['Last 12 months', isoDate(new Date(now.getFullYear() - 1, now.getMonth(), now.getDate() + 1))]];
  const [head, setHead] = useState({ operator: settings.operator, position: settings.position, hospital: settings.hospital });
  const [from, setFrom] = useState(first);
  const [to, setTo] = useState(today);
  const [list, setList] = useState(true);
  const [busy, setBusy] = useState(false);
  const [ready, setReady] = useState<{ file: Blob; pages: number } | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [saved, setSaved] = useState(false);
  const data = useMemo(() => reportData(cases, from, to), [cases, from, to]);
  useEffect(() => { setReady(null); setSaved(false); }, [head, from, to, list, cases]);
  const make = async () => {
    setBusy(true); setError(null);
    try {
      if (head.operator !== settings.operator || head.position !== settings.position) await store.saveSettings({ ...settings, operator: head.operator, position: head.position });
      setReady(await makePdf({ ...head, period: `${showDate(from)} to ${showDate(to)}`, made: showDate(today) }, data, list));
    } catch (e) { setError(messageOf(e)); }
    setBusy(false);
  };
  // Saving is a tap of its own: iPhone opens its share sheet only right after one
  const save = () => { if (ready) store.saveFile(`cath-logbook-report-${from}-to-${to}.pdf`, ready.file).then((ok) => setSaved(ok)).catch((e) => setError(messageOf(e))); };
  const n = data.total.total;
  return (
    <Modal visible animationType="slide" presentationStyle="pageSheet" onRequestClose={close}>
      <View style={{ flex: 1, backgroundColor: t.bg }}>
        <TopBar sheet title="PDF report" left={<Button label="Close" onPress={close} />} />
        <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={{ paddingBottom: 40, width: '100%', maxWidth: 720, alignSelf: 'center' }}>
          {error ? <Banner>{error}</Banner> : null}
          <Section title="Period">
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8, padding: 14 }}>{ranges.map(([name, start]) => <Chip key={name} role="radio" label={name} on={from === start && to === today} onPress={() => { setFrom(start); setTo(today); }} />)}</View>
            <Divider />
            <DateRow label="From" value={from} onChange={setFrom} />
            <Divider />
            <DateRow label="To" value={to} onChange={setTo} />
          </Section>
          <Section title="On the report" note="There is space for your signature and your supervisor's.">
            <TextRow label="Your name" value={head.operator} onChange={(operator) => setHead({ ...head, operator })} placeholder="Name" />
            <Divider />
            <TextRow label="Position" value={head.position} onChange={(position) => setHead({ ...head, position })} placeholder="Optional" />
            <Divider />
            <TextRow label="Hospital" value={head.hospital} onChange={(hospital) => setHead({ ...head, hospital })} placeholder="Optional" />
            <Divider />
            <SwitchRow label="List every case" sub="Number, date, procedures and role" value={list} onChange={setList} />
          </Section>
          <T kind="foot" color={t.second} style={{ marginHorizontal: 16, marginTop: 14 }}>The report never includes file codes, codes you typed, ages, photos or notes.</T>
          <View style={{ margin: 16, gap: 10 }}>
            {ready ? <Button kind="filled" icon="export" label={`Save PDF, ${ready.pages} ${ready.pages === 1 ? 'page' : 'pages'}`} onPress={save} /> : <Button kind="filled" label={n === 1 ? 'Make report of 1 case' : `Make report of ${n} cases`} disabled={!n} busy={busy} onPress={() => void make()} />}
            {saved ? <View accessibilityRole="alert"><T kind="sub" color={t.second} style={{ textAlign: 'center' }}>Report saved.</T></View> : null}
          </View>
        </ScrollView>
      </View>
    </Modal>
  );
}
