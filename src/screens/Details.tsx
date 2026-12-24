import { View } from 'react-native';
import { isBlank, type Field, type Value } from '../details.ts';
import { Choice, Divider, MultiChoice, NumberRow } from '../ui';

/** The fields of one procedure. An emptied field is removed, so what is stored is only what was recorded. */
export function Fields({ fields, value, onChange }: { fields: Field[]; value: Record<string, Value>; onChange: (v: Record<string, Value>) => void }) {
  const set = (id: string, v: Value | null) => { const next = { ...value }; if (v == null || isBlank(v)) delete next[id]; else next[id] = v; onChange(next); };
  return fields.map((f, i) => {
    const v = value[f.id];
    return (
      <View key={f.id}>
        {i ? <Divider /> : null}
        {f.kind === 'one' ? <Choice label={f.label} options={f.options!} value={typeof v === 'string' ? v : null} onChange={(x) => set(f.id, x)} />
          : f.kind === 'many' ? <MultiChoice label={f.label} options={f.options!} value={Array.isArray(v) ? v : []} onChange={(x) => set(f.id, x)} />
            : <NumberRow label={f.label} unit={f.unit} range={f.range} whole={f.whole} value={typeof v === 'number' ? v : null} onChange={(x) => set(f.id, x)} />}
      </View>
    );
  });
}
