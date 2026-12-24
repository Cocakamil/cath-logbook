import { useState } from 'react';
import { Pressable, ScrollView, TextInput, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { GROUPS, PROCEDURES, procedureName } from '../model';
import { useTheme } from '../theme';
import { Button, Divider, Icon, Section, T, TopBar, s } from '../ui';

const HINT: Record<string, string> = {
  pci: 'Left main, bifurcation, CTO, atherectomy and balloons are recorded per lesion on the next page.',
};

/** Procedure catalogue with search. Several can be chosen for one case. */
export function Picker({ value, onChange, onDone, onCancel, first, heading = 'What was done?', optional }: { value: string[]; onChange: (v: string[]) => void; onDone: () => void; onCancel?: () => void; first: boolean; heading?: string; optional?: boolean }) {
  const t = useTheme();
  const inset = useSafeAreaInsets();
  const [q, setQ] = useState('');
  const words = q.toLowerCase().split(/\s+/).filter(Boolean);
  const hit = (x: (typeof PROCEDURES)[number]) => words.every((w) => `${x.name} ${x.also ?? ''}`.toLowerCase().includes(w));
  const toggle = (id: string) => onChange(value.includes(id) ? value.filter((x) => x !== id) : [...value, id]);
  const groups = GROUPS.map((g) => ({ ...g, items: PROCEDURES.filter((x) => x.group === g.id && hit(x)) })).filter((g) => g.items.length);
  return (
    <View style={{ flex: 1, backgroundColor: t.bg }}>
      <TopBar sheet title={first ? 'New case' : 'Procedures'} left={onCancel ? <Button label="Cancel" onPress={onCancel} /> : null} />
      <ScrollView contentContainerStyle={{ paddingBottom: 24, width: '100%', maxWidth: 720, alignSelf: 'center' }} keyboardShouldPersistTaps="handled" keyboardDismissMode="on-drag">
        <View style={{ paddingHorizontal: 16, paddingTop: 16, gap: 12 }}>
          <T kind="title" header>{heading}</T>
          <SearchField value={q} onChange={setQ} placeholder="Search procedures" />
        </View>
        {groups.map((g) => (
          <Section key={g.id} title={g.name} note={HINT[g.id]}>
            {g.items.map((x, i) => {
              const on = value.includes(x.id);
              return (
                <View key={x.id}>
                  {i ? <Divider /> : null}
                  <Pressable accessibilityRole="checkbox" aria-checked={on} accessibilityLabel={x.name} onPress={() => toggle(x.id)}
                    style={({ pressed }) => [s.row, { alignItems: 'center', backgroundColor: pressed ? t.fill : on ? t.tint : 'transparent' }]}>
                    <T style={{ flex: 1, fontWeight: on ? '600' : '400' }}>{x.name}</T>
                    {on ? <Icon name="check" size={20} color={t.accent} /> : null}
                  </Pressable>
                </View>
              );
            })}
          </Section>
        ))}
        {!groups.length ? <T color={t.second} style={{ padding: 24, textAlign: 'center' }}>No procedure matches. Choose “Other procedure” and describe it on the next page.</T> : null}
      </ScrollView>
      <View style={{ padding: 16, paddingBottom: Math.max(16, inset.bottom), backgroundColor: t.card, borderTopWidth: 1, borderColor: t.line, gap: 8 }}>
        {value.length ? <T kind="foot" color={t.second} lines={2} style={{ textAlign: 'center' }}>{value.map(procedureName).join(', ')}</T> : null}
        <Button kind="filled" label={first ? 'Continue' : 'Done'} disabled={!value.length && !optional} onPress={onDone} />
      </View>
    </View>
  );
}

export function SearchField({ value, onChange, placeholder }: { value: string; onChange: (v: string) => void; placeholder: string }) {
  const t = useTheme();
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', backgroundColor: t.search, borderRadius: 12, paddingLeft: 12, minHeight: 44, gap: 8 }}>
      <Icon name="search" size={18} color={t.second} />
      <TextInput accessibilityLabel={placeholder} value={value} onChangeText={onChange} placeholder={placeholder} placeholderTextColor={t.second} autoCorrect={false} autoCapitalize="none" returnKeyType="search" style={[s.input, { color: t.ink }]} />
      {value ? <Pressable accessibilityRole="button" accessibilityLabel="Clear search" onPress={() => onChange('')} style={{ width: 44, height: 44, alignItems: 'center', justifyContent: 'center' }}><Icon name="close" size={16} color={t.second} /></Pressable> : null}
    </View>
  );
}
