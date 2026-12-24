import { useState } from 'react';
import { View } from 'react-native';
import { useLogbook } from '../logbook';
import { METRICS, PROCEDURES, ROLES, STAGES, followUpTotals, goalCount, inPeriod, isAngio, isPci, isRadial, median, metric, monthly, type Period } from '../model';
import { Mark } from '../Mark';
import { BRAND, SERIF, useTheme } from '../theme';
import { Button, Chip, Divider, Row, Section, T, TabPage } from '../ui';
import { canReport } from '../pdf';
import { ReportSheet } from './Report';
import { TrendsSheet } from './Trends';

const PERIODS: [Period, string][] = [['all', 'All time'], ['year', 'This year'], ['12m', 'Last 12 months']];

export function SummaryScreen() {
  const t = useTheme();
  const { cases, settings } = useLogbook();
  const [period, setPeriod] = useState<Period>('all');
  const [report, setReport] = useState(false);
  const [trends, setTrends] = useState(false);
  const own = cases.filter((c) => inPeriod(c, period));
  const followed = STAGES.map((x) => ({ ...x, ...followUpTotals(own, x.id) })).filter((x) => x.recorded);
  const months = monthly(cases);
  const top = Math.max(1, ...months.map((m) => m.count));
  const arterial = own.filter((c) => (isAngio(c) || isPci(c)) && c.access.length);
  const radial = arterial.filter(isRadial).length;
  const judged = own.filter((c) => c.noComplications || c.complications.length);
  const complicated = judged.filter((c) => c.complications.length).length;
  const counts = METRICS.map((m) => ({ ...m, n: own.filter(m.test).length, primary: own.filter((c) => m.test(c) && c.role === 'Primary operator').length })).filter((m) => m.n);
  const procs = PROCEDURES.map((x) => ({ ...x, n: own.filter((c) => c.procedures.includes(x.id)).length })).filter((x) => x.n).sort((a, b) => b.n - a.n);
  const typical: [string, string][] = ([
    ['Contrast', median(own.map((c) => c.contrast)), 'ml'], ['Fluoroscopy', median(own.map((c) => c.fluoro)), 'min'],
    ['Air kerma', median(own.map((c) => c.airKerma)), 'mGy'], ['Dose area product', median(own.map((c) => c.dap)), 'Gy·cm²'],
    ['Door to wire', median(own.filter((c) => c.procedures.includes('ppci')).map((c) => c.doorToWire)), 'min'],
  ] as const).filter(([, v]) => v != null).map(([a, v, u]) => [a, `${v} ${u}`]);

  if (!cases.length) return (
    <TabPage title="Totals"><T color={t.second} style={{ padding: 32, paddingTop: 72, textAlign: 'center' }}>Your totals appear here once you log a case.</T></TabPage>
  );
  return (
    <TabPage title="Totals">
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8, paddingHorizontal: 16, paddingTop: 12 }}>
        {PERIODS.map(([k, name]) => <Chip key={k} role="radio" label={name} on={k === period} onPress={() => setPeriod(k)} />)}
      </View>
      <View style={{ backgroundColor: BRAND.oxblood, borderRadius: 18, margin: 16, marginBottom: 0, padding: 20, gap: 16 }}>
        <View style={{ flexDirection: 'row', alignItems: 'baseline', gap: 10 }}>
          <T color={BRAND.cream} style={{ fontSize: 56, lineHeight: 64, fontFamily: SERIF, fontWeight: '700', fontVariant: ['tabular-nums'] }}>{String(own.length)}</T>
          <T kind="headline" color={BRAND.sand} style={{ flex: 1 }}>{own.length === 1 ? 'case' : 'cases'}</T>
          <View style={{ alignSelf: 'center', margin: 4 }}><Mark height={48} reversed /></View>
        </View>
        <View style={{ flexDirection: 'row', gap: 12 }}>
          {ROLES.map((r) => <View key={r} style={{ flex: 1 }}><T kind="title" color={BRAND.cream}>{String(own.filter((c) => c.role === r).length)}</T><T kind="foot" color={BRAND.sand}>{r}</T></View>)}
        </View>
      </View>

      <View style={{ flexDirection: 'row', gap: 10, marginHorizontal: 16, marginTop: 12 }}>
        <View style={{ flex: 1 }}><Button kind="tinted" icon="chart" label="Trends" onPress={() => setTrends(true)} /></View>
        {canReport ? <View style={{ flex: 1 }}><Button kind="tinted" icon="export" label="PDF report" onPress={() => setReport(true)} /></View> : null}
      </View>
      {trends ? <TrendsSheet close={() => setTrends(false)} /> : null}
      {report ? <ReportSheet close={() => setReport(false)} /> : null}

      {settings.goals.length ? (
        <Section title="Targets" note="Targets count every case in the logbook, not only the period above.">
          {settings.goals.map((g, i) => {
            const n = goalCount(cases, g);
            const share = Math.min(1, n / g.target);
            return (
              <View key={g.key}>{i ? <Divider /> : null}
                <View style={{ padding: 16, gap: 8 }} accessible accessibilityLabel={`${metric(g.key).name}: ${n} of ${g.target}`}>
                  <View style={{ flexDirection: 'row', gap: 10 }}><T style={{ flex: 1 }}>{metric(g.key).name}</T><T kind="headline">{`${n} of ${g.target}`}</T></View>
                  <View style={{ height: 8, borderRadius: 4, backgroundColor: t.fill, overflow: 'hidden' }}><View style={{ height: 8, borderRadius: 4, width: `${share * 100}%`, backgroundColor: t.accent }} /></View>
                  <T kind="foot" color={t.second}>{n >= g.target ? 'Target reached' : `${g.target - n} to go${g.primaryOnly ? ', as primary operator' : ''}`}</T>
                </View>
              </View>
            );
          })}
        </Section>
      ) : null}

      <Section title="Cases per month" note="The last twelve months.">
        <View style={{ flexDirection: 'row', alignItems: 'flex-end', gap: 5, height: 168, padding: 16, paddingBottom: 10 }}>
          {months.map((m) => (
            <View key={m.key} accessible accessibilityLabel={`${m.long}: ${m.count}`} style={{ flex: 1, alignItems: 'center', justifyContent: 'flex-end', height: '100%' }}>
              <T kind="foot" color={t.ink}>{m.count ? String(m.count) : ''}</T>
              <View style={{ width: '100%', maxWidth: 30, height: Math.max(m.count ? 4 : 2, (m.count / top) * 98), borderTopLeftRadius: 4, borderTopRightRadius: 4, backgroundColor: m.count ? t.on : t.line }} />
              <T kind="foot" color={t.second} style={{ marginTop: 4 }}>{m.label}</T>
            </View>
          ))}
        </View>
      </Section>

      {counts.length ? (
        <Section title="Training categories" note="One case can count in several categories.">
          {counts.map((m, i) => <View key={m.key}>{i ? <Divider /> : null}<Row label={m.name} sub={`${m.primary} as primary operator`} value={String(m.n)} /></View>)}
        </Section>
      ) : null}

      <Section title="Quality" note="Percentages use only cases where the item was recorded.">
        <Row label="Radial access" sub="Angiography and PCI" value={arterial.length ? `${Math.round((radial / arterial.length) * 100)}% (${radial} of ${arterial.length})` : 'Not recorded'} />
        <Divider />
        <Row label="Complications" value={judged.length ? `${Math.round((complicated / judged.length) * 1000) / 10}% (${complicated} of ${judged.length})` : 'Not recorded'} />
      </Section>

      {followed.map((x) => <Section key={x.id} title={`Follow-up at ${x.name}`} note={`${x.recorded} recorded. One patient can have several outcomes.`}>{x.outcomes.map(([k, n], i) => <View key={k}>{i ? <Divider /> : null}<Row label={k} value={String(n)} /></View>)}</Section>)}
      {typical.length ? <Section title="Median values">{typical.map(([a, v], i) => <View key={a}>{i ? <Divider /> : null}<Row label={a} value={v} /></View>)}</Section> : null}
      {procs.length ? <Section title="By procedure">{procs.map((x, i) => <View key={x.id}>{i ? <Divider /> : null}<Row label={x.name} value={String(x.n)} /></View>)}</Section> : null}
    </TabPage>
  );
}
