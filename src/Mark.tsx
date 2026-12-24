import Svg, { Path } from 'react-native-svg';
import { BRAND, useTheme } from './theme';

/** The outlines, also drawn on the PDF report. */
export const MARK = {
  box: [123.02, 285.74, 206.96, 225.01],
  letter: 'M290.734 305.398L329.977 285.742V510.75H196.195C192.953 510.73 189.762 510.504 186.629 510.078C150.711 505.207 123.027 474.418 123.027 437.164C123.027 428.777 124.43 420.719 127.016 413.207H152.504C149.246 418.93 147.383 425.547 147.383 432.602C147.383 454.277 164.953 471.848 186.629 471.848H290.734Z',
  beat: 'M221.285 415.402L226.582 397.98L239.555 460.574L261.598 415.402H278.445V400.441H252.25L245.316 414.648L229.32 337.496L210.195 400.441H164.414V415.402Z',
};

/**
 * The palm symbol, traced from the brand file. Never mirror, stretch, outline or recolour it. Smallest size on screen is
 * 24, and one stem width (a sixth of its height) stays empty around it.
 * Light: charcoal letter, oxblood beat. Dark: all sand. Reversed, on oxblood: cream letter, sand beat.
 */
export function Mark({ height, reversed }: { height: number; reversed?: boolean }) {
  const t = useTheme();
  const letter = reversed ? BRAND.cream : t.dark ? BRAND.sand : BRAND.charcoal;
  const beat = reversed || t.dark ? BRAND.sand : BRAND.oxblood;
  return (
    <Svg width={(height * 206.96) / 225.01} height={height} viewBox={MARK.box.join(' ')} accessibilityRole="image" accessibilityLabel="Dr. Kamil Al-Kindi">
      <Path fill={letter} d={MARK.letter} />
      <Path fill={beat} d={MARK.beat} />
    </Svg>
  );
}
