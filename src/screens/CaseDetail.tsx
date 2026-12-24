import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import { useState } from 'react';
import { ScrollView, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { CoronaryMap } from '../CoronaryMap';
import { messageOf, useLogbook } from '../logbook';
import { GRAFT_VESSELS, NATIVE_VESSELS, SEVERITY, diseaseSummary, isPci, lesionLine, meanPA, needsDevice, detailLines, mediaCount, procedureName, pvr, showDate, vesselName } from '../model';
import type { Routes } from '../nav';
import { store } from '../platform/store';
import { useTheme } from '../theme';
import { Banner, Button, Divider, IconButton, Row, Section, T, TopBar, useAsk } from '../ui';
import { FollowUpSection } from './FollowUp';
import { PhotoStrip } from './Photos';

type Line = [string, string | number | null | undefined, string?];
function Lines({ title, lines }: { title: string; lines: Line[] }) {
  const shown = lines.filter(([, v]) => v != null && v !== '');
  if (!shown.length) return null;
  return (
    <Section title={title}>
      {shown.map(([label, v, unit], i) => <View key={label}>{i ? <Divider /> : null}<Row label={label} value={`${v}${unit ? ` ${unit}` : ''}`} /></View>)}
    </Section>
  );
}

export function CaseScreen({ route, navigation }: NativeStackScreenProps<Routes, 'Case'>) {
  const t = useTheme();
  const ask = useAsk();
  const inset = useSafeAreaInsets();
  const { cases } = useLogbook();
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const c = cases.find((x) => x.id === route.params.id);
  const back = <IconButton name="back" label="Back" onPress={() => navigation.goBack()} />;
  if (!c) return <View style={{ flex: 1, backgroundColor: t.bg }}><TopBar title="Case" left={back} /><T color={t.second} style={{ padding: 32, textAlign: 'center' }}>This case is no longer in the logbook.</T></View>;

  const remove = () => ask({
    title: 'Delete this case?', message: c.photos.length ? `${mediaCount(c.photos)} will be deleted too. This cannot be undone.` : 'This cannot be undone.',
    options: [{ label: 'Delete case', danger: true, run: async () => {
      setBusy(true); setError(null);
      try {
        await store.deleteCase(c.id);
        await Promise.all(c.photos.map((r) => store.deletePhoto(r).catch(() => {})));
        navigation.goBack();
      } catch (e) { setError(messageOf(e)); setBusy(false); }
    } }],
  });
  const summary = diseaseSummary(c);
  const pci = isPci(c);
  const narrowed = NATIVE_VESSELS.filter((v) => (c.findings[v.id] ?? 0) > 0);
  const h = c.haemo;
  const photos = (
    <Section title={store.canVideo ? 'Photos and videos' : 'Photos'}>{c.photos.length ? <PhotoStrip photos={c.photos} /> : <Row label="None added" />}</Section>
  );
  return (
    <View style={{ flex: 1, backgroundColor: t.bg }}>
      <TopBar title={showDate(c.date)} left={back} right={<><IconButton name="star" solid={c.starred} label={c.starred ? 'Remove star' : 'Star this case'} onPress={() => { store.saveCase({ ...c, starred: !c.starred, updatedAt: new Date().toISOString() }).catch((e) => setError(messageOf(e))); }} /><Button label="Edit" onPress={() => navigation.navigate('Edit', { id: c.id })} /></>} />
      <ScrollView contentContainerStyle={{ paddingBottom: inset.bottom + 32, width: '100%', maxWidth: 720, alignSelf: 'center' }}>
        {error ? <Banner>{error}</Banner> : null}
        <View style={{ padding: 20, paddingBottom: 0, gap: 4 }}>
          <T kind="title" header>{c.procedures.map(procedureName).join(', ')}</T>
          <T color={t.second}>{[c.role, c.supervision, c.hospital].filter(Boolean).join(', ')}</T>
        </View>
        {c.incomplete ? <View style={{ marginHorizontal: 16, marginTop: 16 }}><Button kind="filled" label="Complete the details" onPress={() => navigation.navigate('Edit', { id: c.id })} /></View> : null}
        {c.photos.length ? photos : null}
        {c.procedures.map((x) => {
          const lines = detailLines(c, x);
          return lines.length ? <Lines key={x} title={procedureName(x)} lines={lines} /> : needsDevice(x) ? <Section key={x} title={procedureName(x)}><Row label="No details recorded yet" /><Divider /><Button label="Add details" onPress={() => navigation.navigate('Edit', { id: c.id })} /></Section> : null;
        })}
        {summary || pci ? (
          <Section title="Coronary findings">
            {summary || c.lesions.some((l) => l.vessel) ? <View style={{ padding: 12 }}><CoronaryMap findings={c.findings} treated={pci ? c.lesions.map((l) => l.vessel) : []} /></View> : null}
            {summary ? <T kind="headline" style={{ textAlign: 'center', paddingHorizontal: 16, paddingBottom: 14 }}>{summary}</T> : null}
            {narrowed.length ? <><Divider /><Row label="Narrowings" value={narrowed.map((v) => `${v.name} ${SEVERITY[c.findings[v.id]!].toLowerCase()}`).join(', ')} /></> : null}
            {c.dominance ? <><Divider /><Row label="Dominance" value={c.dominance} /></> : null}
            {GRAFT_VESSELS.filter((g) => c.findings[g.id] != null).map((g) => <View key={g.id}><Divider /><Row label={g.name} value={SEVERITY[c.findings[g.id]!]} /></View>)}
          </Section>
        ) : null}
        {pci && c.lesions.length ? (
          <Section title={c.lesions.length > 1 ? 'Treated lesions' : 'Treated lesion'} note={c.lesions.some((l) => l.vessel) ? 'Treated vessels are ringed on the diagram.' : undefined}>
            {c.lesions.map((l, i) => (
              <View key={l.id}>{i ? <Divider /> : null}<View style={{ padding: 16, gap: 3 }}><T kind="headline">{l.vessel ? vesselName(l.vessel) : 'Vessel not recorded'}</T><T kind="sub" color={t.second}>{lesionLine(l) || 'No details recorded'}</T></View></View>
            ))}
          </Section>
        ) : null}
        <Lines title="Registration" lines={[['Case number', c.ref], ['File code', c.fileCode], ['Age', c.age, 'years'], ['Sex', c.sex], ['Supervisor', c.supervisor], ['Indication', c.indication], ['Urgency', c.urgency], ['Haemodynamically unstable', c.unstable ? 'Yes' : null], ['Door to wire', c.procedures.includes('ppci') ? c.doorToWire : null, 'min']]} />
        <Lines title="Access" lines={[['Site', c.access.join(', ')], ['Largest sheath', c.sheath], ['Closure', c.closure]]} />
        <Lines title="Left ventricle" lines={[['Ejection fraction', c.ef, '%'], ['LVEDP', c.lvedp, 'mmHg']]} />
        {c.procedures.some((x) => x === 'ffr' || x === 'imr') ? <Lines title="Physiology" lines={c.measurements.map((m, i): Line => [`${m.vessel ? vesselName(m.vessel) : `Measurement ${i + 1}`}, ${m.test}`, m.value])} /> : null}
        {c.procedures.includes('rhc') ? <Lines title="Right heart pressures" lines={[['Right atrium, mean', h.ra, 'mmHg'], ['Pulmonary systolic', h.paSys, 'mmHg'], ['Pulmonary diastolic', h.paDia, 'mmHg'], ['Pulmonary mean', meanPA(h), 'mmHg'], ['Wedge, mean', h.wedge, 'mmHg'], ['Cardiac output', h.output, 'L/min'], ['Vascular resistance', pvr(h), 'Wood units']]} /> : null}
        <Lines title="Contrast and radiation" lines={[['Contrast', c.contrast, 'ml'], ['Fluoroscopy', c.fluoro, 'min'], ['Air kerma', c.airKerma, 'mGy'], ['Dose area product', c.dap, 'Gy·cm²']]} />
        <Section title="Complications"><Row label={c.complications.length ? c.complications.join(', ') : c.noComplications ? 'None' : 'Not recorded'} /></Section>
        {c.learning ? <Section title="Learning points"><T style={{ padding: 16 }}>{c.learning}</T></Section> : null}
        <FollowUpSection c={c} />
        {c.photos.length ? null : photos}
        {c.notes ? <Section title="Notes"><T style={{ padding: 16 }}>{c.notes}</T></Section> : null}
        <View style={{ marginHorizontal: 16, marginTop: 28, gap: 8 }}>
          <Button kind="tinted" icon="copy" label="New case with the same setup" onPress={() => navigation.navigate('Edit', { copyOf: c.id })} />
          <Button kind="danger" icon="trash" label="Delete case" busy={busy} onPress={remove} />
        </View>
      </ScrollView>
    </View>
  );
}
