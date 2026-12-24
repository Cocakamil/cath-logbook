import { useSyncExternalStore } from 'react';
import { Platform, useColorScheme } from 'react-native';

/**
 * Dr. Kamil Al-Kindi brand colours. Cream is the paper, charcoal the text, oxblood is kept for the main action
 * of a screen and sand for quiet detail. Selected options are charcoal, so oxblood stays rare.
 */
const OXBLOOD = '#6B1E2E', SAND = '#D8C3A0', CREAM = '#F7F1E7', CHARCOAL = '#2A2626', BEIGE = '#F0E6D9';
export const BRAND = { oxblood: OXBLOOD, sand: SAND, cream: CREAM, charcoal: CHARCOAL };
/** Lyon is a licensed font and is used only where it is installed. New York, the iPhone's own serif, stands in. */
export const SERIF = Platform.OS === 'web' ? '"Lyon Arabic Display", ui-serif, "New York", Georgia, serif' : 'ui-serif';

const light = {
  dark: false, bg: CREAM, card: '#FFFFFF', fill: BEIGE, ink: CHARCOAL, second: '#6A605A', line: '#E5D8C3',
  accent: OXBLOOD, onAccent: CREAM, tint: BEIGE, on: CHARCOAL, onText: CREAM, search: '#EDE3D4', danger: '#B3261E', warn: '#7A4A00', warnBg: '#FBE9C6',
  severity: ['#B5A99E', '#C99A3B', '#C9691F', '#B3261E', CHARCOAL],
};
const dark: typeof light = {
  dark: true, bg: '#1D1A1A', card: CHARCOAL, fill: '#3B3535', ink: CREAM, second: '#BCB1A5', line: '#463F3D',
  accent: SAND, onAccent: CHARCOAL, tint: '#3B3535', on: SAND, onText: CHARCOAL, search: CHARCOAL, danger: '#FF8A7E', warn: '#F2C879', warnBg: '#41331A',
  severity: ['#85796F', '#E0B65C', '#EE9550', '#FF6F62', CREAM],
};
export type Theme = typeof light;

const forced = () =>
  Platform.OS === 'web' && typeof document !== 'undefined' ? document.documentElement.getAttribute('data-theme') : null;
function watch(cb: () => void) {
  if (Platform.OS !== 'web' || typeof MutationObserver === 'undefined') return () => {};
  const o = new MutationObserver(cb);
  o.observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });
  return () => o.disconnect();
}
export function useTheme(): Theme {
  const system = useColorScheme();
  const set = useSyncExternalStore(watch, forced, () => null);
  return (set ?? system) === 'dark' ? dark : light;
}
