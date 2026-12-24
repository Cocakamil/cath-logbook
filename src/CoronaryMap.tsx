import { View } from 'react-native';
import Svg, { Circle, G, Path, Text as SvgText } from 'react-native-svg';
import { NATIVE_VESSELS, SEVERITY, vesselName, type Severity, type VesselId } from './model';
import { useTheme } from './theme';

/** Schematic tree, right-dominant layout, seen from the front: RCA on the left, LAD and LCx on the right. */
const TREE: Record<string, { d: string; mark: [number, number]; w: number; label: [number, number, string] }> = {
  RCAp: { d: 'M138 52 C104 44 66 62 54 104 C47 130 50 152 58 172', mark: [57, 98], w: 9, label: [26, 100, 'RCA'] },
  RCAd: { d: 'M58 172 C70 204 98 224 134 232', mark: [86, 213], w: 8, label: [62, 232, 'distal'] },
  PDA: { d: 'M134 232 C160 238 178 250 190 272', mark: [168, 246], w: 6, label: [150, 272, 'PDA'] },
  LM: { d: 'M172 50 C184 48 194 50 206 57', mark: [189, 50], w: 11, label: [186, 34, 'LM'] },
  LADp: { d: 'M206 57 C222 72 230 92 234 118', mark: [224, 85], w: 9, label: [194, 104, 'LAD'] },
  LADd: { d: 'M234 118 C239 160 234 208 214 250', mark: [236, 172], w: 7, label: [207, 190, 'distal'] },
  D: { d: 'M234 118 C254 134 268 156 274 186', mark: [260, 148], w: 6, label: [270, 204, 'D'] },
  LCx: { d: 'M206 57 C244 48 284 64 304 104 C312 122 314 142 310 164', mark: [284, 74], w: 8, label: [300, 62, 'LCx'] },
  OM: { d: 'M304 104 C322 122 334 146 336 178', mark: [328, 142], w: 6, label: [336, 196, 'OM'] },
};

export function CoronaryMap({ findings, selected, onSelect, treated = [] }: { findings: Partial<Record<VesselId, Severity>>; selected?: VesselId | null; onSelect?: (v: VesselId) => void; treated?: (VesselId | null)[] }) {
  const t = useTheme();
  const summary = NATIVE_VESSELS.filter((v) => findings[v.id] != null).map((v) => `${v.name} ${SEVERITY[findings[v.id]!]}`).join(', ') || 'nothing recorded yet';
  return (
    <View accessible={!onSelect} accessibilityRole="image" accessibilityLabel={`Coronary diagram: ${summary}`} style={{ width: '100%', maxWidth: 440, aspectRatio: 360 / 288, alignSelf: 'center' }}>
      <Svg width="100%" height="100%" viewBox="0 0 360 288">
        {(Object.keys(TREE) as VesselId[]).map((id) => {
          const v = TREE[id];
          const sev = findings[id];
          const color = sev == null ? t.line : t.severity[sev];
          return (
            <G key={id}>
              {selected === id ? <Path d={v.d} stroke={t.accent} strokeOpacity={0.28} strokeWidth={v.w + 13} strokeLinecap="round" fill="none" /> : null}
              <Path d={v.d} stroke={color} strokeWidth={v.w} strokeLinecap="round" fill="none" strokeDasharray={sev === 4 ? '2 13' : undefined} />
              {sev != null && sev > 0 ? <Circle cx={v.mark[0]} cy={v.mark[1]} r={8.5} fill={color} stroke={t.card} strokeWidth={2.5} /> : null}
              {treated.includes(id) ? <Circle cx={v.mark[0]} cy={v.mark[1]} r={13} fill="none" stroke={t.ink} strokeWidth={3} /> : null}
              <SvgText x={v.label[0]} y={v.label[1]} fontSize={13} fontWeight="600" fontFamily="system-ui" fill={selected === id ? t.accent : t.second} textAnchor="middle">{v.label[2]}</SvgText>
              {onSelect ? <Path d={v.d} stroke={t.card} strokeOpacity={0.01} strokeWidth={34} strokeLinecap="round" fill="none" onPress={() => onSelect(id)} accessibilityLabel={vesselName(id)} /> : null}
            </G>
          );
        })}
      </Svg>
    </View>
  );
}
