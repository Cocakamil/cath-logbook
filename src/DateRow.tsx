import DateTimePicker from '@react-native-community/datetimepicker';
import { View } from 'react-native';
import { isoDate, parseDate } from './model';
import { useTheme } from './theme';
import { T, s } from './ui';

export function DateRow({ label, value, onChange }: { label: string; value: string; onChange: (v: string) => void }) {
  const t = useTheme();
  return (
    <View style={[s.row, { alignItems: 'center', justifyContent: 'space-between' }]}>
      <T>{label}</T>
      <DateTimePicker mode="date" display="compact" value={parseDate(value)} maximumDate={new Date()} themeVariant={t.dark ? 'dark' : 'light'} accentColor={t.accent}
        onChange={(_e, d) => { if (d) onChange(isoDate(d)); }} />
    </View>
  );
}
