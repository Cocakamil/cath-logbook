import { useState } from 'react';
import { Modal, Pressable, ScrollView, View } from 'react-native';
import { useLogbook } from '../logbook';
import { TRENDS, isAngio, isPci, trendOf, type Case } from '../model';
import { useTheme } from '../theme';
import { Button, Chip, Divider, Row, Section, T, TopBar, s } from '../ui';

const KINDS: [string, (c: Case) => boolean][] = [['All cases', () => true], ['Angiography only', (c) => isAngio(c) && !isPci(c)], ['PCI', isPci]];
const cases_ = (n: number) => `${n} ${n === 1 ? 'case' : 'cases'}`;

/** One measure at a time, a column for each of the last twelve months. */
export function TrendsSheet({ close }: { close: () => void }) {
  const t = useTheme();
  const { cases } = useLogbook();
  const [kind, setKind] = useState(0);
  const [role, setRole] = useState(false);
  const [key, setKey] = useState('');
  const own = cases.filter((c) => KINDS[kind][1](c) && (!role || c.role === 'Primary operator'));
  const all = TRENDS.map((m) => ({ m, d: trendOf(own, m) }));
  const { m, d } = all.find((x) => x.m.key === key) ?? all.find((x) => x.d.recent.n + x.d.before.n) ?? all[0];
  const [month, setMonth] = useState<string | null>(null);
  const filled = d.months.filter((x) => x.value != null);
  const picked = filled.find((x) => x.key === month) ?? filled.at(-1);
  const top = m.share ? 100 : Math.max(1, ...filled.map((x) => x.value!));
  const show = (v: number | null) => (v == null ? 'Not recorded' : m.unit === '%' ? `${v}%` : `${v} ${m.unit}`);
  return (
    <Modal visible animationType="slide" presentationStyle="pageSheet" onRequestClose={close}>
      <View style={{ flex: 1, backgroundColor: t.bg }}>
        <TopBar sheet title="Trends" left={<Button label="Close" onPress={close} />} />
        <ScrollView contentContainerStyle={{ paddingBottom: 40, width: '100%', maxWidth: 720, alignSelf: 'center' }}>
          <Section>
            <View style={s.choice}>
              <T kind="sub" color={t.second}>Cases</T>
              <View style={s.chips}>
                {KINDS.map(([name], i) => <Chip key={name} role="radio" label={name} on={i === kind} onPress={() => setKind(i)} />)}
                <Chip role="checkbox" label="Only as primary operator" on={role} onPress={() => setRole(!role)} />
              </View>
            </View>
            <Divider />
            <View style={s.choice}>
              <T kind="sub" color={t.second}>Measure</T>
              <View style={s.chips}>{TRENDS.map((x) => <Chip key={x.key} role="radio" label={x.name} on={x.key === m.key} onPress={() => setKey(x.key)} />)}</View>
            </View>
          </Section>
          <Section title={m.name} note={`${m.share ? 'The share of cases' : 'The median'} in each month, from cases where this was recorded. Tap a column to read it.`}>
            {picked ? (
              <>
                <View style={{ padding: 16, paddingBottom: 0 }}>
                  <T kind="title">{show(picked.value)}</T>
                  <T kind="sub" color={t.second}>{`${picked.long}, ${cases_(picked.n)}`}</T>
                </View>
                <View style={{ flexDirection: 'row', alignItems: 'flex-end', gap: 2, height: 158, padding: 14, paddingTop: 12, paddingBottom: 8 }}>
                  {d.months.map((x) => (
                    <Pressable key={x.key} disabled={x.value == null} accessibilityRole="button" accessibilityLabel={`${x.long}: ${x.value == null ? 'nothing recorded' : `${show(x.value)}, ${cases_(x.n)}`}`} onPress={() => setMonth(x.key)} style={{ flex: 1, height: '100%', alignItems: 'center', justifyContent: 'flex-end' }}>
                      <View style={{ width: '76%', maxWidth: 24, height: x.value == null ? 0 : Math.max(3, (x.value / top) * 104), borderTopLeftRadius: 4, borderTopRightRadius: 4, backgroundColor: x.key === picked.key ? t.accent : t.severity[0] }} />
                      <View style={{ alignSelf: 'stretch', height: 1, backgroundColor: t.line }} />
                      <T kind="foot" color={x.key === picked.key ? t.ink : t.second} style={{ marginTop: 4 }}>{x.label}</T>
                    </Pressable>
                  ))}
                </View>
              </>
            ) : <T color={t.second} style={{ padding: 24, textAlign: 'center' }}>Nothing recorded for this in the last twelve months.</T>}
          </Section>
          {picked ? (
            <>
              <Section title="Lately and before" note="With few cases, one case can change these a lot.">
                <Row label="Last 3 months" sub={cases_(d.recent.n)} value={show(d.recent.value)} />
                <Divider />
                <Row label="9 months before" sub={cases_(d.before.n)} value={show(d.before.value)} />
              </Section>
              <Section title="Month by month">
                {[...filled].reverse().map((x, i) => <View key={x.key}>{i ? <Divider /> : null}<Row label={x.long} sub={cases_(x.n)} value={show(x.value)} /></View>)}
              </Section>
            </>
          ) : null}
        </ScrollView>
      </View>
    </Modal>
  );
}
