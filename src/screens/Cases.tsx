import { useIsFocused, useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { useEffect, useMemo, useState } from 'react';
import { ActivityIndicator, FlatList, Pressable, ScrollView, View, useWindowDimensions } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useLogbook } from '../logbook';
import { diseaseSummary, followUpDue, hasGroup, isAngio, isPci, lesionLine, matches, mediaCount, parseDate, procedureName, refLabel, vesselName, type Case } from '../model';
import type { Routes } from '../nav';
import { store } from '../platform/store';
import type { Draft } from '../platform/types';
import { useTheme } from '../theme';
import { Banner, Button, Chip, Icon, IconButton, T, useAsk } from '../ui';
import { Mark } from '../Mark';
import { UpdateNotice } from '../UpdateNotice';
import { BackupReminder } from './Backup';
import { SearchField } from './Picker';

const TO_COMPLETE = 'To complete';
const DUE = 'Follow-up due';
const FILTERS: [string, (c: Case) => boolean][] = [
  ['All', () => true], [TO_COMPLETE, (c) => c.incomplete], [DUE, (c) => !!followUpDue(c)], ['Starred', (c) => c.starred], ['Angiography', isAngio], ['PCI', isPci], ['Valve', (c) => hasGroup(c, 'valve')], ['Structural', (c) => hasGroup(c, 'structural')],
  ['Vascular', (c) => hasGroup(c, 'vascular')], ['Support', (c) => hasGroup(c, 'support')], [store.canVideo ? 'Photos and videos' : 'With photos', (c) => c.photos.length > 0], ['Complications', (c) => c.complications.length > 0],
];
const monthOf = (d: string) => parseDate(d).toLocaleDateString(undefined, { month: 'long', year: 'numeric' });

export function CasesScreen() {
  const t = useTheme();
  const ask = useAsk();
  const inset = useSafeAreaInsets();
  const { width } = useWindowDimensions();
  const nav = useNavigation<NativeStackNavigationProp<Routes>>();
  const focused = useIsFocused();
  const { cases, loading, error } = useLogbook();
  const [q, setQ] = useState('');
  const [filter, setFilter] = useState(0);
  const [draft, setDraft] = useState<Draft | null>(null);
  useEffect(() => { if (focused) store.loadDraft().then(setDraft).catch(() => {}); }, [focused]);
  const shown = useMemo(() => cases.filter((c) => FILTERS[filter][1](c) && (!q.trim() || matches(c, q))), [cases, q, filter]);

  const waiting = cases.filter((c) => c.incomplete).length;
  const due = cases.filter((c) => followUpDue(c)).length;
  /** Filters that count something, shown only while there is something to count. */
  const counted: Record<string, number> = { [TO_COMPLETE]: waiting, [DUE]: due };

  /** Nothing logged yet: both ways to add a case stand in the middle of the screen instead of at the top. */
  const first = !loading && !cases.length && !error;
  const add = () => {
    if (!draft) return nav.navigate('Edit', {});
    ask({ title: 'You have an unfinished case', options: [{ label: 'Finish it', run: () => nav.navigate('Edit', { resume: true }) }, { label: 'Discard it and start new', danger: true, run: () => { void discard(); nav.navigate('Edit', {}); } }] });
  };
  const discard = async () => {
    const d = draft; setDraft(null);
    await store.saveDraft(null).catch(() => {});
    await Promise.all((d?.added ?? []).map((r) => store.deletePhoto(r).catch(() => {})));
  };

  const head = (
    <View>
      <View style={{ flexDirection: 'row', alignItems: 'center', paddingHorizontal: 16, minHeight: 48 }}>
        {width >= 350 ? <View style={{ marginRight: 10 }}><Mark height={32} /></View> : null}
        <T kind="large" header lines={1} style={{ flex: 1 }}>Cases</T>
        {first ? null : <><View style={{ marginRight: 10 }}><Button kind="tinted" icon="bolt" label="Quick add" onPress={() => nav.navigate('Quick')} /></View>
        <IconButton filled name="plus" label="Add case" onPress={add} /></>}
      </View>
      {!store.persistent ? <Banner>Saving is not available in this view, so cases added here will be lost. Open the logbook signed in to Claude.</Banner> : null}
      <BackupReminder focused={focused} />
      <UpdateNotice />
      {due && FILTERS[filter][0] !== DUE ? (
        <View accessibilityRole="alert" style={{ backgroundColor: t.tint, borderRadius: 14, marginHorizontal: 16, marginTop: 14, paddingLeft: 14, flexDirection: 'row', alignItems: 'center' }}>
          <T kind="sub" style={{ flex: 1 }}>{due === 1 ? '1 patient is due for follow-up.' : `${due} patients are due for follow-up.`}</T>
          <Button label="Show" onPress={() => { setQ(''); setFilter(FILTERS.findIndex(([n]) => n === DUE)); }} />
        </View>
      ) : null}
      {error ? <Banner>{error}</Banner> : null}
      {draft ? (
        <View style={{ backgroundColor: t.tint, borderRadius: 14, marginHorizontal: 16, marginTop: 14, padding: 14, paddingBottom: 6 }}>
          <T kind="headline">Unfinished case</T>
          <T kind="sub" color={t.second}>{draft.value.procedures.map(procedureName).join(', ') || 'No procedure chosen yet'}</T>
          <View style={{ flexDirection: 'row', justifyContent: 'flex-end' }}>
            <Button kind="danger" label="Discard" onPress={() => ask({ title: 'Discard the unfinished case?', options: [{ label: 'Discard', danger: true, run: () => void discard() }] })} />
            <Button label="Finish it" onPress={() => nav.navigate('Edit', { resume: true })} />
          </View>
        </View>
      ) : null}
      {cases.length ? (
        <>
          <View style={{ paddingHorizontal: 16, paddingTop: 12 }}><SearchField value={q} onChange={setQ} placeholder="Search cases" /></View>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8, paddingHorizontal: 16, paddingVertical: 12 }} keyboardShouldPersistTaps="handled">
            {FILTERS.map(([name], i) => (name in counted && !counted[name] && i !== filter ? null : <Chip key={name} label={name in counted ? `${name} (${counted[name]})` : name} on={i === filter} onPress={() => setFilter(i)} />))}
          </ScrollView>
        </>
      ) : null}
    </View>
  );
  const empty = loading ? <ActivityIndicator color={t.accent} style={{ marginTop: 60 }} accessibilityLabel="Opening logbook" />
    : cases.length ? <T color={t.second} style={{ padding: 32, textAlign: 'center' }}>{FILTERS[filter][0] === TO_COMPLETE && !q ? 'Every case is complete.' : FILTERS[filter][0] === DUE && !q ? 'No follow-up is due.' : FILTERS[filter][0] === 'Starred' && !q ? 'Open a case and tap the star to find it here.' : 'No cases match.'}</T>
    : error ? undefined : (
      <View style={{ paddingHorizontal: 32, paddingTop: 72, alignItems: 'center', gap: 12 }}>
        <T kind="title" style={{ textAlign: 'center' }}>Log your first case</T>
        <T color={t.second} style={{ textAlign: 'center' }}>Coronary angiography, PCI, valve, structural, peripheral and support procedures, with photos.</T>
        <View style={{ marginTop: 8, gap: 12, width: '100%', maxWidth: 280 }}>
          <Button kind="filled" icon="plus" label="Add case" onPress={add} />
          <Button kind="tinted" icon="bolt" label="Quick add" onPress={() => nav.navigate('Quick')} />
        </View>
      </View>
    );
  return (
    <FlatList style={{ flex: 1, backgroundColor: t.bg }} contentContainerStyle={{ paddingTop: inset.top + 12, paddingBottom: 40, width: '100%', maxWidth: 720, alignSelf: 'center' }}
      data={shown} keyExtractor={(c) => c.id} ListHeaderComponent={head} ListEmptyComponent={empty} keyboardShouldPersistTaps="handled" keyboardDismissMode="on-drag"
      renderItem={({ item, index }) => {
        const month = monthOf(item.date);
        return (
          <View>
            {!index || monthOf(shown[index - 1].date) !== month ? <T kind="headline" header style={{ marginHorizontal: 20, marginTop: index ? 18 : 4, marginBottom: 8 }}>{month}</T> : null}
            <CaseCard c={item} onPress={() => nav.navigate('Case', { id: item.id })} />
          </View>
        );
      }} />
  );
}

function CaseCard({ c, onPress }: { c: Case; onPress: () => void }) {
  const t = useTheme();
  const d = parseDate(c.date);
  const stage = followUpDue(c);
  const names = c.procedures.slice(0, 3).map(procedureName).join(', ') + (c.procedures.length > 3 ? ` and ${c.procedures.length - 3} more` : '');
  const l = isPci(c) ? c.lesions.find((x) => x.vessel) : undefined;
  const finding = l ? `${vesselName(l.vessel!)}: ${[...l.features, l.treatment].filter(Boolean).join(', ') || lesionLine(l) || 'treated'}${c.lesions.length > 1 ? `, and ${c.lesions.length - 1} more` : ''}` : diseaseSummary(c);
  return (
    <Pressable accessibilityRole="button" onPress={onPress} style={({ pressed }) => ({ flexDirection: 'row', gap: 14, marginHorizontal: 16, marginBottom: 8, padding: 14, borderRadius: 14, backgroundColor: pressed ? t.fill : t.card })}>
      <View style={{ width: 38, alignItems: 'center' }}>
        <T kind="title" style={{ fontVariant: ['tabular-nums'] }}>{String(d.getDate())}</T>
        <T kind="foot" color={t.second}>{d.toLocaleDateString(undefined, { weekday: 'short' })}</T>
      </View>
      <View style={{ flex: 1, gap: 2 }}>
        <T kind="headline" lines={2}>{names}</T>
        {finding ? <T kind="sub" lines={2}>{finding}</T> : null}
        <T kind="foot" color={t.second}>{[refLabel(c), c.fileCode && `File ${c.fileCode}`, c.role, c.indication].filter(Boolean).join(', ')}</T>
        {c.incomplete ? <T kind="foot" color={t.warn} style={{ fontWeight: '600' }}>To complete</T> : null}
        {stage ? <T kind="foot" color={t.warn} style={{ fontWeight: '600' }}>{stage === 'y1' ? '1-year follow-up due' : '30-day follow-up due'}</T> : null}
        {c.complications.length ? <T kind="foot" color={t.danger} style={{ fontWeight: '600' }}>{c.complications.join(', ')}</T> : null}
      </View>
      {c.starred ? <View accessibilityLabel="Starred" style={{ alignSelf: 'flex-start' }}><Icon name="star" solid size={16} color={t.accent} /></View> : null}
      {c.photos.length ? <View accessibilityLabel={mediaCount(c.photos)} style={{ flexDirection: 'row', gap: 4, alignItems: 'center', alignSelf: 'flex-start' }}><Icon name="image" size={16} color={t.second} /><T kind="foot" color={t.second}>{String(c.photos.length)}</T></View> : null}
    </Pressable>
  );
}
