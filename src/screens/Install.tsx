import { ScrollView, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Mark } from '../Mark';
import { useTheme } from '../theme';
import { Section, T } from '../ui';

const STEPS = ['Open this page in Safari on your iPhone.', 'Tap the Share button. It may be behind the three dots.', 'Choose “Add to Home Screen”, then tap Add.', 'Open Cath Logbook from your Home Screen.'];

/** A browser tab keeps its own separate storage, so cases must never be entered there. */
export function Install() {
  const t = useTheme();
  const inset = useSafeAreaInsets();
  return (
    <ScrollView style={{ flex: 1, backgroundColor: t.bg }} contentContainerStyle={{ paddingTop: inset.top + 56, paddingBottom: inset.bottom + 32, width: '100%', maxWidth: 520, alignSelf: 'center' }}>
      <View style={{ paddingHorizontal: 24, gap: 16 }}>
        <Mark height={72} />
        <T kind="large" header>Cath Logbook</T>
        <T color={t.second}>Add it to your Home Screen first. It then works without internet and keeps your cases on your iPhone.</T>
      </View>
      <Section>
        {STEPS.map((x, i) => <View key={x} style={{ flexDirection: 'row', gap: 14, paddingHorizontal: 16, paddingVertical: 13 }}><T kind="title" color={t.accent}>{String(i + 1)}</T><T style={{ flex: 1, paddingTop: 3 }}>{x}</T></View>)}
      </Section>
    </ScrollView>
  );
}
