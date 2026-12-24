import { dateText } from './model';
import { useState, useSyncExternalStore } from 'react';
import { View } from 'react-native';
import { useTheme } from './theme';
import { Button, Divider, Row, Section, T } from './ui';
import { BUILD, VERSION, checkForUpdate, isReady, selfUpdating, watchReady, type Status } from './updates';

const useReady = () => useSyncExternalStore(watchReady, isReady);

export function UpdateNotice() {
  const t = useTheme();
  if (!useReady()) return null;
  return (
    <View accessibilityRole="alert" style={{ backgroundColor: t.tint, borderRadius: 14, marginHorizontal: 16, marginTop: 14, paddingLeft: 14, flexDirection: 'row', alignItems: 'center' }}>
      <T kind="sub" style={{ flex: 1 }}>A new version is ready. Your cases stay as they are.</T>
      <Button label="Update" onPress={() => location.reload()} />
    </View>
  );
}

const WORDS: Record<Status, string> = {
  current: 'Up to date', ready: 'New version ready', soon: 'New version on its way. Check again in ten minutes.', offline: 'Could not check. Try again with internet.',
};
/** Settings: which version is installed, and whether there is a newer one. */
export function UpdateSection() {
  const ready = useReady();
  const [status, setStatus] = useState<Status | null>(null);
  const [busy, setBusy] = useState(false);
  if (!selfUpdating) return null;
  const check = async () => { setBusy(true); try { setStatus(await checkForUpdate()); } catch { setStatus('offline'); } setBusy(false); };
  const built = BUILD ? dateText(new Date(BUILD), { day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' }) : '';
  return (
    <Section title="App update" note="The app also checks by itself when you open it with internet. Updating never changes your cases.">
      <Row label={`Version ${VERSION}`} sub={built ? `Built ${built}` : undefined} />
      <Divider />
      <Row label="Status" value={busy ? 'Checking…' : ready ? WORDS.ready : status ? WORDS[status] : 'Not checked yet'} />
      <Divider />
      {ready ? <Button label="Update now" onPress={() => location.reload()} /> : <Button label="Check for update" busy={busy} onPress={() => void check()} />}
    </Section>
  );
}
