import { createContext, useCallback, useContext, useEffect, useRef, useState, type ReactNode } from 'react';
import { ActivityIndicator, Modal, Platform, Pressable, ScrollView, StyleSheet, Switch, Text, TextInput, View, type TextStyle } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Svg, { Path } from 'react-native-svg';
import { LIMITS, latinDigits, parseNumber, type LimitKey } from './model';
import { SERIF, useTheme } from './theme';

const PATHS = {
  list: 'M8 6h13M8 12h13M8 18h13M3.5 6h.01M3.5 12h.01M3.5 18h.01',
  chart: 'M4 20V11M10 20V4M16 20v-7M21 20H3',
  gear: 'M4 7h9M17 7h3M4 17h3M11 17h9M15 4.5v5M9 14.5v5',
  bolt: 'M13 3L5 14h6l-1 7 8-11h-6z',
  plus: 'M12 4v16M4 12h16',
  search: 'M10.5 18a7.5 7.5 0 1 0 0-15 7.5 7.5 0 0 0 0 15zM16 16l5 5',
  right: 'M9 5l7 7-7 7',
  back: 'M15 4l-8 8 8 8',
  close: 'M6 6l12 12M18 6L6 18',
  check: 'M4 12.5l5.5 5.5L20 6.5',
  camera: 'M4 8h3l2-3h6l2 3h3v11H4zM12 17a4 4 0 1 0 0-8 4 4 0 0 0 0 8z',
  video: 'M3 6h12v12H3zM15 10.5l6-3.5v10l-6-3.5z',
  star: 'M12 3.5l2.6 5.4 5.9.8-4.3 4.1 1 5.9-5.2-2.8-5.2 2.8 1-5.9-4.3-4.1 5.9-.8z',
  play: 'M7 4.5v15l12-7.5z',
  image: 'M4 5h16v14H4zM4 16l5-5 4 4 3-3 4 4',
  trash: 'M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13',
  copy: 'M9 9h11v11H9zM5 15H4V4h11v1',
  export: 'M12 15V3M7.5 7.5L12 3l4.5 4.5M5 12v8h14v-8',
} as const;
export type IconName = keyof typeof PATHS;
export function Icon({ name, size = 22, color, solid }: { name: IconName; size?: number; color: string; solid?: boolean }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill={solid ? color : 'none'} stroke={color} strokeWidth={2} strokeLinecap="round" strokeLinejoin="round">
      <Path d={PATHS[name]} />
    </Svg>
  );
}

type Kind = 'large' | 'title' | 'headline' | 'body' | 'sub' | 'foot';
const KINDS: Record<Kind, TextStyle> = {
  large: { fontSize: 32, fontWeight: '700', lineHeight: 40, fontFamily: SERIF },
  title: { fontSize: 22, fontWeight: '700', lineHeight: 28, fontFamily: SERIF },
  headline: { fontSize: 17, fontWeight: '600', lineHeight: 22, fontFamily: SERIF },
  body: { fontSize: 17, lineHeight: 22 },
  sub: { fontSize: 15, lineHeight: 20 },
  foot: { fontSize: 13, lineHeight: 18 },
};
export function T({ kind = 'body', color, style, children, header, lines }: { kind?: Kind; color?: string; style?: TextStyle; children: ReactNode; header?: boolean; lines?: number }) {
  const t = useTheme();
  return <Text accessibilityRole={header ? 'header' : undefined} numberOfLines={lines} style={[{ color: color ?? t.ink }, KINDS[kind], style]}>{children}</Text>;
}

export function Section({ title, note, children, action }: { title?: string; note?: string; children: ReactNode; action?: ReactNode }) {
  const t = useTheme();
  return (
    <View style={{ marginTop: 26 }}>
      {title ? (
        <View style={s.sectionHead}>
          <T kind="headline" header style={{ flex: 1 }}>{title}</T>
          {action}
        </View>
      ) : null}
      <View style={[s.card, { backgroundColor: t.card }]}>{children}</View>
      {note ? <T kind="foot" color={t.second} style={{ marginHorizontal: 16, marginTop: 7 }}>{note}</T> : null}
    </View>
  );
}
export function Divider() {
  const t = useTheme();
  return <View style={{ height: StyleSheet.hairlineWidth, backgroundColor: t.line, marginLeft: 16 }} />;
}

export function Button({ label, onPress, icon, kind = 'plain', disabled, busy }: { label: string; onPress: () => void; icon?: IconName; kind?: 'plain' | 'filled' | 'danger' | 'tinted'; disabled?: boolean; busy?: boolean }) {
  const t = useTheme();
  const fg = kind === 'filled' ? t.onAccent : kind === 'danger' ? t.danger : t.accent;
  const bg = kind === 'filled' ? t.accent : kind === 'tinted' ? t.tint : 'transparent';
  return (
    <Pressable accessibilityRole="button" accessibilityState={{ disabled: !!disabled, busy: !!busy }} disabled={disabled || busy} onPress={onPress}
      style={({ pressed }) => [s.button, { backgroundColor: bg, opacity: disabled ? 0.4 : pressed ? 0.6 : 1 }]}>
      {busy ? <ActivityIndicator color={fg} /> : icon ? <Icon name={icon} color={fg} size={20} /> : null}
      <T kind="headline" color={fg}>{label}</T>
    </Pressable>
  );
}
export function IconButton({ name, label, onPress, color, filled, solid }: { name: IconName; label: string; onPress: () => void; color?: string; filled?: boolean; solid?: boolean }) {
  const t = useTheme();
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={label} onPress={onPress} hitSlop={4}
      style={({ pressed }) => [s.iconButton, { opacity: pressed ? 0.5 : 1, backgroundColor: filled ? t.accent : 'transparent' }]}>
      <Icon name={name} solid={solid} color={color ?? (filled ? t.onAccent : t.accent)} />
    </Pressable>
  );
}

/** Row that opens something or shows a value. Long values wrap below the label. */
export function Row({ label, value, onPress, sub, trailing }: { label: string; value?: string | null; onPress?: () => void; sub?: string; trailing?: ReactNode }) {
  const t = useTheme();
  const long = (value?.length ?? 0) > 22;
  const body = (
    <View style={[s.row, { alignItems: 'center' }]}>
      <View style={{ flex: 1, flexDirection: long ? 'column' : 'row', gap: long ? 2 : 12 }}>
        <View style={{ flexGrow: 1, flexShrink: 1 }}>
          <T color={long && value ? t.second : undefined} kind={long && value ? 'sub' : 'body'}>{label}</T>
          {sub ? <T kind="foot" color={t.second}>{sub}</T> : null}
        </View>
        {value ? <T color={long ? t.ink : t.second} style={{ flexShrink: 1, textAlign: long ? 'left' : 'right' }}>{value}</T> : null}
      </View>
      {trailing}
      {onPress && !trailing ? <Icon name="right" size={16} color={t.second} /> : null}
    </View>
  );
  return onPress ? <Pressable accessibilityRole="button" onPress={onPress} style={({ pressed }) => ({ backgroundColor: pressed ? t.fill : 'transparent' })}>{body}</Pressable> : body;
}
export function SwitchRow({ label, value, onChange, sub }: { label: string; value: boolean; onChange: (v: boolean) => void; sub?: string }) {
  const t = useTheme();
  return <Row label={label} sub={sub} trailing={<Switch accessibilityLabel={label} value={value} onValueChange={onChange} trackColor={{ true: t.dark ? '#8C7A5C' : t.accent, false: t.line }} thumbColor="#FFFFFF" {...(Platform.OS === 'web' ? { activeThumbColor: '#FFFFFF' } : {})} />} />;
}

export function TextRow({ label, value, onChange, placeholder, multiline }: { label: string; value: string; onChange: (v: string) => void; placeholder?: string; multiline?: boolean }) {
  const t = useTheme();
  return (
    <View style={[s.row, multiline ? { flexDirection: 'column', alignItems: 'stretch', gap: 4 } : { alignItems: 'center' }]}>
      <T kind={multiline ? 'sub' : 'body'} color={multiline ? t.second : undefined}>{label}</T>
      <TextInput accessibilityLabel={label} value={value} onChangeText={onChange} placeholder={placeholder} placeholderTextColor={t.second} multiline={multiline} autoCorrect={!!multiline}
        style={[s.input, { color: t.ink }, multiline ? { minHeight: 88, textAlignVertical: 'top' } : { textAlign: 'right' }]} />
    </View>
  );
}
/** Keeps what was typed, so "3," is not rewritten while someone is entering 3,5. */
export function NumberRow({ label, unit, value, onChange, limit, range: own_, whole }: { label: string; unit?: string; value: number | null; onChange: (v: number | null) => void; limit?: LimitKey; range?: readonly [number, number]; whole?: boolean }) {
  const t = useTheme();
  const [text, setText] = useState(value == null ? '' : String(value));
  const own = useRef(value);
  useEffect(() => { if (value !== own.current) { own.current = value; setText(value == null ? '' : String(value)); } }, [value]);
  const range = own_ ?? (limit ? LIMITS[limit] : undefined);
  const bad = (!!range && value != null && (value < range[0] || value > range[1])) || (text.trim() !== '' && value == null);
  return (
    <View>
      <View style={[s.row, { alignItems: 'center' }]}>
        <T>{label}</T>
        <TextInput accessibilityLabel={unit ? `${label}, ${unit}` : label} value={text} keyboardType={whole ? 'number-pad' : 'decimal-pad'} inputMode={whole ? 'numeric' : 'decimal'}
          onChangeText={(v) => { const clean = latinDigits(v).replace(whole ? /[^\d]/g : /[^\d.,]/g, ''); setText(clean); own.current = parseNumber(clean); onChange(own.current); }}
          placeholder="–" placeholderTextColor={t.second} style={[s.input, { color: bad ? t.danger : t.ink, textAlign: 'right', fontVariant: ['tabular-nums'] }]} />
        {unit ? <T color={t.second} kind="sub">{unit}</T> : null}
      </View>
      {bad ? <T kind="foot" color={t.danger} style={{ paddingHorizontal: 16, paddingBottom: 10 }}>{`Check this value. ${range ? `Expected ${range[0]} to ${range[1]}.` : ''}`}</T> : null}
    </View>
  );
}

export function Chip({ label, on, onPress, dot, role = 'button' }: { label: string; on: boolean; onPress: () => void; dot?: string; role?: 'button' | 'radio' | 'checkbox' }) {
  const t = useTheme();
  return (
    <Pressable accessibilityRole={role} {...(role === 'button' ? { 'aria-selected': on } : { 'aria-checked': on })} onPress={onPress} hitSlop={{ top: 2, bottom: 2 }}
      style={({ pressed }) => [s.chip, { backgroundColor: on ? t.on : t.fill, opacity: pressed ? 0.7 : 1 }]}>
      {dot ? <View style={{ width: 10, height: 10, borderRadius: 5, backgroundColor: dot, borderWidth: on ? 1 : 0, borderColor: t.onText }} /> : null}
      <T kind="sub" color={on ? t.onText : t.ink} style={{ fontWeight: '500' }}>{label}</T>
    </Pressable>
  );
}
export function Choice<V extends string>({ label, options, value, onChange }: { label: string; options: readonly V[]; value: V | null; onChange: (v: V | null) => void }) {
  const t = useTheme();
  return (
    <View style={s.choice} accessibilityRole="radiogroup" accessibilityLabel={label}>
      <T kind="sub" color={t.second}>{label}</T>
      <View style={s.chips}>{options.map((o) => <Chip key={o} role="radio" label={o} on={o === value} onPress={() => onChange(o === value ? null : o)} />)}</View>
    </View>
  );
}
export function MultiChoice({ label, options, value, onChange }: { label: string; options: readonly string[]; value: string[]; onChange: (v: string[]) => void }) {
  const t = useTheme();
  return (
    <View style={s.choice} accessibilityLabel={label}>
      <T kind="sub" color={t.second}>{label}</T>
      <View style={s.chips}>{options.map((o) => <Chip key={o} role="checkbox" label={o} on={value.includes(o)} onPress={() => onChange(value.includes(o) ? value.filter((x) => x !== o) : [...value, o])} />)}</View>
    </View>
  );
}

/** Large-title page for the tabs. */
export function TabPage({ title, action, children }: { title: string; action?: ReactNode; children: ReactNode }) {
  const t = useTheme();
  const i = useSafeAreaInsets();
  return (
    <ScrollView style={{ flex: 1, backgroundColor: t.bg }} contentContainerStyle={{ paddingTop: i.top + 12, paddingBottom: 40, width: '100%', maxWidth: 720, alignSelf: 'center' }} keyboardShouldPersistTaps="handled" keyboardDismissMode="on-drag">
      <View style={{ flexDirection: 'row', alignItems: 'center', paddingHorizontal: 16 }}>
        <T kind="large" header style={{ flex: 1 }}>{title}</T>
        {action}
      </View>
      {children}
    </ScrollView>
  );
}
/** Bar for pushed screens and sheets. */
export function TopBar({ title, left, right, sheet }: { title: string; left: ReactNode; right?: ReactNode; sheet?: boolean }) {
  const t = useTheme();
  const i = useSafeAreaInsets();
  return (
    <View style={{ paddingTop: sheet && Platform.OS === 'ios' ? 8 : i.top, backgroundColor: t.bg, borderBottomWidth: StyleSheet.hairlineWidth, borderColor: t.line }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', minHeight: 48 }}>
        <View style={{ flex: 1, alignItems: 'flex-start' }}>{left}</View>
        <T kind="headline" header lines={1} style={{ flexShrink: 1, textAlign: 'center' }}>{title}</T>
        <View style={{ flex: 1, flexDirection: 'row', justifyContent: 'flex-end' }}>{right}</View>
      </View>
    </View>
  );
}
export function Banner({ children }: { children: ReactNode }) {
  const t = useTheme();
  return <View accessibilityRole="alert" style={{ backgroundColor: t.warnBg, borderRadius: 12, padding: 14, marginHorizontal: 16, marginTop: 14 }}><T kind="sub" color={t.warn}>{children}</T></View>;
}

type SheetOption = { label: string; danger?: boolean; icon?: IconName; run: () => void };
type Ask = (o: { title: string; message?: string; options: SheetOption[]; cancel?: string }) => void;
const AskContext = createContext<Ask>(() => {});
export const useAsk = () => useContext(AskContext);
export function AskProvider({ children }: { children: ReactNode }) {
  const [ask, setAsk] = useState<Parameters<Ask>[0] | null>(null);
  const show = useCallback<Ask>((o) => setAsk(o), []);
  return <AskContext.Provider value={show}>{children}{ask ? <AskSheet ask={ask} close={() => setAsk(null)} /> : null}</AskContext.Provider>;
}
/** Sheets open above modals, so any screen that is itself a modal wraps its content in its own AskProvider. */
function AskSheet({ ask, close }: { ask: Parameters<Ask>[0]; close: () => void }) {
  const t = useTheme();
  const i = useSafeAreaInsets();
  return (
    <Modal transparent visible animationType="fade" onRequestClose={close}>
      <View style={{ flex: 1, justifyContent: 'flex-end' }}>
        <Pressable accessibilityLabel="Close" onPress={close} style={[StyleSheet.absoluteFill, { backgroundColor: 'rgba(0,0,0,0.45)' }]} />
        <View style={{ backgroundColor: t.card, borderTopLeftRadius: 22, borderTopRightRadius: 22, padding: 20, paddingBottom: i.bottom + 16, gap: 8, width: '100%', maxWidth: 560, alignSelf: 'center' }}>
          <T kind="title" header>{ask.title}</T>
          {ask.message ? <T kind="sub" color={t.second}>{ask.message}</T> : null}
          <View style={{ height: 6 }} />
          {ask.options.map((o) => (
            <Pressable key={o.label} accessibilityRole="button" onPress={() => { close(); o.run(); }}
              style={({ pressed }) => [s.button, { backgroundColor: t.fill, opacity: pressed ? 0.6 : 1 }]}>
              {o.icon ? <Icon name={o.icon} size={20} color={o.danger ? t.danger : t.accent} /> : null}
              <T kind="headline" color={o.danger ? t.danger : t.accent}>{o.label}</T>
            </Pressable>
          ))}
          <Button label={ask.cancel ?? 'Cancel'} onPress={close} />
        </View>
      </View>
    </Modal>
  );
}

export const s = StyleSheet.create({
  card: { marginHorizontal: 16, borderRadius: 14, overflow: 'hidden' },
  sectionHead: { flexDirection: 'row', alignItems: 'center', marginHorizontal: 20, marginBottom: 8, minHeight: 24 },
  row: { flexDirection: 'row', gap: 10, paddingHorizontal: 16, paddingVertical: 11, minHeight: 46 },
  input: { flex: 1, minWidth: 60, fontSize: 17, paddingVertical: 0, ...(Platform.OS === 'web' ? ({ outlineStyle: 'none' } as object) : {}) },
  button: { minHeight: 48, borderRadius: 12, flexDirection: 'row', gap: 8, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 16 },
  iconButton: { width: 44, height: 44, borderRadius: 22, alignItems: 'center', justifyContent: 'center' },
  chip: { minHeight: 40, borderRadius: 20, paddingHorizontal: 14, flexDirection: 'row', gap: 7, alignItems: 'center', justifyContent: 'center' },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  choice: { paddingHorizontal: 16, paddingVertical: 12, gap: 9 },
});
