import { View } from 'react-native';
import { isoDate } from './model';
import { useTheme } from './theme';
import { T, s } from './ui';

export function DateRow({ label, value, onChange }: { label: string; value: string; onChange: (v: string) => void }) {
  const t = useTheme();
  return (
    <View style={[s.row, { alignItems: 'center', justifyContent: 'space-between' }]}>
      <T>{label}</T>
      <input type="date" aria-label={label} value={value} max={isoDate(new Date())} onChange={(e) => { if (e.target.value) onChange(e.target.value); }}
        style={{ font: '17px system-ui, sans-serif', color: t.ink, background: t.fill, border: 0, borderRadius: 8, padding: '7px 10px', minHeight: 36, colorScheme: t.dark ? 'dark' : 'light' }} />
    </View>
  );
}
